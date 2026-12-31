import { useMemo, useState } from 'preact/hooks';
import { I, Img, Avatar, AppBar, Chip, Seg, Sheet, PlaceCard, FilePick } from '../ui.jsx';
import { byId, money, search, MONTHS, uid, fmtDate, tripStatus } from '../logic.js';
import { REGIONS, VIBES } from '../data.js';
import { photo, placeCover, placeArt } from '../img.js';
import { useFile, putFile, shrink } from '../store.js';
import { homeOf } from '../model.js';
import { POSTS, PEOPLE, COMMUNITIES } from '../seed.js';
import { share } from '../native.js';
import { CopyPlan } from './place.jsx';

const who = (s, id) => id === 'me' ? { id: 'me', name: s.profile.name, short: 'You', me: true, fileId: s.profile.photo, home: s.profile.home } : PEOPLE[id];
export const allPosts = s => [...(s.myPosts || []).map(p => ({ ...p, mine: true })), ...POSTS];
const likes = (s, p) => p.likes + (s.likes.includes(p.id) ? 1 : 0);
const comments = (s, p) => [...(p.comments || []), ...(s.comments[p.id] || [])];

function PostPhoto({ k, file, destId }) {
  const f = useFile(file);
  return <Img src={file ? f?.url : photo(k)} fallback={placeArt(destId)} />;
}

function PostCard({ app, p }) {
  const { s, set, nav } = app;
  const u = who(s, p.by);
  const liked = s.likes.includes(p.id);
  const saved = (s.savedPosts || []).includes(p.id);
  const pics = p.files?.length ? p.files.map(f => ({ file: f })) : p.photos.map(k => ({ k }));
  const [idx, setIdx] = useState(0);
  return <article class="post">
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
      <button onClick={() => p.by !== 'me' && nav.push({ v: 'person', id: p.by })}><Avatar name={u.name} photo={u.img} fileId={u.fileId} size={40} /></button>
      <div style={{ flex: 1 }}><b>{u.me ? 'You' : u.name}</b><div class="small muted">{byId(p.destId).name} · {p.when}</div></div>
      {!u.me && !s.follows.includes(p.by) && <button class="btn s secondary" onClick={() => set(n => { n.follows.push(p.by); })}>Follow</button>}
    </div>
    <div class="ph-wrap" onClick={() => nav.push({ v: 'post', id: p.id })}>
      <div class="hs" onScroll={e => setIdx(Math.round(e.target.scrollLeft / e.target.clientWidth))}>{pics.map(x => <PostPhoto {...x} destId={p.destId} />)}</div>
      {pics.length > 1 && <span class="count pill-on-photo">{idx + 1}/{pics.length}</span>}
    </div>
    <div class="acts">
      <button class={liked ? 'liked' : ''} aria-pressed={liked} onClick={() => set(n => { n.likes = liked ? n.likes.filter(x => x !== p.id) : [...n.likes, p.id]; })}><I n="heart" s={22} />{likes(s, p)}</button>
      <button onClick={() => nav.push({ v: 'post', id: p.id, focus: true })}><I n="comment" s={22} />{comments(s, p).length}</button>
      <button aria-label="Share" onClick={async () => { const r = await share({ title: `${byId(p.destId).name} trip`, text: `${u.name}’s ${p.days}-day ${byId(p.destId).name} trip on Tripr: ${p.text}` }); if (r === 'copied') app.say('Copied to share'); }}><I n="share" s={22} /></button>
      <span style={{ flex: 1 }} />
      <button aria-label={saved ? 'Unsave' : 'Save'} aria-pressed={saved} style={{ color: saved ? 'var(--brand)' : '' }} onClick={() => set(n => { n.savedPosts = saved ? n.savedPosts.filter(x => x !== p.id) : [...(n.savedPosts || []), p.id]; })}><I n="bookmark" s={22} /></button>
    </div>
    <p style={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.text}</p>
    <button class="tripstrip" style={{ width: '100%' }} onClick={() => nav.push({ v: 'post', id: p.id })}><I n="route" s={20} /><span class="tx"><b>{p.days} days · {byId(p.destId).name}</b><div class="muted">{money(p.cost)} per person · {p.plan.reduce((n, d) => n + d.length, 0)} stops</div></span><span class="btn s primary">Copy plan</span></button>
  </article>;
}

