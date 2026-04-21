import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  /**
   * GitHub Pages project site base path is `/<repo>/`.
   * In Actions, `GITHUB_REPOSITORY` is like `owner/repo`.
   * Locally keep it relative to avoid hard-coding repo name.
   */
  base: process.env.GITHUB_REPOSITORY
    ? `/${process.env.GITHUB_REPOSITORY.split('/')[1]}/`
    : './',
})
