// ============================================================================
// CC0 真实材质包（ambientCG.com，CC0 协议可自由商用）：
//   Grass007 草地 / Ground048 耕土 / Bark014 树皮 —— 512px Color+Normal
// 真实照片级纹理与程式化顶点色混合，保持低多边形美术方向同时提升表面可信度。
// ============================================================================
import * as THREE from 'three';
import { assetUrl } from './dracoConfig';

const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();

function load(name: string, srgb: boolean): THREE.Texture {
  const key = name;
  let tex = cache.get(key);
  if (!tex) {
    tex = loader.load(assetUrl(`textures/${name}.jpg`));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(key, tex);
  }
  return tex;
}

// 注意：绝不 clone 未加载完成的纹理（three.js 经典陷阱——clone 在 image 到位前
// 创建则永远空白）。repeat 直接在共享纹理上设置一次；世界空间采样的 shader
// 在 shader 内做 UV 缩放，不依赖 texture.repeat。
function configure(tex: THREE.Texture, rx: number, ry: number): THREE.Texture {
  if (!tex.userData.repeatConfigured) {
    tex.repeat.set(rx, ry);
    tex.userData.repeatConfigured = true;
  }
  return tex;
}

export function soilPBR(rx = 2, ry = 2): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('soil_color', true), rx, ry),
    normalMap: configure(load('soil_normal', false), rx, ry),
  };
}

export function barkPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('bark_color', true), rx, ry),
    normalMap: configure(load('bark_normal', false), rx, ry),
  };
}

export function grassPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('grass_color', true), rx, ry),
    normalMap: configure(load('grass_normal', false), rx, ry),
  };
}

export function roofPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('roof_color', true), rx, ry),
    normalMap: configure(load('roof_normal', false), rx, ry),
  };
}

export function plasterPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('plaster_color', true), rx, ry),
    normalMap: configure(load('plaster_normal', false), rx, ry),
  };
}

export function woodPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('wood_color', true), rx, ry),
    normalMap: configure(load('wood_normal', false), rx, ry),
  };
}

export function stonePBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('stone_color', true), rx, ry),
    normalMap: configure(load('stone_normal', false), rx, ry),
  };
}

export function gravelPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('gravel_color', true), rx, ry),
    normalMap: configure(load('gravel_normal', false), rx, ry),
  };
}

export function leavesPBR(rx = 1, ry = 1): { map: THREE.Texture; normalMap: THREE.Texture } {
  return {
    map: configure(load('leaves_color', true), rx, ry),
    normalMap: configure(load('leaves_normal', false), rx, ry),
  };
}
