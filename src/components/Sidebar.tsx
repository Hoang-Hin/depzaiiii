import { thumbSources } from '../assets';
import type { Culture, Food, Lang } from '../types';
import type { UIText } from '../i18n';
import { SmartImg } from './FoodLayer';

interface Props {
  foods: Food[];
  cultures: Record<string, Culture>;
  order: string[];
  activeId: string;
  lang: Lang;
  t: UIText;
  onSelect: (id: string, img: HTMLImageElement | null) => void;
}

export default function Sidebar({ foods, cultures, order, activeId, lang, t, onSelect }: Props) {
  const other: Lang = lang === 'vi' ? 'zh-TW' : 'vi';
  return (
    <nav className="sidebar" aria-label={t.menu}>
      <p className="sidebar-head">
        <span>{t.menu}</span>
        <span className="sidebar-count">{String(foods.length).padStart(2, '0')}</span>
      </p>
      <div className="sidebar-scroll">
        {order.map((cid) => {
          const c = cultures[cid];
          const list = foods.filter((f) => f.culture === cid);
          return (
            <section className="menu-group" key={cid} data-culture={cid} style={{ ['--g' as string]: c.colors.accent }}>
              <h2 className="menu-group-title">
                <span>{c.name[lang]}</span>
                <span className="menu-group-alt">{c.name[other]}</span>
              </h2>
              {list.length === 0 ? (
                <p className="menu-soon">{t.soon}</p>
              ) : (
                <ul>
                  {list.map((f) => {
                    const idx = foods.indexOf(f);
                    const active = f.id === activeId;
                    return (
                      <li key={f.id}>
                        <button
                          type="button"
                          className={`menu-item${active ? ' is-active' : ''}`}
                          aria-current={active ? 'true' : undefined}
                          onClick={(e) => onSelect(f.id, e.currentTarget.querySelector('img'))}
                        >
                          <span className="menu-num">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="menu-thumb">
                            <SmartImg srcs={thumbSources(f)} alt="" />
                          </span>
                          <span className="menu-text">
                            <span className="menu-name">{f.name[lang]}</span>
                            <span className="menu-alt">{f.name[other]}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </nav>
  );
}
