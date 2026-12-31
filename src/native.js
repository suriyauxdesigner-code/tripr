// Phone features: back button, status bar, location and sharing. Works in the Android app
// and falls back to the browser's own APIs on the web.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Geolocation } from '@capacitor/geolocation';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

const native = Capacitor.isNativePlatform();

export const platform = {
  native,
  onBack(handler) {
    if (!native) return () => { };
    const sub = App.addListener('backButton', () => { if (!handler()) App.exitApp(); });
    return () => sub.then(s => s.remove());
  },
  // The app sits below the status bar; match its colour to the theme.
  statusBar() {
    if (!native) return;
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => { });
    StatusBar.setBackgroundColor({ color: dark ? '#0b0b0b' : '#ffffff' }).catch(() => { });
  },
};

// Returns { lat, lon } or throws { code: 'denied' | 'off' | 'unavailable' }.
export async function locate() {
  if (native) {
    try {
      let p = await Geolocation.checkPermissions();
      if (p.location !== 'granted' && p.coarseLocation !== 'granted') p = await Geolocation.requestPermissions({ permissions: ['coarseLocation'] });
      if (p.location !== 'granted' && p.coarseLocation !== 'granted') throw { code: 'denied' };
      // Wi-Fi/mobile location first (fast); if the phone has none, fall back to GPS.
      let pos;
      try { pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }); }
      catch (e) { if (/disabled|location services/i.test(e?.message || '')) throw e; pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 }); }
      return { lat: pos.coords.latitude, lon: pos.coords.longitude };
    } catch (e) {
      if (e?.code === 'denied') throw e;
      throw { code: /disabled|location services/i.test(e?.message || '') ? 'off' : 'unavailable' };
    }
  }
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej({ code: 'unavailable' });
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      e => rej({ code: e.code === 1 ? 'denied' : 'unavailable' }), { timeout: 12000, maximumAge: 600000 });
  });
}

export async function share({ title, text, url }) {
  try {
    if (native) { await Share.share({ title, text, url, dialogTitle: title }); return 'shared'; }
    if (navigator.share) { await navigator.share({ title, text, url }); return 'shared'; }
  } catch (e) { if (e?.name === 'AbortError' || /cancel/i.test(e?.message || '')) return 'cancelled'; }
  try { await navigator.clipboard.writeText([text, url].filter(Boolean).join('\n')); return 'copied'; } catch (e) { return 'failed'; }
}

// External links: the Android app hands them to the browser or the right app (UPI, Maps); the web opens a new tab.
export function open(url) {
  if (native || /^(upi|tel|mailto|intent):/.test(url)) { window.location.href = url; return; }
  window.open(url, '_blank', 'noopener');
}

// Save a file: on the phone it opens the share sheet (Save to Files, Drive, WhatsApp…); on the web it downloads.
import { Filesystem, Directory } from '@capacitor/filesystem';
const b64 = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob); });
export async function saveFile(blob, name, title = name) {
  if (native) {
    const w = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
    await Share.share({ title, files: [w.uri], dialogTitle: title }).catch(() => { });
    return 'shared';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

// Share several files at once (e.g. "Download all" photos). Falls back to one download per file on the web.
export async function saveFiles(items, title = 'Tripr photos') {
  if (native) {
    const uris = [];
    for (const { blob, name } of items) uris.push((await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache })).uri);
    await Share.share({ title, files: uris, dialogTitle: title }).catch(() => { });
    return 'shared';
  }
  for (const { blob, name } of items) { await saveFile(blob, name); await new Promise(r => setTimeout(r, 300)); }
  return 'downloaded';
}
export const upiLink = ({ pa, pn, am, tn }) => `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${Math.round(am)}&cu=INR&tn=${encodeURIComponent(tn || 'Tripr')}`;
