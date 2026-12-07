import type { Lang } from '../types';
import type { UIText } from '../i18n';

interface Props {
  lang: Lang;
  t: UIText;
  reduced: boolean;
  onTour: () => void;
  onLang: () => void;
  onAbout: () => void;
  onReduce: () => void;
}

export default function Header({ onTour, lang, t, reduced, onLang, onAbout, onReduce }: Props) {
  return (
    <header className="header">
      <a className="brand" href="#" aria-label="食界 TasteVerse" onClick={(e) => e.preventDefault()}>
        <span className="brand-zh">食界.</span>
        <span className="brand-en">TASTEVERSE</span>
      </a>
      <div className="header-actions">
        <button type="button" className="chip" onClick={onTour}>{lang === "vi" ? "Trình chiếu" : "台灣展演"}</button>
        <button type="button" className="chip" onClick={onLang} aria-label={t.switchLang}>
          <span className={lang === 'zh-TW' ? 'is-on' : ''}>中</span>
          <span aria-hidden="true">/</span>
          <span className={lang === 'vi' ? 'is-on' : ''}>VI</span>
        </button>
        <button type="button" className="chip chip--icon" aria-pressed={reduced} onClick={onReduce} title={t.reduce} aria-label={t.reduce}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            {reduced ? (
              <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M3 12c3-6 6-6 9 0s6 6 9 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        </button>
        <button type="button" className="chip" onClick={onAbout}>
          {t.about}
        </button>
      </div>
    </header>
  );
}
