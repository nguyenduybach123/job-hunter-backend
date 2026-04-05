# Test MCP Server
$baseUrl = "http://localhost:3000/api/mcp"

Write-Host "Testing MCP Server..." -ForegroundColor Green
Write-Host "Base URL: $baseUrl" -ForegroundColor Cyan
Write-Host ""

# Test 1: List tools
Write-Host "Test 1: List Available Tools" -ForegroundColor Yellow
Write-Host "================================" -ForegroundColor Yellow

$listToolsPayload = @{
    jsonrpc = "2.0"
    method = "tools/list"
    id = 1
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/call" -Method POST -Body $listToolsPayload -ContentType "application/json" -ErrorAction Stop
    Write-Host "Success! Found $($response.result.tools.Count) tools:" -ForegroundColor Green
    $response.result.tools | ForEach-Object { 
        Write-Host "  • $($_.name)" -ForegroundColor Cyan
        Write-Host "    Description: $($_.description)" -ForegroundColor Gray
    }
} catch {
    Write-Host "Failed: $_" -ForegroundColor Red
    Write-Host "Response: $($_.Exception.Response)" -ForegroundColor DarkRed
}

# Test 2: Call search_posts
Write-Host ""
Write-Host "Test 2: Search Posts (keyword=developer, limit=5)" -ForegroundColor Yellow
Write-Host "======================================================" -ForegroundColor Yellow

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
    $response = Invoke-RestMethod -Uri "$baseUrl/call" -Method POST -Body $searchPayload -ContentType "application/json" -ErrorAction Stop
    Write-Host "Success!" -ForegroundColor Green
    $content = $response.result.content[0].text | ConvertFrom-Json
    Write-Host "Message: $($content.message)" -ForegroundColor Cyan
    Write-Host "Total posts: $($content.meta.total)" -ForegroundColor Cyan
    Write-Host "Found: $($content.data.Count) posts on page $($content.meta.page)" -ForegroundColor Cyan
} catch {
    Write-Host "Failed: $_" -ForegroundColor Red
    Write-Host "Response: $($_.Exception.Response)" -ForegroundColor DarkRed
}

# Test 3: Get stats
Write-Host ""
Write-Host "Test 3: Get Post Statistics" -ForegroundColor Yellow
Write-Host "============================" -ForegroundColor Yellow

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
    $response = Invoke-RestMethod -Uri "$baseUrl/call" -Method POST -Body $statsPayload -ContentType "application/json" -ErrorAction Stop
    Write-Host "Success!" -ForegroundColor Green
    $content = $response.result.content[0].text | ConvertFrom-Json
    Write-Host "Message: $($content.message)" -ForegroundColor Cyan
    Write-Host "Statistics:" -ForegroundColor Cyan
    Write-Host "  • Total posts: $($content.data.total)" -ForegroundColor White
    Write-Host "  • Processed: $($content.data.processed)" -ForegroundColor White
    Write-Host "  • Unprocessed: $($content.data.unprocessed)" -ForegroundColor White
    Write-Host "  • Job posts: $($content.data.jobPosts)" -ForegroundColor White
} catch {
    Write-Host "Failed: $_" -ForegroundColor Red
    Write-Host "Response: $($_.Exception.Response)" -ForegroundColor DarkRed
}

# Test 4: Error handling - call non-existent tool
Write-Host ""
Write-Host "Test 4: Error Handling (call non-existent tool)" -ForegroundColor Yellow
Write-Host "================================================" -ForegroundColor Yellow

$errorPayload = @{
    jsonrpc = "2.0"
    method = "tools/call"
    params = @{
        name = "non_existent_tool"
        arguments = @{}
    }
    id = 4
} | ConvertTo-Json -Depth 5

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/call" -Method POST -Body $errorPayload -ContentType "application/json" -ErrorAction Stop
    $content = $response.result.content[0].text | ConvertFrom-Json
    if ($content.error) {
        Write-Host "Error handled correctly!" -ForegroundColor Green
        Write-Host "Error message: $($content.message)" -ForegroundColor Cyan
        Write-Host "Available tools: $($content.availableTools -join ', ')" -ForegroundColor Cyan
    }
} catch {
    Write-Host "Unexpected error: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "All tests completed!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
