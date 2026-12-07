import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base './' so assets (.glb & offline draco/) resolve seamlessly
// on GitHub Pages (/Vegetation/), local dev, and offline static preview!
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('three-stdlib') || id.includes('@react-three')) {
              return 'vendor-r3f';
            }
            if (id.includes('three')) {
              return 'vendor-three';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('react-dom') || id.includes('react')) {
              return 'vendor-react';
            }
          }
          if (id.includes('/src/engine/bio/') || id.includes('\\src\\engine\\bio\\')) {
            return 'bio-data';
          }
        },
      },
    },
  },
});
