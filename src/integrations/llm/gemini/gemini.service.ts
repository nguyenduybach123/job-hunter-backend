import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { GoogleGenAI } from '@google/genai';
import { BaseLlmService } from '../base/base-llm.service';

@Injectable()
export class GeminiService extends BaseLlmService {
  protected readonly logger = new Logger(GeminiService.name);
  protected readonly serviceName = 'Gemini';
  private readonly genai: GoogleGenAI;
  private readonly googleAiProvider;
  private readonly modelName = 'gemini-2.5-flash';
  private readonly embeddingModel = 'gemini-embedding-001';

  constructor(private readonly configService: ConfigService) {
    super();
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('GEMINI_API_KEY is not configured!');
      throw new Error('GEMINI_API_KEY is required');
    }

    this.genai = new GoogleGenAI({ apiKey });
    this.googleAiProvider = createGoogleGenerativeAI({ apiKey });
    this.logger.log('GeminiService initialized successfully');
  }

  getAgentModel() {
    return this.googleAiProvider(this.modelName);
  }

  /**
   * Gemini-specific LLM call implementation
   */
  protected async callLlm(
    prompt: string,
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<string> {
    const response = await this.genai.models.generateContent({
      model: this.modelName,
      contents: prompt,
    });
    return response.text?.trim() || '';
  }

  /**
   * Gemini-specific embedding generation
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
}