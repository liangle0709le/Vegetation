/**
 * 电影级后处理管线——实时"光追感"层：
 * N8AO 环境光遮蔽（接触阴影/凹陷积阴）+ 4xMSAA + 亮度自适应。
 * 接管 r3f 渲染循环（useFrame priority 1 抑制默认渲染）。
 */
import { useEffect, useMemo } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { EffectComposer, RenderPass } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import * as THREE from 'three';
import { photoModeState } from './PathTracerPhotoMode';

export function CinematicPostFX() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const composer = useMemo(() => {
    const c = new EffectComposer(gl, {
      multisampling: 2, // WebGL2 MSAA——补偿 composer 丢失的默认抗锯齿（2x 兼顾性能）
      frameBufferType: THREE.HalfFloatType,
    });
    c.addPass(new RenderPass(scene, camera));
    const ao = new N8AOPostPass(scene, camera, size.width, size.height);
    ao.configuration.aoRadius = 2.2;        // 遮蔽半径（米级树冠/屋檐尺度）
    ao.configuration.intensity = 2.6;       // 强度——塑料感杀手的核心
    ao.configuration.distanceFalloff = 3.2;
    ao.configuration.halfRes = true;        // 半分辨率 AO，性能友好
    c.addPass(ao);
    return c;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  useEffect(() => () => composer.dispose(), [composer]);

  // 自适应性能：滚动 fps 低于阈值持续则禁用 AO pass（保帧率优先）
  const perfRef = useMemo(() => ({ acc: 0, frames: 0, lowTime: 0, degraded: false }), []);

  useFrame((state, delta) => {
    if (photoModeState.active) return; // 光追照片模式接管中
    const perf = perfRef;
    if (!perf.degraded && delta > 0) {
      const fps = 1 / delta;
      perf.lowTime = fps < 42 ? perf.lowTime + delta : 0;
      if (perf.lowTime > 2.5) {
        perf.degraded = true;
        const aoPass = composer.passes.find((p) => p instanceof N8AOPostPass);
        if (aoPass) { aoPass.enabled = false; console.info('[perf] 帧率不足，已自动关闭 AO 保流畅'); }
      }
    }
    composer.render(delta);
  }, 1);

  return null;
}
