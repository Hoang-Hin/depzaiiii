import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { assetRoot } from '../data/tasteMenu';
import { useTourLanguage } from '../tourLanguage';

const chapters = [
  { time: '00:00', label: 'Gia vị', title: 'Đánh thức hương thơm.', detail: 'Hoa hồi, xuyên tiêu và ớt khô. Gia vị được rang nhẹ, mở đầu cho vị sâu của nước dùng.', media: 'spices' },
  { time: '02:00', label: 'Nước dùng', title: 'Vị ngọt từ lửa nhỏ.', detail: 'Xương bò và gia vị từ từ hòa vào nước. Hơi nóng mang theo hương thơm, vị ngọt ngày càng rõ.', media: 'simmer' },
  { time: '08:00', label: 'Hầm thịt', title: 'Mềm qua thời gian.', detail: 'Thịt bò hầm chậm cho đến khi mềm, thấm vị tương và thảo mộc.', media: 'braise' },
  { time: '24:00', label: 'Hoàn thành', title: 'Hợp thành một tô mì.', detail: 'Nước dùng nóng được chan lên mì và thịt bò. Kết lại với rau xanh và hành thơm.', media: 'pour' },
];


const ARC = 'M 40,15 Q 600,115 1160,15';
const stops = [.16, .39, .61, .84, 1];

export default function BrothStory({ reduced, audio, openBuilder }: {
  reduced: boolean; audio: ReactNode; openBuilder: () => void;
}) {
  const { t } = useTourLanguage();
  const [index, setIndex] = useState(0);
  const film = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const schedule = useRef(() => {});
  const chapter = chapters[index];
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry])=>setNear(entry.isIntersecting), {rootMargin:'100% 0px'});
    if (film.current) observer.observe(film.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const scene = film.current;
    const viewport = stage.current;
    if (!scene || !viewport || !near) return;
    if (reduced) {
      scene.style.setProperty('--film-progress', String(stops[index]));
      return;
    }

    let frame = 0;
    function update() {
      frame = 0;
      if (!scene || !viewport) return;
      const bounds = scene.getBoundingClientRect();
      // Introduce the real shot as the stage enters, before it pins at the top.
      const entrance = Math.min(1, Math.max(0, 1 - bounds.top / Math.max(1, viewport.clientHeight * .85)));
      viewport.style.setProperty('--film-entrance', String(entrance * entrance * (3 - 2 * entrance)));
      const travel = Math.max(1, bounds.height - viewport.clientHeight);
      const progress = Math.min(1, Math.max(0, -bounds.top / travel));
      const position = progress * chapters.length;
      const next = Math.min(chapters.length - 1, Math.floor(position));
      const local = position - next;
      scene.style.setProperty('--film-progress', String(stops[next] + local * (stops[next + 1] - stops[next])));
      if (next !== index) {
        setIndex(next);
        return;
      }
      const player = video.current;
      if (!player || player.seeking || player.readyState < 2 || !Number.isFinite(player.duration)) return;
      const target = local * Math.max(0, player.duration - .04);
      if (Math.abs(target - player.currentTime) > .035) player.currentTime = target;
      else player.classList.add('ready');
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    schedule.current = queue;
    window.addEventListener('scroll', queue, { passive: true });
    const observer = new ResizeObserver(queue);
    observer.observe(scene);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      schedule.current = () => {};
      observer.disconnect();
      window.removeEventListener('scroll', queue);
      viewport.style.removeProperty('--film-entrance');
    };
  }, [index, reduced, near]);

  function choose(next: number) {
    const scene = film.current;
    const viewport = stage.current;
    if (!scene || !viewport) return;
    if (reduced) {
      setIndex(next);
      return;
    }
    const bounds = scene.getBoundingClientRect();
    const travel = bounds.height - viewport.clientHeight;
    window.scrollTo({ top: window.scrollY + bounds.top + travel * next / chapters.length + 1, behavior: 'smooth' });
  }

  const poster = assetRoot + 'story/' + chapter.media + '.webp';
  return <section id="story" ref={film} className="tv-film" aria-label={t('Câu chuyện')}>
    <div className="tv-film-stage" ref={stage}>
      <div className="tv-film-shot" key={chapter.media} aria-hidden="true">
        <img loading="lazy" src={poster} alt="" />
        {near && !reduced && <video ref={video} muted playsInline preload="auto"
          src={assetRoot + 'story/' + chapter.media + '.mp4?v=3'}
          onLoadedData={() => schedule.current()} onSeeked={event => {
            event.currentTarget.classList.add('ready');
            schedule.current();
          }}
          onError={event => event.currentTarget.classList.remove('ready')} />}
      </div>
      <div className="tv-film-shade" aria-hidden="true" />
      <div className="tv-film-copy" key={chapter.time}>
        <div className="tv-film-time">{chapter.time} — {t(index === 0 ? 'Khởi đầu' : chapter.label)}</div>
        <h2>{t(chapter.title)}</h2>
        <p>{t(chapter.detail)}</p>
        {index === chapters.length - 1 && <button type="button" className="tv-story-cta" onClick={openBuilder}>{t('Tự phối tô mì bò của bạn')} <span aria-hidden="true">↓</span></button>}
      </div>
      <div className="tv-film-nav" role="group" aria-label={t('Mốc nấu ăn')}>
        <svg viewBox="0 0 1200 130" preserveAspectRatio="none" aria-hidden="true">
          <defs><filter id="broth-arc-glow"><feGaussianBlur stdDeviation="4" /></filter></defs>
          <path className="tv-film-arc-base" d={ARC} />
          <path className="tv-film-arc-light tv-film-arc-glow" d={ARC} pathLength="1" filter="url(#broth-arc-glow)" />
          <path className="tv-film-arc-light" d={ARC} pathLength="1" />
        </svg>
        {chapters.map((entry, position) => {
          const at = stops[position];
          const style = { left: (40 + 1120 * at) / 12 + '%', top: (15 + 200 * at * (1 - at)) / 1.3 + '%' } satisfies CSSProperties;
          return <button key={entry.time} type="button" style={style} aria-current={position === index ? 'step' : undefined}
            onClick={() => choose(position)}><i aria-hidden="true" /><b>{entry.time}</b><span>{t(entry.label)}</span></button>;
        })}
      </div>
      <div className="tv-film-footer">{audio}<span>02 / 05 — {t('Câu chuyện')}</span></div>
    </div>
  </section>;
}
