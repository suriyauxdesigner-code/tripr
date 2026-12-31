import { useState, useEffect } from 'preact/hooks';
import { I, Sheet, Chip, Avatar, Confirm, FilePick } from '../ui.jsx';
import { money, balances, uid, fmtDate, addDays, tripStatus } from '../logic.js';
import { putFile, shrink, useFile, delFile, fileUrl, storageUse } from '../store.js';
import { exportTrip } from '../share.js';
import { saveFile, saveFiles, share } from '../native.js';
import { shareOf, spentBy } from './trip-money.jsx';

export function PeopleTab({ app, t, upd }) {
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState('');
  const bal = balances(t);
  const invite = async () => {
    const r = await share({ title: `Join ${t.name}`, text: `Join "${t.name}" on Tripr: ${fmtDate(t.start, { day: 'numeric', month: 'short' })}, ${t.days} days. I’ll send you the trip file to open in Tripr → Join. Trip code: ${t.code}` });
    if (r === 'copied') app.say('Invite copied');
  };
  return <>
    <div class="sec-h"><div><span class="over">Trip code {t.code}</span><h3>{t.members.length} traveller{t.members.length > 1 ? 's' : ''}</h3></div><button class="btn s secondary" onClick={invite}><I n="share" s={16} />Invite</button></div>
    <div class="card list">{t.members.map(m => <button class="row" onClick={() => setEdit(m)}>
      <Avatar name={m.name} photo={m.img} fileId={m.me ? app.s.profile.photo : null} size={44} />
      <span class="tx"><b>{m.me ? `${m.name} (you)` : m.name}</b><span>{m.me ? 'Organiser' : 'Traveller'} · paid {money(spentBy(t, m.id))}{t.fund?.on ? (t.fund.paid.includes(m.id) ? ' · fund paid' : ' · fund due') : ''}</span></span>
      <b class={'small ' + (bal[m.id] > 0.5 ? 'pos' : bal[m.id] < -0.5 ? 'neg' : 'muted')}>{bal[m.id] > 0.5 ? `+${money(bal[m.id])}` : bal[m.id] < -0.5 ? `−${money(-bal[m.id])}` : 'square'}</b>
    </button>)}</div>
    <form style={{ display: 'flex', gap: 8, marginTop: 12 }} onSubmit={e => { e.preventDefault(); const v = name.trim(); if (!v) return; upd(x => { x.members.push({ id: uid(), name: v }); }); setName(''); app.say(`${v} added to the trip`); }}>
      <div class="input" style={{ flex: 1 }}><input value={name} onInput={e => setName(e.target.value)} placeholder="Add someone by name" maxLength={40} /></div>
      <button class="btn primary" style={{ height: 52 }} disabled={!name.trim()}>Add</button>
    </form>
    <section class="sec"><div class="card list">
      <button class="row" onClick={async () => saveFile(await exportTrip(t, app.s.profile.name), `${t.name.replace(/[^\w\- ]+/g, '').trim() || 'trip'}.tripr.json`, `Share ${t.name}`)}><span class="icbox brand"><I n="sendp" s={20} /></span><span class="tx"><b>Send trip file</b><span>Plan, tickets and money for your friends’ Tripr</span></span><I n="right" s={18} /></button>
      {t.joinedFrom && <div class="row"><span class="icbox"><I n="info" s={20} /></span><span class="tx"><b>Shared by {t.joinedFrom}</b><span>Ask them to send a new file after big changes</span></span></div>}
    </div></section>
    {edit && <PersonSheet app={app} t={t} upd={upd} m={edit} close={() => setEdit(null)} />}
  </>;
}

