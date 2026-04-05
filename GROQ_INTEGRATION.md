# Groq Integration Guide

## Tổng quan

Groq là một nền tảng inference AI siêu nhanh với các mô hình LLM mạnh mẽ như LLaMA và Qwen. Tích hợp Groq cho phép bạn sử dụng các model này với tốc độ xử lý nhanh hơn đáng kể so với các provider khác.

## Models hỗ trợ

### 1. **LLaMA Models (Meta)**

#### llama-3.3-70b-versatile (Recommended)
- **Context window**: 128K tokens
- **Use case**: General purpose, conversation, analysis
- **Speed**: Very fast
- **Best for**: CV analysis, email drafting, general Q&A

#### llama-3.1-70b-versatile  
- **Context window**: 128K tokens
- **Use case**: Versatile tasks, good reasoning
- **Speed**: Very fast

#### llama-3.1-8b-instant
- **Context window**: 128K tokens
- **Use case**: Simple tasks requiring speed
- **Speed**: Ultra fast
- **Best for**: Simple text generation, quick responses

### 2. **Qwen Models (Alibaba)**

#### qwen2.5-72b-coder
- **Context window**: 32K tokens
- **Use case**: Code generation, technical content
- **Speed**: Fast
- **Best for**: Technical CV analysis, code-related tasks

### 3. **Mixtral Models (Mistral AI)**

#### mixtral-8x7b-32768
- **Context window**: 32K tokens
- **Use case**: General purpose with good performance
- **Speed**: Fast

---

## Cấu hình

### 1. Environment Variables

Thêm vào file `.env`:

```env
# LLM Provider Selection
LLM_PROVIDER=groq

# Groq Configuration
GROQ_API_KEY=your_groq_api_key_here

# Model Selection (optional - defaults to llama-3.3-70b-versatile)
GROQ_MODEL=llama-3.3-70b-versatile

# Alternative models:
# GROQ_MODEL=llama-3.1-70b-versatile
# GROQ_MODEL=llama-3.1-8b-instant
# GROQ_MODEL=qwen2.5-72b-coder
# GROQ_MODEL=mixtral-8x7b-32768
```

### 2. Lấy API Key

1. Truy cập: https://console.groq.com/
2. Đăng ký/Đăng nhập
3. Tạo API key tại phần **API Keys**
4. Copy key và paste vào `.env`

### 3. Khởi động ứng dụng

```bash
pnpm run dev
```

---

## So sánh Models

| Model | Speed | Context | Best For | Cost |
|-------|-------|---------|----------|------|
| llama-3.3-70b-versatile | ⚡⚡⚡ | 128K | General purpose, CV analysis | Free tier |
| llama-3.1-8b-instant | ⚡⚡⚡⚡ | 128K | Quick tasks | Free tier |
| qwen2.5-72b-coder | ⚡⚡⚡ | 32K | Code/technical tasks | Free tier |
| mixtral-8x7b-32768 | ⚡⚡⚡ | 32K | Balanced performance | Free tier |

---

## Sử dụng trong Code

### Injection vào Service

```typescript
import { Injectable, Inject } from '@nestjs/common';
import { LLM_PROVIDER, LlmProvider } from '@/integrations/llm/llm.types';

@Injectable()
export class YourService {
  constructor(
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider,
  ) {}

  async processCV(cvText: string) {
    // Extract CV data using Groq (LLaMA/Qwen)
    const cvData = await this.llmProvider.extractCvData(cvText);
    return cvData;
  }

  async generateEmail(cvData, jobData) {
    // Draft email using Groq
    const email = await this.llmProvider.draftApplicationEmail(cvData, jobData);
    return email;
  }
}
```

---

## Ví dụ thực tế

### 1. Phân tích CV với LLaMA

```typescript
// Controller
@Post('analyze-cv')
async analyzeCV(@Body() dto: { cvText: string }) {
  const cvData = await this.llmProvider.extractCvData(dto.cvText);
  
  return {
    skills: cvData.skills,
    experience: cvData.experience,
    education: cvData.education,
    desiredRole: cvData.desiredRole,
  };
}
```

**Response example:**
```json
{
  "skills": ["TypeScript", "NestJS", "PostgreSQL", "Docker"],
  "experience": "5 years as Full-stack Developer at tech startups",
  "education": "Bachelor in Computer Science",
  "desiredRole": "Senior Backend Developer"
}
```

### 2. Tạo Email với Qwen (Code-focused)

Sử dụng Qwen cho technical positions:

```env
GROQ_MODEL=qwen2.5-72b-coder
```

```typescript
const email = await this.llmProvider.draftApplicationEmail(
  {
    skills: ['Rust', 'WebAssembly', 'Performance Optimization'],
    experience: '3 years in systems programming',
    desiredRole: 'Systems Engineer',
  },
  {
    title: 'Senior Systems Engineer',
    company: 'Tech Startup',
    requirements: 'Rust, low-level programming, performance tuning',
  },
);
```

---

## Giới hạn và Lưu ý

### ⚠️ Embedding Generation

**QUAN TRỌNG**: Groq **không hỗ trợ** tạo embeddings.

Nếu bạn cần embeddings cho semantic search:
1. Sử dụng **Gemini** cho embeddings
2. Sử dụng **OpenAI** cho embeddings  
3. Hoặc sử dụng dedicated embedding service

