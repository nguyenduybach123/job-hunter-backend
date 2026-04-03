import {
  Controller,
  Post,
  Body,
  Res,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';
import { IsArray, IsString, IsOptional } from 'class-validator';
import type { Response } from 'express';
import { AgentService } from './agent.service';

class ChatRequestDto {
  @IsArray()
  messages: Array<{ role: string; content: string }>;

  @IsOptional()
  @IsString()
  userId: string;
}

@ApiTags('Agent')
@Controller('api/agent')
export class AgentController {
  private readonly logger = new Logger(AgentController.name);

  constructor(private readonly agentService: AgentService) {}

  @Post('chat')
  @ApiOperation({ summary: 'Chat with the AI Agent (streaming SSE)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        messages: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              role: { type: 'string', enum: ['user', 'assistant'] },
              content: { type: 'string' },
            },
          },
        },
        userId: { type: 'string' },
      },
      required: ['messages', 'userId'],
    },
  })
  @ApiResponse({ status: 200, description: 'SSE stream of agent responses' })
  async chat(@Body() body: ChatRequestDto, @Res() res: Response) {
    try {
      const userId = body.userId || 'demo-user-id';
      this.logger.log(`Agent chat request from user ${userId}`);

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.flushHeaders();

      await this.agentService.runAgent(body.messages, userId, res);

      res.end();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Agent chat failed: ${msg}`);
      if (!res.headersSent) {
        throw new HttpException(
          { message: 'Agent processing failed', error: msg },
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
      res.write(`data: ${JSON.stringify({ type: 'error', content: msg })}\n\n`);
      res.end();
    }
  }
}
