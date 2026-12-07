export type Lang = 'zh-TW' | 'vi';
export type L10n = Record<Lang, string>;

export interface Layer {
  id: string;
  file: string;
  zIndex: number;
  depth: number;
  explode: { x: number; y: number };
  interactive?: boolean;
  /** Hidden while exploded (e.g. bowl-front rim). */
  collapseOnly?: boolean;
  hotspot?: { x: number; y: number };
  name?: L10n;
  description?: L10n;
  ingredients?: Record<Lang, string[]>;
  allergens?: L10n;
}

export interface Food {
  id: string;
  culture: string;
  name: L10n;
  subtitle: L10n;
  assetBase: string;
  /** "placeholder" loads generated SVGs; "final" loads the real files, falling back to placeholders per layer. */
  assetMode: 'placeholder' | 'final';
  thumbnail: string;
  complete: string;
  bounds?: { top: number; bottom: number };
  /** Vertical offset of the assembled layer stack, as a fraction of its canvas. */
  assembledOffsetY?: number;
  steam?: { x: number; y: number } | false;
  layers: Layer[];
}

export interface Culture {
  id: string;
  name: L10n;
  colors: { bg: string; ink: string; accent: string };
}

export interface Manifest {
  cultures: Record<string, Culture>;
  cultureOrder: string[];
  foods: Food[];
}

export type Phase =
  | 'loading'
  | 'intro'
  | 'idle'
  | 'switching'
  | 'exploding'
  | 'exploded'
  | 'focused'
  | 'collapsing';
