import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3030,
    strictPort: true, // Fail if port is in use
    proxy: {
      '/api': {
        target: 'http://localhost:8090',
        changeOrigin: true,
        // rewrite: (path) => path.replace(/^\/api/, '') // Backend seems to have /api prefix
      }
    }
  }
})
