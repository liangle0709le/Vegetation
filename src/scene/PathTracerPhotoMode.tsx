/**
 * 真实光线追踪照片模式——three-gpu-pathtracer 渐进式路径追踪。
 * 按 P 或点击「📸 光追照片」：冻结当前机位，逐帧累积采样。
 * ESC/点击退出。与 CinematicPostFX 渲染接管互斥（模块级标志）。
 * 注意：Canvas 内组件禁止渲染 DOM——overlay 由 PhotoModeButton 通过事件桥同步。
 */
import { useEffect, useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

export const photoModeState = { active: false };

function emitProgress(phase: string, samples = 0) {
  window.dispatchEvent(new CustomEvent('farmland-photo-progress', { detail: { phase, samples } }));
}

export function PathTracerPhotoMode() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const [active, setActive] = useState(false);
  const [building, setBuilding] = useState(false);
  const tracerRef = useRef<{ renderSample: () => void } | null>(null);
  const samplesRef = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && photoModeState.active) { setActive(false); return; }
      if ((e.key === 'p' || e.key === 'P') && !e.repeat) setActive((a) => !a);
    };
    const onEvent = () => setActive((a) => !a);
    const onExit = () => setActive(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('farmland-photo-mode', onEvent);
    window.addEventListener('farmland-photo-exit', onExit);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('farmland-photo-mode', onEvent);
      window.removeEventListener('farmland-photo-exit', onExit);
    };
  }, []);

  useEffect(() => {
    photoModeState.active = active;
    if (!active) {
      tracerRef.current = null;
      samplesRef.current = 0;
      emitProgress('off');
      return;
    }
    let cancelled = false;
    setBuilding(true);
    emitProgress('building');
    const t = setTimeout(async () => {
      if (cancelled) return;
      try {
        const mod = await import('three-gpu-pathtracer');
        const tracer = new mod.WebGLPathTracer(gl);
        tracer.bounces = 4;
        tracer.renderScale = 1.0;
        if (cancelled) return;
        // BVH 构建前临时隐藏不兼容/无意义对象：
        // 叶簇实例（自定义 instanced 属性会触发 copyAttributeContents 溢出）、
        // 天空穹顶/雾/星辰（非实体）、昆虫 sprites
        const hidden: THREE.Object3D[] = [];
        scene.traverse((o) => {
          const nm = o.name || '';
          const isSprite = (o as unknown as { isSprite?: boolean }).isSprite;
          if (o.visible && (/LeafEruption|Mist|Sky|Cloud|Star|Moon|Sun|Firefly/i.test(nm) || isSprite)) {
            o.visible = false;
            hidden.push(o);
          }
        });
        try {
          tracer.setScene(scene, camera);
        } finally {
          hidden.forEach((o) => { o.visible = true; });
        }
        tracerRef.current = tracer as unknown as { renderSample: () => void };
        samplesRef.current = 0;
        if (!cancelled) { setBuilding(false); emitProgress('rendering', 0); }
      } catch (err) {
        console.error('path tracer build failed:', err);
        if (!cancelled) { setBuilding(false); setActive(false); }
      }
    }, 60);
    return () => { cancelled = true; clearTimeout(t); };
  }, [active, gl, scene, camera]);

  useFrame(() => {
    if (!active || building) return;
    const tracer = tracerRef.current;
    if (!tracer) return;
    tracer.renderSample();
    samplesRef.current += 1;
    if (samplesRef.current % 8 === 0) emitProgress('rendering', samplesRef.current);
  }, 2);

  return null;
}

/** 触发按钮 + overlay（Canvas 外 DOM 世界） */
import { useState as useStateReact, useEffect as useEffectReact } from 'react';

export function PhotoModeButton() {
  const [phase, setPhase] = useStateReact<{ phase: string; samples: number }>({ phase: 'off', samples: 0 });
  useEffectReact(() => {
    const onProg = (e: Event) => {
      const d = (e as CustomEvent).detail as { phase: string; samples: number };
      setPhase({ phase: d.phase, samples: d.samples });
    };
    window.addEventListener('farmland-photo-progress', onProg);
    return () => window.removeEventListener('farmland-photo-progress', onProg);
  }, []);

  const activeUi = phase.phase !== 'off';
  return (
    <>
      <button
        onClick={() => window.dispatchEvent(new Event('farmland-photo-mode'))}
        style={{
          position: 'fixed', right: 16, bottom: 90, zIndex: 55,
          background: 'linear-gradient(135deg, rgba(16,24,20,0.92), rgba(30,42,34,0.92))',
          color: '#cfe3d8', border: '1px solid rgba(120,200,160,0.3)',
          borderRadius: 10, padding: '8px 13px', fontSize: 13, cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
        }}
        title="真实光线追踪渲染当前画面（快捷键 P）"
      >
        📸 光追照片
      </button>
      {activeUi && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 60, cursor: 'pointer' }}
          onClick={() => window.dispatchEvent(new Event('farmland-photo-exit'))}
        >
          <div style={{
            position: 'absolute', bottom: 18, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(8,12,16,0.85)', color: '#cfe3d8', padding: '8px 18px',
            borderRadius: 8, fontSize: 13, letterSpacing: 0.5, pointerEvents: 'none',
            border: '1px solid rgba(120,200,160,0.25)',
          }}>
            {phase.phase === 'building'
              ? '⏳ 正在构建光追场景（BVH 加速结构，大场景需 10-30 秒）…'
              : `📸 光追渲染中 · 已累积 ${phase.samples} 采样 · 画面越等越干净 · 点击/ESC 退出`}
          </div>
        </div>
      )}
    </>
  );
}
