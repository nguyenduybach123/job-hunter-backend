import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiService } from './gemini/gemini.service';
import { OpenAiService } from './openai/openai.service';
import { GroqService } from './groq/groq.service';
import { LLM_PROVIDER, LlmProvider } from './llm.types';

export const llmProviderFactory: Provider = {
  provide: LLM_PROVIDER,
  inject: [ConfigService, GeminiService, OpenAiService, GroqService],
  useFactory: (
    configService: ConfigService,
    geminiService: GeminiService,
    openAiService: OpenAiService,
    groqService: GroqService,
  ): LlmProvider => {
    const providerName = configService
      .get<string>('LLM_PROVIDER', 'gemini')
      .toLowerCase();

    switch (providerName) {
      case 'gemini':
        return geminiService;
      case 'openai':
        return openAiService;
      case 'groq':
        return groqService;
      default:
        throw new Error(
          `Unsupported LLM provider: ${providerName}. Supported values: gemini, openai, groq.`,
        );
    }
  },
};