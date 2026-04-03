import { Injectable, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { generateText, stepCountIs, zodSchema } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { JobService } from '../job/job.service';
import { CvService } from '../cv/cv.service';
import { GeminiService } from '../gemini/gemini.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    private readonly jobService: JobService,
    private readonly cvService: CvService,
    private readonly geminiService: GeminiService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Run the AI agent with ReAct pattern
   */
  async runAgent(
    messages: Array<{ role: string; content: string }>,
    userId: string,
    res: Response,
  ) {
    const sendSSE = (data: object) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      sendSSE({ type: 'status', content: 'Agent is analyzing your request...' });

      // Check if user has a CV
      const latestCv = await this.cvService.getLatestCv(userId);
      if (!latestCv) {
        sendSSE({
          type: 'text',
          content: 'Bạn cần upload CV trước khi tôi có thể tìm việc phù hợp. Hãy upload CV ở phần trên nhé!',
        });
        return;
      }

      const apiKey = this.configService.get<string>('GEMINI_API_KEY');
      const googleAI = createGoogleGenerativeAI({ apiKey: apiKey! });

      // Build system prompt
      const systemPrompt = `You are an intelligent AI Job Hunting assistant. Your task is to help users find suitable jobs and draft application emails.

You have access to the following tools:
1. search_jobs - Search for matching jobs based on the user's CV
2. draft_email - Create a personalized application email for a specific job

Current user has a CV with:
- Skills: ${latestCv.skills.join(', ')}
- Experience: ${latestCv.experience}
- Desired Role: ${latestCv.desiredRole || 'Not specified'}

When the user asks you to find jobs:
1. First use search_jobs to find matching positions
2. Present the results to the user
3. Ask if they'd like you to draft application emails

When drafting emails, use the draft_email tool for each job.

Always respond in Vietnamese. Be helpful and professional.`;

      // Run the agent with Vercel AI SDK v6
      const jobServiceRef = this.jobService;
      const geminiServiceRef = this.geminiService;
      const prismaRef = this.prisma;
      const cvRef = latestCv;

      const result = await generateText({
        model: googleAI('gemini-2.0-flash-lite'),
        system: systemPrompt,
        messages: messages.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
        tools: {
          search_jobs: {
            description: 'Search for matching jobs based on the user CV embedding. Returns top matching jobs with similarity scores.',
            inputSchema: zodSchema(z.object({
              limit: z.number().optional().describe('Number of results to return, default 5'),
            })),
            execute: async ({ limit }: { limit?: number }) => {
              sendSSE({ type: 'tool_call', tool: 'search_jobs', content: 'Đang tìm kiếm công việc phù hợp...' });
              const jobs = await jobServiceRef.findMatchingJobs(userId, limit || 5);
              sendSSE({
                type: 'tool_result',
                tool: 'search_jobs',
                content: `Tìm thấy ${jobs.length} công việc phù hợp`,
                data: jobs,
              });
              return jobs;
            },
          },
          draft_email: {
            description: 'Draft a personalized application email for a specific job posting.',
            inputSchema: zodSchema(z.object({
              jobPostId: z.string().describe('The ID of the job post to apply to'),
              customNote: z.string().optional().describe('Any custom note from the user to include'),
            })),
            execute: async ({ jobPostId, customNote }: { jobPostId: string; customNote?: string }) => {
              sendSSE({ type: 'tool_call', tool: 'draft_email', content: 'Đang soạn email ứng tuyển...' });

              const job = await jobServiceRef.getJobById(jobPostId);
              if (!job) throw new Error('Job not found');

              const emailDraft = await geminiServiceRef.draftApplicationEmail(
                {
                  skills: cvRef.skills,
                  experience: cvRef.experience,
                  desiredRole: cvRef.desiredRole || '',
                },
                {
                  title: job.title,
                  company: job.company,
                  requirements: job.requirements,
                },
              );

              let matchScore = 0;
              try {
                const matchResult = await jobServiceRef.findMatchingJobs(userId, 20);
                const match = matchResult.find((m) => m.id === jobPostId);
                matchScore = match?.matchPercentage || 0;
              } catch {
                // ignore
              }

              const draft = await prismaRef.emailDraft.create({
                data: {
                  jobPostId,
                  cvId: cvRef.id,
                  toEmail: job.contactEmail || 'hr@company.com',
                  subject: emailDraft.subject,
                  content: customNote
                    ? `${emailDraft.content}\n\nP.S. ${customNote}`
                    : emailDraft.content,
                  matchScore,
                  state: 'DRAFT',
                },
              });

              sendSSE({
                type: 'tool_result',
                tool: 'draft_email',
                content: `Email nháp đã được tạo cho vị trí ${job.title} tại ${job.company}`,
                data: {
                  draftId: draft.id,
                  subject: emailDraft.subject,
                  company: job.company,
                  jobTitle: job.title,
                  matchScore,
                },
              });

              return {
                draftId: draft.id,
                subject: emailDraft.subject,
                preview: emailDraft.content.substring(0, 200) + '...',
              };
            },
          },
        },
        stopWhen: stepCountIs(5),
      });

      // Send final text response
      sendSSE({
        type: 'text',
        content: result.text,
      });

      sendSSE({ type: 'done' });
    } catch (error) {
      this.logger.error(`Agent error: ${error}`);
      sendSSE({
        type: 'error',
        content: `Có lỗi xảy ra: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
    }
  }
}
