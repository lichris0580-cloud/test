#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
简单的 HTTP 服务器，用于离线运行静态文件
支持 Python 3.x
"""

import http.server
import socketserver
import os
import sys
from pathlib import Path

PORT = 3000
DIST_DIR = Path(__file__).parent / 'dist'

class SPAHandler(http.server.SimpleHTTPRequestHandler):
    """支持 SPA 路由的 HTTP 请求处理器"""
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST_DIR), **kwargs)
    
    def end_headers(self):
        # 添加 CORS 头（如果需要）
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()
    
    def do_GET(self):
        # 处理哈希路由（所有路径返回 index.html，路由在客户端处理）
        request_path = self.path.split('?')[0]
        
        # 如果是资源文件，正常处理
        if request_path.startswith('/assets/'):
            path = self.translate_path(self.path)
            if os.path.exists(path) and os.path.isfile(path):
                super().do_GET()
                return
        
        # 其他所有路径都返回 index.html（哈希路由在客户端处理）
        index_path = DIST_DIR / 'index.html'
        if index_path.exists():
            self.path = '/index.html'
            super().do_GET()
        else:
            self.send_error(404, "File not found")

def main():
    # 检查 dist 目录是否存在
    if not DIST_DIR.exists():
        print("[错误] 未找到 dist 目录，请先构建项目")
        print("运行命令: npm run build")
        sys.exit(1)
    
    # 切换到 dist 目录
    os.chdir(DIST_DIR)
    
    try:
        with socketserver.TCPServer(("", PORT), SPAHandler) as httpd:
            print("========================================")
            print("  文档编辑系统 - 离线服务器启动")
            print("========================================")
            print("")
            print(f"[信息] 服务器已启动！")
            print(f"[信息] 访问地址: http://localhost:{PORT}/")
            print(f"[信息] 使用哈希路由，所有路由在客户端处理")
            print(f"[信息] 按 Ctrl+C 停止服务器")
            print("")
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[信息] 服务器已停止")
        sys.exit(0)
    except OSError as e:
        if e.errno == 98:  # Address already in use
            print(f"[错误] 端口 {PORT} 已被占用，请关闭占用该端口的程序或修改 PORT 变量")
        else:
            print(f"[错误] 启动服务器失败: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()

