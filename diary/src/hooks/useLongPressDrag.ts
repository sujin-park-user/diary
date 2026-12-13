import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface DragPoint {
  clientX: number;
  clientY: number;
  /** 누른 곳에서 세로로 움직인 거리 (화면 스크롤 포함) */
  dy: number;
}

interface Options {
  enabled?: boolean;
  delay?: number; // 터치: 길게 누르는 시간(ms)
  onTap?: () => void;
  onDragStart?: (p: DragPoint) => void;
  onDragMove?: (p: DragPoint) => void;
  onDragEnd?: (p: DragPoint, cancelled: boolean) => void;
}

const TOUCH_SLOP = 8;
const MOUSE_SLOP = 4;
const EDGE = 70;

/**
 * 터치: 길게(400ms) 누르면 끌기 시작, 그 전에 움직이면 일반 스크롤.
 * 마우스: 누른 채 조금 움직이면 바로 끌기.
 * 짧게 누르면 onTap.
 */
export function useLongPressDrag(opts: Options) {
  const o = useRef(opts);
  o.current = opts;
  const [dragging, setDragging] = useState(false);
  const elRef = useRef<HTMLElement | null>(null);

  const h = useMemo(() => {
    const st = {
      phase: 'idle' as 'idle' | 'pressing' | 'dragging',
      pointerId: -1,
      mouse: false,
      startX: 0, startY: 0, startScroll: 0,
      lastX: 0, lastY: 0,
      timer: 0, raf: 0,
    };

    const point = (): DragPoint => ({
      clientX: st.lastX,
      clientY: st.lastY,
      dy: st.lastY + window.scrollY - (st.startY + st.startScroll),
    });

    const cleanup = () => {
      window.clearTimeout(st.timer);
      cancelAnimationFrame(st.raf);
      st.phase = 'idle';
      st.pointerId = -1;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setDragging(false);
    };

    const autoScroll = () => {
      if (st.phase !== 'dragging') return;
      const speed = st.lastY < EDGE ? -10 : st.lastY > window.innerHeight - EDGE ? 10 : 0;
      if (speed) {
        window.scrollBy(0, speed);
        o.current.onDragMove?.(point());
      }
      st.raf = requestAnimationFrame(autoScroll);
    };

    const beginDrag = () => {
      if (st.phase !== 'pressing') return;
      st.phase = 'dragging';
      setDragging(true);
      navigator.vibrate?.(15);
      o.current.onDragStart?.(point());
      st.raf = requestAnimationFrame(autoScroll);
    };

    function onMove(e: PointerEvent) {
      if (e.pointerId !== st.pointerId) return;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      if (st.phase === 'pressing') {
        const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
        if (st.mouse && dist > MOUSE_SLOP) beginDrag();
        else if (!st.mouse && dist > TOUCH_SLOP) cleanup(); // 스크롤하려는 손짓
      } else if (st.phase === 'dragging') {
        e.preventDefault();
        o.current.onDragMove?.(point());
      }
    }

    function onUp(e: PointerEvent) {
      if (e.pointerId !== st.pointerId) return;
      const phase = st.phase;
      const p = point();
      cleanup();
      if (phase === 'pressing') o.current.onTap?.();
      else if (phase === 'dragging') o.current.onDragEnd?.(p, false);
    }

    function onCancel(e: PointerEvent) {
      if (e.pointerId !== st.pointerId) return;
      const phase = st.phase;
      const p = point();
      cleanup();
      if (phase === 'dragging') o.current.onDragEnd?.(p, true);
    }

    const onPointerDown = (e: React.PointerEvent) => {
      if (o.current.enabled === false || e.button !== 0) return;
      if ((e.target as HTMLElement).closest('button, input, textarea, select, a')) return;
      if (st.phase !== 'idle') return;
      st.phase = 'pressing';
      st.pointerId = e.pointerId;
      st.mouse = e.pointerType === 'mouse';
      st.startX = st.lastX = e.clientX;
      st.startY = st.lastY = e.clientY;
      st.startScroll = window.scrollY;
      if (!st.mouse) st.timer = window.setTimeout(beginDrag, o.current.delay ?? 400);
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    };

    const isDragging = () => st.phase === 'dragging';
    return { onPointerDown, cleanup, isDragging };
  }, []);

  // 끄는 동안 화면이 스크롤되지 않도록, 요소에 처음부터 non-passive touchmove를 걸어 둔다.
  const ref = useCallback((el: HTMLElement | null) => {
    const prev = elRef.current as (HTMLElement & { __lpd?: () => void }) | null;
    prev?.__lpd?.();
    elRef.current = el;
    if (!el) return;
    const block = (e: TouchEvent) => { if (h.isDragging()) e.preventDefault(); };
    const noMenu = (e: Event) => e.preventDefault();
    el.addEventListener('touchmove', block, { passive: false });
    el.addEventListener('contextmenu', noMenu);
    (el as HTMLElement & { __lpd?: () => void }).__lpd = () => {
      el.removeEventListener('touchmove', block);
      el.removeEventListener('contextmenu', noMenu);
    };
  }, [h]);

  useEffect(() => h.cleanup, [h]);

  return { ref, onPointerDown: h.onPointerDown, dragging };
}
