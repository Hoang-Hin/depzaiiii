import { Fragment } from 'react';
import type { Culture, Food, Lang } from '../types';

type SegCtor = new (l?: string, o?: { granularity: 'grapheme' }) => { segment(s: string): Iterable<{ segment: string }> };

/** Split into user-perceived characters so Vietnamese diacritics never get separated. */
export function graphemes(s: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: SegCtor }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment);
  return Array.from(s.normalize('NFC'));
}

interface Props {
  food: Food;
  culture: Culture;
  lang: Lang;
  index: number;
}

export default function FoodTitle({ food, culture, lang, index }: Props) {
  const name = food.name[lang];
  const alt = food.name[lang === 'vi' ? 'zh-TW' : 'vi'];
  const words = name.split(' ');
  // rough width in em (CJK ≈ 1em, Latin ≈ 0.58em) → shrink long names so they never hit the right rail
  const em = graphemes(name).reduce((s, c) => s + (/[　-鿿豈-﫿]/.test(c) ? 1 : 0.58), 0);
  const fit = Math.min(1, 6.2 / Math.max(em, 1));
  return (
    <div className="food-title par" data-depth="-0.7" data-lang={lang} style={{ ['--fit' as string]: fit.toFixed(3) }}>
      <p className="title-kicker title-soft">
        <span className="title-num">{String(index + 1).padStart(2, '0')}</span>
        <span className="title-rule" aria-hidden="true" />
        <span>{culture.name[lang]}</span>
      </p>
      <h1 className="title-main" aria-label={name}>
        {words.map((w, wi) => (
          <Fragment key={wi}>
            {wi > 0 ? ' ' : null}
            <span className="title-word" aria-hidden="true">
              {graphemes(w).map((c, ci) => (
                <span className="mask" key={ci}>
                  <span className="ch">{c}</span>
                </span>
              ))}
            </span>
          </Fragment>
        ))}
      </h1>
      <p className="title-alt title-soft">{alt}</p>
      <p className="title-sub title-soft">{food.subtitle[lang]}</p>
    </div>
  );
}
