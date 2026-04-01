# AI Agents Module - MCP Server Implementation

## Overview

This module implements an **Internal MCP (Model Context Protocol) Server** within NestJS. The AI Agent autonomously analyzes job posts and sends application emails by treating existing services as "Tools."

## Architecture

```
src/agents/
├── agents.controller.ts      # REST API endpoint
├── agents.service.ts          # Main orchestration logic (with Vercel AI SDK)
├── agents.service.simple.ts   # Simplified version (without AI SDK)
├── agents.module.ts           # Module configuration
├── dto/
│   ├── create-agent.dto.ts
│   └── process-job-hunting.dto.ts
└── tools/
    └── mcp-tools.ts           # MCP Tool definitions with Zod schemas
```

## Key Features

### 1. **Tool-Based Architecture**
Following MCP standards, the agent treats services as tools:
- `getLatestPosts`: Retrieve scanned job posts from database
- `getUserProfile`: Get user information for personalization
- `generateCoverLetter`: Create personalized application emails
- `sendApplicationEmail`: Send emails to recruiters

### 2. **Multi-Step Reasoning**
Uses high-reasoning LLMs (GPT-4o or Claude-3.5-Sonnet) with Chain-of-Thought:
1. Fetch latest job posts
2. Filter by keywords (Node.js, React, DevOps, etc.)
3. Generate personalized cover letters
4. Send application emails

### 3. **Type Safety**
- Zod schemas for strict input/output validation
- Full TypeScript integration with Prisma models
- Compile-time type checking

## Implementation Versions

### Version 1: Simple Implementation (Recommended for Testing)
File: `agents.service.simple.ts`

**Features:**
- Direct OpenAI API integration
- Function calling with native OpenAI format
- Simpler type handling
- Easier to debug and extend

**Usage:**
```typescript
// In agents.module.ts, use:
AgentsService // This imports agents.service.simple.ts by default
```

### Version 2: Vercel AI SDK Implementation
File: `agents.service.ts`

**Features:**
- Uses `ai` package for advanced orchestration
- Streaming support
- Multi-model support
- More complex but feature-rich

**Note:** Currently has TypeScript compatibility challenges with tool definitions.

## API Documentation

### POST `/agents/process`

Process job hunting workflow automatically.

**Request Body:**
```json
{
  "userId": "user123",
  "keywords": ["Node.js", "React", "TypeScript"],
  "maxJobs": 5
}
```

**Response:**
```json
{
  "success": true,
  "message": "Job hunting process completed",
  "data": {
    "processed": 5,
    "emailsSent": 3,
    "results": [
      {
        "postId": "123",
        "status": "email_sent",
        "emailId": "email_456"
      }
    ]
  }
}
```

## Configuration

### Environment Variables

Add to `.env`:

```env
# AI Configuration
OPENAI_API_KEY=sk-proj-xxxxx

# Optional: For Claude support
ANTHROPIC_API_KEY=sk-ant-xxxxx
```

### Install Dependencies

```bash
pnpm add ai openai zod
pnpm add -D @types/node
```

## Tool Definitions (MCP Standard)

Each tool follows this structure:

```typescript
export const toolName = {
  description: 'What the tool does',
  parameters: z.object({
    param1: z.string().describe('Description'),
    param2: z.number().optional(),
  }),
  execute: async (args) => {
    // Implementation
    return result;
  },
};
```

### Available Tools

1. **getLatestPosts**
   - Fetches recent job posts from database
   - Parameters: `limit` (optional)
   - Returns: Array of posts with id, content, author, email

2. **getUserProfile**
   - Gets user information for email personalization
   - Parameters: `userId`
   - Returns: User profile with name, skills, experience

3. **generateCoverLetter**
   - Creates personalized cover letter using LLM
   - Parameters: `jobDescription`, `userProfile`, `companyName`
   - Returns: Generated cover letter text

