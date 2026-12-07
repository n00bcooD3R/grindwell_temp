import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
        configure: (proxy) => {
          proxy.on('error', (err) => {
            // Suppress normal WebSocket resets / ECONNRESET on tab close or page navigation
            if (err.code === 'ECONNRESET' || err.message?.includes('ECONNRESET')) {
              return;
            }
            console.error('[Vite WS Proxy Error]:', err.message);
          });
        }
      }
    }
  }
})
