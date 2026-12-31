// Backup to one JSON file (with photos and ticket files inside), and restore from it.
import { fileUrl, putFile } from './store.js';

const toData = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

export async function makeBackup(s) {
  const ids = new Set();
  for (const t of s.trips) {
    t.tickets.forEach(x => x.fileId && ids.add(x.fileId));
    t.photos.forEach(x => ids.add(x.fileId));
    t.coverFile && ids.add(t.coverFile);
  }
  (s.myPosts || []).forEach(p => (p.files || []).forEach(f => ids.add(f)));
  s.profile?.photo && ids.add(s.profile.photo);
  const files = {};
  for (const id of ids) {
    const f = await fileUrl(id);
    if (f) files[id] = await toData(await (await fetch(f.url)).blob());
  }
  const out = JSON.stringify({ app: 'tripr', version: 2, at: new Date().toISOString(), state: s, files });
  return new Blob([out], { type: 'application/json' });
}

export async function restoreBackup(file) {
  let j;
  try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('That file isn’t a Tripr backup.'); }
  if (j?.app !== 'tripr' || !j.state?.trips) throw new Error('That file isn’t a Tripr backup.');
  const map = {};
  for (const [id, data] of Object.entries(j.files || {})) {
    const blob = await (await fetch(data)).blob();
    map[id] = await putFile(blob);
  }
  const s = j.state;
  const re = id => map[id] || id;
  for (const t of s.trips) {
    t.tickets.forEach(x => { if (x.fileId) x.fileId = re(x.fileId); });
    t.photos.forEach(x => { x.fileId = re(x.fileId); });
    if (t.coverFile) t.coverFile = re(t.coverFile);
  }
  (s.myPosts || []).forEach(p => { p.files = (p.files || []).map(re); });
  if (s.profile?.photo) s.profile.photo = re(s.profile.photo);
  return s;
}

