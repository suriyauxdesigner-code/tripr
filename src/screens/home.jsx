import { useMemo, useState } from 'preact/hooks';
import { I, Img, Avatar, PlaceCard, TripCover, Sheet, Chip, AppBar } from '../ui.jsx';
import { homeRows, needs, tripStatus, notifications, MONTHS, byId, money, nearestCity, fmtRange } from '../logic.js';
import { homeOf, fromSeedPlan, newTrip } from '../model.js';
import { photo, placeCover, placeArt } from '../img.js';
import { READY, POSTS, PEOPLE } from '../seed.js';
import { CITIES } from '../data.js';
import { locate } from '../native.js';

const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export function sortTrips(trips) {
  const order = { live: 0, upcoming: 1, draft: 2, past: 3 };
  return [...trips].sort((a, b) => order[tripStatus(a).k] - order[tripStatus(b).k] || (tripStatus(a).k === 'past' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start)));
}

export function Home({ app }) {
  const { s, nav } = app;
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [pick, setPick] = useState(false);
  const home = homeOf(s);
  const rows = useMemo(() => homeRows(month, home), [month, home?.name]);
  const active = sortTrips(s.trips).filter(t => ['live', 'upcoming'].includes(tripStatus(t).k));
  const next = active[0];
  const todo = next ? needs(next).slice(0, 3) : [];
  const past = s.trips.filter(t => tripStatus(t).k === 'past');
  const unread = notifications(s).filter(n => !s.readNotes.includes(n.id)).length;
  const open = id => nav.push({ v: 'place', id, month });
  const doNeed = n => nav.push({ v: 'trip', id: next.id, tab: n.kind === 'ticket' ? 'tickets' : n.kind === 'plan' ? 'plan' : n.kind === 'fund' ? 'money' : 'money', act: n.kind });

  return <div class="with-dock">
    <div class="top">
      <div><div class="muted">{greet()}</div><h2 style={{ fontSize: 26 }}>{s.profile.name}</h2></div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button class="ibtn rel" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} onClick={() => nav.push({ v: 'notifs' })}><I n="bell" />{unread > 0 && <i class="badge-dot" />}</button>
        <button onClick={() => nav.go('profile')} aria-label="Profile"><Avatar name={s.profile.name} fileId={s.profile.photo} size={44} /></button>
      </div>
    </div>

    <div class="pad">
      {next ? <section class="sec" style={{ marginTop: 12 }}>
        <div class="sec-h"><h3>{tripStatus(next).k === 'live' ? 'Happening now' : 'Your next trip'}</h3>{active.length > 1 && <button class="small muted" onClick={() => nav.go('trips')}>{active.length} trips</button>}</div>
        <TripCover t={next} onOpen={() => nav.push({ v: 'trip', id: next.id })} />
      </section> : <section class="sec" style={{ marginTop: 12 }}>
        <div class="cover" style={{ height: 220 }}>
          <Img src={photo('hero')} alt="" /><div class="shade" />
          <div class="in"><div style={{ fontSize: 24, fontWeight: 700 }}>Where to next?</div><p style={{ opacity: .9, margin: '4px 0 12px' }}>Plan a trip with friends: dates, tickets, money and photos in one place.</p>
            <div style={{ display: 'flex', gap: 8 }}><button class="btn photo" onClick={() => nav.push({ v: 'new' })}>New trip</button><button class="btn photo-o" onClick={() => nav.push({ v: 'ask' })}>Ask Tripr</button></div></div>
        </div>
      </section>}

      {todo.length > 0 && <section class="sec">
        <div class="sec-h"><div><span class="over">{next.name}</span><h3>Needs you</h3></div><span class="pill brand">{todo.length}</span></div>
        <div class="card list">{todo.map(n => <div class="row">
          <span class="icbox brand"><I n={n.kind === 'ticket' ? 'ticket' : n.kind === 'plan' ? 'calendar' : 'wallet'} s={20} /></span>
          <span class="tx"><b>{n.text}</b><span>{n.sub}</span></span>
          <button class="btn s secondary" onClick={() => doNeed(n)}>{n.action}</button>
        </div>)}</div>
      </section>}

      <section class="sec">
        <button class="row card" style={{ borderRadius: 999, padding: '10px 14px' }} onClick={() => setPick(true)}>
          <I n="pin" s={18} /><span class="tx"><b class="small">{home ? `From ${home.name}` : 'Set your city'} · {MONTHS[month - 1]}</b></span><span class="small muted">Change</span>
        </button>
      </section>

      {rows.map(r => <section class="sec">
        <div class="sec-h"><div><span class="over">{r.sub}</span><h3>{r.title}</h3></div><button class="small muted" onClick={() => nav.push({ v: 'search', month, preset: r.id })}>See all</button></div>
        <div class="hs">{r.items.map(d => <PlaceCard d={d} m={month} home={home} onOpen={open} />)}</div>
      </section>)}

      <section class="sec">
        <div class="sec-h"><div><span class="over">Copy a plan, change anything</span><h3>Ready-made trips</h3></div></div>
        <div class="hs">{READY.map(r => <button class="pcard" onClick={() => nav.push({ v: 'place', id: r.destId, month, ready: r.id })}>
          <div class="imgw"><Img src={placeCover(r.destId)} fallback={placeArt(r.destId)} /><span class="tag pill-on-photo"><I n="star" s={12} /> {r.rating}</span></div>
          <div><b>{r.name}</b><div class="small muted">{r.days} days · {money(r.cost)} per person · {r.copies} copies</div></div>
        </button>)}</div>
      </section>

      <section class="sec">
        <div class="sec-h"><div><span class="over">From people you follow</span><h3>Your friends went here</h3></div><button class="small muted" onClick={() => nav.go('explore')}>Explore</button></div>
        <div class="hs">{POSTS.filter(p => s.follows.includes(p.by)).concat(POSTS.filter(p => !s.follows.includes(p.by))).slice(0, 6).map(p => <button class="pcard" style={{ width: 200 }} onClick={() => nav.push({ v: 'post', id: p.id })}>
          <div class="imgw" style={{ aspectRatio: '4/5' }}><Img src={photo(p.photos[0])} fallback={placeArt(p.destId)} /></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Avatar name={PEOPLE[p.by].name} photo={PEOPLE[p.by].img} size={24} /><span class="small"><b>{PEOPLE[p.by].short}</b> · {byId(p.destId).name}</span></div>
        </button>)}</div>
      </section>

      {past.length > 0 && <section class="sec">
        <div class="sec-h"><div><span class="over">Trips you’ve finished</span><h3>From your memories</h3></div><button class="small muted" onClick={() => nav.push({ v: 'memories' })}>All</button></div>
        <div class="hs">{past.map(t => <div style={{ width: 280 }}><TripCover t={t} height={190} onOpen={() => nav.push({ v: 'summary', id: t.id })} /></div>)}</div>
      </section>}
    </div>

    {pick && <PlaceMonth app={app} month={month} setMonth={setMonth} close={() => setPick(false)} />}
  </div>;
}

