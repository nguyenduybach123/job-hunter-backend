import { Module } from '@nestjs/common';
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';
import { SearchPostsTool } from './tools/search-posts.tool';
import { GetPostStatsTool } from './tools/get-post-stats.tool';
import { PostsModule } from '../../modules/posts/posts.module';

/**
 * MCP Module provides Model Context Protocol server functionality
 * Exposes tools via SSE transport for LLM integration
 */
@Module({
  imports: [PostsModule], // Import modules containing services used by tools
  controllers: [McpController],
  providers: [
    McpService,
    SearchPostsTool,
    GetPostStatsTool,
    // Register the tool provider
    {
      provide: 'MCP_TOOLS',
      useFactory: (
        searchPostsTool: SearchPostsTool,
        getPostStatsTool: GetPostStatsTool,
      ) => {
        return [searchPostsTool, getPostStatsTool];
      },
      inject: [SearchPostsTool, GetPostStatsTool],
    },
  ],
  exports: [McpService],
})
export class McpModule {
  constructor(
    private readonly mcpService: McpService,
    private readonly searchPostsTool: SearchPostsTool,
    private readonly getPostStatsTool: GetPostStatsTool,
  ) {
    // Register all tools on module initialization
    this.registerTools();
  }

  private registerTools(): void {
    // Register tools with MCP service
    this.mcpService.registerTool(this.searchPostsTool);
    this.mcpService.registerTool(this.getPostStatsTool);
    
    // Add more tools here as needed
    // this.mcpService.registerTool(this.anotherTool);
  }
}