export function Explore({ app }) {
  const { s, nav } = app;
  const [seg, setSeg] = useState('foryou');
  const posts = allPosts(s);
  const list = seg === 'following' ? posts.filter(p => s.follows.includes(p.by) || p.by === 'me') : posts;
  return <div class="with-dock">
    <div class="top"><h1>Explore</h1><div style={{ display: 'flex', gap: 10 }}><button class="ibtn" aria-label="Search places" onClick={() => nav.push({ v: 'search' })}><I n="search" /></button><button class="ibtn" aria-label="Saved" onClick={() => nav.push({ v: 'saved' })}><I n="bookmark" /></button></div></div>
    <div class="pad" style={{ marginBottom: 20 }}><Seg value={seg} options={[['foryou', 'For you'], ['following', 'Following'], ['communities', 'Communities']]} onChange={setSeg} /></div>
    {seg === 'communities' ? <Communities app={app} /> : <>
      <div class="pad" style={{ marginBottom: 24 }}><button class="suggest" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav.push({ v: 'ask' })}><span class="ib"><I n="sparkles" s={20} /></span><span style={{ flex: 1 }}><b>Not sure where to go?</b><div class="small muted">Six questions, one day-by-day draft</div></span><span class="btn s primary">Ask</span></button></div>
      {list.length === 0 ? <div class="empty"><span class="icbox"><I n="users" /></span><h3>Follow travellers</h3><p class="muted">Posts from people you follow show up here. Find them in For you.</p></div> : list.map(p => <PostCard app={app} p={p} />)}
    </>}
  </div>;
}

function Communities({ app }) {
  const { s, nav } = app;
  const joined = s.joined || [];
  const sorted = [...COMMUNITIES].sort((a, b) => joined.includes(b.id) - joined.includes(a.id));
  return <div class="pad"><div class="card list">{sorted.map(c => <button class="row" onClick={() => nav.push({ v: 'community', id: c.id })}>
    <span style={{ width: 56, height: 56, borderRadius: 16, overflow: 'hidden', flex: 'none' }}><Img src={photo(c.img)} /></span>
    <span class="tx"><b>{c.name}</b><span>{(c.members + (joined.includes(c.id) ? 1 : 0)).toLocaleString('en-IN')} members · {(n => `${n} post${n === 1 ? '' : 's'}`)(c.threads.length + ((s.myThreads || {})[c.id] || []).length)}</span></span>
    {joined.includes(c.id) ? <span class="pill good">Joined</span> : <I n="right" s={18} />}
  </button>)}</div></div>;
}

export function Community({ app, id }) {
  const { s, set, nav } = app;
  const c = COMMUNITIES.find(x => x.id === id);
  const joined = (s.joined || []).includes(id);
  const [ask, setAsk] = useState(false);
  const threads = [...((s.myThreads || {})[id] || []), ...c.threads];
  return <div style={{ paddingBottom: 40 }}>
    <div class="hero" style={{ height: 240 }}><Img src={photo(c.img)} /><div class="shade" /><div class="bar"><button class="ibtn glass" onClick={nav.pop} aria-label="Back"><I n="back" /></button></div>
      <div class="in" style={{ bottom: 40 }}><h1 style={{ fontSize: 26 }}>{c.name}</h1><div style={{ opacity: .9, fontSize: 14 }}>{(c.members + (joined ? 1 : 0)).toLocaleString('en-IN')} members</div></div></div>
    <div class="sheet-top" style={{ padding: '20px 24px 0', minHeight: 0 }}>
      <p class="muted">{c.about}</p>
      <div style={{ display: 'flex', gap: 8, margin: '14px 0 24px' }}>
        <button class={'btn grow ' + (joined ? 'secondary' : 'primary')} onClick={() => set(n => { n.joined = joined ? n.joined.filter(x => x !== id) : [...(n.joined || []), id]; })}>{joined ? 'Joined' : 'Join'}</button>
        <button class="btn secondary grow" onClick={() => setAsk(true)}><I n="edit" s={16} />Ask a question</button>
      </div>
      {threads.length === 0 ? <div class="empty"><h3>No posts yet</h3><p class="muted">Be the first to ask something.</p></div>
        : <div class="card list">{threads.map(th => { const u = who(s, th.by); const n = th.replies.length + ((s.replies[th.id] || []).length); return <button class="row" style={{ alignItems: 'flex-start' }} onClick={() => nav.push({ v: 'thread', cid: id, id: th.id })}>
          <Avatar name={u.name} photo={u.img} fileId={u.fileId} size={36} /><span class="tx"><b>{th.title}</b><span>{u.me ? 'You' : u.short} · {n} repl{n === 1 ? 'y' : 'ies'}</span></span></button>; })}</div>}
    </div>
    {ask && <AskSheet close={() => setAsk(false)} onPost={(title, body) => { set(n => { n.myThreads = n.myThreads || {}; (n.myThreads[id] ||= []).unshift({ id: 't' + uid(), by: 'me', title, body, replies: [], at: Date.now() }); if (!(n.joined || []).includes(id)) n.joined = [...(n.joined || []), id]; }); setAsk(false); app.say('Posted to the community'); }} />}
  </div>;
}

