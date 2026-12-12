import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import manifest from '../data/foods.json';
import '../styles/tour.css';
import '../styles/journey.css';
import TasteMenu from './TasteMenu';
import type { MenuMode } from './TasteMenu';
import { TourLanguage, cartName, findCartDish, readTourLanguage, useTourLanguage } from '../tourLanguage';
import { IngredientDetail, IngredientTag } from './IngredientCallout';
import BrothStory from './BrothStory';
import StoryInterlude from './StoryInterlude';
import FieldNotes from './FieldNotes';
import TravelBook, { Bill, useStoredList, validLine } from './TravelBook';
import type { Draft, Line, Receipt } from './TravelBook';
import '../styles/travel.css';
import { dishes } from '../data/tasteMenu';

const base = import.meta.env.BASE_URL + 'assets/';
const editorial = base + 'editorial/';
const chapters = [
  { id: 'intro', number: '00', label: 'Khám phá' },
  { id: 'story-interlude', number: '01', label: 'Câu chuyện' },
  { id: 'menu', number: '02', label: 'Taste Lab' },
  { id: 'passport', number: '03', label: 'Taste DNA & Hộ chiếu' },
  { id: 'field-guide', number: '04', label: 'Cẩm nang ẩm thực' },
] as const;
const beef = manifest.foods.find(f => f.id === 'beef-noodles')!;
const ingredientLabels = [
  { title: 'Hành, Ngò & Ớt', at: .40, y: 10 },
  { title: 'Bắp bò & Gân hầm', at: .49, y: 27 },
  { title: 'Cải thìa & Dưa chua', at: .58, y: 45 },
  { title: 'Sợi mì kéo tay', at: .67, y: 65 },
  { title: 'Nước dùng Thảo mộc 24h', at: .76, y: 85 },
] as const;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => { n = clamp(n); return n * n * (3 - 2 * n); };
const currency = (value: number) => 'NT$' + value.toLocaleString('en-US');

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    minus: <path d="M5 12h14"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    sound: <><path d="M3 10h4l5-4v12l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></>,
    mute: <><path d="M3 10h4l5-4v12l-5-4H3zM16 10l5 5m0-5-5 5"/></>,
    scroll: <><rect x="8" y="3" width="8" height="13" rx="4"/><path d="M12 7v3m-3 9 3 3 3-3"/></>,
    check: <path d="m5 12 4 4 10-10"/>,
    arrow: <path d="M5 19 19 5M7 5h12v12"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function LayerStack({ progress, reduced }: { progress: number; reduced: boolean }) {
  const p = progress / 100;
  const settle = 1;
  const cross = smooth((p - .04) / .10) * settle;
  // Original transparent ingredients, individually framed to keep the entire
  // composition readable while the bowl, herbs, beef and noodles separate.
  const layout: Record<string, { from: number[]; to: number[]; start: number; end: number }> = {
    bowl:     { from: [50, 56, 53], to: [50, 79, 45], start: .05, end: .58 },
    broth:    { from: [50, 51, 42], to: [50, 58, 35], start: .48, end: .70 },
    noodles:  { from: [46, 49, 35], to: [50, 42, 31], start: .39, end: .58 },
    beef:     { from: [55, 47, 35], to: [39, 25, 27], start: .23, end: .45 },
    greens:   { from: [65, 45, 27], to: [65, 25, 21], start: .22, end: .45 },
    scallion: { from: [61, 48, 19], to: [60, 9, 15], start: .10, end: .27 },
    cilantro: { from: [42, 50, 14], to: [39, 9, 11], start: .10, end: .27 },
  };
  return <div className="tv-ingredient-canvas" aria-hidden="true">
    <div className="tv-stack-shadow" />
    <img className="tv-assembled" src={editorial + 'layers/complete.webp'} alt="" style={{ opacity: reduced ? 1 : 1 - cross, left: '50%', top: '53%', width: '55%' }} />
    {!reduced && beef.layers.map(layer => {
      const config = layout[layer.id];
      if (!config) return null;
      const amount = smooth((p - config.start) / (config.end - config.start)) * settle;
      const position = config.from.map((n, i) => (n + (config.to[i] - n) * amount) + '%');
      return <img key={layer.id} src={editorial + 'layers/' + layer.id + '.webp'} alt="" className="tv-ingredient-layer"
        style={{ left: position[0], top: position[1], width: position[2], opacity: cross, zIndex: layer.zIndex }} />;
    })}
  </div>;
}

