'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import run from '../lib/navora-run.json';
import SignalBand from './signal-band.jsx';
import {emitPulse} from '../lib/ledger-pulse.js';

const speeds=[{label:'¼×',value:.25},{label:'½×',value:.5},{label:'1×',value:1}];
const end=run.milestones.at(-1).t;
const fmt=n=>n.toLocaleString('en-US');
const tone=type=>type.startsWith('human')?'human':type.includes('failed')||type.includes('invalidated')?'warn':type.startsWith('diagnosis')||type.startsWith('retry')?'diag':'';

export default function RunReplay(){
  const [t,setT]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [speed,setSpeed]=useState(.25);
  const done=t>=end;
  useEffect(()=>{
    if(!playing||done)return;
    const timer=setInterval(()=>setT(v=>Math.min(end,v+speed*0.1)),100);
    return ()=>clearInterval(timer);
  },[playing,speed,done]);
  useEffect(()=>{if(done)setPlaying(false)},[done]);
  const shown=run.milestones.filter(m=>m.t<=t);
  const next=run.milestones.find(m=>m.t>t);
  const current=shown.at(-1);
  // Each new event sends a pulse through the field behind the page head.
  useEffect(()=>{if(current&&playing)emitPulse({x:innerWidth*.72,y:180,strength:tone(current.type)==='warn'?1.1:.7})},[current?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  return <main className="replay">
    <SignalBand className="replay-band">
    <div className="replay-head">
      <div>
        <Link href="/navora" className="eyebrow replay-kicker">NAVORA / REAL RUN</Link>
        <h1>A real run, replayed<span className="gradient-text">.</span></h1>
        <p className="lead">This is Navora's own engine, recorded from its event ledger. One specification is planned into three child specs, an integration test fails, Navora diagnoses the cause, retries only the faulty part and waits for a person to approve the merge.</p>
        <p className="replay-honest">Recorded {run.recorded_at} from <code>{run.command}</code> at Navora commit <code>{run.navora_commit}</code>. Models, the repository, delivery and Telegram are mocked; the orchestration, ledger, gates, diagnosis and recovery are real.</p>
      </div>
    </div>
    </SignalBand>
    <div className="shell replay-body">
    <div className="replay-stats" aria-label="Run summary">
      <div><strong>{fmt(run.events)}</strong><span>ledger events</span></div>
      <div><strong>{run.hash_chain_verified?'Intact':'Broken'}</strong><span>hash chain, {run.first_hash}… to {run.last_hash}…</span></div>
      <div><strong>{run.model_calls} / {run.tool_calls}</strong><span>model calls / tool calls</span></div>
      <div><strong>{fmt(run.tokens_reserved)}</strong><span>tokens reserved before calls; {fmt(run.tokens_settled)} used</span></div>
    </div>
    <div className="replay-controls">
      <button className="button primary" onClick={()=>{if(done)setT(0);setPlaying(v=>!v)}}>{playing?'Pause':done?'Replay again':t?'Resume':'Play the run'}</button>
      <button className="button secondary" disabled={!next||playing} onClick={()=>next&&setT(next.t)}>Next event</button>
      <button className="button secondary" onClick={()=>{setT(0);setPlaying(false)}}>Reset</button>
      <label className="gp-speed">Speed <select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{speeds.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
      <span className="replay-clock" aria-live="off">{t.toFixed(2)}s / {end.toFixed(2)}s · {shown.length} of {run.milestones.length} milestones</span>
    </div>
    <div className="replay-progress" aria-hidden="true"><i style={{width:(t/end*100)+'%'}}/></div>
    {current&&<p className="replay-now" aria-live="polite"><span>Now</span>{current.label}</p>}
    <ol className="replay-log">
      {shown.map(m=><li key={m.seq} className={tone(m.type)+(m===current?' current':'')}>
        <time>+{m.t.toFixed(2)}s</time>
        <span className="replay-seq">#{m.seq}</span>
        <span className="replay-label">{m.label}</span>
        <span className="replay-spec">{m.spec}</span>
        <code className="replay-hash" title="First characters of this event's hash in the chain">{m.hash}</code>
      </li>)}
    </ol>
    {!shown.length&&<p className="replay-empty">Press Play to step through the ledger. Each line is a real event, with its sequence number and the start of its hash.</p>}
    <p className="replay-foot">Showing {run.milestones.length} milestones of {fmt(run.events)} events; the rest are timers, tool authorizations and checkpoints. Reproduce it with <code>{run.command}</code> in the <a href="https://github.com/Prokalo/Navora">Navora repo <span className="out-arrow" aria-hidden="true"/></a></p>
    </div>
  </main>;
}
