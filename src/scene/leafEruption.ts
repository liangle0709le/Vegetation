/**
 * 叶簇爆发系统——运行时给"塑料球"树冠补 dense alpha 叶卡。
 * 思路与 blender 端 leaf_sprays 一致，但密度更高、全场景统一：
 * 在树冠网格表面按面积加权撒点，每点生成一张朝向随机偏直立的叶簇卡，
 * 汇入单一 InstancedMesh（批次极小），instanceColor 携带叶色深浅变化。
 */
import * as THREE from 'three';

let atlas: THREE.Texture | null = null;
function boughAtlas(): THREE.Texture {
  if (!atlas) {
    atlas = new THREE.TextureLoader().load(
      (import.meta.env.BASE_URL || '/') + 'textures/canopy_boughs.webp');
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.flipY = false; // 与 blender 导出 UV 约定一致（v 翻转后 2x2 tile 选择仍对称，无影响）
  }
  return atlas;
}

export interface EruptionSource {
  geometry: THREE.BufferGeometry;
  matrixWorld: THREE.Matrix4;
  /** 叶色基准 [r,g,b]（卡片浅色素材靠它染绿） */
  tint: THREE.Color;
  density?: number;   // 每平方米冠面卡片数，默认 26
  cardScale?: number; // 卡片基准边长（米），默认 0.55
  minY?: number;      // 局部空间最低高度（过滤树干/地面植被）
}

/** 确定性小 RNG（同一场景每次加载布局一致） */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/**
 * 收集叶簇卡片实例（不直接创建 mesh——调用方可以跨多棵树/多个网格合并后一次性建 InstancedMesh）。
 */
export function scatterLeafCards(src: EruptionSource, out: {
  positions: THREE.Vector3[]; normals: THREE.Vector3[];
  scales: number[]; spins: number[]; tiles: number[]; tints: THREE.Color[];
}, seed = 1): void {
  const geo = src.geometry;
  const pos = geo.getAttribute('position');
  const idx = geo.getIndex();
  if (!pos) return;
  const rnd = lcg(seed * 7919 + 13);
  const density = src.density ?? 26;
  const cardScale = src.cardScale ?? 0.55;
  const minY = src.minY ?? -Infinity;

  const triCount = (idx ? idx.count : pos.count) / 3;
  const vA = new THREE.Vector3(); const vB = new THREE.Vector3(); const vC = new THREE.Vector3();
  const ab = new THREE.Vector3(); const ac = new THREE.Vector3(); const n = new THREE.Vector3();

  // 面积加权抽样：两遍法（先累计面积建 CDF 太费——采用接受-拒绝简化：逐三角形按面积发牌）
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    vA.fromBufferAttribute(pos, i0); vB.fromBufferAttribute(pos, i1); vC.fromBufferAttribute(pos, i2);
    ab.subVectors(vB, vA); ac.subVectors(vC, vA);
    n.crossVectors(ab, ac);
    const area = n.length() * 0.5;
    if (area < 1e-6) continue;
    n.normalize();
    // 朝下面剔除（树冠内底不发卡）
    if (n.y < -0.45) continue;
    let expected = area * density;
    let count = Math.floor(expected) + (rnd() < expected % 1 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      let u = rnd(); let v = rnd();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const p = new THREE.Vector3().copy(vA)
        .addScaledVector(ab, u).addScaledVector(ac, v);
      if (p.y < minY) continue;
      // 世界空间变换
      p.applyMatrix4(src.matrixWorld);
      // 保护中央 24m×24m 试验农田与气象站不被外围树冠叶卡侵入
      if (Math.abs(p.x) < 12.5 && Math.abs(p.z) < 12.5) continue;
      const wn = n.clone().transformDirection(src.matrixWorld);
      // 卡片沿法线外鼓，略随机
      p.addScaledVector(wn, cardScale * (0.1 + rnd() * 0.22));
      out.positions.push(p);
      out.normals.push(wn);
      out.scales.push(cardScale * (0.75 + rnd() * 0.7));
      out.spins.push(rnd() * Math.PI * 2);
      out.tiles.push(Math.floor(rnd() * 4));
      // 叶色深浅扰动
      const jitter = 0.82 + rnd() * 0.42;
      out.tints.push(new THREE.Color(
        Math.min(1, src.tint.r * jitter * (0.9 + rnd() * 0.2)),
        Math.min(1, src.tint.g * jitter),
        Math.min(1, src.tint.b * jitter * (0.85 + rnd() * 0.25))));
    }
  }
}

/** 由收集到的卡片数据建单个 InstancedMesh（整个村子/果园只花 1 个 draw call） */
export function buildLeafCardMesh(data: {
  positions: THREE.Vector3[]; normals: THREE.Vector3[];
  scales: number[]; spins: number[]; tiles: number[]; tints: THREE.Color[];
}): THREE.InstancedMesh | null {
  const count = data.positions.length;
  if (!count) return null;

  const quad = new THREE.PlaneGeometry(1, 1);
  // UV 压缩进所在 tile 的 2x2 子格（含 mip  gutter）
  const mat = new THREE.MeshStandardMaterial({
    map: boughAtlas(),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTile; varying float vTile;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = aTile;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTile;')
      .replace('#include <map_fragment>', `
        // 图集 2x2 tile 重定位（gutter 0.037 与 blender 端一致）
        vec2 tileOff = vec2(mod(vTile, 2.0) * 0.5, floor(vTile / 2.0) * 0.5);
        vec2 atlasUV = tileOff + vec2(0.037) + vMapUv * 0.426;
        vec4 sampledDiffuseColor = texture2D(map, atlasUV);
        diffuseColor *= sampledDiffuseColor;
      `);
  };
  // 关闭默认 map_fragment（避免重复采样）
  mat.defines = { USE_UV: '' };

  const mesh = new THREE.InstancedMesh(quad, mat, count);
  const tiles = new Float32Array(count);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion(); const qSpin = new THREE.Quaternion();

  for (let i = 0; i < count; i++) {
    const nrm = data.normals[i];
    // 卡片平面法线 = 表面法线与随机水平向的混合（叶片朝外张开但带自然随机）
    const face = nrm.clone().multiplyScalar(0.62)
      .add(new THREE.Vector3(Math.sin(data.spins[i] * 3.7), 0.35, Math.cos(data.spins[i] * 3.7)).multiplyScalar(0.55))
      .normalize();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face);
    qSpin.setFromAxisAngle(face, data.spins[i]);
    dummy.position.copy(data.positions[i]);
    dummy.quaternion.copy(qSpin.multiply(q));
    const s = data.scales[i];
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, data.tints[i]);
    tiles[i] = data.tiles[i];
  }
  quad.setAttribute('aTile', new THREE.InstancedBufferAttribute(tiles, 1));
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false; // 叶卡投影代价高且噪，遮蔽交给内层实体
  mesh.receiveShadow = false;
  mesh.frustumCulled = false; // 实例遍布全场景，剔除无效
  mesh.name = 'LeafEruption';
  return mesh;
}

/** 从树种/叶色估计卡片染色基准 */
export function tintForSpecies(leafColor: THREE.ColorRepresentation): THREE.Color {
  // 卡片素材本身偏浅灰绿——目标色 × 增强系数
  return new THREE.Color(leafColor).multiplyScalar(2.1);
}
