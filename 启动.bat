@echo off
chcp 65001 >nul
title 游戏账号管理器 - 启动

echo ==================================
echo   游戏账号管理器 - 启动中...
echo ==================================
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0start.ps1"

pause
