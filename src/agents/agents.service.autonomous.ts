import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import { EmailService } from '../email/email.service';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';

export type ModelProvider = 'openai' | 'google' | 'groq';
export type ModelName = 'gpt-4o' | 'gpt-4o-mini' | 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'llama-3.3-70b-versatile' | 'llama-3.3-70b-specdec';

/**
 * Autonomous Agent Service - Multi-LLM Orchestrator
 * 
 * Supports:
 * - OpenAI: GPT-4o, GPT-4o-mini
 * - Google: Gemini 2.5 Pro, Gemini 2.5 Flash
 * - Groq: Llama 3.3 70B (Versatile, SpecDec)
 * 
 * Architecture:
 * - LLM receives user request + tool definitions
 * - LLM autonomously decides which tools to call and in what order
 * - No hard-coded workflow logic
 * - Iterative loop until task completion
 * 
 * Flow:
 * 1. User sends natural language request + optional model choice
 * 2. Agent passes request + available tools to chosen LLM
 * 3. LLM decides which tool(s) to call via function calling
 * 4. Agent executes the tool(s) and returns results to LLM
 * 5. LLM continues calling tools or returns final answer
 * 6. Loop continues until LLM signals completion
 */
@Injectable()
export class AutonomousAgentService {
  private readonly logger = new Logger(AutonomousAgentService.name);
  private readonly openai: OpenAI;
  private readonly groq: OpenAI; // Groq uses OpenAI-compatible API
  private readonly maxIterations = 20; // Prevent infinite loops

  constructor(
    private readonly emailService: EmailService,
    private readonly postsService: PostsService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.openai = new OpenAI({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'),
    });
    
    // Initialize Groq client with OpenAI-compatible API
    this.groq = new OpenAI({
      apiKey: this.configService.get<string>('GROQ_API_KEY'),
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  /**
   * Main entry point: Process user request autonomously
   * LLM orchestrates the entire workflow
   * 
   * @param userRequest - Natural language request
   * @param modelName - Optional: 'gpt-4o' | 'gpt-4o-mini' | 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'llama-3.3-70b-versatile' | 'llama-3.3-70b-specdec'
   */
  async processRequest(
    userRequest: string,
    modelName?: ModelName,
  ): Promise<{
    success: boolean;
    result: string;
    modelUsed: string;
    provider: ModelProvider;
    toolCallsHistory: Array<{ tool: string; args: any; result: any }>;
    iterations: number;
  }> {
    // Default to Gemini 2.5 Flash if not specified
    const model = modelName || 'gemini-2.5-flash';
    const provider = this.getProviderFromModel(model);
    
    this.logger.log(`Starting autonomous agent with request: "${userRequest}" using ${provider}/${model}`);

    // Use different implementations based on provider
    if (provider === 'openai') {
      return this.processWithOpenAI(userRequest, model);
    } else if (provider === 'groq') {
      return this.processWithGroq(userRequest, model);
    } else {
      return this.processWithGoogle(userRequest, model);
    }
  }

  /**
   * Determine provider from model name
   */
  private getProviderFromModel(model: ModelName): ModelProvider {
    if (model.startsWith('gpt')) {
      return 'openai';
    } else if (model.startsWith('gemini')) {
      return 'google';
    } else if (model.startsWith('llama')) {
      return 'groq';
    }
    throw new Error(`Unknown model provider: ${model}`);
  }

  /**
   * Process request using OpenAI (GPT-4)
   */
  private async processWithOpenAI(
    userRequest: string,
    model: ModelName,
  ): Promise<{
    success: boolean;
    result: string;
    modelUsed: string;
    provider: ModelProvider;
    toolCallsHistory: Array<{ tool: string; args: any; result: any }>;
    iterations: number;
  }> {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: this.getSystemPrompt(),
      },
      {
        role: 'user',
        content: userRequest,
      },
    ];

    const toolCallsHistory: Array<{ tool: string; args: any; result: any }> = [];
    let iterations = 0;

    while (iterations < this.maxIterations) {
      iterations++;
      this.logger.log(`Iteration ${iterations}/${this.maxIterations}`);

      try {
        // Call OpenAI with function calling
        const response = await this.openai.chat.completions.create({
          model,
          messages,
          tools: this.getToolDefinitionsOpenAI(),
          tool_choice: 'auto', // LLM decides whether to call tools or respond
          temperature: 0.2, // Lower temperature for more deterministic behavior
        });

        const assistantMessage = response.choices[0].message;
        messages.push(assistantMessage);

        // Check if LLM wants to call tools
        if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
          // Execute all requested tool calls
          for (const toolCall of assistantMessage.tool_calls) {
            // Type guard for function tool calls
            if (toolCall.type !== 'function') continue;
            
            const toolName = toolCall.function.name;
            const toolArgs = JSON.parse(toolCall.function.arguments);

            this.logger.log(`Executing tool: ${toolName}`, toolArgs);

            try {
              // Execute the tool
              const toolResult = await this.executeTool(toolName, toolArgs);

              // Record history
              toolCallsHistory.push({
                tool: toolName,
                args: toolArgs,
                result: toolResult,
              });

              // Send tool result back to LLM
              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify(toolResult),
              });

              this.logger.log(`Tool ${toolName} executed successfully`);
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Unknown error';
              this.logger.error(`Tool ${toolName} failed: ${errorMsg}`);

              // Send error back to LLM so it can adapt
              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify({ error: errorMsg }),
              });
            }
          }

