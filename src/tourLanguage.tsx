import { createContext, useContext } from 'react';
import dictionary from './i18n/zh-Hant.json';
import { dishes, recipes } from './data/tasteMenu';
import type { Lang } from './types';

export const TourLanguage = createContext<Lang>('vi');
const translations: Record<string, string> = dictionary;

export function useTourLanguage() {
  const lang = useContext(TourLanguage);
  const t = (text: string) => lang === 'vi' ? text : translations[text] ?? text;
  return { lang, t };
}

export function readTourLanguage(): Lang {
  const query = new URLSearchParams(location.search).get('lang');
  if (query === 'vi' || query === 'zh-Hant') return query === 'vi' ? 'vi' : 'zh-TW';
  try {
    return ['zh-TW', 'zh-Hant'].includes(localStorage.getItem('tv-lang') ?? '') ? 'zh-TW' : 'vi';
  } catch {
    return 'vi';
  }
}

export function findCartDish(name: string, dishId?: string) {
  const [title] = name.split(' · ');
  return dishes.find(entry => entry.id === dishId) ?? dishes.find(entry => entry.name === title || entry.zh === title
    || recipes[entry.id]?.title === title || translations[recipes[entry.id]?.title] === title);
}

// Older builds stored the translated label instead of the original recipe name.
export function cartName(name: string, t: (text: string) => string, dishId?: string) {
  const [title, ...ingredients] = name.split(' · ');
  const dish = findCartDish(name, dishId);
  if (!dish) return name;
  const recipe = recipes[dish.id];
  const names = [dish.name, ...(recipe ? [recipe.title, ...recipe.bases.map(base => base.name), ...recipe.ingredients.map(item => item.name)] : [])];
  const localize = (part: string) => t(names.find(value => value === part || translations[value] === part) ?? part);
  return [title, ...ingredients].map(localize).join(' · ');
}
