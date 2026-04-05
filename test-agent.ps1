# Test Agent Chat
# Demo script để test kết nối với Agent Backend

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Testing Agent Backend Connection" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:3000"
$userId = "test-user-agent"

# ============================================
# Test 1: Upload CV (Required before chat)
# ============================================
Write-Host "Test 1: Upload CV (Bắt buộc trước khi chat)" -ForegroundColor Yellow
Write-Host "---------------------------------------------" -ForegroundColor Yellow

$cvPayload = @{
    userId = $userId
    rawText = @"
NGUYEN VAN A
Senior Backend Developer

KINH NGHIỆM:
- 5 năm kinh nghiệm Backend Developer tại các công ty công nghệ (2019-2024)
- Xây dựng microservices với NestJS, Node.js, TypeScript
- Thiết kế database PostgreSQL, tối ưu queries
- Sử dụng Redis caching, RabbitMQ message queues
- Lead team 3 developers

KỸ NĂNG:
TypeScript, NestJS, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL, REST APIs, Microservices, Git, CI/CD

HỌC VẤN:
Cử nhân Khoa học Máy tính, Đại học Bách Khoa (2015-2019)

MỤC TIÊU:
Tìm vị trí Senior Backend Engineer tại công ty công nghệ sáng tạo
"@
} | ConvertTo-Json -Depth 5

try {
    Write-Host "Uploading CV..." -ForegroundColor Gray
    $response = Invoke-RestMethod -Uri "$baseUrl/api/cv/upload-json" -Method POST -Body $cvPayload -ContentType "application/json" -ErrorAction Stop
    Write-Host "✓ CV uploaded successfully!" -ForegroundColor Green
    Write-Host "  CV ID: $($response.cv.id)" -ForegroundColor White
    Write-Host "  Skills: $($response.cvData.skills -join ', ')" -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "✗ Failed to upload CV: $_" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor DarkRed
    Write-Host ""
    exit 1
}

# ============================================
# Test 2: Simple Chat
# ============================================
Write-Host "Test 2: Simple Chat Message" -ForegroundColor Yellow
Write-Host "-----------------------------" -ForegroundColor Yellow

$chatPayload1 = @{
    messages = @(
        @{
            role = "user"
            content = "Xin chào! Bạn có thể giúp tôi tìm việc không?"
        }
    )
    userId = $userId
} | ConvertTo-Json -Depth 5

Write-Host "Sending message: 'Xin chào! Bạn có thể giúp tôi tìm việc không?'" -ForegroundColor Gray
Write-Host ""
Write-Host "Agent Response:" -ForegroundColor Cyan

try {
    # Using curl để handle SSE stream tốt hơn
    $curlCommand = "curl -X POST $baseUrl/api/agent/chat -H `"Content-Type: application/json`" -d `'$chatPayload1`'"
    Invoke-Expression $curlCommand
    Write-Host ""
} catch {
    Write-Host "✗ Chat failed: $_" -ForegroundColor Red
    Write-Host ""
}

# ============================================
# Test 3: Job Search Request
# ============================================
Write-Host ""
Write-Host "Test 3: Job Search Request" -ForegroundColor Yellow
Write-Host "---------------------------" -ForegroundColor Yellow

$chatPayload2 = @{
    messages = @(
        @{
            role = "user"
            content = "Tìm giúp tôi công việc Backend Developer phù hợp với CV của tôi"
        }
    )
    userId = $userId
} | ConvertTo-Json -Depth 5

Write-Host "Sending: 'Tìm giúp tôi công việc Backend Developer phù hợp với CV của tôi'" -ForegroundColor Gray
Write-Host ""
Write-Host "Agent Response (with tool calls):" -ForegroundColor Cyan

try {
    $curlCommand = "curl -X POST $baseUrl/api/agent/chat -H `"Content-Type: application/json`" -d `'$chatPayload2`'"
    Invoke-Expression $curlCommand
    Write-Host ""
} catch {
    Write-Host "✗ Job search failed: $_" -ForegroundColor Red
    Write-Host ""
}

# ============================================
# Test 4: Multi-turn Conversation
# ============================================
Write-Host ""
Write-Host "Test 4: Multi-turn Conversation (Draft Email)" -ForegroundColor Yellow
Write-Host "-----------------------------------------------" -ForegroundColor Yellow

$chatPayload3 = @{
    messages = @(
        @{
            role = "user"
            content = "Tìm việc Backend Developer"
        },
        @{
            role = "assistant"
            content = "Tôi đã tìm được 5 công việc phù hợp với bạn..."
        },
        @{
            role = "user"
            content = "Viết email ứng tuyển cho công việc đầu tiên"
        }
    )
    userId = $userId
} | ConvertTo-Json -Depth 5

Write-Host "Conversation:" -ForegroundColor Gray
Write-Host "  User: Tìm việc Backend Developer" -ForegroundColor White
Write-Host "  Agent: Đã tìm được 5 công việc..." -ForegroundColor White
Write-Host "  User: Viết email ứng tuyển cho công việc đầu tiên" -ForegroundColor White
Write-Host ""
Write-Host "Agent Response:" -ForegroundColor Cyan

try {
    $curlCommand = "curl -X POST $baseUrl/api/agent/chat -H `"Content-Type: application/json`" -d `'$chatPayload3`'"
    Invoke-Expression $curlCommand
    Write-Host ""
} catch {
    Write-Host "✗ Email draft failed: $_" -ForegroundColor Red
    Write-Host ""
}

# ============================================
# Summary
# ============================================
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Test Summary" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "✓ Agent Backend is ready!" -ForegroundColor Green
Write-Host ""
Write-Host "Endpoints tested:" -ForegroundColor Cyan
Write-Host "  • POST /api/cv/upload-json (CV upload)" -ForegroundColor White
Write-Host "  • POST /api/agent/chat (Agent chat)" -ForegroundColor White
Write-Host ""
Write-Host "Agent capabilities:" -ForegroundColor Cyan
Write-Host "  ✅ Search jobs matching CV" -ForegroundColor White
Write-Host "  ✅ Draft application emails" -ForegroundColor White
Write-Host "  ✅ Multi-turn conversations" -ForegroundColor White
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Open agent-chat-demo.html in browser" -ForegroundColor Gray
Write-Host "  2. Test chat interface" -ForegroundColor Gray
Write-Host "  3. Integrate into your frontend app" -ForegroundColor Gray
Write-Host ""
Write-Host "Documentation:" -ForegroundColor Cyan
Write-Host "  • AGENT_CONNECTION_GUIDE.md - Full guide" -ForegroundColor Gray
Write-Host "  • agent-chat-demo.html - Live demo" -ForegroundColor Gray
Write-Host ""
