/**
 * Interface for MCP Tool implementation
 * Each tool must implement this interface to be registered with MCP Server
 */
export interface IMcpTool {
  /**
   * Unique identifier for the tool
   */
  getName(): string;

  /**
   * Human-readable description of what the tool does
   */
  getDescription(): string;

  /**
   * JSON Schema defining the input parameters
   */
  getInputSchema(): {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };

  /**
   * Execute the tool with given arguments
   * @param args - Arguments matching the input schema
   * @returns Result that will be sent back to the LLM
   */
  execute(args: Record<string, unknown>): Promise<unknown>;
}
