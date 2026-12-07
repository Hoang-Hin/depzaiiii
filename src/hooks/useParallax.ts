import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * Pointer parallax: tilts `tilt` (max ±5deg) and shifts every `.par[data-depth]`
 * inside `stage` by 4–18px depending on depth. rAF-batched, quickTo-driven, no React state.
 */
export function useParallax(stageRef: RefObject<HTMLElement | null>, tiltRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    if (!stage || !tilt) return;
    const neutral = () => {
      gsap.to(tilt, { rotationX: 0, rotationY: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      gsap.to(stage.querySelectorAll('.par'), { x: 0, y: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
    };
    if (!enabled) {
      neutral();
      return;
    }

    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.95, ease: 'power2.out' });
    const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.95, ease: 'power2.out' });
    const setters = new WeakMap<Element, [gsap.QuickToFunc, gsap.QuickToFunc]>();
    const get = (el: Element) => {
      let s = setters.get(el);
      if (!s) {
        s = [gsap.quickTo(el, 'x', { duration: 1.05, ease: 'power2.out' }), gsap.quickTo(el, 'y', { duration: 1.05, ease: 'power2.out' })];
        setters.set(el, s);
      }
      return s;
    };

    let raf = 0;
    let nx = 0;
    let ny = 0;
    let dragging = false;

    const apply = () => {
      raf = 0;
      ry(nx * 5);
      rx(-ny * 5);
      stage.querySelectorAll<HTMLElement>('.par').forEach((el) => {
        const d = parseFloat(el.dataset.depth ?? '0.5');
        const m = d >= 0 ? 4 + 14 * d : 14 * d;
        const [sx, sy] = get(el);
        sx(nx * m);
        sy(ny * m * 0.6);
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !dragging) return;
      const r = stage.getBoundingClientRect();
      nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
      ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
      if (e.pointerType === 'touch') {
        nx *= 0.7;
        ny *= 0.7;
      }
      schedule();
    };
    const reset = () => {
      nx = 0;
      ny = 0;
      dragging = false;
      schedule();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      dragging = true;
      move(e);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType === 'touch') reset();
    };

    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', reset);
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', reset);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', reset);
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', reset);
      neutral();
    };
  }, [enabled, stageRef, tiltRef]);
}