**Giải pháp:**

```env
# Use Groq for text generation
LLM_PROVIDER=groq

# For embeddings, manually use Gemini/OpenAI in specific services
# Example: Job matching service can inject GeminiService directly
```

```typescript
@Injectable()
export class JobService {
  constructor(
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider,
    private readonly geminiService: GeminiService, // For embeddings
  ) {}

  async matchJobs(cvText: string) {
    // Use Groq for CV analysis
    const cvData = await this.llmProvider.extractCvData(cvText);
    
    // Use Gemini for embedding generation
    const embedding = await this.geminiService.generateEmbedding(cvText);
    
    // Find matching jobs using vector search
    return this.findSimilarJobs(embedding);
  }
}
```

### Rate Limits

Groq free tier có giới hạn:
- **Requests per minute**: 30 RPM
- **Tokens per minute**: Varies by model

Xem chi tiết: https://console.groq.com/docs/rate-limits

---

## Performance Benchmarks

Groq nổi tiếng với tốc độ xử lý cực nhanh nhờ hardware acceleration (LPU - Language Processing Unit).

**So sánh tốc độ trung bình:**

| Task | Groq (LLaMA 3.3) | Gemini Flash | OpenAI GPT-4 |
|------|------------------|--------------|--------------|
| CV Analysis | ~2-3s | ~4-5s | ~6-8s |
| Email Draft | ~1-2s | ~3-4s | ~5-6s |
| Text Generation | ~0.5-1s | ~2-3s | ~4-5s |

---

## Best Practices

### 1. Model Selection Strategy

```typescript
// .env.development
GROQ_MODEL=llama-3.1-8b-instant  # Fast for development

// .env.production  
GROQ_MODEL=llama-3.3-70b-versatile  # Best quality for production
```

### 2. Error Handling

```typescript
try {
  const result = await this.llmProvider.generateText(prompt);
  return result;
} catch (error) {
  // Groq errors are clear and actionable
  this.logger.error(`Groq error: ${error.message}`);
  
  if (error.message.includes('rate limit')) {
    // Handle rate limit
    throw new HttpException('Too many requests', 429);
  }
  
  throw error;
}
```

### 3. Prompt Engineering

Groq models (especially LLaMA) respond well to clear, structured prompts:

```typescript
const prompt = `You are a professional CV analyzer.

Task: Extract skills from the following CV.
Output: JSON array of strings only.

CV:
${cvText}

Output format:
["skill1", "skill2", ...]`;
```

---

## Troubleshooting

### Lỗi: "GROQ_API_KEY is required"

**Solution**: Kiểm tra file `.env` có chứa `GROQ_API_KEY`

### Lỗi: "Groq provider does not support embeddings"

**Solution**: Sử dụng Gemini/OpenAI cho embeddings. Xem phần "Embedding Generation" ở trên.

### Lỗi: Rate limit exceeded

**Solution**:
1. Implement retry logic với exponential backoff
2. Cache results để giảm requests
3. Upgrade Groq plan nếu cần

---

## Migration từ Gemini/OpenAI

### Từ Gemini

```diff
- LLM_PROVIDER=gemini
- GEMINI_API_KEY=xxx
+ LLM_PROVIDER=groq
+ GROQ_API_KEY=xxx
+ GROQ_MODEL=llama-3.3-70b-versatile
```

**Lưu ý**: Embeddings sẽ không hoạt động với Groq. Giữ Gemini cho embeddings nếu cần.

### Từ OpenAI

```diff
- LLM_PROVIDER=openai
- OPENAI_API_KEY=xxx
+ LLM_PROVIDER=groq
+ GROQ_API_KEY=xxx
+ GROQ_MODEL=llama-3.3-70b-versatile
```

---

## Testing

### Test Groq Integration

```bash
# Set Groq as provider
echo "LLM_PROVIDER=groq" >> .env
echo "GROQ_API_KEY=your_key" >> .env
echo "GROQ_MODEL=llama-3.3-70b-versatile" >> .env

# Start server
pnpm run dev

# Test CV analysis endpoint
curl -X POST http://localhost:3000/api/cv/upload-json \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "rawText": "Senior Backend Developer with 5 years experience in NestJS, TypeScript, PostgreSQL..."
  }'
```

---

## Resources

- **Groq Console**: https://console.groq.com/
- **Groq Docs**: https://console.groq.com/docs/
- **Model Details**: https://console.groq.com/docs/models
- **Rate Limits**: https://console.groq.com/docs/rate-limits
- **LLaMA Paper**: https://ai.meta.com/llama/
- **Qwen Paper**: https://qwenlm.github.io/

---

## Kết luận

**Khi nào dùng Groq?**
- ✅ Cần tốc độ xử lý nhanh
- ✅ Text generation, conversation, analysis
- ✅ CV parsing, email drafting
- ✅ Cost optimization (free tier generous)

**Khi nào KHÔNG dùng Groq?**
- ❌ Cần embeddings (dùng Gemini/OpenAI)
- ❌ Cần multimodal (image, audio)
- ❌ Cần function calling advanced

**Recommendation**: Sử dụng Groq cho text generation và Gemini cho embeddings để có performance tốt nhất!
