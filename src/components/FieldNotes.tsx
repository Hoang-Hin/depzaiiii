import { useEffect, useRef } from 'react';
import { useTourLanguage } from '../tourLanguage';

export default function FieldNotes() {
  const { lang } = useTourLanguage();
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const path = import.meta.env.BASE_URL + (lang === 'vi' ? 'field-notes.js' : 'field-notes.zh-Hant.js');
    async function mount() {
      const module = await import(/* @vite-ignore */ new URL(path, document.baseURI).href);
      if (cancelled || !container) return;
      cleanup = module.mountFieldNotes(container);
      if (/^#field-(notes|library|map|quiz)$/.test(location.hash)) {
        document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });
      }
    }
    void mount().catch(console.error);
    return () => {
      cancelled = true;
      cleanup?.();
      container.replaceChildren();
    };
  }, [lang]);

  return <div ref={host} />;
}
