# AI Agent Quick Start Guide

This guide will help you quickly set up and test the AI Agent MCP Server for automated job hunting.

## Prerequisites

✅ Node.js 18+ installed  
✅ pnpm installed  
✅ PostgreSQL database (local or Supabase)  
✅ OpenAI API key  
✅ Gmail account with App Password (for sending emails)

## Step 1: Install Dependencies

```bash
pnpm install
```

All required packages are already installed:
- `ai` - Vercel AI SDK
- `zod` - Schema validation
- `openai` - OpenAI client
- `@ai-sdk/openai` - OpenAI adapter for Vercel AI SDK

## Step 2: Configure Environment

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` and add your keys:
```bash
# Required for AI Agent
OPENAI_API_KEY=sk-proj-...your-key...

# Required for Email
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Database
DATABASE_URL=postgresql://...
```

### Getting Keys:

**OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy and paste into `.env`
4. Note: OpenAI charges per token usage

**Gmail App Password:**
1. Enable 2-Factor Authentication on your Google Account
2. Go to https://myaccount.google.com/apppasswords
3. Generate a new App Password
4. Copy the 16-character password (no spaces)

## Step 3: Set Up Database

```bash
# Generate Prisma client
pnpm prisma:generate

# Run migrations
pnpm prisma:migrate

# (Optional) Open Prisma Studio to view data
pnpm prisma:studio
```

## Step 4: Start the Server

```bash
# Development mode with hot reload
pnpm start:dev
```

Server will start on `http://localhost:3000`

## Step 5: Verify Setup

### Check Swagger Documentation

Open http://localhost:3000/api and look for the "agents" tag.

### Test Health Endpoint

```bash
curl http://localhost:3000
```

## Step 6: Create Sample Data

Use the provided HTTP test file or manually insert some test posts:

```bash
# Using the test file (VS Code REST Client extension)
# Open: test-agents-api.http
# Execute: "Create Sample Posts for Testing" request
```

Or via curl:

```bash
curl -X POST http://localhost:3000/posts/batch \
  -H "Content-Type: application/json" \
  -d '{
    "posts": [
      {
        "content": "Hiring NestJS Developer with TypeScript experience!",
        "link": "https://example.com/job1",
        "author": "Tech Corp",
        "email": "jobs@techcorp.com",
        "keywords": ["NestJS", "TypeScript"],
        "isJob": true
      }
    ]
  }'
```

## Step 7: Test the AI Agent

### Test 1: Test Individual Tools

```bash
# Get latest posts
curl -X POST http://localhost:3000/agents/tools/execute \
  -H "Content-Type: application/json" \
  -d '{
    "toolName": "getLatestPosts",
    "args": {
      "page": 1,
      "limit": 10,
      "unprocessedOnly": true
    }
  }'
```

### Test 2: Dry Run (No Actual Emails)

```bash
curl -X POST http://localhost:3000/agents/process \
  -H "Content-Type: application/json" \
  -d '{
    "keywords": ["NestJS", "TypeScript", "React"],
    "limit": 50,
    "dryRun": true
  }'
```

### Test 3: Production Run (Sends Real Emails!)

⚠️ **Warning:** This will send actual emails!

```bash
curl -X POST http://localhost:3000/agents/process \
  -H "Content-Type: application/json" \
  -d '{
    "keywords": ["NestJS", "TypeScript"],
    "limit": 10,
    "dryRun": false
  }'
```

## Step 8: Monitor Logs

Watch the console for detailed logs:

```
[AgentsService] Starting job hunting process (keywords: NestJS, TypeScript, limit: 50, dryRun: true)
[AgentsService] Tool[getLatestPosts]: Fetching posts (page=1, limit=50)
[AgentsService] Tool[getLatestPosts]: Found 23 posts
[AgentsService] Tool[analyzeJobPost]: Analyzing post abc-123...
[AgentsService] Tool[analyzeJobPost]: Post abc-123 - Qualified: true (2/2 keywords)
[AgentsService] Agent workflow completed
```

## Understanding the Workflow

The AI Agent follows this automated process:

1. **Fetch Posts** → Gets unprocessed posts from database
2. **Analyze Posts** → LLM determines if each post is a job opportunity
3. **Filter Jobs** → Matches posts against target keywords
4. **Generate Cover Letter** → Creates personalized application email
5. **Send Email** → Sends via Gmail SMTP (if not dry run)
6. **Mark Processed** → Updates database to avoid re-processing

## Customization

### Change Target Keywords

Edit the request body:
```json
{
  "keywords": ["Python", "Django", "AWS", "DevOps"],
  "limit": 100
}
```

### Change LLM Model

Edit `src/agents/agents.service.ts`:
```typescript
const result = await generateText({
  model: openai('gpt-4o-mini'), // Cheaper model
  // or
  model: anthropic('claude-3-5-sonnet-20241022'), // Claude
  // ...
});
```

### Adjust Applicant Profile

Edit the `generateCoverLetter` tool in `agents.service.ts`:
```typescript
applicantName: 'Your Name',
applicantSkills: ['NestJS', 'React', 'AWS', 'Docker'],
tone: 'enthusiastic' // or 'formal', 'casual'
```

## Troubleshooting

### "OpenAI API key not found"
- Verify `OPENAI_API_KEY` is in `.env`
- Restart the server after adding the key

### "No posts found"
- Create sample posts using the batch endpoint
- Set `unprocessedOnly: false` to include processed posts

### "Email sending failed"
- Check `EMAIL_USER` and `EMAIL_PASS` in `.env`
- Ensure Gmail App Password is correct (16 characters, no spaces)
- Verify 2FA is enabled on your Google Account

### "Tool execution failed"
- Check server logs for detailed error messages
- Verify all services are properly injected in AgentsModule
- Run `pnpm prisma:generate` if Prisma types are missing

## Cost Estimation

**OpenAI API Costs (gpt-4o):**
- ~$0.0025 per 1K input tokens
- ~$0.0100 per 1K output tokens
- Typical job hunt (50 posts): $0.50 - $2.00

**Tips to Reduce Costs:**
- Use `gpt-4o-mini` (10x cheaper)
- Set lower `limit` values
- Use dry run mode for testing
- Cache results when possible

## Next Steps

1. **Integrate with Frontend:** Build a React dashboard to trigger agent runs
2. **Schedule Jobs:** Use `@nestjs/schedule` for automated daily runs
3. **Add Webhooks:** Get notified when applications are sent
4. **Extend Tools:** Add tools for LinkedIn, Indeed, etc.
5. **Improve Filtering:** Use embeddings for semantic job matching

## Resources

- **Full Documentation:** [AGENTS_MODULE_README.md](./AGENTS_MODULE_README.md)
- **API Tests:** [test-agents-api.http](./test-agents-api.http)
- **Vercel AI SDK:** https://sdk.vercel.ai/docs
- **OpenAI Platform:** https://platform.openai.com/docs

## Support

For issues or questions:
1. Check the main README: [README.md](./README.md)
2. Review module docs: [AGENTS_MODULE_README.md](./AGENTS_MODULE_README.md)
3. Inspect logs for error messages
4. Verify all environment variables are set

---

**Happy Job Hunting! 🚀**
