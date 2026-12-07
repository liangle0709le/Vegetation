import * as THREE from 'three';
import { grassPBR, soilPBR, roofPBR, plasterPBR, woodPBR, stonePBR, gravelPBR, leavesPBR } from './realTextures';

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
    // 真实叶片纹理（ambientCG ScatteredLeaves009, CC0）——叶面色相碎裂感
    vec3 leafTex = texture2D(farmLeaves, canopyUV * 0.9).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), leafTex * 2.0, 0.55);
    diffuseColor.rgb *= 0.78 + 0.5 * dot(leafTex, vec3(0.35,0.5,0.15));
  `,
  ground: `
    vec3 loam = texture2D(farmGrain, farmWorld.xz * 0.73).rgb;
    vec3 broadGrain = texture2D(farmGrain, farmWorld.xz * 0.049).rgb;
    diffuseColor.rgb *= 0.64 + 0.26*loam.r + 0.22*loam.g + 0.20*broadGrain.b;
  `,
  plantedRows: `
    // 交互大田矩形内挖除 procedural 作物/土壤——防双层种植
  if (abs(farmWorld.x - (-10.0)) < 7.5 && abs(farmWorld.z - (24.0)) < 4.5) discard;
  if (abs(farmWorld.x - (6.0)) < 7.0 && abs(farmWorld.z - (29.0)) < 4.5) discard;
  if (abs(farmWorld.x - (-25.0)) < 6.5 && abs(farmWorld.z - (25.0)) < 4.5) discard;
  if (abs(farmWorld.x - (-12.0)) < 6.5 && abs(farmWorld.z - (35.0)) < 4.5) discard;
  if (abs(farmWorld.x - (6.0)) < 6.0 && abs(farmWorld.z - (19.0)) < 4.5) discard;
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
    // 真实陶瓦纹理（ambientCG RoofingTiles013A, CC0）沿屋面世界投影
    vec3 roofTex = texture2D(farmRoof, vec2(dot(farmWorld.xz, eave) / 1.4, dot(farmWorld.xz, uphill) / 1.9)).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), roofTex * 2.05, 0.62);
  `,
  grassland: `
    // 真实草地（ambientCG Grass007, CC0）双尺度：宏观色斑打破平绿 + 近景草叶细节
    vec3 grassMacro = texture2D(farmGrass, farmWorld.xz * 0.045).rgb;
    vec3 grassDetail = texture2D(farmGrass, farmWorld.xz * 0.62).rgb;
    vec3 grassTex = mix(grassMacro, grassDetail, 0.42);
    // 强调制：纹理色相对比直接驱动冷暖明暗变化
    float glum = dot(grassTex, vec3(0.35, 0.5, 0.15));
    diffuseColor.rgb *= mix(vec3(1.0), grassTex * 2.1, 0.62);
    diffuseColor.rgb *= 0.72 + 0.62 * glum;
  `,
  soilGround: `
    // 交互大田矩形内挖除 procedural 作物/土壤——防双层种植
  if (abs(farmWorld.x - (-10.0)) < 7.5 && abs(farmWorld.z - (24.0)) < 4.5) discard;
  if (abs(farmWorld.x - (6.0)) < 7.0 && abs(farmWorld.z - (29.0)) < 4.5) discard;
  if (abs(farmWorld.x - (-25.0)) < 6.5 && abs(farmWorld.z - (25.0)) < 4.5) discard;
  if (abs(farmWorld.x - (-12.0)) < 6.5 && abs(farmWorld.z - (35.0)) < 4.5) discard;
  if (abs(farmWorld.x - (6.0)) < 6.0 && abs(farmWorld.z - (19.0)) < 4.5) discard;
    // 真实耕土（ambientCG Ground048, CC0）双尺度团粒结构
    vec3 soilMacro = texture2D(farmSoil, farmWorld.xz * 0.09).rgb;
    vec3 soilDetail = texture2D(farmSoil, farmWorld.xz * 0.8).rgb;
    vec3 soilTex = mix(soilMacro, soilDetail, 0.45);
    float slum = dot(soilTex, vec3(0.45, 0.35, 0.2));
    diffuseColor.rgb *= mix(vec3(1.0), soilTex * 2.0, 0.66);
    diffuseColor.rgb *= 0.7 + 0.66 * slum;
    diffuseColor.rgb *= vec3(1.08, 0.9, 0.74); // 耕土暖棕——消除远观"水泥板"错觉
  `,
  plaster: `
    vec2 wallUV = vec2(farmWorld.x + farmWorld.z, farmWorld.y);
    vec3 lime = texture2D(farmGrain, wallUV * vec2(0.78, 0.24)).rgb;
    diffuseColor.rgb *= vec3(0.87,0.86,0.85) + vec3(0.21,0.20,0.19) * lime.g;
    // 真实抹灰墙面（ambientCG Plaster007, CC0）——污渍与抹痕
    vec3 plasterTex = texture2D(farmPlaster, wallUV * vec2(0.22, 0.22)).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), plasterTex * 1.75, 0.55);
  `,

  wood: `
    // 真实木纹（ambientCG Planks037A, CC0）——板材肌理沿表面主方向
    vec2 woodUV = vec2(farmWorld.x + farmWorld.z, farmWorld.y * 1.4);
    vec3 woodTex = texture2D(farmWood, woodUV * 0.45).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), woodTex * 1.9, 0.66);
  `,
  stone: `
    // 真实砖石（ambientCG Bricks097, CC0）——驳岸/桥/石阶
    vec2 stoneUV = vec2(farmWorld.x + farmWorld.z, farmWorld.y);
    vec3 stoneTex = texture2D(farmStone, stoneUV * 0.4).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), stoneTex * 1.85, 0.7);
  `,
  road: `
    // 真实碎石土路（ambientCG Ground111, CC0）世界空间平铺
    vec3 roadTex = texture2D(farmGravel, farmWorld.xz * 0.5).rgb;
    vec3 roadFine = texture2D(farmGravel, farmWorld.xz * 1.9).rgb;
    diffuseColor.rgb *= mix(vec3(1.0), mix(roadTex, roadFine, 0.35) * 1.9, 0.68);
    diffuseColor.rgb *= vec3(1.04, 0.88, 0.72); // 乡村土路暖棕化——碎石灰调去混凝土感
  `,
};

function surfaceType(name: string): keyof typeof detailLayers | undefined {
  if (name === 'VG_FieldCrops') return 'plantedRows';
  if (/^VF_(Foliage|LeafBoughs)$/.test(name)) return 'foliage';
  if (/^(VH_Roof|VB_DarkTile)$/.test(name)) return 'roof';
  if (/^(VH_Wall|VB_WhiteWall)$/.test(name)) return 'plaster';
  if (/VG_Terrain|GrassBund/.test(name)) return 'grassland';
  if (/VG_(FieldSoil|FieldBund)|Loam|Humus|PaddyMud|GH_Ridge|SubsoilEarth/.test(name)) return 'soilGround';
  if (/Soil$|_Soil|Plot_DryLoam|MulchFilm(?!.*Film)/.test(name)) return 'soilGround';
  if (/VG_CountryRoad|Gravel|RoadCurb/.test(name)) return 'road';
  if (/Timber|Wood|Sluice/.test(name)) return 'wood';
  if (/CanalStone|Bluestone|CountryBrick|Concrete|_Conc/.test(name)) return 'stone';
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
    shader.uniforms.farmGrass = { value: grassPBR().map };
    shader.uniforms.farmSoil = { value: soilPBR().map };
    shader.uniforms.farmRoof = { value: roofPBR().map };
    shader.uniforms.farmPlaster = { value: plasterPBR().map };
    shader.uniforms.farmWood = { value: woodPBR().map };
    shader.uniforms.farmStone = { value: stonePBR().map };
    shader.uniforms.farmGravel = { value: gravelPBR().map };
    shader.uniforms.farmLeaves = { value: leavesPBR().map };
    shader.vertexShader = 'varying vec3 farmWorld;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      vec4 samplePoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        samplePoint = instanceMatrix * samplePoint;
      #endif
      farmWorld = (modelMatrix * samplePoint).xyz;
    `);
    shader.fragmentShader = 'varying vec3 farmWorld; uniform sampler2D farmGrain; uniform sampler2D farmGrass; uniform sampler2D farmSoil; uniform sampler2D farmRoof; uniform sampler2D farmPlaster; uniform sampler2D farmWood; uniform sampler2D farmStone; uniform sampler2D farmGravel; uniform sampler2D farmLeaves;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + detailLayers[kind]);
  };
  materials.set(source, material);
  return material;
}
