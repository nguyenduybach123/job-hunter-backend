import { Logger } from '@nestjs/common';
import type {
  ApplicationEmailDraft,
  ExtractedCvData,
  LlmProvider,
} from '../llm.types';

/**
 * Abstract base class for LLM services
 * Implements Template Method Pattern to avoid code duplication
 */
export abstract class BaseLlmService implements LlmProvider {
  protected abstract readonly logger: Logger;
  protected abstract readonly serviceName: string;

  /**
   * Abstract methods - Must be implemented by subclasses
   */
  abstract getAgentModel(): any;
  protected abstract callLlm(
    prompt: string,
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<string>;
  abstract generateEmbedding(text: string): Promise<number[]>;

  /**
   * Extract CV data using LLM
   * Template method - Same workflow for all providers
   */
  async extractCvData(rawText: string): Promise<ExtractedCvData> {
    const prompt = this.buildCvExtractionPrompt(rawText);

    try {
      const response = await this.callLlm(prompt, {
        temperature: 0.3,
        maxTokens: 2000,
      });

      const parsed = this.parseJsonResponse<ExtractedCvData>(response);

      this.logger.log(
        `CV data extracted: ${parsed.skills?.length || 0} skills found`,
      );

      return {
        skills: parsed.skills || [],
        experience: parsed.experience || '',
        education: parsed.education || '',
        desiredRole: parsed.desiredRole || '',
      };
    } catch (error) {
      this.logger.error(`Failed to extract CV data: ${error}`);
      throw new Error('Failed to analyze CV content');
    }
  }

  /**
   * Generate text using LLM
   * Template method
   */
  async generateText(prompt: string): Promise<string> {
    try {
      return await this.callLlm(prompt, {
        temperature: 0.7,
        maxTokens: 1000,
      });
    } catch (error) {
      this.logger.error(`Failed to generate text: ${error}`);
      throw new Error('Failed to generate text');
    }
  }

  /**
   * Draft job application email
   * Template method - Same workflow for all providers
   */
  async draftApplicationEmail(
    cvData: { skills: string[]; experience: string; desiredRole: string },
    jobData: { title: string; company: string; requirements: string },
  ): Promise<ApplicationEmailDraft> {
    const prompt = this.buildEmailDraftPrompt(cvData, jobData);

    try {
      const response = await this.callLlm(prompt, {
        temperature: 0.7,
        maxTokens: 1500,
      });

      const parsed = this.parseJsonResponse<ApplicationEmailDraft>(response);

      return {
        subject: parsed.subject || `Application for ${jobData.title}`,
        content: parsed.content || '',
      };
    } catch (error) {
      this.logger.error(`Failed to draft email: ${error}`);
      throw new Error('Failed to draft application email');
    }
  }

  /**
   * Build CV extraction prompt
   * Protected method - Can be overridden by subclasses if needed
   */
  protected buildCvExtractionPrompt(rawText: string): string {
    return `You are an expert CV/Resume analyzer. Extract the following information from the CV text below and return it as valid JSON only (no markdown, no code blocks).

JSON format:
{
  "skills": ["skill1", "skill2", ...],
  "experience": "summary of work experience",
  "education": "summary of education",
  "desiredRole": "the role they are looking for or most suited for"
}

CV Text:
---
${rawText}
---

Return ONLY valid JSON, nothing else.`;
  }

  /**
   * Build email draft prompt
   * Protected method - Can be overridden by subclasses if needed
   */
  protected buildEmailDraftPrompt(
    cvData: { skills: string[]; experience: string; desiredRole: string },
    jobData: { title: string; company: string; requirements: string },
  ): string {
    return `You are an expert career consultant. Write a professional job application email.

Applicant Info:
- Skills: ${cvData.skills.join(', ')}
- Experience: ${cvData.experience}
- Desired Role: ${cvData.desiredRole}

Job Info:
- Title: ${jobData.title}
- Company: ${jobData.company}
- Requirements: ${jobData.requirements}

Write a personalized, professional email that:
1. Briefly introduces the applicant
2. Highlights relevant skills and experience matching the job
3. Shows enthusiasm for the company
4. Is concise (under 300 words)

Return ONLY valid JSON (no markdown):
{
  "subject": "email subject line",
  "content": "full email body text"
}`;
  }

  /**
   * Parse JSON response from LLM
   * Handles markdown code blocks and other common formatting
   */
  protected parseJsonResponse<T>(response: string): T {
    const cleaned = response
      .trim()
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    try {
      return JSON.parse(cleaned);
    } catch (error) {
      this.logger.error(`Failed to parse JSON: ${cleaned}`);
      throw new Error('Invalid JSON response from LLM');
    }
  }

  /**
   * Safe API call wrapper with error handling
   */
  protected async safeApiCall<T>(
    apiCall: () => Promise<T>,
    errorMessage: string,
  ): Promise<T> {
    try {
      return await apiCall();
    } catch (error) {
      this.logger.error(`${errorMessage}: ${error}`);
      throw new Error(errorMessage);
    }
  }
}
