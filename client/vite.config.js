import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Forward /api, /uploads, and /sitemap.xml requests from Vite (port 5173) to Express (port 3000)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
      '/sitemap.xml': 'http://localhost:3000',
    },
  },
});
