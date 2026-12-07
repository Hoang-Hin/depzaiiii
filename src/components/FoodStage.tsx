import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { sources } from '../assets';
import { useSceneMotion, type SceneApi } from '../hooks/useSceneMotion';
import { useParallax } from '../hooks/useParallax';
import type { Culture, Food, Lang, Phase } from '../types';
import type { UIText } from '../i18n';
import FoodLayer, { SmartImg } from './FoodLayer';
import FoodTitle from './FoodTitle';

interface Props {
  ref?: Ref<SceneApi>;
  food: Food;
  culture: Culture;
  lang: Lang;
  index: number;
  sceneKey: number;
  phase: Phase;
  focusId: string | null;
  reduced: boolean;
  t: UIText;
  onExplode: () => void;
  onPick: (id: string, el: HTMLButtonElement) => void;
}

export default function FoodStage({ ref, food, culture, lang, index, sceneKey, phase, focusId, reduced, t, onExplode, onPick }: Props) {
  const stage = useRef<HTMLElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const foodRef = useRef(food);
  foodRef.current = food;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const api = useSceneMotion({ stage, slot, plate, food: foodRef, reduced: reducedRef });
  useImperativeHandle(ref, () => api, [api]);
  useEffect(() => () => api.kill(), [api]);

  useParallax(stage, tilt, !reduced && phase === 'idle');

  // per-scene asset health
  // per-scene asset health (keyed by scene so child reports are never wiped by a reset)
  const [failedKey, setFailedKey] = useState(-1);
  const [fb, setFb] = useState({ key: -1, n: 0 });
  const completeFailed = failedKey === sceneKey;
  const fallbacks = fb.key === sceneKey ? fb.n : 0;
  const addFallback = () => setFb((p) => ({ key: sceneKey, n: p.key === sceneKey ? p.n + 1 : 1 }));
  useEffect(() => {
    if (completeFailed && phase === 'idle') api.showLayers();
  }, [completeFailed, phase, api]);

  useEffect(() => {
    if (phase === 'focused' || phase === 'exploded') api.focus(focusId);
  }, [focusId, phase, api]);

  const exploded = phase === 'exploded' || phase === 'focused' || phase === 'exploding';
  const demo = food.assetMode === 'placeholder' || fallbacks > 0;
  const steam = food.steam === false ? null : food.steam ?? { x: 0.5, y: 0.42 };

  return (
    <section ref={stage} className={`stage${exploded ? ' is-exploded' : ''}`} aria-label={t.stage} data-phase={phase}>
      <FoodTitle key={`t-${sceneKey}-${lang}`} food={food} culture={culture} lang={lang} index={index} />

      <div className="spices" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} style={{ ['--i' as string]: i }} />
        ))}
      </div>

      <div className="plate-slot" ref={slot}>
        <div className="tilt" ref={tilt}>
          <div className="plate" ref={plate}>
            <div className="shadow" aria-hidden="true" />
            <div className="layers" key={`l-${sceneKey}`}>
              <div className="ingredients">
                {food.layers.map((l) => (
                  <FoodLayer
                    key={l.id}
                    layer={l}
                    srcs={sources(food, l.file)}
                    lang={lang}
                    focused={focusId}
                    onPick={onPick}
                    onFallback={addFallback}
                  />
                ))}
              </div>
              <div className="complete" data-failed={completeFailed ? '' : undefined}>
                <div className="par" data-depth="0.5">
                  <SmartImg
                    key={`c-${sceneKey}`}
                    srcs={sources(food, food.complete)}
                    alt={food.name[lang]}
                    onFallback={(all) => {
                      addFallback();
                      if (all) setFailedKey(sceneKey);
                    }}
                  />
                </div>
              </div>
            </div>
            {steam && !reduced && (
              <div className="steam" style={{ left: `${steam.x * 100}%`, top: `${steam.y * 100}%` }} aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            )}
            <button
              type="button"
              className="dish-hit"
              aria-label={`${t.dishAria}：${food.name[lang]}`}
              disabled={phase !== 'idle'}
              tabIndex={phase === 'idle' ? 0 : -1}
              onClick={onExplode}
            />
          </div>
        </div>
      </div>

      {demo && <p className="demo-badge">{t.demo}</p>}
    </section>
  );
}
