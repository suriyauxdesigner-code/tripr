import { DESTINATIONS, ABROAD, ALL, CITIES, MONTHS, PACKING } from './data.js';
export { DESTINATIONS, ABROAD, ALL, CITIES, MONTHS };

export const byId = id => ALL.find(x => x.id === id);

export function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function nearestCity(lat, lon) {
  let best = CITIES[0], bd = Infinity;
  for (const c of CITIES) { const k = km({ lat, lon }, c); if (k < bd) { bd = k; best = c; } }
  return { city: best, km: bd };
}

// Rough door-to-door estimate, shown with a "~".
export function travel(home, dest) {
  if (!home) return null;
  const k = km(home, dest);
  if (k < 60) return { km: k, label: 'In your city' };
  if (k < 380) return { km: k, mode: 'road', label: `~${Math.max(1, Math.round(k / 50))} h by road` };
  if (k < 800 && !dest.abroad) return { km: k, mode: 'train', label: `~${Math.round(k / 55)} h by train` };
  const h = Math.round((1.5 + k / 750) * 2) / 2;
  return { km: k, mode: 'flight', label: `~${h} h flight` };
}

export function fit(dest, m) {
  if (dest.best.includes(m)) return { level: 3, label: 'Best time' };
  if (dest.ok.includes(m)) return { level: 2, label: 'Good time' };
  if (dest.avoid.includes(m)) return { level: -1, label: 'Not ideal' };
  return { level: 1, label: 'Okay' };
}

export function season(m) {
  if ([12, 1, 2].includes(m)) return { id: 'winter', name: 'Winter' };
  if ([3, 4, 5].includes(m)) return { id: 'summer', name: 'Summer' };
  if ([6, 7, 8, 9].includes(m)) return { id: 'monsoon', name: 'Monsoon' };
  return { id: 'autumn', name: 'After the rains' };
}

const OPPOSITE = {
  south: ['north', 'northeast'], north: ['south', 'islands', 'northeast'], west: ['east', 'northeast', 'north'],
  east: ['west', 'south', 'north'], northeast: ['west', 'south'], central: ['north', 'northeast', 'south'],
};

// Why-chips shown on a card: season fit, distance and the vibe that matters this month.
export function why(dest, m, home) {
  const out = [];
  const f = fit(dest, m);
  if (f.level >= 2) out.push(`${f.label} in ${MONTHS[m - 1].slice(0, 3)}`);
  if (f.level < 0) out.push(`Not ideal in ${MONTHS[m - 1].slice(0, 3)}`);
  const s = season(m).id;
  if (s === 'summer' && dest.tags.includes('cool')) out.push('Cool in summer');
  if (s === 'winter' && dest.tags.includes('beach')) out.push('Winter sun');
  if (s === 'winter' && dest.tags.includes('snow')) out.push('Snow season');
  if (s === 'monsoon' && dest.tags.includes('monsoon')) out.push('Monsoon special');
  const t = travel(home, dest);
  if (t) out.push(t.label);
  return out.slice(0, 3);
}

export function score(dest, m, home) {
  let s = fit(dest, m).level * 10;
  if (home) {
    if (dest.region !== home.region) s += 4;
    if ((OPPOSITE[home.region] || []).includes(dest.region)) s += 4;
    const k = km(home, dest);
    if (k < 80) s -= 30; // don't suggest your own city
  }
  const se = season(m).id;
  if (se === 'summer' && dest.tags.includes('cool')) s += 6;
  if (se === 'winter' && (dest.tags.includes('beach') || dest.tags.includes('snow'))) s += 4;
  if (se === 'monsoon' && dest.tags.includes('monsoon')) s += 6;
  return s;
}