function AskSheet({ close, onPost }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  return <Sheet title="Ask the community" onClose={close} footer={<button class="btn primary full" disabled={title.trim().length < 5} onClick={() => onPost(title.trim(), body.trim())}>Post</button>}>
    <label class="field"><span>Question</span><div class="input"><input value={title} onInput={e => setTitle(e.target.value)} placeholder="e.g. Is Spiti open in October?" maxLength={120} autoFocus /></div></label>
    <label class="field"><span>Details (optional)</span><textarea class="input" rows={4} value={body} onInput={e => setBody(e.target.value)} placeholder="Dates, group size, what you’ve already tried…" /></label>
  </Sheet>;
}

export function Thread({ app, cid, id }) {
  const { s, set, nav } = app;
  const c = COMMUNITIES.find(x => x.id === cid);
  const th = [...((s.myThreads || {})[cid] || []), ...c.threads].find(x => x.id === id);
  const [txt, setTxt] = useState('');
  if (!th) return <div><AppBar title="Post" back={nav.pop} /></div>;
  const u = who(s, th.by);
  const replies = [...th.replies, ...(s.replies[id] || [])];
  return <div style={{ paddingBottom: 100 }}>
    <AppBar title={c.name} back={nav.pop} />
    <div class="pad">
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '8px 0 12px' }}><Avatar name={u.name} photo={u.img} fileId={u.fileId} size={40} /><b>{u.me ? 'You' : u.name}</b></div>
      <h2>{th.title}</h2>{th.body && <p style={{ marginTop: 8 }}>{th.body}</p>}
      <div class="label" style={{ marginTop: 24 }}>{replies.length} repl{replies.length === 1 ? 'y' : 'ies'}</div>
      {replies.map(r => { const ru = who(s, r.by); return <div style={{ display: 'flex', gap: 10, padding: '12px 0', borderTop: '1px solid var(--line)' }}><Avatar name={ru.name} photo={ru.img} fileId={ru.fileId} size={32} /><div><b class="small">{ru.me ? 'You' : ru.short}</b><p>{r.text}</p></div></div>; })}
    </div>
    <form class="bottom" style={{ position: 'fixed', left: 0, right: 0, maxWidth: 480, margin: '0 auto' }} onSubmit={e => { e.preventDefault(); if (!txt.trim()) return; set(n => { (n.replies[id] ||= []).push({ by: 'me', text: txt.trim(), at: Date.now() }); }); setTxt(''); }}>
      <div class="input" style={{ flex: 1, height: 46 }}><input value={txt} onInput={e => setTxt(e.target.value)} placeholder="Write a reply" /></div><button class="btn primary" disabled={!txt.trim()}>Reply</button>
    </form>
  </div>;
}

