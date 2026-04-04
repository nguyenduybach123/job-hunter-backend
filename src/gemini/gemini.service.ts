import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly genai: GoogleGenAI;
  private readonly modelName = 'gemini-2.5-flash';
  private readonly embeddingModel = 'gemini-embedding-001';

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('GEMINI_API_KEY is not configured!');
      throw new Error('GEMINI_API_KEY is required');
    }
    this.genai = new GoogleGenAI({ apiKey });
    this.logger.log('GeminiService initialized successfully');
  }

  /**
   * Extract structured CV data from raw text using Gemini 2.0
   */
  async extractCvData(rawText: string): Promise<{
    skills: string[];
    experience: string;
    education: string;
    desiredRole: string;
  }> {
    const prompt = `You are an expert CV/Resume analyzer. Extract the following information from the CV text below and return it as valid JSON only (no markdown, no code blocks).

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

    try {
      const response = await this.genai.models.generateContent({
        model: this.modelName,
        contents: prompt,
      });

      const text = response.text?.trim() || '{}';
      // Clean potential markdown code blocks
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);

      this.logger.log(`CV data extracted: ${parsed.skills?.length || 0} skills found`);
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
   * Generate embedding vector (3072 dimensions) using gemini-embedding-001
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.genai.models.embedContent({
        model: this.embeddingModel,
        contents: text,
      });

      const embedding = response.embeddings?.[0]?.values;
      if (!embedding || embedding.length === 0) {
        throw new Error('Empty embedding returned');
      }

      this.logger.debug(`Embedding generated: ${embedding.length} dimensions`);
      return embedding;
    } catch (error) {
      this.logger.error(`Failed to generate embedding: ${error}`);
      throw new Error('Failed to generate embedding');
    }
  }

  /**
   * Generate text using Gemini (general purpose)
   */
  async generateText(prompt: string): Promise<string> {
    try {
      const response = await this.genai.models.generateContent({
        model: this.modelName,
        contents: prompt,
      });
      return response.text?.trim() || '';
    } catch (error) {
      this.logger.error(`Failed to generate text: ${error}`);
      throw new Error('Failed to generate text');
    }
  }

  /**
   * Draft personalized application email
   */
  async draftApplicationEmail(
    cvData: { skills: string[]; experience: string; desiredRole: string },
    jobData: { title: string; company: string; requirements: string },
  ): Promise<{ subject: string; content: string }> {
    const prompt = `You are an expert career consultant. Write a professional job application email.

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

    try {
      const response = await this.genai.models.generateContent({
        model: this.modelName,
        contents: prompt,
      });

      const text = response.text?.trim() || '{}';
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const parsed = JSON.parse(cleaned);

      return {
        subject: parsed.subject || `Application for ${jobData.title}`,
        content: parsed.content || '',
      };
    } catch (error) {
      this.logger.error(`Failed to draft email: ${error}`);
      throw new Error('Failed to draft application email');
    }
  }
}