function PersonSheet({ app, t, upd, m, close }) {
  const [name, setName] = useState(m.name);
  const [upi, setUpi] = useState(m.upi || '');
  const [del, setDel] = useState(false);
  const used = t.expenses.some(e => e.paidBy === m.id || e.split.includes(m.id)) || (t.settlements || []).some(s => s.from === m.id || s.to === m.id);
  return <Sheet title={m.me ? 'You' : m.name} onClose={close} footer={<>{!m.me && <button class="btn secondary" aria-label="Remove" onClick={() => setDel(true)}><I n="trash" s={18} /></button>}<button class="btn primary grow" disabled={!name.trim()} onClick={() => { upd(x => { const y = x.members.find(z => z.id === m.id); y.name = name.trim(); y.upi = upi.trim(); }); if (m.me) app.set(s => { s.profile.upi = upi.trim(); }); close(); }}>Save</button></>}>
    <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}><Avatar name={name} photo={m.img} fileId={m.me ? app.s.profile.photo : null} size={72} /></div>
    <label class="field"><span>Name</span><div class="input"><input value={name} onInput={e => setName(e.target.value)} maxLength={40} /></div></label>
    <label class="field"><span>UPI ID</span><div class="input"><input value={upi} onInput={e => setUpi(e.target.value)} placeholder="name@okbank" autoCapitalize="off" /></div></label>
    <p class="hint">Used for “Pay by UPI” when someone settles up with {m.me ? 'you' : name.split(' ')[0]}.</p>
    <div class="card" style={{ marginTop: 14 }}><div class="kv"><span>Paid</span><b>{money(spentBy(t, m.id))}</b></div><div class="kv"><span>Share of spends</span><b>{money(shareOf(t, m.id))}</b></div></div>
    {del && <Confirm title={`Remove ${m.name}?`} text={used ? `${m.name} is part of some spends. Those spends will be split among the others instead.` : `${m.name} will be removed from this trip.`} yes="Remove" onClose={() => setDel(false)} onYes={() => { upd(x => { x.members = x.members.filter(y => y.id !== m.id); x.expenses = x.expenses.map(e => ({ ...e, paidBy: e.paidBy === m.id ? 'me' : e.paidBy, split: e.split.filter(z => z !== m.id) })); x.settlements = (x.settlements || []).filter(s => s.from !== m.id && s.to !== m.id); x.fund.paid = x.fund.paid.filter(z => z !== m.id); x.tickets.forEach(k => { k.who = (k.who || []).filter(z => z !== m.id); }); }); close(); }} />}
  </Sheet>;
}

