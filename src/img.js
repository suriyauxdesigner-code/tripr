import { art } from './art.js';
import { byId } from './logic.js';

const local = import.meta.glob('./assets/img/*.jpg', { eager: true, query: '?url', import: 'default' });
const places = import.meta.glob('./assets/places/*.jpg', { eager: true, query: '?url', import: 'default' });
const creditsMod = import.meta.glob('./assets/credits.json', { eager: true, import: 'default' });
export const CREDITS = Object.values(creditsMod)[0] || {};

const name = p => p.split('/').pop().replace('.jpg', '');
const L = Object.fromEntries(Object.entries(local).map(([k, v]) => [name(k), v]));
const P = Object.fromEntries(Object.entries(places).map(([k, v]) => [name(k), v]));

// Our own photos (from the Tripr design) for places that have one.
const OWN = { manali: 'manali', kasol: 'kasol', jaipur: 'jaipur', udaipur: 'udaipur', coorg: 'coorg' };

// When a design photo isn't in the build, use a Wikimedia photo of the same place instead.
const STAND_IN = { hero: 'leh', welcome: 'leh', himachal: 'manali', manali: 'manali', kasol: 'kasol', 'kasol-cafe': 'kasol', trek: 'kasol', campfire: 'tirthan', hotspring: 'manali', jaipur: 'jaipur', udaipur: 'udaipur', 'udaipur-boat': 'udaipur', 'udaipur-rooftop': 'udaipur', 'udaipur-street': 'udaipur', 'goa-friends': 'northgoa', coorg: 'coorg' };
export const img = key => L[key] || (STAND_IN[key] && P[STAND_IN[key]]) || null;
export function placeImg(id) { return P[id] || (OWN[id] && L[OWN[id]]) || null; }
export const placeArt = id => { const d = byId(id); return d ? 'data:image/svg+xml;utf8,' + encodeURIComponent(art(d)) : null; };
// A photo key is either an own photo name ("goa-friends") or "place:<id>".
export function photo(key) {
  if (!key) return null;
  if (key.startsWith('place:')) { const id = key.slice(6); return placeImg(id) || placeArt(id); }
  return img(key);
}
export const placeCover = id => placeImg(id) || placeArt(id);
export const hasPlacePhotos = () => Object.keys(P).length > 0;
