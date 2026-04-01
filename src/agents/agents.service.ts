import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { EmailService } from '../email/email.service';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * AgentsService - MCP-based AI Agent orchestration layer
 * Treats NestJS services as "Tools" following Model Context Protocol standards
 * 
 * Simplified implementation that demonstrates the MCP concept
 * without complex Vercel AI SDK tool typing issues
 */
@Injectable()
export class AgentsService {
  private readonly logger = new Logger(AgentsService.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly postsService: PostsService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Main entry point: Process posts and automatically apply to jobs
   * Uses programmatic workflow with LLM assistance
   */
  async processJobHunting(options?: {
    keywords?: string[];
    limit?: number;
    dryRun?: boolean;
  }): Promise<{
    processed: number;
    jobsFound: number;
    emailsSent: number;
    errors: string[];
  }> {
    const keywords = options?.keywords || ['Node.js', 'NestJS', 'React', 'TypeScript', 'DevOps'];
    const limit = options?.limit || 50;
    const dryRun = options?.dryRun || false;

    this.logger.log(
      `Starting job hunting process (keywords: ${keywords.join(', ')}, limit: ${limit}, dryRun: ${dryRun})`,
    );

    const stats = {
      processed: 0,
      jobsFound: 0,
      emailsSent: 0,
      errors: [] as string[],
    };

    try {
      // Step 1: Get Latest Posts (Tool: getLatestPosts)
      const postsResult = await this.postsService.findAll({
        page: 1,
        limit,
      });

      const unprocessedPosts = postsResult.data.filter((post) => !post.processed);
      this.logger.log(`Found ${unprocessedPosts.length} unprocessed posts`);

      // Step 2: Process each post
      for (const post of unprocessedPosts) {
        try {
          // Tool: analyzeJobPost
          const isJobPost = await this.analyzeJobPost(post.content, keywords);
          
          if (isJobPost) {
            stats.jobsFound++;
            this.logger.log(`Post ${post.id} identified as job opportunity`);

            // Tool: generateCoverLetter
            const { subject, coverLetter } = await this.generateCoverLetter(
              post.content,
              keywords,
            );

            // Tool: sendApplicationEmail (if email available and not dry run)
            if (post.email && !dryRun) {
              try {
                await this.emailService.sendEmail({
                  to: post.email,
                  subject,
                  content: coverLetter,
                });
                stats.emailsSent++;
                this.logger.log(`Email sent to ${post.email} for post ${post.id}`);
              } catch (emailError) {
                const errorMsg = emailError instanceof Error ? emailError.message : 'Unknown error';
                stats.errors.push(`Failed to send email for post ${post.id}: ${errorMsg}`);
              }
            } else if (dryRun) {
              this.logger.log(`[DRY RUN] Would send email for post ${post.id}`);
              stats.emailsSent++; // Count as sent in dry run
            }
          }

          // Tool: markPostProcessed
          await this.prisma.post.update({
            where: { id: post.id },
            data: {
              processed: true,
              isJob: isJobPost,
            },
          });

          stats.processed++;
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          stats.errors.push(`Error processing post ${post.id}: ${errorMsg}`);
          this.logger.error(`Error processing post ${post.id}: ${errorMsg}`);
        }
      }

      this.logger.log(
        `Job hunting completed: ${stats.processed} processed, ${stats.jobsFound} jobs found, ${stats.emailsSent} emails sent`,
      );

      return stats;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Job hunting process failed: ${errorMessage}`, error instanceof Error ? error.stack : undefined);
      stats.errors.push(errorMessage);
      return stats;
    }
  }

  /**
   * MCP Tool: Analyze if post is a job opportunity
   * Uses LLM to determine if content matches job criteria
   */
  private async analyzeJobPost(content: string, keywords: string[]): Promise<boolean> {
    try {
      // Simple keyword matching
      const contentLower = content.toLowerCase();
      const matchCount = keywords.filter((kw) => contentLower.includes(kw.toLowerCase())).length;

      // If multiple keywords match, likely a job post
      if (matchCount >= 2) {
        return true;
      }

      // Use LLM for ambiguous cases
      if (matchCount === 1) {
        const result = await generateText({
          model: openai('gpt-4o-mini'),
          prompt: `Analyze if this is a job posting. Reply with only "YES" or "NO".

Content: ${content.substring(0, 500)}

Keywords looking for: ${keywords.join(', ')}`,
        });

        return result.text.trim().toUpperCase().includes('YES');
      }

      return false;
    } catch (error) {
      this.logger.error(`Error in analyzeJobPost: ${error instanceof Error ? error.message : 'Unknown'}`);
      return false;
    }
  }

  /**
   * MCP Tool: Generate personalized cover letter
   * Uses LLM to create application email
   */
  private async generateCoverLetter(
    jobContent: string,
    skills: string[],
  ): Promise<{ subject: string; coverLetter: string }> {
    try {
      const result = await generateText({
        model: openai('gpt-4o'),
        prompt: `Generate a professional job application email.

Job Post:
${jobContent.substring(0, 1000)}

Applicant Skills: ${skills.join(', ')}

Requirements:
- Professional tone
- 200-250 words
- HTML format
- Highlight matching skills
- Express genuine interest

Format:
Subject: [subject line]
---
[HTML email body]`,
      });

      const [subjectPart, ...bodyParts] = result.text.split('---');
      const subject = subjectPart.replace('Subject:', '').trim();
      const coverLetter = bodyParts.join('---').trim();

      return { subject, coverLetter };
    } catch (error) {
      this.logger.error(`Error generating cover letter: ${error instanceof Error ? error.message : 'Unknown'}`);
      // Fallback template
      return {
        subject: 'Application for Position',
        coverLetter: `<p>Dear Hiring Manager,</p><p>I am interested in the position. My skills include: ${skills.join(', ')}.</p><p>Best regards</p>`,
      };
    }
  }

  /**
   * Manual tool execution endpoint (for testing/development)
   */
  async executeTool(toolName: string, args: any): Promise<any> {
    this.logger.log(`Executing tool: ${toolName}`);

    switch (toolName) {
      case 'getLatestPosts':
        return this.postsService.findAll({
          page: args.page || 1,
          limit: args.limit || 20,
          keyword: args.keyword,
        });

      case 'analyzeJobPost':
        const post = await this.prisma.post.findUnique({
          where: { id: args.postId },
        });
        if (!post) throw new NotFoundException('Post not found');
        
        const isJob = await this.analyzeJobPost(post.content, args.targetKeywords || []);
        return {
          postId: args.postId,
          isQualified: isJob,
          reasoning: isJob ? 'Matches job criteria' : 'Does not match criteria',
        };

      case 'generateCoverLetter':
        return this.generateCoverLetter(args.postContent, args.applicantSkills || []);

      case 'markPostProcessed':
        await this.prisma.post.update({
          where: { id: args.postId },
          data: {
            processed: true,
            isJob: args.wasJobPost,
          },
        });
        return { success: true, postId: args.postId };

      default:
        throw new NotFoundException(`Tool ${toolName} not found`);
    }
  }
}
