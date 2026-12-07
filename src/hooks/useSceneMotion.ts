import { useMemo, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import type { Food } from '../types';

export interface EnterOpts {
  /** Thumbnail rect in viewport coords: when present, a clone flies from it to the stage. */
  rect?: DOMRect | null;
  src?: string | null;
  intro?: boolean;
}

export interface SceneRefs {
  stage: RefObject<HTMLElement | null>;
  slot: RefObject<HTMLDivElement | null>;
  plate: RefObject<HTMLDivElement | null>;
  food: RefObject<Food>;
  reduced: RefObject<boolean>;
}

export interface SceneApi {
  buildEnter(opts: EnterOpts): gsap.core.Timeline;
  enter(opts: EnterOpts): Promise<void>;
  exit(): Promise<void>;
  explode(): Promise<void>;
  collapse(): Promise<void>;
  focus(id: string | null): void;
  showLayers(): void;
  kill(): void;
}

/** Resolve a length custom property (may contain calc/var/env) to px. */
const cssPx = (name: string) => {
  const probe = document.createElement('div');
  probe.style.cssText = `position:absolute;visibility:hidden;width:0;height:var(${name})`;
  document.body.appendChild(probe);
  const v = probe.getBoundingClientRect().height;
  probe.remove();
  return v;
};

/**
 * One engine for every dish. All geometry comes from data-* attributes rendered
 * from the manifest, so new dishes never need new animation code.
 */
export function useSceneMotion(refs: SceneRefs): SceneApi {
  const tl = useRef<gsap.core.Timeline | null>(null);
  const clones = useRef<HTMLElement[]>([]);
  const waiters = useRef<Array<() => void>>([]);

  return useMemo<SceneApi>(() => {
    const sceneSpeed = () => (refs.reduced.current ? 1 : 0.8);
    const D = (s: number) => (refs.reduced.current ? s * 0.4 : s);
    const q = (sel: string) => Array.from(refs.plate.current?.querySelectorAll<HTMLElement>(sel) ?? []);
    const one = (sel: string) => refs.plate.current?.querySelector<HTMLElement>(sel) ?? null;
    const chars = () => Array.from(refs.stage.current?.querySelectorAll<HTMLElement>('.title-main .ch') ?? []);
    const soft = () => Array.from(refs.stage.current?.querySelectorAll<HTMLElement>('.title-soft') ?? []);
    const completeOk = () => !one('.complete')?.hasAttribute('data-failed');
    const num = (el: HTMLElement, k: string) => parseFloat(el.dataset[k] ?? '0') || 0;
    const layers = () => q('.layer').sort((a, b) => num(a, 'z') - num(b, 'z'));
    const assembledY = () => (completeOk() ? (refs.food.current.assembledOffsetY ?? 0) * 100 : 0);
    /** Flip labels towards the dish when they would overlap navigation. */
    const fitLabels = () => {
      const hs = q('.hotspot');
      hs.forEach((h) => delete h.dataset.flip);
      const sidebar = document.querySelector('.sidebar')?.getBoundingClientRect();
      const rail = document.querySelector('.rail')?.getBoundingClientRect();
      const desktop = window.matchMedia('(min-width: 900px)').matches;
      const minX = desktop && sidebar ? sidebar.right + 8 : 8;
      const maxX = desktop && rail ? rail.left - 8 : document.documentElement.clientWidth - 8;
      hs.forEach((h) => {
        const r = h.getBoundingClientRect();
        if (r.left < minX || r.right > maxX) h.dataset.flip = '';
      });
    };

    const kill = () => {
      tl.current?.kill();
      tl.current = null;
      clones.current.forEach((c) => c.remove());
      clones.current = [];
      const w = waiters.current;
      waiters.current = [];
      w.forEach((r) => r()); // never leave callers hanging
    };

    const run = (build: (t: gsap.core.Timeline) => void) => {
      kill();
      return new Promise<void>((resolve) => {
        waiters.current.push(resolve);
        const t = gsap.timeline({
          onComplete: () => {
            waiters.current = waiters.current.filter((r) => r !== resolve);
            if (tl.current === t) tl.current = null;
            resolve();
          },
        }).timeScale(sceneSpeed());
        tl.current = t;
        build(t);
      });
    };

    const buildEnter = ({ rect, src, intro }: EnterOpts) => {
      const plate = refs.plate.current!;
      const shadow = one('.shadow');
      const all = layers();
      const ok = completeOk();
      const reduced = refs.reduced.current;
      gsap.set(refs.slot.current, { y: 0 });
      gsap.set(all, { x: 0, y: 0, scale: 1, opacity: 1, zIndex: (_i: number, el: HTMLElement) => num(el, 'z') });
      gsap.set(one('.ingredients'), { opacity: ok ? 0 : 1, yPercent: assembledY() });
      gsap.set(one('.complete'), { opacity: ok ? 1 : 0 });
      gsap.set(q('.hotspot'), { autoAlpha: 0 });
      gsap.set(chars(), { yPercent: 115, rotationX: -75, opacity: 0 });
      gsap.set(soft(), { opacity: 0, y: 14 });
      gsap.set(one('.steam'), { autoAlpha: 0 });

      const t = gsap.timeline();
      let titleAt = 0.25;
      if (rect && src && !reduced && rect.width > 4) {
        const to = refs.slot.current!.getBoundingClientRect();
        gsap.set(plate, { x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, rotation: 0, rotationY: 0, opacity: 0 });
        gsap.set(shadow, { opacity: 0, scale: 0.6 });
        // Clone is laid out at the destination size (sharp) and starts scaled down onto the thumbnail rect.
        const big = one('.complete img') as HTMLImageElement | null;
        const c = document.createElement('img');
        c.src = big?.currentSrc || big?.src || src;
        c.alt = '';
        c.className = 'flight-clone';
        c.setAttribute('aria-hidden', 'true');
        Object.assign(c.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
        document.body.appendChild(c);
        clones.current.push(c);
        const remove = () => {
          c.remove();
          clones.current = clones.current.filter((x) => x !== c);
        };
        t.fromTo(
          c,
          { x: rect.left - to.left, y: rect.top - to.top, scale: rect.width / to.width, rotation: -8 },
          { x: 0, y: 0, scale: 1, rotation: 0, duration: 1.1, ease: 'sine.inOut' },
          0,
        )
          .to(shadow, { opacity: 1, scale: 1, duration: 0.8, ease: 'power2.out' }, 0.55)
          .fromTo(plate, { rotationY: -10 }, { rotationY: 0, duration: 0.9, ease: 'power2.out' }, 0.9)
          .to(plate, { opacity: 1, duration: 0.4, ease: 'sine.inOut' }, 1.02)
          .to(c, { opacity: 0, duration: 0.4, ease: 'sine.inOut', onComplete: remove }, '<');
        titleAt = 0.45;
      } else {
        gsap.set(shadow, { opacity: 0, scale: 0.45 });
        const dur = D(intro ? 1.45 : 1.15);
        t.fromTo(
          plate,
          { x: 0, y: 0, xPercent: 0, yPercent: reduced ? -4 : -20, rotation: reduced ? 0 : -5, rotationY: reduced ? 0 : -16, scale: 1, opacity: 0 },
          { yPercent: 0, rotation: 0, rotationY: 0, duration: dur, ease: 'power2.out' },
          0,
        )
          .to(plate, { opacity: 1, duration: D(0.35), ease: 'none' }, 0)
          .to(shadow, { opacity: 1, scale: 1, duration: dur, ease: 'power3.out' }, 0);
        titleAt = D(0.3);
      }
      t.to(chars(), { yPercent: 0, rotationX: 0, opacity: 1, duration: D(0.9), ease: 'power3.out', stagger: reduced ? 0.02 : 0.05 }, titleAt)
        .to(soft(), { opacity: 1, y: 0, duration: D(0.6), stagger: 0.08, ease: 'power2.out' }, titleAt + D(0.25))
        .to(one('.steam'), { autoAlpha: 1, duration: 1 }, '-=0.5');
      return t;
    };

    const exit = () =>
      run((t) => {
        gsap.killTweensOf(layers());
        gsap.killTweensOf(refs.slot.current, 'y');
        t.to(refs.slot.current, { y: 0, duration: D(0.5), ease: 'power2.inOut' }, 0);
        t.to(refs.plate.current, { yPercent: 7, xPercent: -4, opacity: 0, scale: 0.93, rotation: 3, duration: D(0.5), ease: 'power2.in' }, 0)
          .to(one('.shadow'), { opacity: 0, scale: 0.6, duration: D(0.45) }, 0)
          .to(chars(), { yPercent: -115, opacity: 0, duration: D(0.4), ease: 'power2.in', stagger: 0.015 }, 0)
          .to(soft(), { opacity: 0, y: -10, duration: D(0.3) }, 0)
          .to(one('.steam'), { autoAlpha: 0, duration: 0.2 }, 0);
      });

    const explode = () =>
      run((t) => {
        const food = refs.food.current;
        const slot = refs.slot.current!;
        const W = slot.offsetWidth;
        const H = slot.offsetHeight;
        const all = layers();
        gsap.killTweensOf(all);
        // Fit: keep the whole exploded stack inside the safe viewport area.
        const ys = all.map((el) => num(el, 'ey'));
        const minY = Math.min(0, ...ys);
        const maxY = Math.max(0, ...ys);
        const top = (food.bounds?.top ?? 0.34) + minY;
        const bottom = (food.bounds?.bottom ?? 0.8) + maxY;
        const safeTop = cssPx('--fit-top');
        const safeBottom = cssPx('--fit-bottom');
        const avail = window.innerHeight - safeTop - safeBottom;
        const span = (bottom - top) * H;
        const s = Math.min(1, avail / span);
        const center = ((top + bottom) / 2) * H;
        const r = slot.getBoundingClientRect();
        const ty = safeTop + avail / 2 - (r.top + H / 2 + (center - H / 2) * s);

        t.to(one('.ingredients'), { opacity: 1, duration: D(0.26), ease: 'sine.inOut' }, 0)
          .to(one('.ingredients'), { yPercent: 0, duration: D(0.85), ease: 'sine.inOut' }, 0)
          .to(one('.complete'), { opacity: 0, duration: D(0.38), ease: 'sine.inOut' }, D(0.08))
          .to(refs.plate.current, { scale: s, y: ty, duration: D(0.95), ease: 'sine.inOut' }, 0)
          .to(one('.steam'), { autoAlpha: 0, duration: D(0.3) }, 0)
          .to(one('.shadow'), { scale: 1.08, opacity: 0.7, duration: D(0.95) }, 0);
        let i = 0;
        all.forEach((el) => {
          if (el.dataset.collapseOnly) {
            t.to(el, { opacity: 0, duration: 0.25 }, 0);
            return;
          }
          const ex = num(el, 'ex');
          const ey = num(el, 'ey');
          if (!ex && !ey) return; // bowl / plate stays put
          // narrow screens: pull side pieces inward so their labels stay on screen
          t.to(el, { x: ex * W * Math.min(1, W / 760), y: ey * H, duration: D(0.85), ease: 'sine.inOut' }, i++ * D(0.02));
        });
        t.call(fitLabels);
        t.to(q('.hotspot'), { autoAlpha: 1, duration: D(0.24), ease: 'sine.out' }, '<');
      });

    const collapse = () =>
      run((t) => {
        const all = layers();
        gsap.killTweensOf(all);
        const ok = completeOk();
        gsap.killTweensOf(refs.slot.current, 'y');
        t.to(refs.slot.current, { y: 0, duration: D(0.92), ease: 'sine.inOut' }, 0);
        t.to(q('.hotspot'), { autoAlpha: 0, duration: D(0.2) }, 0);
        all.slice().reverse().forEach((el, i) => {
          const start = Math.min(i * 0.02, 0.14);
          t.to(el, { x: 0, y: 0, opacity: 1, duration: D(0.92 - start), ease: 'sine.inOut' }, D(start));
        });
        t.to(one('.ingredients'), { yPercent: assembledY(), duration: D(0.92), ease: 'sine.inOut' }, 0);
        t.to(refs.plate.current, { scale: 1, y: 0, duration: D(0.92), ease: 'sine.inOut' }, 0)
          .to(one('.shadow'), { scale: 1, opacity: 1, duration: D(0.92) }, 0);
        if (ok) {
          t.to(one('.complete'), { opacity: 1, duration: D(0.27), ease: 'sine.inOut' }, D(0.77))
            .to(one('.ingredients'), { opacity: 0, duration: D(0.22), ease: 'sine.inOut' }, D(0.86));
        }
        t.to(one('.steam'), { autoAlpha: 1, duration: D(0.46) }, D(0.65));
      });

    const focus = (id: string | null) => {
      // Small screens: the bottom sheet covers the lower half, so lift the stage to keep the chosen layer visible.
      const slot = refs.slot.current;
      if (slot) {
        let dy = 0;
        if (id && window.matchMedia('(max-width: 899px)').matches) {
          const hs = refs.plate.current?.querySelector<HTMLElement>(`.layer[data-id="${id}"] .hotspot`);
          if (hs) {
            const b = hs.getBoundingClientRect();
            const current = Number(gsap.getProperty(slot, 'y')) || 0;
            const panelHeight = document.querySelector<HTMLElement>('.panel')?.offsetHeight ?? 0;
            const target = Math.max(cssPx('--fit-top') + 22, Math.min(window.innerHeight * 0.36, window.innerHeight - panelHeight - 40));
            dy = current + target - (b.top + b.height / 2);
          }
        }
        gsap.to(slot, { y: dy, duration: D(0.56) / sceneSpeed(), ease: 'power2.out', overwrite: 'auto' });
      }
      layers().forEach((el) => {
        const sel = el.dataset.id === id;
        gsap.to(el, {
          opacity: !id || sel ? 1 : 0.24,
          duration: D(0.5) / sceneSpeed(),
          ease: 'power2.out',
          overwrite: 'auto',
        });
      });
    };

    /** Used when the complete image fails after entering: fall back to the layer stack. */
    const showLayers = () => {
      gsap.set(one('.ingredients'), { opacity: 1, yPercent: 0 });
      gsap.set(layers(), { opacity: 1 });
      gsap.set(one('.complete'), { opacity: 0 });
    };

    return {
      buildEnter,
      enter: (opts) => run((t) => t.add(buildEnter(opts))),
      exit,
      explode,
      collapse,
      focus,
      showLayers,
      kill,
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
