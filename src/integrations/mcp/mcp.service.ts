import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { IMcpTool } from './interfaces/mcp-tool.interface';

/**
 * MCP Service manages the MCP Server instance and tool registration
 */
@Injectable()
export class McpService implements OnModuleInit {
  private readonly logger = new Logger(McpService.name);
  private server: Server;
  private tools: Map<string, IMcpTool> = new Map();

  constructor() {
    // Initialize MCP Server
    this.server = new Server(
      {
        name: 'job-hunter-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      },
    );

    this.setupRequestHandlers();
  }

  async onModuleInit() {
    this.logger.log('MCP Service initialized');
  }

  /**
   * Register a tool with the MCP server
   */
  registerTool(tool: IMcpTool): void {
    const name = tool.getName();
    if (this.tools.has(name)) {
      this.logger.warn(`Tool ${name} is already registered. Skipping.`);
      return;
    }

    this.tools.set(name, tool);
    this.logger.log(`Registered MCP tool: ${name}`);
  }

  /**
   * Get the MCP Server instance for SSE transport
   */
  getServer(): Server {
    return this.server;
  }

  /**
   * Setup request handlers for MCP protocol
   */
  private setupRequestHandlers(): void {
    // Handle list_tools request
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      this.logger.debug('Received list_tools request');
      return {
        tools: Array.from(this.tools.values()).map((tool) => ({
          name: tool.getName(),
          description: tool.getDescription(),
          inputSchema: tool.getInputSchema(),
        })),
      };
    });

    // Handle call_tool request
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      this.logger.debug(`Received call_tool request for: ${name}`);

      const tool = this.tools.get(name);
      if (!tool) {
        const errorMsg = `Tool not found: ${name}`;
        this.logger.error(errorMsg);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: true,
                message: errorMsg,
                availableTools: Array.from(this.tools.keys()),
              }),
            },
          ],
        };
      }

      try {
        const result = await tool.execute(args || {});
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(result),
            },
          ],
        };
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(`Tool execution error: ${errorMsg}`);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: true,
                message: errorMsg,
                toolName: name,
              }),
            },
          ],
        };
      }
    });
  }

  /**
   * List all registered tools (for direct HTTP calls)
   */
  async listTools() {
    this.logger.debug('Listing tools via direct call');
    return {
      tools: Array.from(this.tools.values()).map((tool) => ({
        name: tool.getName(),
        description: tool.getDescription(),
        inputSchema: tool.getInputSchema(),
      })),
    };
  }

  /**
   * Call a tool directly (for HTTP/JSON calls without SSE)
   */
  async callTool(name: string, args: Record<string, any>) {
    this.logger.debug(`Calling tool directly: ${name}`);

    const tool = this.tools.get(name);
    if (!tool) {
      const errorMsg = `Tool not found: ${name}`;
      this.logger.error(errorMsg);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: true,
              message: errorMsg,
              availableTools: Array.from(this.tools.keys()),
            }),
          },
        ],
      };
    }

    try {
      const result = await tool.execute(args);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify(result),
          },
        ],
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Tool execution error: ${errorMsg}`);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({
              error: true,
              message: errorMsg,
              toolName: name,
            }),
          },
        ],
      };
    }
  }
}
