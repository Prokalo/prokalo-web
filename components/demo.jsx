'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {getSnapshot,formatTime,maxRunTime,specs} from '../lib/simulation.mjs';

const labels={Queued:'Queued',Planning:'Planning',Building:'Builder active',Reviewing:'In review',Stalled:'Stalled',Reworking:'Rework',Verifying:'Verifying',Approval:'Needs approval',Approved:'Approved'};
const tones={Queued:'neutral',Planning:'blue',Building:'blue',Reviewing:'violet',Stalled:'amber',Reworking:'violet',Verifying:'violet',Approval:'amber',Approved:'green'};
const scale=[0,12,62,95,100];
const fmt=n=>n.toLocaleString('en-US');

export default function Demo() {
  const [elapsed,setElapsed]=useState(0);
  const [running,setRunning]=useState(false);
  const [speed,setSpeed]=useState(1);
  const [approvals,setApprovals]=useState({});
  const [selected,setSelected]=useState(specs[0].id);
  const {lanes,tokens,active,stalled,approved,waiting}=getSnapshot(elapsed,approvals);
  const lane=lanes.find(l=>l.id===selected);
  const finished=approved===specs.length;
  const allAtGate=elapsed>=maxRunTime;
  useEffect(()=>{
    if(!running||allAtGate||finished)return;
    const timer=setInterval(()=>setElapsed(t=>Math.min(maxRunTime,t+speed)),1000);
    return ()=>clearInterval(timer);
  },[running,speed,allAtGate,finished]);
  useEffect(()=>{if(allAtGate||finished)setRunning(false)},[allAtGate,finished]);
  function reset(){setElapsed(0);setRunning(false);setApprovals({});setSelected(specs[0].id)}
  function approve(id){if(lanes.find(l=>l.id===id)?.stage==='Approval')setApprovals(p=>({...p,[id]:elapsed}))}
  return <main className="shell demo-page">
    <Link className="back-link" href="/navora">← Navora</Link>
    <div className="demo-header">
      <div><div className="demo-kicker"><span className="simulation-dot"/> SYNTHETIC TELEMETRY</div><h1>Factory control</h1><p>Run a parallel specification workflow. Review the evidence and approve each completed specification.</p></div>
      <div className="demo-controls"><label className="speed-control">Speed<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label><button className="button secondary" onClick={reset}>Reset</button><button className="button primary" onClick={()=>setRunning(v=>!v)} disabled={allAtGate||finished}>{running?'Pause':elapsed?'Resume':'Run simulation'}</button></div>
    </div>
    <div className="metric-grid">
      <div className="metric"><span>Elapsed</span><strong>{formatTime(elapsed)}</strong><small>{finished?'Complete':running?'Running':allAtGate?'Awaiting approval':'Paused'}</small></div>
      <div className="metric"><span>Simulated tokens</span><strong>{fmt(tokens)}</strong><small>Across all specifications</small></div>
      <div className="metric"><span>Active lanes</span><strong>{active}<i> / {specs.length}</i></strong><small className={stalled?'amber-text':''}>{stalled} stalled · {waiting} awaiting approval</small></div>
      <div className="metric"><span>Approved</span><strong>{approved}<i> / {specs.length}</i></strong><small>Human approval gate</small></div>
    </div>
    <section className="race-panel" aria-label="Specification lanes">
      <div className="panel-head"><div><h2>Specification lanes</h2><p>Each lane represents a distinct specification.</p></div><span className="panel-count">{specs.length} specs</span></div>
      <div className="race-scroll"><div className="race-table">
        <div className="race-columns"><span>SPECIFICATION</span><div className="phase-head"><span>PLAN</span><span>BUILD</span><span>REVIEW</span><span>GATE</span></div><span>TELEMETRY</span></div>
        {lanes.map(l=><div key={l.id} className={'lane-row '+(l.id===selected?'selected':'')}>
          <button className="lane-name" onClick={()=>setSelected(l.id)} aria-pressed={l.id===selected}><span className="spec-id">SPEC {l.id}</span><strong>{l.title}</strong><span className={'status '+tones[l.stage]}><i/>{labels[l.stage]}</span></button>
          <div className="lane-track-wrap"><div className="mobile-phase-head" aria-hidden="true"><span>Plan</span><span>Build</span><span>Review</span><span>Gate</span></div><div className={'lane-track '+tones[l.stage]} role="progressbar" aria-label={l.title+' progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={l.progress}>
            {scale.slice(1,-1).map(x=><span className="track-marker" key={x} style={{left:x+'%'}}/>)}
            <div className="track-fill" style={{width:l.progress+'%'}}/>
            <span className="lane-cursor" style={{left:l.progress+'%'}}>{l.stage==='Stalled'?'!':l.stage==='Approved'?'✓':''}</span>
          </div><div className="track-caption"><span>{l.progress}%</span><span>{l.stage==='Stalled'?'Waiting for dependency':l.stage==='Approval'?'Human gate':l.stage==='Approved'?'Verified & approved':''}</span></div></div>
          <div className="lane-telemetry"><div><span>{fmt(l.tokens)} <small>tokens</small></span><span>{formatTime(l.elapsed)}</span></div>{l.stage==='Approval'&&<button className="approve-button" onClick={()=>approve(l.id)}>Approve ✓</button>}</div>
        </div>)}
      </div></div>
      <div className="race-legend"><span><i className="legend-blue"/> Execution</span><span><i className="legend-violet"/> Review / rework</span><span><i className="legend-amber"/> Stall / gate</span><span><i className="legend-green"/> Approved</span></div>
    </section>
    <section className="detail-grid" aria-label="Selected specification detail">
      <article className="detail-panel"><p className="eyebrow">SELECTED SPEC · {lane.id}</p><h2>{lane.title}</h2><span className={'status '+tones[lane.stage]}><i/>{labels[lane.stage]}</span><p className="detail-description">{lane.detail}</p><div className="detail-numbers"><div><span>Progress</span><strong>{lane.progress}%</strong></div><div><span>Tokens</span><strong>{fmt(lane.tokens)}</strong></div><div><span>Elapsed</span><strong>{formatTime(lane.elapsed)}</strong></div></div>{lane.stage==='Approval'&&<button className="button primary" onClick={()=>approve(lane.id)}>Approve simulation evidence</button>}</article>
      <article className="detail-panel"><p className="eyebrow">EVENT LOG · {lane.id}</p><h2>Agent handoffs</h2>{lane.events.length?<ol className="event-list">{[...lane.events].reverse().map(e=><li key={e.time+'-'+e.stage}><time>{formatTime(e.time)}</time><span><strong>{e.stage}</strong><small>{e.detail}</small></span></li>)}</ol>:<p className="detail-description">No activity yet. Run the simulation to dispatch this specification.</p>}</article>
    </section>
    <p className="simulation-note">Demonstration only. Specifications, times, progress, token usage and review outcomes are illustrative and not connected to the Navora runtime.</p>
  </main>
}
