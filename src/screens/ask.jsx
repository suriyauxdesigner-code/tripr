import { useState, useRef, useEffect } from 'preact/hooks';
import { I, Img, AppBar, Chip, Seg, Stepper, Sheet } from '../ui.jsx';
import { byId, askDraft, INTERESTS, money, MONTHS, ALL, DESTINATIONS, homeRows, fit, todayISO, addDays, tripStatus, settleUp, guessCat, uid, fmtDate, needs } from '../logic.js';
import { REGIONS, AIRPORTS, CITIES } from '../data.js';
import { homeOf, newTrip, cityByName } from '../model.js';
import { placeCover, placeArt } from '../img.js';
import { sortTrips } from './home.jsx';
import { shareOf } from './trip-money.jsx';

const WHO = [['solo', 'Just me'], ['couple', 'As a couple'], ['friends', 'With friends'], ['family', 'With family']];
const PACES = [['relaxed', 'Relaxed', '2–3 things a day, slow mornings'], ['balanced', 'Balanced', 'A good mix of plans and free time'], ['packed', 'Packed', 'See as much as possible']];

export function Ask({ app, destId, days: d0 }) {
  const { s, nav } = app;
  const home = homeOf(s);
  const [q, setQ] = useState(0);
  const [a, setA] = useState({ who: 'friends', scope: 'domestic', region: 'all', destId: destId || null, budget: 8000, days: d0 || (destId ? Math.min(5, byId(destId).days) : 3), month: new Date().getMonth() + 1, interests: (s.profile.vibes || []).filter(v => INTERESTS.some(i => i[0] === v)), pace: 'balanced', seed: 0 });
  const [draft, setDraft] = useState(null);
  const [openD, setOpenD] = useState(new Set([0]));
  const set = (k, v) => setA({ ...a, [k]: v });
  const make = (na = a) => { const r = askDraft(na, home); setDraft(r); setOpenD(new Set([0])); };
  const chips = [WHO.find(w => w[0] === a.who)[1], a.destId ? byId(a.destId).name : a.scope === 'abroad' ? 'Abroad' : (REGIONS.find(r => r.id === a.region)?.name || 'Anywhere in India'), q > 2 && `${a.days} days`, q > 1 && `${money(a.budget)} pp`].filter(Boolean);

  if (draft) {
    const d = draft.dest;
    const save = () => {
      let id;
      const people = a.who === 'solo' ? [] : [];
      const start = (() => { const now = new Date(); const y = now.getFullYear() + (a.month < now.getMonth() + 1 ? 1 : 0); const iso = `${y}-${String(a.month).padStart(2, '0')}-${a.month === now.getMonth() + 1 ? String(Math.min(28, now.getDate() + 14)).padStart(2, '0') : '08'}`; return iso < todayISO() ? addDays(todayISO(), 14) : iso; })();
      app.set(n => { const t = newTrip(n, { destId: d.id, start, days: a.days, plan: draft.plan, budget: draft.cost, status: 'draft', name: `${d.name} · ${a.days} days`, members: people }); id = t.id; n.trips.push(t); });
      nav.reset({ v: 'trip', id }, 'trips'); app.say('Saved to your drafts. Add dates and friends when you’re ready.');
    };
    return <div style={{ paddingBottom: 100 }}>
      <AppBar title="Your draft" back={() => setDraft(null)} />
      <div class="pad">
        <div class="cover" style={{ height: 200 }}><Img src={placeCover(d.id)} fallback={placeArt(d.id)} /><div class="shade" /><div class="in"><div style={{ fontSize: 24, fontWeight: 700 }}>{d.name} · {a.days} days</div><div style={{ opacity: .9 }}>{d.area} · {fit(d, a.month).label} in {MONTHS[a.month - 1]}</div></div></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '14px 0' }}><span class="ai-tag"><I n="sparkles" s={14} />Tripr suggestion · built from verified places</span></div>
        <div class="stats"><div class="stat"><span class="h"><I n="calendar" s={16} />Days</span><b>{a.days}</b></div><div class="stat"><span class="h"><I n="pin" s={16} />Stops</span><b>{draft.stops}</b></div><div class="stat"><span class="h"><I n="wallet" s={16} />Est. cost</span><b>{money(draft.cost)}</b><span>per person</span></div></div>
        {draft.cost > a.budget && <p class="small neg" style={{ marginTop: 10 }}>About {money(draft.cost - a.budget)} over your budget. Try fewer days or a relaxed pace.</p>}
        <div style={{ marginTop: 16 }}>{draft.plan.map((p, i) => { const on = openD.has(i); return <div class="daycard"><button class="dh" onClick={() => { const n = new Set(openD); on ? n.delete(i) : n.add(i); setOpenD(n); }}><span class="num">{i + 1}</span><span style={{ flex: 1 }}><span class="small muted">Day {i + 1}</span><div><b>{p.title}</b></div></span><span class="pill">{p.stops.length} stops</span><I n={on ? 'up' : 'down'} s={18} /></button>{on && p.stops.map(x => <div class="stoprow"><span class="tm">{x.time}</span><span class="tt">{x.title}</span></div>)}</div>; })}</div>
        <p class="small muted">Times are suggestions. Everything is editable once you save it.</p>
      </div>
      <div class="bottom" style={{ position: 'fixed', left: 0, right: 0, maxWidth: 480, margin: '0 auto' }}>
        <button class="btn secondary" onClick={() => { const na = { ...a, seed: a.seed + 1 }; setA(na); make(na); }}><I n="sparkles" s={18} />Regenerate</button>
        <button class="btn primary grow" onClick={save}>Save as draft trip</button>
      </div>
    </div>;
  }

  const Q = [
    () => <><h2>Who’s going?</h2><div class="opts" style={{ marginTop: 16 }}>{WHO.map(([k, l]) => <button class={'opt' + (a.who === k ? ' on' : '')} onClick={() => set('who', k)}><span class="tx"><b>{l}</b></span><span class="radio" /></button>)}</div></>,
    () => <><h2>Where to?</h2><p class="muted" style={{ marginTop: 6 }}>Pick a region and Tripr chooses the best place for your month, or name the place.</p>
      <div style={{ marginTop: 16 }}><Seg value={a.destId ? 'place' : a.scope} options={[['domestic', 'India'], ['abroad', 'Abroad'], ['place', 'A place']]} onChange={v => v === 'place' ? setA({ ...a, destId: a.destId || 'rishikesh' }) : setA({ ...a, scope: v, destId: null })} /></div>
      {a.destId ? <label class="field"><span>Place</span><div class="input"><select value={a.destId} onChange={e => set('destId', e.target.value)}>{[...ALL].sort((x, y) => x.name.localeCompare(y.name)).map(d => <option value={d.id}>{d.name}</option>)}</select></div></label>
        : a.scope === 'domestic' && <div class="chips" style={{ marginTop: 16 }}>{[{ id: 'all', name: 'Surprise me' }, ...REGIONS].map(r => <Chip on={a.region === r.id} onClick={() => set('region', r.id)}>{r.name}</Chip>)}</div>}</>,
    () => <><h2>What’s your budget per person?</h2>
      <div class="big-amt">{money(a.budget)}</div>
      <input class="range" type="range" min="3000" max="25000" step="500" value={a.budget} onInput={e => set('budget', +e.target.value)} aria-label="Budget per person" />
      <div style={{ display: 'flex', justifyContent: 'space-between' }} class="xs muted"><span>₹3k</span><span>₹25k</span></div>
      <div class="chips" style={{ marginTop: 16 }}>{[[4500, 'Under ₹5k'], [8000, '₹5–10k'], [12500, '₹10–15k'], [25000, 'No limit']].map(([v, l]) => <Chip on={a.budget === v} onClick={() => set('budget', v)}>{l}</Chip>)}</div>
      <div class="suggest" style={{ marginTop: 20 }}><span class="ib"><I n="info" s={20} /></span><span class="small">Stay, food and local travel for the whole trip. Getting there isn’t included.</span></div></>,
    () => <><h2>How long, and when?</h2>
      <div class="field" style={{ marginTop: 20 }}><span>Days</span><Stepper value={a.days} min={1} max={10} onChange={v => set('days', v)} label={`${a.days} day${a.days > 1 ? 's' : ''}`} /></div>
      <div class="field"><span>Month</span><div class="chips">{MONTHS.map((m, i) => <Chip s on={a.month === i + 1} onClick={() => set('month', i + 1)}>{m.slice(0, 3)}</Chip>)}</div></div>
      {a.destId && <p class={'small ' + (fit(byId(a.destId), a.month).level < 0 ? 'neg' : 'muted')}>{fit(byId(a.destId), a.month).label} for {byId(a.destId).name} in {MONTHS[a.month - 1]}.</p>}</>,
    () => <><h2>What do you enjoy?</h2><p class="muted" style={{ marginTop: 6 }}>Pick as many as you like.</p><div class="chips" style={{ marginTop: 16 }}>{INTERESTS.map(([k, l]) => <Chip on={a.interests.includes(k)} onClick={() => set('interests', a.interests.includes(k) ? a.interests.filter(x => x !== k) : [...a.interests, k])}>{l}</Chip>)}</div></>,
    () => <><h2>What pace suits you?</h2><div class="opts" style={{ marginTop: 16 }}>{PACES.map(([k, l, sub]) => <button class={'opt' + (a.pace === k ? ' on' : '')} onClick={() => set('pace', k)}><span class="tx"><b>{l}</b><span>{sub}</span></span><span class="radio" /></button>)}</div></>,
  ];
  return <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
    <AppBar title="Ask Tripr" sub={`Question ${q + 1} of 6`} back={() => q ? setQ(q - 1) : nav.pop()} close={!q} />
    <div class="progress"><i style={{ width: `${(q + 1) / 6 * 100}%` }} /></div>
    <div class="pad" style={{ flex: 1, paddingTop: 16 }}>
      <div class="chips" style={{ marginBottom: 20 }}>{chips.map(c => <span class="pill">{c}</span>)}</div>
      {Q[q]()}
    </div>
    <div class="bottom">{q > 0 && <button class="btn secondary" onClick={() => setQ(q - 1)}>Back</button>}<button class="btn primary l grow" onClick={() => q < 5 ? setQ(q + 1) : make()}>{q < 5 ? 'Next' : 'Make my draft'}</button></div>
  </div>;
}

