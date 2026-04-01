# 🤖 Multi-LLM Support - GPT-4, Gemini & Groq

## Overview

Autonomous Agent hiện hỗ trợ **3 LLM providers**:

| Provider | Models | Strengths |
|----------|--------|-----------|
| **OpenAI** | `gpt-4o`, `gpt-4o-mini` | Best function calling, most reliable |
| **Google** | `gemini-2.5-pro`, `gemini-2.5-flash` | Fast, cost-effective, large context |
| **Groq** | `llama-3.3-70b-versatile`, `llama-3.3-70b-specdec` | Ultra-fast inference speed (⚡ 10x faster) |
## Configuration

### 1. OpenAI (GPT-4)

```env
# .env
OPENAI_API_KEY=sk-proj-your-key-here
```

Get key: https://platform.openai.com/api-keys

### 2. Google (Gemini)

```env
# .env
GOOGLE_GENERATIVE_AI_API_KEY=your-google-api-key-here
```

**⚠️ IMPORTANT:** Variable phải tên đúng `GOOGLE_GENERATIVE_AI_API_KEY` (không phải `GOOGLE_API_KEY`)

Get key: https://aistudio.google.com/app/apikey

### 3. Groq (Llama 3.3)

```env
# .env
GROQ_API_KEY=your-groq-api-key-here
```

Get key: https://console.groq.com/keys

**🚀 Why Groq?** Ultra-fast inference with LPU (Language Processing Unit) - up to 10x faster than GPUs!

---

## Usage

### Default (GPT-4o)

```bash
curl -X POST http://localhost:3000/agents/autonomous \
  -H "Content-Type: application/json" \
  -d '{
    "request": "Find React jobs"
  }'
```

### Specify Model

```bash
curl -X POST http://localhost:3000/agents/autonomous \
  -H "Content-Type: application/json" \
  -d '{
    "request": "Find React jobs",
    "model": "gemini-2.5-flash"
  }'
```

---

## Available Models

### OpenAI Models

#### `gpt-4o` (Recommended for Production)
- **Strengths**: Most powerful, best function calling
- **Speed**: ~15-30s
- **Cost**: ~$0.10-0.20/request
- **Use for**: Complex workflows, production

#### `gpt-4o-mini`
- **Strengths**: Balanced performance & cost
- **Speed**: ~10-20s
- **Cost**: ~$0.02-0.05/request
- **Use for**: Simple tasks, development

---

### Google Gemini Models

#### `gemini-2.5-pro`
- **Strengths**: Large context window (2M tokens), powerful
- **Speed**: ~10-15s
- **Cost**: ~$0.05-0.10/request
- **Use for**: Complex analysis, large documents
- **Note**: Currently simple mode (tool calling coming soon)

#### `gemini-2.5-flash`
- **Strengths**: Fastest, cheapest, still capable
- **Speed**: ~5-10s
- **Cost**: ~$0.01-0.03/request
- **Use for**: Quick queries, high-volume requests
- **Note**: Currently simple mode (tool calling coming soon)

---

### Groq Models (🆕 New!)

#### `llama-3.3-70b-versatile` (⚡ Ultra Fast)
- **Strengths**: Blazing fast inference, great for real-time apps
- **Speed**: ~2-5s (⚡ 5-10x faster than GPT-4)
- **Cost**: Free tier available, very affordable
- **Use for**: Real-time automation, high-throughput tasks
- **Function Calling**: ✅ Full support

#### `llama-3.3-70b-specdec`
- **Strengths**: Speculative decoding for even faster inference
- **Speed**: ~1-3s (⚡⚡ Up to 20x faster)
- **Cost**: Free tier available
- **Use for**: Maximum speed requirements, batch processing
- **Function Calling**: ✅ Full support

---

## Feature Comparison

