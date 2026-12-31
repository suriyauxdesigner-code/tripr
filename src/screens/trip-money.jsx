import { useState } from 'preact/hooks';
import { I, Sheet, Chip, Avatar, Confirm } from '../ui.jsx';
import { money, balances, settleUp, EXP_CATS, guessCat, uid, fmtDate, addDays, tripStatus } from '../logic.js';
import { share, open, upiLink } from '../native.js';

// What one person's share of all spends is.
export function shareOf(t, id) {
  let n = 0;
  for (const e of t.expenses) { const among = e.split.length ? e.split : t.members.map(m => m.id); if (among.includes(id)) n += e.amount / among.length; }
  return n;
}
export const spentBy = (t, id) => t.expenses.filter(e => e.paidBy === id).reduce((n, e) => n + e.amount, 0);
const nameOf = (t, id) => { const m = t.members.find(x => x.id === id); return m ? (m.me ? 'You' : m.name.split(' ')[0]) : 'Someone'; };

export function MoneyTab({ app, t, upd, act }) {
  const [add, setAdd] = useState(null);
  const [budget, setBudget] = useState(false);
  const [settle, setSettle] = useState(null);
  const [all, setAll] = useState(false);
  const mine = shareOf(t, 'me');
  const total = t.expenses.reduce((n, e) => n + e.amount, 0);
  const pct = t.budget ? Math.min(100, mine / t.budget * 100) : 0;
  const owes = settleUp(t);
  const bal = balances(t);
  const perPersonPlan = t.budget || 1;
  const catPlan = { travel: .3, stay: .3, food: .2, activity: .15, other: .05 };
  const cats = EXP_CATS.map(([k, l, ic]) => ({ k, l, ic, v: t.expenses.filter(e => e.cat === k).reduce((n, e) => n + e.amount / t.members.length, 0), plan: perPersonPlan * catPlan[k] }));
  const list = [...t.expenses].sort((a, b) => (b.day ?? 0) - (a.day ?? 0) || b.at - a.at);
  const remind = async () => {
    const unpaid = t.members.filter(m => !t.fund.paid.includes(m.id));
    const me = t.members.find(m => m.me);
    const r = await share({ title: 'Trip fund', text: `Hi ${unpaid.map(m => m.name.split(' ')[0]).join(', ')}! Please add ${money(t.fund.target)} to the ${t.name} trip fund before ${fmtDate(t.start, { day: 'numeric', month: 'short' })}.${me?.upi ? ` UPI: ${me.upi}` : ''}` });
    if (r === 'copied') app.say('Reminder copied. Paste it in your group chat.');
  };
  return <>
    <div class="darkcard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div><div class="small muted">Your share · per person</div><div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-.6px', margin: '4px 0' }}>{money(mine)} <span style={{ fontSize: 15, fontWeight: 500 }} class="muted">of {money(t.budget)} planned</span></div></div>
        <button class="btn s" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => setBudget(true)}><I n="edit" s={14} />Edit</button>
      </div>
      <div class="track" style={{ margin: '12px 0 10px', background: 'rgba(255,255,255,.18)' }}><i style={{ width: `${pct}%`, background: pct > 90 ? '#ff8a7a' : '#fff' }} /></div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }} class="small"><span class="muted">{Math.round(pct)}% spent so far</span><b>{mine > t.budget ? `${money(mine - t.budget)} over` : `${money(t.budget - mine)} left`}</b></div>
    </div>

    {t.fund?.on && <section class="sec">
      <div class="sec-h"><div><span class="over">{money(t.fund.target)} each · {money(t.fund.paid.length * t.fund.target)} of {money(t.members.length * t.fund.target)} collected</span><h3>Trip fund</h3></div>{t.fund.paid.length < t.members.length && <button class="btn s secondary" onClick={remind}>Remind</button>}</div>
      <div class="track"><i style={{ width: `${t.fund.paid.length / t.members.length * 100}%` }} /></div>
      <div class="card list" style={{ marginTop: 12 }}>{t.members.map(m => { const paid = t.fund.paid.includes(m.id); return <button class="row" onClick={() => upd(x => { x.fund.paid = paid ? x.fund.paid.filter(y => y !== m.id) : [...x.fund.paid, m.id]; })}>
        <Avatar name={m.name} photo={m.img} fileId={m.me ? app.s.profile.photo : null} size={36} /><span class="tx"><b>{m.me ? 'You' : m.name}</b><span>{paid ? 'Paid' : 'Not paid yet'}</span></span>
        <span class={'pill ' + (paid ? 'good' : 'brand')}>{paid ? <><I n="check" s={12} />Paid</> : 'Mark paid'}</span></button>; })}</div>
    </section>}

    <section class="sec">
      <div class="sec-h"><div><span class="over">Per person, against your plan</span><h3>Where it goes</h3></div></div>
      <div class="bars card" style={{ padding: '4px 16px' }}>{cats.map(c => <div class="b"><span class="icbox"><I n={c.ic} s={18} /></span><div class="tx"><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{c.l}</b><span class="small"><b>{money(c.v)}</b> <span class="muted">of {money(c.plan)}</span></span></div><div class="track"><i style={{ width: `${Math.min(100, c.v / (c.plan || 1) * 100)}%`, background: c.v > c.plan ? 'var(--bad)' : '' }} /></div></div></div>)}</div>
    </section>

    <section class="sec">
      <div class="sec-h"><div><span class="over">{owes.length ? 'Fewest payments to square up' : 'Nobody owes anything'}</span><h3>Settle up</h3></div></div>
      {owes.length === 0 ? <div class="card row"><span class="icbox" style={{ color: 'var(--good)' }}><I n="check" /></span><span class="tx"><b>All square</b><span>{t.expenses.length ? 'Everyone has paid their share.' : 'Add spends and Tripr works out who owes whom.'}</span></span></div>
        : <div class="card list">{owes.map(o => <div class="row">
          <span class="stack-av"><Avatar name={t.members.find(m => m.id === o.from)?.name} photo={t.members.find(m => m.id === o.from)?.img} fileId={o.from === 'me' ? app.s.profile.photo : null} size={32} /><Avatar name={t.members.find(m => m.id === o.to)?.name} photo={t.members.find(m => m.id === o.to)?.img} fileId={o.to === 'me' ? app.s.profile.photo : null} size={32} /></span>
          <span class="tx" style={{ marginLeft: 8 }}><b>{nameOf(t, o.from)} {o.from === 'me' ? 'owe' : 'owes'} {o.to === 'me' ? 'you' : nameOf(t, o.to)}</b><span>{money(o.amount)}</span></span>
          <button class="btn s secondary" onClick={() => setSettle(o)}>Settle</button>
        </div>)}</div>}
      <div class="card list" style={{ marginTop: 10 }}>{t.members.map(m => <div class="row"><span class="tx"><b>{m.me ? 'You' : m.name}</b><span>Paid {money(spentBy(t, m.id))} · share {money(shareOf(t, m.id))}</span></span><b class={bal[m.id] > 0.5 ? 'pos' : bal[m.id] < -0.5 ? 'neg' : 'muted'}>{bal[m.id] > 0.5 ? `gets ${money(bal[m.id])}` : bal[m.id] < -0.5 ? `owes ${money(-bal[m.id])}` : 'square'}</b></div>)}</div>
    </section>

    <section class="sec">
      <div class="sec-h"><div><span class="over">{t.expenses.length} spends · {money(total)} in total</span><h3>Spends</h3></div><button class="btn s primary" onClick={() => setAdd({})}><I n="plus" s={16} />Add</button></div>
      {list.length === 0 ? <button class="dashed" onClick={() => setAdd({})}><I n="plus" s={18} />Add the first spend</button>
        : <div class="card list">{(all ? list : list.slice(0, 6)).map(e => <button class="row" onClick={() => setAdd(e)}>
          <span class="icbox"><I n={EXP_CATS.find(c => c[0] === e.cat)?.[2] || 'wallet'} s={18} /></span>
          <span class="tx"><b>{e.title}</b><span>{nameOf(t, e.paidBy)} paid · {e.split.length ? `split ${e.split.length} ways` : 'split equally'}{e.day != null ? ` · Day ${e.day + 1}` : ''}</span></span><b>{money(e.amount)}</b></button>)}
          {list.length > 6 && <button class="row" style={{ justifyContent: 'center', color: 'var(--ink2)', fontWeight: 600 }} onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${list.length}`}</button>}</div>}
      {(t.settlements || []).length > 0 && <><div class="label">Payments made</div><div class="card list">{t.settlements.map(x => <div class="row"><span class="icbox" style={{ color: 'var(--good)' }}><I n="check" s={18} /></span><span class="tx"><b>{nameOf(t, x.from)} paid {x.to === 'me' ? 'you' : nameOf(t, x.to)}</b><span>{fmtDate(x.date)}</span></span><b>{money(x.amount)}</b>
        <button class="ibtn plain" aria-label="Undo payment" onClick={() => upd(y => { y.settlements = y.settlements.filter(z => z.id !== x.id); })}><I n="undo" s={16} /></button></div>)}</div></>}
    </section>
    {add && <ExpenseSheet app={app} t={t} upd={upd} e={add.id ? add : null} close={() => setAdd(null)} />}
    {budget && <BudgetSheet t={t} upd={upd} close={() => setBudget(false)} />}
    {settle && <SettleSheet app={app} t={t} upd={upd} o={settle} close={() => setSettle(null)} />}
  </>;
}

function BudgetSheet({ t, upd, close }) {
  const [v, setV] = useState(t.budget);
  return <Sheet title="Budget per person" onClose={close} footer={<button class="btn primary full" onClick={() => { upd(x => { x.budget = Math.max(0, +v || 0); }); close(); }}>Save</button>}>
    <div class="input" style={{ height: 64, fontSize: 24 }}>₹<input type="number" inputMode="numeric" value={v} onInput={e => setV(e.target.value)} style={{ fontSize: 24, fontWeight: 700 }} autoFocus /></div>
    <p class="hint">For {t.days} days, not counting travel you’ve already paid.</p>
  </Sheet>;
}

function SettleSheet({ app, t, upd, o, close }) {
  const to = t.members.find(m => m.id === o.to);
  const from = t.members.find(m => m.id === o.from);
  const [upi, setUpi] = useState(to.upi || '');
  const canPay = o.from === 'me' && /^[\w.\-]{2,}@[a-z]{2,}$/i.test(upi.trim());
  const mark = () => { upd(x => { (x.settlements ||= []).push({ id: uid(), from: o.from, to: o.to, amount: o.amount, date: new Date().toISOString().slice(0, 10) }); const m = x.members.find(y => y.id === o.to); if (upi.trim()) m.upi = upi.trim(); }); close(); app.say(`Marked ${money(o.amount)} as paid`); };
  return <Sheet title="Settle up" onClose={close} footer={<>
    <button class="btn secondary grow" onClick={mark}>Mark as paid</button>
    {o.from === 'me' && <button class="btn primary grow" disabled={!canPay} onClick={() => { upd(x => { x.members.find(y => y.id === o.to).upi = upi.trim(); }); open(upiLink({ pa: upi.trim(), pn: to.name, am: o.amount, tn: t.name })); }}>Pay by UPI</button>}
  </>}>
    <div class="big-amt">{money(o.amount)}</div>
    <p style={{ textAlign: 'center' }}><b>{from.me ? 'You' : from.name}</b> → <b>{to.me ? 'you' : to.name}</b></p>
    {o.from === 'me' ? <>
      <label class="field"><span>{to.name.split(' ')[0]}’s UPI ID</span><div class="input"><input value={upi} onInput={e => setUpi(e.target.value)} placeholder="name@okbank" autoCapitalize="off" /></div></label>
      <p class="hint">Opens GPay, PhonePe or Paytm with the amount filled in. You confirm the payment there. Come back and tap “Mark as paid”.</p>
    </> : <p class="muted" style={{ textAlign: 'center', marginTop: 8 }}>When {from.me ? 'you pay' : `${from.name.split(' ')[0]} pays`}, mark it here so the balances update.</p>}
  </Sheet>;
}

function ExpenseSheet({ app, t, upd, e, close }) {
  const st = tripStatus(t);
  const [title, setTitle] = useState(e?.title || '');
  const [amount, setAmount] = useState(e?.amount || '');
  const [paidBy, setPaidBy] = useState(e?.paidBy || 'me');
  const [split, setSplit] = useState(e?.split?.length ? e.split : t.members.map(m => m.id));
  const [cat, setCat] = useState(e?.cat || null);
  const [day, setDay] = useState(e?.day ?? (st.k === 'live' ? st.day - 1 : 0));
  const [del, setDel] = useState(false);
  const c = cat || guessCat(title);
  const amt = +amount || 0;
  const save = () => {
    const rec = { id: e?.id || uid(), title: title.trim(), amount: Math.round(amt * 100) / 100, paidBy, split: split.length === t.members.length ? [] : split, cat: c, day, at: e?.at || Date.now() };
    upd(x => { if (e) x.expenses = x.expenses.map(y => y.id === e.id ? rec : y); else x.expenses.push(rec); });
    close(); app.say(e ? 'Spend updated' : `Added ${money(rec.amount)} · ${money(rec.amount / (split.length || 1))} each`);
  };
  return <Sheet title={e ? 'Edit spend' : 'Add a spend'} onClose={close} tall footer={<>{e && <button class="btn secondary" aria-label="Delete spend" onClick={() => setDel(true)}><I n="trash" s={18} /></button>}<button class="btn primary grow l" disabled={!title.trim() || amt <= 0 || !split.length} onClick={save}>{e ? 'Save' : 'Add spend'}</button></>}>
    <div class="input" style={{ height: 64 }}>₹<input type="number" inputMode="decimal" value={amount} onInput={x => setAmount(x.target.value)} placeholder="0" style={{ fontSize: 28, fontWeight: 700 }} autoFocus={!e} /></div>
    <label class="field"><span>What for</span><div class="input"><input value={title} onInput={x => setTitle(x.target.value)} placeholder="e.g. Dinner at Moon Dance Café" maxLength={60} /></div></label>
    <div class="field"><span>Category</span><div class="chips">{EXP_CATS.map(([k, l, ic]) => <Chip s on={c === k} onClick={() => setCat(k)}><I n={ic} s={14} />{l}</Chip>)}</div></div>
    <div class="field"><span>Paid by</span><div class="chips">{t.members.map(m => <Chip s on={paidBy === m.id} onClick={() => setPaidBy(m.id)}>{m.me ? 'You' : m.name.split(' ')[0]}</Chip>)}</div></div>
    <div class="field"><span style={{ display: 'flex', justifyContent: 'space-between' }}>Split between<button class="small" style={{ color: 'var(--brand-ink)' }} onClick={() => setSplit(split.length === t.members.length ? ['me'] : t.members.map(m => m.id))}>{split.length === t.members.length ? 'Only me' : 'Everyone'}</button></span>
      <div class="chips">{t.members.map(m => { const on = split.includes(m.id); return <Chip s on={on} onClick={() => setSplit(on ? split.filter(x => x !== m.id) : [...split, m.id])}>{m.me ? 'You' : m.name.split(' ')[0]}</Chip>; })}</div>
      {amt > 0 && split.length > 0 && <p class="hint">{money(amt / split.length)} each</p>}</div>
    <label class="field"><span>Day</span><div class="input"><select value={day} onChange={x => setDay(+x.target.value)}>{t.plan.map((_, i) => <option value={i}>Day {i + 1} · {fmtDate(addDays(t.start, i), { weekday: 'short', day: 'numeric', month: 'short' })}</option>)}</select></div></label>
    {del && <Confirm title="Delete this spend?" text={`${e.title} (${money(e.amount)}) will be removed and balances recalculated.`} onClose={() => setDel(false)} onYes={() => { upd(x => { x.expenses = x.expenses.filter(y => y.id !== e.id); }); close(); app.say({ text: 'Spend deleted', undo: () => upd(x => { x.expenses.push(e); }) }); }} />}
  </Sheet>;
}
