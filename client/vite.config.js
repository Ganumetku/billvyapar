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
        manualChunks: {
          'pdf-vendor': ['jspdf', 'jspdf-autotable', 'html2canvas'],
          'supabase-vendor': ['@supabase/supabase-js'],
          'lucide-icons': ['lucide-react']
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
