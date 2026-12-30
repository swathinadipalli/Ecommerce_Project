import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development both the API and the uploaded images come from the Java backend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
      '/uploads': 'http://localhost:8080',
    },
  },
});