| Feature | GPT-4o | GPT-4o Mini | Gemini Pro | Gemini Flash | Llama 3.3 Versatile | Llama 3.3 SpecDec |
|---------|--------|-------------|------------|--------------|---------------------|-------------------|
| Tool Calling | ✅ Full | ✅ Full | ⚠️ Coming | ⚠️ Coming | ✅ Full | ✅ Full |
| Speed | ⚡⚡ | ⚡⚡⚡ | ⚡⚡⚡ | ⚡⚡⚡⚡ | ⚡⚡⚡⚡⚡ | ⚡⚡⚡⚡⚡⚡ |
| Cost | 💰💰💰 | 💰💰 | 💰💰 | 💰 | Free/💰 | Free/💰 |
| Context Window | 128K | 128K | 2M | 1M | 128K | 128K |
| Reliability | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| Tool Calling | ✅ Full | ✅ Full | ⚠️ Coming | ⚠️ Coming | ✅ Full | ✅ Full |
| Speed | ⚡⚡ | ⚡⚡⚡ | ⚡⚡⚡ | ⚡⚡⚡⚡ | ⚡⚡⚡⚡⚡ | ⚡⚡⚡⚡⚡⚡ |
| Cost | 💰💰💰 | 💰💰 | 💰💰 | 💰 | Free/💰 | Free/💰 |
| Context Window | 128K | 128K | 2M | 1M | 128K | 128K |
| Reliability | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ |

---

## Examples

### Example 0: Ultra-Fast Automation (Use Groq) 🆕

```json
{
  "request": "Find NestJS jobs, analyze quality, generate cover letters for top 3",
  "model": "llama-3.3-70b-versatile"
}
```

**Why Groq?** Same quality as GPT-4 Mini but 5-10x faster! Perfect for real-time automation.

**Response time**: ~5-10s (vs ~30-60s for GPT-4)

---

## Examples

### Example 1: Simple Query (Use Gemini Flash)

```json
{
  "request": "How many posts mention TypeScript?",
  "model": "gemini-2.5-flash"
}
```

**Why Flash?** Simple query, no need for expensive model.

**Alternative**: Use `llama-3.3-70b-specdec` for even faster response (1-2s vs 5-10s)!

---

### Example 2: Complex Automation (Use GPT-4o)

```json
{
  "request": "Find NestJS jobs, analyze quality, generate cover letters for top 5, send applications",
  "model": "gpt-4o"
}
```

**Why GPT-4o?** Complex multi-step workflow needs reliable function calling.

---

### Example 3: Large Document Analysis (Use Gemini Pro)

```json
{
  "request": "Analyze all 500 posts and summarize job market trends",
  "model": "gemini-2.5-pro"
}
```

**Why Gemini Pro?** Large context window handles many posts at once.

---

### Example 4: Cost-Effective Development (Use GPT-4o Mini or Flash)

```json
{
  "request": "Test the system with 10 posts",
  "model": "gpt-4o-mini"
}
```

**Why Mini/Flash?** Testing doesn't need top performance.

---

## Response Format

All models return same format:

```json
{
  "success": true,
  "result": "Found 12 React jobs...",
  "modelUsed": "gemini-2.5-flash",
  "provider": "google",
  "toolCallsHistory": [...],
  "iterations": 1
}
```

**New fields:**
- `modelUsed`: Which specific model ran
- `provider`: `openai` or `google`

---

## Current Limitations

### Gemini (⚠️ Important)

**Tool Calling: Coming Soon**

Gemini models currently run in **simple generation mode**:
- ✅ Can answer questions
- ✅ Can provide analysis
- ❌ Cannot call tools autonomously (yet)
- ❌ Cannot execute multi-step workflows

**Example:**

```json
{
  "request": "Find React jobs and apply",
  "model": "gemini-2.5-flash"
}
```

**Response:**
```
"Based on your request, you should: 1) Get latest posts 2) Analyze for React...
Note: Gemini is currently in simple mode. Full tool calling coming soon!"
```

**Workaround**: Use GPT-4 for autonomous workflows for now.

---

## Choosing the Right Model

### Decision Tree

```
Need maximum speed? (Real-time apps, batch processing)
├─ YES → Use Groq (llama-3.3-70b-versatile or specdec)
│
└─ NO → Need tool calling?
    ├─ YES → Use GPT-4o or GPT-4o Mini
    │
    └─ NO → Need large context?
        ├─ YES → Use Gemini Pro
        │
        └─ NO → Need speed/cost?
            ├─ Fast/Cheap → Gemini Flash
            └─ Balanced → GPT-4o Mini
```

---

## Cost Estimates

Based on average job hunting automation request:

| Model | Cost per Request | Cost per 100 Requests | Speed |
|-------|------------------|----------------------|-------|
| Llama 3.3 Versatile | Free* / $0.01 | Free* / $1 | ~5s ⚡⚡⚡⚡⚡ |
| Llama 3.3 SpecDec | Free* / $0.01 | Free* / $1 | ~2s ⚡⚡⚡⚡⚡⚡ |
| Gemini Flash | $0.01-0.03 | $1-3 | ~8s ⚡⚡⚡⚡ |
| GPT-4o Mini | $0.02-0.05 | $2-5 | ~15s ⚡⚡⚡ |
| Gemini Pro | $0.05-0.10 | $5-10 | ~12s ⚡⚡⚡ |
| GPT-4o | $0.10-0.20 | $10-20 | ~25s ⚡⚡ |

