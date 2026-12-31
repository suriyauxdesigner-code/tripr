import { useEffect, useRef, useState } from 'preact/hooks';
import { icon } from './icons.js';
import { img, placeCover, placeArt } from './img.js';
import { useFile } from './store.js';
import { fit, why, fmtRange, tripStatus, MONTHS, byId } from './logic.js';
import { MON } from './data.js';

export const I = ({ n, s = 22, c }) => <span class={'ic ' + (c || '')} dangerouslySetInnerHTML={{ __html: icon(n, s) }} />;

export function Img({ src, fallback, alt = '', cls = 'ph', style }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  const s = !src || bad ? fallback : src;
  return s ? <img class={cls} src={s} alt={alt} style={style} loading="lazy" decoding="async" onError={() => setBad(true)} /> : <div class={cls} style={style} />;
}

export function Avatar({ name = '?', photo, fileId, size = 44 }) {
  const f = useFile(fileId);
  const src = f?.url || (photo ? img(photo) : null);
  return <span class="avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}>{src ? <img src={src} alt="" /> : (name || '?').trim()[0]?.toUpperCase()}</span>;
}

export function Sheet({ title, onClose, children, footer, tall }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); addEventListener('keydown', k); window.__sheetClose = onClose; return () => { removeEventListener('keydown', k); if (window.__sheetClose === onClose) window.__sheetClose = null; }; }, [onClose]);
  return <div class="scrim" onClick={e => e.target === e.currentTarget && onClose()}>
    <div class="sheet" role="dialog" aria-label={title} style={tall ? { height: '92%' } : null}>
      <div class="grab" />
      <div class="sh"><h3>{title}</h3><button class="ibtn plain" onClick={onClose} aria-label="Close"><I n="close" /></button></div>
      <div class="sb">{children}</div>
      {footer && <div class="sf">{footer}</div>}
    </div></div>;
}

