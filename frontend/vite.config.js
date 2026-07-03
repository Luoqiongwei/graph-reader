import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages 项目站点需要以仓库名作为 base 路径
// 例如仓库名为 graph-reader，则 base 为 /graph-reader/
const base = process.env.REPO_NAME ? `/${process.env.REPO_NAME}/` : '/'

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
})
