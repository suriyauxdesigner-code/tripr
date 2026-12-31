import { useState } from 'preact/hooks';
import { I, Chip, FilePick } from '../ui.jsx';
import { img } from '../img.js';
import { CITIES, VIBES } from '../data.js';
import { nearestCity } from '../logic.js';
import { locate } from '../native.js';
import { sampleTrip } from '../model.js';
import { blank } from '../store.js';
import { restoreBackup } from '../backup.js';

export function Welcome({ app }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [home, setHome] = useState('');
  const [vibes, setVibes] = useState([]);
  const [sample, setSample] = useState(true);
  const [loc, setLoc] = useState(null);
  const [q, setQ] = useState('');

  const finish = (guest) => app.set(n => {
    n.profile = { name: guest ? 'Guest' : name.trim(), home: home || 'Bengaluru', vibes, bio: '', upi: '', joined: Date.now(), guest: !!guest };
    if (sample || guest) n.trips.push(sampleTrip(n));
  });
  const findMe = async () => {
    setLoc('busy');
    try { const p = await locate(); const c = nearestCity(p.lat, p.lon); setHome(c.city.name); setLoc(c.km > 150 ? `Nearest city we know: ${c.city.name} (${c.km} km away)` : `You’re in or near ${c.city.name}`); }
    catch (e) { setLoc(e.code === 'denied' ? 'Location permission was declined. Pick your city below.' : 'Couldn’t get your location. Pick your city below.'); }
  };

  if (step === 0) return <div class="welcome" style={{ background: 'linear-gradient(160deg,#f26a2e,#5a1d06)' }}>
    {img('hero') && <img src={img('hero')} alt="" />}
    <div class="shade" />
    <div class="wm wordmark">tripr<i>.</i></div>
    <div class="in">
      <div class="t-display" style={{ marginBottom: 6 }}>Every trip,<br />in one place.</div>
      <p style={{ opacity: .9, marginBottom: 14 }}>Plans, tickets, money and memories for you and your friends.</p>
      <button class="btn photo l full" onClick={() => setStep(1)}>Get started</button>
      <FilePick accept="application/json,.json" cls="btn photo-o l full" onFiles={async ([f]) => {
        try { const s = await restoreBackup(f); app.set(n => { Object.assign(n, blank(), s); }); app.say('Welcome back! Your trips are restored.'); }
        catch (e) { app.say(e.message || 'That file isn’t a Tripr backup.'); }
      }}>I already have an account</FilePick>
      <button class="btn ghost full" style={{ color: '#fff' }} onClick={() => finish(true)}>Continue as guest</button>
    </div>
  </div>;

  const cities = CITIES.filter(c => (c.name + c.state).toLowerCase().includes(q.toLowerCase()));
  const ok = step === 1 ? name.trim().length > 0 : step === 2 ? !!home : true;
  return <div class="screen root" style={{ display: 'flex', flexDirection: 'column' }}>
    <div class="appbar"><button class="ibtn" onClick={() => setStep(step - 1)} aria-label="Back"><I n="back" /></button><h3 /><span class="xs muted" style={{ width: 44, textAlign: 'right' }}>{step} of 3</span></div>
    <div class="progress"><i style={{ width: `${step * 33.4}%` }} /></div>
    <div class="pad" style={{ flex: 1, paddingTop: 24 }}>
      {step === 1 && <>
        <h1>What should we call you?</h1>
        <p class="muted" style={{ marginTop: 8 }}>Your friends see this name on shared trips.</p>
        <label class="field"><span>Your name</span><div class="input"><input value={name} onInput={e => setName(e.target.value)} placeholder="e.g. Arjun" autoFocus maxLength={40} /></div></label>
      </>}
      {step === 2 && <>
        <h1>Where do you live?</h1>
        <p class="muted" style={{ marginTop: 8 }}>Home uses this to suggest places that are a real change from where you are, and how far they are.</p>
        <button class="btn secondary full" style={{ marginTop: 20 }} onClick={findMe} disabled={loc === 'busy'}><I n="locate" s={18} />{loc === 'busy' ? 'Finding you…' : 'Use my location'}</button>
        {loc && loc !== 'busy' && <p class="hint">{loc}</p>}
        <div class="search" style={{ marginTop: 16 }}><I n="search" s={18} /><input placeholder="Search cities" value={q} onInput={e => setQ(e.target.value)} /></div>
        <div class="card list" style={{ marginTop: 12 }}>{cities.slice(0, 40).map(c => <button class="row" onClick={() => setHome(c.name)}><span class="tx"><b>{c.name}</b><span>{c.state}</span></span>{home === c.name && <I n="check" />}</button>)}</div>
      </>}
      {step === 3 && <>
        <h1>What do you love on a trip?</h1>
        <p class="muted" style={{ marginTop: 8 }}>Pick a few. You can change these later in your profile.</p>
        <div class="chips" style={{ marginTop: 20 }}>{VIBES.map(v => <Chip on={vibes.includes(v.id)} onClick={() => setVibes(vibes.includes(v.id) ? vibes.filter(x => x !== v.id) : [...vibes, v.id])}>{v.name}</Chip>)}</div>
        <button class={'check card' + (sample ? ' on' : '')} style={{ marginTop: 28 }} onClick={() => setSample(!sample)}>
          <span class="bx">{sample && <I n="check" s={16} />}</span>
          <span class="tx" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}><b>Start with a sample trip</b><span class="small muted">“Kasol with the gang”, with tickets, money and a plan. Delete it any time.</span></span>
        </button>
      </>}
    </div>
    <div class="bottom"><button class="btn primary l grow" disabled={!ok} onClick={() => step < 3 ? setStep(step + 1) : finish(false)}>{step < 3 ? 'Continue' : 'Start using Tripr'}</button></div>
  </div>;
}
