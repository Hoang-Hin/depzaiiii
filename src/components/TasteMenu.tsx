import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, DragEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clip, dishes, photoRoot, recipes, shot } from '../data/tasteMenu';
import type { Dish, Ingredient, Recipe } from '../data/tasteMenu';
import '../styles/menu-lab.css';
import { useTourLanguage } from '../tourLanguage';
import { IngredientDetail, IngredientTag } from './IngredientCallout';

export type MenuMode = 'detail' | 'builder';
type AddToCart = (name: string, price: number, dishId: string, draft?:Draft) => void;
import type { Draft, Line } from './TravelBook';
type Cookbook = { editing:boolean; saved:Line[]; favorite:(line:Line)=>void };
const classics: Record<string,string[]> = {
  'beef-noodle':['noodles','beef-shank','greens','scallion','cilantro'],
  'lu-rou-fan':['rice','pork','egg','pickle'],
  'xiao-long-bao':['liner','dumplings','scallion'],
  'bubble-tea':[],
};
function missing(id:string, items:Ingredient[]) {
  const has=(key:string)=>items.some(i=>i.id===key || i.group===key);
  if(id==='beef-noodle' && !has('noodle')) return 'Hãy chọn một loại mì.';
  if(id==='beef-noodle' && !items.some(item=>item.id.startsWith('beef-'))) return 'Chọn bắp, gân hoặc nạm bò.';
  if(id==='lu-rou-fan' && (!has('rice') || !has('pork'))) return 'Chọn cơm trắng và một loại thịt kho.';
  if(id==='xiao-long-bao' && !has('dumplings') && !(has('wrapper') && has('filling') && has('soup')))
    return 'Chọn tiểu long bao hoặc đủ vỏ, nhân và thạch súp.';
  return '';
}
type GlyphName = 'bag' | 'plus' | 'check' | 'close' | 'reset' | 'chevron';
const currency = (price: number) => 'NT$' + price.toLocaleString('en-US');
const DRAG_TYPE = 'application/x-tasteverse-ingredient';
const orbitSlot = (index: number, active: number) =>
  (index - active + dishes.length + 2) % dishes.length - 2;

