import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Forward /api, /uploads, and /sitemap.xml requests from Vite (port 5173) to Express (port 3000).
// xfwd adds an X-Forwarded-For header so Express sees each visitor's IP (used by the visitor counter).
const backend = { target: 'http://localhost:3000', xfwd: true };

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': backend,
      '/uploads': backend,
      '/sitemap.xml': backend,
    },
  },
});
