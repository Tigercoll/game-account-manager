# 游戏账号管理器启动脚本 (PowerShell版)
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "游戏账号管理器启动脚本" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 检查并清理端口
Write-Host "[1/4] 检查端口占用情况..." -ForegroundColor Yellow
Write-Host ""

function Stop-PortProcess {
    param([int]$Port)
    
    $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($connections) {
        foreach ($conn in $connections) {
            $pid = $conn.OwningProcess
            Write-Host "[!] 发现 $Port 端口被占用 (PID: $pid)" -ForegroundColor Red
            Write-Host "[*] 正在终止进程..." -ForegroundColor Yellow
            try {
                Stop-Process -Id $pid -Force -ErrorAction Stop
                Write-Host "[✓] 已清理 $Port 端口" -ForegroundColor Green
                Start-Sleep -Milliseconds 500
            } catch {
                Write-Host "[x] 终止失败: $_" -ForegroundColor Red
            }
        }
    }
}

Stop-PortProcess -Port 3001
Stop-PortProcess -Port 5173

$check3001 = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
$check5173 = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue

if (-not $check3001 -and -not $check5173) {
    Write-Host "[✓] 端口检查完成，无占用" -ForegroundColor Green
}

Write-Host ""

# 2. 检查数据库
Write-Host "[2/4] 检查数据库文件..." -ForegroundColor Yellow
if (Test-Path "server\game-account-manager.db") {
    Write-Host "[✓] 数据库文件存在" -ForegroundColor Green
} else {
    Write-Host "[!] 数据库文件不存在，将自动创建" -ForegroundColor Yellow
}

Write-Host ""

# 3. 启动后端
Write-Host "[3/4] 启动后端服务器..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "node server/index.js" -WindowStyle Minimized
Start-Sleep -Seconds 2

# 验证后端
$backendCheck = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
if ($backendCheck) {
    Write-Host "[✓] 后端服务启动成功 (http://localhost:3001)" -ForegroundColor Green
} else {
    Write-Host "[x] 后端服务启动失败" -ForegroundColor Red
    Read-Host "按回车键退出"
    exit 1
}

Write-Host ""

# 4. 启动前端
Write-Host "[4/4] 启动前端开发服务器..." -ForegroundColor Yellow
Write-Host "[*] 前端地址: http://localhost:5173" -ForegroundColor Cyan
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "按 Ctrl+C 可停止服务" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

npm run dev
