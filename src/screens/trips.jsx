import { useMemo, useState } from 'preact/hooks';
import { I, Img, Avatar, AppBar, Chip, Seg, Sheet, Stepper, TripCover, FilePick } from '../ui.jsx';
import { byId, tripStatus, fmtRange, money, search, fit, MONTHS, todayISO, addDays, draftPlan, askDraft, uid } from '../logic.js';
import { REGIONS, CITIES } from '../data.js';
import { homeOf, newTrip, fromSeedPlan, ME } from '../model.js';
import { placeCover, placeArt } from '../img.js';
import { READY } from '../seed.js';
import { sortTrips } from './home.jsx';
import { importTrip } from '../share.js';

export function Trips({ app }) {
  const { s, nav } = app;
  const all = sortTrips(s.trips);
  const groups = { upcoming: all.filter(t => ['live', 'upcoming'].includes(tripStatus(t).k)), drafts: all.filter(t => tripStatus(t).k === 'draft'), past: all.filter(t => tripStatus(t).k === 'past') };
  const [tab, setTab] = useState(groups.upcoming.length ? 'upcoming' : groups.drafts.length ? 'drafts' : 'upcoming');
  const list = groups[tab];
  return <div class="with-dock">
    <div class="top"><h1>My trips</h1><button class="btn s secondary" onClick={() => nav.push({ v: 'join' })}><I n="link" s={16} />Join</button></div>
    <div class="pad">
      <div class="chips" style={{ margin: '8px 0 20px' }}>{[['upcoming', 'Upcoming'], ['drafts', 'Drafts'], ['past', 'Past']].map(([k, l]) => <Chip on={tab === k} onClick={() => setTab(k)}>{l} · {groups[k].length}</Chip>)}</div>
      {list.length === 0 ? <div class="empty">
        <span class="icbox brand"><I n={tab === 'past' ? 'image' : 'trips'} s={26} /></span>
        <h3>{tab === 'upcoming' ? 'No trips coming up' : tab === 'drafts' ? 'No drafts' : 'No finished trips yet'}</h3>
        <p class="muted">{tab === 'past' ? 'Trips move here after their last day, with all your photos and spends.' : 'Start one yourself, or let Tripr draft a plan in six questions.'}</p>
        {tab !== 'past' && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button class="btn primary" onClick={() => nav.push({ v: 'new' })}>New trip</button><button class="btn secondary" onClick={() => nav.push({ v: 'ask' })}><I n="sparkles" s={18} />Ask Tripr</button></div>}
      </div> : tab === 'drafts' ? <div class="card list">{list.map(t => <button class="row" onClick={() => nav.push({ v: 'trip', id: t.id })}>
        <span style={{ width: 56, height: 56, borderRadius: 14, overflow: 'hidden', flex: 'none' }}><Img src={placeCover(t.destId)} fallback={placeArt(t.destId)} /></span>
        <span class="tx"><b>{t.name}</b><span>{t.days} days · {t.plan.reduce((n, d) => n + d.stops.length, 0)} stops · {money(t.budget)} per person</span></span><span class="pill">Draft</span>
      </button>)}</div> : <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{list.map(t => <TripCover t={t} height={tab === 'past' ? 200 : 248} onOpen={() => nav.push(tab === 'past' ? { v: 'summary', id: t.id } : { v: 'trip', id: t.id })} />)}</div>}
    </div>
  </div>;
}

export function JoinTrip({ app }) {
  const [err, setErr] = useState('');
  return <div>
    <AppBar title="Join a trip" back={app.nav.pop} />
    <div class="pad">
      <div class="empty" style={{ paddingTop: 12 }}><span class="icbox brand"><I n="link" s={26} /></span><h3>Open the trip your friend shared</h3>
        <p class="muted">In their trip, they tap <b>Share → Send trip file</b>. Save the file they send you on WhatsApp, email or Drive, then open it here. You get the full plan, tickets, money and people.</p></div>
      <FilePick accept="application/json,.json,.tripr" cls="btn primary l full" onFiles={async ([f]) => {
        try { const t = await importTrip(f, app.s); app.set(s => { const i = s.trips.findIndex(x => x.code === t.code); if (i >= 0) s.trips[i] = t; else s.trips.push(t); }); app.nav.reset({ v: 'trip', id: t.id }, 'trips'); app.say(`You joined ${t.name}`); }
        catch (e) { setErr(e.message); }
      }}><I n="upload" s={18} />Open trip file</FilePick>
      {err && <p class="err" style={{ marginTop: 10, textAlign: 'center' }}>{err}</p>}
    </div>
  </div>;
}

