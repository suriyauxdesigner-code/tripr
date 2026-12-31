import { useState } from 'preact/hooks';
import { I, Img, MonthStrip, Sheet, AppBar, Stepper } from '../ui.jsx';
import { byId, why, travel, links, money, flightLinks, fit, MONTHS, todayISO, addDays, fmtDate, fmtRange } from '../logic.js';
import { placeCover, placeArt, placeImg, CREDITS } from '../img.js';
import { homeOf, newTrip, fromSeedPlan } from '../model.js';
import { READY } from '../seed.js';
import { AIRPORTS, CITIES, VIBES } from '../data.js';
import { share, open } from '../native.js';

export function Place({ app, id, month: m0, ready }) {
  const { s, nav, set, say } = app;
  const d = byId(id);
  const m = m0 || new Date().getMonth() + 1;
  const home = homeOf(s);
  const tr = travel(home, d);
  const saved = s.saved.includes(id);
  const r = READY.find(x => x.id === ready) || READY.find(x => x.destId === id);
  const L = links(d, home, null, d.days);
  const [copy, setCopy] = useState(null);
  const cr = CREDITS[id];
  const f = fit(d, m);
  const bestMonths = d.best.map(x => MONTHS[x - 1].slice(0, 3)).join(', ');
  return <div style={{ paddingBottom: 100 }}>
    <div class="hero" style={{ height: 380 }}>
      <Img src={placeCover(id)} fallback={placeArt(id)} alt={d.name} />
      <div class="shade" />
      <div class="bar"><button class="ibtn glass" onClick={nav.pop} aria-label="Back"><I n="back" /></button>
        <div class="r">
          <button class="ibtn glass" aria-label="Share" onClick={async () => { const r = await share({ title: d.name, text: `${d.name}, ${d.area} — ${d.blurb} Best in ${bestMonths}.` }); if (r === 'copied') say('Copied to share'); }}><I n="share" /></button>
          <button class="ibtn glass" aria-label={saved ? 'Remove from saved' : 'Save'} aria-pressed={saved} onClick={() => { set(n => { n.saved = saved ? n.saved.filter(x => x !== id) : [...n.saved, id]; }); say(saved ? 'Removed from saved places' : 'Saved to your places'); }}><span style={{ color: saved ? 'var(--brand)' : '' }}><I n="bookmark" /></span></button>
        </div></div>
      <div class="in" style={{ bottom: 44 }}>
        <span class="pill-on-photo"><i />{f.label} in {MONTHS[m - 1]}</span>
        <h1>{d.name}</h1>
        <div style={{ opacity: .92 }}>{d.area}{d.abroad ? '' : ', India'}</div>
      </div>
    </div>
    <div class="sheet-top" style={{ padding: '24px 24px 0' }}>
      <p style={{ fontSize: 16 }}>{d.blurb}</p>
      <div class="whys" style={{ marginTop: 12 }}>{why(d, m, home).map(c => <span class={'pill' + (c.startsWith('Not') ? ' bad' : '')}>{c}</span>)}{d.tags.slice(0, 3).map(t => <span class="pill">{VIBES.find(v => v.id === t)?.name || t}</span>)}</div>

      <div class="stats" style={{ marginTop: 20 }}>
        <div class="stat"><span class="h"><I n="calendar" s={16} />Ideal</span><b>{d.days} days</b><span>for a first visit</span></div>
        <div class="stat"><span class="h"><I n="wallet" s={16} />Spend</span><b>{money(d.budget)}</b><span>a day, per person</span></div>
        <div class="stat"><span class="h"><I n="route" s={16} />From you</span><b>{tr ? (tr.km < 60 ? 'Here' : `${tr.km.toLocaleString('en-IN')} km`) : '—'}</b><span>{tr ? tr.label.replace('~', 'about ') : 'Set your city'}</span></div>
      </div>

      <section class="sec"><h3 style={{ marginBottom: 12 }}>When to go</h3><MonthStrip d={d} m={m} /><p class="small muted" style={{ marginTop: 10 }}>Best in {bestMonths}.{d.avoid.length ? ` Skip ${d.avoid.map(x => MONTHS[x - 1].slice(0, 3)).join(', ')}.` : ''}</p></section>

      <section class="sec"><h3 style={{ marginBottom: 8 }}>Don’t miss</h3>
        <div class="card list">{d.highlights.map((h, i) => <div class="row"><span class="num" style={{ width: 28, height: 28, fontSize: 13 }}>{i + 1}</span><span class="tx"><b>{h}</b></span></div>)}</div>
        {d.note && <div class="suggest" style={{ marginTop: 12 }}><span class="ib"><I n="info" s={20} /></span><span class="small">{d.note}</span></div>}
      </section>

      {r && <section class="sec">
        <div class="sec-h"><div><span class="over"><I n="star" s={12} /> {r.rating} · {r.copies} people copied this</span><h3>{r.name}</h3></div></div>
        <div class="card">{r.plan.map((day, i) => <div class="stoprow" style={i === 0 ? { borderTop: 0 } : null}><span class="tm"><b>Day {i + 1}</b></span><span class="tt small">{day.map(x => x.title).join(' · ')}</span></div>)}</div>
        <button class="btn secondary full" style={{ marginTop: 12 }} onClick={() => setCopy(r)}><I n="copy" s={18} />Copy this plan · {money(r.cost)} per person</button>
      </section>}

      <section class="sec"><h3 style={{ marginBottom: 4 }}>Getting there & stays</h3>
        <p class="small muted" style={{ marginBottom: 10 }}>Tripr doesn’t sell tickets. These open the booking site with your search filled in.</p>
        <div class="card list">
          {!d.abroad || home ? <button class="row" onClick={() => nav.push({ v: 'flights', to: d.air, from: home?.air })}><span class="icbox"><I n="plane" s={20} /></span><span class="tx"><b>Find the cheapest flights</b><span>{home?.air && home.air !== d.air ? `${home.air} → ${d.air} (${AIRPORTS[d.air] || d.air})` : `Nearest airport: ${AIRPORTS[d.air] || d.air}`}</span></span><I n="right" s={18} /></button> : null}
          {[...L.stays, ...L.other].map(x => <button class="row" onClick={() => open(x.url)}><span class="icbox"><I n={x.name.includes('Map') ? 'map' : x.name.includes('IRCTC') ? 'train' : 'bed'} s={20} /></span><span class="tx"><b>{x.name}</b><span>{x.name.includes('Map') ? 'See it on Google Maps' : x.name.includes('IRCTC') ? 'Search trains' : `Stays in ${d.name}`}</span></span><I n="external" s={18} /></button>)}
        </div>
      </section>
      {cr && <p class="xs muted" style={{ marginTop: 20 }}>Photo: {cr.author || 'Wikimedia Commons'}{cr.license ? `, ${cr.license}` : ''}, via Wikimedia Commons.</p>}
    </div>
    <div class="bottom" style={{ position: 'fixed', left: 0, right: 0, maxWidth: 480, margin: '0 auto' }}>
      <button class="btn secondary" onClick={() => nav.push({ v: 'ask', destId: id })}><I n="sparkles" s={18} />Ask</button>
      <button class="btn primary grow" onClick={() => nav.push({ v: 'new', destId: id })}>Plan a trip here</button>
    </div>
    {copy && <CopyPlan app={app} destId={id} plan={copy.plan} days={copy.days} cost={copy.cost} name={copy.name} close={() => setCopy(null)} />}
  </div>;
}

