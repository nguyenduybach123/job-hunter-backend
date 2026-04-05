import type { generateText } from 'ai';

export type AiSdkModel = Parameters<typeof generateText>[0]['model'];

export interface ExtractedCvData {
  skills: string[];
  experience: string;
  education: string;
  desiredRole: string;
}

export interface ApplicationEmailDraft {
  subject: string;
  content: string;
}

export interface LlmProvider {
  getAgentModel(): AiSdkModel;
  extractCvData(rawText: string): Promise<ExtractedCvData>;
  generateEmbedding(text: string): Promise<number[]>;
  generateText(prompt: string): Promise<string>;
  draftApplicationEmail(
    cvData: { skills: string[]; experience: string; desiredRole: string },
    jobData: { title: string; company: string; requirements: string },
  ): Promise<ApplicationEmailDraft>;
}

export const LLM_PROVIDER = Symbol('LLM_PROVIDER');