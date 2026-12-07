import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { thumbSources } from '../assets';
import { ABOUT, ORDER, type UIText } from '../i18n';
import type { Food, Lang } from '../types';
import { SmartImg } from './FoodLayer';

/* ---------- Loader + opening ---------- */
export function Intro({ progress, t, onSkip, visible }: { progress: number; t: UIText; onSkip: () => void; visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="intro" role="status" aria-live="polite">
      <div className="intro-logo" aria-label="食界">
        {['食', '界', '.'].map((c, i) => (
          <span className="mask" key={i}>
            <span className="ch">{c}</span>
          </span>
        ))}
      </div>
      <p className="intro-sub">TASTEVERSE</p>
      <p className="intro-slogan">{t.slogan}</p>
      <div className="intro-progress" aria-label={`${t.loading} ${Math.round(progress * 100)}%`}>
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
      <button type="button" className="intro-skip" onClick={onSkip}>
        {t.skip}
      </button>
    </div>
  );
}

/* ---------- shared dialog shell ---------- */
function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('button, [href], input')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      prev?.focus?.();
    };
  }, [open, onClose]);
  useEffect(() => {
    if (open && ref.current) gsap.fromTo(ref.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
  }, [open]);
  return ref;
}

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/* ---------- About / 創業理念 ---------- */
export function About({ open, lang, t, onClose }: { open: boolean; lang: Lang; t: UIText; onClose: () => void }) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  const a = ABOUT[lang];
  return (
    <div className="about" role="dialog" aria-modal="true" aria-labelledby="about-title" ref={ref}>
      <button type="button" className="about-close" onClick={onClose} aria-label={t.close}>
        <CloseIcon />
      </button>
      <div className="about-inner">
        <p className="about-kicker">{a.kicker}</p>
        <h2 id="about-title" className="about-title">
          {a.title}
        </h2>
        <p className="about-slogan">{t.slogan}</p>
        <p className="about-lead">{a.lead}</p>
        <div className="about-grid">
          {a.sections.map((s, i) => (
            <section key={s.h}>
              <span className="about-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
            </section>
          ))}
        </div>
        <div className="about-foot">
          <section>
            <h3>{a.team}</h3>
            <ul>
              {a.members.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <p className="about-note">{a.teamNote}</p>
          </section>
          <section>
            <h3>{a.credits}</h3>
            <ul>
              {a.creditItems.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ---------- Simulated order: choose → confirm → demo notice ---------- */
export function OrderDemo({ open, foods, initialId, lang, t, onClose }: { open: boolean; foods: Food[]; initialId: string; lang: Lang; t: UIText; onClose: () => void }) {
  const ref = useDialog(open, onClose);
  const [step, setStep] = useState<'choose' | 'confirm' | 'done'>('choose');
  const [pick, setPick] = useState(initialId);
  const [qty, setQty] = useState(1);
  useEffect(() => {
    if (open) {
      setStep('choose');
      setPick(initialId);
      setQty(1);
    }
  }, [open, initialId]);
  if (!open) return null;
  const o = ORDER[lang];
  const food = foods.find((f) => f.id === pick)!;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="order" role="dialog" aria-modal="true" aria-labelledby="order-title" ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="order-top">
          <h2 id="order-title">{step === 'done' ? o.doneTitle : step === 'confirm' ? o.confirmTitle : o.title}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t.close}>
            <CloseIcon />
          </button>
        </div>
        <ol className="order-steps" aria-hidden="true">
          {['choose', 'confirm', 'done'].map((s) => (
            <li key={s} className={s === step ? 'is-on' : ''} />
          ))}
        </ol>
        {step === 'choose' && (
          <>
            <p className="order-label">{o.choose}</p>
            <div className="order-list" role="radiogroup" aria-label={o.choose}>
              {foods.map((f) => (
                <button type="button" role="radio" aria-checked={f.id === pick} key={f.id} className={`order-opt${f.id === pick ? ' is-on' : ''}`} onClick={() => setPick(f.id)}>
                  <span className="order-thumb">
                    <SmartImg srcs={thumbSources(f)} alt="" />
                  </span>
                  <span>{f.name[lang]}</span>
                </button>
              ))}
            </div>
            <div className="order-qty">
              <span className="order-label">{o.qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−1">
                −
              </button>
              <output aria-live="polite">{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="+1">
                +
              </button>
            </div>
            <button type="button" className="btn-primary" onClick={() => setStep('confirm')}>
              {o.next}
            </button>
          </>
        )}
        {step === 'confirm' && (
          <>
            <p className="order-summary">
              {food.name[lang]} × {qty}
            </p>
            <p className="order-note">{o.confirmNote}</p>
            <div className="order-actions">
              <button type="button" className="btn-ghost" onClick={() => setStep('choose')}>
                {o.back}
              </button>
              <button type="button" className="btn-primary" onClick={() => setStep('done')}>
                {o.confirm}
              </button>
            </div>
          </>
        )}
        {step === 'done' && (
          <>
            <p className="order-badge">DEMO</p>
            <p className="order-summary">
              {food.name[lang]} × {qty}
            </p>
            <p className="order-note">{o.doneNote}</p>
            <button type="button" className="btn-primary" onClick={onClose}>
              {o.finish}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Desktop-only cursor ring (system cursor stays visible) ---------- */
export function Cursor({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || !matchMedia('(pointer: fine)').matches) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      xTo(e.clientX);
      yTo(e.clientY);
      const target = e.target as HTMLElement;
      el.classList.add('is-on');
      el.classList.toggle('is-hover', !!target.closest('button, a'));
      el.classList.toggle('is-off', !!target.closest('input, textarea, select'));
    };
    const leave = () => el.classList.remove('is-on');
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [enabled]);
  if (!enabled) return null;
  return <div className="cursor" ref={ref} aria-hidden="true" />;
}
