# 剑网三数据文件查找脚本

Write-Host "正在搜索剑网三数据文件..." -ForegroundColor Cyan
Write-Host ""

$searchPaths = @(
    "$env:USERPROFILE\Documents\JX3",
    "$env:USERPROFILE\Documents\My Games\JX3",
    "$env:USERPROFILE\Documents\Kingsoft\JX3",
    "C:\Program Files\Kingsoft",
    "C:\Program Files (x86)\Kingsoft",
    "D:\Kingsoft",
    "E:\Kingsoft",
    "D:\JX3",
    "E:\JX3"
)

$foundPaths = @()

foreach ($path in $searchPaths) {
    if (Test-Path $path) {
        Write-Host "[✓] 找到目录: $path" -ForegroundColor Green
        $foundPaths += $path
        
        # 列出子文件夹和重要文件
        Get-ChildItem $path -Recurse -Depth 2 -ErrorAction SilentlyContinue | 
            Where-Object { $_.Name -match "\.(jx3dat|lua|ini|cfg|db)$" -or $_.Name -match "userdata|@data|role" } |
            Select-Object -First 20 |
            ForEach-Object {
                Write-Host "  - $($_.FullName)" -ForegroundColor Yellow
            }
        Write-Host ""
    }
}

if ($foundPaths.Count -eq 0) {
    Write-Host "[!] 未找到常见的剑网三目录" -ForegroundColor Red
    Write-Host "请手动输入剑网三游戏或文档目录路径：" -ForegroundColor Yellow
} else {
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "找到 $($foundPaths.Count) 个可能的目录" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "常见的副本数据文件位置：" -ForegroundColor Cyan
Write-Host "1. userdata.jx3dat - 用户配置数据"
Write-Host "2. @DATA 目录 - 插件数据"
Write-Host "3. 角色数据文件通常在: interface\@data\ 下"
Write-Host ""

Read-Host "按回车键退出"
