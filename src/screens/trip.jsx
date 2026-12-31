import { useState, useEffect } from 'preact/hooks';
import { I, Img, Avatar, Sheet, Confirm, Stepper, AppBar } from '../ui.jsx';
import { byId, tripStatus, fmtRange, fmtDate, addDays, money, travel, needs, todayISO, links, MONTHS, fit, EXP_CATS } from '../logic.js';
import { placeCover, placeArt } from '../img.js';
import { useFile } from '../store.js';
import { homeOf, cityByName } from '../model.js';
import { CITIES } from '../data.js';
import { exportTrip } from '../share.js';
import { saveFile, share } from '../native.js';
import { PlanTab, PackingSheet } from './trip-plan.jsx';
import { TicketsTab } from './trip-tickets.jsx';
import { MoneyTab, spentBy } from './trip-money.jsx';
import { PeopleTab, PhotosTab, PhotoGrid } from './trip-people.jsx';

const TABS = [['overview', 'Overview'], ['plan', 'Plan'], ['tickets', 'Tickets'], ['money', 'Money'], ['people', 'People'], ['photos', 'Photos']];

export function Trip({ app, id, tab: t0, act }) {
  const { s, nav } = app;
  const t = s.trips.find(x => x.id === id);
  const [tab, setTab] = useState(t0 || 'overview');
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const cover = useFile(t?.coverFile);
  useEffect(() => { document.querySelector('.screen:last-of-type')?.scrollTo?.(0, 0); }, []);
  if (!t) return <div><AppBar title="Trip" back={nav.pop} /><div class="empty"><h3>This trip was deleted</h3></div></div>;
  const d = byId(t.destId);
  const st = tripStatus(t);
  const upd = fn => app.updTrip(id, fn);
  const go = k => { setTab(k); const sc = document.querySelectorAll('.screen'); const el = sc[sc.length - 1]; const top = el.querySelector('.tabs'); if (top && el.scrollTop > top.offsetTop) el.scrollTo({ top: top.offsetTop }); };
  const P = { app, t, upd, go, act };
  const me = t.members.find(m => m.me);
  return <div style={{ paddingBottom: tab === 'overview' ? 110 : 40 }}>
    <div class="hero">
      <Img src={cover?.url || placeCover(t.destId)} fallback={placeArt(t.destId)} alt="" />
      <div class="shade" />
      <div class="bar"><button class="ibtn glass" onClick={nav.pop} aria-label="Back"><I n="back" /></button>
        <div class="r"><button class="ibtn glass" aria-label="Share trip" onClick={async () => { const r = await share({ title: t.name, text: `${t.name}: ${fmtRange(t.start, t.days)}, ${t.from ? t.from + ' → ' : ''}${t.places.map(p => byId(p).name).join(' → ')}. ${t.members.length} going. Planned on Tripr.` }); if (r === 'copied') app.say('Trip details copied'); }}><I n="share" /></button>
          <button class="ibtn glass" aria-label="More" onClick={() => setMenu(true)}><I n="more" /></button></div></div>
      <div class="in">
        <span class="pill-on-photo"><i />{st.label}</span>
        <h1>{t.name}</h1>
        <div style={{ opacity: .92, fontSize: 14 }}>{fmtRange(t.start, t.days)} · {t.from ? `${t.from} → ` : ''}{t.places.map(p => byId(p).name).join(' → ')}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, fontSize: 14 }}><span class="stack-av">{t.members.slice(0, 5).map(m => <Avatar name={m.name} photo={m.img} fileId={m.me ? s.profile.photo : null} size={28} />)}</span>{t.members.length} traveller{t.members.length > 1 ? 's' : ''}{me ? ' · You organise' : ''}</div>
      </div>
    </div>
    <div class="sheet-top">
      <div class="tabs" role="tablist">{TABS.map(([k, l]) => <button role="tab" aria-selected={tab === k} class={tab === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}</div>
      <div class="pad" style={{ paddingTop: 20 }}>
        {tab === 'overview' && <Overview {...P} />}
        {tab === 'plan' && <PlanTab {...P} />}
        {tab === 'tickets' && <TicketsTab {...P} />}
        {tab === 'money' && <MoneyTab {...P} />}
        {tab === 'people' && <PeopleTab {...P} />}
        {tab === 'photos' && <PhotosTab {...P} />}
      </div>
    </div>
    {tab === 'overview' && <div class="dock" style={{ position: 'fixed', maxWidth: 448, margin: '0 auto' }}><button class="askbar" onClick={() => app.openSheet({ k: 'ask', ctx: t.id })}><I n="sparkles" s={20} c="spark" /><span>Ask Tripr about this trip…</span><i class="send" style={{ background: 'var(--brand)', color: '#fff' }}><I n="plus" s={18} /></i></button></div>}
    {menu && <Sheet title={t.name} onClose={() => setMenu(false)}>
      <div class="list">
        {t.status === 'draft' && <button class="row" onClick={() => { upd(x => { x.status = 'upcoming'; }); setMenu(false); app.say('Trip confirmed'); }}><span class="icbox brand"><I n="check" s={20} /></span><span class="tx"><b>Confirm trip</b><span>Move it from drafts to upcoming</span></span></button>}
        <button class="row" onClick={() => { setMenu(false); setEdit(true); }}><span class="icbox"><I n="edit" s={20} /></span><span class="tx"><b>Edit trip details</b><span>Name, dates, starting city, budget</span></span></button>
        <button class="row" onClick={async () => { setMenu(false); await saveFile(await exportTrip(t, s.profile.name), `${t.name.replace(/[^\w\- ]+/g, '').trim() || 'trip'}.tripr.json`, `Share ${t.name}`); }}><span class="icbox"><I n="sendp" s={20} /></span><span class="tx"><b>Send trip file</b><span>Friends open it in Tripr → Join</span></span></button>
        {st.k === 'past' && <button class="row" onClick={() => { setMenu(false); nav.push({ v: 'summary', id }); }}><span class="icbox"><I n="image" s={20} /></span><span class="tx"><b>Trip summary</b><span>Highlights, spends and photos</span></span></button>}
        <button class="row" onClick={() => { setMenu(false); setDel(true); }}><span class="icbox" style={{ color: 'var(--bad)' }}><I n="trash" s={20} /></span><span class="tx"><b style={{ color: 'var(--bad)' }}>Delete trip</b><span>Removes it from this phone</span></span></button>
      </div>
    </Sheet>}
    {edit && <EditTrip app={app} t={t} close={() => setEdit(false)} />}
    {del && <Confirm title="Delete this trip?" text={`${t.name}, with its plan, tickets, spends and photos, will be removed from this phone. This can’t be undone.`} onClose={() => setDel(false)} onYes={() => { app.set(n => { n.trips = n.trips.filter(x => x.id !== id); }); nav.pop(); app.say('Trip deleted'); }} />}
  </div>;
}

function EditTrip({ app, t, close }) {
  const [name, setName] = useState(t.name);
  const [start, setStart] = useState(t.start);
  const [days, setDays] = useState(t.days);
  const [from, setFrom] = useState(t.from);
  const [budget, setBudget] = useState(t.budget);
  const save = () => {
    app.updTrip(t.id, x => {
      x.name = name.trim() || x.name; x.start = start; x.from = from; x.budget = Math.max(0, +budget || 0);
      if (days > x.days) for (let i = x.days; i < days; i++) x.plan.push({ title: '', stops: [] });
      if (days < x.days) { x.plan = x.plan.slice(0, days); x.tickets.forEach(k => { if (k.day >= days) k.day = days - 1; }); }
      x.days = days;
    });
    close(); app.say('Trip updated');
  };
  const lost = t.plan.slice(days).reduce((n, d) => n + d.stops.length, 0);
  return <Sheet title="Edit trip" onClose={close} footer={<><button class="btn secondary grow" onClick={close}>Cancel</button><button class="btn primary grow" onClick={save}>Save</button></>}>
    <label class="field"><span>Trip name</span><div class="input"><input value={name} onInput={e => setName(e.target.value)} maxLength={50} /></div></label>
    <label class="field"><span>Start date</span><div class="input"><input type="date" value={start} onInput={e => e.target.value && setStart(e.target.value)} /></div></label>
    <div class="field"><span>Days</span><Stepper value={days} min={1} max={21} onChange={setDays} label={`${days} day${days > 1 ? 's' : ''}`} /></div>
    {lost > 0 && <p class="err">{lost} stop{lost > 1 ? 's' : ''} on the removed days will be deleted.</p>}
    <label class="field"><span>Starting from</span><div class="input"><select value={from} onChange={e => setFrom(e.target.value)}>{CITIES.map(c => <option>{c.name}</option>)}</select></div></label>
    <label class="field"><span>Budget per person</span><div class="input">₹<input type="number" inputMode="numeric" value={budget} onInput={e => setBudget(e.target.value)} /></div></label>
  </Sheet>;
}

function Overview({ app, t, upd, go }) {
  const { s, nav } = app;
  const d = byId(t.destId);
  const st = tripStatus(t);
  const [day, setDay] = useState(st.k === 'live' ? st.day - 1 : 0);
  const [pack, setPack] = useState(false);
  const planned = t.plan.filter(x => x.stops.length).length;
  const stops = t.plan.reduce((n, x) => n + x.stops.length, 0);
  const tr = travel(cityByName(t.from) || homeOf(s), d);
  const todo = needs(t);
  const packed = t.packing.filter(x => x.done).length;
  const m = Number(t.start.slice(5, 7));
  const f = fit(d, m);
  const sug = todo[0] ? { text: todo[0].text, sub: todo[0].sub, act: todo[0].action, go: () => go(todo[0].kind === 'ticket' ? 'tickets' : todo[0].kind === 'plan' ? 'plan' : 'money') }
    : packed < t.packing.length && st.k !== 'past' ? { text: `Pack for ${d.name}`, sub: `${t.packing.length - packed} things left on your list`, act: 'Open', go: () => setPack(true) }
      : { text: f.level >= 2 ? `${MONTHS[m - 1]} is a ${f.label.toLowerCase()} for ${d.name}` : `${d.name} in ${MONTHS[m - 1]}`, sub: d.note || d.highlights[0], act: 'See place', go: () => nav.push({ v: 'place', id: d.id, month: m }) };
  const cur = t.plan[day];
  return <>
    <div class="sec-h"><div><span class="over">{fmtRange(t.start, t.days)}</span><h3>Your days</h3></div><span class="pill">{planned} of {t.days} planned</span></div>
    <div class="hs">{t.plan.map((x, i) => <button class={'daychip' + (day === i ? ' on' : '')} onClick={() => setDay(i)}><span>Day {i + 1}</span><b>{fmtDate(addDays(t.start, i), { weekday: 'short' })} {fmtDate(addDays(t.start, i), { day: 'numeric' })}</b><i class={x.stops.length ? '' : 'e'} /></button>)}</div>
    <div class="card" style={{ marginTop: 8 }}>
      <div class="dh" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px' }}><span class="num">{day + 1}</span><span style={{ flex: 1 }}><b>{cur.title || (cur.stops[0]?.title) || 'Nothing planned yet'}</b><div class="small muted">{fmtDate(addDays(t.start, day), { weekday: 'long', day: 'numeric', month: 'short' })}</div></span></div>
      {cur.stops.slice(0, 4).map(x => <div class="stoprow"><span class="tm">{x.time}</span><span class="tt" style={{ textDecoration: x.done ? 'line-through' : '' }}>{x.title}</span></div>)}
      <button class="stoprow" style={{ color: 'var(--ink2)', fontWeight: 600 }} onClick={() => go('plan')}>{cur.stops.length ? `See full plan${cur.stops.length > 4 ? ` · ${cur.stops.length - 4} more` : ''}` : 'Plan this day'}<span style={{ marginLeft: 'auto' }}><I n="right" s={16} /></span></button>
    </div>
    <div class="stats" style={{ marginTop: 16 }}>
      <div class="stat"><span class="h"><I n={tr?.mode === 'flight' ? 'plane' : tr?.mode === 'train' ? 'train' : 'bus'} s={16} />Travel</span><b>{tr ? (tr.km < 60 ? '—' : tr.label.replace(/^~/, '').replace(' by road', '').replace(' by train', '').replace(' flight', '')) : '—'}</b><span>{tr ? `${t.from || 'Home'} → ${d.name}` : 'Set a start city'}</span></div>
      <div class="stat"><span class="h"><I n="pin" s={16} />Stops</span><b>{stops}</b><span>across {t.days} days</span></div>
      <div class="stat"><span class="h"><I n="wallet" s={16} />Est. cost</span><b>{money(t.budget)}</b><span>per person</span></div>
    </div>
    <section class="sec">
      <div class="suggest"><span class="ib"><I n="sparkles" s={20} /></span><span style={{ flex: 1 }}><span class="xs" style={{ color: 'var(--brand-ink)', fontWeight: 700 }}>Tripr suggests</span><div><b>{sug.text}</b></div><div class="small muted">{sug.sub}</div></span><button class="btn s primary" onClick={sug.go}>{sug.act}</button></div>
    </section>
    <section class="sec"><div class="card list">
      <button class="row" onClick={() => setPack(true)}><span class="icbox"><I n="checklist" s={20} /></span><span class="tx"><b>Packing list</b><span>{packed} of {t.packing.length} packed</span></span><I n="right" s={18} /></button>
      <button class="row" onClick={() => go('tickets')}><span class="icbox"><I n="ticket" s={20} /></span><span class="tx"><b>Tickets</b><span>{t.tickets.length} added{todo.find(x => x.kind === 'ticket') ? ' · some missing' : ''}</span></span><I n="right" s={18} /></button>
      <button class="row" onClick={() => go('money')}><span class="icbox"><I n="wallet" s={20} /></span><span class="tx"><b>Spent so far</b><span>{money(t.expenses.reduce((n, e) => n + e.amount, 0))} in total · you {money(spentBy(t, 'me'))}</span></span><I n="right" s={18} /></button>
      <button class="row" onClick={() => nav.push({ v: 'flights', to: d.air, from: cityByName(t.from)?.air })}><span class="icbox"><I n="plane" s={20} /></span><span class="tx"><b>Find flights</b><span>Cheapest fares for these dates</span></span><I n="right" s={18} /></button>
      <button class="row" onClick={() => nav.push({ v: 'place', id: d.id, month: m })}><span class="icbox"><I n="info" s={20} /></span><span class="tx"><b>About {d.name}</b><span>Weather, highlights, stays</span></span><I n="right" s={18} /></button>
    </div></section>
    {pack && <PackingSheet app={app} t={t} upd={upd} close={() => setPack(false)} />}
  </>;
}

export function Summary({ app, id }) {
  const { s, nav } = app;
  const t = s.trips.find(x => x.id === id);
  const cover = useFile(t?.coverFile);
  if (!t) return <div><AppBar title="Trip" back={nav.pop} /><div class="empty"><h3>This trip was deleted</h3></div></div>;
  const d = byId(t.destId);
  const total = t.expenses.reduce((n, e) => n + e.amount, 0);
  const cats = EXP_CATS.map(([k, l, ic]) => ({ k, l, ic, v: t.expenses.filter(e => e.cat === k).reduce((n, e) => n + e.amount, 0) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  const stops = t.plan.reduce((n, x) => n + x.stops.length, 0);
  return <div style={{ paddingBottom: 40 }}>
    <div class="hero" style={{ height: 420 }}>
      <Img src={cover?.url || placeCover(t.destId)} fallback={placeArt(t.destId)} />
      <div class="shade" />
      <div class="bar"><button class="ibtn glass" onClick={nav.pop} aria-label="Back"><I n="back" /></button></div>
      <div class="in"><span class="pill-on-photo"><i />Memories</span><h1>{t.name}</h1><div style={{ opacity: .92 }}>{fmtRange(t.start, t.days)} · {t.members.length} travellers</div></div>
    </div>
    <div class="sheet-top" style={{ padding: '24px 24px 0' }}>
      <div class="stats"><div class="stat"><b>{t.days}</b><span>days</span></div><div class="stat"><b>{stops}</b><span>stops</span></div><div class="stat"><b>{t.photos.length}</b><span>photos</span></div><div class="stat"><b>{money(total / Math.max(1, t.members.length))}</b><span>each</span></div></div>
      {t.photos.length > 0 ? <section class="sec"><h3 style={{ marginBottom: 12 }}>Photos</h3><PhotoGrid app={app} t={t} list={t.photos.slice(0, 12)} /></section>
        : <section class="sec"><button class="dashed" onClick={() => nav.push({ v: 'trip', id, tab: 'photos' })}><I n="image" s={18} />Add your trip photos</button></section>}
      {cats.length > 0 && <section class="sec"><h3 style={{ marginBottom: 8 }}>Where the money went</h3><div class="bars">{cats.map(c => <div class="b"><span class="icbox"><I n={c.ic} s={18} /></span><div class="tx"><div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{c.l}</b><span>{money(c.v)}</span></div><div class="track"><i style={{ width: `${c.v / total * 100}%` }} /></div></div></div>)}</div></section>}
      <section class="sec"><h3 style={{ marginBottom: 8 }}>Day by day</h3><div class="card">{t.plan.map((x, i) => <div class="stoprow" style={i === 0 ? { borderTop: 0 } : null}><span class="tm"><b>Day {i + 1}</b></span><span class="tt small">{x.stops.map(y => y.title).join(' · ') || '—'}</span></div>)}</div></section>
      <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
        <button class="btn secondary grow" onClick={() => nav.push({ v: 'new', destId: t.destId })}>Plan again</button>
        <button class="btn primary grow" onClick={() => nav.push({ v: 'sharepost', tripId: t.id })}>Post this trip</button>
      </div>
    </div>
  </div>;
}