function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }) {
  const paths: Record<GlyphName, ReactNode> = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    check: <path d="m5 12 4 4 10-10"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    chevron: <path d="m9 5 7 7-7 7"/>,
    reset: <><path d="M3 12a9 9 0 1 1 3 6.7M3 12V5m0 7h7"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ExploreMedia({ dish, reduced, expanded, toggle }: {
  dish: Dish; reduced: boolean; expanded: boolean; toggle: () => void;
}) {
  const { t } = useTourLanguage();
  const video = useRef<HTMLVideoElement>(null);
  const [settled, setSettled] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const lastTag = useRef<HTMLElement | null>(null);
  const transitioning = !reduced && expanded !== settled;
  const exploded = expanded && !transitioning;
  const action = t(expanded ? 'Gom lại' : 'Tách lớp nguyên liệu');

  useEffect(() => {
    if (!expanded) setFocus(null);
    if (reduced) {
      setSettled(expanded);
      return;
    }
    const player = video.current;
    if (!transitioning || !player) return;
    let cancelled = false;
    void player.play().catch(() => {
      if (!cancelled) setSettled(expanded);
    });
    return () => { cancelled = true; };
  }, [expanded, reduced, transitioning]);

  function toggleLayers() {
    setFocus(null);
    toggle();
  }

  function closeDetail() {
    setFocus(null);
    lastTag.current?.focus({ preventScroll: true });
  }

  return <div className="lab-explore" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    if (focus !== null && exploded) {
      event.stopPropagation();
      closeDetail();
    } else if (expanded) {
      event.stopPropagation();
      toggleLayers();
    }
  }}>
    <div className="lab-film">
      <img key={String(reduced ? expanded : settled)} className="lab-shot"
        src={shot(dish.id, reduced ? expanded : settled)} alt={t(dish.name)}
        onError={event => {
          const img = event.currentTarget;
          if (!img.dataset.fallback) {
            img.dataset.fallback = 'true';
            img.src = photoRoot + dish.id + '.webp';
          }
        }} />
      {transitioning && <video ref={video} className="lab-motion"
        src={clip(dish.id, !expanded)} muted playsInline preload="auto" disablePictureInPicture aria-hidden="true"
        onLoadedMetadata={event => { event.currentTarget.playbackRate = 2; }}
        onPlaying={event => event.currentTarget.classList.add('visible')}
        onEnded={() => setSettled(expanded)} onError={() => setSettled(expanded)} />}
    </div>
    <div className="lab-vignette" aria-hidden="true" />
    <button type="button" className="lab-dish-hit" aria-label={action} aria-pressed={expanded} onClick={toggleLayers} />
    <ol className={'lab-callouts' + (exploded ? ' visible' : '')} inert={!exploded} aria-label={t('Các tầng nguyên liệu')}>
      {dish.callouts.map((label, index) =>
        <li key={label.text} style={{ '--label-y': label.y + '%', '--label-x': (label.x ?? 69) + '%', '--label-order': index } as CSSProperties}>
          <i aria-hidden="true" />
          <IngredientTag label={label.text} expanded={focus === index} onClick={() => {
            lastTag.current = document.activeElement as HTMLElement;
            setFocus(index);
          }} />
        </li>)}
    </ol>
    {exploded && focus !== null && <div className="lab-layer-detail">
      <IngredientDetail dishId={dish.id} index={focus} label={dish.callouts[focus].text} close={closeDetail} />
    </div>}
    {!expanded && <p className="lab-click-cue">{t('Bấm vào món để tách lớp')}</p>}
  </div>;
}

