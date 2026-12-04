import { useGLTF } from '@react-three/drei';

// Resolve public asset paths relative to Vite's BASE_URL ('./' in prod, '/' in dev)
// so GitHub Pages (/Vegetation/) and offline local runs never 404!
export function assetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}

// Configure 100% offline local Draco WASM/JS decoder (SPEC.md Section 6)
useGLTF.setDecoderPath(assetUrl('draco/'));
