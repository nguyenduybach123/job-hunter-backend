import { Logger } from '@nestjs/common';
import { IMcpTool } from '../interfaces/mcp-tool.interface';

/**
 * Abstract base class for MCP Tools
 * Provides common logging and error handling
 */
export abstract class BaseMcpTool implements IMcpTool {
  protected readonly logger: Logger;

  constructor() {
    this.logger = new Logger(this.constructor.name);
  }

  abstract getName(): string;
  abstract getDescription(): string;
  abstract getInputSchema(): {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };

  /**
   * Execute the tool with error handling
   */
  async execute(args: Record<string, unknown>): Promise<unknown> {
    try {
      this.logger.log(`Executing tool ${this.getName()} with args: ${JSON.stringify(args)}`);
      const result = await this.executeInternal(args);
      this.logger.log(`Tool ${this.getName()} executed successfully`);
      return result;
    } catch (error) {
      this.logger.error(
        `Tool ${this.getName()} execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      // Return error in standardized format for LLM
      return {
        error: true,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        details: error instanceof Error ? error.stack : undefined,
      };
    }
  }

  /**
   * Internal execution logic to be implemented by subclasses
   */
  protected abstract executeInternal(args: Record<string, unknown>): Promise<unknown>;
}
