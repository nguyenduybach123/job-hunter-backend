import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GeminiService } from '../gemini/gemini.service';

export interface MatchedJob {
  id: string;
  title: string;
  company: string;
  location: string | null;
  salary: string | null;
  requirements: string;
  description: string;
  contactEmail: string | null;
  similarity: number;
  matchPercentage: number;
}

@Injectable()
export class JobService {
  private readonly logger = new Logger(JobService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiService,
  ) {}

  async findMatchingJobs(userId: string, limit = 5): Promise<MatchedJob[]> {
    const cv = await this.prisma.cV.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (!cv) {
      throw new Error('No CV found for this user. Please upload a CV first.');
    }

    const cvEmbedding = await this.prisma.$queryRawUnsafe<
      Array<{ embedding: string }>
    >(`SELECT embedding::text FROM cvs WHERE id = $1`, cv.id);

    if (!cvEmbedding.length || !cvEmbedding[0].embedding) {
      throw new Error('CV embedding not found. Please re-upload your CV.');
    }

    const matchingJobs = await this.prisma.$queryRawUnsafe<
      Array<{
        id: string;
        title: string;
        company: string;
        location: string | null;
        salary: string | null;
        requirements: string;
        description: string;
        contact_email: string | null;
        similarity: number;
      }>
    >(
      `SELECT 
        jp.id,
        jp.title,
        jp.company,
        jp.location,
        jp.salary,
        jp.requirements,
        jp.description,
        jp.contact_email,
        1 - (jp.embedding <=> cv.embedding) as similarity
      FROM job_posts jp
      CROSS JOIN (SELECT embedding FROM cvs WHERE id = $1) cv
      WHERE jp.embedding IS NOT NULL
      ORDER BY jp.embedding <=> cv.embedding
      LIMIT $2`,
      cv.id,
      limit,
    );

    this.logger.log(`Found ${matchingJobs.length} matching jobs for user ${userId}`);

    return matchingJobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      salary: job.salary,
      requirements: job.requirements,
      description: job.description,
      contactEmail: job.contact_email,
      similarity: Number(job.similarity),
      matchPercentage: Math.round(Number(job.similarity) * 100),
    }));
  }

  async getAllJobs() {
    return this.prisma.jobPost.findMany({
      select: {
        id: true,
        title: true,
        company: true,
        location: true,
        salary: true,
        requirements: true,
        description: true,
        contactEmail: true,
        source: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getJobById(jobId: string) {
    return this.prisma.jobPost.findUnique({
      where: { id: jobId },
    });
  }
}
