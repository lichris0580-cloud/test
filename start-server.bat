@echo off
chcp 65001 >nul
echo ========================================
echo   文档编辑系统 - 离线服务器启动
echo ========================================
echo.

REM 检查 Node.js 是否安装
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo [信息] 检测到 Node.js
node --version
echo.

REM 检查 dist 目录是否存在
if not exist "dist" (
    echo [错误] 未找到 dist 目录，请先构建项目
    echo 运行命令: npm run build
    pause
    exit /b 1
)

echo [信息] 正在启动服务器...
echo.
node server.js

pause