function PlaceMonth({ app, month, setMonth, close }) {
  const [busy, setBusy] = useState('');
  const [q, setQ] = useState('');
  const cur = app.s.profile.home;
  const setHome = n => app.set(s => { s.profile.home = n; });
  const findMe = async () => {
    setBusy('Finding you…');
    try { const p = await locate(); const c = nearestCity(p.lat, p.lon); setHome(c.city.name); setBusy(`Set to ${c.city.name}${c.km > 150 ? ` (nearest we know, ${c.km} km)` : ''}`); }
    catch (e) { setBusy(e.code === 'denied' ? 'Location permission was declined. Pick a city below.' : 'Couldn’t get your location. Pick a city below.'); }
  };
  return <Sheet title="Suggestions for" onClose={close} tall footer={<button class="btn primary full" onClick={close}>Done</button>}>
    <div class="label">Month</div>
    <div class="chips">{MONTHS.map((m, i) => <Chip s on={month === i + 1} onClick={() => setMonth(i + 1)}>{m.slice(0, 3)}</Chip>)}</div>
    <div class="label">Starting from</div>
    <button class="btn secondary full" onClick={findMe}><I n="locate" s={18} />Use my location</button>
    {busy && <p class="hint">{busy}</p>}
    <div class="search" style={{ marginTop: 12 }}><I n="search" s={18} /><input placeholder="Search cities" value={q} onInput={e => setQ(e.target.value)} /></div>
    <div class="card list" style={{ marginTop: 10 }}>{CITIES.filter(c => (c.name + c.state).toLowerCase().includes(q.toLowerCase())).map(c => <button class="row" onClick={() => setHome(c.name)}><span class="tx"><b>{c.name}</b><span>{c.state}</span></span>{cur === c.name && <I n="check" />}</button>)}</div>
  </Sheet>;
}

export function Notifications({ app }) {
  const { s, nav, set } = app;
  const list = notifications(s);
  const unread = list.filter(n => !s.readNotes.includes(n.id));
  return <div class="with-dock-s">
    <AppBar title="Notifications" back={nav.pop} right={unread.length ? <button class="btn s ghost" onClick={() => set(n => { n.readNotes = [...new Set([...n.readNotes, ...list.map(x => x.id)])]; })}>Read all</button> : null} />
    {list.length === 0 ? <div class="empty"><span class="icbox"><I n="bell" /></span><h3>You’re all caught up</h3><p class="muted">Trip reminders, missing tickets and payments show up here.</p></div>
      : <div class="pad"><div class="card list">{list.map(n => {
        const isNew = !s.readNotes.includes(n.id);
        return <button class="row" onClick={() => { set(x => { if (!x.readNotes.includes(n.id)) x.readNotes.push(n.id); }); nav.push(n.icon === 'image' ? { v: 'summary', id: n.trip } : { v: 'trip', id: n.trip, tab: n.tab || 'overview' }); }}>
          <span class="icbox brand"><I n={n.icon} s={20} /></span>
          <span class="tx"><b style={{ fontWeight: isNew ? 700 : 500 }}>{n.title}</b><span>{n.sub}</span></span>
          {isNew ? <i style={{ width: 8, height: 8, borderRadius: 8, background: 'var(--brand)', flex: 'none' }} /> : <I n="right" s={16} />}
        </button>;
      })}</div></div>}
  </div>;
}
