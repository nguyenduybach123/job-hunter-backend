# 🚀 Quick Start - Autonomous Agent

## Prerequisites

✅ **Option 1: OpenAI** (Highest Quality)
```env
OPENAI_API_KEY=sk-proj-your-key-here
```

✅ **Option 2: Groq** (⚡ Ultra Fast, Free Tier, Recommended)
```env
GROQ_API_KEY=gsk_your-key-here
```
Get free key: https://console.groq.com/keys

✅ **Option 3: Google Gemini** (Large Context)
```env
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
```

**💡 Recommendation**: Start with Groq (free, 5-10x faster response)

## Step 1: Start Server

```bash
pnpm start:dev
```

Server runs at `http://localhost:3000`

## Step 2: Test Autonomous Agent

### Method 1: VS Code REST Client

1. Open `test-autonomous-agent.http`
2. Click "Send Request" on any example
3. Watch GPT-4 orchestrate the workflow!

### Method 2: cURL

```bash
# Simple test
curl -X POST http://localhost:3000/agents/autonomous \
  -H "Content-Type: application/json" \
  -d '{
    "request": "How many posts are in the database?"
  }'

# Complex automation
curl -X POST http://localhost:3000/agents/autonomous \
  -H "Content-Type: application/json" \
  -d '{
    "request": "Find all React jobs and tell me how many match"
  }'
```

### Method 3: Postman/Swagger

Access Swagger UI: `http://localhost:3000/api`

Look for endpoint: `POST /agents/autonomous`

## Step 3: Understand the Response

```json
{
  "success": true,
  "result": "Found 12 posts related to React, 5 of them are job opportunities",
  "toolCallsHistory": [
    {
      "tool": "getLatestPosts",
      "args": { "keyword": "React" },
      "result": { "total": 12 }
    },
    {
      "tool": "analyzeJobPost",
      "args": { "postId": "uuid-123", "targetKeywords": ["React"] },
      "result": { "isQualified": true, "matchCount": 1 }
    }
  ],
  "iterations": 3
}
```

**Key fields:**
- `result`: Final answer from GPT-4
- `toolCallsHistory`: What tools GPT-4 called (transparency!)
- `iterations`: How many thinking loops GPT-4 needed
- `success`: Whether task completed successfully

## Example Requests

### 1. Simple Query
```json
{ "request": "How many posts mention TypeScript?" }
```

### 2. Analysis
```json
{ 
  "request": "Analyze all posts and tell me how many are job opportunities" 
}
```

### 3. Multi-Step (Safe - No Emails)
```json
{
  "request": "Find React jobs, analyze the top 3, and show me their content (don't send emails)"
}
```

### 4. Full Automation (⚠️ Sends Real Emails!)
```json
{
  "request": "Find NestJS jobs, generate cover letters, and apply. My name is John Doe, skills: NestJS, TypeScript, PostgreSQL"
}
```

### 5. 🆕 Ultra-Fast with Groq (Recommended)
```json
{
  "request": "Analyze all unprocessed posts for React jobs and tell me the count",
  "model": "llama-3.3-70b-versatile"
}
```
**⚡ 5-10x faster response** | **Free tier** | **Full tool calling**

### 6. 🆕 Maximum Speed with SpecDec
```json
{
  "request": "How many posts mention TypeScript?",
  "model": "llama-3.3-70b-specdec"
}
```
**⚡⚡ Up to 20x faster** | **Perfect for development**

## Safety Tips

### 🛡️ DRY RUN Testing
Always test without sending emails first:
```json
{ "request": "...analyze posts... (don't send emails)" }
{ "request": "...simulate applying..." }
```

GPT-4 understands natural language safety instructions!

### 🔍 Verify Tool Calls
Check `toolCallsHistory` to see what GPT-4 did:
- Did it call the right tools?
- Were the parameters correct?
- Any unexpected behavior?

## What Makes This Different?

### ❌ Old Way (Hard-Coded)
```
POST /agents/process
{
  "keywords": ["React"],
  "limit": 50,
  "dryRun": true
}
```
→ Fixed workflow: Get posts → Analyze → Send emails
→ Can't adapt to different requests

### ✅ New Way (Autonomous)
```
POST /agents/autonomous
{
  "request": "Find React jobs and show me the top 5"
}
```
→ GPT-4 decides: "I need getLatestPosts with keyword='React', then sort by relevance, return top 5"
→ Adapts to ANY request in natural language

## Next Steps

1. ✅ Test simple queries
2. ✅ Try complex multi-step requests
3. ✅ Read `AUTONOMOUS_AGENT_README.md` for deep dive
4. ✅ Add your own tools (GPT-4 will auto-discover them!)

## Troubleshooting

### Error: "Module 'openai' not found"
```bash
pnpm install
```

### Error: "Invalid API key"
Check `.env`:
```env
OPENAI_API_KEY=sk-proj-...
```

### Agent returns "Max iterations reached"
Complex task took too long. Either:
- Simplify the request
- Increase `maxIterations` in `agents.service.autonomous.ts`

### Tool calls fail
Check logs:
```bash
# Watch logs in real-time
pnpm start:dev
```

Errors are returned to GPT-4, which will adapt strategy.

## Need Help?

📖 Read: `AUTONOMOUS_AGENT_README.md` (detailed guide)
🧪 Test: `test-autonomous-agent.http` (8 examples)
🔧 Code: `src/agents/agents.service.autonomous.ts` (implementation)

---

**Built with GPT-4 + NestJS** 🚀
