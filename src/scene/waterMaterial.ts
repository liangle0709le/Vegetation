import * as THREE from 'three';
import { atmosphere, mistUniforms } from './atmosphere';

const waterUniforms = {
  uHorizon: { value: atmosphere.horizon },
  uZenith: { value: atmosphere.zenith },
  uTime: mistUniforms.uTime,
};

/**
 * Clones a GLB water material (streams, canals, pond, paddy water) and adds a
 * Fresnel sky reflection with gentle animated ripples, so water picks up the
 * current horizon/zenith colours instead of reading as flat cyan.
 */
export function createWaterMaterial(source: THREE.Material, tint = '#2e5d68', opacity = 0.9): THREE.Material {
  const mat = (source as THREE.MeshStandardMaterial).clone();
  mat.color.set(tint);
  mat.roughness = 0.12;
  mat.metalness = 0.0;
  if (mat.transparent) mat.opacity = Math.max(mat.opacity, opacity);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, waterUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWaterWorld;\nuniform vec3 uHorizon;\nuniform vec3 uZenith;\nuniform float uTime;'
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 wV = normalize(vWaterWorld - cameraPosition);
        vec2 q = vWaterWorld.xz * 0.55 + vec2(uTime * 0.32, uTime * 0.21);
        vec3 wN = normalize(vec3(sin(q.x * 1.7 + cos(q.y * 1.3)) * 0.07, 1.0, cos(q.y * 1.9 + sin(q.x * 0.8)) * 0.07));
        vec3 wR = reflect(wV, wN);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-wV, wN), 0.0), 5.0);
        vec3 skyRefl = mix(uHorizon, uZenith, clamp(wR.y * 1.4, 0.0, 1.0));
        outgoingLight = mix(outgoingLight, skyRefl, clamp(fres * 0.8 + 0.1, 0.0, 0.88));
        #include <opaque_fragment>
        `
      );
  };
  mat.customProgramCacheKey = () => 'farmland-water-v1';
  mat.needsUpdate = true;
  return mat;
}
