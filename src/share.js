// Sharing a whole trip as one file (with ticket files inside), and opening one a friend sent.
import { fileUrl, putFile } from './store.js';
import { uid } from './logic.js';
import { ME } from './model.js';

const toData = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

export async function exportTrip(t, from) {
  const files = {};
  for (const k of t.tickets) if (k.fileId) { const f = await fileUrl(k.fileId); if (f) files[k.fileId] = await toData(await (await fetch(f.url)).blob()); }
  const trip = structuredClone(t);
  trip.photos = []; // photos stay on each phone; they're shared separately
  delete trip.sample;
  return new Blob([JSON.stringify({ app: 'tripr', kind: 'trip', version: 2, from, trip, files })], { type: 'application/json' });
}

function remap(t, a, b) {
  t.members.forEach(m => { if (m.id === a) m.id = b; });
  t.expenses.forEach(e => { if (e.paidBy === a) e.paidBy = b; e.split = e.split.map(x => x === a ? b : x); });
  (t.settlements || []).forEach(x => { if (x.from === a) x.from = b; if (x.to === a) x.to = b; });
  t.fund.paid = t.fund.paid.map(x => x === a ? b : x);
  t.tickets.forEach(k => { k.who = (k.who || []).map(x => x === a ? b : x); });
}

export async function importTrip(file, s) {
  let j;
  try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('That isn’t a Tripr trip file.'); }
  if (j?.app !== 'tripr' || j.kind !== 'trip' || !j.trip) throw new Error(j?.app === 'tripr' ? 'That’s a full backup. Open it from Profile → Backup instead.' : 'That isn’t a Tripr trip file.');
  const t = j.trip;
  const mine = s.trips.find(x => x.code === t.code);
  if (mine) t.id = mine.id; else t.id = uid();
  // The sender's "me" becomes a normal member; find (or add) you.
  const sender = t.members.find(m => m.id === ME);
  if (sender) { const nid = uid(); remap(t, ME, nid); delete sender.me; }
  const myName = (s.profile?.name || '').trim().toLowerCase();
  const match = t.members.find(m => m.name.trim().toLowerCase() === myName || m.name.trim().toLowerCase().split(' ')[0] === myName.split(' ')[0]);
  if (match) { remap(t, match.id, ME); match.me = true; match.name = s.profile.name; }
  else t.members.push({ id: ME, name: s.profile?.name || 'You', me: true });
  for (const k of t.tickets) if (k.fileId && j.files?.[k.fileId]) k.fileId = await putFile(await (await fetch(j.files[k.fileId])).blob()); else if (k.fileId) k.fileId = null;
  t.photos = mine?.photos || [];
  t.joinedFrom = j.from || '';
  t.updatedAt = Date.now();
  return t;
}
