import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GeminiService } from '../gemini/gemini.service';

@Injectable()
export class CvService {
  private readonly logger = new Logger(CvService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiService,
  ) {}

  /**
   * Upload CV: parse PDF → extract data via Gemini → generate embedding → save to DB
   */
  async uploadAndAnalyze(
    file: Express.Multer.File,
    userId: string,
    desiredRoleOverride?: string,
  ) {
    // Step 1: Extract text from PDF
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

    // Step 2: Analyze CV with Gemini
    this.logger.log('Step 2: Analyzing CV with Gemini...');
    const extractedData = await this.gemini.extractCvData(rawText);
    const desiredRole = desiredRoleOverride || extractedData.desiredRole;

    // Step 3: Generate embedding
    this.logger.log('Step 3: Generating embedding...');
    const embeddingText = [
      `Skills: ${extractedData.skills.join(', ')}`,
      `Experience: ${extractedData.experience}`,
      `Education: ${extractedData.education}`,
      `Desired Role: ${desiredRole}`,
    ].join('\n');
    const embedding = await this.gemini.generateEmbedding(embeddingText);

    // Step 4: Save to database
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

    // Step 5: Update embedding via raw SQL (pgvector)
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

  /**
   * Upload CV from manual JSON input (bypass PDF & Gemini text extraction)
   */
  async uploadJson(
    dto: {
      userId: string;
      desiredRole: string;
      yearsOfExperience: number;
      skills: string[];
      intro?: string;
    }
  ) {
    this.logger.log(`Processing manual CV input for user ${dto.userId}`);
    
    const experienceText = `${dto.yearsOfExperience} năm kinh nghiệm. ${dto.intro || ''}`.trim();
    
    // Generate embedding
    this.logger.log('Generating embedding for manual input...');
    const embeddingText = [
      `Skills: ${dto.skills.join(', ')}`,
      `Experience: ${experienceText}`,
      `Education: Not specified`,
      `Desired Role: ${dto.desiredRole}`,
    ].join('\n');
    const embedding = await this.gemini.generateEmbedding(embeddingText);

    // Save to database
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

    // Update embedding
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

  /**
   * Quick Input: save pre-processed CV data without calling Gemini extract.
   * Only generates embedding (small token usage ~100 tokens).
   */
  async quickInputAndSave(data: {
    userId: string;
    desiredRole: string;
    yearsOfExperience: number;
    skills: string[];
    education?: string;
    summary?: string;
  }) {
    this.logger.log(`Quick Input CV for user ${data.userId}`);

    // Format experience from years + summary
    const experience = data.summary
      ? `${data.yearsOfExperience} năm kinh nghiệm. ${data.summary}`
      : `${data.yearsOfExperience} năm kinh nghiệm trong ${data.desiredRole}`;

    const education = data.education || '';

    // Build a compact rawText for DB storage (human-readable)
    const rawText = [
      `Vị trí ứng tuyển: ${data.desiredRole}`,
      `Kinh nghiệm: ${experience}`,
      `Kỹ năng: ${data.skills.join(', ')}`,
      education ? `Học vấn: ${education}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    // Generate embedding from compact structured text (~100 tokens)
    this.logger.log('Generating embedding from quick input...');
    const embeddingText = [
      `Skills: ${data.skills.join(', ')}`,
      `Experience: ${experience}`,
      education ? `Education: ${education}` : '',
      `Desired Role: ${data.desiredRole}`,
    ]
      .filter(Boolean)
      .join('\n');
    const embedding = await this.gemini.generateEmbedding(embeddingText);

    // Save to database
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

    // Update embedding via raw SQL (pgvector)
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

  /**
   * Get all CVs for a user
   */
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

  /**
   * Get latest CV for user
   */
  async getLatestCv(userId: string) {
    return this.prisma.cV.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
