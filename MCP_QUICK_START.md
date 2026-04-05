# MCP Quick Start Guide

## 🚀 Quick Start

Bạn đã setup xong MCP Server trong NestJS! Đây là hướng dẫn nhanh để bắt đầu.

## ✅ Kiểm tra Server đã chạy

Server đã khởi động tại: `http://localhost:3000`

MCP Endpoints:
- **SSE**: `POST http://localhost:3000/api/mcp/sse`
- **Message**: `POST http://localhost:3000/api/mcp/message`

## 🔧 Tools đã có sẵn

1. **search_posts** - Tìm kiếm posts theo từ khóa
2. **get_post_stats** - Lấy thống kê về posts

## 📝 Test nhanh với cURL

### 1. List Tools

```bash
curl -X POST http://localhost:3000/api/mcp/sse \
  -H "Content-Type: application/json" \
  --no-buffer
```

### 2. Test search_posts

Tạo file `test-mcp.ps1`:

```powershell
# Test MCP Server
$baseUrl = "http://localhost:3000/api/mcp"

Write-Host "Testing MCP Server..." -ForegroundColor Green

# Test 1: List tools
Write-Host "`nTest 1: List Tools" -ForegroundColor Yellow
$listToolsPayload = @{
    jsonrpc = "2.0"
    method = "tools/list"
    id = 1
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/message" -Method POST -Body $listToolsPayload -ContentType "application/json"
    Write-Host "Available tools:" -ForegroundColor Cyan
    $response.result.tools | ForEach-Object { Write-Host "  - $($_.name): $($_.description)" }
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}

# Test 2: Call search_posts
Write-Host "`nTest 2: Search Posts" -ForegroundColor Yellow
$searchPayload = @{
    jsonrpc = "2.0"
    method = "tools/call"
    params = @{
        name = "search_posts"
        arguments = @{
            keyword = "developer"
            limit = 5
        }
    }
    id = 2
} | ConvertTo-Json -Depth 5

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/message" -Method POST -Body $searchPayload -ContentType "application/json"
    Write-Host "Search results:" -ForegroundColor Cyan
    $response.result | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}

# Test 3: Get stats
Write-Host "`nTest 3: Get Post Stats" -ForegroundColor Yellow
$statsPayload = @{
    jsonrpc = "2.0"
    method = "tools/call"
    params = @{
        name = "get_post_stats"
        arguments = @{}
    }
    id = 3
} | ConvertTo-Json -Depth 5

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/message" -Method POST -Body $statsPayload -ContentType "application/json"
    Write-Host "Post statistics:" -ForegroundColor Cyan
    $response.result | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
}
```

Chạy test:
```powershell
.\test-mcp.ps1
```

## 🤖 Kết nối với Claude Desktop

Thêm vào `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "job-hunter": {
      "url": "http://localhost:3000/api/mcp/sse",
      "transport": "sse"
    }
  }
}
```

Location:
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- Mac: `~/Library/Application Support/Claude/claude_desktop_config.json`

## 🛠️ Tạo Tool mới

### Bước 1: Tạo file tool mới

`src/integrations/mcp/tools/your-tool.tool.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { YourService } from '../../../modules/your-module/your.service';
import { BaseMcpTool } from './base-mcp.tool';

@Injectable()
export class YourTool extends BaseMcpTool {
  constructor(private readonly yourService: YourService) {
    super();
  }

  getName(): string {
    return 'your_tool_name';
  }

  getDescription(): string {
    return 'What your tool does';
  }

  getInputSchema() {
    return {
      type: 'object' as const,
      properties: {
        param1: { type: 'string', description: 'Description' },
      },
      required: ['param1'] as string[],
    };
  }

  protected async executeInternal(args: Record<string, unknown>): Promise<unknown> {
    const param1 = args.param1 as string;
    const result = await this.yourService.method(param1);
    
    return {
      success: true,
      data: result,
      message: 'Success',
    };
  }
}
```

### Bước 2: Đăng ký trong module

`src/integrations/mcp/mcp.module.ts`:

```typescript
import { YourTool } from './tools/your-tool.tool';
import { YourModule } from '../../modules/your-module/your.module';

@Module({
  imports: [PostsModule, YourModule],
  providers: [
    McpService,
    SearchPostsTool,
    GetPostStatsTool,
    YourTool, // Thêm vào đây
  ],
})
export class McpModule {
  constructor(
    private readonly mcpService: McpService,
    private readonly yourTool: YourTool,
  ) {
    this.registerTools();
  }

  private registerTools(): void {
    this.mcpService.registerTool(this.searchPostsTool);
    this.mcpService.registerTool(this.getPostStatsTool);
    this.mcpService.registerTool(this.yourTool); // Đăng ký
  }
}
```

### Bước 3: Rebuild và test

```bash
pnpm build
pnpm start:dev
```

## 📚 Tài liệu đầy đủ

Xem [MCP_INTEGRATION_GUIDE.md](./MCP_INTEGRATION_GUIDE.md) để biết chi tiết về:
- Architecture
- Advanced patterns
- Error handling
- Testing strategies
- Deployment considerations

## 🐛 Troubleshooting

### Tool không được đăng ký

Kiểm tra log khi start server:
```
[McpService] Registered MCP tool: search_posts
[McpService] Registered MCP tool: get_post_stats
```

Nếu không thấy → kiểm tra lại `registerTools()` trong `mcp.module.ts`

### SSE connection fails

1. Kiểm tra CORS settings
2. Verify endpoint: `http://localhost:3000/api/mcp/sse`
3. Check firewall/antivirus

### Tool execution error

Xem logs trong console, error sẽ được log đầy đủ:
```
[SearchPostsTool] Executing tool search_posts with args: {...}
[SearchPostsTool] Tool search_posts executed successfully
```

## 🎯 Next Steps

1. ✅ Tạo thêm tools cho các use cases của bạn
2. ✅ Kết nối với Claude/LLM client
3. ✅ Test với real data
4. ✅ Monitor performance và logs
5. ✅ Deploy to production

## 💡 Tips

- **Naming**: Dùng snake_case cho tool names
- **Descriptions**: Viết rõ ràng để LLM hiểu
- **Error handling**: BaseMcpTool tự động handle, trả về format chuẩn
- **Logging**: Tất cả tool calls được log tự động
- **Performance**: Cache kết quả cho các operations nặng

Happy coding! 🚀
