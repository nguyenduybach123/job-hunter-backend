# 🚀 Autonomous AI Agent - GPT-4 Orchestrator

## Tổng Quan

Autonomous Agent là một kiến trúc AI tiên tiến, nơi **GPT-4 đóng vai trò Orchestrator** (Bộ điều phối) thay vì hard-code logic. Agent nhận yêu cầu bằng ngôn ngữ tự nhiên, tự suy luận và quyết định gọi các công cụ (tools) theo thứ tự tối ưu để hoàn thành nhiệm vụ.

---

## 🎯 Sự Khác Biệt

### ❌ Hard-Coded Workflow (Cũ)

```typescript
// agents.service.ts - Logic cứng
async processJobHunting() {
  // Bước 1: Lấy posts (hard-coded)
  const posts = await this.getPosts();
  
  // Bước 2: Phân tích từng post (hard-coded)
  for (const post of posts) {
    const isJob = await this.analyzePost(post);
    
    // Bước 3: Gửi email (hard-coded)
    if (isJob) {
      await this.sendEmail(post);
    }
  }
}
```

**Nhược điểm:**
- ❌ Logic cứng, không linh hoạt
- ❌ Phải code lại khi thay đổi workflow
- ❌ Không thích nghi với request khác nhau
- ❌ Không thể handle các tình huống phức tạp

---

### ✅ Autonomous Agent (Mới)

```typescript
// agents.service.autonomous.ts - GPT-4 Orchestrator
async processRequest(userRequest: string) {
  // GPT-4 nhận request + danh sách tools
  // GPT-4 TỰ QUYẾT ĐỊNH:
  // - Gọi tool nào?
  // - Thứ tự ra sao?
  // - Tham số nào?
  // - Khi nào kết thúc?
  
  // Example: "Find Node.js jobs and apply"
  // GPT-4 tự động:
  // 1. getLatestPosts(keyword="Node.js")
  // 2. analyzeJobPost(targetKeywords=["Node.js"])
  // 3. generateCoverLetter(...)
  // 4. sendApplicationEmail(...)
  // 5. markPostProcessed(...)
}
```

**Ưu điểm:**
- ✅ **Linh hoạt cao**: Chỉ cần nói bằng ngôn ngữ tự nhiên
- ✅ **Tự thích nghi**: GPT-4 tự điều chỉnh workflow dựa trên context
- ✅ **Xử lý lỗi thông minh**: GPT-4 adapt khi tool fail
- ✅ **Không cần code lại**: Chỉ cần thêm tool mới, GPT-4 tự hiểu cách dùng
- ✅ **Multi-step reasoning**: GPT-4 tự chain nhiều công cụ phức tạp

---

## 🏗️ Kiến Trúc

```
┌─────────────────────────────────────────────────────────────┐
│                         User Request                        │
│      (Natural Language: "Find React jobs and apply")        │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   GPT-4 Orchestrator                        │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  System Prompt: "You are a job hunting AI agent"   │   │
│  │  + Tool Definitions (getLatestPosts, analyze...)    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  GPT-4 tự quyết định:                                      │
│  - Cần gọi tool nào?                                        │
│  - Tham số là gì?                                           │
│  - Thứ tự ra sao?                                           │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼
            ┌──────────────────────────┐
            │   Tool Execution Layer   │
            ├──────────────────────────┤
            │ • getLatestPosts         │
            │ • analyzeJobPost         │
            │ • generateCoverLetter    │
            │ • sendApplicationEmail   │
            │ • markPostProcessed      │
            └──────────┬───────────────┘
                       │
                       ▼
            ┌─────────────────────┐
            │  NestJS Services    │
            ├─────────────────────┤
            │ • PostsService      │
            │ • EmailService      │
            │ • PrismaService     │
            └──────────┬──────────┘
                       │
                       ▼
            ┌─────────────────────┐
            │  PostgreSQL DB      │
            └─────────────────────┘
```

---

## 🔧 Workflow Chi Tiết

### Example Request
```json
{
  "request": "Find all NestJS jobs and apply to them"
}
```

### Iterative Loop

```
Iteration 1:
├─ GPT-4 thinks: "I need to get posts first"
├─ GPT-4 calls: getLatestPosts({ unprocessedOnly: true })
└─ Tool returns: { posts: [...], total: 50 }

Iteration 2:
├─ GPT-4 thinks: "Now analyze which posts are NestJS jobs"
├─ GPT-4 calls: analyzeJobPost({ postId: "abc", targetKeywords: ["NestJS"] })
├─ GPT-4 calls: analyzeJobPost({ postId: "def", targetKeywords: ["NestJS"] })
└─ Tool returns: { isQualified: true, matchCount: 2 }

Iteration 3:
├─ GPT-4 thinks: "Generate cover letters for qualified posts"
├─ GPT-4 calls: generateCoverLetter({ postId: "abc", skills: [...] })
└─ Tool returns: { subject: "...", coverLetter: "..." }

Iteration 4:
├─ GPT-4 thinks: "Send applications"
├─ GPT-4 calls: sendApplicationEmail({ postId: "abc", ... })
└─ Tool returns: { success: true }

Iteration 5:
├─ GPT-4 thinks: "Mark posts as processed"
├─ GPT-4 calls: markPostProcessed({ postId: "abc", wasApplied: true })
└─ Tool returns: { processed: true }

Iteration 6:
├─ GPT-4 thinks: "Task complete, return final answer"
└─ GPT-4 returns: "Successfully applied to 12 NestJS job positions"
```

