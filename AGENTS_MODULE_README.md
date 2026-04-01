# AI Agent Module - Job Hunter MCP Server

## Overview

The **AI Agent Module** is an internal MCP (Model Context Protocol) Server implementation within NestJS that automates the job hunting process. It uses the Vercel AI SDK to orchestrate intelligent workflows, treating existing NestJS services as "Tools" to analyze social media posts and automatically send job application emails.

## Architecture

```
src/agents/
├── tools/
│   └── mcp-tools.ts          # MCP Tool definitions with Zod schemas
├── dto/
│   ├── create-agent.dto.ts
│   └── process-job-hunting.dto.ts  # Request/Response DTOs
├── agents.module.ts          # Module with DI setup
├── agents.service.ts         # Core orchestration logic
└── agents.controller.ts      # REST API endpoints
```

## Key Components

### 1. **MCP Tools** (`tools/mcp-tools.ts`)

Defines 5 tools following MCP standards with Zod validation:

| Tool                    | Description                                    | Input Schema                           |
| ----------------------- | ---------------------------------------------- | -------------------------------------- |
| `getLatestPosts`        | Retrieve posts from database                   | page, limit, keyword, unprocessedOnly  |
| `analyzeJobPost`        | Analyze if a post is a qualified job           | postId, targetKeywords, minMatchCount  |
| `generateCoverLetter`   | Generate personalized application email        | postId, postContent, applicantName, etc|
| `sendApplicationEmail`  | Send email via EmailService                    | postId, recipientEmail, subject, content|
| `markPostProcessed`     | Mark post as processed in database             | postId, wasJobPost, wasApplied         |

### 2. **AgentsService** (`agents.service.ts`)

Core orchestration layer that:
- Integrates Vercel AI SDK (`generateText` with `gpt-4o`)
- Implements tool execution logic using NestJS services
- Provides `processJobHunting()` main workflow
- Enables `maxSteps` for multi-step LLM reasoning

**Dependencies:**
- `EmailService` - Send application emails
- `PostsService` - Query and filter posts
- `PrismaService` - Direct database access for post updates
- `ConfigService` - Access OpenAI API key

### 3. **AgentsController** (`agents.controller.ts`)

Exposes REST endpoints:

#### **POST** `/agents/process`
Trigger automated job hunting process

**Request Body:**
```json
{
  "keywords": ["Node.js", "NestJS", "React", "TypeScript"],
  "limit": 50,
  "dryRun": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Job hunting process completed successfully",
  "data": {
    "processed": 50,
    "jobsFound": 12,
    "emailsSent": 8
  },
  "errors": []
}
```

#### **POST** `/agents/tools/execute` (Dev/Testing)
Manually execute a single tool

**Request Body:**
```json
{
  "toolName": "getLatestPosts",
  "args": {
    "page": 1,
    "limit": 10,
    "unprocessedOnly": true
  }
}
```

## Workflow

The AI Agent follows this automated workflow:

1. **Fetch Posts** → Use `getLatestPosts` to retrieve unprocessed posts
2. **Filter Jobs** → Analyze each post with LLM reasoning to identify job opportunities
3. **Generate Cover Letters** → Create personalized emails for qualified jobs
4. **Send Applications** → Dispatch emails via `EmailService` (if email available)
5. **Mark Processed** → Update post status to avoid re-processing

## Configuration

### Environment Variables

Add to your `.env` file:

```bash
# OpenAI Configuration (Required)
OPENAI_API_KEY=sk-...your-api-key...

# Email Configuration (Inherited from EmailModule)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Database (Inherited from PrismaModule)
DATABASE_URL=postgresql://...
```

### Default Settings

```typescript
// In agents.service.ts
const defaultKeywords = ['Node.js', 'NestJS', 'React', 'TypeScript', 'DevOps'];
const defaultLimit = 50;
const defaultModel = 'gpt-4o';
const maxSteps = 10; // Multi-step reasoning
```

## Usage Examples

### 1. Trigger Job Hunting from API

```bash
curl -X POST http://localhost:3000/agents/process \
  -H "Content-Type: application/json" \
  -d '{
    "keywords": ["NestJS", "TypeScript", "AWS"],
    "limit": 100,
    "dryRun": false
  }'
```

### 2. Test Individual Tool

```bash
curl -X POST http://localhost:3000/agents/tools/execute \
  -H "Content-Type: application/json" \
  -d '{
    "toolName": "analyzeJobPost",
    "args": {
      "postId": "uuid-here",
      "targetKeywords": ["NestJS", "React"],
      "minMatchCount": 1
    }
  }'
```

