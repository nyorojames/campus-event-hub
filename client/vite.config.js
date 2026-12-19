import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Send /api and /uploads requests from Vite (port 5173) to Express (port 3000).
// xfwd: pass on the visitor's IP (for the visitor counter)
const backend = { target: 'http://localhost:3000', xfwd: true };

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': backend,
      '/uploads': backend,
    },
  },
});
