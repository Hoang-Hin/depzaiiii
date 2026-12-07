import type { Food } from './types';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const join = (dir: string, file: string) => `${BASE}/${dir.replace(/^\/|\/$/g, '')}/${file}`;
const placeholderOf = (file: string) => `placeholder/${file.replace(/\.[a-z0-9]+$/i, '.svg')}`;

/** Ordered candidate URLs for one asset file of a dish (real file first, then generated placeholder). */
export function sources(food: Food, file: string): string[] {
  const ph = join(food.assetBase, placeholderOf(file));
  return food.assetMode === 'placeholder' ? [ph] : [join(food.assetBase, file), ph];
}

export function thumbSources(food: Food): string[] {
  return [...sources(food, food.thumbnail), ...sources(food, food.complete)];
}

/** key -> resolved URL (or null when every candidate failed). */
export const resolved = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

function loadImg(src: string): Promise<boolean> {
  return new Promise((res) => {
    const img = new Image();
    let done = false;
    const fin = (ok: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      res(ok);
    };
    const timer = setTimeout(() => fin(false), 8000);
    img.onload = () => (img.decode ? img.decode().then(() => fin(true), () => fin(true)) : fin(true));
    img.onerror = () => fin(false);
    img.src = src;
  });
}

export function loadFirst(srcs: string[]): Promise<string | null> {
  const key = srcs.join('|');
  let p = inflight.get(key);
  if (!p) {
    p = (async () => {
      for (const s of srcs) if (await loadImg(s)) return s;
      return null;
    })().then((v) => {
      resolved.set(key, v);
      return v;
    });
    inflight.set(key, p);
  }
  return p;
}

export function preloadFood(food: Food, onStep?: () => void): Promise<void> {
  const files = [food.complete, ...food.layers.map((l) => l.file)];
  return Promise.all(files.map((f) => loadFirst(sources(food, f)).then(() => onStep?.()))).then(() => undefined);
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