// The rows on Home.
export function homeRows(m, home) {
  const pool = DESTINATIONS.filter(x => fit(x, m).level > 0 && (!home || km(home, x) > 80));
  const ranked = [...pool].sort((a, b) => score(b, m, home) - score(a, m, home));
  const rows = [];
  rows.push({ id: 'month', title: `Great in ${MONTHS[m - 1]}`, sub: home ? `Picked for where you are, ${home.name}` : 'Where the weather is right this month', items: ranked.slice(0, 8) });
  if (home) {
    const opp = OPPOSITE[home.region] || [];
    const diff = ranked.filter(x => opp.includes(x.region)).slice(0, 16);
    if (diff.length) rows.push({ id: 'different', title: 'Something different', sub: `A change from the ${home.region === 'northeast' ? 'Northeast' : home.region} — new food, new landscape`, items: diff });
    const near = [...pool].filter(x => km(home, x) < 420).sort((a, b) => km(home, a) - km(home, b)).slice(0, 16);
    if (near.length) rows.push({ id: 'weekend', title: 'Weekend getaways', sub: `Under 8 hours from ${home.name}`, items: near });
  }
  const se = season(m).id;
  const tag = { summer: 'cool', winter: 'beach', monsoon: 'monsoon', autumn: 'heritage' }[se];
  const title = { summer: 'Beat the heat', winter: 'Winter sun', monsoon: 'Monsoon specials', autumn: 'History after the rains' }[se];
  const seasonal = ranked.filter(x => x.tags.includes(tag)).slice(0, 16);
  if (seasonal.length) rows.push({ id: 'season', title, sub: `${season(m).name} picks`, items: seasonal });
  const abroad = [...ABROAD].filter(x => fit(x, m).level >= 2).sort((a, b) => fit(b, m).level - fit(a, m).level || a.budget - b.budget).slice(0, 8);
  if (abroad.length) rows.push({ id: 'abroad', title: 'Abroad this month', sub: 'Short-haul trips in their best season', items: abroad });
  // Keep rows varied: don't repeat a place that an earlier row already shows.
  const seen = new Set();
  for (const r of rows) {
    const fresh = r.items.filter(x => !seen.has(x.id));
    r.items = (fresh.length >= 3 ? fresh : r.items).slice(0, 8);
    r.items.forEach(x => seen.add(x.id));
  }
  return rows.filter(r => r.items.length);
}

export function search(opts, home) {
  const { scope = 'domestic', region = 'all', month, vibes = [], q = '', showAll = false, budget = 0 } = opts;
  let list = scope === 'abroad' ? ABROAD : DESTINATIONS;
  if (scope === 'domestic' && region !== 'all') list = list.filter(x => x.region === region);
  if (vibes.length) list = list.filter(x => vibes.every(v => x.tags.includes(v)));
  if (budget) list = list.filter(x => x.budget <= budget);
  if (q.trim()) {
    const s = q.trim().toLowerCase();
    list = list.filter(x => (x.name + ' ' + x.area + ' ' + x.tags.join(' ') + ' ' + x.highlights.join(' ')).toLowerCase().includes(s));
  } else if (!showAll) list = list.filter(x => fit(x, month).level > 0);
  return [...list].sort((a, b) => score(b, month, home) - score(a, month, home));
}

