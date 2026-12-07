/** 周边大田交互补丁矩形——FarmlandLandscape 渲染与 surfaceDetail 挖除共用（单一事实源） */
export interface PatchRect { cx: number; cz: number; hw: number; hd: number }
export const PATCH_RECTS: PatchRect[] = [
  { cx: -10, cz: 24, hw: 7.5, hd: 4.5 },   // rice
  { cx: 6, cz: 29, hw: 7, hd: 4.5 },       // wheat
  { cx: -25, cz: 25, hw: 6.5, hd: 4.5 },   // maize（原位——procedural 行被 shader 挖除）
  { cx: -12, cz: 35, hw: 6.5, hd: 4.5 },   // cotton
  { cx: 6, cz: 19, hw: 6, hd: 4.5 },       // soybean
];