// Pick a start date and make a trip from a ready plan or a post.
export function CopyPlan({ app, destId, plan, days, cost, name, close }) {
  const d = byId(destId);
  const firstGood = () => { const now = new Date(); for (let i = 0; i < 12; i++) { const mm = (now.getMonth() + i) % 12 + 1; if (d.best.includes(mm) || d.ok.includes(mm)) { if (i === 0) return addDays(todayISO(), 14); const y = now.getFullYear() + ((now.getMonth() + i) >= 12 ? 1 : 0); return `${y}-${String(mm).padStart(2, '0')}-06`; } } return addDays(todayISO(), 14); };
  const [start, setStart] = useState(firstGood());
  const [n, setN] = useState(days);
  const go = () => {
    let id;
    app.set(s => { const t = newTrip(s, { destId, start, days: n, plan: fromSeedPlan(plan), budget: Math.round(cost / days * n), name: name && !/with the gang/i.test(name) ? `${d.name} trip` : undefined }); id = t.id; s.trips.push(t); });
    close(); app.nav.reset({ v: 'trip', id }, 'trips'); app.say('Plan copied. Change anything you like.');
  };
  const mm = Number(start.slice(5, 7));
  const f = fit(d, mm);
  return <Sheet title="Copy this plan" onClose={close} footer={<button class="btn primary full l" onClick={go}>Create trip</button>}>
    <p class="muted">You get your own copy of every day and stop. Nothing is shared until you invite people.</p>
    <label class="field"><span>Start date</span><div class="input"><input type="date" value={start} min={todayISO()} onInput={e => e.target.value && setStart(e.target.value)} /></div></label>
    <p class={'small ' + (f.level < 0 ? 'neg' : 'muted')}>{fmtRange(start, n)} · {f.label} for {d.name} in {MONTHS[mm - 1]}</p>
    <div class="field"><span>Days</span><Stepper value={n} min={1} max={14} onChange={setN} label={`${n} day${n > 1 ? 's' : ''}`} /></div>
  </Sheet>;
}

