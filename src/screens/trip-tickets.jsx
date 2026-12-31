import { useState } from 'preact/hooks';
import { I, Sheet, Chip, Confirm, FilePick, Avatar } from '../ui.jsx';
import { byId, fmtDate, addDays, uid } from '../logic.js';
import { putFile, shrink, useFile, delFile } from '../store.js';
import { cityByName } from '../model.js';
import { AIRPORTS } from '../data.js';
import { open, platform, saveFile } from '../native.js';
const openFile = async (f, name) => { if (platform.native) { const b = await (await fetch(f.url)).blob(); await saveFile(b, name + (f.type.includes('pdf') ? '.pdf' : '.jpg'), name); } else open(f.url); };

export const TYPES = [['flight', 'Flight', 'plane'], ['train', 'Train', 'train'], ['bus', 'Bus', 'bus'], ['stay', 'Stay', 'bed'], ['activity', 'Activity', 'star'], ['other', 'Other', 'ticket']];
const GROUP = { transport: ['flight', 'train', 'bus'], stays: ['stay'], activities: ['activity', 'other'] };
const icon = k => TYPES.find(x => x[0] === k)?.[2] || 'ticket';
const fmtT = t => { if (!t || !/^\d\d:\d\d$/.test(t)) return t || ''; const [h, m] = t.split(':').map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export function TicketsTab({ app, t, upd, act }) {
  const [f, setF] = useState('all');
  const [add, setAdd] = useState(act === 'ticket' ? { day: missingDays(t)[0] ?? 0, type: 'bus' } : null);
  const [view, setView] = useState(null);
  const miss = missingDays(t);
  const list = t.tickets.filter(k => f === 'all' || GROUP[f].includes(k.type)).sort((a, b) => a.day - b.day || (a.dep || '').localeCompare(b.dep || ''));
  const shared = t.tickets.filter(k => (k.who || []).length > 1).length;
  return <>
    <div class="stats">
      <div class="stat"><span class="h"><I n="ticket" s={16} />Added</span><b>{t.tickets.length}</b><span>tickets & bookings</span></div>
      <div class="stat"><span class="h" style={{ color: miss.length ? 'var(--brand-ink)' : '' }}><I n="info" s={16} />Missing</span><b>{miss.length}</b><span>travel days</span></div>
      <div class="stat"><span class="h"><I n="users" s={16} />Shared</span><b>{shared}</b><span>with the group</span></div>
    </div>
    <div class="hs" style={{ margin: '16px -24px 12px' }}>{[['all', 'All'], ['transport', 'Transport'], ['stays', 'Stays'], ['activities', 'Activities']].map(([k, l]) => <Chip s on={f === k} onClick={() => setF(k)}>{l} · {k === 'all' ? t.tickets.length : t.tickets.filter(x => GROUP[k].includes(x.type)).length}</Chip>)}</div>
    {(f === 'all' || f === 'transport') && miss.map(i => <button class="missing" onClick={() => setAdd({ day: i, type: 'bus' })}><span class="icbox" style={{ background: 'var(--surface)' }}><I n="upload" s={20} /></span><span style={{ flex: 1 }}><b>Day {i + 1} travel ticket missing</b><div class="small">{i === 0 ? `${t.from || 'Home'} → ${byId(t.destId).name}` : `${byId(t.destId).name} → ${t.from || 'Home'}`} · {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric', month: 'short' })}</div></span><b>Add</b></button>)}
    {list.map(k => <TicketCard t={t} k={k} onOpen={() => setView(k.id)} />)}
    {list.length === 0 && !miss.length && <div class="empty"><span class="icbox"><I n="ticket" /></span><h3>Nothing here yet</h3><p class="muted">Add flights, trains, stays and activity bookings. Attach the PDF or a screenshot so it’s there offline.</p></div>}
    <button class="dashed" onClick={() => setAdd({ day: 0, type: f === 'stays' ? 'stay' : f === 'activities' ? 'activity' : 'flight' })}><I n="plus" s={18} />Add a ticket</button>
    {add && <TicketSheet app={app} t={t} upd={upd} init={add} close={() => setAdd(null)} />}
    {view && <TicketView app={app} t={t} upd={upd} id={view} close={() => setView(null)} edit={k => { setView(null); setAdd({ ...k, edit: true }); }} />}
  </>;
}

export function missingDays(t) {
  const tr = t.tickets.filter(k => GROUP.transport.includes(k.type));
  const out = [];
  if (!tr.some(k => k.day === 0)) out.push(0);
  if (t.days > 1 && !tr.some(k => k.day === t.days - 1)) out.push(t.days - 1);
  return out;
}

function TicketCard({ t, k, onOpen }) {
  const stay = k.type === 'stay';
  return <button class="tk" onClick={onOpen}>
    <div class="th"><span class="icbox brand" style={{ width: 34, height: 34 }}><I n={icon(k.type)} s={18} /></span><span style={{ flex: 1 }}><b>{k.title}</b><div class="xs muted">{k.from && k.to && !stay ? `${k.from} → ${k.to}` : byId(t.destId).name}</div></span>{k.fileId && <span class="pill good"><I n="check" s={12} />File</span>}</div>
    <div class={"route" + (stay ? " stay" : "")}>
      <div class="end"><b>{stay ? fmtT(k.fromCode) || 'In' : (k.fromCode || '—')}</b><span class="xs muted">{stay ? 'Check-in' : fmtT(k.dep)}</span></div>
      <div class="mid">{stay ? `${k.nights || 1} night${(k.nights || 1) > 1 ? 's' : ''}` : k.dur || ''}</div>
      <div class="end" style={{ alignItems: 'flex-end' }}><b>{stay ? fmtT(k.toCode) || 'Out' : (k.toCode || '—')}</b><span class="xs muted">{stay ? 'Check-out' : fmtT(k.arr)}</span></div>
    </div>
    <div class="foot"><span>Day {k.day + 1} · {fmtDate(addDays(t.start, k.day), { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="muted">{k.ref ? `PNR ${k.ref}` : ''}{k.seat ? ` · ${k.seat}` : ''}</span></div>
  </button>;
}

function TicketView({ app, t, upd, id, close, edit }) {
  const k = t.tickets.find(x => x.id === id);
  const file = useFile(k?.fileId);
  const [del, setDel] = useState(false);
  if (!k) return null;
  const who = t.members.filter(m => (k.who || []).includes(m.id));
  return <Sheet title={TYPES.find(x => x[0] === k.type)?.[1] || 'Ticket'} onClose={close} tall footer={<><button class="btn secondary" aria-label="Delete" onClick={() => setDel(true)}><I n="trash" s={18} /></button><button class="btn secondary grow" onClick={() => edit(k)}>Edit</button>{file && <button class="btn primary grow" onClick={() => openFile(file, (k.title || 'ticket').replace(/[^\w\- ]+/g, '').trim() || 'ticket')}>Open file</button>}</>}>
    <TicketCard t={t} k={k} onOpen={() => { }} />
    {file ? (file.type.startsWith('image/') ? <img src={file.url} alt="Ticket" style={{ width: '100%', borderRadius: 16, border: '1px solid var(--line)' }} /> : <div class="row card"><span class="icbox brand"><I n="ticket" /></span><span class="tx"><b>PDF attached</b><span>Opens in your PDF viewer, works offline</span></span></div>)
      : <FilePick accept="image/*,application/pdf" cls="dashed" onFiles={async ([f]) => { const b = f.type.startsWith('image/') ? await shrink(f, 2000, .9) : f; const fid = await putFile(b); upd(x => { x.tickets.find(y => y.id === id).fileId = fid; }); app.say('File attached'); }}><I n="upload" s={18} />Attach the ticket PDF or screenshot</FilePick>}
    <div class="card" style={{ marginTop: 12 }}>
      {k.ref && <div class="kv"><span>Booking ref / PNR</span><b>{k.ref}</b></div>}
      {k.seat && <div class="kv"><span>{k.type === 'stay' ? 'Rooms' : 'Seats'}</span><b>{k.seat}</b></div>}
      {k.cost > 0 && <div class="kv"><span>Cost</span><b>₹{Number(k.cost).toLocaleString('en-IN')}</b></div>}
      <div class="kv"><span>For</span><b>{who.length === t.members.length ? 'Everyone' : who.map(m => m.name.split(' ')[0]).join(', ') || '—'}</b></div>
      {k.note && <div class="kv"><span>Note</span><b>{k.note}</b></div>}
    </div>
    {del && <Confirm title="Delete this ticket?" text={`${k.title}${k.fileId ? ' and its attached file' : ''} will be removed.`} onClose={() => setDel(false)} onYes={() => { if (k.fileId) delFile(k.fileId); upd(x => { x.tickets = x.tickets.filter(y => y.id !== id); }); close(); app.say('Ticket deleted'); }} />}
  </Sheet>;
}

function TicketSheet({ app, t, upd, init, close }) {
  const d = byId(t.destId);
  const home = cityByName(t.from);
  const back = init.day === t.days - 1 && t.days > 1;
  const [k, setK] = useState(() => init.edit ? { ...init } : {
    type: init.type, day: init.day, title: '', from: back ? d.name : (t.from || ''), to: back ? (t.from || '') : d.name,
    fromCode: back ? d.air : (home?.air || ''), toCode: back ? (home?.air || '') : d.air, dep: '', arr: '', ref: '', seat: '', note: '', cost: '', nights: 1, who: t.members.map(m => m.id),
  });
  const [file, setFile] = useState(null);
  const s = (key, v) => setK({ ...k, [key]: v });
  const stay = k.type === 'stay';
  const dur = (() => { if (!/^\d\d:\d\d$/.test(k.dep || '') || !/^\d\d:\d\d$/.test(k.arr || '')) return ''; const [a, b] = [k.dep, k.arr].map(x => x.split(':').map(Number)); let m = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); if (m <= 0) m += 1440; return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`; })();
  const save = async () => {
    const fid = file ? await putFile(file.type.startsWith('image/') ? await shrink(file, 2000, .9) : file) : k.fileId || null;
    const title = k.title.trim() || (stay ? `Stay in ${d.name}` : `${TYPES.find(x => x[0] === k.type)[1]} ${k.from ? `from ${k.from}` : ''}`.trim());
    const rec = { ...k, title, dur: stay ? '' : dur, fileId: fid, cost: +k.cost || 0, fromCode: stay ? k.fromCode : (k.fromCode || '').toUpperCase().slice(0, 4), toCode: stay ? k.toCode : (k.toCode || '').toUpperCase().slice(0, 4) };
    delete rec.edit;
    upd(x => {
      if (init.edit) x.tickets = x.tickets.map(y => y.id === k.id ? rec : y);
      else {
        rec.id = uid(); x.tickets.push(rec);
        if (rec.cost > 0) x.expenses.push({ id: uid(), title: rec.title, amount: rec.cost, paidBy: 'me', split: rec.who.length === x.members.length ? [] : rec.who, cat: stay ? 'stay' : ['flight', 'train', 'bus'].includes(rec.type) ? 'travel' : 'activity', day: rec.day, at: Date.now() });
      }
    });
    close(); app.say(init.edit ? 'Ticket updated' : rec.cost > 0 ? 'Ticket added, and its cost added to Money' : 'Ticket added');
  };
  const codes = Object.keys(AIRPORTS);
  return <Sheet title={init.edit ? 'Edit ticket' : 'Add a ticket'} onClose={close} tall footer={<button class="btn primary full l" onClick={save}>{init.edit ? 'Save' : 'Add ticket'}</button>}>
    <div class="chips">{TYPES.map(([v, l, ic]) => <Chip s on={k.type === v} onClick={() => setK({ ...k, type: v, ...(v === 'stay' ? { fromCode: '14:00', toCode: '11:00' } : k.type === 'stay' ? { fromCode: home?.air || '', toCode: d.air } : {}) })}><I n={ic} s={14} />{l}</Chip>)}</div>
    <label class="field"><span>{stay ? 'Place to stay' : 'Name'}</span><div class="input"><input value={k.title} onInput={e => s('title', e.target.value)} placeholder={stay ? 'e.g. Alpine Riverside Hostel' : k.type === 'flight' ? 'e.g. IndiGo 6E 2131' : k.type === 'train' ? 'e.g. 12951 Rajdhani Express' : 'e.g. HRTC Volvo'} /></div></label>
    <label class="field"><span>Day</span><div class="input"><select value={k.day} onChange={e => s('day', +e.target.value)}>{t.plan.map((_, i) => <option value={i}>Day {i + 1} · {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric', month: 'short' })}</option>)}</select></div></label>
    {stay ? <div style={{ display: 'flex', gap: 10 }}>
      <label class="field" style={{ flex: 1 }}><span>Check-in</span><div class="input"><input type="time" value={k.fromCode} onInput={e => s('fromCode', e.target.value)} /></div></label>
      <label class="field" style={{ flex: 1 }}><span>Check-out</span><div class="input"><input type="time" value={k.toCode} onInput={e => s('toCode', e.target.value)} /></div></label>
      <label class="field" style={{ width: 90 }}><span>Nights</span><div class="input"><input type="number" min="1" value={k.nights} onInput={e => s('nights', Math.max(1, +e.target.value))} /></div></label>
    </div> : <>
      <div style={{ display: 'flex', gap: 10 }}>
        <label class="field" style={{ flex: 2 }}><span>From</span><div class="input"><input value={k.from} onInput={e => s('from', e.target.value)} placeholder="City or station" /></div></label>
        <label class="field" style={{ flex: 1 }}><span>Code</span><div class="input"><input value={k.fromCode} list="codes" onInput={e => s('fromCode', e.target.value)} placeholder="DEL" maxLength={4} style={{ textTransform: 'uppercase' }} /></div></label>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <label class="field" style={{ flex: 2 }}><span>To</span><div class="input"><input value={k.to} onInput={e => s('to', e.target.value)} placeholder="City or station" /></div></label>
        <label class="field" style={{ flex: 1 }}><span>Code</span><div class="input"><input value={k.toCode} list="codes" onInput={e => s('toCode', e.target.value)} placeholder="KSL" maxLength={4} style={{ textTransform: 'uppercase' }} /></div></label>
      </div>
      <datalist id="codes">{codes.map(c => <option value={c}>{AIRPORTS[c]}</option>)}</datalist>
      <div style={{ display: 'flex', gap: 10 }}>
        <label class="field" style={{ flex: 1 }}><span>Departs</span><div class="input"><input type="time" value={k.dep} onInput={e => s('dep', e.target.value)} /></div></label>
        <label class="field" style={{ flex: 1 }}><span>Arrives</span><div class="input"><input type="time" value={k.arr} onInput={e => s('arr', e.target.value)} /></div></label>
      </div>
      {dur && <p class="hint" style={{ marginTop: -6 }}>Journey: {dur}</p>}
    </>}
    <div style={{ display: 'flex', gap: 10 }}>
      <label class="field" style={{ flex: 1 }}><span>Booking ref / PNR</span><div class="input"><input value={k.ref} onInput={e => s('ref', e.target.value)} /></div></label>
      <label class="field" style={{ flex: 1 }}><span>{stay ? 'Rooms' : 'Seats'}</span><div class="input"><input value={k.seat} onInput={e => s('seat', e.target.value)} /></div></label>
    </div>
    {!init.edit && <label class="field"><span>Total cost (optional)</span><div class="input">₹<input type="number" inputMode="numeric" value={k.cost} onInput={e => s('cost', e.target.value)} placeholder="Adds it to Money, paid by you" /></div></label>}
    <div class="field"><span>Who it’s for</span><div class="chips">{t.members.map(m => { const on = k.who.includes(m.id); return <Chip s on={on} onClick={() => s('who', on ? k.who.filter(x => x !== m.id) : [...k.who, m.id])}>{m.me ? 'You' : m.name.split(' ')[0]}</Chip>; })}</div></div>
    <label class="field"><span>Note</span><textarea class="input" rows={2} value={k.note} onInput={e => s('note', e.target.value)} placeholder="Platform, gate, address…" /></label>
    <FilePick accept="image/*,application/pdf" cls="dashed" onFiles={([f]) => setFile(f)}><I n="upload" s={18} />{file ? `Attached: ${file.name}` : k.fileId ? 'Replace the attached file' : 'Attach PDF or screenshot'}</FilePick>
  </Sheet>;
}
