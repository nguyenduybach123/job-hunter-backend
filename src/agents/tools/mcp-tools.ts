import { z } from 'zod';

/**
 * MCP Tool Definitions for Job Hunter AI Agent
 * Following Model Context Protocol standards with Zod schemas
 * 
 * These schemas define the structure and validation rules for each tool.
 * The actual implementation is in AgentsService.
 */

// ============================================
// TOOL 1: Get Latest Posts
// ============================================

export const getLatestPostsSchema = z.object({
  page: z.number().int().min(1).default(1).describe('Page number for pagination'),
  limit: z.number().int().min(1).max(100).default(20).describe('Number of posts per page'),
  keyword: z.string().optional().describe('Optional keyword to filter posts'),
  unprocessedOnly: z
    .boolean()
    .default(true)
    .describe('Only return unprocessed posts (not yet analyzed by agent)'),
});

export type GetLatestPostsInput = z.infer<typeof getLatestPostsSchema>;

export const getLatestPostsToolDefinition = {
  description: `Retrieve posts from the database. Use this tool to scan for new job opportunities.
  Returns posts with content, author, link, and keywords. Filter by unprocessedOnly=true to get fresh posts.`,
  parameters: getLatestPostsSchema,
};

// ============================================
// TOOL 2: Analyze Job Post
// ============================================

export const analyzeJobPostSchema = z.object({
  postId: z.string().uuid().describe('UUID of the post to analyze'),
  targetKeywords: z
    .array(z.string())
    .min(1)
    .describe('Keywords to match (e.g., ["Node.js", "React", "DevOps"])'),
  minMatchCount: z
    .number()
    .int()
    .min(1)
    .default(1)
    .describe('Minimum number of keywords that must match'),
});

export type AnalyzeJobPostInput = z.infer<typeof analyzeJobPostSchema>;

export interface AnalyzeJobPostOutput {
  postId: string;
  isQualified: boolean;
  matchedKeywords: string[];
  matchCount: number;
  reasoning: string;
}

export const analyzeJobPostToolDefinition = {
  description: `Analyze a single post to determine if it's a qualified job opportunity.
  Checks if the post content matches target keywords and returns analysis results.
  Mark the post as processed after analysis.`,
  parameters: analyzeJobPostSchema,
};

// ============================================
// TOOL 3: Generate Cover Letter
// ============================================

export const generateCoverLetterSchema = z.object({
  postId: z.string().uuid().describe('UUID of the job post'),
  postContent: z.string().describe('Content of the job post'),
  applicantName: z.string().describe('Name of the job applicant'),
  applicantSkills: z
    .array(z.string())
    .describe('List of applicant skills (e.g., ["NestJS", "React", "AWS"])'),
  tone: z
    .enum(['formal', 'casual', 'enthusiastic'])
    .default('formal')
    .describe('Tone of the cover letter'),
});

export type GenerateCoverLetterInput = z.infer<typeof generateCoverLetterSchema>;

export interface GenerateCoverLetterOutput {
  postId: string;
  coverLetter: string;
  subject: string;
}

export const generateCoverLetterToolDefinition = {
  description: `Generate a personalized cover letter for a job application.
  Uses LLM to create compelling, contextual application email based on job post content and applicant profile.
  Returns both subject line and cover letter body in HTML format.`,
  parameters: generateCoverLetterSchema,
};

// ============================================
// TOOL 4: Send Application Email
// ============================================

export const sendApplicationEmailSchema = z.object({
  postId: z.string().uuid().describe('UUID of the job post being applied to'),
  recipientEmail: z.string().email().describe('Email address of the recruiter'),
  subject: z.string().min(1).max(200).describe('Email subject line'),
  content: z.string().min(1).describe('Email body (HTML supported)'),
});

export type SendApplicationEmailInput = z.infer<typeof sendApplicationEmailSchema>;

export interface SendApplicationEmailOutput {
  postId: string;
  success: boolean;
  messageId?: string;
  error?: string;
}

export const sendApplicationEmailToolDefinition = {
  description: `Send the application email to the recruiter.
  Uses the EmailService to deliver the cover letter. Tracks success/failure status.
  Only use this after generating a cover letter and confirming post has valid email.`,
  parameters: sendApplicationEmailSchema,
};

// ============================================
// TOOL 5: Mark Post as Processed
// ============================================

export const markPostProcessedSchema = z.object({
  postId: z.string().uuid().describe('UUID of the post to mark as processed'),
  wasJobPost: z.boolean().describe('Whether the post was identified as a job posting'),
  wasApplied: z.boolean().default(false).describe('Whether application email was sent'),
});

export type MarkPostProcessedInput = z.infer<typeof markPostProcessedSchema>;

export const markPostProcessedToolDefinition = {
  description: `Mark a post as processed to avoid re-analyzing it in future runs.
  Updates the post status in database. Call this after completing analysis regardless of outcome.`,
  parameters: markPostProcessedSchema,
};

// ============================================
// Export all tool definitions
// ============================================

export const toolDefinitions = {
  getLatestPosts: getLatestPostsToolDefinition,
  analyzeJobPost: analyzeJobPostToolDefinition,
  generateCoverLetter: generateCoverLetterToolDefinition,
  sendApplicationEmail: sendApplicationEmailToolDefinition,
  markPostProcessed: markPostProcessedToolDefinition,
} as const;

export type MCPToolName = keyof typeof toolDefinitions;

