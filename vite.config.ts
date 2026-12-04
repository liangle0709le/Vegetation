import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base './' so assets (.glb & offline draco/) resolve seamlessly
// on GitHub Pages (/Vegetation/), local dev, and offline static preview!
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1500,
  },
});
