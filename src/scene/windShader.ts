import * as THREE from 'three';

export interface WindUniforms {
  uTime: { value: number };
  uWindStrength: { value: number };
}

export const sharedWindUniforms: WindUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
};

/**
 * Clones a GLTF material and injects a GPU vertex wind-wave displacement shader (SPEC.md Section 5).
 * Root vertices at local y <= 0.02 stay strictly anchored to the soil (zero ground sliding!),
 * while upper blades/panicles sway smoothly in a travelling wave across world X/Z.
 */
export function createWindSwayMaterial(sourceMat: THREE.Material): THREE.Material {
  const mat = sourceMat.clone();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedWindUniforms.uTime;
    shader.uniforms.uWindStrength = sharedWindUniforms.uWindStrength;

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uWindStrength;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      // Compute world/instance phase so 144 instances form rolling agricultural waves ("稻浪/麦浪")!
      vec4 instWorldPos = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        instWorldPos = instanceMatrix * instWorldPos;
      #endif
      float heightFactor = max(0.0, position.y - 0.02);
      float bendWeight = pow(heightFactor, 1.45) * 0.085 * uWindStrength;
      float wavePhase = uTime * 2.1 + instWorldPos.x * 0.65 + instWorldPos.z * 0.45;
      float gust = sin(wavePhase) + 0.42 * sin(wavePhase * 2.15 + 1.3);
      transformed.x += gust * bendWeight;
      transformed.z += cos(wavePhase * 0.85) * bendWeight * 0.55;
      `
    );
  };
  mat.needsUpdate = true;
  return mat;
}