export const Chip = ({ on, onClick, children, s }) => <button class={'chip' + (on ? ' on' : '') + (s ? ' s' : '')} aria-pressed={!!on} onClick={onClick}>{children}</button>;
export const Seg = ({ value, options, onChange }) => <div class="seg" role="tablist">{options.map(([v, l]) => <button role="tab" aria-selected={value === v} class={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;

export function AppBar({ title, sub, back, right, close }) {
  return <div class="appbar">
    {back ? <button class="ibtn" onClick={back} aria-label={close ? 'Close' : 'Back'}><I n={close ? 'close' : 'back'} /></button> : <span class="sp" />}
    <h3>{title}{sub && <span class="sub">{sub}</span>}</h3>
    {right || <span class="sp" />}
  </div>;
}

export function Dock({ tab, go, plus, ask, askText, hideTabs }) {
  return <div class="dock">
    {ask && <button class="askbar" onClick={ask}><I n="sparkles" s={20} c="spark" /><span>{askText || 'Ask Tripr — plan a weekend, split a bill…'}</span><i class="send"><I n="arrow" s={18} /></i></button>}
    {!hideTabs && <nav class="tabbar" aria-label="Main">
      {[['home', 'Home', 'home'], ['trips', 'My Trips', 'trips']].map(([v, l, n]) => <button class={tab === v ? 'on' : ''} aria-current={tab === v} onClick={() => go(v)}><I n={n} /><span>{l}</span></button>)}
      <button class="fab" onClick={plus} aria-label="Create"><I n="plus" s={26} /></button>
      {[['explore', 'Explore', 'explore'], ['profile', 'Profile', 'user']].map(([v, l, n]) => <button class={tab === v ? 'on' : ''} aria-current={tab === v} onClick={() => go(v)}><I n={n} /><span>{l}</span></button>)}
    </nav>}
  </div>;
}

export function PlaceCard({ d, m, home, onOpen, wide, tag }) {
  const chips = why(d, m, home);
  return <button class="pcard" onClick={() => onOpen(d.id)} style={wide ? { width: '100%' } : null}>
    <div class="imgw"><Img src={placeCover(d.id)} fallback={placeArt(d.id)} alt={d.name} />
      {tag && <span class="tag pill-on-photo">{tag}</span>}</div>
    <div><b>{d.name}</b><div class="small muted">{d.area}</div></div>
    <div class="whys">{chips.map((c, i) => <span class={'pill' + (c.startsWith('Not ideal') ? ' bad' : i === 0 && c.includes('time') ? ' brand' : '')}>{c}</span>)}</div>
  </button>;
}

export function TripCover({ t, onOpen, height = 248 }) {
  const d = byId(t.destId);
  const st = tripStatus(t);
  const f = useFile(t.coverFile);
  return <button class="cover" style={{ height }} onClick={onOpen}>
    <Img src={f?.url || placeCover(t.destId)} fallback={placeArt(t.destId)} alt="" />
    <div class="shade" />
    <span class="pill-on-photo" style={{ position: 'absolute', top: 16, left: 16 }}><i />{st.label}</span>
    <div class="in">
      <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-.4px', lineHeight: '28px' }}>{t.name}</div>
      <div style={{ fontSize: 14, opacity: .92, marginTop: 4 }}>{fmtRange(t.start, t.days)} · {t.from ? `${t.from} → ` : ''}{(t.places || [t.destId]).map(id => byId(id)?.name).join(' → ')}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600 }}>
          <span class="stack-av">{t.members.slice(0, 4).map(m => <Avatar name={m.name} photo={m.img} fileId={m.fileId} size={30} />)}</span>
          {t.members.length} traveller{t.members.length > 1 ? 's' : ''}</span>
        <span class="go"><I n="arrow" s={20} /></span>
      </div>
    </div>
  </button>;
}

export function MonthStrip({ d, m }) {
  return <>
    <div class="mstrip">{MON.map((n, i) => { const f = fit(d, i + 1); const c = f.level === 3 ? 'b' : f.level === 2 ? 'g' : f.level < 0 ? 'x' : ''; return <div class={c + (i + 1 === m ? ' c' : '')} title={`${MONTHS[i]}: ${f.label}`}><i /><span>{n[0]}</span></div>; })}</div>
    <div class="legend"><span><i style={{ background: 'var(--good)' }} />Best</span><span><i style={{ background: 'color-mix(in srgb,var(--good) 45%,transparent)' }} />Good</span><span><i />Okay</span><span><i style={{ background: 'color-mix(in srgb,var(--bad) 50%,transparent)' }} />Not ideal</span></div>
  </>;
}

export function Toast({ t, clear }) {
  if (!t) return null;
  return <div class="toast" role="status"><span>{t.text}</span>{t.undo && <button onClick={() => { t.undo(); clear(); }}>Undo</button>}</div>;
}

export function Confirm({ title, text, yes = 'Delete', onYes, onClose, danger = true }) {
  return <Sheet title={title} onClose={onClose} footer={<><button class="btn secondary grow" onClick={onClose}>Cancel</button><button class={'btn grow ' + (danger ? 'danger' : 'primary')} onClick={() => { onYes(); onClose(); }}>{yes}</button></>}>
    <p class="muted">{text}</p>
  </Sheet>;
}

export function FilePick({ accept = 'image/*', multiple, onFiles, children, cls = 'btn secondary' }) {
  const r = useRef();
  return <>
    <input ref={r} type="file" accept={accept} multiple={multiple} style={{ display: 'none' }} onChange={e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) onFiles(fs); }} />
    <button class={cls} onClick={() => r.current.click()}>{children}</button>
  </>;
}

export function Stepper({ value, min = 1, max = 30, onChange, label }) {
  return <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
    <button class="ibtn" aria-label="Less" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}><I n="minus" /></button>
    <b style={{ minWidth: 80, textAlign: 'center', fontSize: 17 }}>{label || value}</b>
    <button class="ibtn" aria-label="More" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}><I n="plus" /></button>
  </div>;
}
