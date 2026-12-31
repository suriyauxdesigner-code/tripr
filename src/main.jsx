import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import './styles.css';
import { load, persist } from './store.js';
import { Dock, Toast, Sheet, I } from './ui.jsx';
import { Welcome } from './screens/welcome.jsx';
import { Home, Notifications } from './screens/home.jsx';
import { Explore, PostView, Community, Thread, Person, Search, Saved, SharePost } from './screens/explore.jsx';
import { Place, Flights } from './screens/place.jsx';
import { Trips, NewTrip, JoinTrip } from './screens/trips.jsx';
import { Trip, Summary } from './screens/trip.jsx';
import { Ask, Assistant } from './screens/ask.jsx';
import { Profile, Memories, Credits, Prefs } from './screens/profile.jsx';
import { platform } from './native.js';

function App() {
  const [s, setS] = useState(load);
  const [tab, setTab] = useState('home');
  const [stack, setStack] = useState([]);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null); // global sheets: create, assistant
  const tRef = useRef();
  const sRef = useRef(s); sRef.current = s;
  const stackRef = useRef(stack); stackRef.current = stack;

  const set = fn => setS(prev => { const n = structuredClone(prev); fn(n); persist(n); return n; });
  const updTrip = (id, fn) => set(n => { const t = n.trips.find(x => x.id === id); if (t) { fn(t, n); t.updatedAt = Date.now(); } });
  const say = v => { clearTimeout(tRef.current); setToast(typeof v === 'string' ? { text: v } : v); tRef.current = setTimeout(() => setToast(null), (v.undo ? 6000 : 3000)); };
  const push = v => setStack(x => [...x, v]);
  const pop = () => setStack(x => x.slice(0, -1));
  const replace = v => setStack(x => [...x.slice(0, -1), v]);
  const reset = (v, t) => { if (t) setTab(t); setStack(v ? [v] : []); };
  const go = t => { setTab(t); setStack([]); };
  const app = { s, set, updTrip, say, nav: { push, pop, replace, reset, go, tab }, openSheet: setSheet };

  // Android back button: close a sheet, then go back a screen, then leave.
  useEffect(() => platform.onBack(() => {
    if (window.__sheetClose) { window.__sheetClose(); return true; }
    if (stackRef.current.length) { pop(); return true; }
    return false;
  }), []);
  useEffect(() => { platform.statusBar(stack.length && ['trip', 'place', 'post'].includes(stack[stack.length - 1].v) ? 'photo' : 'plain'); }, [stack]);

  if (!s.profile) return <div class="shell"><Welcome app={app} /><Toast t={toast} clear={() => setToast(null)} /></div>;

  const top = stack[stack.length - 1];
  const V = {
    place: Place, flights: Flights, trip: Trip, summary: Summary, new: NewTrip, join: JoinTrip, ask: Ask, post: PostView, community: Community,
    thread: Thread, person: Person, notifs: Notifications, search: Search, saved: Saved, sharepost: SharePost, memories: Memories, credits: Credits, prefs: Prefs,
  };
  const Root = { home: Home, trips: Trips, explore: Explore, profile: Profile }[tab];
  const View = top ? V[top.v] : null;
  return <div class="shell">
    <div class={'screen root'} style={top ? { visibility: 'hidden' } : null} key={'root-' + tab}><Root app={app} /></div>
    {View && <div class="screen" key={stack.length + top.v}><View app={app} {...top} /></div>}
    {!top && <Dock tab={tab} go={go} plus={() => setSheet({ k: 'create' })} ask={() => setSheet({ k: 'ask' })} />}
    {sheet?.k === 'create' && <Sheet title="Create" onClose={() => setSheet(null)}>
      <div class="list">{[
        ['trips', 'New trip', 'Pick a place, dates and who’s going', () => push({ v: 'new' })],
        ['image', 'Post a finished trip', 'Share photos and your plan on Explore', () => push({ v: 'sharepost' })],
        ['link', 'Join a friend’s trip', 'Open the trip file they sent you', () => push({ v: 'join' })],
        ['sparkles', 'Ask Tripr', 'Six questions, one day-by-day draft', () => push({ v: 'ask' })],
      ].map(([n, t, sub, f]) => <button class="row" onClick={() => { setSheet(null); f(); }}><span class="icbox brand"><I n={n} /></span><span class="tx"><b>{t}</b><span>{sub}</span></span><I n="right" s={18} /></button>)}</div>
    </Sheet>}
    {sheet?.k === 'ask' && <Assistant app={app} ctx={sheet.ctx} close={() => setSheet(null)} />}
    <Toast t={toast} clear={() => setToast(null)} />
  </div>;
}

render(<App />, document.getElementById('app'));
