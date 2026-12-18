import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 4173,
    strictPort: true,
    open: false,
    hmr: { overlay: false },
    watch: {
      ignored: ['**/harness-report/**'],
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
