import { useEffect, useState } from 'react';
import { dishes, photoRoot } from '../data/tasteMenu';
import { useTourLanguage, cartName } from '../tourLanguage';

export type Draft = { base: string; ingredients: string[]; spice?: string; sugar?: string; ice?: string };
export type Line = { name: string; unit: number; qty: number; dish?: string; draft?: Draft };
export type Receipt = { time: number; lines: Line[] };

export function useStoredList<T>(key: string, valid: (item: T) => boolean) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(data) ? data.filter(valid) : [];
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(items)); } catch { /* Session only */ }
  }, [items, key]);
  return [items, setItems] as const;
}

export function validLine(x: Line) {
  return x && typeof x.name === 'string' && Number.isInteger(x.unit) && x.unit > 0 &&
    Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 99 &&
    (!x.draft || (typeof x.draft.base === 'string' && Array.isArray(x.draft.ingredients)));
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function Bill({ bill }: { bill: Receipt }) {
  const { t, lang } = useTourLanguage();
  const title = t('Hóa đơn mô phỏng');
  const date = new Date(bill.time).toLocaleString(lang === 'vi' ? 'vi-VN' : 'zh-TW');
  const total = bill.lines.reduce((sum, x) => sum + x.unit * x.qty, 0);
  const lines = bill.lines.map(x => [cartName(x.name, t, x.dish), x.qty + ' × NT$' + x.unit, 'NT$' + x.unit*x.qty]);
  const note = t('Đơn thử, không thu tiền hay giao hàng.');
  const summary = t('Tổng tiền') + '  NT$' + total;
  const save = () => {
    const text = ['TasteVerse 食界', title, '#' + bill.time, date, '', ...lines.map(x => x.join('   ')), '', summary, note];
    download(new Blob(['\uFEFF', text.join('\r\n')], { type: 'text/plain;charset=utf-8' }), 'TasteVerse-' + bill.time + '.txt');
  };
  return <div className="tv-bill">
    <small>{title} · #{bill.time}<br/>{date}</small>
    {lines.map(([name, qty, sum], i) => <p key={i}>{name}<br/>{qty} <b>{sum}</b></p>)}
    <strong>{summary}</strong><small>{note}</small>
    <button className="book-link" onClick={save}>{t('Tải hóa đơn')} ↓</button>
  </div>;
}

// Each answer gives points to matching dishes in menu order.
const questions: [string, [string, number[]][]][] = [
  ['Bạn đang muốn ăn gì?', [['Bữa chính',[0,2]],['Ăn nhẹ',[1,4]],['Món ngọt',[3,5]]]],
  ['Bạn thích cảm giác nào?', [['Ấm nóng',[0,1,2,4]],['Mát lạnh',[3,5]]]],
  ['Kết cấu nào hấp dẫn bạn?', [['Dai mềm',[0,3]],['Mọng nước',[1,5]],['Giòn rụm',[4]],['Mềm béo',[2]]]],
  ['Bạn thích hương vị nào?', [['Đậm vị thịt kho',[0,2]],['Thơm tiêu và gia vị',[4,0]],['Thanh nhẹ',[1,3]],['Ngọt trái cây',[5]]]],
  ['Bạn muốn thưởng thức thế nào?', [['Dùng đũa',[0,1]],['Dùng thìa',[2,5]],['Mang đi',[3,4]]]],
];

function certificate(t: (s:string)=>string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1440; canvas.height = 960;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1f1510'; ctx.fillRect(0,0,1440,960);
  ctx.strokeStyle = '#e69868'; ctx.lineWidth = 3;
  ctx.strokeRect(36,36,1368,888); ctx.strokeRect(48,48,1344,864);
  ctx.textAlign = 'center';
  const label = (s:string,x:number,y:number,size:number,color='#ffedda') => {
    ctx.fillStyle=color; ctx.font = size+'px Georgia, serif'; ctx.fillText(s,x,y,1240);
  };
  label('TasteVerse  ·  食界',720,162,46,'#ffa878');
  label(t('Nhà khám phá ẩm thực Đài Loan'),720,300,76);
  label(t('Đã đặt thử đủ 6 món ăn'),720,386,36);
  dishes.forEach((d,i)=>{
    const x=300+i%3*420,y=535+Math.floor(i/3)*145;
    ctx.strokeRect(x-175,y-68,350,105);
    label(d.zh,x,y,40,'#ffa878');
  });
  label('TAIWAN     /     06  •  06',720,840,28);
  canvas.toBlob(blob => { if(blob) download(blob,'TasteVerse-Taiwan.png'); });
}

export default function TravelBook({stamps, visit, saved, remove, history}: {
  stamps:ReadonlySet<string>; visit:(id:string,draft?:Draft)=>void; saved:Line[]; remove:(i:number)=>void; history:Receipt[];
}) {
  const {t}=useTourLanguage();
  const [answers,setAnswers]=useStoredList<number>('tv-dna-v1',Number.isInteger);
  const step=answers.length;
  const scores=dishes.map((_,i)=>questions.reduce((sum,[,choices],q)=>
    sum+(choices[answers[q]]?.[1].includes(i) ? [4,2,3,2,1][q] : 0),0));
  const match=dishes[scores.indexOf(Math.max(...scores))];
  const count = stamps.size;
  return <section className="tv-book" id="passport" aria-label={t('Hộ chiếu ẩm thực')}>
    <div className="book-grid">
      <div className="book-quiz">
        <small>01　 /　 TASTE DNA</small>
        <div aria-live="polite">
          {step < questions.length ? <>
            <h2>{t(questions[step][0])}</h2>
            <div className="book-options">{questions[step][1].map(([label],i)=>
              <button key={label} onClick={()=>setAnswers([...answers,i])}>{t(label)} ↗</button>)}</div>
            <div className="book-progress">{step+1} / 5　{step>0 && <button className="book-link" onClick={()=>setAnswers(answers.slice(0,-1))}>← {t('Quay lại')}</button>}</div>
          </> : <>
            <h2>{t(match.name)}</h2>
            <p>{t('Gợi ý theo khẩu vị')} · {questions.map(([,choices],q)=>choices[answers[q]]).filter(c=>c?.[1].includes(dishes.indexOf(match))).map(c=>t(c[0])).join(' / ')}</p>
            <button className="tv-primary" onClick={()=>visit(match.id)}>{t('Xem món')} ↗</button>　<button className="book-link" onClick={()=>setAnswers([])}>{t('Làm lại')}</button>
          </>}
        </div>
      </div>
      <div className="book-stamps">
        <small>02　 /　 TAIWAN　 台灣</small>
        <h2>{t('Hộ chiếu ẩm thực')} <em>{count}/6</em></h2>
        <p>{t('Mỗi món được ghi một dấu sau khi đặt món thử thành công.')}</p>
        <div className="stamp-grid">{dishes.map(d=><button key={d.id} data-stamped={stamps.has(d.id)} onClick={()=>visit(d.id)}>
          <img loading="lazy" src={photoRoot+d.id+'.webp'} alt=""/>
          {stamps.has(d.id) && <b aria-label={t('Đã đặt thử')}>✓</b>}{t(d.name)}
        </button>)}</div>
        {count===6 && <button className="tv-primary" onClick={()=>certificate(t)}>{t('Tải chứng nhận')} ↓</button>}
      </div>
    </div>
    <details><summary>{t('Công thức yêu thích')} ({saved.length})</summary>
      {!saved.length && <p>{t('Chọn trái tim trong Tự phối để lưu công thức.')}</p>}
      {saved.map((line,i)=><div className="book-saved" key={line.name}>
        <button onClick={()=>visit(line.dish!,line.draft)}>{cartName(line.name,t,line.dish)} · NT${line.unit} ↗</button>
        <button className="book-link" onClick={()=>remove(i)}>{t('Bỏ lưu')}</button>
      </div>)}
    </details>
    <details><summary>{t('Lịch sử đặt thử')} ({history.length})</summary>
      {!history.length && <p>{t('Chưa có hóa đơn.')}</p>}
      {history.map(bill=><Bill key={bill.time} bill={bill}/>)}
    </details>
  </section>;
}
