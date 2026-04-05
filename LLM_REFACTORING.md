# LLM Services Refactoring

## 📋 Tổng quan

Refactored LLM services để loại bỏ code duplication và áp dụng **Template Method Pattern** với **Abstract Base Class**.

---

## 🎯 Vấn đề trước khi refactor

### Code Duplication
Mỗi service (Gemini, Groq, OpenAI) đều có logic giống nhau:

```typescript
// ❌ Lặp lại ở 3 services
async extractCvData(rawText: string) {
  const prompt = `You are an expert CV/Resume analyzer...`; // Giống nhau
  
  const response = await this.callApi(...); // Khác nhau
  
  const cleaned = text
    .replace(/```json\n?/g, '')  // Giống nhau
    .replace(/```\n?/g, '')
    .trim();
  const parsed = JSON.parse(cleaned);  // Giống nhau
  
  return { skills, experience, ... };  // Giống nhau
}
```

### Vấn đề:
- ⚠️ **Code duplication** (~150 lines lặp lại)
- ⚠️ **Hard to maintain** - Thay đổi prompt phải sửa 3 files
- ⚠️ **Inconsistent behavior** - Khó đảm bảo 3 services hoạt động giống nhau
- ⚠️ **Testing overhead** - Phải test logic giống nhau 3 lần

---

## ✅ Giải pháp: Template Method Pattern

### Architecture mới

```
BaseLlmService (Abstract)
├── Template methods (common logic)
│   ├── extractCvData()
│   ├── draftApplicationEmail()
│   └── generateText()
├── Protected helpers
│   ├── buildCvExtractionPrompt()
│   ├── buildEmailDraftPrompt()
│   └── parseJsonResponse()
└── Abstract methods (must implement)
    ├── callLlm() - Provider-specific
    └── generateEmbedding() - Provider-specific

GeminiService extends BaseLlmService
├── callLlm() - Uses Gemini API
└── generateEmbedding() - Uses Gemini embeddings

GroqService extends BaseLlmService
├── callLlm() - Uses Groq API
└── generateEmbedding() - Throws error (not supported)

OpenAiService extends BaseLlmService
├── callLlm() - Uses OpenAI API
└── generateEmbedding() - Uses OpenAI embeddings
```

---

## 📁 Cấu trúc files

### Trước refactoring
```
src/integrations/llm/
├── gemini/
│   └── gemini.service.ts (200 lines) ⚠️ 150 lines duplicated
├── groq/
│   └── groq.service.ts (200 lines) ⚠️ 150 lines duplicated
└── openai/
    └── openai.service.ts (50 lines) ⚠️ Stub only
```

### Sau refactoring
```
src/integrations/llm/
├── base/
│   └── base-llm.service.ts ✅ 150 lines common logic
├── gemini/
│   └── gemini.service.ts ✅ 50 lines (Gemini-specific only)
├── groq/
│   └── groq.service.ts ✅ 50 lines (Groq-specific only)
└── openai/
    └── openai.service.ts ✅ 80 lines (Fully implemented!)
```

**Kết quả:** Giảm từ ~450 lines xuống ~330 lines (~27% reduction)

---

## 🔑 Key Components

### 1. BaseLlmService

**Template methods** (workflow giống nhau cho tất cả providers):

```typescript
// ✅ Chỉ define 1 lần, tất cả providers sử dụng
async extractCvData(rawText: string): Promise<ExtractedCvData> {
  const prompt = this.buildCvExtractionPrompt(rawText);
  const response = await this.callLlm(prompt, { temperature: 0.3 });
  const parsed = this.parseJsonResponse<ExtractedCvData>(response);
  return { skills, experience, education, desiredRole };
}
```

**Protected helpers** (có thể override nếu cần):

```typescript
protected buildCvExtractionPrompt(rawText: string): string {
  return `You are an expert CV/Resume analyzer...`;
}

protected parseJsonResponse<T>(response: string): T {
  return JSON.parse(response.replace(/```json/g, '').trim());
}
```

**Abstract methods** (bắt buộc implement):

```typescript
abstract callLlm(prompt: string, options?): Promise<string>;
abstract generateEmbedding(text: string): Promise<number[]>;
```

### 2. Provider Services

Chỉ implement phần **provider-specific**:

```typescript
// GeminiService
protected async callLlm(prompt: string): Promise<string> {
  const response = await this.genai.models.generateContent({
    model: this.modelName,
    contents: prompt,
  });
  return response.text?.trim() || '';
}

// GroqService  
protected async callLlm(prompt: string, options?): Promise<string> {
  const response = await this.groqClient.chat.completions.create({
    model: this.modelName,
    messages: [{ role: 'user', content: prompt }],
    temperature: options?.temperature,
  });
  return response.choices[0]?.message?.content?.trim() || '';
}
```

---

## 📊 So sánh trước/sau

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| **Total Lines** | ~450 | ~330 | -27% |
| **Duplicated Code** | ~150 lines | 0 lines | ✅ 100% |
| **Files to modify** (thay đổi prompt) | 3 files | 1 file | ✅ 67% |
| **Test Coverage** (logic tests) | 3x | 1x | ✅ 67% |
| **OpenAI Implementation** | Stub only | Full ✅ | Complete |

---

## 🚀 Benefits

### 1. **DRY Principle**
- ✅ Common logic chỉ được viết **1 lần** trong `BaseLlmService`
- ✅ Thay đổi prompt → chỉ sửa 1 file
- ✅ Thay đổi JSON parsing logic → chỉ sửa 1 file

### 2. **Consistency**
- ✅ Tất cả providers có **cùng behavior**
- ✅ Same error handling
- ✅ Same logging format

### 3. **Maintainability**
```typescript
// ❌ Before: Sửa 3 files
// gemini.service.ts
// groq.service.ts  
// openai.service.ts