          // Continue loop - LLM will decide next action
          continue;
        }

        // No tool calls - LLM has finished and returned final answer
        if (assistantMessage.content) {
          this.logger.log('Agent completed task', {
            iterations,
            toolCallsCount: toolCallsHistory.length,
          });

          return {
            success: true,
            result: assistantMessage.content,
            modelUsed: model,
            provider: 'openai',
            toolCallsHistory,
            iterations,
          };
        }

        // Unexpected state
        throw new Error('LLM returned neither tool calls nor final answer');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Iteration ${iterations} failed: ${errorMsg}`);
        throw error;
      }
    }

    // Max iterations reached
    this.logger.warn(`Max iterations (${this.maxIterations}) reached`);
    return {
      success: false,
      result: `Task incomplete after ${this.maxIterations} iterations. Last state: ${JSON.stringify(toolCallsHistory[toolCallsHistory.length - 1])}`,
      modelUsed: model,
      provider: 'openai',
      toolCallsHistory,
      iterations,
    };
  }

  /**
   * Process request using Groq (Llama 3.3)
   * Uses OpenAI-compatible API with function calling
   */
  private async processWithGroq(
    userRequest: string,
    model: ModelName,
  ): Promise<{
    success: boolean;
    result: string;
    modelUsed: string;
    provider: ModelProvider;
    toolCallsHistory: Array<{ tool: string; args: any; result: any }>;
    iterations: number;
  }> {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: this.getSystemPrompt(),
      },
      {
        role: 'user',
        content: userRequest,
      },
    ];

    const toolCallsHistory: Array<{ tool: string; args: any; result: any }> = [];
    let iterations = 0;

    while (iterations < this.maxIterations) {
      iterations++;
      this.logger.log(`[Groq] Iteration ${iterations}/${this.maxIterations}`);

      try {
        // Call Groq with function calling (OpenAI-compatible)
        const response = await this.groq.chat.completions.create({
          model,
          messages,
          tools: this.getToolDefinitionsOpenAI(),
          tool_choice: 'auto',
          temperature: 0.2,
        });

        const assistantMessage = response.choices[0].message;
        messages.push(assistantMessage);

        // Check if LLM wants to call tools
        if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
          // Execute all requested tool calls
          for (const toolCall of assistantMessage.tool_calls) {
            if (toolCall.type !== 'function') continue;
            
            const toolName = toolCall.function.name;
            const toolArgs = JSON.parse(toolCall.function.arguments);

            this.logger.log(`[Groq] Executing tool: ${toolName}`, toolArgs);

            try {
              const toolResult = await this.executeTool(toolName, toolArgs);

              toolCallsHistory.push({
                tool: toolName,
                args: toolArgs,
                result: toolResult,
              });

              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify(toolResult),
              });

              this.logger.log(`[Groq] Tool ${toolName} executed successfully`);
            } catch (error) {
              const errorMsg = error instanceof Error ? error.message : 'Unknown error';
              this.logger.error(`[Groq] Tool ${toolName} failed: ${errorMsg}`);

              messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: JSON.stringify({ error: errorMsg }),
              });
            }
          }

          continue;
        }

        // No tool calls - LLM has finished
        if (assistantMessage.content) {
          this.logger.log('[Groq] Agent completed task', {
            iterations,
            toolCallsCount: toolCallsHistory.length,
          });

          return {
            success: true,
            result: assistantMessage.content,
            modelUsed: model,
            provider: 'groq',
            toolCallsHistory,
            iterations,
          };
        }

        throw new Error('LLM returned neither tool calls nor final answer');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`[Groq] Iteration ${iterations} failed: ${errorMsg}`);
        throw error;
      }
    }

    // Max iterations reached
    this.logger.warn(`[Groq] Max iterations (${this.maxIterations}) reached`);
    return {
      success: false,
      result: `Task incomplete after ${this.maxIterations} iterations. Last state: ${JSON.stringify(toolCallsHistory[toolCallsHistory.length - 1])}`,
      modelUsed: model,
      provider: 'groq',
      toolCallsHistory,
      iterations,
    };
  }

  /**
   * Process request using Google Gemini
   * Note: Currently uses simple text generation
   * Full tool calling support coming soon with Vercel AI SDK updates
   */
  private async processWithGoogle(
    userRequest: string,
    model: ModelName,
  ): Promise<{
    success: boolean;
    result: string;
    modelUsed: string;
    provider: ModelProvider;
    toolCallsHistory: Array<{ tool: string; args: any; result: any }>;
    iterations: number;
  }> {
    try {
      this.logger.log(`Calling Gemini (simple generation mode)...`);

      // Get Google API key from config
      const googleApiKey = this.configService.get<string>('GOOGLE_GENERATIVE_AI_API_KEY');
      
      if (!googleApiKey) {
        throw new Error(
          'Google API key is missing. Please set GOOGLE_GENERATIVE_AI_API_KEY in your .env file. ' +
          'Get your key at: https://aistudio.google.com/app/apikey'
        );
      }

      // Create Google provider with API key
      const google = createGoogleGenerativeAI({
        apiKey: googleApiKey,
      });

      // Simple text generation without tool calling (for now)
      const systemPrompt = this.getSystemPrompt();
      const response = await generateText({
        model: google(model),
        system: systemPrompt,
        prompt: userRequest,
        temperature: 0.2,
      });

      this.logger.log('Gemini completed task (simple mode)');

      if (response.text) {
        return {
          success: true,
          result: response.text + '\n\n📝 Note: Gemini is currently in simple mode. Full tool calling coming soon!',
          modelUsed: model,
          provider: 'google',
          toolCallsHistory: [],
          iterations: 1,
        };
      }

      throw new Error('Gemini returned empty response');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Gemini failed: ${errorMsg}`);
      throw error;
    }
  }

  /**
   * System prompt that guides the LLM orchestrator
   */
  private getSystemPrompt(): string {
    return `You are an autonomous AI agent specialized in job hunting automation.

Your role is to orchestrate tools to complete user requests efficiently.

AVAILABLE TOOLS:
- getLatestPosts: Retrieve posts from database (supports filtering by keywords, pagination)
- analyzeJobPost: Analyze if a post is a qualified job opportunity
- generateCoverLetter: Create personalized cover letter for job application
- sendApplicationEmail: Send application email to recruiter
- markPostProcessed: Mark post as processed to avoid re-analysis

WORKFLOW PRINCIPLES:
1. Break down user requests into logical steps
2. Use tools in optimal sequence to achieve the goal
3. Handle errors gracefully and adapt your approach
4. Always mark posts as processed after analyzing them
5. Provide clear, actionable results to the user

BEST PRACTICES:
- Retrieve posts with unprocessedOnly=true to avoid duplicates
- Analyze posts before generating cover letters
- Only send emails if explicitly requested or confirmed
- Track progress and report meaningful statistics

Think step-by-step and use tools strategically to accomplish the task.`;
  }

  /**
   * Define available tools for OpenAI function calling
   * These map to MCP tool definitions
   */
  private getToolDefinitionsOpenAI(): OpenAI.Chat.ChatCompletionTool[] {
    return [
      {
        type: 'function',
        function: {
          name: 'getLatestPosts',
          description:
            'Retrieve posts from database. Use this to scan for new job opportunities. Returns posts with content, author, link, and keywords.',
          parameters: {
            type: 'object',
            properties: {
              page: {
                type: 'number',
                description: 'Page number for pagination (default: 1)',
              },
              limit: {
                type: 'number',
                description: 'Number of posts per page (default: 20, max: 100)',
              },
              keyword: {
                type: 'string',
                description: 'Optional keyword to filter posts',
              },
              unprocessedOnly: {
                type: 'boolean',
                description: 'Only return unprocessed posts (default: true)',
              },
            },
            required: [],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'analyzeJobPost',
          description:
            'Analyze a single post to determine if it is a qualified job opportunity. Checks if post content matches target keywords.',
          parameters: {
            type: 'object',
            properties: {
              postId: {
                type: 'string',
                description: 'UUID of the post to analyze',
              },
              targetKeywords: {
                type: 'array',
                items: { type: 'string' },
                description: 'Keywords to match (e.g., ["Node.js", "React", "TypeScript"])',
              },
              minMatchCount: {
                type: 'number',
                description: 'Minimum number of keywords that must match (default: 1)',
              },
            },
            required: ['postId', 'targetKeywords'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'generateCoverLetter',
          description:
            'Generate a personalized cover letter for a job application using LLM. Returns subject line and HTML email body.',
          parameters: {
            type: 'object',
            properties: {
              postId: {
                type: 'string',
                description: 'UUID of the job post',
              },
              postContent: {
                type: 'string',
                description: 'Content of the job post',
              },
              applicantName: {
                type: 'string',
                description: 'Name of the job applicant',
              },
              applicantSkills: {
                type: 'array',
                items: { type: 'string' },
                description: 'List of applicant skills (e.g., ["NestJS", "React", "AWS"])',
              },
              tone: {
                type: 'string',
                enum: ['formal', 'casual', 'enthusiastic'],
                description: 'Tone of the cover letter (default: formal)',
              },
            },
            required: ['postId', 'postContent', 'applicantName', 'applicantSkills'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'sendApplicationEmail',
          description:
            'Send the application email to the recruiter. Use this only after generating a cover letter and confirming the post has a valid email.',
          parameters: {
            type: 'object',
            properties: {
              postId: {
                type: 'string',
                description: 'UUID of the job post being applied to',
              },
              recipientEmail: {
                type: 'string',
                description: 'Email address of the recruiter',
              },
              subject: {
                type: 'string',
                description: 'Email subject line',
              },
              content: {
                type: 'string',
                description: 'Email body (HTML supported)',
              },
            },
            required: ['postId', 'recipientEmail', 'subject', 'content'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'markPostProcessed',
          description:
            'Mark a post as processed to avoid re-analyzing it in future runs. Call this after completing analysis regardless of outcome.',
          parameters: {
            type: 'object',
            properties: {
              postId: {
                type: 'string',
                description: 'UUID of the post to mark as processed',
              },
              wasJobPost: {
                type: 'boolean',
                description: 'Whether the post was identified as a job posting',
              },
              wasApplied: {
                type: 'boolean',
                description: 'Whether application email was sent (default: false)',
              },
            },
            required: ['postId', 'wasJobPost'],
          },
        },
      },
    ];
  }

  /**
   * Define available tools for Google Gemini function calling
   * Note: For now, Gemini uses OpenAI-style execution (fallback)
   * Full Vercel AI SDK integration coming soon
   */
  private getToolDefinitionsGoogle() {
    // Temporarily return empty - will use OpenAI flow as fallback
    // TODO: Implement Vercel AI SDK tool integration
    return {};
  }

  /**
   * Execute tool based on name and arguments
   * This is the bridge between LLM's function calls and actual NestJS services
   */
  private async executeTool(toolName: string, args: any): Promise<any> {
    switch (toolName) {
      case 'getLatestPosts':
        return this.toolGetLatestPosts(args);

      case 'analyzeJobPost':
        return this.toolAnalyzeJobPost(args);

      case 'generateCoverLetter':
        return this.toolGenerateCoverLetter(args);

      case 'sendApplicationEmail':
        return this.toolSendApplicationEmail(args);

      case 'markPostProcessed':
        return this.toolMarkPostProcessed(args);

      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  }

  /**
   * TOOL IMPLEMENTATIONS
   * These are the actual functions that execute when LLM calls a tool
   */

  private async toolGetLatestPosts(args: {
    page?: number;
    limit?: number;
    keyword?: string;
    unprocessedOnly?: boolean;
  }) {
    const { page = 1, limit = 20, keyword, unprocessedOnly = true } = args;

    const result = await this.postsService.findAll({
      page,
      limit,
      keyword,
    });

    let posts = result.data;

    // Filter unprocessed if requested
    if (unprocessedOnly) {
      posts = posts.filter((post) => !post.processed);
    }

    return {
      posts: posts.map((post) => ({
        id: post.id,
        content: post.content.substring(0, 500), // Truncate to save tokens
        link: post.link,
        author: post.author,
        keywords: post.keywords,
        email: post.email,
        isJob: post.isJob,
        processed: post.processed,
      })),
      total: posts.length,
      page,
      limit,
    };
  }

  private async toolAnalyzeJobPost(args: {
    postId: string;
    targetKeywords: string[];
    minMatchCount?: number;
  }) {
    const { postId, targetKeywords, minMatchCount = 1 } = args;

    // Get post from database
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error(`Post ${postId} not found`);
    }

    // Simple keyword matching
    const contentLower = post.content.toLowerCase();
    const matchedKeywords = targetKeywords.filter((keyword) =>
      contentLower.includes(keyword.toLowerCase()),
    );
    const matchCount = matchedKeywords.length;
    const isQualified = matchCount >= minMatchCount;

    return {
      postId,
      isQualified,
      matchedKeywords,
      matchCount,
      reasoning: isQualified
        ? `Post matches ${matchCount} keywords: ${matchedKeywords.join(', ')}`
        : `Post only matches ${matchCount} keywords (minimum: ${minMatchCount})`,
    };
  }

  private async toolGenerateCoverLetter(args: {
    postId: string;
    postContent: string;
    applicantName: string;
    applicantSkills: string[];
    tone?: 'formal' | 'casual' | 'enthusiastic';
  }) {
    const { postId, postContent, applicantName, applicantSkills, tone = 'formal' } = args;

    // Use GPT-4 to generate cover letter
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini', // Use mini for cost efficiency
      messages: [
        {
          role: 'system',
          content: `You are a professional cover letter writer. Generate concise, compelling job application emails.`,
        },
        {
          role: 'user',
          content: `Generate a ${tone} job application email.

Job Post:
${postContent.substring(0, 1000)}

Applicant: ${applicantName}
Skills: ${applicantSkills.join(', ')}

Requirements:
- Professional ${tone} tone
- 150-200 words
- HTML format
- Highlight matching skills
- Express genuine interest

Format:
Subject: [subject line]
---
[HTML email body]`,
        },
      ],
      temperature: 0.7,
    });

    const generatedText = response.choices[0].message.content || '';
    const [subjectPart, ...bodyParts] = generatedText.split('---');
    const subject = subjectPart.replace('Subject:', '').trim();
    const coverLetter = bodyParts.join('---').trim();

    return {
      postId,
      subject,
      coverLetter,
    };
  }

  private async toolSendApplicationEmail(args: {
    postId: string;
    recipientEmail: string;
    subject: string;
    content: string;
  }) {
    const { postId, recipientEmail, subject, content } = args;

    try {
      await this.emailService.sendEmail({
        to: recipientEmail,
        subject,
        content,
      });

      return {
        postId,
        success: true,
        recipientEmail,
        message: 'Email sent successfully',
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      return {
        postId,
        success: false,
        error: errorMsg,
      };
    }
  }

  private async toolMarkPostProcessed(args: {
    postId: string;
    wasJobPost: boolean;
    wasApplied?: boolean;
  }) {
    const { postId, wasJobPost, wasApplied = false } = args;

    await this.prisma.post.update({
      where: { id: postId },
      data: {
        processed: true,
        isJob: wasJobPost,
      },
    });

    return {
      postId,
      processed: true,
      wasJobPost,
      wasApplied,
      message: 'Post marked as processed',
    };
  }
}
