// Everything is saved on the phone: app data in localStorage, photos and ticket files in IndexedDB.
import { useEffect, useState } from 'preact/hooks';

const KEY = 'tripr.v2';
export const blank = () => ({
  profile: null, trips: [], saved: [], likes: [], myPosts: [], comments: {}, replies: {}, follows: ['nikhil'], readNotes: [], version: 2,
});

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.trips)) return { ...blank(), ...s };
  } catch (e) { }
  return blank();
}
export function persist(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }

// ---------- Files ----------
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('tripr-files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const urls = new Map();
export async function putFile(blob) {
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const d = await db();
  await new Promise((res, rej) => { const t = d.transaction('files', 'readwrite'); t.objectStore('files').put(blob, id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  return id;
}
export async function fileUrl(id) {
  if (!id) return null;
  if (urls.has(id)) return urls.get(id);
  const d = await db();
  const blob = await new Promise(res => { const r = d.transaction('files').objectStore('files').get(id); r.onsuccess = () => res(r.result); r.onerror = () => res(null); });
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urls.set(id, { url: u, type: blob.type });
  return urls.get(id);
}
export async function delFile(id) {
  const d = await db();
  d.transaction('files', 'readwrite').objectStore('files').delete(id);
  if (urls.has(id)) { URL.revokeObjectURL(urls.get(id).url); urls.delete(id); }
}
export function useFile(id) {
  const [f, setF] = useState(id && urls.get(id) || null);
  useEffect(() => { let on = true; if (id) fileUrl(id).then(x => on && setF(x)); else setF(null); return () => { on = false; }; }, [id]);
  return f;
}

// Shrink big phone photos before saving (keeps storage small, still sharp on a phone screen).
export function shrink(file, max = 1600, q = 0.85) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return Promise.resolve(file);
  return new Promise(res => {
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      if (k === 1 && file.size < 900000) { URL.revokeObjectURL(u); return res(file); }
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(u); res(b || file); }, 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(u); res(file); };
    img.src = u;
  });
}

export function storageUse() {
  return navigator.storage?.estimate ? navigator.storage.estimate() : Promise.resolve(null);
}
