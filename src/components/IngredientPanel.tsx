import { useEffect, useRef } from 'react';
import type { Food, Lang, Layer } from '../types';
import type { UIText } from '../i18n';

interface Props {
  food: Food;
  layer: Layer | null;
  lang: Lang;
  t: UIText;
  onClose: () => void;
}

export default function IngredientPanel({ food, layer: current, lang, t, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = !!current;
  // keep last content while the panel slides out
  const last = useRef<{ layer: Layer; food: Food } | null>(null);
  if (current) last.current = { layer: current, food };
  const layer = current ?? last.current?.layer ?? null;
  if (!current && last.current) food = last.current.food;
  useEffect(() => {
    if (open) closeRef.current?.focus({ preventScroll: true });
  }, [open, current?.id]);
  const other: Lang = lang === 'vi' ? 'zh-TW' : 'vi';

  return (
    <aside className={`panel${open ? ' is-open' : ''}`} aria-hidden={!open} aria-labelledby="panel-title" role="region" inert={!open}>
      {layer && (
        <div className="panel-inner" key={layer.id}>
          <div className="panel-top">
            <p className="panel-kicker">{food.name[lang]}</p>
            <button ref={closeRef} type="button" className="panel-close" onClick={onClose} aria-label={t.close}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <h2 id="panel-title" className="panel-title">
            {layer.name?.[lang]}
          </h2>
          <p className="panel-alt">{layer.name?.[other]}</p>
          {layer.description && <p className="panel-desc">{layer.description[lang]}</p>}
          {layer.ingredients && (
            <>
              <h3 className="panel-h">{t.ingredients}</h3>
              <ul className="panel-tags">
                {layer.ingredients[lang].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {layer.allergens && (
            <>
              <h3 className="panel-h">{t.allergens}</h3>
              <p className="panel-allergen">{layer.allergens[lang]}</p>
            </>
          )}
          <p className="panel-note">{t.disclaimer}</p>
        </div>
      )}
    </aside>
  );
}
