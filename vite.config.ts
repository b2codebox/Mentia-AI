import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // recharts makes the bundle ~650 kB minified; fine for a static demo
    chunkSizeWarningLimit: 900,
  },
});