// ✅ After: Sửa 1 file
// base-llm.service.ts
```

### 4. **Extensibility**
Thêm provider mới chỉ cần implement 2 methods:

```typescript
class AnthropicService extends BaseLlmService {
  protected async callLlm(prompt: string) {
    // Anthropic-specific implementation
  }
  
  async generateEmbedding(text: string) {
    // Anthropic-specific implementation
  }
}
```

### 5. **Testing**
```typescript
// ❌ Before: Test 3 lần
describe('GeminiService.extractCvData', () => { ... });
describe('GroqService.extractCvData', () => { ... });
describe('OpenAiService.extractCvData', () => { ... });

// ✅ After: Test 1 lần + provider-specific tests
describe('BaseLlmService.extractCvData', () => { ... });
describe('GeminiService.callLlm', () => { ... });
describe('GroqService.callLlm', () => { ... });
```

---

## 💡 Usage

### Không thay đổi gì về cách sử dụng!

```typescript
@Injectable()
export class CvService {
  constructor(
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async analyze(cvText: string) {
    // ✅ Vẫn hoạt động như cũ
    return await this.llm.extractCvData(cvText);
  }
}
```

### Switch providers như cũ:

```env
# Use Groq
LLM_PROVIDER=groq

# Use Gemini
LLM_PROVIDER=gemini

# Use OpenAI (now fully implemented!)
LLM_PROVIDER=openai
OPENAI_MODEL=gpt-4o
```

---

## 🆕 OpenAI Implementation

OpenAI service đã được **implement đầy đủ**!

### Features:
- ✅ CV extraction using GPT models
- ✅ Email drafting
- ✅ Text generation
- ✅ Embeddings (text-embedding-3-small)
- ✅ Configurable model selection

### Configuration:
```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o  # or gpt-4-turbo, gpt-3.5-turbo
```

### Models supported:
- `gpt-4o` (recommended) - Latest, most capable
- `gpt-4-turbo` - Fast and capable
- `gpt-3.5-turbo` - Cost-effective

---

## 🔧 Advanced: Override behavior

Nếu provider cần custom prompt:

```typescript
class CustomGroqService extends BaseLlmService {
  // Override prompt template cho technical CVs
  protected buildCvExtractionPrompt(rawText: string): string {
    return `You are a technical recruiter specializing in software engineering.
    Extract skills with EMPHASIS on programming languages and frameworks...
    ${rawText}`;
  }
}
```

---

## 📝 Migration Notes

### Backward Compatibility
✅ **100% backward compatible** - không cần thay đổi code consuming services

### Breaking Changes
❌ **None**

### Dependencies Added
```json
{
  "@ai-sdk/openai": "^3.0.50",
  "openai": "^6.33.0"
}
```

---

## 🎓 Design Patterns Applied

### 1. Template Method Pattern
Base class định nghĩa **skeleton algorithm**, subclasses implement specific steps.

### 2. Strategy Pattern (existing)
Factory swap providers dựa trên config.

### 3. Abstract Factory Pattern (existing)
`llmProviderFactory` tạo instance phù hợp.

### 4. DRY (Don't Repeat Yourself)
Common logic extracted to base class.

### 5. Open/Closed Principle
- **Open** for extension (add new providers)
- **Closed** for modification (existing providers unchanged)

---

## 🧪 Testing Strategy

### Unit Tests

**Base class:**
```typescript
describe('BaseLlmService', () => {
  describe('extractCvData', () => {
    it('should parse CV correctly');
    it('should handle malformed JSON');
    it('should call callLlm with correct params');
  });
  
  describe('parseJsonResponse', () => {
    it('should remove markdown code blocks');
    it('should handle empty response');
  });
});
```

**Provider-specific:**
```typescript
describe('GeminiService', () => {
  describe('callLlm', () => {
    it('should call Gemini API with correct model');
  });
  
  describe('generateEmbedding', () => {
    it('should return 768-dim embeddings');
  });
});
```

---

## 📈 Performance

### No performance impact
- ✅ Abstract methods inlined by V8
- ✅ No additional async overhead
- ✅ Same API calls as before

### Memory usage
- ✅ Minimal increase (base class prototype shared)

---

## 🎯 Future Improvements

### 1. Retry Logic (in base class)
```typescript
protected async callLlmWithRetry(prompt: string, maxRetries = 3) {
  // All providers benefit from retry logic
}
```

### 2. Caching (in base class)
```typescript
protected async getCachedResponse(cacheKey: string) {
  // Automatic caching for all providers
}
```

### 3. Rate Limiting (in base class)
```typescript
protected async rateLimitedCall() {
  // Automatic rate limiting
}
```

### 4. Prompt Templates Database
```typescript
protected getPromptTemplate(type: 'cv' | 'email'): string {
  return this.promptService.get(type);
}
```

---

## ✅ Summary

| Aspect | Improvement |
|--------|-------------|
| Code Lines | **-27%** (450 → 330) |
| Duplication | **-100%** (150 → 0) |
| Maintenance | **-67%** (3 files → 1 file) |
| Testing Effort | **-67%** (3x → 1x logic tests) |
| Extensibility | ✅ Add provider in **~50 lines** |
| OpenAI Support | ✅ **Fully implemented** |
| Breaking Changes | ✅ **None** |
| Performance | ✅ **No impact** |

**Kết quả: Code cleaner, more maintainable, fully consistent, và OpenAI support hoàn chỉnh!** 🚀
