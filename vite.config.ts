import {checkClassroom} from './scripts/classroom-inputs.mjs';
import { defineConfig } from 'vite';
import {packWheat} from './scripts/wheat-pack.mjs';
import { gzipSync } from 'node:zlib';
import {copyAssets,webAssets,checkPublishedFiles} from './scripts/published-assets.mjs';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import { resolve,relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';

// Use relative base './' so assets (.glb & offline draco/) resolve seamlessly
// on GitHub Pages (/Vegetation/), local dev, and offline static preview!
export default defineConfig({
  base: './',
  plugins: [react(), checkClassroom, {
    name: 'classroom-static-assets',
    apply: 'build',
    config(){return {define:{__FIELD_WHEAT_GZIP__:true}}},
    async writeBundle({dir}) {
      if (!dir) throw Error('Expected a directory for classroom assets');
      // The legacy tours are build inputs for scripts/facility-models.mjs.
      // Never publish those pages or the superseded plant and tree sets.
      const source = fileURLToPath(new URL('./public/', import.meta.url));
      const assets=await webAssets(resolve(source,'..'));
      await copyAssets(source,dir,assets);
      await writeFile(resolve(dir, 'atlas/wheat.glb.gz'),await packWheat());
      // Static school servers may not negotiate gzip for binary assets.
      // Leave the sandbox GLB and the original manifest unchanged.
      const marker=await readFile(resolve(source,'atlas/crowds/wheat-full.glb'));
      await writeFile(resolve(dir,'atlas/wheat-field.glb.gz'),gzipSync(marker,{level:9}));
      const files = (await readdir(dir,{recursive:true,withFileTypes:true})).filter(e=>!e.isDirectory())
        .map(e=>relative(dir,resolve(e.parentPath,e.name)).replaceAll('\\','/'));
      checkPublishedFiles(files,assets);
      const pages = files.filter(f => f.endsWith('.html')).sort();
      const expected = ['atlas.html', 'classic.html', 'facilities.html', 'index.html', 'terms.html'];
      if (pages.join() !== expected.join() || files.some(f => /^(teardowns|models\/(trees|crops))\//.test(f))) {
        throw Error('Unexpected legacy files in published site');
      }
    }
  }],
  build: {
    copyPublicDir: false,
    target: 'es2020',
    rollupOptions: { input: ['index.html', 'classic.html', 'atlas.html', 'facilities.html', 'terms.html'] },
    chunkSizeWarningLimit: 800,
  },
});
