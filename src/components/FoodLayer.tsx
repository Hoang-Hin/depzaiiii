import { useEffect, useState } from 'react';
import { resolved } from '../assets';
import type { Lang, Layer } from '../types';

interface ImgProps {
  srcs: string[];
  alt: string;
  className?: string;
  onFallback?: (failedAll: boolean) => void;
}

/** <img> that walks a list of candidate URLs; renders a soft shape if all fail (never a blank stage). */
export function SmartImg({ srcs, alt, className, onFallback }: ImgProps) {
  const key = srcs.join('|');
  const known = resolved.get(key);
  const [idx, setIdx] = useState(() => (known ? Math.max(0, srcs.indexOf(known)) : known === null ? srcs.length : 0));
  // preload already knew the primary file was missing: report it once on mount
  useEffect(() => {
    if (idx > 0) onFallback?.(idx >= srcs.length);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (idx >= srcs.length) return <div className={`img-fallback ${className ?? ''}`} role="img" aria-label={alt} />;
  return (
    <img
      className={className}
      src={srcs[idx]}
      alt={alt}
      draggable={false}
      decoding="async"
      onError={() => {
        const next = idx + 1;
        setIdx(next);
        onFallback?.(next >= srcs.length);
      }}
    />
  );
}

interface LayerProps {
  layer: Layer;
  srcs: string[];
  lang: Lang;
  focused: string | null;
  onPick: (id: string, el: HTMLButtonElement) => void;
  onFallback: () => void;
}

export default function FoodLayer({ layer, srcs, lang, focused, onPick, onFallback }: LayerProps) {
  const name = layer.name?.[lang] ?? layer.id;
  const interactive = layer.interactive !== false && !!layer.hotspot;
  const side = (layer.hotspot?.x ?? 0.5) > 0.5 ? 'right' : 'left';
  return (
    <div
      className="layer"
      data-id={layer.id}
      data-z={layer.zIndex}
      data-ex={layer.explode.x}
      data-ey={layer.explode.y}
      data-depth={layer.depth}
      data-collapse-only={layer.collapseOnly ? '1' : undefined}
      style={{ zIndex: layer.zIndex }}
    >
      <div className="par" data-depth={layer.depth}>
        <SmartImg srcs={srcs} alt={name} onFallback={onFallback} />
      </div>
      {interactive && (
        <button
          type="button"
          className={`hotspot hotspot--${side}${focused === layer.id ? ' is-active' : ''}${focused && focused !== layer.id ? ' is-dim' : ''}`}
          style={{ left: `${layer.hotspot!.x * 100}%`, top: `${layer.hotspot!.y * 100}%` }}
          aria-pressed={focused === layer.id}
          aria-label={name}
          onClick={(e) => {
            e.stopPropagation();
            onPick(layer.id, e.currentTarget);
          }}
        >
          <span className="hotspot-dot" aria-hidden="true" />
          <span className="hotspot-line" aria-hidden="true" />
          <span className="hotspot-label">{name}</span>
        </button>
      )}
    </div>
  );
}
