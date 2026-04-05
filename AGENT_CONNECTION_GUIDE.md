# Hướng dẫn Kết nối Agent Backend

## 📋 Tổng quan

Agent Backend đã được tích hợp sẵn với:
- ✅ Endpoint: `POST /api/agent/chat`
- ✅ Transport: SSE (Server-Sent Events) streaming
- ✅ LLM Provider: Groq (LLaMA 3.3 70B)
- ✅ Tools: `search_jobs`, `draft_email`

---

## 🚀 Quick Start

### Khởi động Server

```bash
pnpm run start:dev
```

Server sẽ chạy tại: `http://localhost:3000`

---

## 💬 Chat với Agent

### 1. Test với curl (PowerShell)

#### Chat đơn giản

```powershell
curl -X POST http://localhost:3000/api/agent/chat `
  -H "Content-Type: application/json" `
  -d '{
    "messages": [
      { "role": "user", "content": "Xin chào! Tìm giúp tôi việc làm Backend Developer" }
    ],
    "userId": "demo-user"
  }'
```

#### Multi-turn conversation

```powershell
curl -X POST http://localhost:3000/api/agent/chat `
  -H "Content-Type: application/json" `
  -d '{
    "messages": [
      { "role": "user", "content": "Tìm việc Backend Developer" },
      { "role": "assistant", "content": "Tôi đã tìm được 5 công việc..." },
      { "role": "user", "content": "Viết email cho công việc đầu tiên" }
    ],
    "userId": "demo-user"
  }'
```

### 2. Test với Postman

1. **Method**: `POST`
2. **URL**: `http://localhost:3000/api/agent/chat`
3. **Headers**:
   ```
   Content-Type: application/json
   ```
4. **Body** (raw JSON):
   ```json
   {
     "messages": [
       { "role": "user", "content": "Tìm việc cho tôi" }
     ],
     "userId": "test-user-123"
   }
   ```

### 3. Test với JavaScript/Fetch

```javascript
// Browser hoặc Node.js với fetch
async function chatWithAgent(message, userId = 'demo-user') {
  const response = await fetch('http://localhost:3000/api/agent/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'user', content: message }
      ],
      userId: userId
    })
  });

  // Đọc SSE stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        console.log('Agent:', data);
      }
    }
  }
}

// Sử dụng
chatWithAgent('Tìm việc Backend Developer cho tôi');
```

---

## 🌐 Frontend Integration

### React Example

```typescript
import { useState, useEffect } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function AgentChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessage: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, newMessage]);
    setInput('');
    setStreaming(true);

    try {
      const response = await fetch('http://localhost:3000/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, newMessage],
          userId: 'user-123'
        })
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));
            
            if (data.type === 'text') {
              assistantMessage += data.content;
              // Update UI with streaming text
              setMessages(prev => {
                const newMsgs = [...prev];
                const lastMsg = newMsgs[newMsgs.length - 1];
                if (lastMsg && lastMsg.role === 'assistant') {
                  lastMsg.content = assistantMessage;
                } else {
                  newMsgs.push({ role: 'assistant', content: assistantMessage });
                }
                return newMsgs;
              });
            }
            
            if (data.type === 'tool_call') {
              console.log('Tool called:', data.tool);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            {msg.content}
          </div>
        ))}
      </div>
      
      <div className="input-area">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Nhập tin nhắn..."
          disabled={streaming}
        />
        <button onClick={sendMessage} disabled={streaming}>
          {streaming ? 'Đang gửi...' : 'Gửi'}
        </button>
      </div>
    </div>
  );
}
```

### Vue Example

```vue
<template>
  <div class="agent-chat">
    <div class="messages">
      <div v-for="(msg, i) in messages" :key="i" :class="['message', msg.role]">
        {{ msg.content }}
      </div>
    </div>

    <div class="input-area">
      <input 
        v-model="input" 
        @keyup.enter="sendMessage"
        :disabled="streaming"
        placeholder="Nhập tin nhắn..."
      />
      <button @click="sendMessage" :disabled="streaming">
        {{ streaming ? 'Đang gửi...' : 'Gửi' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const messages = ref<Message[]>([]);
const input = ref('');
const streaming = ref(false);

async function sendMessage() {
  if (!input.value.trim()) return;

  const newMessage: Message = { role: 'user', content: input.value };
  messages.value.push(newMessage);
  input.value = '';
  streaming.value = true;

  try {
    const response = await fetch('http://localhost:3000/api/agent/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: messages.value,
        userId: 'user-123'
      })
    });

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let assistantMessage = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6));
          
          if (data.type === 'text') {
            assistantMessage += data.content;
            const lastMsg = messages.value[messages.value.length - 1];
            if (lastMsg && lastMsg.role === 'assistant') {
              lastMsg.content = assistantMessage;
            } else {
              messages.value.push({ role: 'assistant', content: assistantMessage });
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Chat error:', error);
  } finally {
    streaming.value = false;
  }
}
</script>
```

---

## 📡 SSE Response Format

Agent gửi về các loại events:

### 1. Status Event
```json
{
  "type": "status",
  "content": "Agent is analyzing your request..."
}
```

### 2. Tool Call Event
```json
{
  "type": "tool_call",
  "tool": "search_jobs",
  "content": "Đang tìm kiếm công việc phù hợp..."
}
```

### 3. Tool Result Event
```json
{
  "type": "tool_result",
  "tool": "search_jobs",
  "content": "Tìm thấy 5 công việc phù hợp"
}
```

### 4. Text Event (Agent response)
```json
{
  "type": "text",
  "content": "Tôi đã tìm được 5 công việc Backend Developer..."
}
```