export function PhotosTab({ app, t, upd }) {
  const [day, setDay] = useState('all');
  const [busy, setBusy] = useState('');
  const [size, setSize] = useState(null);
  useEffect(() => { let on = true; (async () => { let n = 0; for (const p of t.photos) { const f = await fileUrl(p.fileId); if (f) { try { n += (await (await fetch(f.url)).blob()).size; } catch (e) { } } } on && setSize(n); })(); return () => { on = false; }; }, [t.photos.length]);
  const st = tripStatus(t);
  const list = t.photos.filter(p => day === 'all' || (day === 'none' ? p.day == null : p.day === day));
  const upload = async files => {
    const dflt = day !== 'all' && day !== 'none' ? day : st.k === 'live' ? st.day - 1 : null;
    const ids = [];
    for (let i = 0; i < files.length; i++) { setBusy(`Saving ${i + 1} of ${files.length}…`); ids.push(await putFile(await shrink(files[i]))); }
    upd(x => { for (const f of ids) x.photos.push({ id: uid(), fileId: f, day: dflt, at: Date.now() }); });
    setBusy(''); app.say(`${ids.length} photo${ids.length > 1 ? 's' : ''} added`);
  };
  const downloadAll = async () => {
    setBusy('Preparing…');
    const items = [];
    for (const [i, p] of list.entries()) { const f = await fileUrl(p.fileId); if (f) items.push({ blob: await (await fetch(f.url)).blob(), name: `${t.name.replace(/[^\w]+/g, '-')}-${i + 1}.jpg` }); }
    setBusy(''); await saveFiles(items, `${t.name} photos`);
  };
  const days = [...new Set(t.photos.map(p => p.day))];
  return <>
    <div class="stats">
      <div class="stat"><span class="h"><I n="image" s={16} />Photos</span><b>{t.photos.length}</b><span>on this phone</span></div>
      <div class="stat"><span class="h"><I n="calendar" s={16} />Days</span><b>{days.filter(x => x != null).length}</b><span>with photos</span></div>
      <div class="stat"><span class="h"><I n="cloud" s={16} />Size</span><b>{size == null ? '…' : size > 1e6 ? `${(size / 1e6).toFixed(1)} MB` : `${Math.round(size / 1e3)} KB`}</b><span>stored</span></div>
    </div>
    <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
      <FilePick multiple accept="image/*" cls="btn primary grow" onFiles={upload}><I n="upload" s={18} />Upload</FilePick>
      <button class="btn secondary grow" disabled={!list.length} onClick={downloadAll}><I n="download" s={18} />Download all</button>
    </div>
    {busy && <p class="hint" style={{ textAlign: 'center' }}>{busy}</p>}
    <div class="hs" style={{ margin: '16px -24px 12px' }}><Chip s on={day === 'all'} onClick={() => setDay('all')}>All · {t.photos.length}</Chip>{t.plan.map((_, i) => <Chip s on={day === i} onClick={() => setDay(i)}>Day {i + 1}{t.photos.some(p => p.day === i) ? ` · ${t.photos.filter(p => p.day === i).length}` : ''}</Chip>)}{days.includes(null) && <Chip s on={day === 'none'} onClick={() => setDay('none')}>No day</Chip>}</div>
    {list.length === 0 ? <div class="empty"><span class="icbox"><I n="camera" /></span><h3>No photos {day === 'all' ? 'yet' : 'for this day'}</h3><p class="muted">Upload from your gallery. They’re kept on this phone, sorted by day, and make your trip summary.</p></div>
      : day === 'all' ? t.plan.map((_, i) => { const ps = t.photos.filter(p => p.day === i); return ps.length ? <section style={{ marginBottom: 18 }}><div class="small" style={{ marginBottom: 8 }}><b>Day {i + 1}</b> <span class="muted">· {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric', month: 'short' })}</span></div><PhotoGrid app={app} t={t} list={ps} upd={upd} /></section> : null; }).concat(t.photos.some(p => p.day == null) ? [<section><div class="small" style={{ marginBottom: 8 }}><b>Not sorted</b></div><PhotoGrid app={app} t={t} list={t.photos.filter(p => p.day == null)} upd={upd} /></section>] : [])
        : <PhotoGrid app={app} t={t} list={list} upd={upd} />}
  </>;
}

const Thumb = ({ id, onClick }) => { const f = useFile(id); return <button onClick={onClick} aria-label="Open photo">{f && <img src={f.url} alt="" loading="lazy" />}</button>; };

export function PhotoGrid({ app, t, list, upd }) {
  const [view, setView] = useState(null);
  return <>
    <div class="pgrid">{list.map((p, i) => <Thumb id={p.fileId} onClick={() => setView(i)} />)}</div>
    {view != null && list[view] && <Viewer app={app} t={t} list={list} i={view} setI={setView} upd={upd || (fn => app.updTrip(t.id, fn))} />}
  </>;
}

function Viewer({ app, t, list, i, setI, upd }) {
  const p = list[i];
  const f = useFile(p.fileId);
  const [del, setDel] = useState(false);
  const [move, setMove] = useState(false);
  useEffect(() => { window.__sheetClose = () => setI(null); const k = e => { if (e.key === 'ArrowRight' && i < list.length - 1) setI(i + 1); if (e.key === 'ArrowLeft' && i > 0) setI(i - 1); if (e.key === 'Escape') setI(null); }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); window.__sheetClose = null; }; }, [i]);
  let x0 = null;
  return <div class="viewer" style={{ position: 'fixed', maxWidth: 480, margin: '0 auto' }} onTouchStart={e => { x0 = e.touches[0].clientX; }} onTouchEnd={e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (dx < -50 && i < list.length - 1) setI(i + 1); if (dx > 50 && i > 0) setI(i - 1); x0 = null; }}>
    <div class="vb"><button class="ibtn glass" onClick={() => setI(null)} aria-label="Close"><I n="close" /></button><span class="small">{i + 1} of {list.length}{p.day != null ? ` · Day ${p.day + 1}` : ''}</span>
      <button class="ibtn glass" aria-label="Share photo" onClick={async () => { const b = await (await fetch(f.url)).blob(); saveFile(b, `${t.name.replace(/[^\w]+/g, '-')}-${i + 1}.jpg`, 'Share photo'); }}><I n="share" /></button></div>
    {f && <img src={f.url} alt="" />}
    <div style={{ display: 'flex', justifyContent: 'space-around', padding: '12px 16px calc(16px + var(--safe-bottom))', color: '#fff' }}>
      <button class="btn ghost" style={{ color: '#fff' }} onClick={() => { upd(x => { x.coverFile = p.fileId; }); app.say('Set as trip cover'); }}><I n="image" s={18} />Cover</button>
      <button class="btn ghost" style={{ color: '#fff' }} onClick={() => setMove(true)}><I n="calendar" s={18} />Day</button>
      <button class="btn ghost" style={{ color: '#ff8a7a' }} onClick={() => setDel(true)}><I n="trash" s={18} />Delete</button>
    </div>
    {move && <Sheet title="Move to day" onClose={() => setMove(false)}><div class="chips">{t.plan.map((_, d) => <Chip on={p.day === d} onClick={() => { upd(x => { x.photos.find(y => y.id === p.id).day = d; }); setMove(false); setI(null); }}>Day {d + 1}</Chip>)}</div></Sheet>}
    {del && <Confirm title="Delete this photo?" text="It will be removed from this trip and this phone." onClose={() => setDel(false)} onYes={() => { delFile(p.fileId); upd(x => { x.photos = x.photos.filter(y => y.id !== p.id); if (x.coverFile === p.fileId) x.coverFile = null; }); setI(list.length > 1 ? Math.max(0, i - 1) : null); }} />}
  </div>;
}
