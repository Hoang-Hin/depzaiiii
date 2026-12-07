import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import manifest from '../data/foods.json';
import type { Layer } from '../types';
import { useTourLanguage } from '../tourLanguage';

const explorerDishes = manifest.foods.filter(food => ['beef-noodles', 'xiaolongbao'].includes(food.id));
const explorerLayers: Record<string, string[]> = {
  'beef-noodle': ['scallion', 'beef', 'greens', 'noodles', 'broth'],
  'xiao-long-bao': ['scallion', 'wrapper', 'filling', 'soup'],
};

const notes: Record<string, [string, string][]> = {
  'lu-rou-fan': [
    ['Trứng luộc được kho cùng thịt để thấm màu và vị của nước tương.', '水煮蛋與豬肉同滷，吸收醬油的色澤與香味。'],
    ['Dưa cải chua cân bằng vị béo của thịt kho.', '酸菜的酸爽平衡了滷肉的油脂。'],
    ['Thịt heo kho chậm với nước tương, dùng cùng nước kho rưới lên cơm.', '豬肉以醬油慢滷，連同滷汁淋在飯上。'],
    ['Cơm nóng thấm phần nước kho đậm vị.', '熱騰騰的白飯吸收濃郁的滷汁。'],
  ],
  'bubble-tea': [
    ['Đá làm lạnh trà sữa và dịu vị ngọt khi tan.', '冰塊讓奶茶降溫，融化時也會降低甜度。'],
    ['Trà tạo hương thơm, sữa cho vị béo mượt.', '茶帶來香氣，牛奶增添滑順口感。'],
    ['Viên bột sắn dai được áo đường đen.', '有嚼勁的木薯粉圓裹上黑糖。'],
  ],
  'salt-pepper-chicken': [
    ['Lá húng chiên giòn, tạo hương thơm cho món gà.', '油炸九層塔酥脆，為鹽酥雞增添香氣。'],
    ['Muối tiêu được rắc lên gà khi còn nóng.', '雞肉炸好後趁熱撒上胡椒鹽。'],
    ['Gà cắt miếng, tẩm bột và chiên đến khi vỏ giòn.', '雞肉切成小塊，裹粉炸至外皮酥脆。'],
  ],
  'mango-ice': [
    ['Xoài nghiền và sốt phủ lên đá bào để vị trái cây thấm đều.', '芒果泥和芒果醬淋在刨冰上，果香均勻散開。'],
    ['Xoài chín cắt miếng cho vị ngọt và kết cấu mềm.', '熟芒果切塊，帶來香甜柔軟的口感。'],
    ['Đá bào mịn làm nền lạnh, sữa thêm vị béo.', '細緻刨冰是清涼的基底，牛奶增添奶香。'],
  ],
};

export function IngredientTag({ label, expanded, onClick }: {
  label: string; expanded: boolean; onClick: () => void;
}) {
  const { t } = useTourLanguage();
  return <button type="button" className="tv-ingredient-tag" aria-expanded={expanded} onClick={onClick}>{t(label)}</button>;
}

export function IngredientDetail({ dishId, index, label, close, children }: {
  dishId: string; index: number; label: string; close: () => void; children?: ReactNode;
}) {
  const { lang, t } = useTourLanguage();
  const closeButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => { closeButton.current?.focus({ preventScroll: true }); }, [index]);
  const explorerId = dishId === 'beef-noodle' ? 'beef-noodles' : 'xiaolongbao';
  const layerId = explorerLayers[dishId]?.[index];
  const layer: Layer | undefined = explorerDishes.find(food => food.id === explorerId)?.layers.find(entry => entry.id === layerId);
  const description = layer?.description?.[lang] ?? notes[dishId]?.[index]?.[lang === 'vi' ? 0 : 1];
  return <div className="tv-ingredient-detail" role="region" aria-label={t(label)}>
    <h4>{t(label)}</h4>
    <button ref={closeButton} type="button" aria-label={t('Đóng chi tiết')} onClick={close}>×</button>
    <p>{description}</p>
    {layer?.ingredients?.[lang] && <p>{layer.ingredients[lang].join(lang === 'vi' ? ', ' : '、')}</p>}
    {layer?.allergens?.[lang] && <small>{t('Dị ứng')}{' · '}{layer.allergens[lang]}</small>}
    {children}
  </div>;
}
