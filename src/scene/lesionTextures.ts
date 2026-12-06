// ============================================================================
// 病斑程序化纹理库 —— 按植物病理学真实症状形态绘制
// 稻瘟病：梭形斑（灰白中心+褐色边缘+黄色晕圈，两端尖细沿叶脉伸展）
// 纹枯病：云纹状斑（近水面叶鞘，灰绿/灰白同心不规则云纹）
// 条锈病：鲜黄色粉疱虚线状排列（沿叶脉成行）
// 通用叶斑：圆形褐斑+黄色晕圈（棉/豆/油菜/玉米/茄通用大斑病表现）
// ============================================================================
import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!];
}

function finalize(c: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

// 稻瘟病梭形病斑：典型"三部一线"——中央灰白崩解部、褐色坏死边缘、外围黄色中毒晕圈
function drawBlastLesion(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S);
  g.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;
  // 黄色晕圈（最外层梭形）
  const spindle = (rx: number, ry: number, color: string, alpha: number) => {
    g.save();
    g.translate(cx, cy);
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    // 梭形：两端尖细
    g.moveTo(-rx, 0);
    g.quadraticCurveTo(-rx * 0.25, -ry, 0, -ry * 0.82);
    g.quadraticCurveTo(rx * 0.25, -ry, rx, 0);
    g.quadraticCurveTo(rx * 0.25, ry, 0, ry * 0.82);
    g.quadraticCurveTo(-rx * 0.25, ry, -rx, 0);
    g.fill();
    g.restore();
  };
  spindle(56, 22, '#c9b458', 0.55);   // 中毒晕圈
  spindle(46, 16, '#7a4a28', 0.92);   // 褐色坏死边缘
  spindle(34, 10.5, '#a8693c', 0.85); // 过渡带
  spindle(24, 7, '#d6d0c2', 0.96);    // 灰白崩解中心
  // 中央崩解纹理斑点
  g.save();
  g.translate(cx, cy);
  g.globalAlpha = 0.35;
  g.fillStyle = '#8f8878';
  for (let i = 0; i < 14; i++) {
    const x = (Math.sin(i * 37.3) * 0.5) * 30;
    const y = (Math.cos(i * 21.7) * 0.5) * 7;
    g.beginPath();
    g.arc(x, y, 0.8 + (i % 3) * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  return finalize(c);
}

// 纹枯病云纹斑：不规则椭圆大斑，灰白中心+暗褐边缘呈同心云纹状，边缘波浪起伏
function drawSheathBlight(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S);
  g.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;
  const cloudRing = (r: number, color: string, alpha: number, wobble: number, seed: number) => {
    g.save();
    g.translate(cx, cy);
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    const N = 28;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const w = 1 + wobble * (Math.sin(th * 3 + seed) * 0.5 + Math.sin(th * 7 + seed * 2) * 0.3);
      const x = Math.cos(th) * r * 1.35 * w;
      const y = Math.sin(th) * r * 0.75 * w;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.restore();
  };
  cloudRing(52, '#6d5a35', 0.5, 0.16, 1.7);   // 外围褪绿黄化
  cloudRing(42, '#5a4630', 0.88, 0.2, 3.1);   // 暗褐色边缘带
  cloudRing(31, '#8a855e', 0.8, 0.22, 5.9);   // 中间灰绿云纹
  cloudRing(21, '#c8c4b4', 0.92, 0.18, 8.3);  // 灰白中心
  cloudRing(11, '#ddd9cc', 0.85, 0.25, 11.7); // 中央枯白
  return finalize(c);
}

// 条锈病粉疱：鲜黄色卵圆形小疱沿纵向成行排列（叶片上沿叶脉虚线状）
function drawRustPustules(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S);
  g.clearRect(0, 0, S, S);
  // 轻微褪绿黄化底
  g.save();
  g.globalAlpha = 0.28;
  g.fillStyle = '#c8b84a';
  g.beginPath();
  g.ellipse(64, 64, 46, 26, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // 成行粉疱
  for (let row = 0; row < 4; row++) {
    const y = 40 + row * 16;
    for (let i = 0; i < 7; i++) {
      const x = 28 + i * 12 + Math.sin(row * 13 + i * 7) * 3;
      const yy = y + Math.cos(row * 5 + i * 11) * 3;
      const r = 2.6 + ((row * 7 + i * 3) % 4) * 0.7;
      g.save();
      g.globalAlpha = 0.95;
      g.fillStyle = '#e8b32a';
      g.beginPath();
      g.ellipse(x, yy, r, r * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 0.75;
      g.fillStyle = '#f5d75e';
      g.beginPath();
      g.ellipse(x, yy, r * 0.55, r * 0.4, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  return finalize(c);
}

// 通用叶斑病：圆形/不规则褐斑，中部灰褐+深色边缘+黄色晕圈（棉/豆/茄/油菜/玉米大斑）
function drawLeafSpot(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S);
  g.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;
  const blob = (r: number, color: string, alpha: number, seed: number) => {
    g.save();
    g.translate(cx, cy);
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    const N = 20;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const w = 1 + 0.14 * Math.sin(th * 5 + seed);
      if (i === 0) g.moveTo(Math.cos(th) * r * w, Math.sin(th) * r * w);
      else g.lineTo(Math.cos(th) * r * w, Math.sin(th) * r * w);
    }
    g.closePath();
    g.fill();
    g.restore();
  };
  blob(52, '#c9b458', 0.5, 2.1);    // 黄晕
  blob(38, '#5f4226', 0.92, 4.3);   // 深褐边缘
  blob(26, '#8a6844', 0.85, 6.7);   // 褐斑中部
  blob(14, '#b8a888', 0.88, 8.9);   // 灰褐中心（轮纹感）
  // 同心轮纹细线
  g.save();
  g.translate(cx, cy);
  g.globalAlpha = 0.5;
  g.strokeStyle = '#6a4a30';
  g.lineWidth = 1.2;
  for (const rr of [18, 23]) {
    g.beginPath();
    g.arc(0, 0, rr, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
  return finalize(c);
}

// 霉层（霜霉/白粉）：灰白色粉状霉层斑块，边缘弥散——高湿寡照病害标志
function drawMildew(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = makeCanvas(S);
  g.clearRect(0, 0, S, S);
  const cx = S / 2, cy = S / 2;
  // 粉状弥散斑：多层半透明云雾
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const rr = 12 + Math.abs(Math.sin(i * 7.3)) * 30;
    const x = cx + Math.cos(a) * rr * 0.9;
    const y = cy + Math.sin(a) * rr * 0.55;
    const rad = 7 + (i % 5) * 2.5;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, 'rgba(232,230,220,0.55)');
    grad.addColorStop(1, 'rgba(232,230,220,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  // 中心浓粉区
  const grad2 = g.createRadialGradient(cx, cy, 0, cx, cy, 24);
  grad2.addColorStop(0, 'rgba(240,238,228,0.85)');
  grad2.addColorStop(1, 'rgba(240,238,228,0)');
  g.fillStyle = grad2;
  g.beginPath();
  g.arc(cx, cy, 24, 0, Math.PI * 2);
  g.fill();
  return finalize(c);
}

export type LesionKind = 'blast' | 'sheathBlight' | 'rust' | 'leafSpot' | 'mildew';

const cache = new Map<LesionKind, THREE.CanvasTexture>();

export function lesionTexture(kind: LesionKind): THREE.CanvasTexture {
  if (!cache.has(kind)) {
    cache.set(kind, {
      blast: drawBlastLesion,
      sheathBlight: drawSheathBlight,
      rust: drawRustPustules,
      leafSpot: drawLeafSpot,
      mildew: drawMildew,
    }[kind]());
  }
  return cache.get(kind)!;
}

// 作物 → 高发特征病害映射（与植保数据库一致的发病谱）
export function lesionsForCrop(crop: string): { kind: LesionKind; weight: number; size: number }[] {
  switch (crop) {
    case 'rice':
      return [
        { kind: 'blast', weight: 0.55, size: 0.1 },        // 稻瘟病梭形斑
        { kind: 'sheathBlight', weight: 0.45, size: 0.13 }, // 纹枯病云纹斑偏大
      ];
    case 'wheat':
      return [
        { kind: 'rust', weight: 0.7, size: 0.09 },   // 条锈粉疱为主
        { kind: 'mildew', weight: 0.3, size: 0.12 }, // 白粉霉层
      ];
    case 'maize':
      return [{ kind: 'leafSpot', weight: 1, size: 0.12 }]; // 大斑病长褐斑
    case 'cotton':
      return [
        { kind: 'leafSpot', weight: 0.6, size: 0.1 },
        { kind: 'mildew', weight: 0.4, size: 0.11 },
      ];
    default:
      return [{ kind: 'leafSpot', weight: 1, size: 0.1 }];
  }
}