// ---------- New trip: Trip → People → Plan ----------
export function NewTrip({ app, destId: d0 }) {
  const { s, nav } = app;
  const home = homeOf(s);
  const [step, setStep] = useState(0);
  const [scope, setScope] = useState(d0 && byId(d0).abroad ? 'abroad' : 'domestic');
  const [places, setPlaces] = useState(d0 ? [d0] : []);
  const [name, setName] = useState('');
  const [from, setFrom] = useState(s.profile.home || 'Bengaluru');
  const [start, setStart] = useState(addDays(todayISO(), 14));
  const [days, setDays] = useState(d0 ? byId(d0).days : 3);
  const [people, setPeople] = useState([]);
  const [person, setPerson] = useState('');
  const [fundOn, setFundOn] = useState(false);
  const [fund, setFund] = useState(2000);
  const [budget, setBudget] = useState(0);
  const [mode, setMode] = useState('draft');
  const [picker, setPicker] = useState(false);
  const main = places[0] ? byId(places[0]) : null;
  const m = Number(start.slice(5, 7));
  const ready = main ? READY.find(r => r.destId === main.id) : null;
  const perPerson = budget || (main ? main.budget * days : 0);
  const defaultName = main ? (people.length ? `${main.name} with the gang` : `${main.name} trip`) : '';

  const create = (draft) => {
    let id;
    app.set(n => {
      let plan;
      if (mode === 'draft') {
        // The planner fills the main place's days; extra places get their own days in order.
        const per = Math.max(1, Math.floor(days / places.length));
        plan = places.flatMap((pid, i) => {
          const cnt = i === places.length - 1 ? days - per * (places.length - 1) : per;
          const dr = askDraft({ destId: pid, days: Math.max(1, cnt), interests: n.profile.vibes || [], pace: 'balanced', seed: 0, month: m }, home).plan;
          if (places.length > 1) { if (i > 0) dr[0] = { title: `On to ${byId(pid).name}`, stops: [{ time: '09:00', title: `Travel to ${byId(pid).name}`, note: '' }, ...dr[0].stops.slice(1)] }; if (i < places.length - 1) dr[dr.length - 1] = { ...dr[dr.length - 1], stops: dr[dr.length - 1].stops.filter(x => x.title !== 'Head home') }; }
          return dr;
        });
      } else if (mode === 'ready' && ready) plan = fromSeedPlan(ready.plan);
      else plan = Array.from({ length: days }, () => ({ title: '', stops: [] }));
      const t = newTrip(n, { destId: places[0], places, from, start, days, members: people, plan, budget: perPerson, status: draft ? 'draft' : 'upcoming', name: name.trim() || defaultName, fund: { on: fundOn, target: fundOn ? fund : 0, paid: [] } });
      id = t.id; n.trips.push(t);
    });
    nav.reset({ v: 'trip', id }, 'trips');
    app.say(draft ? 'Saved as a draft' : 'Trip created');
  };

  const ok = [places.length > 0 && !!start, true, true][step];
  return <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
    <AppBar title="New trip" back={() => step ? setStep(step - 1) : nav.pop()} close={!step} />
    <div class="steps">{['Trip', 'People', 'Plan'].map((l, i) => <>{i > 0 && <span class="ln" />}<span class={'st' + (i <= step ? ' on' : '')}><i>{i < step ? '✓' : i + 1}</i>{l}</span></>)}</div>
    <div class="pad" style={{ flex: 1, paddingBottom: 24 }}>
      {step === 0 && <>
        <h2 style={{ marginTop: 20 }}>Where are you going?</h2>
        <div style={{ marginTop: 14 }}><Seg value={scope} options={[['domestic', 'In India'], ['abroad', 'Abroad']]} onChange={v => { setScope(v); setPlaces([]); }} /></div>
        <div class="field"><span>Places</span>
          <div class="chips">{places.map(p => <span class="chip on">{byId(p).name}<button aria-label={`Remove ${byId(p).name}`} onClick={() => setPlaces(places.filter(x => x !== p))} style={{ marginLeft: 4, display: 'flex' }}><I n="close" s={14} /></button></span>)}
            <button class="chip" onClick={() => setPicker(true)}><I n="plus" s={16} />{places.length ? 'Add place' : 'Choose a place'}</button></div>
          {places.length === 0 && <p class="hint">Not sure? Tap “Choose a place” for picks that suit {MONTHS[m - 1]}.</p>}
        </div>
        <label class="field"><span>Trip name</span><div class="input"><input value={name} placeholder={defaultName || 'e.g. Goa with the gang'} onInput={e => setName(e.target.value)} maxLength={50} /></div></label>
        <label class="field"><span>Starting from</span><div class="input"><select value={from} onChange={e => setFrom(e.target.value)}>{CITIES.map(c => <option>{c.name}</option>)}</select></div></label>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
          <label class="field" style={{ flex: 1 }}><span>Start date</span><div class="input"><input type="date" value={start} min={todayISO()} onInput={e => e.target.value && setStart(e.target.value)} /></div></label>
        </div>
        <div class="field"><span>How many days</span><Stepper value={days} min={1} max={21} onChange={setDays} label={`${days} day${days > 1 ? 's' : ''}`} /></div>
        {main && <p class={'small ' + (fit(main, m).level < 0 ? 'neg' : 'muted')}>{fmtRange(start, days)} · {fit(main, m).label} for {main.name} in {MONTHS[m - 1]}{fit(main, m).level < 0 ? `. Best in ${main.best.map(x => MONTHS[x - 1].slice(0, 3)).join(', ')}.` : ''}</p>}
      </>}
      {step === 1 && <>
        <h2 style={{ marginTop: 20 }}>Who’s going?</h2>
        <p class="muted" style={{ marginTop: 6 }}>Add your friends so you can split costs and see who has paid. You can add more later.</p>
        <div class="card list" style={{ marginTop: 16 }}>
          <div class="row"><Avatar name={s.profile.name} fileId={s.profile.photo} size={40} /><span class="tx"><b>{s.profile.name}</b><span>You · organiser</span></span></div>
          {people.map((p, i) => <div class="row"><Avatar name={p} size={40} /><span class="tx"><b>{p}</b></span><button class="ibtn plain" aria-label={`Remove ${p}`} onClick={() => setPeople(people.filter((_, j) => j !== i))}><I n="close" s={18} /></button></div>)}
        </div>
        <form style={{ display: 'flex', gap: 8, marginTop: 12 }} onSubmit={e => { e.preventDefault(); const v = person.trim(); if (v) { setPeople([...people, v]); setPerson(''); } }}>
          <div class="input" style={{ flex: 1 }}><input value={person} onInput={e => setPerson(e.target.value)} placeholder="Friend’s name" maxLength={40} /></div>
          <button class="btn primary" style={{ height: 52 }} disabled={!person.trim()}>Add</button>
        </form>
        <div class="card" style={{ marginTop: 24, padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span class="icbox brand"><I n="fund" s={20} /></span><span style={{ flex: 1 }}><b>Trip fund</b><div class="small muted">Everyone chips in before you leave</div></span>
            <button role="switch" aria-checked={fundOn} aria-label="Trip fund" onClick={() => setFundOn(!fundOn)} style={{ width: 52, height: 32, borderRadius: 32, background: fundOn ? 'var(--brand)' : 'var(--line2)', position: 'relative' }}><i style={{ position: 'absolute', top: 3, left: fundOn ? 23 : 3, width: 26, height: 26, borderRadius: 26, background: '#fff', transition: 'left .15s' }} /></button></div>
          {fundOn && <label class="field" style={{ marginBottom: 0 }}><span>Per person</span><div class="input">₹<input type="number" inputMode="numeric" value={fund} onInput={e => setFund(Math.max(0, +e.target.value))} /></div></label>}
        </div>
        <label class="field" style={{ marginTop: 20 }}><span>Budget per person</span><div class="input">₹<input type="number" inputMode="numeric" value={budget || ''} placeholder={String(main ? main.budget * days : 10000)} onInput={e => setBudget(Math.max(0, +e.target.value))} /></div></label>
        <p class="hint">Suggested from typical spends in {main?.name}: {money(main ? main.budget * days : 0)} for {days} days, travel there not included.</p>
      </>}
      {step === 2 && <>
        <h2 style={{ marginTop: 20 }}>How do you want to plan?</h2>
        <div class="opts" style={{ marginTop: 16 }}>
          {[['draft', 'sparkles', 'Let Tripr draft it', `A day-by-day plan for ${places.map(p => byId(p).name).join(', ')} you can edit`],
          ready && ['ready', 'copy', `Copy “${ready.name}”`, `Rated ${ready.rating} · copied ${ready.copies} times`],
          ['blank', 'edit', 'Start blank', 'Add stops yourself, day by day']].filter(Boolean).map(([k, ic, t, sub]) => <button class={'opt' + (mode === k ? ' on' : '')} onClick={() => setMode(k)}><span class="icbox brand"><I n={ic} s={20} /></span><span class="tx"><b>{t}</b><span>{sub}</span></span><span class="radio" /></button>)}
        </div>
        <div class="card" style={{ marginTop: 20 }}>
          <div class="kv"><span>Trip</span><b>{name.trim() || defaultName}</b></div>
          <div class="kv"><span>When</span><b>{fmtRange(start, days)} · {days} days</b></div>
          <div class="kv"><span>Route</span><b>{from} → {places.map(p => byId(p).name).join(' → ')}</b></div>
          <div class="kv"><span>People</span><b>{people.length + 1}</b></div>
          <div class="kv"><span>Budget</span><b>{money(perPerson)} per person</b></div>
        </div>
      </>}
    </div>
    <div class="bottom">
      {step === 2 && <button class="btn secondary" onClick={() => create(true)}>Save draft</button>}
      <button class="btn primary l grow" disabled={!ok} onClick={() => step < 2 ? setStep(step + 1) : create(false)}>{step < 2 ? 'Next' : 'Create trip'}</button>
    </div>
    {picker && <PlacePicker app={app} scope={scope} month={m} taken={places} onPick={id => { setPlaces([...places, id]); if (!places.length) setDays(byId(id).days); setPicker(false); }} close={() => setPicker(false)} />}
  </div>;
}

export function PlacePicker({ app, scope, month, taken = [], onPick, close }) {
  const home = homeOf(app.s);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('all');
  const list = useMemo(() => search({ scope, region, month, q, showAll: !!q }, home).filter(d => !taken.includes(d.id)), [q, region, scope, month]);
  return <Sheet title="Choose a place" onClose={close} tall>
    <div class="search"><I n="search" s={18} /><input placeholder="Search places, e.g. snow, Goa, temples" value={q} onInput={e => setQ(e.target.value)} autoFocus /></div>
    {scope === 'domestic' && <div class="hs" style={{ marginTop: 12 }}>{[{ id: 'all', name: 'All India' }, ...REGIONS].map(r => <Chip s on={region === r.id} onClick={() => setRegion(r.id)}>{r.name}</Chip>)}</div>}
    <p class="small muted" style={{ margin: '8px 0' }}>{q ? `${list.length} results` : `Good in ${MONTHS[month - 1]}, best matches first`}</p>
    <div class="card list">{list.slice(0, 40).map(d => { const f = fit(d, month); return <button class="row" onClick={() => onPick(d.id)}>
      <span style={{ width: 52, height: 52, borderRadius: 12, overflow: 'hidden', flex: 'none' }}><Img src={placeCover(d.id)} fallback={placeArt(d.id)} /></span>
      <span class="tx"><b>{d.name}</b><span>{d.area} · <span class={f.level < 0 ? 'neg' : f.level >= 2 ? 'pos' : ''}>{f.label}</span></span></span><I n="plus" s={18} />
    </button>; })}</div>
    {list.length === 0 && <p class="muted" style={{ textAlign: 'center', marginTop: 20 }}>No places match. Try another word.</p>}
  </Sheet>;
}