### 3. Programmatic Usage

```typescript
// In another service/controller
import { AgentsService } from './agents/agents.service';

@Injectable()
export class JobSchedulerService {
  constructor(private readonly agentsService: AgentsService) {}

  @Cron('0 9 * * *') // Run daily at 9 AM
  async scheduledJobHunt() {
    await this.agentsService.processJobHunting({
      keywords: ['Node.js', 'React'],
      limit: 50,
      dryRun: false,
    });
  }
}
```

## Type Safety

All tools have strict Zod schemas ensuring type safety between:
- Client requests → Controller DTOs
- Tool parameters → Service implementations
- Prisma models → Tool inputs/outputs

```typescript
// Example: Type-safe tool output
interface AnalyzeJobPostOutput {
  postId: string;
  isQualified: boolean;
  matchedKeywords: string[];
  matchCount: number;
  reasoning: string;
}
```

## Error Handling

- **Tool-level:** Each tool wraps execution in try-catch with detailed logging
- **Service-level:** Main workflow captures errors and returns in response
- **Controller-level:** HTTP exceptions for invalid requests

```typescript
// Tool error handling pattern
try {
  // Execute tool logic
} catch (error) {
  this.logger.error(`Tool[toolName] failed: ${error.message}`);
  throw error; // or return error object
}
```

## Extending the System

### Add a New Tool

1. **Define Schema** in `mcp-tools.ts`:
```typescript
export const newToolSchema = z.object({
  param1: z.string(),
  param2: z.number(),
});

export const newToolDefinition = {
  description: 'What this tool does',
  parameters: newToolSchema,
};
```

2. **Implement Tool** in `agents.service.ts`:
```typescript
private buildTools() {
  return {
    // ... existing tools
    newTool: {
      description: toolDefinitions.newTool.description,
      parameters: toolDefinitions.newTool.parameters,
      execute: async (args) => {
        // Implementation
      },
    },
  };
}
```

3. **Update LLM Prompt** to guide when to use the new tool

### Use Different LLM Models

```typescript
// In agents.service.ts
import { anthropic } from '@ai-sdk/anthropic';

const result = await generateText({
  model: anthropic('claude-3-5-sonnet-20241022'), // Switch model
  tools,
  // ...
});
```

## Performance Considerations

- **Rate Limiting:** OpenAI has rate limits; consider batch processing
- **Database Queries:** Use pagination with `limit` parameter
- **Email Throttling:** EmailService includes delays in bulk operations
- **LLM Costs:** Monitor token usage, especially with `maxSteps`

## Testing

### Unit Tests

```typescript
describe('AgentsService', () => {
  it('should process job hunting workflow', async () => {
    const result = await service.processJobHunting({
      keywords: ['NestJS'],
      limit: 10,
      dryRun: true,
    });
    expect(result.processed).toBeGreaterThan(0);
  });
});
```

### Integration Tests

Test individual tools via the `/agents/tools/execute` endpoint.

## Monitoring & Logging

All tool executions are logged with:
- Tool name and input parameters
- Execution results (success/failure)
- Performance metrics (posts processed, emails sent)

```typescript
// Log output example
[AgentsService] Tool[getLatestPosts]: Fetching posts (page=1, limit=50)
[AgentsService] Tool[getLatestPosts]: Found 23 posts
[AgentsService] Tool[analyzeJobPost]: Post abc123 - Qualified: true (3/5 keywords)
```

## Security Best Practices

1. **API Key Management:** Store `OPENAI_API_KEY` in environment variables
2. **Input Validation:** All DTOs use class-validator decorators
3. **Rate Limiting:** Implement rate limiting on controller endpoints
4. **Dry Run Mode:** Test workflows without sending actual emails

## Troubleshooting

### Issue: "OPENAI_API_KEY not found"
**Solution:** Add the key to `.env` and restart the server.

### Issue: "Tool execution failed"
**Solution:** Check logs for specific tool errors. Verify service dependencies are properly injected.

### Issue: "No posts found"
**Solution:** Ensure posts exist in database and set `unprocessedOnly: false` to include already processed posts.

## API Documentation

Full API documentation is available via Swagger:
- **URL:** `http://localhost:3000/api`
- **Tags:** Look for "agents" tag in Swagger UI

## License

Same as parent project.

## Support

For questions or issues related to the AI Agent module, refer to:
- Main README: `README.md`
- Email Module Docs: `EMAIL_MODULE_README.md`
- Posts Module Docs: `POSTS_MODULE_README.md`
