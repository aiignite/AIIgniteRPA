import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // 将大型第三方库拆分为独立 chunk，减少主包体积
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-mui': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          'vendor-reactflow': ['reactflow'],
          'vendor-recharts': ['recharts'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 3510,
    proxy: {
      '/api': {
        target: 'http://localhost:3515',
        changeOrigin: true,
        ws: true,
        timeout: 300000, // 5 分钟，支持大模型慢响应
      },
      '/uploads': {
        target: 'http://localhost:3515',
        changeOrigin: true,
      },
    },
  },
})
