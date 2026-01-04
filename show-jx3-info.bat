@echo off
chcp 65001 >nul
echo ========================================
echo 剑网三副本数据监听器
echo ========================================
echo.
echo [✓] 找到数据目录:
echo     D:\SeasunGame\Game\JX3_CLASSIC\bin\classic_yq\interface\my#data
echo.
echo [*] 副本统计数据库: dungeon_stat.v3.db
echo [*] 角色信息文件: info.jx3dat  
echo [*] 用户数据: userdata.db
echo.
echo ========================================
echo 使用说明
echo ========================================
echo.
echo 1. 关键文件位置:
echo    - 副本CD: \!all-users@classic_yq\userdata\role_statistics\dungeon_stat.v3.db
echo    - 角色信息: \[角色ID]@classic_yq\info.jx3dat
echo    - 用户数据: \[角色ID]@classic_yq\userdata\userdata.db
echo.
echo 2. 下一步:
echo    - 打副本时，这些文件会自动更新
echo    - 需要开发解析器读取这些数据库文件
echo    - 建议：关闭游戏后再读取文件（避免占用）
echo.
echo 3. 角色ID目录示例:
dir /b "D:\SeasunGame\Game\JX3_CLASSIC\bin\classic_yq\interface\my#data" | findstr "@classic_yq"
echo.
echo ========================================
pause