---

## 📡 API Endpoint

### POST `/agents/autonomous`

**Request:**
```json
{
  "request": "Your natural language request here"
}
```

**Response:**
```json
{
  "success": true,
  "result": "Successfully processed 10 posts and sent 5 applications",
  "toolCallsHistory": [
    {
      "tool": "getLatestPosts",
      "args": { "page": 1, "limit": 20, "unprocessedOnly": true },
      "result": { "total": 10, "posts": [...] }
    },
    {
      "tool": "analyzeJobPost",
      "args": { "postId": "uuid-123", "targetKeywords": ["React"] },
      "result": { "isQualified": true, "matchCount": 3 }
    },
    {
      "tool": "generateCoverLetter",
      "args": { "postId": "uuid-123", "applicantName": "John" },
      "result": { "subject": "...", "coverLetter": "..." }
    }
  ],
  "iterations": 6
}
```

---

## 🎯 Use Cases

### 1. Simple Query
```json
{
  "request": "How many posts are about React?"
}
```

GPT-4 tự động:
```
→ getLatestPosts(keyword="React")
→ Returns: "There are 23 posts about React"
```

---

### 2. Complex Multi-Step
```json
{
  "request": "Find TypeScript jobs, analyze the top 5, and generate cover letters"
}
```

GPT-4 tự động:
```
→ getLatestPosts(unprocessedOnly=true)
→ analyzeJobPost() for each with keyword "TypeScript"
→ Sort by match count
→ generateCoverLetter() for top 5
→ Returns: [5 cover letters]
```

---

### 3. Full Automation
```json
{
  "request": "I'm looking for backend jobs. My skills: NestJS, PostgreSQL, Docker. My name is Jane. Find and apply for me."
}
```

GPT-4 tự động:
```
→ getLatestPosts()
→ analyzeJobPost(targetKeywords=["NestJS", "PostgreSQL", "Docker"])
→ For qualified posts:
  → generateCoverLetter(applicantName="Jane", skills=[...])
  → sendApplicationEmail()
→ markPostProcessed(wasApplied=true)
→ Returns: "Applied to 8 backend positions for you, Jane!"
```

---

## 🔑 Tools Định Nghĩa

GPT-4 có thể gọi 5 công cụ sau:

### 1. `getLatestPosts`
```typescript
{
  page?: number;
  limit?: number;
  keyword?: string;
  unprocessedOnly?: boolean; // default: true
}
```

### 2. `analyzeJobPost`
```typescript
{
  postId: string;
  targetKeywords: string[];
  minMatchCount?: number; // default: 1
}
```

### 3. `generateCoverLetter`
```typescript
{
  postId: string;
  postContent: string;
  applicantName: string;
  applicantSkills: string[];
  tone?: 'formal' | 'casual' | 'enthusiastic'; // default: formal
}
```

### 4. `sendApplicationEmail`
```typescript
{
  postId: string;
  recipientEmail: string;
  subject: string;
  content: string;
}
```

### 5. `markPostProcessed`
```typescript
{
  postId: string;
  wasJobPost: boolean;
  wasApplied?: boolean; // default: false
}
```

---

## 🧪 Testing

### Method 1: REST Client (VS Code Extension)

1. Mở file `test-autonomous-agent.http`
2. Click "Send Request" trên example bất kỳ
3. Xem kết quả realtime

### Method 2: cURL

```bash
curl -X POST http://localhost:3000/agents/autonomous \
  -H "Content-Type: application/json" \
  -d '{
    "request": "Find all React jobs and tell me how many match"
  }'
```

### Method 3: Postman

```
POST http://localhost:3000/agents/autonomous
Body (JSON):
{
  "request": "Your request here"
}
```

---

## 🛠️ Configuration

### Environment Variables

```env
# Required
OPENAI_API_KEY=sk-proj-...

# Email (for sendApplicationEmail tool)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Database
DATABASE_URL=postgresql://...
```

### Tùy Chỉnh Behavior

Edit `agents.service.autonomous.ts`:

```typescript
// Chỉnh model (tốc độ vs chi phí)
model: 'gpt-4o'      // Powerful
model: 'gpt-4o-mini' // Fast & cheap

// Chỉnh temperature (creativity vs determinism)
temperature: 0.2  // Deterministic (recommended)
temperature: 0.7  // Creative

// Chỉnh max iterations (tránh infinite loop)
maxIterations: 20 // Default
maxIterations: 50 // For complex tasks
```

---

## ⚠️ Safety & Best Practices

### 1. DRY RUN Testing
Test với requests không gửi email thật:
```json
{
  "request": "Simulate applying to React jobs (don't send emails)"
}
```

GPT-4 sẽ hiểu và **KHÔNG** gọi `sendApplicationEmail()`.

---

