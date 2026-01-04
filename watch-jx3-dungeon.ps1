# 剑网三副本数据监听器
# 监听 my#data 目录下所有角色的副本统计数据变化

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "剑网三副本数据监听器" -ForegroundColor Cyan  
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$watchDir = "D:\SeasunGame\Game\JX3_CLASSIC\bin\classic_yq\interface\my#data"
$targetFile = "dungeon_stat.v3.db"

if (-not (Test-Path $watchDir)) {
    Write-Host "[x] 目录不存在: $watchDir" -ForegroundColor Red
    Read-Host "按回车键退出"
    exit 1
}

Write-Host "[✓] 监听目录: $watchDir" -ForegroundColor Green
Write-Host "[*] 监听文件: $targetFile" -ForegroundColor Yellow
Write-Host ""
Write-Host "等待文件变化..." -ForegroundColor Cyan
Write-Host "按 Ctrl+C 停止监听" -ForegroundColor Yellow
Write-Host ""

# 记录已处理的文件修改时间
$lastModified = @{}

# 创建文件监听器
$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $watchDir
$watcher.Filter = $targetFile
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

# 定义事件处理
$action = {
    $path = $Event.SourceEventArgs.FullPath
    $changeType = $Event.SourceEventArgs.ChangeType
    $timestamp = Get-Date -Format "HH:mm:ss"
    
    # 防止重复触发
    $currentTime = (Get-Item $path -ErrorAction SilentlyContinue)?.LastWriteTime.Ticks
    if ($lastModified[$path] -eq $currentTime) {
        return
    }
    $lastModified[$path] = $currentTime
    
    # 提取角色ID
    if ($path -match '(\\d+)@classic_yq') {
        $roleId = $Matches[1]
        Write-Host "[$timestamp] 检测到变化: 角色ID $roleId" -ForegroundColor Green
        Write-Host "  文件: $path" -ForegroundColor Yellow
        
        # 这里可以调用Node.js脚本解析数据
        # node jx3-parser.js $roleId
    }
}

# 注册事件
Register-ObjectEvent $watcher "Changed" -Action $action | Out-Null
Register-ObjectEvent $watcher "Created" -Action $action | Out-Null

# 初始扫描
Write-Host "[*] 扫描现有文件..." -ForegroundColor Yellow
Get-ChildItem -Path $watchDir -Recurse -Filter $targetFile -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.FullName -match '(\\d+)@classic_yq') {
        $roleId = $Matches[1]
        Write-Host "  找到角色数据: $roleId" -ForegroundColor Cyan
        Write-Host "    文件: $($_.FullName)" -ForegroundColor Gray
        Write-Host "    更新时间: $($_.LastWriteTime)" -ForegroundColor Gray
    }
}
Write-Host ""

# 保持运行
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
}
finally {
    $watcher.EnableRaisingEvents = $false
    $watcher.Dispose()
    Write-Host "`n监听已停止" -ForegroundColor Yellow
}
