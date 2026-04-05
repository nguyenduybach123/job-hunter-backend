# MCP Server Integration Guide

## Overview

This project integrates **Model Context Protocol (MCP)** server functionality directly into NestJS, allowing Large Language Models (LLMs) to discover and execute tools via SSE transport.

## Architecture

```
src/integrations/mcp/
├── mcp.module.ts              # NestJS module for MCP
├── mcp.controller.ts          # SSE endpoint controller
├── mcp.service.ts             # MCP server logic & tool registry
├── interfaces/
│   └── mcp-tool.interface.ts  # Tool interface contract
└── tools/
    ├── base-mcp.tool.ts       # Abstract base class for tools
    ├── search-posts.tool.ts   # Example: Search posts tool
    └── get-post-stats.tool.ts # Example: Get statistics tool
```

## Key Components

### 1. MCP Service (`mcp.service.ts`)

Manages the MCP Server instance and tool registration:

```typescript
@Injectable()
export class McpService {
  private server: Server;
  private tools: Map<string, IMcpTool>;

  registerTool(tool: IMcpTool): void { ... }
  getServer(): Server { ... }
}
```

- Initializes MCP Server with capabilities
- Registers tools dynamically
- Handles `list_tools` and `call_tool` requests

### 2. MCP Controller (`mcp.controller.ts`)

Provides SSE endpoints for MCP communication:

**POST `/mcp/sse`** - Establishes SSE connection for bidirectional communication  
**POST `/mcp/message`** - Receives client messages

### 3. Base Tool Class (`base-mcp.tool.ts`)

Abstract class providing common functionality:

```typescript
export abstract class BaseMcpTool implements IMcpTool {
  abstract getName(): string;
  abstract getDescription(): string;
  abstract getInputSchema(): { ... };
  protected abstract executeInternal(args: Record<string, unknown>): Promise<unknown>;
}
```

**Features:**
- Automatic error handling and logging
- Standardized error format for LLM
- Template method pattern for execution

## Creating a New Tool

### Step 1: Create Tool Class

```typescript
import { Injectable } from '@nestjs/common';
import { YourService } from '../../../modules/your-module/your.service';
import { BaseMcpTool } from './base-mcp.tool';

@Injectable()
export class YourCustomTool extends BaseMcpTool {
  constructor(private readonly yourService: YourService) {
    super();
  }

  getName(): string {
    return 'your_tool_name';
  }

  getDescription(): string {
    return 'Clear description of what this tool does';
  }

  getInputSchema() {
    return {
      type: 'object' as const,
      properties: {
        param1: {
          type: 'string',
          description: 'Parameter description',
        },
        param2: {
          type: 'number',
          description: 'Another parameter',
          default: 10,
        },
      },
      required: ['param1'] as string[],
    };
  }

  protected async executeInternal(args: Record<string, unknown>): Promise<unknown> {
    const param1 = args.param1 as string;
    const param2 = (args.param2 as number) || 10;

    // Call your service
    const result = await this.yourService.someMethod(param1, param2);

    return {
      success: true,
      data: result,
      message: 'Operation completed successfully',
    };
  }
}
```

### Step 2: Register Tool in Module

Update `mcp.module.ts`:

```typescript
import { YourCustomTool } from './tools/your-custom.tool';
import { YourModule } from '../../modules/your-module/your.module';

@Module({
  imports: [PostsModule, YourModule], // Add your module
  providers: [
    McpService,
    SearchPostsTool,
    GetPostStatsTool,
    YourCustomTool, // Add your tool
  ],
})
export class McpModule {
  constructor(
    private readonly mcpService: McpService,
    private readonly yourCustomTool: YourCustomTool,
  ) {
    this.registerTools();
  }

  private registerTools(): void {
    this.mcpService.registerTool(this.searchPostsTool);
    this.mcpService.registerTool(this.getPostStatsTool);
    this.mcpService.registerTool(this.yourCustomTool); // Register
  }
}
```

## Using NestJS Dependency Injection

All tools are NestJS providers and can inject any service:

```typescript
@Injectable()
export class ComplexTool extends BaseMcpTool {
  constructor(
    private readonly prisma: PrismaService,
    private readonly postsService: PostsService,
    private readonly jobService: JobService,
    private readonly configService: ConfigService,
  ) {
    super();
  }

  protected async executeInternal(args: Record<string, unknown>): Promise<unknown> {
    // Access all injected services
    const config = this.configService.get('SOME_KEY');
    const posts = await this.postsService.findAll({ page: 1, limit: 10 });
    // ...
  }
}
```

## Error Handling

The `BaseMcpTool` automatically catches errors and returns standardized format:

