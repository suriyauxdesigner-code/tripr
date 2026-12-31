import { useState } from 'preact/hooks';
import { I, Sheet, Seg, Confirm } from '../ui.jsx';
import { byId, fmtDate, addDays, askDraft, uid, tripStatus } from '../logic.js';
import { homeOf } from '../model.js';
import { open } from '../native.js';

const sortStops = st => st.sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
const fmtT = t => { if (!t) return 'Any time'; const [h, m] = t.split(':').map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export function PlanTab({ app, t, upd, act }) {
  const st = tripStatus(t);
  const [view, setView] = useState('list');
  const [openDays, setOpen] = useState(() => new Set([st.k === 'live' ? st.day - 1 : (t.plan.findIndex(x => !x.stops.length) >= 0 && act === 'plan' ? t.plan.findIndex(x => !x.stops.length) : 0)]));
  const [edit, setEdit] = useState(null); // {day, stop?}
  const [dayEdit, setDayEdit] = useState(null);
  const d = byId(t.destId);
  const stops = t.plan.reduce((n, x) => n + x.stops.length, 0);
  const toggle = i => { const n = new Set(openDays); n.has(i) ? n.delete(i) : n.add(i); setOpen(n); };
  const draftDay = (i, quiet) => {
    const pid = t.places[Math.min(t.places.length - 1, Math.floor(i / Math.max(1, t.days / t.places.length)))];
    const dr = askDraft({ destId: pid, days: t.days, interests: app.s.profile.vibes || [], pace: 'balanced', seed: i, month: Number(t.start.slice(5, 7)) }, homeOf(app.s)).plan;
    const pickIdx = i === 0 ? 0 : i === t.days - 1 && t.days > 1 ? dr.length - 1 : Math.min(dr.length - 1, Math.max(1, i));
    const used = new Set(t.plan.flatMap(x => x.stops.map(s => s.title)));
    const fresh = dr[pickIdx].stops.filter(s => !used.has(s.title) || /Lunch|Dinner|breakfast/i.test(s.title));
    upd(x => { x.plan[i].stops = sortStops(fresh.map(s => ({ ...s, id: uid(), done: false }))); x.plan[i].title = x.plan[i].title || dr[pickIdx].title || ''; });
    const n = new Set(openDays); n.add(i); setOpen(n);
    if (!quiet) app.say(`Day ${i + 1} drafted. Tap a stop to change it.`);
  };
  const empties = t.plan.map((x, i) => x.stops.length ? -1 : i).filter(i => i >= 0);
  const routeUrl = i => {
    const pts = t.plan[i].stops.filter(s => !/^(Lunch|Dinner|Head home|Slow breakfast)/i.test(s.title)).map(s => `${s.title}, ${d.name}`);
    if (!pts.length) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.name + ', ' + d.area)}`;
    const dest = pts[pts.length - 1], way = pts.slice(0, -1).slice(0, 8);
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}${way.length ? '&waypoints=' + encodeURIComponent(way.join('|')) : ''}`;
  };
  const bbox = (() => { const ps = t.places.map(byId); const la = ps.map(p => p.lat), lo = ps.map(p => p.lon); const pad = ps.length > 1 ? 0.6 : 0.12; return [Math.min(...lo) - pad, Math.min(...la) - pad, Math.max(...lo) + pad, Math.max(...la) + pad].map(x => x.toFixed(3)).join(','); })();

  return <>
    <div class="sec-h"><div><span class="over">{t.days} days · {stops} stops</span><h3>Itinerary</h3></div><div style={{ width: 150 }}><Seg value={view} options={[['list', 'List'], ['map', 'Map']]} onChange={setView} /></div></div>
    {empties.length > 1 && view === 'list' && <div class="suggest" style={{ marginBottom: 12 }}><span class="ib"><I n="sparkles" s={20} /></span><span style={{ flex: 1 }} class="small"><b>{empties.length} days are empty.</b> Let Tripr fill them with places in {d.name}.</span><button class="btn s primary" onClick={() => { empties.forEach(i => draftDay(i, true)); app.say(`${empties.length} days drafted. Tap a stop to change it.`); }}>Fill</button></div>}
    {view === 'map' ? <>
      <div class="card" style={{ height: 300, padding: 0 }}><iframe title="Map" style={{ border: 0, width: '100%', height: '100%' }} loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${byId(t.destId).lat},${byId(t.destId).lon}`} /></div>
      <p class="xs muted" style={{ margin: '6px 0 14px' }}>Map © OpenStreetMap contributors</p>
      <div class="card list">{t.plan.map((x, i) => <button class="row" onClick={() => open(routeUrl(i))}><span class="num" style={{ width: 30, height: 30, fontSize: 13 }}>{i + 1}</span><span class="tx"><b>Day {i + 1} route</b><span>{x.stops.length ? x.stops.map(s => s.title).slice(0, 3).join(' → ') : 'Nothing planned'}</span></span><I n="external" s={18} /></button>)}</div>
    </> : t.plan.map((x, i) => {
      const on = openDays.has(i);
      return <div class="daycard">
        <button class="dh" onClick={() => toggle(i)} aria-expanded={on}><span class="num">{i + 1}</span><span style={{ flex: 1 }}><span class="small muted">Day {i + 1} · {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric', month: 'short' })}</span><div><b>{x.title || x.stops[0]?.title || 'Free day'}</b></div></span><span class="pill">{x.stops.length} stop{x.stops.length === 1 ? '' : 's'}</span><I n={on ? 'up' : 'down'} s={18} /></button>
        {on && <>
          {x.stops.map(s => <button class="stoprow" onClick={() => setEdit({ day: i, stop: s })}>
            <span class="tm">{fmtT(s.time)}</span>
            <span class="tt"><span style={{ textDecoration: s.done ? 'line-through' : '', color: s.done ? 'var(--ink2)' : '' }}>{s.title}</span>{s.note && <div class="small muted">{s.note}</div>}</span>
            {s.done ? <span class="pos"><I n="check" s={18} /></span> : <I n="right" s={16} />}
          </button>)}
          <div style={{ display: 'flex', gap: 8, padding: '10px 16px 14px', borderTop: x.stops.length ? '1px solid var(--line)' : 0 }}>
            <button class="btn s secondary grow" onClick={() => setEdit({ day: i })}><I n="plus" s={16} />Add stop</button>
            {!x.stops.length ? <button class="btn s tonal grow" onClick={() => draftDay(i)}><I n="sparkles" s={16} />Draft day</button> : <button class="btn s tonal" onClick={() => setDayEdit(i)} aria-label="Day options"><I n="edit" s={16} /></button>}
          </div>
        </>}
      </div>;
    })}
    {edit && <StopSheet app={app} t={t} upd={upd} {...edit} close={() => setEdit(null)} />}
    {dayEdit !== null && <DaySheet t={t} upd={upd} i={dayEdit} redraft={() => { upd(x => { x.plan[dayEdit].stops = []; }); setTimeout(() => draftDay(dayEdit)); }} close={() => setDayEdit(null)} />}
  </>;
}

function DaySheet({ t, upd, i, redraft, close }) {
  const [title, setTitle] = useState(t.plan[i].title);
  const [clear, setClear] = useState(false);
  return <Sheet title={`Day ${i + 1}`} onClose={close} footer={<button class="btn primary full" onClick={() => { upd(x => { x.plan[i].title = title.trim(); }); close(); }}>Save</button>}>
    <label class="field"><span>Day title</span><div class="input"><input value={title} placeholder="e.g. Kheerganga trek" onInput={e => setTitle(e.target.value)} /></div></label>
    <div class="card list">
      <button class="row" onClick={() => { redraft(); close(); }}><span class="icbox brand"><I n="sparkles" s={20} /></span><span class="tx"><b>Redraft this day</b><span>Replace the stops with a new suggestion</span></span></button>
      <button class="row" onClick={() => setClear(true)}><span class="icbox" style={{ color: 'var(--bad)' }}><I n="trash" s={20} /></span><span class="tx"><b>Clear all stops</b></span></button>
    </div>
    {clear && <Confirm title="Clear this day?" text={`All ${t.plan[i].stops.length} stops on day ${i + 1} will be removed.`} yes="Clear" onClose={() => setClear(false)} onYes={() => { upd(x => { x.plan[i].stops = []; }); close(); }} />}
  </Sheet>;
}

function StopSheet({ app, t, upd, day, stop, close }) {
  const [time, setTime] = useState(stop?.time || '10:00');
  const [title, setTitle] = useState(stop?.title || '');
  const [note, setNote] = useState(stop?.note || '');
  const [moveTo, setMoveTo] = useState(day);
  const d = byId(t.destId);
  const save = () => {
    upd(x => {
      if (stop) { x.plan[day].stops = x.plan[day].stops.filter(s => s.id !== stop.id); }
      x.plan[moveTo].stops.push({ id: stop?.id || uid(), time, title: title.trim(), note: note.trim(), done: stop?.done || false });
      sortStops(x.plan[moveTo].stops);
    });
    close();
  };
  const ideas = d.highlights.filter(h => !t.plan.some(p => p.stops.some(s => s.title === h)));
  return <Sheet title={stop ? 'Edit stop' : `Add a stop · Day ${day + 1}`} onClose={close} footer={<>
    {stop && <button class="btn secondary" aria-label="Delete stop" onClick={() => { const removed = stop; upd(x => { x.plan[day].stops = x.plan[day].stops.filter(s => s.id !== stop.id); }); close(); app.say({ text: 'Stop removed', undo: () => upd(x => { x.plan[day].stops.push(removed); sortStops(x.plan[day].stops); }) }); }}><I n="trash" s={18} /></button>}
    <button class="btn primary grow" disabled={!title.trim()} onClick={save}>{stop ? 'Save' : 'Add stop'}</button></>}>
    {stop && <button class={'check card' + (stop.done ? ' on' : '')} style={{ marginBottom: 6 }} onClick={() => { upd(x => { const s = x.plan[day].stops.find(y => y.id === stop.id); s.done = !s.done; }); close(); }}><span class="bx">{stop.done && <I n="check" s={16} />}</span><span class="lbl">Mark as done</span></button>}
    <label class="field"><span>What</span><div class="input"><input value={title} onInput={e => setTitle(e.target.value)} placeholder="e.g. Sunset at Chapora Fort" autoFocus={!stop} maxLength={80} /></div></label>
    {!stop && ideas.length > 0 && <div class="chips" style={{ marginTop: -4 }}>{ideas.slice(0, 4).map(h => <button class="chip s" onClick={() => setTitle(h)}>{h}</button>)}</div>}
    <div style={{ display: 'flex', gap: 10 }}>
      <label class="field" style={{ flex: 1 }}><span>Time</span><div class="input"><input type="time" value={time} onInput={e => setTime(e.target.value)} /></div></label>
      <label class="field" style={{ flex: 1 }}><span>Day</span><div class="input"><select value={moveTo} onChange={e => setMoveTo(+e.target.value)}>{t.plan.map((_, i) => <option value={i}>Day {i + 1} · {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric' })}</option>)}</select></div></label>
    </div>
    <label class="field"><span>Note</span><textarea class="input" rows={2} value={note} onInput={e => setNote(e.target.value)} placeholder="Booking details, meeting point…" /></label>
  </Sheet>;
}

export function PackingSheet({ t, upd, close, app }) {
  const [txt, setTxt] = useState('');
  const left = t.packing.filter(x => !x.done);
  const done = t.packing.filter(x => x.done);
  const Item = ({ x }) => <div style={{ display: 'flex', alignItems: 'center' }}><button class={'check' + (x.done ? ' on' : '')} onClick={() => upd(y => { const it = y.packing.find(z => z.id === x.id); it.done = !it.done; })}><span class="bx">{x.done && <I n="check" s={16} />}</span><span class="lbl">{x.text}</span></button>
    <button class="ibtn plain" aria-label={`Remove ${x.text}`} onClick={() => upd(y => { y.packing = y.packing.filter(z => z.id !== x.id); })}><I n="close" s={16} /></button></div>;
  return <Sheet title={`Packing · ${done.length}/${t.packing.length}`} onClose={close} tall>
    <div class="track" style={{ marginBottom: 14 }}><i style={{ width: `${t.packing.length ? done.length / t.packing.length * 100 : 0}%` }} /></div>
    <form style={{ display: 'flex', gap: 8, marginBottom: 12 }} onSubmit={e => { e.preventDefault(); const v = txt.trim(); if (v) { upd(y => { y.packing.unshift({ id: uid(), text: v, done: false }); }); setTxt(''); } }}>
      <div class="input" style={{ flex: 1, height: 46 }}><input value={txt} onInput={e => setTxt(e.target.value)} placeholder="Add an item" /></div><button class="btn primary" disabled={!txt.trim()}>Add</button>
    </form>
    <div class="card" style={{ padding: '4px 0' }}>{left.map(x => <Item x={x} />)}{left.length === 0 && <p class="muted" style={{ padding: 16 }}>All packed. Have a great trip!</p>}</div>
    {done.length > 0 && <><div class="label">Packed</div><div class="card" style={{ padding: '4px 0' }}>{done.map(x => <Item x={x} />)}</div></>}
  </Sheet>;
}