### 5. Error Event
```json
{
  "type": "error",
  "content": "Error message here"
}
```

---

## 🛠️ Agent Capabilities

### 1. Tìm việc (`search_jobs` tool)

Agent tự động:
- Lấy CV của user
- Tạo embedding từ CV
- Search jobs matching với vector similarity
- Trả về top 5 jobs phù hợp nhất

**Example:**
```
User: "Tìm việc Backend Developer cho tôi"
Agent: 
  1. Calls search_jobs tool
  2. Returns: "Tôi đã tìm được 5 công việc phù hợp:
     1. Senior Backend Engineer - TechCorp (95% match)
     2. Backend Developer - StartupXYZ (92% match)
     ..."
```

### 2. Viết email ứng tuyển (`draft_email` tool)

Agent tự động:
- Lấy thông tin job từ search results
- Lấy thông tin CV của user
- Generate email ứng tuyển personalized

**Example:**
```
User: "Viết email cho công việc đầu tiên"
Agent:
  1. Calls draft_email with jobIndex=1
  2. Returns: "Subject: Ứng tuyển vị trí Senior Backend Engineer
              
              Kính gửi TechCorp,
              
              Tôi là [Name], với 5 năm kinh nghiệm..."
```

---

## 🔧 Configuration

### Switch LLM Provider

```env
# Groq (fast, recommended)
LLM_PROVIDER=groq
GROQ_MODEL=llama-3.3-70b-versatile

# Gemini (good for embeddings)
LLM_PROVIDER=gemini

# OpenAI (most capable)
LLM_PROVIDER=openai
OPENAI_MODEL=gpt-4o
```

### Agent Settings

Agent tự động inject:
- ✅ `JobService` - Tìm kiếm jobs
- ✅ `CvService` - Lấy CV user
- ✅ `LlmProvider` - Generate responses
- ✅ `PrismaService` - Database access

---

## 📱 Mobile Integration (React Native)

```typescript
import { EventSource } from 'react-native-sse';

async function chatWithAgent(message: string) {
  const eventSource = new EventSource(
    'http://localhost:3000/api/agent/chat',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: message }],
        userId: 'user-123'
      })
    }
  );

  eventSource.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    console.log('Agent:', data);
  });

  eventSource.addEventListener('error', (error) => {
    console.error('Error:', error);
    eventSource.close();
  });
}
```

---

## 🧪 Testing Workflow

### Complete Test Flow

```bash
# 1. Upload CV trước
curl -X POST http://localhost:3000/api/cv/upload-json \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "rawText": "Senior Backend Developer with 5 years NestJS, TypeScript..."
  }'

# 2. Chat với Agent
curl -X POST http://localhost:3000/api/agent/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      { "role": "user", "content": "Tìm việc Backend cho tôi" }
    ],
    "userId": "test-user"
  }'

# 3. Follow-up: Draft email
curl -X POST http://localhost:3000/api/agent/chat \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      { "role": "user", "content": "Tìm việc Backend cho tôi" },
      { "role": "assistant", "content": "Đã tìm được 5 công việc..." },
      { "role": "user", "content": "Viết email cho công việc số 1" }
    ],
    "userId": "test-user"
  }'
```

---

## 🔐 Security Notes

### CORS Configuration

Agent endpoint đã enable CORS:
```typescript
res.setHeader('Access-Control-Allow-Origin', '*');
```

Để production, thay đổi trong `agent.controller.ts`:
```typescript
res.setHeader('Access-Control-Allow-Origin', 'https://yourdomain.com');
```

### Authentication

Hiện tại `userId` được pass qua body. Để production:

1. Add JWT authentication
2. Extract userId from token
3. Validate permissions

---

## 📊 Performance Tips

### 1. Connection Pooling
SSE connections are persistent - manage them carefully

### 2. Timeout Handling
```typescript
const controller = new AbortController();
setTimeout(() => controller.abort(), 30000); // 30s timeout

fetch('/api/agent/chat', {
  signal: controller.signal,
  // ...
})
```

### 3. Error Recovery
```typescript
let retryCount = 0;
const maxRetries = 3;

async function chatWithRetry(message: string) {
  try {
    await chatWithAgent(message);
  } catch (error) {
    if (retryCount < maxRetries) {
      retryCount++;
      console.log(`Retry ${retryCount}/${maxRetries}`);
      await chatWithRetry(message);
    }
  }
}
```

---

## 🐛 Troubleshooting

### Lỗi: "Bạn cần upload CV trước..."

**Giải pháp:** Upload CV trước khi chat:
```bash
curl -X POST http://localhost:3000/api/cv/upload-json \
  -H "Content-Type: application/json" \
  -d '{"userId":"test","rawText":"CV content..."}'
```

### Lỗi: SSE connection timeout

**Giải pháp:** 
- Check server đang chạy
- Check CORS settings
- Check network/firewall

### Agent không trả lời

**Giải pháp:**
- Check LLM_PROVIDER trong `.env`
- Check API keys (GROQ_API_KEY, etc)
- Check server logs

---

## 📚 Resources

- **Swagger Docs**: http://localhost:3000/api
- **Agent Controller**: `src/modules/agent/agent.controller.ts`
- **Agent Service**: `src/modules/agent/agent.service.ts`
- **LLM Integration**: `src/integrations/llm/`

---

## ✨ Next Steps

1. ✅ Upload CV của user
2. ✅ Kết nối frontend với `/api/agent/chat`
3. ✅ Implement SSE streaming UI
4. ✅ Handle tool calls (search_jobs, draft_email)
5. ✅ Add authentication
6. ✅ Deploy to production

**Agent Backend sẵn sàng phục vụ! 🚀**
