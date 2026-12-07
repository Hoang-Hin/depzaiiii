import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import manifest from './data/foods.json';
import { preloadFood, loadFirst, thumbSources, wait } from './assets';
import { UI } from './i18n';
import type { Culture, Food, Lang, Manifest, Phase } from './types';
import type { EnterOpts, SceneApi } from './hooks/useSceneMotion';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FoodStage from './components/FoodStage';
import IngredientPanel from './components/IngredientPanel';
import { About, Cursor, Intro, OrderDemo } from './components/Overlays';

const data = manifest as unknown as Manifest;
const foods: Food[] = data.foods;
const cultures: Record<string, Culture> = data.cultures;
const mobileQuery = '(max-width: 899px)';

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* private mode */
    }
  },
};

function paintCulture(c: Culture, wipe: HTMLElement | null, origin: { x: number; y: number } | null, reduced: boolean) {
  const root = document.documentElement;
  root.dataset.culture = c.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.colors.bg);
  const current = getComputedStyle(root).getPropertyValue('--bg').trim().toLowerCase();
  gsap.to(root, { '--ink': c.colors.ink, '--accent': c.colors.accent, duration: reduced ? 0.3 : 0.9, ease: 'power2.inOut', overwrite: 'auto' });
  if (!wipe || current === c.colors.bg.toLowerCase()) return;
  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? window.innerHeight / 2;
  wipe.style.background = c.colors.bg;
  gsap.fromTo(
    wipe,
    { clipPath: `circle(0% at ${x}px ${y}px)`, autoAlpha: 1 },
    {
      clipPath: `circle(150% at ${x}px ${y}px)`,
      duration: reduced ? 0.35 : 1.4,
      ease: 'sine.inOut',
      overwrite: true,
      onComplete: () => {
        root.style.setProperty('--bg', c.colors.bg);
        gsap.set(wipe, { autoAlpha: 0 });
      },
    },
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (store.get('tv-lang') === 'vi' ? 'vi' : 'zh-TW'));
  // explicit user choice wins over the OS setting
  const [reduced, setReduced] = useState(() => {
    const s = store.get('tv-reduced');
    return s ? s === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [scene, setScene] = useState({ id: foods[0].id, key: 0 });
  const [phase, setPhase] = useState<Phase>('loading');
  const [progress, setProgress] = useState(0);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);

  const t = UI[lang];
  const food = foods.find((f) => f.id === scene.id) ?? foods[0];
  const index = foods.indexOf(food);
  const culture = cultures[food.culture];

  const stage = useRef<SceneApi>(null);
  const wipe = useRef<HTMLDivElement>(null);
  const gen = useRef(0);
  const pendingEnter = useRef<(EnterOpts & { gen: number }) | null>(null);
  const introTl = useRef<gsap.core.Timeline | null>(null);
  const lastPick = useRef<HTMLElement | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  /* ---------- prefs ---------- */
  useEffect(() => {
    store.set('tv-lang', lang);
    document.documentElement.lang = lang === 'vi' ? 'vi' : 'zh-Hant-TW';
  }, [lang]);
  useEffect(() => {
    document.documentElement.classList.toggle('reduced', reduced);
  }, [reduced]);
  const toggleReduced = useCallback(() => {
    setReduced((r) => {
      store.set('tv-reduced', r ? '0' : '1');
      return !r;
    });
  }, []);
  useEffect(() => {
    const vis = () => document.documentElement.classList.toggle('is-hidden', document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  /* ---------- loading: first dish + all thumbnails, real progress ---------- */
  useEffect(() => {
    const first = foods[0];
    const c = cultures[first.culture];
    const root = document.documentElement;
    root.style.setProperty('--bg', c.colors.bg);
    root.style.setProperty('--ink', c.colors.ink);
    root.style.setProperty('--accent', c.colors.accent);
    root.dataset.culture = c.id;
    const total = 1 + first.layers.length + foods.length;
    let done = 0;
    const step = () => setProgress(++done / total);
    const minShow = sessionStorage.getItem('tv-intro') === '1' ? 0 : 700; // let the logo land
    Promise.all([preloadFood(first, step), ...foods.map((f) => loadFirst(thumbSources(f)).then(step)), wait(minShow)]).then(() => setPhase('intro'));
  }, []);

  /* ---------- opening sequence ---------- */
  useLayoutEffect(() => {
    if (phase !== 'intro' || !stage.current) return;
    const full = !reducedRef.current && sessionStorage.getItem('tv-intro') !== '1';
    const mobile = matchMedia(mobileQuery).matches;
    const tl = gsap.timeline({
      onComplete: () => {
        try {
          sessionStorage.setItem('tv-intro', '1');
        } catch {
          /* ignore */
        }
        introTl.current = null;
        setPhase('idle');
      },
    });
    if (!reducedRef.current) tl.timeScale(0.85);
    introTl.current = tl;
    const chromeAt = full ? 1.4 : 0.25;
    if (full) {
      tl.to('.intro-progress', { opacity: 0, duration: 0.3 }, 0)
        .fromTo('.intro-logo', { scale: 1 }, { scale: 1.06, duration: 1.2, ease: 'power1.inOut' }, 0)
        .fromTo('.intro', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(50% 0% 50% 0%)', duration: 0.85, ease: 'power3.inOut' }, 0.7)
        .add(stage.current.buildEnter({ intro: true }), 0.85);
    } else {
      tl.to('.intro', { autoAlpha: 0, duration: 0.35 }, 0).add(stage.current.buildEnter({}), 0.05);
    }
    tl.fromTo('.header', { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, chromeAt)
      .fromTo('.sidebar', mobile ? { yPercent: 110, xPercent: 0 } : { xPercent: -105, yPercent: 0 }, { xPercent: 0, yPercent: 0, duration: 0.9, ease: 'power3.out' }, chromeAt + 0.05)
      .fromTo('.menu-item', { opacity: 0, x: mobile ? 0 : -20 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out' }, chromeAt + 0.35)
      .fromTo('.rail, .footer', { opacity: 0 }, { opacity: 1, duration: 0.7 }, chromeAt + 0.3);
    return () => {
      tl.kill();
    };
  }, [phase]);

  const skipIntro = useCallback(() => {
    if (introTl.current) introTl.current.progress(1);
    else setPhase((p) => (p === 'loading' ? p : 'idle'));
  }, []);

  /* ---------- scene switching (latest request wins) ---------- */
  const selectFood = useCallback(async (id: string, img?: HTMLImageElement | null) => {
    const p = phaseRef.current;
    if (p === 'loading' || p === 'intro') return;
    if (id === sceneRef.current.id && p !== 'switching') return;
    const g = ++gen.current;
    const next = foods.find((f) => f.id === id);
    if (!next) return;
    setFocusId(null);
    setPhase('switching');
    const rect = img?.getBoundingClientRect() ?? null;
    const src = img?.currentSrc || img?.src || null;
    paintCulture(cultures[next.culture], wipe.current, rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null, reducedRef.current);
    await Promise.all([stage.current?.exit(), Promise.race([preloadFood(next), wait(2500)])]);
    if (g !== gen.current) return;
    pendingEnter.current = { rect, src, gen: g };
    setScene({ id, key: g });
  }, []);

  useLayoutEffect(() => {
    const p = pendingEnter.current;
    if (!p || !stage.current) return;
    pendingEnter.current = null;
    stage.current.enter(p).then(() => {
      if (p.gen === gen.current) setPhase('idle');
    });
  }, [scene.key]);

  const step = useCallback(
    (dir: 1 | -1) => {
      const i = foods.findIndex((f) => f.id === sceneRef.current.id);
      selectFood(foods[(i + dir + foods.length) % foods.length].id, null);
    },
    [selectFood],
  );

  // preload neighbours when idle
  useEffect(() => {
    if (phase !== 'idle') return;
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 400));
    ric(() => {
      const i = foods.findIndex((f) => f.id === sceneRef.current.id);
      [1, -1].forEach((d) => preloadFood(foods[(i + d + foods.length) % foods.length]));
    });
  }, [phase]);

  /* ---------- explode / collapse / focus ---------- */
  const explode = useCallback(async () => {
    if (phaseRef.current !== 'idle' || !stage.current) return;
    const g = ++gen.current;
    setPhase('exploding');
    await stage.current.explode();
    if (g === gen.current) setPhase('exploded');
  }, []);

  const collapse = useCallback(async () => {
    const p = phaseRef.current;
    if (!(p === 'exploded' || p === 'focused' || p === 'exploding') || !stage.current) return;
    const g = ++gen.current;
    setFocusId(null);
    setPhase('collapsing');
    await stage.current.collapse();
    if (g === gen.current) setPhase('idle');
  }, []);

  const focusIdRef = useRef(focusId);
  focusIdRef.current = focusId;
  const pick = useCallback((id: string, el: HTMLButtonElement) => {
    const p = phaseRef.current;
    if (p !== 'exploded' && p !== 'focused') return;
    lastPick.current = el;
    const toggleOff = p === 'focused' && focusIdRef.current === id;
    setFocusId(toggleOff ? null : id);
    setPhase(toggleOff ? 'exploded' : 'focused');
  }, []);
  const closeAbout = useCallback(() => setAboutOpen(false), []);
  const closeOrder = useCallback(() => setOrderOpen(false), []);

  const unfocus = useCallback(() => {
    if (phaseRef.current !== 'focused') return;
    setFocusId(null);
    setPhase('exploded');
    lastPick.current?.focus({ preventScroll: true });
  }, []);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (aboutOpen || orderOpen) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        if (phaseRef.current === 'intro') skipIntro();
        else if (phaseRef.current === 'focused') unfocus();
        else if (phaseRef.current === 'exploded') collapse();
      } else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [aboutOpen, orderOpen, collapse, unfocus, step, skipIntro]);

  const isExploded = phase === 'exploded' || phase === 'focused';
  const focusLayer = phase === 'focused' && focusId ? food.layers.find((l) => l.id === focusId) ?? null : null;
  const busy = phase === 'loading' || phase === 'intro';

  return (
    <div className={`app phase-${phase}${focusLayer ? ' has-panel' : ''}`}>
      <div className="backdrop" aria-hidden="true" />
      <div className="bg-wipe" ref={wipe} aria-hidden="true" />

      <FoodStage
        ref={stage}
        food={food}
        culture={culture}
        lang={lang}
        index={index}
        sceneKey={scene.key}
        phase={phase}
        focusId={focusId}
        reduced={reduced}
        t={t}
        onExplode={explode}
        onPick={pick}
      />

      <Header onTour={() => window.location.assign('./')} lang={lang} t={t} reduced={reduced} onLang={() => setLang((l) => (l === 'zh-TW' ? 'vi' : 'zh-TW'))} onAbout={() => setAboutOpen(true)} onReduce={toggleReduced} />

      <Sidebar foods={foods} cultures={cultures} order={data.cultureOrder} activeId={food.id} lang={lang} t={t} onSelect={selectFood} />

      <aside className="rail" aria-label="controls">
        <p className="rail-index" aria-live="polite">
          <span className="rail-cur">{String(index + 1).padStart(2, '0')}</span>
          <span className="rail-total">/ {String(foods.length).padStart(2, '0')}</span>
        </p>
        <div className="rail-nav">
          <button type="button" className="round" onClick={() => step(-1)} aria-label={t.prev} disabled={busy}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className="round" onClick={() => step(1)} aria-label={t.next} disabled={busy}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <button
          type="button"
          className={`rail-action${isExploded ? ' is-on' : ''}`}
          onClick={isExploded ? collapse : explode}
          disabled={!(phase === 'idle' || isExploded)}
          aria-pressed={isExploded}
        >
          <span className="rail-action-icon" aria-hidden="true" />
          {isExploded ? t.merge : t.explode}
        </button>
        <button type="button" className="rail-link" onClick={() => setOrderOpen(true)} disabled={busy}>
          {t.order}
        </button>
        {isExploded && !focusLayer && <p className="rail-tip">{t.pickIngredient}</p>}
      </aside>

      <IngredientPanel food={food} layer={focusLayer} lang={lang} t={t} onClose={unfocus} />

      <footer className="footer">
        <p>{t.hint}</p>
        <p className="footer-slogan">{t.slogan}</p>
      </footer>

      <Intro visible={phase === 'loading' || phase === 'intro'} progress={progress} t={t} onSkip={skipIntro} />
      <About open={aboutOpen} lang={lang} t={t} onClose={closeAbout} />
      <OrderDemo open={orderOpen} foods={foods} initialId={food.id} lang={lang} t={t} onClose={closeOrder} />
      <Cursor enabled={!reduced} />
    </div>
  );
}
