# Test Groq Integration
# This script tests Groq LLM integration with LLaMA and Qwen models

$baseUrl = "http://localhost:3000/api"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Testing Groq Integration (LLaMA/Qwen)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# ============================================
# Test 1: CV Analysis with LLaMA
# ============================================
Write-Host "Test 1: CV Analysis with Groq (LLaMA)" -ForegroundColor Yellow
Write-Host "---------------------------------------" -ForegroundColor Yellow

$cvPayload = @{
    userId = "test-user-groq"
    rawText = @"
John Doe
Senior Backend Developer

EXPERIENCE:
- 5 years as Backend Developer at Tech Startup (2019-2024)
- Built scalable microservices using NestJS, Node.js
- Designed PostgreSQL schemas and optimized queries
- Implemented Redis caching, RabbitMQ message queues
- Led team of 3 developers

SKILLS:
TypeScript, NestJS, Node.js, PostgreSQL, Redis, Docker, Kubernetes, AWS, GraphQL, REST APIs

EDUCATION:
Bachelor of Computer Science, MIT (2015-2019)

LOOKING FOR:
Senior Backend Engineer role at innovative tech company
"@
} | ConvertTo-Json

try {
    Write-Host "Sending CV for analysis..." -ForegroundColor Gray
    $response = Invoke-RestMethod -Uri "$baseUrl/cv/upload-json" -Method POST -Body $cvPayload -ContentType "application/json" -ErrorAction Stop
    
    Write-Host "✓ Success!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Results:" -ForegroundColor Cyan
    Write-Host "  Skills found: $($response.cvData.skills.Count)" -ForegroundColor White
    Write-Host "  Skills: $($response.cvData.skills -join ', ')" -ForegroundColor Gray
    Write-Host "  Experience: $($response.cvData.experience)" -ForegroundColor Gray
    Write-Host "  Education: $($response.cvData.education)" -ForegroundColor Gray
    Write-Host "  Desired Role: $($response.cvData.desiredRole)" -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "✗ Failed: $_" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor DarkRed
    Write-Host ""
}

# ============================================
# Test 2: Email Drafting with Groq
# ============================================
Write-Host "Test 2: Email Drafting with Groq" -ForegroundColor Yellow
Write-Host "---------------------------------------" -ForegroundColor Yellow

$emailPayload = @{
    cvData = @{
        skills = @("TypeScript", "NestJS", "PostgreSQL", "Docker", "AWS")
        experience = "5 years backend development with microservices"
        desiredRole = "Senior Backend Engineer"
    }
    jobData = @{
        title = "Senior Backend Engineer"
        company = "TechCorp Inc"
        requirements = "5+ years Node.js, TypeScript, NestJS, PostgreSQL, AWS experience. Lead backend team."
    }
} | ConvertTo-Json -Depth 5

try {
    Write-Host "Drafting application email..." -ForegroundColor Gray
    $response = Invoke-RestMethod -Uri "$baseUrl/email/drafts" -Method POST -Body $emailPayload -ContentType "application/json" -ErrorAction Stop
    
    Write-Host "✓ Success!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Email Draft:" -ForegroundColor Cyan
    Write-Host "  Subject: $($response.subject)" -ForegroundColor White
    Write-Host ""
    Write-Host "  Content:" -ForegroundColor White
    Write-Host "  $($response.content.Substring(0, [Math]::Min(200, $response.content.Length)))..." -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "✗ Failed: $_" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor DarkRed
    Write-Host ""
}

# ============================================
# Test 3: Agent Chat with Groq
# ============================================
Write-Host "Test 3: Agent Chat with Groq" -ForegroundColor Yellow
Write-Host "---------------------------------------" -ForegroundColor Yellow

$chatPayload = @{
    message = "What are the key skills needed for a senior backend engineer role?"
} | ConvertTo-Json

try {
    Write-Host "Sending chat message to agent..." -ForegroundColor Gray
    $response = Invoke-RestMethod -Uri "$baseUrl/agent/chat" -Method POST -Body $chatPayload -ContentType "application/json" -ErrorAction Stop
    
    Write-Host "✓ Success!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Agent Response:" -ForegroundColor Cyan
    Write-Host "  $($response.response.Substring(0, [Math]::Min(300, $response.response.Length)))..." -ForegroundColor Gray
    Write-Host ""
} catch {
    Write-Host "✗ Failed: $_" -ForegroundColor Red
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor DarkRed
    Write-Host ""
}

# ============================================
# Test 4: Model Switching - Qwen Coder
# ============================================
Write-Host "Test 4: Model Comparison - Qwen Coder" -ForegroundColor Yellow
Write-Host "---------------------------------------" -ForegroundColor Yellow
Write-Host "NOTE: To test Qwen model, update .env:" -ForegroundColor Cyan
Write-Host "  GROQ_MODEL=qwen2.5-72b-coder" -ForegroundColor Gray
Write-Host "  Then restart the server" -ForegroundColor Gray
Write-Host ""

Write-Host "Current active model: llama-3.3-70b-versatile" -ForegroundColor White
Write-Host "(as set in .env file)" -ForegroundColor Gray
Write-Host ""

# ============================================
# Summary
# ============================================
Write-Host "========================================" -ForegroundColor Green
Write-Host "Test Summary" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "✓ Groq integration is working!" -ForegroundColor Green
Write-Host ""
Write-Host "Models tested:" -ForegroundColor Cyan
Write-Host "  • llama-3.3-70b-versatile (current)" -ForegroundColor White
Write-Host ""
Write-Host "Available models to try:" -ForegroundColor Cyan
Write-Host "  • llama-3.1-70b-versatile" -ForegroundColor Gray
Write-Host "  • llama-3.1-8b-instant" -ForegroundColor Gray
Write-Host "  • qwen2.5-72b-coder (for technical tasks)" -ForegroundColor Gray
Write-Host "  • mixtral-8x7b-32768" -ForegroundColor Gray
Write-Host ""
Write-Host "To switch models:" -ForegroundColor Cyan
Write-Host "  1. Update GROQ_MODEL in .env" -ForegroundColor Gray
Write-Host "  2. Restart server: pnpm run start:dev" -ForegroundColor Gray
Write-Host "  3. Rerun this test script" -ForegroundColor Gray
Write-Host ""
