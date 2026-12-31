import { useEffect, useState } from 'preact/hooks';
import { I, Img, Avatar, AppBar, Chip, Sheet, Confirm, FilePick, TripCover } from '../ui.jsx';
import { byId, tripStatus, money, MONTHS } from '../logic.js';
import { CITIES, VIBES } from '../data.js';
import { CREDITS, photo, placeArt } from '../img.js';
import { putFile, shrink, storageUse, useFile, blank } from '../store.js';
import { makeBackup, restoreBackup } from '../backup.js';
import { saveFile, open } from '../native.js';
import { allPosts } from './explore.jsx';
import { sortTrips } from './home.jsx';

export function Profile({ app }) {
  const { s, nav, set } = app;
  const [edit, setEdit] = useState(false);
  const [reset, setReset] = useState(false);
  const [use, setUse] = useState(null);
  useEffect(() => { storageUse().then(setUse); }, []);
  const past = s.trips.filter(t => tripStatus(t).k === 'past');
  const places = new Set(s.trips.filter(t => t.status !== 'draft').flatMap(t => t.places));
  const myPosts = s.myPosts || [];
  const backup = async () => { app.say('Making your backup…'); const b = await makeBackup(s); await saveFile(b, `tripr-backup-${new Date().toISOString().slice(0, 10)}.json`, 'Tripr backup'); };
  return <div class="with-dock">
    <div class="top"><h1>Profile</h1><button class="ibtn" aria-label="Notifications" onClick={() => nav.push({ v: 'notifs' })}><I n="bell" /></button></div>
    <div class="pad">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
        <FilePick accept="image/*" cls="" onFiles={async ([f]) => { const id = await putFile(await shrink(f, 600, .85)); set(n => { n.profile.photo = id; }); }}><span class="rel" style={{ display: 'block' }}><Avatar name={s.profile.name} fileId={s.profile.photo} size={80} /><span style={{ position: 'absolute', right: -2, bottom: -2, width: 28, height: 28, borderRadius: 28, background: 'var(--inv)', color: 'var(--on-inv)', display: 'grid', placeItems: 'center', border: '2px solid var(--canvas)' }}><I n="camera" s={14} /></span></span></FilePick>
        <div style={{ flex: 1 }}><h2>{s.profile.name}</h2><div class="muted">{[s.profile.bio, s.profile.home].filter(Boolean).join(' · ')}</div></div>
      </div>
      <button class="btn secondary full" style={{ marginTop: 16 }} onClick={() => setEdit(true)}>Edit profile</button>
      <div class="stats" style={{ marginTop: 20 }}>
        <div class="stat"><b>{s.trips.filter(t => t.status !== 'draft').length}</b><span>Trips</span></div>
        <div class="stat"><b>{places.size + s.saved.length}</b><span>Places</span></div>
        <div class="stat"><b>{myPosts.length}</b><span>Posts</span></div>
      </div>
      <section class="sec"><div class="card list">
        <button class="row" onClick={() => nav.push({ v: 'memories' })}><span class="icbox"><I n="image" s={20} /></span><span class="tx"><b>Memories</b><span>{past.length} finished trip{past.length === 1 ? '' : 's'}</span></span><I n="right" s={18} /></button>
        <button class="row" onClick={() => nav.push({ v: 'memories', tab: 'posts' })}><span class="icbox"><I n="grid" s={20} /></span><span class="tx"><b>Your posts</b><span>{myPosts.length} on Explore</span></span><I n="right" s={18} /></button>
        <button class="row" onClick={() => nav.push({ v: 'saved' })}><span class="icbox"><I n="bookmark" s={20} /></span><span class="tx"><b>Saved places</b><span>{s.saved.length} saved</span></span><I n="right" s={18} /></button>
        <button class="row" onClick={() => nav.push({ v: 'prefs' })}><span class="icbox"><I n="sliders" s={20} /></span><span class="tx"><b>Travel preferences</b><span>{(s.profile.vibes || []).map(v => VIBES.find(x => x.id === v)?.name).filter(Boolean).slice(0, 3).join(', ') || 'Pick what you enjoy'}</span></span><I n="right" s={18} /></button>
      </div></section>
      <section class="sec"><div class="label" style={{ marginTop: 0 }}>Your data</div><div class="card list">
        <button class="row" onClick={backup}><span class="icbox"><I n="download" s={20} /></span><span class="tx"><b>Back up everything</b><span>One file with trips, tickets and photos</span></span><I n="right" s={18} /></button>
        <FilePick accept="application/json,.json" cls="row" onFiles={async ([f]) => { try { const st = await restoreBackup(f); set(n => { Object.assign(n, blank(), st); }); app.say('Backup restored'); } catch (e) { app.say(e.message); } }}><span class="icbox"><I n="upload" s={20} /></span><span class="tx"><b>Restore from backup</b><span>Replaces what’s on this phone</span></span><I n="right" s={18} /></FilePick>
        <div class="row"><span class="icbox"><I n="cloud" s={20} /></span><span class="tx"><b>Stored on this phone</b><span>{use ? `${(use.usage / 1e6).toFixed(1)} MB used` : 'Everything stays on this device'}</span></span></div>
      </div></section>
      <section class="sec"><div class="card list">
        <button class="row" onClick={() => nav.push({ v: 'credits' })}><span class="icbox"><I n="info" s={20} /></span><span class="tx"><b>About Tripr</b><span>Version 2.0 · photo credits</span></span><I n="right" s={18} /></button>
        <button class="row" onClick={() => setReset(true)}><span class="icbox" style={{ color: 'var(--bad)' }}><I n="logout" s={20} /></span><span class="tx"><b style={{ color: 'var(--bad)' }}>Erase this phone’s data</b><span>Back up first if you want to keep anything</span></span></button>
      </div></section>
    </div>
    {edit && <EditProfile app={app} close={() => setEdit(false)} />}
    {reset && <Confirm title="Erase all Tripr data?" text="All trips, tickets, photos and posts on this phone will be deleted. This can’t be undone." yes="Erase" onClose={() => setReset(false)} onYes={() => { indexedDB.deleteDatabase('tripr-files'); set(n => { Object.assign(n, blank()); }); }} />}
  </div>;
}

