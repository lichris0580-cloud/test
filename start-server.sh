#!/bin/bash

echo "========================================"
echo "  文档编辑系统 - 离线服务器启动"
echo "========================================"
echo ""

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "[错误] 未检测到 Node.js，请先安装 Node.js"
    echo "下载地址: https://nodejs.org/"
    exit 1
fi

echo "[信息] 检测到 Node.js"
node --version
echo ""

# 检查 dist 目录是否存在
if [ ! -d "dist" ]; then
    echo "[错误] 未找到 dist 目录，请先构建项目"
    echo "运行命令: npm run build"
    exit 1
fi

echo "[信息] 正在启动服务器..."
echo ""
node server.js


