import {
  Controller,
  Post,
  Req,
  Res,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { McpService } from './mcp.service';

/**
 * MCP Controller handles SSE endpoint for MCP protocol communication
 */
@ApiTags('MCP')
@Controller('mcp')
export class McpController {
  private readonly logger = new Logger(McpController.name);

  constructor(private readonly mcpService: McpService) {}

  /**
   * SSE endpoint for MCP protocol
   * This endpoint establishes a Server-Sent Events connection for bidirectional MCP communication
   */
  @Post('sse')
  @ApiOperation({
    summary: 'MCP SSE Transport Endpoint',
    description:
      'Establishes SSE connection for Model Context Protocol communication. LLM clients connect here to discover and call tools.',
  })
  @ApiResponse({
    status: 200,
    description: 'SSE connection established successfully',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to establish SSE connection',
  })
  async handleSse(@Req() req: Request, @Res() res: Response): Promise<void> {
    try {
      this.logger.log('New MCP SSE connection request received');

      // Set SSE headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.flushHeaders();

      // Create SSE transport
      const transport = new SSEServerTransport('/mcp/message', res);

      // Connect the transport to the MCP server
      const server = this.mcpService.getServer();
      await server.connect(transport);

      this.logger.log('MCP SSE connection established successfully');

      // Handle connection close
      req.on('close', () => {
        this.logger.log('MCP SSE connection closed by client');
        transport.close();
      });

      req.on('error', (error) => {
        this.logger.error(`MCP SSE connection error: ${error.message}`);
        transport.close();
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to establish MCP SSE connection: ${errorMsg}`);

      if (!res.headersSent) {
        throw new HttpException(
          {
            message: 'Failed to establish MCP connection',
            error: errorMsg,
          },
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    }
  }

  /**
   * Message endpoint for client POST requests (part of SSE transport)
   */
  @Post('message')
  @ApiOperation({
    summary: 'MCP Message Endpoint',
    description: 'Handles POST messages from MCP clients over SSE transport',
  })
  async handleMessage(@Req() req: Request, @Res() res: Response): Promise<void> {
    try {
      this.logger.debug('Received MCP message from client');
      
      // The SSE transport will handle this automatically
      // We just need to provide the endpoint
      res.status(200).send({ success: true });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to handle MCP message: ${errorMsg}`);
      
      throw new HttpException(
        {
          message: 'Failed to process MCP message',
          error: errorMsg,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Direct HTTP/JSON endpoint for testing tools (bypasses SSE)
   * Use this for simple request/response testing
   */
  @Post('call')
  @ApiOperation({
    summary: 'Direct MCP Tool Call (Testing)',
    description: 'Direct HTTP/JSON endpoint for calling MCP tools without SSE. Useful for testing and simple integrations.',
  })
  @ApiResponse({
    status: 200,
    description: 'Tool executed successfully',
  })
  async handleDirectCall(@Req() req: Request): Promise<any> {
    try {
      const { method, params } = req.body;
      this.logger.debug(`Direct call - Method: ${method}`);

      // Handle list_tools
      if (method === 'tools/list') {
        const result = await this.mcpService.listTools();
        return {
          jsonrpc: '2.0',
          id: req.body.id || 1,
          result,
        };
      }

      // Handle call_tool
      if (method === 'tools/call') {
        const result = await this.mcpService.callTool(
          params.name,
          params.arguments || {},
        );
        return {
          jsonrpc: '2.0',
          id: req.body.id || 1,
          result,
        };
      }

      throw new HttpException(
        { message: `Unknown method: ${method}` },
        HttpStatus.BAD_REQUEST,
      );
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Direct call failed: ${errorMsg}`);

      return {
        jsonrpc: '2.0',
        id: req.body.id || 1,
        error: {
          code: -32603,
          message: errorMsg,
        },
      };
    }
  }
}