function DishWorkbench({ dish, recipe, draft, change, open, close, onAdd, reduced, book }: {
  book:Cookbook;
  dish: Dish; recipe: Recipe; draft: Draft; change: (draft: Draft) => void; open: boolean;
  close: () => void; onAdd: AddToCart; reduced: boolean;
}) {
  const { t } = useTourLanguage();
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => closeButton.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [pulse, setPulse] = useState(0);
  const tray = useRef<HTMLDivElement>(null);
  const dropZone = useRef<HTMLDivElement>(null);
  const bowlRef = useRef<HTMLDivElement>(null);
  const [flying, setFlying] = useState<string[]>([]);
  const flights = useRef(new Map<string, Animation>());
  const latestDraft = useRef(draft);
  latestDraft.current = draft;
  const dragStart = useRef<{ id:string; x:number; y:number; pointer:number; moved:boolean } | null>(null);
  const ignoreClick = useRef(false);
  const [ghost,setGhost] = useState<{ item:Ingredient; x:number; y:number } | null>(null);
  const vessel = recipe.bases.find(b => b.id === draft.base) || recipe.bases[0];
  const selected = recipe.ingredients.filter(item => draft.ingredients.includes(item.id));
  const price = vessel.price + selected.reduce((total,item) => total+item.price,0);
  useEffect(() => () => { flights.current.forEach(animation => animation.cancel()); flights.current.clear(); }, []);

  function commit(next: Draft) {
    latestDraft.current = next;
    change(next);
  }

  function cancelFlight(id: string) {
    flights.current.get(id)?.cancel();
    flights.current.delete(id);
    setFlying(items => items.filter(i => i !== id));
  }

  function flyIngredient(item: Ingredient, x: number, y: number, width: number) {
    const bowl = bowlRef.current?.getBoundingClientRect();
    if (!bowl) { setPulse(n=>n+1); return; }
    const targetX = bowl.left + bowl.width * item.x / 100;
    const targetY = bowl.top + bowl.height * item.y / 100;
    const targetWidth = bowl.width * item.w / 100;
    const deltaX = targetX - x, deltaY = targetY - y;
    const size = Math.max(40, width);
    if (reduced) return;
    const flyer = document.createElement('img');
    flyer.className = 'lab-ingredient-flight';
    flyer.src = item.img; flyer.alt = '';
    flyer.style.left = x + 'px'; flyer.style.top = y + 'px';
    flyer.style.width = size + 'px';
    document.body.appendChild(flyer);
    setFlying(items => [...items.filter(i=>i!==item.id),item.id]);
    const scale = targetWidth / size;
    const arc = 45;
    const animation = flyer.animate([
      {transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:0},
      {transform:`translate(calc(-50% + ${deltaX*.27}px),calc(-50% + ${deltaY*.32-arc}px)) scale(${1.1+(scale-1)*.22}) rotate(-8deg)`,opacity:1,offset:.34},
      {transform:`translate(calc(-50% + ${deltaX*.84}px),calc(-50% + ${deltaY*.83-arc*.45}px)) scale(${1+(scale-1)*.83}) rotate(3deg)`,opacity:1,offset:.78},
      {transform:`translate(calc(-50% + ${deltaX}px),calc(-50% + ${deltaY}px)) scale(${scale})`,opacity:1,offset:1},
    ], {duration:680,easing:'cubic-bezier(.35,.04,.25,1)',fill:'forwards'});
    flights.current.set(item.id, animation);
    animation.onfinish = () => {
      flyer.remove(); flights.current.delete(item.id);
      setFlying(items => items.filter(i=>i!==item.id)); setPulse(n=>n+1);
    };
    animation.oncancel = () => flyer.remove();
  }

  const pick = (id: string, origin?: {x:number;y:number;width:number}) => {
    const item = recipe.ingredients.find(i => i.id === id);
    const current = latestDraft.current;
    if (!item || current.ingredients.includes(item.id)) return;
    const kept = item.group ? current.ingredients.filter(i => recipe.ingredients.find(x => x.id === i)?.group !== item.group) : current.ingredients;
    current.ingredients.filter(i=>!kept.includes(i)).forEach(cancelFlight);
    if (origin) flyIngredient(item,origin.x,origin.y,origin.width);
    else setPulse(n=>n+1);
    commit({...current,ingredients:[...kept,item.id]});
  };
  const remove = (id: string) => { cancelFlight(id); const current=latestDraft.current; commit({...current,ingredients:current.ingredients.filter(i=>i!==id)}); };
  function reset(ingredients:string[] = []) {
    flights.current.forEach(animation=>animation.cancel());
    flights.current.clear();
    setFlying([]);
    commit({base:recipe.bases[0].id,ingredients});
  }
  const drop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); setOver(false); setDragging(null);
    const id = e.dataTransfer.getData(DRAG_TYPE) || e.dataTransfer.getData('text/plain') || dragging;
    if (id) pick(id,{x:e.clientX,y:e.clientY,width:88});
  };
  const tea = dish.id === 'bubble-tea';
  const warning = missing(dish.id,selected);
  const options: ['spice'|'sugar'|'ice',string,string[]][] = tea
    ? [['sugar','Độ ngọt',['50% đường','Không đường','30% đường','100% đường']],['ice','Lượng đá',['Đá thường','Ít đá','Không đá']]]
    : [['spice','Độ cay',['Không cay','Cay nhẹ','Cay vừa','Cay nhiều']]];
  const name = [recipe.title, vessel.name, ...selected.map(item=>item.name),
    ...options.map(([key,,values])=>draft[key] ?? values[0])].join(' · ');
  const liked = book.saved.some(line=>line.name===name);
  const add = () => { if (!warning) onAdd(name,price,dish.id,draft); };
  function inBowl(x:number,y:number) {
    const box=dropZone.current?.getBoundingClientRect();
    return !!box && x>=box.left && x<=box.right && y>=box.top && y<=box.bottom;
  }
  function startPointer(e:ReactPointerEvent<HTMLButtonElement>,item:Ingredient) {
    if (e.pointerType==='touch' || e.button!==0 || draft.ingredients.includes(item.id)) return;
    ignoreClick.current=false;
    dragStart.current={id:item.id,x:e.clientX,y:e.clientY,pointer:e.pointerId,moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function movePointer(e:ReactPointerEvent<HTMLButtonElement>,item:Ingredient) {
    const start=dragStart.current;
    if(!start||start.pointer!==e.pointerId||start.id!==item.id) return;
    if(!start.moved && Math.hypot(e.clientX-start.x,e.clientY-start.y)<7) return;
    if(!start.moved) {start.moved=true;setDragging(item.id);}
    setGhost({item,x:e.clientX,y:e.clientY});setOver(inBowl(e.clientX,e.clientY));
  }
  function stopPointer(e:ReactPointerEvent<HTMLButtonElement>,cancelled=false) {
    const start=dragStart.current;
    if(!start||start.pointer!==e.pointerId) return;
    dragStart.current=null;setGhost(null);setDragging(null);setOver(false);
    if(start.moved) {
      ignoreClick.current=true;
      if(!cancelled && inBowl(e.clientX,e.clientY)) pick(start.id,{x:e.clientX,y:e.clientY,width:96});
      window.setTimeout(()=>{ignoreClick.current=false;},160);
    }
    if(e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }
  return <div className={'lab-builder' + (open ? ' open' : '')} inert={!open}
    onKeyDown={event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close();
    }}>
      <div ref={dropZone} className={'lab-drop-zone' + (over ? ' over' : '') + (dragging ? ' dragging' : '')}
        onDragOver={e => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true); } }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}
        onDrop={drop}>
        <div className="lab-drop-orbit" aria-hidden="true" />
        <div ref={bowlRef} className="lab-bowl" aria-label={t(recipe.title)}>
          <img className={tea?"lab-vessel tea-photo":"lab-vessel"} src={vessel.img} alt={t(vessel.name)} style={{width:(vessel.w||80)+'%'}}/>
          {selected.map(item=><img className={'lab-bowl-item' + (flying.includes(item.id) ? ' lab-ingredient-in-flight' : '')} key={item.id} src={item.img} alt={t(item.name)}
            style={{left:item.x+'%',top:item.y+'%',width:item.w+'%',zIndex:item.z}}/>)}
          {pulse>0 && <div key={pulse} className="lab-drop-pulse" aria-hidden="true"><i /><i /><span /><span /><span /></div>}
        </div>
        <div className="lab-bowl-hint"><span>{over?t("Thả ngay!"):t(recipe.dropHint)}</span><small>{tea ? '' : dragging ? t('Đang kéo nguyên liệu') : t('Kéo hoặc chạm để thêm.')}</small></div>
      </div>
      <aside className="lab-controls" aria-label={t('Tự phối')}>
        <div className="lab-drawer-heading">
          <h3>{t(recipe.title)}</h3>
          <button ref={closeButton} type="button" onClick={close} aria-label={t('Đóng tự phối')}><Glyph name="close" /></button>
        </div>
        <div className="lab-drawer-body">
          <div className="recipe-tools">
            <button onClick={()=>reset(classics[dish.id])}>{t('Dùng công thức gợi ý')} ↗</button>
            <button aria-pressed={liked} disabled={!!warning} onClick={()=>book.favorite({name,unit:price,dish:dish.id,draft,qty:1})}>{liked?'♥ ':'♡ '}{t(liked?'Đã lưu':'Lưu')}</button>
          </div>
          {!tea && <div className="lab-pantry">
            <div className="lab-pantry-heading">
              <h4>{t('Khay nguyên liệu')}</h4>
              <div className="lab-tray-nav">
                <button type="button" aria-label={t('Nguyên liệu trước')} onClick={() => tray.current?.scrollBy({ left: -220, behavior: reduced ? 'instant' : 'smooth' })}><Glyph name="chevron" size={16}/></button>
                <button type="button" aria-label={t('Nguyên liệu tiếp theo')} onClick={() => tray.current?.scrollBy({ left: 220, behavior: reduced ? 'instant' : 'smooth' })}><Glyph name="chevron" size={16}/></button>
              </div>
            </div>
            <div className="lab-ingredient-tray" ref={tray}>{recipe.ingredients.map(item=>{
              const checked = draft.ingredients.includes(item.id);
              return <button key={item.id} type="button" className={'lab-ingredient'+(checked?' chosen':'')+(dragging===item.id?' grabbing':'')+(flying.includes(item.id)?' flying':'')} draggable={false} aria-pressed={checked} aria-label={checked?t(item.name)+t(' đã thêm'):t('Thêm nguyên liệu ')+t(item.name)}
                onPointerDown={e=>startPointer(e,item)} onPointerMove={e=>movePointer(e,item)} onPointerUp={e=>stopPointer(e)} onPointerCancel={e=>stopPointer(e,true)} onClick={e=>{if(ignoreClick.current){ignoreClick.current=false;return;}if(checked){remove(item.id);return;}const rect=e.currentTarget.querySelector('img')?.getBoundingClientRect() || e.currentTarget.getBoundingClientRect();pick(item.id,{x:rect.left+rect.width/2,y:rect.top+rect.height/2,width:rect.width});}}>
                <img loading="lazy" src={item.img} alt="" draggable={false}/><span>{t(item.name)}</span><small>+{currency(item.price)}</small><i>{checked?<Glyph name="check" size={12}/>:<Glyph name="plus" size={12}/>}</i>
              </button>;
            })}</div>
          </div>}
          <div className="lab-recipe">
            {options.map(([key,label,values])=><div className="recipe-options" key={key}>
              <strong>{t(label)}</strong>
              {values.map(value=><button key={value} aria-pressed={(draft[key]??values[0])===value} onClick={()=>commit({...draft,[key]:value})}>{t(value)}</button>)}
            </div>)}
            {!tea && <div className="lab-recipe-heading"><span>{t('ĐÃ THÊM ')}<b>{String(selected.length).padStart(2,'0')}</b></span><button type="button" onClick={()=>reset()} title={t("Đặt lại nguyên liệu")} aria-label={t("Đặt lại nguyên liệu")}><Glyph name="reset" size={16}/></button></div>}
            {recipe.bases.length>1 && <div className="lab-base-selector" aria-label={t("Chọn nước dùng")}>{recipe.bases.map(b=>
              <button key={b.id} type="button" aria-pressed={vessel.id===b.id} onClick={()=>commit({...latestDraft.current,base:b.id})}>{t(b.name)}</button>)}</div>}
            <div className="lab-recipe-base"><span>{t(vessel.name)}</span><b>{currency(vessel.price)}</b></div>
            <div className="lab-recipe-items">
              {!tea && !selected.length && <p>{t("Chưa có nguyên liệu.")}<br/>{t("Kéo hoặc chạm để thêm.")}</p>}
              {selected.map(item=><div key={item.id} className="lab-recipe-line"><img src={item.img} alt=""/><span>{t(item.name)}<small>+{currency(item.price)}</small></span><button type="button" aria-label={t("Gắp ")+t(item.name)+t(' ra')} onClick={()=>remove(item.id)}><Glyph name="close" size={15}/></button></div>)}
            </div>
          </div>
        </div>
        <div className="lab-drawer-footer">
          {warning && <small className="recipe-warning" role="status">{t(warning)}</small>}
          <div className="lab-recipe-total"><span>{t('Tổng tiền')}</span><strong aria-live="polite">{currency(price)}</strong></div>
          <button className="lab-add" type="button" onClick={add} disabled={!!warning}><Glyph name="bag" size={17}/>{t(book.editing?'Cập nhật món':'Thêm vào giỏ')}</button>
        </div>
      </aside>
      {open && ghost && createPortal(<div className="lab-drag-ghost" aria-hidden="true" style={{left:ghost.x,top:ghost.y,'--lab-accent':dish.color} as CSSProperties}><img src={ghost.item.img} alt=""/><span>{t(ghost.item.name)}</span></div>,document.body)}
  </div>;
}

