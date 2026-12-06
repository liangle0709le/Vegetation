// ============================================================================
// 数字农田质感库 —— 程序化生成的表面细节纹理系统
// 设计原则：
//  1) glb 模型走「灰度细节 × 顶点色」乘法路线——贴图只提供明暗细节，
//     色相仍由顶点色/实例色驱动（保证胁迫变色、物候变色体系不受影响）
//  2) 地表等独立材质走全彩色贴图
//  3) 全部 Canvas 程序化生成，零外部资源，离线可构建
// ============================================================================
import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}

function finalize(c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

// 确定性伪随机（纹理可复现）
function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// 值噪声叠加（fbm 质感）
function noiseFill(g: CanvasRenderingContext2D, S: number, base: number, amp: number, scale: number, seed = 0) {
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      let n = 0, f = scale, a = 1;
      for (let o = 0; o < 3; o++) {
        n += a * (rand(Math.floor(x / f) * 73.7 + Math.floor(y / f) * 151.3 + seed * 17 + o * 31) * 2 - 1);
        f /= 2; a *= 0.5;
      }
      const v = Math.max(0, Math.min(255, base + n * amp));
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

// ─────────────────────────────────────────────────────────────
// 叶片细节贴图（灰度）：中脉主脉 + 侧脉 + 细噪
// UV 约定：u ∈ [0,1] 横跨叶宽（0.5 为中脉），v ∈ [0,1] 叶基→叶尖
// ─────────────────────────────────────────────────────────────
function drawLeafVein(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 0, S, S);
  // 细颗粒噪声底
  noiseFill(g, S, 242, 10, 6, 3);
  // 侧脉：从中脉向两侧斜向叶尖（禾本科平行脉为主，稍作斜向）
  g.strokeStyle = 'rgba(200,205,198,0.55)';
  for (let i = 0; i < 22; i++) {
    const v0 = (i / 22) * S;
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(S / 2, v0);
    g.quadraticCurveTo(S * 0.72, v0 + 14, S * 0.97, v0 + 34);
    g.stroke();
    g.beginPath();
    g.moveTo(S / 2, v0);
    g.quadraticCurveTo(S * 0.28, v0 + 14, S * 0.03, v0 + 34);
    g.stroke();
  }
  // 平行细脉（禾本科特征：脉间细纹）
  g.strokeStyle = 'rgba(210,214,205,0.35)';
  g.lineWidth = 0.7;
  for (let k = 0; k < 26; k++) {
    const u = (k / 26) * S;
    g.beginPath();
    g.moveTo(u, 0);
    g.lineTo(u + 6, S);
    g.stroke();
  }
  // 中脉：中央亮带（叶脉隆起反光）
  const grad = g.createLinearGradient(S / 2 - 10, 0, S / 2 + 10, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(S / 2 - 10, 0, 20, S);
  // 叶缘略暗（边缘卷曲阴影感）
  const edge = g.createLinearGradient(0, 0, S, 0);
  edge.addColorStop(0, 'rgba(160,165,155,0.4)');
  edge.addColorStop(0.12, 'rgba(160,165,155,0)');
  edge.addColorStop(0.88, 'rgba(160,165,155,0)');
  edge.addColorStop(1, 'rgba(160,165,155,0.4)');
  g.fillStyle = edge;
  g.fillRect(0, 0, S, S);
  return finalize(c);
}

// 阔叶细节（果树/大豆/茄子）：网状脉，亮度变化更柔和
function drawBroadLeaf(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#f0f0f0';
  g.fillRect(0, 0, S, S);
  noiseFill(g, S, 238, 12, 7, 11);
  // 网状侧脉（阔叶特征）
  g.strokeStyle = 'rgba(196,202,190,0.6)';
  for (let i = 0; i < 9; i++) {
    const v0 = S * 0.95 - (i / 9) * S * 0.9;
    g.lineWidth = 1.6 - i * 0.08;
    g.beginPath();
    g.moveTo(S / 2, v0);
    g.quadraticCurveTo(S * 0.68, v0 - 20, S * 0.92, v0 - 52);
    g.stroke();
    g.beginPath();
    g.moveTo(S / 2, v0);
    g.quadraticCurveTo(S * 0.32, v0 - 20, S * 0.08, v0 - 52);
    g.stroke();
  }
  // 中脉亮带（阔叶中脉更明显）
  const grad = g.createLinearGradient(S / 2 - 7, 0, S / 2 + 7, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(S / 2 - 7, 0, 14, S);
  return finalize(c);
}

// 茎秆/叶鞘细节：纵向纤维条纹
function drawStemFiber(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#efefef';
  g.fillRect(0, 0, S, S);
  noiseFill(g, S, 236, 9, 5, 7);
  g.strokeStyle = 'rgba(198,202,192,0.5)';
  for (let k = 0; k < 18; k++) {
    const u = (k / 18) * S + rand(k * 3.1) * 3;
    g.lineWidth = 0.8 + rand(k * 7.7) * 0.8;
    g.beginPath();
    g.moveTo(u, 0);
    g.lineTo(u + (rand(k) - 0.5) * 6, S);
    g.stroke();
  }
  return finalize(c, true);
}

// 树皮质感：纵向深裂沟纹（灰度乘法）
function drawBark(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, S, S);
  noiseFill(g, S, 228, 16, 9, 5);
  // 纵向裂沟
  for (let k = 0; k < 13; k++) {
    let x = (k / 13) * S + rand(k * 5.3) * 12;
    g.strokeStyle = `rgba(120,118,110,${0.35 + rand(k * 2.9) * 0.3})`;
    g.lineWidth = 2.5 + rand(k * 9.1) * 3.5;
    g.beginPath();
    g.moveTo(x, -10);
    for (let y = 0; y <= S; y += 24) {
      x += (rand(k * 13.7 + y) - 0.5) * 9;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // 横向细裂纹
  g.strokeStyle = 'rgba(150,148,140,0.3)';
  g.lineWidth = 1;
  for (let k = 0; k < 30; k++) {
    const y = rand(k * 3.7) * S;
    const x = rand(k * 8.3) * S;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 8 + rand(k) * 18, y + (rand(k * 2) - 0.5) * 4);
    g.stroke();
  }
  return finalize(c, true);
}

// 簇叶冠层质感（灰度乘法）：模拟叶簇团块的明暗聚散——打破塑料球感
function drawCanopy(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#e2e2e2';
  g.fillRect(0, 0, S, S);
  // 大叶簇团：多层叠压的亮斑/暗隙
  for (let i = 0; i < 210; i++) {
    const x = rand(i * 3.3) * S, y = rand(i * 7.9) * S;
    const r = 7 + rand(i * 11.1) * 16;
    const bright = rand(i * 13.7) > 0.42;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    if (bright) {
      gr.addColorStop(0, `rgba(255,255,252,${0.32 + rand(i) * 0.3})`);
      gr.addColorStop(0.7, 'rgba(240,240,235,0.12)');
    } else {
      gr.addColorStop(0, `rgba(88,96,84,${0.3 + rand(i) * 0.32})`);
      gr.addColorStop(0.7, 'rgba(120,126,114,0.1)');
    }
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // 细叶碎片笔触
  for (let i = 0; i < 480; i++) {
    const x = rand(i * 17.3) * S, y = rand(i * 19.7) * S;
    const ang = rand(i * 23.9) * Math.PI;
    const len = 2.5 + rand(i * 29.1) * 5;
    const bright = rand(i * 31.7) > 0.5;
    g.strokeStyle = bright ? 'rgba(245,248,240,0.35)' : 'rgba(100,108,96,0.32)';
    g.lineWidth = 1 + rand(i * 5.1) * 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  return finalize(c, true);
}

// 耕土质感（全彩）：颗粒 + 土块 + 干湿深浅变化
function drawSoil(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#6b5138';
  g.fillRect(0, 0, S, S);
  // 大尺度深浅起伏
  for (let i = 0; i < 90; i++) {
    const x = rand(i * 3.1) * S, y = rand(i * 7.3) * S;
    const r = 12 + rand(i * 5.7) * 30;
    const dark = rand(i * 11.3) > 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, dark ? 'rgba(70,52,34,0.35)' : 'rgba(140,110,78,0.3)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // 土块/团粒
  for (let i = 0; i < 260; i++) {
    const x = rand(i * 13.1) * S, y = rand(i * 17.7) * S;
    const r = 1.5 + rand(i * 19.3) * 4.5;
    const tone = 60 + rand(i * 23.9) * 80;
    g.fillStyle = `rgb(${tone + 30},${tone * 0.78 + 18},${tone * 0.55 + 10})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    // 土块顶部高光
    g.fillStyle = 'rgba(200,170,130,0.25)';
    g.beginPath();
    g.arc(x - r * 0.25, y - r * 0.3, r * 0.45, 0, Math.PI * 2);
    g.fill();
  }
  // 细砂砾
  for (let i = 0; i < 700; i++) {
    const x = rand(i * 29.7) * S, y = rand(i * 31.3) * S;
    const tone = 90 + rand(i * 37.1) * 90;
    g.fillStyle = `rgba(${tone},${tone * 0.8},${tone * 0.6},0.7)`;
    g.fillRect(x, y, 1.2, 1.2);
  }
  return finalize(c, true);
}

// 水面细节（灰度）：波纹明暗，供水面材质叠加
function drawWaterRipple(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.fillStyle = '#f0f0f0';
  g.fillRect(0, 0, S, S);
  // 同心波环叠加
  for (let i = 0; i < 26; i++) {
    const x = rand(i * 3.9) * S, y = rand(i * 7.1) * S;
    for (let rr = 6; rr < 40; rr += 7) {
      g.strokeStyle = `rgba(190,200,205,${0.28 - rr * 0.005})`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(x, y, rr + rand(i + rr) * 3, 0, Math.PI * 2);
      g.stroke();
    }
  }
  // 亮斑（天光反射点）
  for (let i = 0; i < 60; i++) {
    const x = rand(i * 11.3) * S, y = rand(i * 13.7) * S;
    g.fillStyle = `rgba(255,255,255,${0.1 + rand(i) * 0.2})`;
    g.beginPath();
    g.arc(x, y, 1 + rand(i * 5) * 2.5, 0, Math.PI * 2);
    g.fill();
  }
  return finalize(c, true);
}

// ── 缓存与导出 ────────────────────────────────────────────────
const cache = new Map<string, THREE.CanvasTexture>();

export function detailTexture(kind: 'leafVein' | 'broadLeaf' | 'stemFiber' | 'bark' | 'soil' | 'waterRipple' | 'canopy'): THREE.CanvasTexture {
  let tex = cache.get(kind);
  if (!tex) {
    switch (kind) {
      case 'leafVein': tex = drawLeafVein(); break;
      case 'broadLeaf': tex = drawBroadLeaf(); break;
      case 'stemFiber': tex = drawStemFiber(); break;
      case 'bark': tex = drawBark(); break;
      case 'soil': tex = drawSoil(); break;
      case 'waterRipple': tex = drawWaterRipple(); break;
      case 'canopy': tex = drawCanopy(); break;
    }
    cache.set(kind, tex!);
  }
  return tex!;
}

// 禾本科/窄叶作物 → 平行脉贴图；阔叶作物 → 网状脉贴图
export function leafTextureForCrop(cropType: string): THREE.CanvasTexture {
  return detailTexture(['soybean', 'eggplant', 'cotton', 'rapeseed', 'strawberry'].includes(cropType) ? 'broadLeaf' : 'leafVein');
}