// ---------- Dates ----------
export const todayISO = () => { const d = new Date(); return iso(d); };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const fmtDate = (s, o = { day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-IN', o);
export const fmtRange = (s, n) => {
  const e = addDays(s, n - 1);
  const a = parse(s), b = parse(e);
  return a.getMonth() === b.getMonth() ? `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)}` : `${fmtDate(s)} – ${fmtDate(e)}`;
};
export const money = n => '₹' + Math.round(n).toLocaleString('en-IN');

// ---------- Booking links (we never book: we hand off to the partner site) ----------
export function links(dest, home, start, days) {
  const from = home?.air, to = dest.air;
  const ret = start ? addDays(start, Math.max(1, days - 1)) : null;
  const ymd = s => s.slice(2).replaceAll('-', '');
  const q = encodeURIComponent;
  const out = { flights: [], stays: [], other: [] };
  if (from && to && from !== to) {
    const gq = `Flights from ${from} to ${to}` + (start ? ` on ${start}` : '') + (ret ? ` returning ${ret}` : '');
    out.flights.push({ name: 'Google Flights', url: `https://www.google.com/travel/flights?q=${q(gq)}` });
    out.flights.push({ name: 'Skyscanner', url: `https://www.skyscanner.co.in/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${start ? ymd(start) + '/' : ''}${ret ? ymd(ret) + '/' : ''}` });
  }
  const place = `${dest.name}, ${dest.area}`;
  const ci = start ? `&checkin=${start}&checkout=${addDays(start, Math.max(1, days - 1))}` : '';
  out.stays.push({ name: 'Booking.com', url: `https://www.booking.com/searchresults.html?ss=${q(place)}${ci}&group_adults=2` });
  out.stays.push({ name: 'Airbnb', url: `https://www.airbnb.co.in/s/${q(place)}/homes${start ? `?checkin=${start}&checkout=${addDays(start, Math.max(1, days - 1))}` : ''}` });
  if (!dest.abroad) out.other.push({ name: 'Trains on IRCTC', url: 'https://www.irctc.co.in/nget/train-search' });
  out.other.push({ name: 'Map', url: `https://www.google.com/maps/search/?api=1&query=${q(place)}` });
  return out;
}

// ---------- Plans ----------
export function draftPlan(dest, days) {
  const h = dest.highlights;
  const plan = [];
  for (let i = 0; i < days; i++) {
    const stops = [];
    if (i === 0) {
      stops.push({ time: '10:00', title: `Arrive in ${dest.name}`, note: 'Check in and settle down' });
      stops.push({ time: '16:00', title: h[0], note: '' });
      stops.push({ time: '20:00', title: 'Dinner at a local favourite', note: '' });
    } else if (i === days - 1 && days > 1) {
      stops.push({ time: '09:00', title: 'Slow breakfast and last walk', note: '' });
      stops.push({ time: '13:00', title: 'Head home', note: '' });
    } else {
      stops.push({ time: '08:00', title: h[i % h.length], note: '' });
      stops.push({ time: '13:00', title: 'Lunch', note: '' });
      stops.push({ time: '15:30', title: h[(i + 1) % h.length], note: '' });
    }
    plan.push({ stops: stops.map(s => ({ ...s, id: uid() })) });
  }
  return plan;
}

export function packingFor(dest) {
  const set = new Set(PACKING.base);
  for (const t of dest.tags) (PACKING[t] || []).forEach(x => set.add(x));
  if (dest.abroad) PACKING.abroad.forEach(x => set.add(x));
  return [...set].map(t => ({ id: uid(), text: t, done: false }));
}

// ---------- Money ----------
export function balances(trip) {
  const b = Object.fromEntries(trip.members.map(m => [m.id, 0]));
  for (const e of trip.expenses) {
    const among = e.split.length ? e.split : trip.members.map(m => m.id);
    const share = e.amount / among.length;
    if (b[e.paidBy] !== undefined) b[e.paidBy] += e.amount;
    for (const id of among) if (b[id] !== undefined) b[id] -= share;
  }
  for (const s of trip.settlements || []) { if (b[s.from] !== undefined) b[s.from] += s.amount; if (b[s.to] !== undefined) b[s.to] -= s.amount; }
  return b;
}

export function settleUp(trip) {
  const b = balances(trip);
  const pos = Object.entries(b).filter(([, v]) => v > 0.5).map(([id, v]) => ({ id, v })).sort((a, c) => c.v - a.v);
  const neg = Object.entries(b).filter(([, v]) => v < -0.5).map(([id, v]) => ({ id, v: -v })).sort((a, c) => c.v - a.v);
  const out = [];
  let i = 0, j = 0;
  while (i < pos.length && j < neg.length) {
    const amt = Math.min(pos[i].v, neg[j].v);
    out.push({ from: neg[j].id, to: pos[i].id, amount: Math.round(amt) });
    pos[i].v -= amt; neg[j].v -= amt;
    if (pos[i].v < 0.5) i++;
    if (neg[j].v < 0.5) j++;
  }
  return out;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

// What a trip still needs: drives "Needs you" on Home and the notifications.
export function needs(trip) {
  const out = [];
  const dest = byId(trip.destId);
  const travelTickets = trip.tickets.filter(t => ['flight', 'train', 'bus'].includes(t.type));
  const missing = [];
  if (!travelTickets.some(t => t.day === 0)) missing.push('Day 1');
  if (trip.days > 1 && !travelTickets.some(t => t.day === trip.days - 1)) missing.push('Day ' + trip.days);
  if (missing.length) out.push({ kind: 'ticket', text: `Upload ${missing.length} missing ticket${missing.length > 1 ? 's' : ''}`, sub: `Travel for ${missing.join(' & ')}`, action: 'Upload' });
  if (trip.fund?.on) {
    const unpaid = trip.members.filter(m => !trip.fund.paid.includes(m.id));
    if (unpaid.length) out.push({ kind: 'fund', text: `${unpaid.length} haven’t paid the trip fund`, sub: `${unpaid.slice(0, 2).map(m => m.name.split(' ')[0]).join(' and ')}${unpaid.length > 2 ? ' +' + (unpaid.length - 2) : ''} · ${money(unpaid.length * trip.fund.target)} still to collect`, action: 'Remind' });
  }
  const empty = trip.plan.map((d, i) => d.stops.length ? null : i + 1).filter(Boolean);
  if (empty.length) out.push({ kind: 'plan', text: `Day${empty.length > 1 ? 's' : ''} ${empty.join(', ')} ${empty.length > 1 ? 'aren’t' : 'isn’t'} planned`, sub: 'Tripr can draft them for you', action: 'Plan' });
  const owed = settleUp(trip);
  if (owed.length) out.push({ kind: 'money', text: `${owed.length} payment${owed.length > 1 ? 's' : ''} to settle`, sub: money(owed.reduce((s, x) => s + x.amount, 0)) + ' in total', action: 'Settle' });
  return out;
}

export const tripEnd = t => addDays(t.start, t.days - 1);
export function tripStatus(t, today = todayISO()) {
  if (t.status === 'draft') return { k: 'draft', label: 'Draft' };
  const until = daysBetween(today, t.start);
  if (until > 0) return { k: 'upcoming', label: `Starts in ${until} day${until > 1 ? 's' : ''}`, until };
  const day = daysBetween(t.start, today) + 1;
  if (day <= t.days) return { k: 'live', label: `Day ${day} of ${t.days} · Live`, day };
  return { k: 'past', label: 'Completed' };
}

// ---------- Ask Tripr: the six-question planner ----------
const ACT = {
  mountains: ['Sunrise viewpoint', 'Easy village walk'], beach: ['Beach morning', 'Sunset at the beach'],
  heritage: ['Old town walk', 'Fort or museum visit'], food: ['Local food walk', 'Dinner at a local favourite'],
  adventure: ['Morning adventure activity'], spiritual: ['Temple visit', 'Evening aarti or prayer'],
  wildlife: ['Morning safari', 'Evening safari'], cool: ['Café afternoon'], city: ['Markets and street food'],
  offbeat: ['Homestay evening with locals'], snow: ['Snow point'], monsoon: ['Waterfall walk'],
};
const PACE = { relaxed: ['10:00', '14:00', '18:30'], balanced: ['09:00', '12:30', '15:30', '19:00'], packed: ['07:30', '10:00', '13:00', '16:00', '19:30'] };
export const INTERESTS = [['mountains', 'Mountains'], ['beach', 'Beaches'], ['heritage', 'History'], ['food', 'Food'], ['adventure', 'Adventure'], ['spiritual', 'Spiritual'], ['wildlife', 'Wildlife'], ['offbeat', 'Offbeat'], ['city', 'City life']];

export function pickPlace(a, home) {
  if (a.destId) return byId(a.destId);
  const pool = (a.scope === 'abroad' ? ABROAD : DESTINATIONS).filter(d => (a.region && a.region !== 'all' && a.scope !== 'abroad' ? d.region === a.region : true));
  const ranked = pool.map(d => {
    let s = score(d, a.month, home);
    s += a.interests.filter(i => d.tags.includes(i)).length * 6;
    if (a.budget) s -= Math.max(0, d.budget * a.days - a.budget) / 500;
    if (home && a.days <= 3) s -= km(home, d) / 250; // short trips stay closer
    if (d.days > a.days + 2) s -= 6;
    return { d, s };
  }).sort((x, y) => y.s - x.s);
  return ranked[a.seed % Math.min(3, ranked.length)]?.d || ranked[0]?.d;
}

export function askDraft(a, home) {
  const d = pickPlace(a, home);
  const times = PACE[a.pace] || PACE.balanced;
  const extra = [...new Set(a.interests.concat(d.tags).flatMap(t => ACT[t] || []))];
  const hl = [...d.highlights];
  const rot = (arr, n) => arr.length ? arr[n % arr.length] : null;
  const plan = [];
  let k = a.seed || 0, e = a.seed || 0;
  for (let i = 0; i < a.days; i++) {
    const stops = [];
    if (i === 0) {
      stops.push({ time: times[0], title: `Arrive in ${d.name}`, note: 'Check in and settle down' });
      if (times.length > 2) stops.push({ time: times[1], title: hl[0] });
      stops.push({ time: times[times.length - 1], title: 'Dinner at a local favourite' });
      plan.push({ title: 'Arrive and settle in', stops });
    } else if (i === a.days - 1 && a.days > 1) {
      stops.push({ time: times[0], title: 'Slow breakfast and a last walk' });
      stops.push({ time: times[Math.min(1, times.length - 1)], title: 'Head home' });
      plan.push({ title: 'Last morning and home', stops });
    } else {
      for (let j = 0; j < times.length; j++) {
        const t = j % 2 === 0 ? (hl[(k++ + 1) % hl.length]) : rot(extra, e++);
        stops.push({ time: times[j], title: j === Math.floor(times.length / 2) && times.length > 3 ? 'Lunch' : t });
      }
      plan.push({ title: stops[0].title, stops });
    }
  }
  const dedupe = plan.map(p => ({ ...p, stops: p.stops.filter((s, i, arr) => s.title && arr.findIndex(x => x.title === s.title) === i).map(s => ({ ...s, id: uid(), note: s.note || '' })) }));
  const perDay = Math.round(d.budget * ({ relaxed: 0.9, balanced: 1, packed: 1.1 }[a.pace] || 1));
  return { dest: d, plan: dedupe, cost: perDay * a.days, stops: dedupe.reduce((n, p) => n + p.stops.length, 0) };
}

// ---------- Flights: hand-off to sites that sort by price ----------
export function flightLinks({ from, to, date, ret, pax = 1 }) {
  if (!from || !to) return [];
  const ymd = s => s.slice(2).replaceAll('-', '');
  const q = encodeURIComponent;
  const out = [];
  out.push({ name: 'Google Flights', sub: 'Price graph and cheapest dates', url: `https://www.google.com/travel/flights?q=${q(`Flights from ${from} to ${to}${date ? ' on ' + date : ''}${ret ? ' returning ' + ret : ' one way'} for ${pax} adult${pax > 1 ? 's' : ''}`)}` });
  out.push({ name: 'Skyscanner', sub: 'Compares airlines and travel sites', url: `https://www.skyscanner.co.in/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${date ? ymd(date) + '/' : ''}${ret ? ymd(ret) + '/' : ''}?adultsv2=${pax}&rtn=${ret ? 1 : 0}` });
  out.push({ name: 'Kayak', sub: 'Sorted cheapest first', url: `https://www.kayak.co.in/flights/${from}-${to}/${date || ''}${ret ? '/' + ret : ''}/${pax}adults?sort=price_a` });
  return out;
}

export const EXP_CATS = [['travel', 'Travel', 'bus'], ['stay', 'Stays', 'bed'], ['food', 'Food', 'coffee'], ['activity', 'Activities', 'star'], ['other', 'Other', 'wallet']];
export function guessCat(title) {
  const t = title.toLowerCase();
  if (/(cab|taxi|bus|train|flight|fuel|petrol|auto|toll|bike|ferry|volvo)/.test(t)) return 'travel';
  if (/(hotel|stay|hostel|room|homestay|camp|villa|airbnb)/.test(t)) return 'stay';
  if (/(dinner|lunch|breakfast|food|cafe|café|chai|drinks|snack|thali|restaurant|maggi)/.test(t)) return 'food';
  if (/(ticket|entry|rafting|safari|trek|guide|activity|boat|scuba|ride)/.test(t)) return 'activity';
  return 'other';
}

// ---------- Notifications, made from real trip data ----------
export function notifications(state, today = todayISO()) {
  const out = [];
  for (const t of state.trips) {
    if (t.status === 'draft') continue;
    const st = tripStatus(t, today);
    const d = byId(t.destId);
    if (st.k === 'upcoming' && st.until <= 7) out.push({ id: `soon-${t.id}-${t.start}`, trip: t.id, icon: 'calendar', title: `${t.name} starts ${st.until === 1 ? 'tomorrow' : 'in ' + st.until + ' days'}`, sub: `${fmtRange(t.start, t.days)} · check tickets and packing`, when: 'Today' });
    if (st.k === 'live') out.push({ id: `live-${t.id}-${today}`, trip: t.id, icon: 'sun', title: `Day ${st.day} in ${d.name}`, sub: 'See today’s plan', when: 'Now' });
    if (st.k !== 'past') for (const n of needs(t)) out.push({ id: `${n.kind}-${t.id}-${n.text}`, trip: t.id, tab: n.kind === 'ticket' ? 'tickets' : n.kind === 'plan' ? 'plan' : 'money', icon: n.kind === 'ticket' ? 'ticket' : n.kind === 'plan' ? 'calendar' : 'wallet', title: n.text, sub: `${t.name} · ${n.sub}`, when: 'Open' });
    if (st.k === 'past' && daysBetween(tripEnd(t), today) <= 30) out.push({ id: `mem-${t.id}`, trip: t.id, icon: 'image', title: `Relive ${t.name}`, sub: 'Your trip memories are ready', when: fmtDate(tripEnd(t)) });
  }
  return out;
}
