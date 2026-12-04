import * as THREE from 'three';

/**
 * Per-frame atmosphere state written by CelestialAndLighting and read by other
 * scene modules (valley mist, night glow), so every layer agrees on the same
 * sun direction, horizon/fog colour and day-night weights.
 */
export const atmosphere = {
  sunDir: new THREE.Vector3(0.4, 0.8, 0.45),
  horizon: new THREE.Color('#cfe0ea'),
  zenith: new THREE.Color('#4f8fd6'),
  dayFactor: 1,
  duskFactor: 0,
  nightFactor: 0,
  overcast: false,
};

/** Shared uniforms for the valley-mist sheet (Village_Mist in village_backdrop.glb). */
export const mistUniforms = {
  uTime: { value: 0 },
  uColor: { value: new THREE.Color('#e9eef0') },
  uStrength: { value: 0.8 },
};

/**
 * Real solar geometry for Nanjing (~32°N): declination follows the 24 solar
 * terms (index 3 = 春分, 9 = 夏至, 15 = 秋分, 21 = 冬至) and the hour angle follows
 * timeOfDay, so the sun rises in the east, culminates in the south and casts
 * longer northward shadows in winter (SPEC.md §5.2).
 * Returns a unit vector in Three.js space (+X east, +Y up, -Z north).
 */
export function solarDirection(timeOfDay: number, solarTermIndex: number, target: THREE.Vector3) {
  const lat = THREE.MathUtils.degToRad(32.05);
  const decl = THREE.MathUtils.degToRad(23.44) * Math.sin(((solarTermIndex - 3) / 24) * Math.PI * 2);
  const hour = ((timeOfDay - 12) / 24) * Math.PI * 2;
  const east = -Math.cos(decl) * Math.sin(hour);
  const north = Math.sin(decl) * Math.cos(lat) - Math.cos(decl) * Math.sin(lat) * Math.cos(hour);
  const up = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hour);
  return target.set(east, up, -north).normalize();
}
