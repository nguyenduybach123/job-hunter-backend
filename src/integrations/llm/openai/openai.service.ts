import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createOpenAI } from '@ai-sdk/openai';
import OpenAI from 'openai';
import { BaseLlmService } from '../base/base-llm.service';

/**
 * OpenAI Service supports GPT models:
 * - gpt-4o (recommended)
 * - gpt-4-turbo
 * - gpt-3.5-turbo
 */
@Injectable()
export class OpenAiService extends BaseLlmService {
  protected readonly logger = new Logger(OpenAiService.name);
  protected readonly serviceName = 'OpenAI';
  private readonly openaiClient: OpenAI;
  private readonly openaiAiProvider;
  private readonly modelName: string;
  private readonly embeddingModel = 'text-embedding-3-small';

  constructor(private readonly configService: ConfigService) {
    super();
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      this.logger.error('OPENAI_API_KEY is not configured!');
      throw new Error('OPENAI_API_KEY is required');
    }

    // Get model from config, default to gpt-4o
    this.modelName = this.configService.get<string>('OPENAI_MODEL', 'gpt-4o');

    this.openaiClient = new OpenAI({ apiKey });
    this.openaiAiProvider = createOpenAI({ apiKey });
    this.logger.log(
      `OpenAiService initialized successfully with model: ${this.modelName}`,
    );
  }

  getAgentModel() {
    return this.openaiAiProvider(this.modelName);
  }

  /**
   * OpenAI-specific LLM call implementation
   */
  protected async callLlm(
    prompt: string,
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<string> {
    const response = await this.openaiClient.chat.completions.create({
      model: this.modelName,
      messages: [{ role: 'user', content: prompt }],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1000,
    });
    return response.choices[0]?.message?.content?.trim() || '';
  }

  /**
   * OpenAI-specific embedding generation
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.openaiClient.embeddings.create({
        model: this.embeddingModel,
        input: text,
      });

      const embedding = response.data[0]?.embedding;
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