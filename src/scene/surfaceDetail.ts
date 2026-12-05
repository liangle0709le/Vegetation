import * as THREE from 'three';

// One offline, mipmapped detail texture shared by the banks, crop rows and tree crowns.
// The native vertex colours still determine the colour of each field and species.
function makeGrain() {
  const side = 128;
  const cells = 12;
  let seed = 63907;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const points = Array.from({ length: cells * cells }, () => [random(), random()]);
  const pixels = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const u = x * cells / side, v = y * cells / side;
    let distance = 2;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const ix = Math.floor(u) + i, iy = Math.floor(v) + j;
      const p = points[((iy + cells) % cells) * cells + (ix + cells) % cells];
      distance = Math.min(distance, Math.hypot(ix + p[0] - u, iy + p[1] - v));
    }
    const k = (y * side + x) * 4;
    pixels[k] = 255 * random();
    pixels[k + 1] = 255 * Math.max(0, 1 - distance);
    pixels[k + 2] = 128 + 42 * Math.sin(2 * Math.PI * (x + y) / side) + 39 * Math.cos(2 * Math.PI * (2 * x - y) / side);
    pixels[k + 3] = 255;
  }
  const texture = new THREE.DataTexture(pixels, side, side);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const materials = new WeakMap<THREE.Material, THREE.Material>();
let grain: THREE.DataTexture | undefined;

const detailLayers = {
  foliage: `
    vec2 canopyUV = farmWorld.xz + farmWorld.y * vec2(0.49, 0.72);
    vec3 fine = texture2D(farmGrain, canopyUV * 0.69).rgb;
    vec3 branch = texture2D(farmGrain, canopyUV * 0.143).rgb;
    float leafLight = clamp(0.53*fine.g + 0.42*branch.g + 0.15*branch.b, 0.0, 1.0);
    diffuseColor.rgb *= mix(vec3(0.49,0.60,0.58),vec3(1.44,1.38,1.20),leafLight);
  `,
  ground: `
    vec3 loam = texture2D(farmGrain, farmWorld.xz * 0.73).rgb;
    vec3 broadGrain = texture2D(farmGrain, farmWorld.xz * 0.049).rgb;
    diffuseColor.rgb *= 0.64 + 0.26*loam.r + 0.22*loam.g + 0.20*broadGrain.b;
  `,
  plantedRows: `
    vec3 bedGrain = texture2D(farmGrain, farmWorld.xz * 0.43).rgb;
    vec3 plantedGrain = texture2D(farmGrain, farmWorld.xz * 1.65).rgb;
    vec3 rowFace = normalize(cross(dFdx(farmWorld), dFdy(farmWorld)));
    float crown = smoothstep(0.84, 1.0, abs(rowFace.y));
    diffuseColor.rgb *= mix(vec3(0.62,0.71,0.60), vec3(1.19,1.21,1.04),
      clamp(0.32*crown + 0.43*bedGrain.g + 0.35*plantedGrain.g, 0.0, 1.0));
  `,
  roof: `
    vec3 roofNormal = normalize(cross(dFdx(farmWorld), dFdy(farmWorld)));
    vec2 normalXZ = roofNormal.xz;
    vec2 uphill = length(normalXZ) > 0.001 ? normalize(normalXZ) : vec2(0.0, 1.0);
    vec2 eave = vec2(uphill.y, -uphill.x);
    // A shared world-space pitch keeps the clay and grey tiles the same size on every roof.
    vec2 tileUV = vec2(dot(farmWorld.xz, eave) / 0.22, dot(farmWorld.xz, uphill) / 0.34);
    vec2 fade = 1.0 - smoothstep(vec2(0.12), vec2(0.54), fwidth(tileUV));
    float flute = cos(tileUV.x * 6.28318);
    float lip = smoothstep(0.27, 0.49, abs(fract(tileUV.y) - 0.5));
    vec3 tileWeathering = texture2D(farmGrain, farmWorld.xz * 0.28).rgb;
    diffuseColor.rgb *= (0.96 + 0.14 * fade.x * flute - 0.22 * fade.y * (lip - 0.28))
                       * (0.81 + 0.30 * tileWeathering.g);
  `,
  plaster: `
    vec2 wallUV = vec2(farmWorld.x + farmWorld.z, farmWorld.y);
    vec3 lime = texture2D(farmGrain, wallUV * vec2(0.78, 0.24)).rgb;
    diffuseColor.rgb *= vec3(0.87,0.86,0.85) + vec3(0.21,0.20,0.19) * lime.g;
  `,
};

function surfaceType(name: string): keyof typeof detailLayers | undefined {
  if (name === 'VG_FieldCrops') return 'plantedRows';
  if (/^VF_(Foliage|LeafBoughs)$/.test(name)) return 'foliage';
  if (/^(VH_Roof|VB_DarkTile)$/.test(name)) return 'roof';
  if (/^(VH_Wall|VB_WhiteWall)$/.test(name)) return 'plaster';
  if (/VG_(Terrain|FieldSoil|FieldBund|CountryRoad)|Gravel|Loam|Humus|PaddyMud|GH_Ridge|SubsoilEarth|GrassBund/.test(name)) return 'ground';
}

export function detailedSurface(source: THREE.Material): THREE.Material {
  const saved = materials.get(source);
  if (saved) return saved;
  const kind = surfaceType(source.name);
  if (!kind) return source;

  grain ??= makeGrain();
  const material = source.clone();
  material.customProgramCacheKey = () => `farm-detail-${kind}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.farmGrain = { value: grain };
    shader.vertexShader = 'varying vec3 farmWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec4 samplePoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        samplePoint = instanceMatrix * samplePoint;
      #endif
      farmWorld = (modelMatrix * samplePoint).xyz;
    `);
    shader.fragmentShader = 'varying vec3 farmWorld; uniform sampler2D farmGrain;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + detailLayers[kind]);
  };
  materials.set(source, material);
  return material;
}
