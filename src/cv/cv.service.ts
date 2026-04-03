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
