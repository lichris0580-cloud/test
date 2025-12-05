@echo off
chcp 65001 >nul
echo ========================================
echo   文档编辑系统 - 离线服务器启动 (Python)
echo ========================================
echo.

REM 检查 Python 是否安装
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Python，请先安装 Python 3.x
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [信息] 检测到 Python
python --version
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
python start-server-python.py

pause


