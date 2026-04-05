import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createGroq } from '@ai-sdk/groq';
import Groq from 'groq-sdk';
import { BaseLlmService } from '../base/base-llm.service';

/**
 * Groq Service supports multiple models:
 * - llama-3.3-70b-versatile (default)
 * - llama-3.1-70b-versatile
 * - llama-3.1-8b-instant
 * - qwen2.5-72b-coder (specialized for code tasks)
 * - mixtral-8x7b-32768
 */
@Injectable()
export class GroqService extends BaseLlmService {
  protected readonly logger = new Logger(GroqService.name);
  protected readonly serviceName = 'Groq';
  private readonly groqClient: Groq;
  private readonly groqAiProvider;
  private readonly modelName: string;

  constructor(private readonly configService: ConfigService) {
    super();
    const apiKey = this.configService.get<string>('GROQ_API_KEY');
    if (!apiKey) {
      this.logger.error('GROQ_API_KEY is not configured!');
      throw new Error('GROQ_API_KEY is required');
    }

    // Get model from config, default to llama-3.3-70b-versatile
    this.modelName = this.configService.get<string>(
      'GROQ_MODEL',
      'llama-3.3-70b-versatile',
    );

    this.groqClient = new Groq({ apiKey });
    this.groqAiProvider = createGroq({ apiKey });
    this.logger.log(
      `GroqService initialized successfully with model: ${this.modelName}`,
    );
  }

  getAgentModel() {
    return this.groqAiProvider(this.modelName);
  }

  /**
   * Groq-specific LLM call implementation
   */
  protected async callLlm(
    prompt: string,
    options?: { temperature?: number; maxTokens?: number },
  ): Promise<string> {
    const response = await this.groqClient.chat.completions.create({
      model: this.modelName,
      messages: [{ role: 'user', content: prompt }],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 1000,
    });
    return response.choices[0]?.message?.content?.trim() || '';
  }

  /**
   * Groq does not support embeddings
   */
  async generateEmbedding(text: string): Promise<number[]> {
    this.logger.error(
      'Groq does not support embedding generation. Use Gemini or OpenAI for embeddings.',
    );
    throw new Error(
      'Groq provider does not support embeddings. Please use GEMINI or OPENAI provider for embedding generation.',
    );
  }
}
