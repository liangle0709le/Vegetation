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
export function createWindSwayMaterial(sourceMat: THREE.Material, effect:'plain'|'yellow'|'spots'='plain'): THREE.Material {
  const mat = sourceMat.clone();
  // Shader variants share the same deformed vertices. The fragment mask
  // lives in plant-local coordinates so marks cannot float away in wind.
  mat.customProgramCacheKey=()=>'atlas-wind-'+effect;
  mat.onBeforeCompile = (shader) => {
    if(effect!=='plain'){
      shader.vertexShader='varying vec3 samplePoint;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','samplePoint=position;\n#include <project_vertex>');
      shader.fragmentShader='varying vec3 samplePoint;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
        #include <color_fragment>
        float greenMask = smoothstep(-0.018,0.022,diffuseColor.g-diffuseColor.r)
                         *smoothstep(0.0,0.025,diffuseColor.g-diffuseColor.b);
        ${effect==='yellow'?`
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.67,0.06),greenMask*0.85);
        `:`
          vec3 cell=samplePoint*12.0;
          vec3 offset=fract(cell)-0.5;
          float randomCell=fract(sin(dot(floor(cell),vec3(23.19,81.74,41.16)))*113.51);
          float radius=length(offset);
          vec3 tone=mix(vec3(0.17,0.04,0.01),vec3(0.97,0.68,0.095),smoothstep(0.22,0.30,radius));
          float mark=(1.0-smoothstep(0.32,0.37,radius))*step(0.38,randomCell);
          diffuseColor.rgb=mix(diffuseColor.rgb,tone,mark*greenMask);
        `}
        `);
    }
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