function EditProfile({ app, close }) {
  const p = app.s.profile;
  const [name, setName] = useState(p.name);
  const [bio, setBio] = useState(p.bio || '');
  const [home, setHome] = useState(p.home);
  const [upi, setUpi] = useState(p.upi || '');
  return <Sheet title="Edit profile" onClose={close} footer={<><button class="btn secondary grow" onClick={close}>Cancel</button><button class="btn primary grow" disabled={!name.trim()} onClick={() => { app.set(n => { Object.assign(n.profile, { name: name.trim(), bio: bio.trim(), home, upi: upi.trim(), guest: false }); n.trips.forEach(t => t.members.forEach(m => { if (m.me) { m.name = name.trim(); m.upi = upi.trim(); } })); }); close(); app.say('Profile saved'); }}>Save</button></>}>
    <label class="field"><span>Name</span><div class="input"><input value={name} onInput={e => setName(e.target.value)} maxLength={40} /></div></label>
    <label class="field"><span>About you</span><div class="input"><input value={bio} onInput={e => setBio(e.target.value)} placeholder="e.g. Product designer" maxLength={60} /></div></label>
    <label class="field"><span>Home city</span><div class="input"><select value={home} onChange={e => setHome(e.target.value)}>{CITIES.map(c => <option>{c.name}</option>)}</select></div></label>
    <label class="field"><span>UPI ID</span><div class="input"><input value={upi} onInput={e => setUpi(e.target.value)} placeholder="name@okbank" autoCapitalize="off" /></div></label>
    <p class="hint">Friends use it to pay you back when you settle up.</p>
  </Sheet>;
}

export function Prefs({ app }) {
  const { s, set, nav } = app;
  const v = s.profile.vibes || [];
  return <div><AppBar title="Travel preferences" back={nav.pop} /><div class="pad">
    <p class="muted">Tripr uses these when drafting plans and picking places in Ask Tripr.</p>
    <div class="chips" style={{ marginTop: 16 }}>{VIBES.map(x => <Chip on={v.includes(x.id)} onClick={() => set(n => { n.profile.vibes = v.includes(x.id) ? v.filter(y => y !== x.id) : [...v, x.id]; })}>{x.name}</Chip>)}</div>
  </div></div>;
}