4. **sendApplicationEmail**
   - Sends email to recruiter
   - Parameters: `to`, `subject`, `body`
   - Returns: Email send status and ID

## Agent Workflow

```mermaid
graph TD
    A[User Request] --> B[Agent Controller]
    B --> C[Agent Service]
    C --> D{Get Latest Posts}
    D --> E[Analyze with LLM]
    E --> F{Filter by Keywords}
    F --> G[Generate Cover Letter]
    G --> H[Send Email]
    H --> I[Return Results]
```

## Error Handling

All tool executions are wrapped with try-catch blocks:

```typescript
try {
  const result = await tool.execute(args);
  return { success: true, data: result };
} catch (error) {
  return { 
    success: false, 
    error: error.message 
  };
}
```

## Testing

### Manual Testing

Use the provided HTTP file:

```http
POST http://localhost:3000/agents/process
Content-Type: application/json

{
  "userId": "user_123",
  "keywords": ["Node.js", "NestJS", "TypeScript"],
  "maxJobs": 3
}
```

### Integration Testing

```typescript
describe('AgentsService', () => {
  it('should process job hunting workflow', async () => {
    const result = await agentsService.processJobHunting({
      userId: 'test_user',
      keywords: ['React'],
      maxJobs: 1,
    });
    
    expect(result.success).toBe(true);
    expect(result.data.processed).toBeGreaterThan(0);
  });
});
```

## Best Practices

### 1. **Tool Design**
- Keep tools focused and single-purpose
- Add comprehensive descriptions for LLM understanding
- Validate all inputs with Zod schemas
- Return structured data consistently

### 2. **Error Recovery**
- Implement retry logic for transient failures
- Provide meaningful error messages to the LLM
- Log all tool executions for debugging

### 3. **Cost Management**
- Use `maxSteps` to limit LLM iterations
- Cache user profiles and common data
- Monitor token usage in production

### 4. **Type Safety**
- Always infer types from Zod schemas
- Use Prisma-generated types for database entities
- Avoid `any` types

## Extending the Agent

### Adding New Tools

1. Define the tool in `mcp-tools.ts`:

```typescript
export const newTool = {
  description: 'Tool description for LLM',
  parameters: z.object({
    param: z.string(),
  }),
  execute: async (args) => {
    // Implementation
    return result;
  },
};
```

2. Register in `toolsList`:

```typescript
export const toolsList = {
  getLatestPosts,
  getUserProfile,
  generateCoverLetter,
  sendApplicationEmail,
  newTool, // Add here
};
```

3. The agent will automatically discover and use it!

### Customizing Agent Behavior

Modify the system prompt in `agents.service.ts`:

```typescript
const systemPrompt = `You are an expert job application assistant.
Your goal is to find relevant jobs and send personalized applications.

NEW BEHAVIOR: Always prioritize remote jobs...`;
```

## Production Considerations

1. **Rate Limiting**: Add rate limits to prevent API abuse
2. **Queue System**: Use Bull/BullMQ for background processing
3. **Monitoring**: Track success rates, errors, and costs
4. **Caching**: Cache LLM responses for similar requests
5. **Webhooks**: Add webhook notifications for job application status

## Troubleshooting

### Issue: "Tool not found"
- Check tool is exported in `mcp-tools.ts`
- Verify tool is in `toolsList`
- Ensure tool name matches exactly

### Issue: Type errors with AI SDK
- Use the simple implementation (`agents.service.simple.ts`)
- Ensure all dependencies are up to date
- Check Zod schema definitions

### Issue: LLM not calling tools
- Improve tool descriptions
- Add more context in system prompt
- Try different model (GPT-4o vs Claude)

## Resources

- [Model Context Protocol Spec](https://github.com/anthropics/mcp)
- [Vercel AI SDK Docs](https://sdk.vercel.ai/docs)
- [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)
- [Zod Documentation](https://zod.dev)

## License

MIT