**Success Response:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed"
}
```

**Error Response:**
```json
{
  "error": true,
  "message": "Detailed error message",
  "details": "Stack trace (if available)"
}
```

### Custom Error Handling

Override `executeInternal` to handle specific errors:

```typescript
protected async executeInternal(args: Record<string, unknown>): Promise<unknown> {
  try {
    const result = await this.service.riskyOperation(args);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof NotFoundException) {
      return {
        error: true,
        message: 'Resource not found',
        suggestion: 'Try different search parameters',
      };
    }
    throw error; // Let base class handle other errors
  }
}
```

## Connecting LLM Clients

### Claude Desktop Configuration

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "job-hunter": {
      "url": "http://localhost:3000/mcp/sse",
      "transport": "sse"
    }
  }
}
```

### Generic MCP Client

```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';

const transport = new SSEClientTransport(
  new URL('http://localhost:3000/mcp/sse')
);

const client = new Client({
  name: 'my-llm-client',
  version: '1.0.0',
}, {
  capabilities: {}
});

await client.connect(transport);

// List available tools
const tools = await client.listTools();
console.log(tools);

// Call a tool
const result = await client.callTool({
  name: 'search_posts',
  arguments: { keyword: 'developer', limit: 5 }
});
console.log(result);
```

## Testing Tools

### Manual Testing with cURL

```bash
# Establish SSE connection
curl -X POST http://localhost:3000/mcp/sse \
  -H "Content-Type: application/json" \
  --no-buffer

# Send list_tools request
curl -X POST http://localhost:3000/mcp/message \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/list",
    "id": 1
  }'

# Call a tool
curl -X POST http://localhost:3000/mcp/message \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "method": "tools/call",
    "params": {
      "name": "search_posts",
      "arguments": { "keyword": "developer" }
    },
    "id": 2
  }'
```

### Unit Testing

```typescript
import { Test } from '@nestjs/testing';
import { SearchPostsTool } from './search-posts.tool';
import { PostsService } from '../../../modules/posts/posts.service';

describe('SearchPostsTool', () => {
  let tool: SearchPostsTool;
  let postsService: PostsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        SearchPostsTool,
        {
          provide: PostsService,
          useValue: {
            findAll: jest.fn(),
          },
        },
      ],
    }).compile();

    tool = module.get<SearchPostsTool>(SearchPostsTool);
    postsService = module.get<PostsService>(PostsService);
  });

  it('should search posts successfully', async () => {
    const mockResult = {
      data: [{ id: '1', content: 'test' }],
      meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
    };

    jest.spyOn(postsService, 'findAll').mockResolvedValue(mockResult);

    const result = await tool.execute({ keyword: 'test' });

    expect(result).toEqual({
      success: true,
      data: mockResult.data,
      meta: mockResult.meta,
      message: 'Found 1 posts matching "test"',
    });
  });
});
```

## Best Practices

1. **Tool Naming**: Use snake_case for tool names (e.g., `search_posts`, `get_user_info`)
2. **Descriptions**: Be clear and specific about what the tool does
3. **Input Schema**: Provide detailed descriptions for all parameters
4. **Error Messages**: Return user-friendly error messages suitable for LLM consumption
5. **Logging**: Use the built-in logger for debugging
6. **Validation**: Validate input parameters before processing
7. **Performance**: Consider caching or rate limiting for expensive operations

## Troubleshooting

### SSE Connection Issues

- Check CORS settings in your NestJS app
- Verify the endpoint URL is accessible
- Check firewall/proxy settings

### Tool Not Found

- Ensure tool is registered in `McpModule.registerTools()`
- Check tool name matches exactly (case-sensitive)
- Verify module imports are correct

### Dependency Injection Errors

- Ensure required modules are imported in `McpModule`
- Check service is exported from its module
- Verify provider is decorated with `@Injectable()`

## Advanced: Dynamic Tool Loading

For loading tools dynamically from database or config:

```typescript
@Module({ ... })
export class McpModule implements OnModuleInit {
  constructor(
    private readonly mcpService: McpService,
    private readonly moduleRef: ModuleRef,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const enabledTools = this.configService.get<string[]>('ENABLED_TOOLS') || [];
    
    for (const toolName of enabledTools) {
      const ToolClass = await this.loadToolClass(toolName);
      const toolInstance = this.moduleRef.get(ToolClass, { strict: false });
      this.mcpService.registerTool(toolInstance);
    }
  }

  private async loadToolClass(name: string): Promise<Type<IMcpTool>> {
    // Dynamic import logic
  }
}
```

## Resources

- [MCP Official Documentation](https://modelcontextprotocol.io/introduction)
- [MCP SDK GitHub](https://github.com/modelcontextprotocol/sdk)
- [NestJS Dependency Injection](https://docs.nestjs.com/fundamentals/custom-providers)
