#!/bin/bash

echo "========================================"
echo "  创建离线部署包"
echo "========================================"
echo ""

# 检查 dist 目录是否存在
if [ ! -d "dist" ]; then
    echo "[错误] 未找到 dist 目录，正在构建项目..."
    npm run build
    if [ $? -ne 0 ]; then
        echo "[错误] 构建失败"
        exit 1
    fi
fi

echo "[信息] 正在创建离线部署包..."
echo ""

# 创建临时打包目录
PACKAGE_NAME="document-editor-offline-$(date +%Y%m%d)"
PACKAGE_DIR="$PACKAGE_NAME"

if [ -d "$PACKAGE_DIR" ]; then
    echo "[信息] 删除旧的打包目录..."
    rm -rf "$PACKAGE_DIR"
fi

mkdir -p "$PACKAGE_DIR/dist"

echo "[信息] 复制文件..."
cp -r dist/* "$PACKAGE_DIR/dist/"
cp server.js "$PACKAGE_DIR/"
cp start-server.bat "$PACKAGE_DIR/"
cp start-server.sh "$PACKAGE_DIR/"
cp start-server-python.py "$PACKAGE_DIR/"
cp start-server-python.bat "$PACKAGE_DIR/"
cp 离线部署说明.md "$PACKAGE_DIR/"
cp package-offline.json "$PACKAGE_DIR/package.json"

# 给脚本添加执行权限
chmod +x "$PACKAGE_DIR/start-server.sh"
chmod +x "$PACKAGE_DIR/start-server-python.py"

echo "[信息] 创建压缩包..."
if [ -f "$PACKAGE_NAME.zip" ]; then
    rm -f "$PACKAGE_NAME.zip"
fi

zip -r "$PACKAGE_NAME.zip" "$PACKAGE_DIR" > /dev/null

if [ $? -eq 0 ]; then
    echo "[成功] 离线部署包已创建: $PACKAGE_NAME.zip"
    echo ""
    echo "[信息] 清理临时文件..."
    rm -rf "$PACKAGE_DIR"
    echo "[完成] 打包完成！"
else
    echo "[警告] 压缩包创建失败，但文件已复制到目录: $PACKAGE_DIR"
fi

echo ""