function IngredientScene({ reduced }: { reduced: boolean }) {
  const { t } = useTourLanguage();
  const [focus, setFocus] = useState<number | null>(null);
  const lastTag = useRef<HTMLElement | null>(null);
  const scene = useRef<HTMLElement>(null);
  function closeDetail(restore = true) {
    setFocus(null);
    if (restore) lastTag.current?.focus({ preventScroll: true });
  }
  const pinned = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const atlases = useRef<(HTMLImageElement | undefined)[]>([]);
  const drawnFrame = useRef(-1);
  const displayed = useRef(0);
  const duration = useRef(0);
  const frame = useRef(0);
  const [progress, setProgress] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [ready, setReady] = useState(false);
  const [framesLoaded, setFramesLoaded] = useState(0);
  const videoPath = base + 'dishes/beef-noodle/scrub.mp4?v=3';
  const posterPath = base + 'dishes/beef-noodle/poster.webp';

  useEffect(() => {
    if (reduced) { setReady(false); setFramesLoaded(0); return; }
    let cancelled = false;
    // Pre-decoded sprite atlases (6 × 24 frames, 800×450) let the scrub draw a frame on a canvas
    // instead of seeking the MP4 on every scroll step — seeking is what makes scrubbing stutter.
    const load = async (index: number) => {
      if (cancelled || index >= 6) return;
      const image = new Image();
      image.src = base + 'dishes/beef-noodle/frames/atlas-' + index + '.webp';
      try {
        await image.decode();
        if (cancelled) return;
        atlases.current[index] = image;
        setFramesLoaded(n => n + 1);
      } catch { /* the MP4 remains the fallback */ }
      if (!cancelled) void load(index + 2);
    };
    // Start after the loader so the atlases don't compete with first paint; never later than 2.5s.
    let started = false;
    const start = () => { if (started) return; started = true; void load(0); void load(1); };
    window.addEventListener('tasteverse:loader-ready', start, { once: true });
    const fallback = window.setTimeout(start, 2500);
    return () => { cancelled = true; clearTimeout(fallback); window.removeEventListener('tasteverse:loader-ready', start); atlases.current = []; drawnFrame.current = -1; };
  }, [reduced]);

  useEffect(() => {
    const pin = pinned.current!;
    const q = <T extends Element>(selector: string) => pin.querySelector<T>(selector)!;
    const opening = q<HTMLElement>('.tv-video-intro');
    const dissection = q<HTMLElement>('.tv-video-dissection');
    const cue = q<HTMLButtonElement>('.tv-video-scroll-button');
    const meter = q<HTMLElement>('.tv-video-meter');
    const meterNumber = meter.querySelector('b')!;
    const meterBar = meter.querySelector<HTMLElement>('[role="progressbar"]')!;
    const next = q<HTMLElement>('.tv-video-next');
    const labels = Array.from(pin.querySelectorAll<HTMLElement>('.tv-video-labels li'));
    const frameBox = q<HTMLElement>('.tv-video-frame');
    if (reduced) {
      opening.inert = false;
      frameBox.classList.remove('tv-frame-ready');
      canvas.current?.style.removeProperty('opacity');
      for (const element of [opening, dissection, ...labels]) {
        element.style.removeProperty('opacity');
        element.style.removeProperty('transform');
      }
      drawnFrame.current = -1;
      return;
    }
    let lastTick = 0;
    // React state only drives the layered fallback when video cannot play.
    const fallbackActive = !video.current;
    let frameHeight = frameBox.clientHeight, lastPercent = -1, lastProgress = -1;
    const aria = (el: Element, hidden: boolean) => { const v = String(hidden); if (el.getAttribute('aria-hidden') !== v) el.setAttribute('aria-hidden', v); };
    const paint = (value: number) => {
      if (value === lastProgress) return;
      lastProgress = value;
      const intro = 1 - smooth((value - .21) / .23), detail = smooth((value - .28) / .24), motion = reduced ? 0 : 1;
      opening.style.opacity = String(intro);
      opening.style.transform = 'translate3d(0,' + (-24 * (1 - intro) * motion) + 'px,0)';
      dissection.style.opacity = String(detail);
      dissection.style.transform = 'translate3d(0,' + (24 * (1 - detail) * motion) + 'px,0)';
      opening.inert = intro < .5;
      aria(opening, intro < .5);
      aria(dissection, detail < .5);
      dissection.inert = detail < .5;
      if (cue.disabled !== (intro < .5)) cue.disabled = intro < .5;
      (meterBar.firstElementChild as HTMLElement).style.transform = 'scaleX(' + value + ')';
      const percent = Math.round(value * 100);
      if (percent !== lastPercent) { lastPercent = percent; meterNumber.textContent = percent + '%'; meterBar.setAttribute('aria-valuenow', String(percent)); }
      const nextVisible = smooth((value - .76) / .16);
      next.style.opacity = String(nextVisible);
      next.inert = nextVisible < .5;
      labels.forEach((el, index) => {
        const item = ingredientLabels[index], alpha = smooth((value - item.at + .025) / .14), rise = smooth((value - .25) / .29);
        const dy = ([56, 65, 72, 79, 85][index] - item.y) * (1 - rise) * frameHeight / 100;
        el.style.opacity = String(alpha);
        el.style.transform = 'translate3d(' + ((1 - alpha) * 14 * motion) + 'px,' + dy + 'px,0) translateY(-50%)';
        aria(el, alpha < .5);
        el.inert = alpha < .5;
      });
    };
    const update = (now: number) => {
      frame.current = 0;
      const dt = lastTick ? Math.min(160, now - lastTick) : 16.7;
      lastTick = now;
      if (!scene.current || !pinned.current) return;
      const rect = scene.current.getBoundingClientRect();
      // Offscreen and settled: nothing to paint.
      if (rect.bottom < 0 && displayed.current === 1) return;
      if (rect.top > window.innerHeight && displayed.current === 0) return;
      const travel = Math.max(1, scene.current.offsetHeight - pinned.current.offsetHeight);
      const raw = clamp(-rect.top / travel);
      // Smooth small wheel deltas while still catching up after a fast scroll or reverse.
      displayed.current += (raw - displayed.current) * (1 - Math.exp(-dt / (reduced ? 65 : 105)));
      if (Math.abs(raw - displayed.current) < .0004) displayed.current = raw;
      const p = displayed.current;
      paint(p);
      if (fallbackActive) setProgress(Math.round(p * 100) / 100);
      const player = video.current;
      // Continuous acceleration: no dead zone or abrupt slope change at a chapter boundary.
      const portion = Math.pow(p, 2.15);
      const originalFrame = Math.round(portion * 189);
      const index = originalFrame < 72 ? originalFrame : Math.min(131, 72 + Math.round((originalFrame - 72) / 2));
      const atlas = atlases.current[Math.floor(index / 24)];
      const sheet = canvas.current;
      if (sheet && atlas) {
        if (drawnFrame.current !== index) {
          const ctx = sheet.getContext('2d', { alpha: false });
          const slot = index % 24;
          if (ctx) {
            ctx.drawImage(atlas, slot % 4 * 800, Math.floor(slot / 4) * 450, 800, 450, 0, 0, 800, 450);
            drawnFrame.current = index;
            sheet.style.opacity = '1';
            sheet.parentElement?.classList.add('tv-frame-ready');
          }
        }
      } else {
        if (sheet) { sheet.style.opacity = '0'; sheet.parentElement?.classList.remove('tv-frame-ready'); }
        drawnFrame.current = -1;
        if (player && duration.current > 0 && Number.isFinite(duration.current)) {
          const time = portion * Math.max(0, duration.current - 1 / 24);
          if (!player.seeking && Math.abs(player.currentTime - time) >= .075) player.currentTime = time;
        }
      }
      if (Math.abs(displayed.current - raw) > .001) frame.current = requestAnimationFrame(update);
    };
    const schedule = () => { if (!frame.current) frame.current = requestAnimationFrame(update); };
    const seeked = () => schedule();
    const player = video.current;
    const metadata = () => {
      if (!player || !Number.isFinite(player.duration) || player.duration <= 0) return;
      duration.current = player.duration;
      schedule();
    };
    player?.addEventListener('loadedmetadata', metadata);
    player?.addEventListener('seeked', seeked);
    if (player && player.readyState >= 1) metadata();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = new ResizeObserver(() => { frameHeight = frameBox.clientHeight; lastProgress = -1; schedule(); });
    observer.observe(frameBox);
    schedule();
    return () => {
      cancelAnimationFrame(frame.current); frame.current = 0;
      observer.disconnect();
      player?.removeEventListener('loadedmetadata', metadata);
      player?.removeEventListener('seeked', seeked);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reduced, videoError, framesLoaded]);

  const openingOpacity = reduced ? 1 : 1 - smooth((progress - .24) / .15);
  const dissectOpacity = smooth((progress - .31) / .16);
  const split = clamp(progress / .66) * 100;
  return <section className="tv-video-opening" id="intro" ref={scene} onKeyDown={event => {
    if (event.key === 'Escape' && focus !== null) { event.stopPropagation(); closeDetail(); }
  }}>
    <div id="hero" className="tv-video-anchor" aria-hidden="true" />
    <div id="ingredients" className="tv-video-anchor tv-video-anchor-ingredients" aria-hidden="true" />
    <div className="tv-video-pin" ref={pinned} style={{ '--opening-opacity': openingOpacity, '--dissect-opacity': dissectOpacity, '--video-progress': progress } as CSSProperties}>
      <div className="tv-video-layout">
        <div className="tv-video-copy">
          <div className="tv-video-intro" aria-hidden={openingOpacity < .5}>
            <span className="tv-kicker"><i /> TAIWAN <span>台灣美食</span></span>
            <h1>{t("Hương vị")}<br /><em>{t("Đài Loan.")}</em></h1>
            <p>{t("Khám phá những món ăn mang theo câu chuyện, nghệ thuật và nhịp sống của một hòn đảo.")}</p>
            <button hidden={reduced} type="button" className="tv-scroll-cue tv-video-scroll-button" disabled={openingOpacity < .5} onClick={() => { if (!scene.current || !pinned.current) return; const start = window.scrollY + scene.current.getBoundingClientRect().top; const travel = scene.current.offsetHeight - pinned.current.offsetHeight; window.scrollTo({ top: start + travel * .52, behavior: reduced ? "instant" : "smooth" }); }}><Icon name="scroll" size={25} /><span>{t("Cuộn để trải nghiệm")}</span></button>
            <a className="tv-skip" href="#menu">{t('Đến Taste Lab')} ↗</a>
          </div>
          <div className="tv-video-dissection" inert={reduced} aria-hidden={dissectOpacity < .5}>
            <span className="tv-kicker"><i /> THE INGREDIENT UNIVERSE <span>食材世界</span></span>
            <h2>{t("TÁCH LỚP")}<br /><em>{t("HƯƠNG VỊ.")}</em></h2>
            <p>{t("Từng tầng nguyên liệu hòa quyện, tạo nên một tuyệt tác ẩm thực Đài Loan.")}</p>
            <div className="tv-video-meter"><span>{t("TIẾN ĐỘ KHÁM PHÁ")}</span><b>{Math.round(progress * 100)}%</b><div role="progressbar" aria-label={t("Tiến độ khám phá")} aria-valuenow={Math.round(progress * 100)}><i /></div></div>
            <a href="#story" className="tv-video-next" onClick={() => closeDetail(false)}>{t('Theo lớp nước dùng xuống bếp')} ↓</a>
          </div>
        </div>
        <div className="tv-video-visual">
          <div className="tv-video-frame">
            {reduced ? <img className="tv-video-poster" src={base + 'dishes/beef-noodle/exploded.webp'} alt="" /> : !videoError ? <>
              <img className="tv-video-poster" src={posterPath} alt="" style={{ opacity: ready ? 0 : 1 }} />
              <video ref={video} className="tv-video-media" src={videoPath} poster={posterPath} muted playsInline preload="auto" disablePictureInPicture
                aria-label={t("Video tô mì bò tách từng lớp nguyên liệu theo thao tác cuộn")} onLoadedData={() => setReady(true)} onError={() => setVideoError(true)} />
            </> : <LayerStack progress={split} reduced={false} />}
            <canvas ref={canvas} className="tv-video-scrub-canvas" width={800} height={450} aria-hidden="true" />
            <ol className="tv-video-labels" aria-label={t("Các tầng nguyên liệu")}>
              {ingredientLabels.map((label, index) =>
                <li key={label.title} inert={!reduced} aria-hidden={!reduced} style={{ '--label-y': label.y + '%', '--label-opacity': reduced ? 1 : 0 } as CSSProperties}>
                  <span className="tv-video-leader" aria-hidden="true"><i /></span>
                  <IngredientTag label={label.title} expanded={focus === index} onClick={() => {
                    lastTag.current = document.activeElement as HTMLElement;
                    setFocus(index);
                  }} />
                </li>
              )}
            </ol>
          </div>
          {focus !== null && <IngredientDetail dishId="beef-noodle" index={focus} label={ingredientLabels[focus].title} close={() => closeDetail()}>
            {focus === 4 && <a href="#story" onClick={() => closeDetail(false)}>{t('Theo lớp nước dùng xuống bếp')} ↓</a>}
          </IngredientDetail>}
          <span className="tv-video-caption"  aria-hidden="true">紅燒牛肉麵 <i /> BRAISED BEEF NOODLES</span>
        </div>
      </div>
      <div className="tv-video-footer"><span>BEYOND TASTE. BEYOND REALITY.</span><span>01 — 05 &nbsp; / &nbsp; INGREDIENTS</span></div>
    </div>
  </section>;
}

const loadingFood = [
  ...['complete','beef','egg','greens','noodles','cilantro','scallion','beef-tendon'].map(x => editorial + 'layers/' + x + '.webp'),
  ...['dumplings','steamer'].map(x => base + 'foods/xiaolongbao/parts/' + x + '.webp'),
  ...['pork','rice','egg','pickle'].map(x => base + 'dishes/lu-rou-fan/ingredients/' + x + '.webp'),
];
const foodRain = Array.from({length: 72}, (_, i) => {
  const col = i % 9, row = Math.floor(i / 9);
  const jitter = ((i * 37 % 17) - 8) / 3;
  return { icon: loadingFood[(i * 7 + row) % loadingFood.length],
    x: (col + .5) * 100 / 9 + jitter, y: (7 - row + .5) * 100 / 8,
    turn: ((i * 29) % 61) - 30, at: i / 72 * .74 };
});

function TasteLoader({ reduced }: { reduced: boolean }) {
  const { t } = useTourLanguage();
  const initialReduced = useRef(reduced);
  const [percent, setPercent] = useState(1);
  const [finished, setFinished] = useState(false);
  const [hidden, setHidden] = useState(false);
  const rain = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let frame = 0, exit = 0, cancelled = false;
    const start = performance.now();
    const reduced = initialReduced.current;
    const minimum = reduced ? 100 : 800;
    const canvas = rain.current;
    const ctx = canvas?.getContext('2d', {alpha:true});
    const photos = new Map<string, HTMLImageElement>();
    if (!reduced) for (const url of loadingFood) { const img = new Image(); img.fetchPriority = 'low'; img.src = url; photos.set(url,img); }
    const sprites = new Map<string, HTMLCanvasElement>();
    let canvasW=0, canvasH=0, dpr=1;
    let shownPercent=1;
    const bodies = foodRain.map((food, i) => ({
      x: 0, y: 0, vx: ((i * 53 % 121) - 60), vy: 0,
      angle: food.turn * .55, spin: ((i * 37 % 25) - 12), r: 0, active: false,
    }));
    let lastTick = start, completed = false;
    function simulate(p: number, dt: number) {
      if (!rain.current) return;
      const w = window.innerWidth, h = window.innerHeight;
      if (!ctx || !canvas) return;
      if(canvasW!==w || canvasH!==h) {
        canvasW=w;canvasH=h;dpr=Math.min(1.25,window.devicePixelRatio||1);
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);sprites.clear();
      }
      const size = Math.max(44, Math.min(172, Math.sqrt(w * h / bodies.length) * 1.18));
      const gravity = h * .93;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.r = size * (.39 + (i % 4) * .022);
        if (!b.active && p >= foodRain[i].at) {
          b.active = true;
          b.x = Math.max(b.r, Math.min(w-b.r, foodRain[i].x*w/100));
          b.y = -size * .64 - (i % 3) * 14;
          b.vy = 35 + (i % 5) * 17;
        }
      }
      const steps = Math.max(1, Math.min(2,Math.ceil(dt / .018)));
      for (let step = 0; step < steps; step++) {
        const d = dt / steps;
        for (const b of bodies) {
          if (!b.active) continue;
          b.vy += gravity*d;
          b.x += b.vx*d; b.y += b.vy*d; b.angle += b.spin*d;
          b.vx *= .999; b.spin *= .985;
        }
        // Soft circular proxies intentionally allow the irregular photo edges to
        // overlap briefly, then resolve with a damped impulse and a little spin.
        for (let k = 0; k < 2; k++) {
          for (let i = 0; i < bodies.length; i++) {
            const a = bodies[i]; if (!a.active) continue;
            for (let j = i+1; j < bodies.length; j++) {
              const b = bodies[j]; if (!b.active) continue;
              const dx=b.x-a.x,dy=b.y-a.y, target=(a.r+b.r)*.90;
              const squared=dx*dx+dy*dy;
              if (squared >= target*target) continue;
              const dist=Math.sqrt(squared), nx=dist>.01?dx/dist:1, ny=dist>.01?dy/dist:0;
              const correction=(target-dist)*.39;
              a.x-=nx*correction;a.y-=ny*correction;b.x+=nx*correction;b.y+=ny*correction;
              const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
              if (relative<0) {
                const impulse=-relative*.72;
                a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
                const tangent=(b.vx-a.vx)*-ny+(b.vy-a.vy)*nx;
                a.spin=Math.max(-24,Math.min(24,a.spin+Math.max(-6,Math.min(6,tangent*.018))));
                b.spin=Math.max(-24,Math.min(24,b.spin-Math.max(-6,Math.min(6,tangent*.018))));
              }
            }
          }
          for (const b of bodies) {
            if (!b.active) continue;
            if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.58;}
            if(b.x>w-b.r){b.x=w-b.r;b.vx=-Math.abs(b.vx)*.58;}
            if(b.y>h-b.r){b.y=h-b.r;b.vy=b.vy>36?-b.vy*.46:0;b.vx*=.88;b.spin*=.85;}
          }
        }
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const spriteSize=Math.ceil(size*dpr);
      for (let i=0;i<bodies.length;i++) {
        const b=bodies[i];if(!b.active||b.y < -size || b.y > h+size) continue;
        const url=foodRain[i].icon, img=photos.get(url);
        if(!img?.complete || !img.naturalWidth) continue;
        let sprite=sprites.get(url);
        if(!sprite) {
          sprite=document.createElement('canvas');sprite.width=sprite.height=spriteSize;
          const brush=sprite.getContext('2d');
          const scale=Math.min(spriteSize/img.naturalWidth,spriteSize/img.naturalHeight);
          const sw=img.naturalWidth*scale,sh=img.naturalHeight*scale;
          brush?.drawImage(img,(spriteSize-sw)/2,(spriteSize-sh)/2,sw,sh);sprites.set(url,sprite);
        }
        const angle=b.angle*Math.PI/180, c=Math.cos(angle)*dpr, n=Math.sin(angle)*dpr;
        ctx.setTransform(c,n,-n,c,b.x*dpr,b.y*dpr);
        ctx.drawImage(sprite,-size/2,-size/2,size,size);
      }
    }
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      const ready = document.readyState === 'complete' && document.fonts.status === 'loaded';
      const raw = Math.min(1, elapsed / minimum);
      const p = ready || elapsed > 3000 ? raw : Math.min(raw, .94);
      if (!reduced) simulate(p, Math.min(.04, Math.max(.001, (now-lastTick)/1000))); lastTick=now;
      const percentage=Math.max(1,Math.floor(p*100)); if(percentage!==shownPercent){shownPercent=percentage;setPercent(percentage);}
      if (p === 1 && !completed) {
        completed = true;
        setFinished(true);
        exit = window.setTimeout(() => {setHidden(true); window.dispatchEvent(new Event("tasteverse:loader-ready"));}, reduced ? 0 : 550);
      }
      if (!completed) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelled = true; cancelAnimationFrame(frame); clearTimeout(exit); };
  }, []);
  if (hidden) return null;
  return <div className={'tv-loader' + (finished ? ' tv-loader-done' : '')} role="status" aria-label={finished ? t("TasteVerse đã sẵn sàng") : t("Đang tải TasteVerse")}>
    <canvas ref={rain} className="tv-loader-rain tv-loader-canvas" aria-hidden="true" />
    <div className="tv-loader-number" role="progressbar" aria-label={t("Tiến độ tải")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      {percent}<small>%</small>
    </div>
  </div>;
}