const PostThumb = ({ p }) => { const f = useFile(p.files?.[0]); return <Img src={f?.url || photo(p.photos?.[0])} fallback={placeArt(p.destId)} />; };

export function Memories({ app, tab: t0 }) {
  const { s, nav, set } = app;
  const [tab, setTab] = useState(t0 || 'trips');
  const past = sortTrips(s.trips).filter(t => tripStatus(t).k === 'past');
  const posts = s.myPosts || [];
  const [del, setDel] = useState(null);
  return <div style={{ paddingBottom: 40 }}>
    <AppBar title={tab === 'posts' ? 'Your posts' : 'Memories'} back={nav.pop} />
    <div class="pad">
      <div class="seg" style={{ marginBottom: 16 }}><button class={tab === 'trips' ? 'on' : ''} onClick={() => setTab('trips')}>Trips · {past.length}</button><button class={tab === 'posts' ? 'on' : ''} onClick={() => setTab('posts')}>Posts · {posts.length}</button></div>
      {tab === 'trips' ? (past.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{past.map(t => <TripCover t={t} height={210} onOpen={() => nav.push({ v: 'summary', id: t.id })} />)}</div>
        : <div class="empty"><span class="icbox"><I n="image" /></span><h3>No memories yet</h3><p class="muted">After a trip’s last day it shows up here with its photos, spends and plan.</p></div>)
        : posts.length ? <div class="grid2">{posts.map(p => <div class="pcard"><button class="imgw" style={{ aspectRatio: '4/5', display: 'block' }} onClick={() => nav.push({ v: 'post', id: p.id })}><PostThumb p={p} /></button><div style={{ display: 'flex', alignItems: 'center' }}><b class="small" style={{ flex: 1 }}>{byId(p.destId).name}</b><button class="ibtn plain" style={{ width: 32, height: 32 }} aria-label="Delete post" onClick={() => setDel(p)}><I n="trash" s={16} /></button></div></div>)}</div>
          : <div class="empty"><span class="icbox"><I n="grid" /></span><h3>No posts yet</h3><p class="muted">Share a finished trip so friends can copy your plan.</p><button class="btn primary" onClick={() => nav.push({ v: 'sharepost' })}>Post a trip</button></div>}
    </div>
    {del && <Confirm title="Delete this post?" text="It will be removed from Explore." onClose={() => setDel(null)} onYes={() => set(n => { n.myPosts = n.myPosts.filter(x => x.id !== del.id); })} />}
  </div>;
}

export function Credits({ app }) {
  const list = Object.entries(CREDITS);
  return <div style={{ paddingBottom: 40 }}><AppBar title="About Tripr" back={app.nav.pop} />
    <div class="pad">
      <div class="wordmark" style={{ fontSize: 40, marginTop: 8 }}>tripr<i>.</i></div>
      <p class="muted" style={{ marginTop: 4 }}>Every trip, in one place. Version 2.0, designed and built by Suriya.</p>
      <div class="card" style={{ marginTop: 20 }}>
        <div class="kv"><span>Your data</span><b>Stays on this phone</b></div>
        <div class="kv"><span>Bookings</span><b>Opens partner sites</b></div>
        <div class="kv"><span>Ask Tripr</span><b>Runs on your phone</b></div>
        <div class="kv"><span>Maps</span><b>© OpenStreetMap</b></div>
      </div>
      <div class="label">Photo credits</div>
      <p class="small muted" style={{ marginBottom: 8 }}>Place photos come from Wikimedia Commons under their free licences. Thank you to every photographer.</p>
      <div class="card list">{list.length ? list.map(([id, c]) => <button class="row" onClick={() => c.source && open(c.source)}><span class="tx"><b>{byId(id)?.name || id}</b><span>{c.author || 'Unknown author'}{c.license ? ` · ${c.license}` : ''}</span></span>{c.source && <I n="external" s={16} />}</button>) : <div class="row"><span class="tx"><span>Trip photos from the Tripr design.</span></span></div>}</div>
    </div>
  </div>;
}
