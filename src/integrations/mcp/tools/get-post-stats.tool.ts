import { Injectable } from '@nestjs/common';
import { PostsService } from '../../../modules/posts/posts.service';
import { BaseMcpTool } from './base-mcp.tool';

/**
 * MCP Tool for getting post statistics
 * Simple example showing a no-parameter tool
 */
@Injectable()
export class GetPostStatsTool extends BaseMcpTool {
  constructor(private readonly postsService: PostsService) {
    super();
  }

  getName(): string {
    return 'get_post_stats';
  }

  getDescription(): string {
    return 'Get statistics about posts including total count, processed count, and job posts count.';
  }

  getInputSchema() {
    return {
      type: 'object' as const,
      properties: {},
      required: [] as string[],
    };
  }

  protected async executeInternal(_args: Record<string, unknown>): Promise<unknown> {
    const stats = await this.postsService.getStats();

    return {
      success: true,
      data: stats,
      message: 'Post statistics retrieved successfully',
    };
  }
}
