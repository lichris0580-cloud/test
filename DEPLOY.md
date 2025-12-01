# GitHub Pages 部署指南

本项目支持两种 GitHub Pages 部署方式：

## 方式一：使用 GitHub Actions 自动部署（推荐）

### 步骤 1：准备 GitHub 仓库

1. 在 GitHub 上创建一个新仓库（如果还没有）
2. 将本地代码推送到 GitHub：
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/你的用户名/仓库名.git
   git push -u origin main
   ```

### 步骤 2：启用 GitHub Pages

1. 进入仓库的 **Settings** 页面
2. 在左侧菜单找到 **Pages**
3. 在 **Source** 部分，选择：
   - **方式 A（推荐）**：选择 "GitHub Actions" - 使用 `.github/workflows/deploy.yml`
   - **方式 B**：选择 "Deploy from a branch"，分支选择 `gh-pages`，文件夹选择 `/ (root)`

### 方式 A：使用 GitHub Actions（推荐）

项目已包含 `.github/workflows/deploy.yml` 工作流文件，会自动：
- 在每次推送到 `main` 分支时构建项目
- 自动部署到 GitHub Pages

**无需额外配置**，推送代码后会自动部署。

### 方式 B：使用 gh-pages 分支

如果选择方式 B，可以使用 `.github/workflows/deploy-gh-pages.yml`：

1. 在 GitHub 仓库设置中启用 Pages，选择 `gh-pages` 分支
2. 工作流会自动将构建结果推送到 `gh-pages` 分支

## 方式二：手动部署

如果需要手动部署：

```bash
# 1. 安装依赖
npm install

# 2. 构建项目
npm run build

# 3. 安装 gh-pages（如果还没有）
npm install --save-dev gh-pages

# 4. 添加部署脚本到 package.json
# 在 package.json 的 scripts 中添加：
# "deploy": "npm run build && gh-pages -d dist"

# 5. 执行部署
npm run deploy
```

## 配置说明

### 修改 base 路径

如果项目部署在子路径下（如 `https://username.github.io/repository-name/`），需要修改 `vite.config.ts`：

```typescript
export default defineConfig({
  plugins: [react()],
  base: '/repository-name/',  // 改为你的仓库名
})
```

### 自定义域名

如果需要使用自定义域名：

1. 在仓库根目录创建 `CNAME` 文件，内容为你的域名：
   ```
   example.com
   ```

2. 在 GitHub Pages 设置中配置自定义域名

## 访问地址

部署成功后，可以通过以下地址访问：

- **默认地址**：`https://你的用户名.github.io/仓库名/`
- **自定义域名**：你配置的域名

## 注意事项

1. **首次部署**：首次部署可能需要几分钟时间，请耐心等待
2. **构建产物**：构建后的文件在 `dist` 目录
3. **路由问题**：如果使用 React Router，需要配置 404 重定向（GitHub Pages 不支持 SPA 路由）
4. **更新部署**：每次推送到 `main` 分支都会自动触发重新部署

## 故障排查

### 部署失败

1. 检查 GitHub Actions 日志：进入仓库的 **Actions** 标签页查看错误信息
2. 检查构建是否成功：本地运行 `npm run build` 确认没有错误
3. 检查权限：确保 GitHub Actions 有 Pages 写入权限

### 页面显示 404

1. 检查 base 路径配置是否正确
2. 确认 Pages 设置中的源分支和文件夹正确
3. 等待几分钟让 GitHub 完成部署

### 样式或资源加载失败

1. 检查 `vite.config.ts` 中的 `base` 配置
2. 确认所有资源路径使用相对路径或正确的 base 路径

