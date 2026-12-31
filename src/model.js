// Trip model and the actions that change it.
import { byId, uid, todayISO, addDays, packingFor, draftPlan, guessCat } from './logic.js';
import { CITIES } from './data.js';

export const ME = 'me';
export const cityByName = n => CITIES.find(c => c.name === n) || null;
export const homeOf = s => cityByName(s.profile?.home) || null;
export const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

export function newTrip(s, { destId, places, from, start, days = 3, members = [], plan, budget, status = 'upcoming', name, fund }) {
  const d = byId(destId);
  const me = { id: ME, name: s.profile?.name || 'You', me: true, upi: s.profile?.upi || '' };
  const others = members.filter(Boolean).map(n => typeof n === 'string' ? { id: uid(), name: n } : { id: n.id || uid(), ...n });
  const all = [me, ...others];
  const p = (plan || draftPlan(d, days)).slice(0, days);
  while (p.length < days) p.push({ stops: [] });
  return {
    id: uid(), name: name || (others.length ? `${d.name} with the gang` : `${d.name} trip`), destId, places: places?.length ? places : [destId],
    from: from || s.profile?.home || '', start: start || addDays(todayISO(), 14), days, status, members: all,
    plan: p.map((x, i) => ({ title: x.title || '', stops: (x.stops || x).map(st => ({ id: uid(), time: st.time || '', title: st.title, note: st.note || '', done: false })) })),
    tickets: [], expenses: [], settlements: [], photos: [], packing: packingFor(d),
    fund: fund || { on: false, target: 0, paid: [] }, budget: budget || d.budget * days, code: code(),
    createdAt: Date.now(), updatedAt: Date.now(), coverFile: null,
  };
}

// A plan in the seed format ([[{time,title}]]) to the trip format.
export const fromSeedPlan = plan => plan.map(day => ({ title: day[0]?.title || '', stops: day }));

// The sample trip from the Tripr design, so every screen has something real to show.
export function sampleTrip(s) {
  const start = addDays(todayISO(), 5);
  const t = newTrip(s, {
    destId: 'kasol', name: 'Kasol with the gang', from: 'Delhi', start, days: 5,
    members: [{ name: 'Nikhil Chaudhari', img: 'avatar-nikhil' }, { name: 'Ananya Rao' }, { name: 'Priya', img: 'avatar-priya' }, { name: 'Sneha' }, { name: 'Dev' }],
    plan: [
      { title: 'Travel day', stops: [{ time: '21:30', title: 'Overnight bus from Delhi', note: 'HRTC Volvo, ISBT Kashmere Gate' }] },
      { title: 'Arrive and settle in', stops: [{ time: '09:00', title: 'Reach Kasol', note: '' }, { time: '11:00', title: 'Check in at Alpine Riverside Hostel' }, { time: '16:00', title: 'Riverside cafés' }, { time: '18:30', title: 'Chalal trail walk' }] },
      { title: 'Kheerganga trek', stops: [{ time: '08:30', title: 'Drive to Barshaini' }, { time: '09:30', title: 'Start Kheerganga trek' }, { time: '16:00', title: 'Hot spring at the top' }, { time: '20:00', title: 'Campfire' }] },
      { title: '', stops: [] },
      { title: 'Last morning and home', stops: [] },
    ],
    budget: 18400, fund: { on: true, target: 3000, paid: [ME] },
  });
  const [me, nikhil, ananya, priya, sneha, dev] = t.members.map(m => m.id);
  t.fund.paid = [me, nikhil, ananya, priya];
  t.tickets = [
    { id: uid(), type: 'bus', title: 'Overnight bus · HRTC Volvo', from: 'Delhi', fromCode: 'DEL', to: 'Kasol', toCode: 'KSL', dep: '21:30', arr: '09:00', dur: '11h 30m', day: 0, ref: 'HR-82341', seat: '12A–17B', who: t.members.map(m => m.id), note: 'Board at ISBT Kashmere Gate, platform 54.' },
    { id: uid(), type: 'stay', title: 'Alpine Riverside Hostel', from: 'Check-in', fromCode: '11:00', to: 'Check-out', toCode: '10:00', day: 1, ref: 'ARH-2291', seat: '2 dorm rooms', who: t.members.map(m => m.id), note: 'Pay balance at the desk.' },
    { id: uid(), type: 'activity', title: 'Kheerganga camp tents', from: 'Barshaini', fromCode: 'BSH', to: 'Kheerganga', toCode: 'KGA', dep: '09:30', arr: '15:30', dur: '6h trek', day: 2, ref: 'KG-118', seat: '3 tents', who: t.members.map(m => m.id), note: '' },
  ];
  const E = (title, amount, paidBy, cat, day) => ({ id: uid(), title, amount, paidBy, split: [], cat: cat || guessCat(title), day, at: Date.now() });
  t.expenses = [E('HRTC Volvo tickets', 8640, me, 'travel', 0), E('Hostel advance', 4200, nikhil, 'stay', 1), E('Dinner at Moon Dance Café', 2340, priya, 'food', 1)];
  t.sample = true;
  return t;
}

export function addPhotosToTrip(t, fileIds, day) {
  for (const f of fileIds) t.photos.push({ id: uid(), fileId: f, day: day ?? null, at: Date.now() });
}