export default function TasteMenu({ selected, setSelected, mode, setMode, onAdd, reduced, onDraftChange, book, drafts, setDrafts }: {
  book:Cookbook; drafts:Record<string,Draft>; setDrafts:React.Dispatch<React.SetStateAction<Record<string,Draft>>>;
  selected: string; setSelected: (id: string) => void; mode: MenuMode; setMode: (mode: MenuMode) => void;
  onAdd: AddToCart; reduced: boolean; onDraftChange: () => void;
}) {
  const { t } = useTourLanguage();
  const section = useRef<HTMLElement>(null);
  const builderToggle = useRef<HTMLButtonElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!entered || reduced) return;
    if ((navigator as Navigator & {connection?:{saveData:boolean}}).connection?.saveData) return;
    const idle = window.setTimeout(() => dishes.forEach(entry => {
      const image = new Image(); image.fetchPriority = 'low'; image.src = shot(entry.id);
    }), 600);
    return () => clearTimeout(idle);
  }, [entered, reduced]);
  useEffect(() => {
    const stage = section.current;
    if (!stage) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .24) return;
      setEntered(true);
      observer.disconnect();
    }, { threshold: .24 });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!['#menu', '#dish', '#builder'].includes(location.hash)) return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const [expandedDish, setExpandedDish] = useState<string | null>(null);

  const dish = dishes.find(entry => entry.id === selected) ?? dishes[0];
  const position = dishes.indexOf(dish);
  const recipe = recipes[dish.id];
  const custom = mode === 'builder' && Boolean(recipe);
  const expanded = expandedDish === dish.id;
  const previousScene = useRef({ id: dish.id, expanded, custom });
  const previousPosition = useRef(position);
  const [outgoing, setOutgoing] = useState<{ id: string; expanded: boolean } | null>(null);
  const shift = orbitSlot(position, previousPosition.current);

  useLayoutEffect(() => {
    const previous = previousScene.current;
    if (previous.id !== dish.id) {
      setOutgoing(reduced || custom || previous.custom ? null : previous);
    } else if (reduced || custom) {
      setOutgoing(null);
    }
    previousScene.current = { id: dish.id, expanded, custom };
  }, [dish.id, expanded, custom, reduced]);

  useLayoutEffect(() => {
    const before = previousPosition.current;
    previousPosition.current = position;
    if (reduced || before === position) return;
    const direction = Math.sign(orbitSlot(position, before));
    const wraps: Animation[] = [];
    section.current?.querySelectorAll<HTMLElement>('.lab-orbit-slot[data-wrap]').forEach(slot => {
      const index = Number(slot.dataset.index);
      const step = parseFloat(getComputedStyle(slot).getPropertyValue('--orbit-step'));
      const start = orbitSlot(index, before);
      const end = orbitSlot(index, position);
      wraps.push(slot.animate([
        { '--orbit-angle': start * step + 'deg', opacity: 1, offset: 0 },
        { '--orbit-angle': (start - direction) * step + 'deg', opacity: 0, offset: .34 },
        { '--orbit-angle': (end + direction) * step + 'deg', opacity: 0, offset: .36 },
        { '--orbit-angle': end * step + 'deg', opacity: 1, offset: 1 },
      ], { duration: 500, easing: 'cubic-bezier(.22, 1, .36, 1)' }));
    });
    return () => wraps.forEach(animation => animation.cancel());
  }, [position, reduced]);

  const toggleLayers = () => {
    setExpandedDish(expanded ? null : dish.id);
  };

  function select(next: Dish) {
    if (next.id === dish.id && !custom) { toggleLayers(); return; }
    setExpandedDish(null);
    setSelected(next.id);
    if (!recipes[next.id]) setMode('detail');
  }
  function closeBuilder() {
    setMode('detail');
    builderToggle.current?.focus({ preventScroll: true });
  }

  return <section ref={section} id="menu" className="lab-menu" data-entered={entered} tabIndex={-1} aria-labelledby="lab-title" onKeyDown={event => {
    if (event.key === 'Escape') {
      if (custom) closeBuilder();
      else setExpandedDish(null);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    if (!(event.target instanceof Element) || event.target.closest('.lab-controls')) return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = dishes[(position + delta + dishes.length) % dishes.length];
    select(next);
    section.current?.querySelector<HTMLButtonElement>('[data-dish="' + next.id + '"]')?.focus({ preventScroll: true });
  }}>
    <span id="dish" className="lab-anchor" aria-hidden="true" />
    <span id="builder" className="lab-anchor" aria-hidden="true" />
    <div className="lab-pin" style={{ '--lab-accent': dish.color } as CSSProperties}>
      <div className="lab-discovery" inert={custom}>
        {!custom && outgoing && <div key={'out-' + outgoing.id} className="lab-film lab-film-outgoing" aria-hidden="true"
          onAnimationEnd={() => setOutgoing(current => current === outgoing ? null : current)}>
          <img className="lab-shot" src={shot(outgoing.id, outgoing.expanded)} alt="" />
        </div>}
        {!custom && <ExploreMedia key={dish.id} dish={dish} reduced={reduced} expanded={expanded} toggle={toggleLayers} />}
      </div>
      <h2 id="lab-title" className="lab-heading">Taste Lab</h2>
      <div className="lab-arc" role="group" aria-label={t('Chọn món')}>
        {dishes.map((entry, index) => {
          const offset = orbitSlot(index, position);
          const wraps = offset !== orbitSlot(index, previousPosition.current) - shift;
          return <div className="lab-orbit-slot" key={entry.id} data-index={index} data-wrap={wraps ? '' : undefined}
            style={{ '--slot': offset } as CSSProperties}>
            <button type="button" className="lab-orbit-icon" data-dish={entry.id} aria-pressed={index === position}
              title={t(entry.name)} aria-label={t(entry.name)} onClick={() => select(entry)}>
              <img loading="lazy" src={photoRoot + entry.id + '.webp'} alt="" draggable={false} />
            </button>
          </div>;
        })}
      </div>
      <div className="lab-active-dish">
        <div className="lab-dish-copy" key={dish.id}>
          <h3>{t(dish.name)}</h3>
          <strong>{currency(dish.price)}</strong>
        </div>
        <div className="lab-dish-actions">
          {!custom && <button type="button" className="lab-add" onClick={() => onAdd(dish.name, dish.price, dish.id)}>
            <Glyph name="plus" size={15} />{t('Thêm vào giỏ')}
          </button>}
          {recipe && <button ref={builderToggle} type="button" className="lab-mode-toggle" aria-expanded={custom}
            onClick={() => {
              if (custom) { closeBuilder(); return; }
              const pin = section.current?.querySelector('.lab-pin');
              const top = pin?.getBoundingClientRect().top ?? 0;
              if (Math.abs(top) > 1) window.scrollBy({ top, behavior: 'instant' });
              setExpandedDish(null);
              setMode('builder');
            }}>{t(custom ? 'Khám phá' : 'Tự phối')}</button>}
        </div>
      </div>
      {entered && recipe && <DishWorkbench book={book} key={dish.id} dish={dish} recipe={recipe}
        draft={drafts[dish.id] ?? { base: recipe.bases[0].id, ingredients: [] }}
        open={custom} close={closeBuilder} onAdd={onAdd} reduced={reduced} change={next => {
          setDrafts(old => ({ ...old, [dish.id]: next }));
          onDraftChange();
        }} />}
    </div>
  </section>;
}
