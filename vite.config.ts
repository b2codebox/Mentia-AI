import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // recharts alone is ~510 kB minified (~147 kB gzip); it is isolated in its own chunk
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // keep the chart library out of the main bundle
        manualChunks: { charts: ['recharts'], vendor: ['react', 'react-dom', 'lucide-react'] },
      },
    },
  },
});
