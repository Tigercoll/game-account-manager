# 游戏账号管理器启动脚本
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "  游戏账号管理器 - 启动中..." -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# 切换到脚本所在目录
Set-Location $PSScriptRoot

# 检查并停止现有的node进程
$existingProcesses = Get-Process -Name node -ErrorAction SilentlyContinue
if ($existingProcesses) {
    Write-Host "发现现有的node进程，正在停止..." -ForegroundColor Yellow
    $existingProcesses | Stop-Process -Force
    Start-Sleep -Seconds 2
    Write-Host "✓ 已停止现有进程" -ForegroundColor Green
    Write-Host ""
}

# 启动后端服务器
Write-Host "正在启动后端服务器..." -ForegroundColor Yellow
$backendDir = $PSScriptRoot
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; npm run server" -WindowStyle Minimized

Start-Sleep -Seconds 4

# 启动前端开发服务器
Write-Host "正在启动前端开发服务器..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; npm run dev" -WindowStyle Minimized

Start-Sleep -Seconds 6

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "  ✓ 服务启动完成！" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "前端地址: http://localhost:5173" -ForegroundColor White
Write-Host "后端地址: http://localhost:3001" -ForegroundColor White
Write-Host ""
Write-Host "正在打开浏览器..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

# 打开浏览器
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "✓ 应用已启动，浏览器已打开" -ForegroundColor Green
Write-Host "提示：前后端服务在最小化窗口中运行" -ForegroundColor Gray
Write-Host ""