export function PostView({ app, id, focus }) {
  const { s, set, nav } = app;
  const p = allPosts(s).find(x => x.id === id);
  const [txt, setTxt] = useState('');
  const [copy, setCopy] = useState(false);
  const [idx, setIdx] = useState(0);
  if (!p) return <div><AppBar title="Post" back={nav.pop} /><div class="empty"><h3>This post was removed</h3></div></div>;
  const u = who(s, p.by);
  const d = byId(p.destId);
  const liked = s.likes.includes(p.id);
  const saved = (s.savedPosts || []).includes(p.id);
  const pics = p.files?.length ? p.files.map(f => ({ file: f })) : p.photos.map(k => ({ k }));
  const cs = comments(s, p);
  return <div style={{ paddingBottom: 100 }}>
    <div class="hero" style={{ height: 460 }}>
      <div class="hs" style={{ position: 'absolute', inset: 0, margin: 0, padding: 0, gap: 0, scrollPaddingInline: 0 }} onScroll={e => setIdx(Math.round(e.target.scrollLeft / e.target.clientWidth))}>{pics.map(x => <div style={{ width: '100%', height: '100%', position: 'relative' }}><PostPhoto {...x} destId={p.destId} /></div>)}</div>
      <div class="shade" style={{ pointerEvents: 'none' }} />
      <div class="bar"><button class="ibtn glass" onClick={nav.pop} aria-label="Back"><I n="back" /></button>{pics.length > 1 && <span class="pill-on-photo">{idx + 1}/{pics.length}</span>}</div>
    </div>
    <div class="sheet-top" style={{ padding: '20px 24px 0', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <button onClick={() => p.by !== 'me' && nav.push({ v: 'person', id: p.by })}><Avatar name={u.name} photo={u.img} fileId={u.fileId} size={44} /></button>
        <div style={{ flex: 1 }}><b>{u.me ? 'You' : u.name}</b><div class="small muted">{d.name} · {p.when}</div></div>
        {!u.me && <button class={'btn s ' + (s.follows.includes(p.by) ? 'secondary' : 'primary')} onClick={() => set(n => { n.follows = n.follows.includes(p.by) ? n.follows.filter(x => x !== p.by) : [...n.follows, p.by]; })}>{s.follows.includes(p.by) ? 'Following' : 'Follow'}</button>}
      </div>
      <div class="acts">
        <button class={liked ? 'liked' : ''} onClick={() => set(n => { n.likes = liked ? n.likes.filter(x => x !== p.id) : [...n.likes, p.id]; })}><I n="heart" s={22} />{likes(s, p)}</button>
        <button><I n="comment" s={22} />{cs.length}</button>
        <button aria-label="Share" onClick={() => share({ title: `${d.name} trip`, text: `${u.name}’s ${p.days}-day ${d.name} trip on Tripr: ${p.text}` })}><I n="share" s={22} /></button>
        <span style={{ flex: 1 }} />
        <button aria-label="Save" style={{ color: saved ? 'var(--brand)' : '' }} onClick={() => set(n => { n.savedPosts = saved ? n.savedPosts.filter(x => x !== p.id) : [...(n.savedPosts || []), p.id]; })}><I n="bookmark" s={22} /></button>
      </div>
      <p>{p.text}</p>
      <div class="tripstrip"><I n="route" s={20} /><span class="tx"><b>{p.days} days · {d.name} · {money(p.cost)} per person</b></span></div>
      <section class="sec"><div class="sec-h"><h3>The plan</h3><button class="small muted" onClick={() => nav.push({ v: 'place', id: p.destId })}>About {d.name}</button></div>
        {p.plan.map((day, i) => <div class="daycard"><div class="dh"><span class="num">{i + 1}</span><b style={{ flex: 1 }}>Day {i + 1}</b><span class="pill">{day.length} stops</span></div>{day.map(x => <div class="stoprow"><span class="tm">{x.time}</span><span class="tt">{x.title}</span></div>)}</div>)}
      </section>
      <section class="sec"><h3 style={{ marginBottom: 8 }}>Comments</h3>
        {cs.map(c => { const cu = who(s, c.by); return <div style={{ display: 'flex', gap: 10, padding: '10px 0' }}><Avatar name={cu.name} photo={cu.img} fileId={cu.fileId} size={32} /><div><b class="small">{cu.me ? 'You' : cu.short}</b><p>{c.text}</p></div></div>; })}
        <form style={{ display: 'flex', gap: 8, marginTop: 8 }} onSubmit={e => { e.preventDefault(); if (!txt.trim()) return; set(n => { (n.comments[p.id] ||= []).push({ by: 'me', text: txt.trim(), at: Date.now() }); }); setTxt(''); }}>
          <div class="input" style={{ flex: 1, height: 46 }}><input value={txt} onInput={e => setTxt(e.target.value)} placeholder="Add a comment" autoFocus={!!focus} /></div><button class="btn secondary" disabled={!txt.trim()}>Post</button>
        </form>
      </section>
    </div>
    <div class="bottom" style={{ position: 'fixed', left: 0, right: 0, maxWidth: 480, margin: '0 auto' }}>
      <button class="btn secondary grow" onClick={() => { set(n => { if (!n.saved.includes(p.destId)) n.saved.push(p.destId); }); app.say(`${d.name} saved to your places`); }}>Save place</button>
      <button class="btn primary grow" onClick={() => setCopy(true)}><I n="copy" s={18} />Copy plan</button>
    </div>
    {copy && <CopyPlan app={app} destId={p.destId} plan={p.plan} days={p.days} cost={p.cost} name={p.text} close={() => setCopy(false)} />}
  </div>;
}

export function Person({ app, id }) {
  const { s, set, nav } = app;
  const u = PEOPLE[id];
  const posts = POSTS.filter(p => p.by === id);
  const f = s.follows.includes(id);
  return <div style={{ paddingBottom: 40 }}>
    <AppBar title="" back={nav.pop} />
    <div class="pad" style={{ textAlign: 'center' }}>
      <Avatar name={u.name} photo={u.img} size={88} /><h2 style={{ marginTop: 12 }}>{u.name}</h2><p class="muted">{u.bio} · {u.home}</p>
      <button class={'btn ' + (f ? 'secondary' : 'primary')} style={{ marginTop: 14 }} onClick={() => set(n => { n.follows = f ? n.follows.filter(x => x !== id) : [...n.follows, id]; })}>{f ? 'Following' : 'Follow'}</button>
      <div class="stats" style={{ marginTop: 20, textAlign: 'left' }}><div class="stat"><b>{posts.length}</b><span>trips posted</span></div><div class="stat"><b>{posts.reduce((n, p) => n + p.likes, 0)}</b><span>likes</span></div><div class="stat"><b>{new Set(posts.map(p => byId(p.destId).region)).size}</b><span>regions</span></div></div>
    </div>
    <div class="pad" style={{ marginTop: 24 }}><div class="grid2">{posts.map(p => <button class="pcard" onClick={() => nav.push({ v: 'post', id: p.id })}><div class="imgw" style={{ aspectRatio: '4/5' }}><Img src={photo(p.photos[0])} fallback={placeArt(p.destId)} /></div><b class="small">{byId(p.destId).name} · {p.days} days</b></button>)}</div></div>
  </div>;
}

const PRESET = { month: {}, different: {}, weekend: {}, season: {}, abroad: { scope: 'abroad' } };
export function Search({ app, month: m0, preset }) {
  const home = homeOf(app.s);
  const [q, setQ] = useState('');
  const [scope, setScope] = useState(PRESET[preset]?.scope || 'domestic');
  const [region, setRegion] = useState('all');
  const [month, setMonth] = useState(m0 || new Date().getMonth() + 1);
  const [vibes, setVibes] = useState([]);
  const [budget, setBudget] = useState(0);
  const [filters, setFilters] = useState(false);
  const list = useMemo(() => search({ scope, region, month, vibes, q, budget }, home), [q, scope, region, month, vibes.join(), budget]);
  const n = vibes.length + (budget ? 1 : 0) + (region !== 'all' ? 1 : 0);
  return <div style={{ paddingBottom: 40 }}>
    <AppBar title="Find a place" back={app.nav.pop} />
    <div class="pad">
      <div class="search"><I n="search" s={18} /><input placeholder="Snow, beaches, Coorg, temples…" value={q} onInput={e => setQ(e.target.value)} /></div>
      <div style={{ display: 'flex', gap: 8, margin: '12px 0' }}><div style={{ flex: 1 }}><Seg value={scope} options={[['domestic', 'India'], ['abroad', 'Abroad']]} onChange={setScope} /></div><button class="btn secondary" style={{ height: 46 }} onClick={() => setFilters(true)}><I n="sliders" s={18} />{n ? `Filters · ${n}` : 'Filters'}</button></div>
      <div class="hs">{MONTHS.map((x, i) => <Chip s on={month === i + 1} onClick={() => setMonth(i + 1)}>{x.slice(0, 3)}</Chip>)}</div>
      <p class="small muted" style={{ margin: '4px 0 12px' }}>{list.length} place{list.length === 1 ? '' : 's'}{q ? '' : ` good in ${MONTHS[month - 1]}`}{home ? `, ranked for travel from ${home.name}` : ''}</p>
      <div class="grid2">{list.map(d => <PlaceCard d={d} m={month} home={home} onOpen={id => app.nav.push({ v: 'place', id, month })} />)}</div>
      {list.length === 0 && <div class="empty"><h3>No matches</h3><p class="muted">Try fewer filters or another month.</p></div>}
    </div>
    {filters && <Sheet title="Filters" onClose={() => setFilters(false)} footer={<><button class="btn secondary grow" onClick={() => { setVibes([]); setBudget(0); setRegion('all'); }}>Clear</button><button class="btn primary grow" onClick={() => setFilters(false)}>Show {list.length}</button></>}>
      {scope === 'domestic' && <><div class="label">Region</div><div class="chips">{[{ id: 'all', name: 'All India' }, ...REGIONS].map(r => <Chip s on={region === r.id} onClick={() => setRegion(r.id)}>{r.name}</Chip>)}</div></>}
      <div class="label">Vibe</div><div class="chips">{VIBES.map(v => <Chip s on={vibes.includes(v.id)} onClick={() => setVibes(vibes.includes(v.id) ? vibes.filter(x => x !== v.id) : [...vibes, v.id])}>{v.name}</Chip>)}</div>
      <div class="label">Daily spend per person</div><div class="chips">{[[0, 'Any'], [2000, 'Under ₹2,000'], [3000, 'Under ₹3,000'], [5000, 'Under ₹5,000']].map(([v, l]) => <Chip s on={budget === v} onClick={() => setBudget(v)}>{l}</Chip>)}</div>
    </Sheet>}
  </div>;
}

export function Saved({ app }) {
  const { s, nav } = app;
  const [seg, setSeg] = useState('places');
  const home = homeOf(s);
  const m = new Date().getMonth() + 1;
  const posts = allPosts(s).filter(p => (s.savedPosts || []).includes(p.id));
  return <div style={{ paddingBottom: 40 }}>
    <AppBar title="Saved" back={nav.pop} />
    <div class="pad"><Seg value={seg} options={[['places', `Places · ${s.saved.length}`], ['posts', `Posts · ${posts.length}`]]} onChange={setSeg} />
      <div style={{ marginTop: 16 }}>{seg === 'places' ? (s.saved.length ? <div class="grid2">{s.saved.map(byId).filter(Boolean).map(d => <PlaceCard d={d} m={m} home={home} onOpen={id => nav.push({ v: 'place', id })} />)}</div> : <div class="empty"><span class="icbox"><I n="bookmark" /></span><h3>No saved places</h3><p class="muted">Tap the bookmark on any place to keep it here.</p></div>)
        : posts.length ? <div class="grid2">{posts.map(p => <button class="pcard" onClick={() => nav.push({ v: 'post', id: p.id })}><div class="imgw" style={{ aspectRatio: '4/5' }}>{p.files?.length ? <PostPhoto file={p.files[0]} destId={p.destId} /> : <Img src={photo(p.photos[0])} fallback={placeArt(p.destId)} />}</div><b class="small">{byId(p.destId).name} · {p.days} days</b></button>)}</div> : <div class="empty"><span class="icbox"><I n="bookmark" /></span><h3>No saved posts</h3><p class="muted">Save trips from Explore to copy them later.</p></div>}</div>
    </div>
  </div>;
}

export function SharePost({ app, tripId }) {
  const { s, nav } = app;
  const trips = s.trips.filter(t => t.status !== 'draft');
  const [tid, setTid] = useState(tripId || trips.find(t => tripStatus(t).k === 'past')?.id || trips[0]?.id);
  const t = s.trips.find(x => x.id === tid);
  const [picked, setPicked] = useState(() => (t?.photos || []).slice(0, 6).map(p => p.fileId));
  const [extra, setExtra] = useState([]);
  const [text, setText] = useState('');
  if (!trips.length) return <div><AppBar title="Post a trip" back={nav.pop} close /><div class="empty"><span class="icbox"><I n="image" /></span><h3>No trips to post yet</h3><p class="muted">Create a trip first. After it, post your photos and plan so friends can copy it.</p><button class="btn primary" onClick={() => nav.replace({ v: 'new' })}>New trip</button></div></div>;
  const files = [...picked, ...extra];
  const post = () => {
    const total = t.expenses.reduce((n, e) => n + e.amount, 0);
    app.set(n => { (n.myPosts ||= []).unshift({ id: 'm' + uid(), by: 'me', destId: t.destId, when: fmtDate(t.start, { month: 'short', year: 'numeric' }), files, photos: files.length ? [] : ['place:' + t.destId], text: text.trim(), days: t.days, cost: Math.round(total / t.members.length) || t.budget, likes: 0, comments: [], plan: t.plan.map(d => d.stops.map(x => ({ time: x.time, title: x.title, note: x.note }))), tripId: t.id }); });
    nav.reset(null, 'explore'); app.say('Posted to Explore');
  };
  return <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
    <AppBar title="Post a trip" back={nav.pop} close />
    <div class="pad" style={{ flex: 1, paddingBottom: 24 }}>
      <label class="field"><span>Trip</span><div class="input"><select value={tid} onChange={e => { setTid(e.target.value); const nt = s.trips.find(x => x.id === e.target.value); setPicked(nt.photos.slice(0, 6).map(p => p.fileId)); }}>{trips.map(x => <option value={x.id}>{x.name} · {fmtDate(x.start, { month: 'short', year: 'numeric' })}</option>)}</select></div></label>
      <div class="field"><span>Photos · {files.length} selected</span>
        {t.photos.length > 0 && <div class="pgrid" style={{ marginBottom: 10 }}>{t.photos.map(p => <PickThumb id={p.fileId} on={picked.includes(p.fileId)} onClick={() => setPicked(picked.includes(p.fileId) ? picked.filter(x => x !== p.fileId) : [...picked, p.fileId])} />)}</div>}
        {extra.length > 0 && <div class="pgrid" style={{ marginBottom: 10 }}>{extra.map(id => <PickThumb id={id} on onClick={() => setExtra(extra.filter(x => x !== id))} />)}</div>}
        <FilePick multiple accept="image/*" cls="dashed" onFiles={async fs => { const ids = []; for (const f of fs) ids.push(await putFile(await shrink(f))); setExtra([...extra, ...ids]); }}><I n="upload" s={18} />Add photos from your gallery</FilePick>
        {!files.length && <p class="hint">No photos? We’ll use a photo of {byId(t.destId).name}.</p>}
      </div>
      <label class="field"><span>Caption</span><textarea class="input" rows={4} value={text} onInput={e => setText(e.target.value)} placeholder="What made this trip? Tips for anyone copying your plan…" maxLength={600} /></label>
      <div class="tripstrip"><I n="route" s={20} /><span class="tx"><b>Your plan is included</b><div class="muted">{t.days} days · {t.plan.reduce((n, d) => n + d.stops.length, 0)} stops. Others can copy it.</div></span></div>
      <p class="hint">Posts are saved on this phone and show in your Explore feed and profile.</p>
    </div>
    <div class="bottom"><button class="btn primary l grow" disabled={!text.trim()} onClick={post}>Post</button></div>
  </div>;
}

const PickThumb = ({ id, on, onClick }) => { const f = useFile(id); return <button onClick={onClick} aria-pressed={on} style={{ outline: on ? '3px solid var(--brand)' : 'none', outlineOffset: -3 }}>{f && <img src={f.url} alt="" style={{ opacity: on ? 1 : .55 }} />}{on && <span style={{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 22, background: 'var(--brand)', color: '#fff', display: 'grid', placeItems: 'center' }}><I n="check" s={14} /></span>}</button>; };