**\*Groq offers generous free tier!**

**Recommendation**: 
- **Development**: Groq (free, fast)
- **Production (speed critical)**: Groq 
- **Production (quality critical)**: GPT-4o

---

## Testing

### Test All Models

```bash
# GPT-4o
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"gpt-4o"}'

# GPT-4o Mini
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"gpt-4o-mini"}'

# Gemini Pro
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"gemini-2.5-pro"}'

# Gemini Flash
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"gemini-2.5-flash"}'

# Groq Llama 3.3 Versatile (⚡ Recommended for speed)
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"llama-3.3-70b-versatile"}'

# Groq Llama 3.3 SpecDec (⚡⚡ Maximum speed)
curl -X POST localhost:3000/agents/autonomous \
  -d '{"request":"How many posts about React?","model":"llama-3.3-70b-specdec"}'
```

---

## Best Practices

### 1. Development
```json
{ "model": "llama-3.3-70b-versatile" }  // Free, fast, full tool calling
```

### 2. Testing
```json
{ "model": "llama-3.3-70b-specdec" }  // Maximum speed for rapid iteration
```

### 3. Production (Speed Critical)
```json
{ "model": "llama-3.3-70b-versatile" }  // 5-10x faster than alternatives
```

### 4. Production (Quality Critical)
```json
{ "model": "gpt-4o" }  // Most reliable, best quality
```

---

## Roadmap

### Completed ✅
- [x] ✨ OpenAI GPT-4 support
- [x] 🔥 Groq Llama 3.3 support (ultra-fast inference)

### Near Future
- [ ] ✨ Gemini tool calling support
- [ ] 📊 Model performance analytics
- [ ] 🔄 Automatic model failover

### Future
- [ ] 🤖 Anthropic Claude support
- [ ] 🎯 Cost optimization (auto model selection)
- [ ] 📈 A/B testing different models

---

## Troubleshooting

### Error: "Invalid API key"

**OpenAI:**
```env
OPENAI_API_KEY=sk-proj-...  # Must start with sk-proj or sk-
```

**Google:**
```env
GOOGLE_GENERATIVE_AI_API_KEY=AIza...  # Get from aistudio.google.com
```

**Groq:**
```env
GROQ_API_KEY=gsk_...  # Get from console.groq.com/keys
```

---

### Error: "Model not found"

Valid values:
- `gpt-4o`
- `gpt-4o-mini`
- `gemini-2.5-pro`
- `gemini-2.5-flash`
- `llama-3.3-70b-versatile`
- `llama-3.3-70b-specdec`

---

### Gemini returns "coming soon" message

Expected behavior - tool calling not yet implemented for Gemini.

Use GPT-4 models for autonomous workflows that need function calling.

---

## FAQ

### Q: Which model should I use?

**A:** 
- **Fastest**: `llama-3.3-70b-specdec` (1-3s, free tier)
- **Best balance**: `llama-3.3-70b-versatile` (5s, free tier, full tool calling)
- **Highest quality**: `gpt-4o` (most reliable, but slower & pricier)
- **Large context**: `gemini-2.5-pro` (2M tokens)

### Q: Is Groq really that fast?

**A:** Yes! Groq uses custom LPU (Language Processing Unit) hardware designed specifically for LLM inference. Expect 5-20x faster response times compared to traditional GPU-based inference.

### Q: Why is Groq free?

**A:** Groq offers a generous free tier to showcase their LPU technology. Rate limits apply, but it's perfect for development and low-traffic production apps.

### Q: Why doesn't Gemini call tools?

**A:** Gemini tool integration with Vercel AI SDK is coming soon. For now, Gemini provides text analysis only.

### Q: Can I mix models in one request?

**A:** No, one request = one model. But you can make multiple requests with different models.

### Q: Which is better: GPT-4 or Gemini?

**A:** 
- **Tool calling workflows**: GPT-4 (for now)
- **Large document analysis**: Gemini Pro
- **Speed & cost**: Gemini Flash
- **Reliability**: GPT-4

---

**🚀 Start experimenting with different models to find what works best for your use case!**
