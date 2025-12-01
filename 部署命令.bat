@echo off
chcp 65001 >nul
echo ========================================
echo GitHub Pages 部署脚本
echo ========================================
echo.

echo [1/5] 检查 Git 安装...
git --version >nul 2>&1
if errorlevel 1 (
    echo 错误: 未检测到 Git，请先安装 Git
    echo 下载地址: https://git-scm.com/download/win
    echo.
    pause
    exit /b 1
)
echo Git 已安装
echo.

echo [2/5] 初始化 Git 仓库...
if not exist .git (
    git init
    echo Git 仓库初始化完成
) else (
    echo Git 仓库已存在
)
echo.

echo [3/5] 添加远程仓库...
git remote remove origin 2>nul
git remote add origin https://github.com/lichris0580-cloud/OA.git
echo 远程仓库已添加: https://github.com/lichris0580-cloud/OA.git
echo.

echo [4/5] 添加所有文件...
git add .
echo 文件已添加到暂存区
echo.

echo [5/5] 提交并推送代码...
echo 请输入提交信息（直接回车使用默认信息）:
set /p commit_msg="提交信息: "
if "%commit_msg%"=="" set commit_msg=Initial commit: 发文流程编辑系统

git commit -m "%commit_msg%"
if errorlevel 1 (
    echo 警告: 提交可能失败，可能是没有更改或已提交
)

git branch -M main
git push -u origin main
if errorlevel 1 (
    echo.
    echo ========================================
    echo 推送失败！可能的原因：
    echo 1. 需要配置 Git 用户信息
    echo 2. 需要配置 GitHub 认证（SSH 密钥或 Personal Access Token）
    echo.
    echo 请按照以下步骤操作：
    echo 1. 配置用户信息：
    echo    git config --global user.name "你的名字"
    echo    git config --global user.email "你的邮箱"
    echo.
    echo 2. 如果使用 HTTPS，可能需要输入 GitHub 用户名和 Personal Access Token
    echo    获取 Token: https://github.com/settings/tokens
    echo ========================================
) else (
    echo.
    echo ========================================
    echo 代码推送成功！
    echo.
    echo 下一步：
    echo 1. 访问 https://github.com/lichris0580-cloud/OA
    echo 2. 进入 Settings - Pages
    echo 3. Source 选择 "GitHub Actions"
    echo 4. 保存后等待自动部署
    echo.
    echo 部署地址: https://lichris0580-cloud.github.io/OA/
    echo ========================================
)
echo.
pause