const airportList = () => {
  const m = new Map(Object.entries(AIRPORTS));
  for (const c of CITIES) if (!m.has(c.air)) m.set(c.air, c.name);
  return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
};

export function Flights({ app, from: f0, to: t0 }) {
  const home = homeOf(app.s);
  const [from, setFrom] = useState(f0 || home?.air || 'BLR');
  const [to, setTo] = useState(t0 || 'GOI');
  const [date, setDate] = useState(addDays(todayISO(), 21));
  const [ret, setRet] = useState('');
  const [round, setRound] = useState(true);
  const [pax, setPax] = useState(1);
  const list = airportList();
  const r = round ? (ret || addDays(date, 3)) : '';
  const res = flightLinks({ from, to, date, ret: r, pax });
  const Sel = ({ v, set, label }) => <label class="field" style={{ flex: 1, margin: 0 }}><span>{label}</span><div class="input"><select value={v} onChange={e => set(e.target.value)}>{list.map(([c, n]) => <option value={c}>{n} ({c})</option>)}</select></div></label>;
  return <div style={{ paddingBottom: 40 }}>
    <AppBar title="Find flights" back={app.nav.pop} />
    <div class="pad">
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: 8 }}>
        <Sel v={from} set={setFrom} label="From" />
        <button class="ibtn" aria-label="Swap" style={{ marginBottom: 4 }} onClick={() => { setFrom(to); setTo(from); }}><I n="route" s={18} /></button>
        <Sel v={to} set={setTo} label="To" />
      </div>
      <div class="seg" style={{ marginTop: 16 }}><button class={round ? 'on' : ''} onClick={() => setRound(true)}>Return</button><button class={!round ? 'on' : ''} onClick={() => setRound(false)}>One way</button></div>
      <div style={{ display: 'flex', gap: 8 }}>
        <label class="field" style={{ flex: 1 }}><span>Depart</span><div class="input"><input type="date" value={date} min={todayISO()} onInput={e => e.target.value && setDate(e.target.value)} /></div></label>
        {round && <label class="field" style={{ flex: 1 }}><span>Return</span><div class="input"><input type="date" value={r} min={date} onInput={e => setRet(e.target.value)} /></div></label>}
      </div>
      <div class="field"><span>Travellers</span><Stepper value={pax} min={1} max={9} onChange={setPax} label={`${pax} adult${pax > 1 ? 's' : ''}`} /></div>
      {from === to ? <p class="err">Pick two different airports.</p> : <>
        <h3 style={{ margin: '24px 0 4px' }}>{AIRPORTS[from] || from} → {AIRPORTS[to] || to}</h3>
        <p class="small muted" style={{ marginBottom: 12 }}>{fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}{round ? ` – ${fmtDate(r, { weekday: 'short', day: 'numeric', month: 'short' })}` : ' · one way'} · {pax} adult{pax > 1 ? 's' : ''}. Each site opens with live prices, cheapest first where it can.</p>
        <div class="card list">{res.map(x => <button class="row" onClick={() => open(x.url)}><span class="icbox brand"><I n="plane" s={20} /></span><span class="tx"><b>{x.name}</b><span>{x.sub}</span></span><I n="external" s={18} /></button>)}</div>
        <div class="suggest" style={{ marginTop: 16 }}><span class="ib"><I n="info" s={20} /></span><span class="small">Fares are usually lowest on Tuesdays and Wednesdays, and 3–6 weeks before domestic trips. Google Flights shows a price graph for nearby dates.</span></div>
      </>}
    </div>
  </div>;
}