### 2. Explicit Instructions
Rõ ràng trong request:
```json
{
  "request": "Find NestJS jobs. Only analyze, don't send any emails yet."
}
```

---

### 3. Monitoring

Check `toolCallsHistory` trong response để xem GPT-4 đã làm gì:

```json
{
  "toolCallsHistory": [
    { "tool": "getLatestPosts", "args": {...}, "result": {...} },
    { "tool": "analyzeJobPost", "args": {...}, "result": {...} }
  ]
}
```

---

### 4. Error Handling

GPT-4 tự động xử lý lỗi:
```
Tool fails → GPT-4 receives error message → GPT-4 adapts strategy
```

Example:
```
User: "Analyze post abc-123"
→ Tool returns: { error: "Post not found" }
→ GPT-4: "The post abc-123 doesn't exist. Please provide a valid post ID."
```

---

## 📊 Performance

### Token Usage
- Average: **~2,000-5,000 tokens/request**
- Complex requests: **~10,000 tokens**

### Cost Estimate (GPT-4)
- Simple query: **$0.02 - $0.05**
- Complex automation: **$0.10 - $0.20**

### Speed
- Average: **10-30 seconds**
- Depends on: number of tool calls, model speed, network latency

---

## 🚀 Advanced Examples

### Example 1: Priority-Based Application
```json
{
  "request": "Analyze all posts. For those matching 'Senior Backend Developer' with NestJS and PostgreSQL, send applications immediately. For others matching just 'Backend', generate cover letters but don't send yet."
}
```

---

### Example 2: Conditional Logic
```json
{
  "request": "Get the latest 20 posts. If more than 10 are job posts, only apply to ones that mention 'remote'. Otherwise, apply to all job posts."
}
```

---

### Example 3: Data Analysis
```json
{
  "request": "Analyze 100 posts and tell me: 1) How many are jobs? 2) What are the top 5 most common skills mentioned? 3) How many mention remote work?"
}
```

GPT-4 sẽ tự động chain các tool calls phức tạp để trả lời.

---

## 🔮 Future Enhancements

### Ideas cho Tools Mới

```typescript
// GPT-4 sẽ TỰ ĐỘNG biết cách dùng khi được thêm vào

// Tool 6: Update Resume
updateResume({ 
  jobDescription: string,
  currentResume: string 
})

// Tool 7: Schedule Interview
scheduleInterview({
  companyEmail: string,
  availableSlots: string[]
})

// Tool 8: Track Applications
trackApplicationStatus({
  postId: string,
  status: 'sent' | 'interview' | 'rejected'
})
```

**Không cần code lại logic** - chỉ cần:
1. Thêm tool definition
2. Implement tool function
3. GPT-4 tự hiểu và dùng!

---

## 📚 So Sánh với Hard-Coded

| Aspect              | Hard-Coded Workflow        | Autonomous Agent            |
|---------------------|----------------------------|------------------------------|
| Flexibility         | ❌ Cứng nhắc              | ✅ Linh hoạt cao            |
| Code Maintenance    | ❌ Phải code lại          | ✅ Không cần code           |
| Handle Complexity   | ❌ Giới hạn               | ✅ Vô hạn                   |
| Natural Language    | ❌ Không hỗ trợ           | ✅ Hoàn toàn                |
| Error Adaptation    | ❌ Fail hard              | ✅ Tự adapt                 |
| Multi-step Reasoning| ❌ Pre-defined            | ✅ Dynamic                  |
| Cost                | ✅ Free                   | ❌ $0.02-0.20/request       |
| Speed               | ✅ Fast (~1s)             | ❌ Slower (~10-30s)         |

---

## 🎓 Learning Path

### Beginner
1. Test các example đơn giản trong `test-autonomous-agent.http`
2. Quan sát `toolCallsHistory` để hiểu GPT-4 làm gì
3. Thử modify requests, xem GPT-4 adapt thế nào

### Intermediate
1. Viết requests phức tạp đa bước
2. Test error handling (invalid post IDs, etc.)
3. Customize system prompt để điều chỉnh behavior

### Advanced
1. Thêm tools mới
2. Integrate với services khác (calendar, Notion, etc.)
3. Tạo multi-agent systems (nhiều agents làm việc cùng nhau)

---

## 🤝 Contributing

Thêm công cụ mới:

1. **Define tool** trong `getToolDefinitions()`:
```typescript
{
  type: 'function',
  function: {
    name: 'yourNewTool',
    description: 'What it does',
    parameters: { /* JSON Schema */ }
  }
}
```

2. **Implement tool** trong `executeTool()`:
```typescript
case 'yourNewTool':
  return this.toolYourNewTool(args);
```

3. **Create implementation**:
```typescript
private async toolYourNewTool(args: any) {
  // Your logic here
  return result;
}
```

4. **Test** - GPT-4 sẽ TỰ ĐỘNG biết cách dùng!

---

## 📞 Support

- 📖 Documentation: Đọc file này
- 🐛 Issues: Check logs trong response
- 💬 Questions: Review `toolCallsHistory` để debug

---

**Built with ❤️ using GPT-4 + NestJS + Prisma**
