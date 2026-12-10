import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: {
    modulePreload: {
      resolveDependencies(url, deps, context) {
        return deps.filter(dep => !dep.includes('pdf-vendor'));
      }
    },
    rollupOptions: isSsrBuild ? {} : {
      output: {
        manualChunks(id) {
          if (
            id.includes('vite/preload-helper') ||
            id.includes('commonjsHelpers') ||
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/react-router') ||
            id.includes('/node_modules/scheduler/')
          ) {
            return 'vendor';
          }
          if (
            id.includes('/node_modules/jspdf') ||
            id.includes('/node_modules/html2canvas')
          ) {
            return 'pdf-vendor';
          }
          if (id.includes('/node_modules/@supabase/')) {
            return 'supabase-vendor';
          }
          if (id.includes('/node_modules/lucide-react/')) {
            return 'lucide-icons';
          }
        }
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true
      }
    }
  }
}));
