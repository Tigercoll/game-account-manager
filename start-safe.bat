@echo off
chcp 65001 >nul
echo ========================================
echo 游戏账号管理器启动脚本
echo ========================================
echo.

echo [1/4] 检查端口占用情况...
echo.

REM 检查 3001 端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING"') do (
    set PORT_3001=%%a
    goto found_3001
)
set PORT_3001=
:found_3001

REM 检查 5173 端口
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173.*LISTENING"') do (
    set PORT_5173=%%a
    goto found_5173
)
set PORT_5173=
:found_5173

if not "%PORT_3001%"=="" (
    echo [!] 发现 3001 端口被占用 (PID: %PORT_3001%)
    echo [*] 正在终止进程...
    taskkill /F /PID %PORT_3001% >nul 2>&1
    if errorlevel 1 (
        echo [x] 终止失败，可能需要管理员权限
    ) else (
        echo [✓] 已清理 3001 端口
    )
    timeout /t 1 /nobreak >nul
)

if not "%PORT_5173%"=="" (
    echo [!] 发现 5173 端口被占用 (PID: %PORT_5173%)
    echo [*] 正在终止进程...
    taskkill /F /PID %PORT_5173% >nul 2>&1
    if errorlevel 1 (
        echo [x] 终止失败，可能需要管理员权限
    ) else (
        echo [✓] 已清理 5173 端口
    )
    timeout /t 1 /nobreak >nul
)

if "%PORT_3001%"=="" if "%PORT_5173%"=="" (
    echo [✓] 端口检查完成，无占用
)

echo.
echo [2/4] 检查数据库文件...
if exist "server\game-account-manager.db" (
    echo [✓] 数据库文件存在
) else (
    echo [!] 数据库文件不存在，将自动创建
)

echo.
echo [3/4] 启动后端服务器...
start "后端服务" /min cmd /c "node server/index.js"
timeout /t 2 /nobreak >nul

REM 验证后端是否启动成功
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING"') do (
    echo [✓] 后端服务启动成功 (http://localhost:3001)
    goto backend_ok
)
echo [x] 后端服务启动失败
pause
exit /b 1
:backend_ok

echo.
echo [4/4] 启动前端开发服务器...
echo [*] 前端地址: http://localhost:5173
echo.
echo ========================================
echo 按 Ctrl+C 可停止服务
echo ========================================
echo.
npm run dev
