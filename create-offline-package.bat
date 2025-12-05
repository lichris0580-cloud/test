@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul 2>&1

echo ========================================
echo   创建离线部署包
echo ========================================
echo.

if not exist "dist" (
    echo [错误] 未找到 dist 目录，正在构建项目...
    call npm run build
    if errorlevel 1 (
        echo [错误] 构建失败
        pause
        exit /b 1
    )
)

echo [信息] 正在创建离线部署包...
echo.

set datetime=
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value 2^>nul') do (
    if not defined datetime set datetime=%%I
)

if not defined datetime (
    for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd"') do set datetime=%%I
)

if not defined datetime (
    set datetime=%date:~0,4%%date:~5,2%%date:~8,2%
    set datetime=!datetime: =0!
)

set PACKAGE_NAME=document-editor-offline-%datetime%
set PACKAGE_DIR=%PACKAGE_NAME%

if exist "%PACKAGE_DIR%" (
    echo [信息] 删除旧的打包目录...
    rmdir /s /q "%PACKAGE_DIR%" 2>nul
)

mkdir "%PACKAGE_DIR%" 2>nul
if not exist "%PACKAGE_DIR%" (
    echo [错误] 无法创建打包目录
    pause
    exit /b 1
)

mkdir "%PACKAGE_DIR%\dist" 2>nul

echo [信息] 复制文件...
xcopy /E /I /Y /Q dist "%PACKAGE_DIR%\dist\" >nul 2>&1

if exist "server.js" copy /Y "server.js" "%PACKAGE_DIR%\" >nul 2>&1
if exist "start-server.bat" copy /Y "start-server.bat" "%PACKAGE_DIR%\" >nul 2>&1
if exist "start-server.sh" copy /Y "start-server.sh" "%PACKAGE_DIR%\" >nul 2>&1
if exist "start-server-python.py" copy /Y "start-server-python.py" "%PACKAGE_DIR%\" >nul 2>&1
if exist "start-server-python.bat" copy /Y "start-server-python.bat" "%PACKAGE_DIR%\" >nul 2>&1
if exist "离线部署说明.md" copy /Y "离线部署说明.md" "%PACKAGE_DIR%\" >nul 2>&1
if exist "package-offline.json" copy /Y "package-offline.json" "%PACKAGE_DIR%\package.json" >nul 2>&1

echo [信息] 创建压缩包...
if exist "%PACKAGE_NAME%.zip" del /F /Q "%PACKAGE_NAME%.zip" >nul 2>&1

powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path '%PACKAGE_DIR%' -DestinationPath '%PACKAGE_NAME%.zip' -Force"

if errorlevel 1 (
    echo [警告] 压缩包创建失败，但文件已复制到目录: %PACKAGE_DIR%
    echo [提示] 您可以手动压缩该目录
    pause
    exit /b 1
)

echo [成功] 离线部署包已创建: %PACKAGE_NAME%.zip
echo.
echo [信息] 清理临时文件...
rmdir /s /q "%PACKAGE_DIR%" >nul 2>&1
echo [完成] 打包完成！

echo.
pause
endlocal
