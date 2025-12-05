// 简单的 HTTP 服务器，用于离线运行静态文件
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DIST_DIR = path.join(__dirname, 'dist');

// MIME 类型映射
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

const server = http.createServer((req, res) => {
  // 处理路由，支持 SPA（使用哈希路由，简化处理）
  let filePath = req.url;
  
  // 移除查询参数
  filePath = filePath.split('?')[0];
  
  // 所有路径都返回 index.html（哈希路由在客户端处理）
  if (filePath === '/' || filePath === '/index.html') {
    filePath = '/index.html';
  } else if (!filePath.startsWith('/assets/')) {
    // 非资源文件也返回 index.html（支持直接访问）
    filePath = '/index.html';
  }
  
  // 构建完整文件路径
  const fullPath = path.join(DIST_DIR, filePath);
  
  // 检查文件是否存在
  fs.access(fullPath, fs.constants.F_OK, (err) => {
    if (err) {
      // 文件不存在，返回 index.html（支持 SPA 路由）
      // 但需要修复资源路径，将 /OA 路径替换为当前请求路径
      const indexPath = path.join(DIST_DIR, 'index.html');
      fs.readFile(indexPath, 'utf8', (err, data) => {
        if (err) {
          res.writeHead(404, { 'Content-Type': 'text/html' });
          res.end('<h1>404 Not Found</h1>');
        } else {
          // 如果请求路径包含 /OA，保持资源路径不变；否则需要调整
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(data);
        }
      });
    } else {
      // 读取文件
      fs.readFile(fullPath, (err, data) => {
        if (err) {
          res.writeHead(500, { 'Content-Type': 'text/html' });
          res.end('<h1>500 Internal Server Error</h1>');
        } else {
          // 获取文件扩展名
          const ext = path.extname(fullPath).toLowerCase();
          const contentType = mimeTypes[ext] || 'application/octet-stream';
          
          res.writeHead(200, { 'Content-Type': contentType });
          res.end(data);
        }
      });
    }
  });
});

server.listen(PORT, () => {
  console.log(`服务器已启动！`);
  console.log(`访问地址: http://localhost:${PORT}/`);
  console.log(`使用哈希路由，所有路由在客户端处理`);
  console.log(`按 Ctrl+C 停止服务器`);
});

