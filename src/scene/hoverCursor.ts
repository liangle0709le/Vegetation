// 可交互对象的悬停指针反馈：r3f 事件 props 一键注入
import { useCallback } from 'react';

export function useHoverCursor() {
  const onPointerOver = useCallback(() => { document.body.style.cursor = 'pointer'; }, []);
  const onPointerOut = useCallback(() => { document.body.style.cursor = 'auto'; }, []);
  return { onPointerOver, onPointerOut };
}
