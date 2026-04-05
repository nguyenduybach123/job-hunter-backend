import { Injectable } from '@nestjs/common';
import { PostsService } from '../../../modules/posts/posts.service';
import { BaseMcpTool } from './base-mcp.tool';

/**
 * MCP Tool for searching posts
 * Demonstrates how to integrate NestJS services with MCP tools
 */
@Injectable()
export class SearchPostsTool extends BaseMcpTool {
  constructor(private readonly postsService: PostsService) {
    super();
  }

  getName(): string {
    return 'search_posts';
  }

  getDescription(): string {
    return 'Search for posts by keyword. Returns paginated results with post content, author, and metadata.';
  }

  getInputSchema() {
    return {
      type: 'object' as const,
      properties: {
        keyword: {
          type: 'string',
          description: 'Keyword to search in post content, author, or keywords array',
        },
        page: {
          type: 'number',
          description: 'Page number (1-indexed, default: 1)',
          default: 1,
        },
        limit: {
          type: 'number',
          description: 'Number of posts per page (default: 20, max: 100)',
          default: 20,
        },
      },
      required: [] as string[], // All parameters are optional
    };
  }

  protected async executeInternal(args: Record<string, unknown>): Promise<unknown> {
    const keyword = args.keyword as string | undefined;
    const page = (args.page as number) || 1;
    const limit = (args.limit as number) || 20;

    // Call the PostsService method
    const result = await this.postsService.findAll({
      keyword,
      page,
      limit,
    });

    return {
      success: true,
      data: result.data,
      meta: result.meta,
      message: `Found ${result.meta.total} posts${keyword ? ` matching "${keyword}"` : ''}`,
    };
  }
}