export default function TaiwanTour() {
  const [lang, setLang] = useState(readTourLanguage);
  useEffect(() => {
    document.documentElement.lang = lang === 'vi' ? 'vi' : 'zh-Hant';
    try { localStorage.setItem('tv-lang', lang); } catch {}
  }, [lang]);
  return <TourLanguage.Provider value={lang}><Tour setLang={setLang} /></TourLanguage.Provider>;
}

function Tour({ setLang }: { setLang: (lang: 'vi' | 'zh-TW') => void }) {
  const { lang, t } = useTourLanguage();
  const [selected, setSelected] = useState(dishes[0].id);
  const [active, setActive] = useState('intro');
  const [menuMode, setMenuMode] = useState<MenuMode>(() => location.hash === '#builder' ? 'builder' : 'detail');
  const [sound, soundOn] = useState(false);
  const [cart,setCart] = useStoredList<Line>('tv-tour-cart',validLine);
  const [saved,setSaved] = useStoredList<Line>('tv-favorites', x=>validLine(x) && !!x.draft && dishes.some(d=>d.id===x.dish));
  const [receipts,setReceipts] = useStoredList<Receipt>('tv-receipts', x=>!!x && Number.isFinite(x.time) && Array.isArray(x.lines) && x.lines.every(validLine));
  // Keep order stamps after their receipts age out of the 30-order history.
  const [orderStamps, setOrderStamps] = useStoredList<string>('tv-order-stamps', id => dishes.some(d => d.id === id));
  const orderedDishes = new Set(orderStamps);
  for (const receipt of receipts) {
    for (const line of receipt.lines) {
      const dish = findCartDish(line.name, line.dish);
      if (dish) orderedDishes.add(dish.id);
    }
  }
  const [bill,setBill] = useState<Receipt|null>(null);
  const [undo,setUndo] = useState<Line[]|null>(null);
  const [drafts,setDrafts] = useState<Record<string,Draft>>({});
  const [editing,setEditing] = useState<Line|null>(null);
  function favorite(line:Line) {
    setSaved(old=>old.some(x=>x.name===line.name) ? old.filter(x=>x.name!==line.name) : [line,...old]);
  }
  const [reduced, setReduced] = useState(() => {
    try { return localStorage.getItem('tv-motion') === 'reduced'; } catch { return false; }
  });
  const motionAnchor = useRef<{section: HTMLElement; offset: number} | null>(null);
  function toggleMotion() {
    // Pinned chapters change height when videos are disabled. Keep the current section in view.
    const sections = site.current?.querySelectorAll<HTMLElement>('main > [id], footer');
    const section = Array.from(sections ?? []).find(el => el.getBoundingClientRect().bottom > innerHeight * .35);
    if (section) motionAnchor.current = {section, offset: section.getBoundingClientRect().top};
    setReduced(value => !value);
  }
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('tv-motion-reduced', reduced);
    const anchor = motionAnchor.current;
    if (anchor) {
      const rect = anchor.section.getBoundingClientRect();
      const offset = Math.max(anchor.offset, Math.min(0, innerHeight - rect.height));
      window.scrollBy({ top: rect.top - offset, behavior: 'instant' });
      motionAnchor.current = null;
    }
    return () => document.documentElement.classList.remove('tv-motion-reduced');
  }, [reduced]);
  useEffect(() => {
    try { localStorage.setItem('tv-motion', reduced ? 'reduced' : 'full'); } catch {}
  }, [reduced]);
  const [toast, setToast] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const cartDialog = useRef<HTMLDialogElement>(null);
  const cartTrigger = useRef<HTMLButtonElement>(null);
  const cartFeedback = useRef<Animation | null>(null);
  const timer = useRef<number>(0);
  const site = useRef<HTMLDivElement>(null);
  const player = useRef<AudioContext | null>(null);
  const count = cart.reduce((s, x) => s + x.qty, 0);
  const total = cart.reduce((s, x) => s + x.qty * x.unit, 0);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });

  useEffect(() => {
    document.documentElement.classList.add('tv-document');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#100f0d');
    const sections = chapters.map(({ id }) => document.getElementById(id)).filter((x): x is HTMLElement => !!x);
    const scrollReveals = Array.from(site.current?.querySelectorAll<HTMLElement>("[data-scroll-reveal]") || []);
    let frame = 0, lastTick = 0, layoutDirty = true, activeId = '';
    // Layout is read only when it changes (resize / content size), never per scroll frame.
    let tops: number[] = [], sectionTops: number[] = [], maxScroll = 1;
    const docTop = (el: HTMLElement) => { let top = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop; return top; };
    const shown = scrollReveals.map(() => -1);
    const written = scrollReveals.map(() => '');
    let pageBar: HTMLElement | null = null, heroPhoto: HTMLElement | null = null;
    const readLayout = () => {
      layoutDirty = false;
      tops = scrollReveals.map(docTop);
      sectionTops = sections.map(docTop);
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      pageBar = site.current?.querySelector<HTMLElement>('.tv-page-progress') ?? null;
      heroPhoto = site.current?.querySelector<HTMLElement>('.tv-hero-photo') ?? null;
    };
    const measure = (now: number) => {
      frame = 0;
      if (layoutDirty) readLayout();
      const dt = lastTick ? Math.min(100, now - lastTick) : 16.7;
      lastTick = now;
      const y = window.scrollY, vh = window.innerHeight;
      let current = sections[0];
      sections.forEach((section, i) => { if (sectionTops[i] - y <= vh * .43) current = section; });
      const id = current?.id === 'story-interlude' ? 'story' : current?.id || 'intro';
      if (id !== activeId) { activeId = id; setActive(id); }
      // Each reveal eases toward its scroll target, so wheel ticks glide instead of stepping.
      const ease = site.current?.classList.contains('tv-reduced') ? 1 : 1 - Math.exp(-dt / 85);
      let moving = false;
      scrollReveals.forEach((el, i) => {
        if (el.hidden) return;
        const kind = el.dataset.scrollReveal; const start = kind === "title" ? .98 : kind === "left" ? .94 : .89;
        const target = smooth((vh * start - (tops[i] - y)) / (vh * (kind === "title" ? .52 : .55)));
        let value = shown[i] < 0 ? target : shown[i] + (target - shown[i]) * ease;
        if (Math.abs(target - value) < .002) value = target; else moving = true;
        shown[i] = value;
        const text = value.toFixed(3);
        if (text !== written[i]) { written[i] = text; el.style.setProperty('--scroll-reveal', text); }
      });
      // Write progress only where it is used; a custom property on the site root would restyle the whole page.
      if (pageBar) pageBar.style.transform = 'scaleX(' + clamp(y / maxScroll) + ')';
      if (heroPhoto) heroPhoto.style.transform = 'translate3d(0,' + clamp(y / Math.max(1, vh)) * 13 + '%,0)';
      if (moving) frame = requestAnimationFrame(measure); else lastTick = 0;
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const relayout = () => { layoutDirty = true; scroll(); };
    const layoutObserver = new ResizeObserver(relayout);
    if (site.current) layoutObserver.observe(site.current);
    const reveal = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('tv-visible'); reveal.unobserve(e.target); }
    }, { threshold: .12 });
    site.current?.querySelectorAll('[data-reveal]').forEach(el => reveal.observe(el));
    const anchor = location.hash.slice(1);
    if (anchor === 'story' || chapters.some(({ id }) => id === anchor)) {
      document.getElementById(anchor)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    measure(performance.now());
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', relayout);
    return () => {
      layoutObserver.disconnect();
      document.documentElement.classList.remove('tv-document');
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', relayout);
      cancelAnimationFrame(frame);
      clearTimeout(timer.current);
      reveal.disconnect();
    };
  }, []);



  useEffect(() => {
    if (active !== 'story' || !sound) {
      if (sound && active !== 'story') soundOn(false);
      return;
    }
    const ctx = player.current;
    if (!ctx) return;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < samples.length; i++) {
      v = .96 * v + .04 * (2 * Math.random() - 1);
      samples[i] = v * (.64 + .36 * Math.sin(i / 6900) ** 2);
    }
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = buf; src.loop = true; gain.gain.value = .18;
    src.connect(gain).connect(ctx.destination); src.start();
    const vis = () => { if (document.hidden) soundOn(false); };
    document.addEventListener('visibilitychange', vis);
    return () => { src.stop(); src.disconnect(); gain.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [sound, active]);

  useEffect(() => () => { if (player.current) void player.current.close(); }, []);
  const toggleSound = () => {
    if (sound) { soundOn(false); return; }
    try { if (!player.current) player.current = new AudioContext(); void player.current.resume(); soundOn(true); } catch { soundOn(false); }
  };

  function animateCart() {
    cartFeedback.current?.cancel();
    cartFeedback.current = cartTrigger.current?.animate(
      reduced ? [{ backgroundColor: '#38261d' }, { backgroundColor: 'transparent' }]
        : [{ backgroundColor: '#533122', transform: 'scale(1.045)' }, { backgroundColor: 'transparent', transform: 'scale(1)' }],
      { duration: 320, easing: 'ease-out' },
    ) ?? null;
  }

  function visit(id:string, draft?:Draft, line?:Line) {
    closeCart();
    setEditing(line ?? null);
    setToast('');
    if (draft) setDrafts(old=>({...old,[id]:draft}));
    setSelected(id);
    setMenuMode(draft?'builder':'detail');
    history.replaceState(null,'','#menu');
    requestAnimationFrame(()=>{
      const menu=document.getElementById('menu');
      menu?.scrollIntoView({behavior:'instant'});
      if (!draft) menu?.focus({preventScroll:true});
      else {
        const drawer=menu?.querySelector<HTMLElement>('.lab-drawer-body');
        if(drawer) drawer.scrollTop=0;
        menu?.querySelector<HTMLButtonElement>('.lab-drawer-heading button')?.focus({preventScroll:true});
      }
    });
  }

  function add(name: string, unit: number, dishId: string, draft?:Draft) {
    const canonical = cartName(name, value => value, dishId);
    const matches = (line: Line) => cartName(line.name, value => value, line.dish) === canonical && line.unit === unit && (!line.dish || line.dish === dishId);
    const edited = draft && editing?.dish===dishId ? editing : null;
    const qty = edited?.qty ?? 1;
    animateCart();
    setUndo(null);
    setCart(old => {
      const rest=old.filter(x=>x!==edited);
      const next={name:canonical, dish:dishId, draft, unit, qty};
      if (rest.some(matches)) return rest.map(x=>matches(x)?{...next,qty:Math.min(99,x.qty+qty)}:x);
      if (edited) return old.map(x=>x===edited?next:x);
      return [...old,next];
    });
    setBill(null);
    setEditing(null);
    if (edited) { setMenuMode('detail'); openCart(); return; }
    setToast('Đã thêm món vào giỏ');
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 2800);
  }

  function openCart() {
    setEditing(null);
    setBill(null);
    setToast('');
    cartDialog.current?.showModal();
    setCartOpen(true);
  }

  function closeCart() {
    cartDialog.current?.close();
  }

  function browseMenu() {
    closeCart();
    setMenuMode('detail');
    requestAnimationFrame(() => go('menu'));
  }

  useEffect(() => {
    const handleCartHash = () => {
      if (location.hash === '#cart') {
        history.replaceState(null, '', location.pathname + location.search);
        openCart();
      }
    };
    handleCartHash();
    window.addEventListener('hashchange', handleCartHash);
    return () => window.removeEventListener('hashchange', handleCartHash);
  }, []);

  function checkout() {
    if (!cart.length) return;
    const receipt={time:Date.now(),lines:cart};
    for (const line of receipt.lines) {
      const dish = findCartDish(line.name, line.dish);
      if (dish) orderedDishes.add(dish.id);
    }
    setOrderStamps([...orderedDishes]);
    setReceipts(old=>[receipt,...old].slice(0,30));
    setBill(receipt);
    setUndo(null);
    setCart([]);
  }

  function changeQuantity(index: number, delta: number) {
    setUndo(cart[index].qty+delta<=0 ? cart : null);
    animateCart();
    setCart(items => items.map((x, i) => i === index ? { ...x, qty: Math.min(99, x.qty + delta) } : x).filter(x => x.qty > 0));
  }

  function openBuilder() {
    setEditing(null);
    setSelected('beef-noodle');
    setMenuMode('builder');
    go('menu');
  }

  const chapter = chapters.find(({ id }) => id === (active === 'story' ? 'story-interlude' : active)) ?? chapters[0];

  return <div className={'tv-site' + (reduced ? ' tv-reduced' : '')} ref={site} data-active={active}>
    <TasteLoader reduced={reduced} />
    <header className="tv-header">
      <a className="tv-brand" href="#intro" aria-label={t("TasteVerse - trang đầu")}><span>tasteverse<span>.</span><small>食界</small></span></a>
      <button type="button" className="tv-chapter-toggle" popoverTarget="tv-chapter-menu"
        aria-label={t('Điều hướng chính') + ' — ' + t(chapter.label)}>
        <span>{chapter.number} / {t(chapter.label)}</span><span aria-hidden="true">⌄</span>
      </button>
      <nav id="tv-chapter-menu" popover="auto" aria-label={t('Điều hướng chính')}>
        {chapters.map(({ id, label, number }) => <a key={id} href={'#' + id}
          aria-current={chapter.id === id ? 'location' : undefined}
          onClick={event => event.currentTarget.closest('nav')?.hidePopover()}>
          <span>{number} / </span>{t(label)}
        </a>)}
      </nav>
      <div className="tv-header-actions">
        <button className="tv-language" type="button" aria-label={t('Chuyển ngôn ngữ')} onClick={() => {
          const next = lang === 'vi' ? 'zh-TW' : 'vi';
          const url = new URL(location.href);
          url.searchParams.set('lang', next === 'vi' ? 'vi' : 'zh-Hant');
          history.replaceState(null, '', url);
          setLang(next);
        }}><span lang="vi" className={lang === 'vi' ? 'active' : undefined}>VI</span><span aria-hidden="true"> / </span><span lang="zh-Hant" className={lang === 'zh-TW' ? 'active' : undefined}>繁體</span></button>
        <button type="button" className="tv-motion-toggle" aria-pressed={reduced}
          aria-label={t('Giảm hiệu ứng')} title={t(reduced ? 'Bật lại đầy đủ hiệu ứng' : 'Giảm hiệu ứng cho máy yếu')}
          onClick={toggleMotion}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 18a10 10 0 1 1 18 0M5 14h1m6-7v1m6 6h1"/>
            <path d={reduced ? 'M12 16 7 10' : 'M12 16 17 9'}/>
            <circle cx="12" cy="16" r="1.5" fill="currentColor"/>
          </svg>
          <span>{t(reduced ? 'Đang giảm hiệu ứng' : 'Giảm hiệu ứng')}</span>
        </button>
        <button ref={cartTrigger} className="tv-cart-link" type="button" aria-haspopup="dialog" aria-expanded={cartOpen} aria-controls="cart" onClick={openCart}
          aria-label={t('Giỏ món, ') + count + t(' món') + ', ' + currency(total)}><Icon name="bag" /><span>{t('Giỏ món')}</span><b>{count}</b><strong>{currency(total)}</strong></button>
      </div>
      <div className="tv-page-progress" />
    </header>

    <main>
      <IngredientScene reduced={reduced} />
      <StoryInterlude reduced={reduced} />
      <BrothStory reduced={reduced} openBuilder={openBuilder} audio={
        <button type="button" className="tv-film-audio" aria-pressed={sound} onClick={toggleSound}>
          <Icon name={sound ? 'sound' : 'mute'} />{t(sound ? 'Tắt âm thanh bếp' : 'Nghe âm thanh bếp')}
        </button>
      } />
      <TasteMenu selected={selected} setSelected={id=>{if(id!==selected) setEditing(null); setSelected(id);}} mode={menuMode}
        setMode={mode=>{if(mode==='detail') setEditing(null); setMenuMode(mode);}}
        drafts={drafts} setDrafts={setDrafts} book={{editing:!!editing,saved,favorite}}
        onAdd={add} reduced={reduced} onDraftChange={animateCart} />
      <TravelBook stamps={orderedDishes} visit={visit} saved={saved} remove={i=>setSaved(old=>old.filter((_,j)=>i!==j))} history={receipts}/>
      <div id="field-guide"><FieldNotes /></div>
    </main>
    <footer id="outro" className="tv-site-footer">
      <span>{t('Cảm ơn bạn đã cùng TasteVerse khám phá Đài Loan.')}</span>
      <a href="#intro">{t('Trở về đầu trang')} ↑</a>
    </footer>
    <dialog id="cart" ref={cartDialog} className="tv-cart-dialog" aria-labelledby="tv-cart-title"
      onClose={() => { setCartOpen(false); cartTrigger.current?.focus({preventScroll:true}); }}
      onClick={e => { if (e.target === e.currentTarget) closeCart(); }}>
      <div className="tv-cart-panel">
        <div className="tv-cart-panel-head">
          <div><span className="tv-kicker">{bill?'TASTEVERSE · 食界':'YOUR SELECTION · 購物車'}</span><h2 id="tv-cart-title">{bill?t('Đã đặt món thử!'):<>{t("Giỏ món")}<small>{count}</small></>}</h2></div>
          <button className="tv-cart-close" aria-label={t("Đóng giỏ món")} onClick={closeCart} autoFocus><Icon name="close" size={22}/></button>
        </div>
        {undo && <button className="book-link tv-undo" onClick={()=>{setCart(undo);setUndo(null);}}>↶ {t('Hoàn tác xóa món')}</button>}
        {bill ? <div className="tv-cart-items"><Bill bill={bill}/><button className="tv-primary" onClick={browseMenu}>{t('Tiếp tục khám phá')}</button></div> : cart.length === 0 ?
          <div className="tv-empty"><Icon name="bag" size={34} /><h3>{t("Giỏ món đang trống")}</h3><p>{t("Thêm một món bạn yêu thích để bắt đầu.")}</p><button className="tv-primary" onClick={browseMenu}>{t("Khám phá thực đơn")}</button></div> :
          <><div className="tv-cart-items">{cart.map((x, i) => <div className="tv-row" key={x.dish + ':' + x.name + ':' + x.unit}>
            <img src={editorial + (x.dish || 'beef-noodle') + '.webp'} alt="" />
            <div className="tv-row-name"><strong>{cartName(x.name, t, x.dish)}</strong><small>{currency(x.unit)}</small>
              {x.draft && x.dish && <button className="book-link" onClick={()=>visit(x.dish!,x.draft,x)}>{t('Sửa món')}</button>}</div>
            <div className="tv-quantity"><button aria-label={t("Giảm số lượng")} onClick={() => changeQuantity(i, -1)}><Icon name="minus" size={15} /></button><span>{x.qty}</span><button aria-label={t("Tăng số lượng")} onClick={() => changeQuantity(i, 1)}><Icon name="plus" size={15} /></button></div>
            <b>{currency(x.unit * x.qty)}</b><button className="tv-remove" aria-label={t("Xóa ") + cartName(x.name, t, x.dish)} onClick={() => changeQuantity(i,-x.qty)}><Icon name="close" size={18} /></button>
          </div>)}</div>
          <div className="tv-cart-panel-foot"><div className="tv-order-total"><span>{t("Tổng tiền")}</span><strong aria-live="polite">{currency(total)}</strong></div><button className="tv-primary tv-order-button" onClick={checkout}>{t("Đặt món thử")}</button><button className="tv-cart-continue" onClick={closeCart}>{t("Tiếp tục chọn món")}</button></div></>}
      </div>
    </dialog>
    {toast && <div className="tv-toast" role="status"><span><Icon name="check" size={20} /></span>{t(toast)}
      <button type="button" onClick={openCart}>{t("Xem giỏ")}</button></div>}
  </div>;
}

