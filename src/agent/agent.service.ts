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

When drafting emails, use the draft_email tool with the jobIndex (1, 2, 3, ...) corresponding to the position in the search results.

IMPORTANT RULES:
- You MUST call search_jobs BEFORE calling draft_email. Never draft without searching first.
- draft_email uses a jobIndex number (1 = first result, 2 = second, etc.), NOT a UUID or ID string.
- If draft_email returns an error, DO NOT retry with a different index. Inform the user about the issue instead.
- If the user asks to draft emails for multiple jobs, call draft_email once for each job sequentially.

Always respond in Vietnamese. Be helpful and professional.`;

      // Run the agent with Vercel AI SDK v6
      const jobServiceRef = this.jobService;
      const geminiServiceRef = this.geminiService;
      const prismaRef = this.prisma;
      const cvRef = latestCv;

      // Cache search results so draft_email can resolve by index
      let lastSearchResults: Awaited<ReturnType<typeof jobServiceRef.findMatchingJobs>> = [];

      const result = await generateText({
        model: googleAI('gemini-2.5-flash'),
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
              lastSearchResults = jobs; // Cache for draft_email
              sendSSE({
                type: 'tool_result',
                tool: 'search_jobs',
                content: `Tìm thấy ${jobs.length} công việc phù hợp`,
                data: jobs,
              });
              // Return simplified list with index for the AI to reference
              return jobs.map((job, idx) => ({
                index: idx + 1,
                title: job.title,
                company: job.company,
                location: job.location,
                matchPercentage: job.matchPercentage,
              }));
            },
          },
          draft_email: {
            description: 'Draft a personalized application email for a specific job posting. Use the jobIndex from search_jobs results (1 = first result, 2 = second, etc.). You MUST call search_jobs first before using this tool.',
            inputSchema: zodSchema(z.object({
              jobIndex: z.number().min(1).max(10).describe('The index of the job from search results (1 = first result, 2 = second, etc.)'),
              customNote: z.string().optional().describe('Any custom note from the user to include'),
            })),
            execute: async ({ jobIndex, customNote }: { jobIndex: number; customNote?: string }) => {
              // Validate: must have search results first
              if (lastSearchResults.length === 0) {
                return { error: 'Chưa có kết quả tìm kiếm. Hãy gọi search_jobs trước khi soạn email.' };
              }

              if (jobIndex < 1 || jobIndex > lastSearchResults.length) {
                return { error: `Chỉ số không hợp lệ. Chọn từ 1 đến ${lastSearchResults.length}.` };
              }

              const cachedJob = lastSearchResults[jobIndex - 1];
              sendSSE({ type: 'tool_call', tool: 'draft_email', content: `Đang soạn email ứng tuyển cho ${cachedJob.title} @ ${cachedJob.company}...` });

              try {
                // Fetch full job details using the real ID from cached results
                const job = await jobServiceRef.getJobById(cachedJob.id);
                if (!job) {
                  return { error: `Công việc "${cachedJob.title}" không còn tồn tại trong hệ thống.` };
                }

                const emailDraft = await geminiServiceRef.draftApplicationEmail(
                  {
                    skills: cvRef.skills || [],
                    experience: cvRef.experience || '',
                    desiredRole: cvRef.desiredRole || '',
                  },
                  {
                    title: job.title,
                    company: job.company,
                    requirements: job.requirements,
                  },
                );

                // Use matchScore from cached search results (no redundant vector search)
                const matchScore = cachedJob.matchPercentage || 0;

                const draft = await prismaRef.emailDraft.create({
                  data: {
                    jobPostId: cachedJob.id,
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
                  company: job.company,
                  jobTitle: job.title,
                  matchScore,
                  preview: emailDraft.content.substring(0, 200) + '...',
                };
              } catch (error: any) {
                this.logger.error(`Error in draft_email tool: ${error.message}`);
                return { error: `Đã xảy ra lỗi hệ thống khi soạn email: ${error.message}` };
              }
            },
          },
        },
        stopWhen: stepCountIs(3),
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
