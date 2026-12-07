import { useEffect, useRef } from 'react';
import { assetRoot } from '../data/tasteMenu';
import { useTourLanguage } from '../tourLanguage';
import '../styles/story-interlude.css';

const lines = [
  ['Điều gì làm nên ', 'linh hồn', ' ẩm thực Đài Loan?'],
  ['Không phải sự cầu kỳ — mà là ', 'thời gian.', ''],
  ['', '24 giờ', ' lặng lẽ cho một giọt nước dùng.'],
];

const embers = Array.from({ length: 26 }, (_, i) => ({
  left: ((i * 47 + 11) % 101) + '%',
  top: ((i * 31 + 19) % 87) + '%',
  width: (2 + i % 4) + 'px',
  opacity: (3 + i % 6) / 10,
}));

export default function StoryInterlude({ reduced }: { reduced: boolean }) {
  const { lang, t } = useTourLanguage();
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const scene = section.current;
    if (!scene) return;
    const stage = scene.firstElementChild!;
    const captions = Array.from(scene.querySelectorAll<HTMLElement>('.story-interlude-line'));
    let frame = 0;
    let current: number | undefined;
    const clamp = (value: number) => Math.max(0, Math.min(1, value));
    const smooth = (value: number) => value * value * (3 - 2 * value);
    function update() {
      frame = 0;
      const rect = scene!.getBoundingClientRect();
      const stageHeight = stage.clientHeight;
      const travel = Math.max(1, rect.height - stageHeight);
      const target = clamp(-rect.top / travel);
      if (reduced) {
        const beat = Math.min(2, Math.floor(target * 3));
        stage.setAttribute('data-beat', String(beat));
        return;
      }
      current = current === undefined || Math.abs(target - current) < .001 ? target : current + (target - current) * .19;
      // Finish the pan, hold the last caption, then fade over almost a full screen of scrolling.
      const fadeDistance = stageHeight * .85;
      const fadeStart = travel - fadeDistance;
      const panEnd = Math.max(1, fadeStart - stageHeight * .2);
      const approach = clamp(current * travel / panEnd);
      const pan = approach < .85 ? approach : .85 + .15 * (1 - (1 - (approach - .85) / .15) ** 2);
      const fade = smooth(clamp((target * travel - fadeStart) / Math.max(1, fadeDistance)));
      stage.setAttribute('style', `--pan:${pan * 220}vw;--dissolve:${fade};--hint:${1 - smooth(clamp(current * 12))}`);
      captions.forEach((caption, i) => {
        const focus = smooth(clamp(1 - Math.abs(i - pan * 2)));
        caption.style.opacity = String(.25 + .75 * focus);
        caption.style.filter = `blur(${3 * (1 - focus)}px)`;
      });
      if (current !== target) queue();
    }
    function queue() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(queue);
    observer.observe(scene);
    window.addEventListener('scroll', queue, { passive: true });
    queue();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      stage.removeAttribute('style');
      stage.removeAttribute('data-beat');
      captions.forEach(caption => caption.removeAttribute('style'));
    };
  }, [reduced]);

  return <section ref={section} id="story-interlude" className="story-interlude" aria-label={t('Mở màn dẫn chuyện')}>
    <div className="story-interlude-stage">
      <div className="story-interlude-world">
        <div className="story-interlude-depth" aria-hidden="true">
          {[0, 1, 2].map(i => <span key={i}>慢燉 · 24H</span>)}
        </div>
        <div className="story-interlude-middle" aria-hidden="true">
          {[0, 1, 2].map(i => <div key={i} className="story-interlude-kitchen">
            <img src={assetRoot + 'story/simmer.webp'} alt="" loading="lazy" />
            {embers.map((style, index) => <i key={index} style={style} />)}
          </div>)}
        </div>
        <div className="story-interlude-track">
          {lines.map(([before, accent, after], i) => <p key={accent} className="story-interlude-line">
            {lang === 'vi' ? before : ['什麼造就了臺灣料理的', '真正重要的是', ''][i]}
            <em>{t(accent)}</em>
            {lang === 'vi' ? after : ['？', '', '，靜靜熬成一滴高湯。'][i]}
          </p>)}
        </div>
        <div className="story-interlude-bokeh" aria-hidden="true">
          {embers.slice(0, 8).map((style, i) => <i key={i} style={style} />)}
        </div>
        <div className="story-interlude-focus" aria-hidden="true" />
      </div>
      <a className="story-interlude-cue" href="#story">{t(reduced ? 'Vào căn bếp' : 'Cuộn để đi sâu vào căn bếp')} <span aria-hidden="true">↓</span></a>
    </div>
  </section>;
}
