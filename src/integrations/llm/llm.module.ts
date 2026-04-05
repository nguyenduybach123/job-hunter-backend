import { Global, Module } from '@nestjs/common';
import { GeminiService } from './gemini/gemini.service';
import { LLM_PROVIDER } from './llm.types';
import { OpenAiService } from './openai/openai.service';
import { GroqService } from './groq/groq.service';
import { llmProviderFactory } from './llm.provider';

@Global()
@Module({
  providers: [GeminiService, OpenAiService, GroqService, llmProviderFactory],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}