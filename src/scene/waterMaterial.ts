import * as THREE from 'three';
import { atmosphere, mistUniforms } from './atmosphere';
import { sharedWindUniforms } from './windShader';

const waterUniforms = {
  uHorizon: { value: atmosphere.horizon },
  uZenith: { value: atmosphere.zenith },
  uTime: mistUniforms.uTime,
  uWaterWind: sharedWindUniforms.uWindStrength,
  uWaterLight: { value: atmosphere.sunDir },
};

/**
 * Clones a GLB water material (streams, canals, pond, paddy water) and adds a
 * Fresnel sky reflection with gentle animated ripples, so water picks up the
 * current horizon/zenith colours instead of reading as flat cyan.
 */
export function createWaterMaterial(source: THREE.Material, tint = '#2e5d68', opacity = 0.9): THREE.Material {
  const mat = (source as THREE.MeshStandardMaterial).clone();
  mat.color.set(tint);
  mat.roughness = 0.30;
  mat.metalness = 0.0;
  if (mat.transparent) mat.opacity = Math.max(mat.opacity, opacity);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, waterUniforms);
    shader.uniforms.uRippleExposure = { value: /Paddy/i.test(source.name) ? 0.32 : /Irrig|Drain/i.test(source.name) ? 0.62 : 1.0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWaterWorld;
        uniform vec3 uHorizon, uZenith, uWaterLight;
        uniform float uTime, uWaterWind, uRippleExposure;
        // Suppress ripples smaller than a pixel at distant viewing angles.
        float waterWave(float phase) {
          return cos(phase) * (1.0 - smoothstep(0.55, 2.8, fwidth(phase)));
        }`
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        vec3 wV = normalize(vWaterWorld - cameraPosition);
        vec2 q = vWaterWorld.xz;
        float drift = 0.5 * sin(dot(q, vec2(0.21, 0.16)) - uTime * 0.16);
        float longWave = waterWave(dot(q, vec2(2.9, 1.2)) - uTime * 1.1 + drift);
        float crossWave = waterWave(dot(q, vec2(-2.1, 5.3)) + uTime * 1.5 - drift);
        float capillary = waterWave(dot(q, vec2(9.4, 4.7)) - uTime * 2.5 + 1.8 * drift);
        vec2 slope = vec2(.040, .017)*longWave + vec2(-.014, .032)*crossWave + vec2(.019, .010)*capillary;
        slope *= uRippleExposure * (0.4 + 0.65*uWaterWind);
        vec3 wN = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 wR = reflect(wV, wN);
        float fres = 0.025 + 0.975 * pow(1.0 - clamp(dot(-wV, wN), 0.0, 1.0), 5.0);
        vec3 skyRefl = mix(uHorizon, uZenith, sqrt(clamp(wR.y, 0.0, 1.0)));
        vec3 waterBody = diffuseColor.rgb * (vec3(0.12) + 0.78 * uHorizon);
        // Keep the existing bank and crop shadows without amplifying the coarse mesh normals.
        waterBody = mix(waterBody, min(outgoingLight, waterBody * 2.2 + 0.012), 0.28);
        float glint = pow(max(dot(wR, uWaterLight), 0.0), 140.0);
        outgoingLight = mix(waterBody, skyRefl, 0.05 + 0.89*fres)
          + uHorizon * vec3(1.0, 0.90, 0.70) * glint * 0.52;
        #include <opaque_fragment>
        `
      );
  };
  mat.customProgramCacheKey = () => 'farmland-water-ripples-v2';
  mat.needsUpdate = true;
  return mat;
}