// ---------- The Ask bar: quick answers and actions from your own trips ----------
const num = t => { const m = t.replace(/,/g, '').match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k)?/i); return m ? Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1)) : 0; };
const findPlace = t => { const s = t.toLowerCase(); return ALL.find(d => s.includes(d.name.toLowerCase().split(/[ &–-]/)[0]) && d.name.length > 3) || ALL.find(d => s.includes(d.id)); };

export function Assistant({ app, ctx, close }) {
  const { s, nav } = app;
  const trips = sortTrips(s.trips).filter(t => tripStatus(t).k !== 'past');
  const trip = s.trips.find(t => t.id === ctx) || trips[0] || null;
  const [msgs, setMsgs] = useState([{ me: false, text: trip ? `Hi ${s.profile.name.split(' ')[0]}! Ask me anything about ${trip.name}, or plan something new.` : `Hi ${s.profile.name.split(' ')[0]}! I can plan a trip, suggest places for any month, or find flights.` }]);
  const [txt, setTxt] = useState('');
  const end = useRef();
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);
  const home = homeOf(s);
  const go = v => { close(); nav.push(v); };

  const answer = (q) => {
    const t = q.toLowerCase();
    const place = findPlace(t);
    const mi = MONTHS.findIndex(m => t.includes(m.toLowerCase()) || new RegExp(`\\b${m.slice(0, 3).toLowerCase()}\\b`).test(t));
    const dm = t.match(/(\d+)\s*(day|night)/); const days = dm ? +dm[1] : /weekend/.test(t) ? 2 : null;
    if (/(split|add|paid|spent on|expense)/.test(t) && num(t) && !/how much|total/.test(t)) {
      if (!trip) return { text: 'Create a trip first, then I can add spends to it.', acts: [['New trip', () => go({ v: 'new' })]] };
      const amt = num(t);
      const title = (q.replace(/[₹\d,]+(\.\d+)?\s*k?/gi, '').replace(/\b(split|add|paid|for|rs\.?|inr|rupees|between|among|everyone|all|the|a|i)\b/gi, '').replace(/\s+/g, ' ').trim() || 'Spend').replace(/^./, c => c.toUpperCase());
      return { text: `Add ${money(amt)} for “${title}” to ${trip.name}, paid by you and split equally between ${trip.members.length}? That’s ${money(amt / trip.members.length)} each.`, acts: [['Add it', () => { app.updTrip(trip.id, x => { x.expenses.push({ id: uid(), title, amount: amt, paidBy: 'me', split: [], cat: guessCat(title), day: tripStatus(x).k === 'live' ? tripStatus(x).day - 1 : 0, at: Date.now() }); }); setMsgs(m => [...m, { me: false, text: `Added. You’re owed ${money(amt - amt / trip.members.length)} by the others.` }]); }], ['Open Money', () => go({ v: 'trip', id: trip.id, tab: 'money' })]] };
    }
    if (/(owe|settle|balance)/.test(t)) {
      if (!trip) return { text: 'No active trip yet.' };
      const o = settleUp(trip);
      const nm = id => { const m = trip.members.find(x => x.id === id); return m?.me ? 'You' : m?.name.split(' ')[0]; };
      return { text: o.length ? o.map(x => `${nm(x.from)} → ${nm(x.to)}: ${money(x.amount)}`).join('\n') : `Everyone is square on ${trip.name}.`, acts: [['Settle up', () => go({ v: 'trip', id: trip.id, tab: 'money' })]] };
    }
    if (/(how much|spent|total|budget)/.test(t)) {
      if (!trip) return { text: 'No active trip yet.' };
      const tot = trip.expenses.reduce((n, e) => n + e.amount, 0); const mine = shareOf(trip, 'me');
      return { text: `${trip.name}: ${money(tot)} spent in total. Your share is ${money(mine)} of your ${money(trip.budget)} budget (${Math.round(mine / (trip.budget || 1) * 100)}%).`, acts: [['See spends', () => go({ v: 'trip', id: trip.id, tab: 'money' })]] };
    }
    if (/(ticket|pnr|bus|train|boarding)/.test(t) && trip && !/flight/.test(t)) {
      const ms = needs(trip).find(n => n.kind === 'ticket');
      return { text: `${trip.tickets.length} ticket${trip.tickets.length === 1 ? '' : 's'} saved for ${trip.name}.${trip.tickets.slice(0, 3).map(k => `\n• Day ${k.day + 1}: ${k.title}${k.ref ? ` (${k.ref})` : ''}`).join('')}${ms ? `\n${ms.text} (${ms.sub}).` : ''}`, acts: [['Open tickets', () => go({ v: 'trip', id: trip.id, tab: 'tickets' })]] };
    }
    if (/(next|today|now|what's on|whats on|plan for)/.test(t) && trip && !place) {
      const st = tripStatus(trip); const di = st.k === 'live' ? st.day - 1 : 0; const day = trip.plan[di];
      const nowT = new Date().toTimeString().slice(0, 5);
      const nx = st.k === 'live' ? day.stops.find(x => !x.done && x.time >= nowT) || day.stops.find(x => !x.done) : day.stops[0];
      return { text: nx ? `${st.k === 'live' ? 'Next up' : `Day 1 of ${trip.name} starts with`}: ${nx.title} at ${nx.time}.${day.stops.length > 1 ? ` ${day.stops.length} stops that day.` : ''}` : `Nothing planned for day ${di + 1} yet.`, acts: [['Open plan', () => go({ v: 'trip', id: trip.id, tab: 'plan' })]] };
    }
    if (/pack/.test(t) && trip) { const left = trip.packing.filter(x => !x.done); return { text: left.length ? `${left.length} things left to pack: ${left.slice(0, 5).map(x => x.text).join(', ')}${left.length > 5 ? '…' : '.'}` : 'All packed!', acts: [['Open trip', () => go({ v: 'trip', id: trip.id })]] }; }
    if (/(flight|fly|airfare)/.test(t)) {
      const to = place?.air || (trip && byId(trip.destId).air); const from = home?.air;
      return { text: to ? `I’ll open flight search ${from ? `from ${AIRPORTS[from] || from} ` : ''}to ${AIRPORTS[to] || to}. It hands you to Google Flights, Skyscanner and Kayak sorted by price.` : 'Where do you want to fly to?', acts: [['Find flights', () => go({ v: 'flights', to, from })]] };
    }
    if (/(when|best time|weather|season)/.test(t) && place) return { text: `${place.name}: best in ${place.best.map(m => MONTHS[m - 1].slice(0, 3)).join(', ')}.${place.avoid.length ? ` Skip ${place.avoid.map(m => MONTHS[m - 1].slice(0, 3)).join(', ')}.` : ''} ${place.note || ''}`.trim(), acts: [['See place', () => go({ v: 'place', id: place.id })]] };
    if (/(plan|trip|itinerary|go to|visit)/.test(t) && (place || days)) return { text: `Let’s plan ${place ? place.name : 'it'}${days ? ` for ${days} days` : ''}. Six quick questions and you get a day-by-day draft.`, acts: [['Start', () => go({ v: 'ask', destId: place?.id, days })]] };
    if (place) return { text: `${place.name}, ${place.area}: ${place.blurb} Ideal for ${place.days} days, about ${money(place.budget)} a day per person.`, acts: [['See place', () => go({ v: 'place', id: place.id })], ['Plan it', () => go({ v: 'ask', destId: place.id })]] };
    if (/(where|suggest|recommend|somewhere|go in)/.test(t) || mi >= 0) {
      const m = mi >= 0 ? mi + 1 : new Date().getMonth() + 1;
      const top = homeRows(m, home)[0].items.slice(0, 3);
      return { text: `Good in ${MONTHS[m - 1]}${home ? ` from ${home.name}` : ''}: ${top.map(d => d.name).join(', ')}.`, acts: top.map(d => [d.name, () => go({ v: 'place', id: d.id, month: m })]) };
    }
    return { text: 'I can help with: planning a trip, places for a month, best time to visit, flights, adding a spend (“split 600 dinner”), who owes whom, tickets, packing and what’s next.', acts: [] };
  };
  const send = (q) => { const v = (q ?? txt).trim(); if (!v) return; setTxt(''); setMsgs(m => [...m, { me: true, text: v }, { me: false, ...answer(v) }]); };
  const chips = trip ? ['What’s next?', 'Split 600 dinner', 'Who owes whom?', 'How much have we spent?', 'Missing tickets?'] : ['Plan a weekend', 'Where to go in ' + MONTHS[(new Date().getMonth() + 1) % 12], 'Cheap flights to Goa', 'Best time for Ladakh'];
  return <Sheet title="Ask Tripr" onClose={close} tall footer={<form style={{ display: 'flex', gap: 8, width: '100%' }} onSubmit={e => { e.preventDefault(); send(); }}><div class="input" style={{ flex: 1, height: 48 }}><input value={txt} onInput={e => setTxt(e.target.value)} placeholder="Plan a weekend, split a bill…" aria-label="Ask Tripr" /></div><button class="btn brand" style={{ height: 48 }} disabled={!txt.trim()} aria-label="Send"><I n="arrow" s={18} /></button></form>}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {msgs.map(m => <div style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
        <div style={{ padding: '10px 14px', borderRadius: 18, background: m.me ? 'var(--inv)' : 'var(--sunken)', color: m.me ? 'var(--on-inv)' : 'inherit', whiteSpace: 'pre-line', borderBottomRightRadius: m.me ? 6 : 18, borderBottomLeftRadius: m.me ? 18 : 6 }}>{m.text}</div>
        {m.acts?.length > 0 && <div class="chips" style={{ marginTop: 8 }}>{m.acts.map(([l, f]) => <button class="chip s" style={{ borderColor: 'var(--brand)', color: 'var(--brand-ink)' }} onClick={f}>{l}</button>)}</div>}
      </div>)}
      <div ref={end} />
    </div>
    {msgs.length < 3 && <div class="chips" style={{ marginTop: 16 }}>{chips.map(c => <button class="chip s" onClick={() => send(c.replace('?', ''))}>{c}</button>)}</div>}
  </Sheet>;
}
