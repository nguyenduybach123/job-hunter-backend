import { Inject, Injectable, Logger } from '@nestjs/common';
import { LLM_PROVIDER } from '../../integrations/llm/llm.types';
import type { LlmProvider } from '../../integrations/llm/llm.types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CvService {
  private readonly logger = new Logger(CvService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER)
    private readonly llmProvider: LlmProvider,
  ) {}

  async uploadAndAnalyze(
    file: Express.Multer.File,
    userId: string,
    desiredRoleOverride?: string,
  ) {
    this.logger.log('Step 1: Extracting text from PDF...');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PDFParse } = require('pdf-parse');
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    const pdfData = await parser.getText();
    await parser.destroy();
    const rawText = pdfData.text;

    if (!rawText || rawText.trim().length === 0) {
      throw new Error('Could not extract text from PDF. The file may be image-based.');
    }
    this.logger.log(`Extracted ${rawText.length} characters from PDF`);

    this.logger.log('Step 2: Analyzing CV with configured LLM...');
    const extractedData = await this.llmProvider.extractCvData(rawText);
    const desiredRole = desiredRoleOverride || extractedData.desiredRole;

    this.logger.log('Step 3: Generating embedding...');
    const embeddingText = [
      `Skills: ${extractedData.skills.join(', ')}`,
      `Experience: ${extractedData.experience}`,
      `Education: ${extractedData.education}`,
      `Desired Role: ${desiredRole}`,
    ].join('\n');
    const embedding = await this.llmProvider.generateEmbedding(embeddingText);

    this.logger.log('Step 4: Saving CV to database...');
    const cv = await this.prisma.cV.create({
      data: {
        userId,
        fileName: file.originalname,
        rawText,
        skills: extractedData.skills,
        experience: extractedData.experience,
        education: extractedData.education,
        desiredRole,
      },
    });

    const vectorStr = `[${embedding.join(',')}]`;
    await this.prisma.$executeRawUnsafe(
      `UPDATE cvs SET embedding = $1::vector WHERE id = $2`,
      vectorStr,
      cv.id,
    );

    this.logger.log(`CV saved successfully: ${cv.id}`);

    return {
      id: cv.id,
      fileName: cv.fileName,
      skills: extractedData.skills,
      experience: extractedData.experience,
      education: extractedData.education,
      desiredRole,
    };
  }

  async uploadJson(dto: {
    userId: string;
    desiredRole: string;
    yearsOfExperience: number;
    skills: string[];
    intro?: string;
  }) {
    this.logger.log(`Processing manual CV input for user ${dto.userId}`);

    const experienceText = `${dto.yearsOfExperience} năm kinh nghiệm. ${dto.intro || ''}`.trim();

    this.logger.log('Generating embedding for manual input...');
    const embeddingText = [
      `Skills: ${dto.skills.join(', ')}`,
      `Experience: ${experienceText}`,
      `Education: Not specified`,
      `Desired Role: ${dto.desiredRole}`,
    ].join('\n');
    const embedding = await this.llmProvider.generateEmbedding(embeddingText);

    this.logger.log('Saving manual CV to database...');
    const cv = await this.prisma.cV.create({
      data: {
        userId: dto.userId,
        fileName: 'Nhập tay nhanh',
        rawText: embeddingText,
        skills: dto.skills,
        experience: experienceText,
        education: 'Chưa cập nhật',
        desiredRole: dto.desiredRole,
      },
    });

    const vectorStr = `[${embedding.join(',')}]`;
    await this.prisma.$executeRawUnsafe(
      `UPDATE cvs SET embedding = $1::vector WHERE id = $2`,
      vectorStr,
      cv.id,
    );

    this.logger.log(`Manual CV saved successfully: ${cv.id}`);

    return {
      id: cv.id,
      fileName: cv.fileName,
      skills: dto.skills,
      experience: experienceText,
      education: 'Chưa cập nhật',
      desiredRole: dto.desiredRole,
    };
  }

  async quickInputAndSave(data: {
    userId: string;
    desiredRole: string;
    yearsOfExperience: number;
    skills: string[];
    education?: string;
    summary?: string;
  }) {
    this.logger.log(`Quick Input CV for user ${data.userId}`);

    const experience = data.summary
      ? `${data.yearsOfExperience} năm kinh nghiệm. ${data.summary}`
      : `${data.yearsOfExperience} năm kinh nghiệm trong ${data.desiredRole}`;

    const education = data.education || '';

    const rawText = [
      `Vị trí ứng tuyển: ${data.desiredRole}`,
      `Kinh nghiệm: ${experience}`,
      `Kỹ năng: ${data.skills.join(', ')}`,
      education ? `Học vấn: ${education}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    this.logger.log('Generating embedding from quick input...');
    const embeddingText = [
      `Skills: ${data.skills.join(', ')}`,
      `Experience: ${experience}`,
      education ? `Education: ${education}` : '',
      `Desired Role: ${data.desiredRole}`,
    ]
      .filter(Boolean)
      .join('\n');
    const embedding = await this.llmProvider.generateEmbedding(embeddingText);

    const cv = await this.prisma.cV.create({
      data: {
        userId: data.userId,
        fileName: `quick-input-${Date.now()}.json`,
        rawText,
        skills: data.skills,
        experience,
        education,
        desiredRole: data.desiredRole,
      },
    });

    const vectorStr = `[${embedding.join(',')}]`;
    await this.prisma.$executeRawUnsafe(
      `UPDATE cvs SET embedding = $1::vector WHERE id = $2`,
      vectorStr,
      cv.id,
    );

    this.logger.log(`Quick Input CV saved: ${cv.id}`);

    return {
      id: cv.id,
      fileName: cv.fileName,
      skills: data.skills,
      experience,
      education,
      desiredRole: data.desiredRole,
    };
  }

  async getCvsByUserId(userId: string) {
    return this.prisma.cV.findMany({
      where: { userId },
      select: {
        id: true,
        fileName: true,
        skills: true,
        experience: true,
        education: true,
        desiredRole: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getLatestCv(userId: string) {
    return this.prisma.cV.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}