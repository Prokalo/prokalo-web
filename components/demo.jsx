'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {getSnapshot,getAgent,formatTime,maxRunTime,specs,checkpoint as checkpointPlan} from '../lib/simulation.mjs';
import SignalBand from './signal-band.jsx';
import Circuit,{SECTORS} from './circuit.jsx';
import {emitPulse} from '../lib/ledger-pulse.js';

const fmt=n=>n.toLocaleString('en-US');
const teamLabels={Queued:'Queued',Racing:'In progress',Approval:'Ready for approval',Approved:'Approved'};
// Each role has its own car color, kept clear of the purple, green and yellow used for sectors.
export const ROLES=[{key:'planner',label:'Planner'},{key:'researcher',label:'Researcher'},{key:'builder',label:'Builder'},{key:'tester',label:'Tester'},{key:'reviewer',label:'Reviewer'}];
const roleOf=agent=>'role-'+agent.id.split('-')[0];
function getTone(agent){
  if(agent.stage==='Stalled')return 'amber';
  if(agent.stage==='Finished')return 'emerald';
  if(agent.stage==='Reworking'||agent.stage==='Verifying'||agent.kind==='reviewing')return 'lime';
  if(agent.kind==='testing')return 'ivory';
  return 'teal';
}

// Timing tower: agents in order of progress, each with its gap to the leader in seconds at the leader's pace.
function standings(agents){
  const order=[...agents].sort((a,b)=>b.progress-a.progress||a.elapsed-b.elapsed);
  const lead=order.find(a=>a.stage!=='Finished'&&a.stage!=='Queued');
  const pace=lead&&lead.elapsed>0?lead.progress/lead.elapsed:0;
  return order.map((a,i)=>({a,pos:i+1,gap:a.stage==='Finished'?'Finished':a.stage==='Queued'?'On grid':a===lead?'Leader':pace?'+'+((lead.progress-a.progress)/pace).toFixed(1)+'s':'—'}));
}

// Sector times for one agent: seconds spent in each third of the lap, or null if not reached yet.
function sectorTimes(plan,elapsed){
  const cross=SECTORS.map(()=>null);
  for(let t=plan.start;t<=Math.min(Math.floor(elapsed),plan.finish);t++){
    const p=getAgent(plan,t).progress;
    SECTORS.forEach((s,i)=>{if(cross[i]===null&&p>=Math.ceil(s.to*100))cross[i]=t});
  }
  return cross.map((c,i)=>c===null?null:c-(i?cross[i-1]:plan.start));
}
// Sector colors as in race timing: purple is the fastest of any agent in the same role on this spec,
// green matches the agent's own best sector, yellow is slower than its own best.
function sectorBoard(specId,elapsed){
  const plans=specs.find(s=>s.id===specId).agents;
  const times=Object.fromEntries(plans.map(p=>[p.id,sectorTimes(p,elapsed)]));
  const role=p=>p.id.split('-')[0];
  const fastest=Object.fromEntries([...new Set(plans.map(role))].map(r=>[r,SECTORS.map((_,i)=>Math.min(...plans.filter(p=>role(p)===r).map(p=>times[p.id][i]??Infinity)))]));
  const board={};
  for(const p of plans){
    const own=Math.min(...times[p.id].map(t=>t??Infinity));
    board[p.id]=times[p.id].map((t,i)=>t===null?{time:null,status:null}:{time:t,status:t<=fastest[role(p)][i]?'purple':t<=own?'green':'yellow'});
  }
  return board;
}
const sectorWords={purple:'Fastest in its role',green:'Its own best',yellow:'Slower than its best'};

// Telemetry for one agent: its three sectors, lap, speed and time on track.
function Telemetry({spec,agent,elapsed,sectors}){
  const plan=specs.find(s=>s.id===spec).agents.find(a=>a.id===agent.id);
  const current=agent.stage==='Queued'||agent.stage==='Finished'?-1:sectors.findIndex(x=>x.time===null);
  const started=sectors.reduce((t,x)=>t+(x.time??0),plan.start);
  const rate=plan.segments.find(x=>x.stage===agent.stage)?.rate??0;
  return <div className="gp-telemetry" aria-label={agent.role+' telemetry'}>
    {SECTORS.map((s,i)=>{const x=sectors[i];
      return <div key={s.id} className={'gp-sector'+(x.status?' sector-'+x.status:'')+(i===current?' live':'')}><span>{s.id}</span><strong>{x.time!==null?formatTime(x.time):i===current?formatTime(elapsed-started):'—'}</strong><small>{x.status?sectorWords[x.status]:i===current?'In this sector':'Not reached'}</small></div>;})}
    <div className="gp-sector"><span>Lap</span><strong>{agent.progress}%</strong><small>{agent.stage}</small></div>
    <div className="gp-sector"><span>Speed</span><strong>{agent.stage==='Finished'||agent.stage==='Queued'?0:rate}</strong><small>tokens per second</small></div>
    <div className="gp-sector"><span>On track</span><strong>{formatTime(agent.elapsed)}</strong><small>{fmt(agent.tokens)} tokens</small></div>
  </div>;
}

export default function Demo(){
  const [elapsed,setElapsed]=useState(0);
  const [running,setRunning]=useState(false);
  const [speed,setSpeed]=useState(1);
  const [approvals,setApprovals]=useState({});
  const [selected,setSelected]=useState(specs[0].id);
  const [selectedAgent,setSelectedAgent]=useState('planner');
  const [checkpoint,setCheckpoint]=useState(null); // null | 'pending' | {decision,note}
  const [guidance,setGuidance]=useState('');
  const checkpointDue=elapsed>=checkpointPlan.at&&checkpoint===null;
  const {teams,tokens,active,stalled,approved,waiting}=getSnapshot(elapsed,approvals);
  const team=teams.find(t=>t.id===selected);
  const agent=team.agents.find(a=>a.id===selectedAgent);
  const raceComplete=elapsed>=maxRunTime;
  const board=sectorBoard(team.id,elapsed);
  useEffect(()=>{if(checkpointDue){setCheckpoint('pending');setRunning(false);setSelected(checkpointPlan.spec);setSelectedAgent(checkpointPlan.agent)}},[checkpointDue]);
  useEffect(()=>{
    if(!running||raceComplete)return;
    const timer=setInterval(()=>setElapsed(t=>Math.min(maxRunTime,t+speed)),1000);
    return ()=>clearInterval(timer);
  },[running,speed,raceComplete]);
  useEffect(()=>{if(raceComplete)setRunning(false)},[raceComplete]);
  function advance(){setElapsed(t=>Math.min(maxRunTime,t+4))}
  function reset(){setElapsed(0);setRunning(false);setApprovals({});setSelected(specs[0].id);setSelectedAgent('planner');setCheckpoint(null);setGuidance('')}
  function resolveCheckpoint(decision){setCheckpoint({decision,note:guidance.trim()});setGuidance('');if(decision==='Denied')setElapsed(t=>Math.max(0,t-8));setRunning(true)}
  function approve(){if(team.stage==='Approval'){setApprovals(p=>({...p,[team.id]:elapsed}));emitPulse({x:innerWidth*.7,y:140,strength:1})}}
  return <main className="gp-page">
    <SignalBand className="gp-band">
    <div className="gp-heading">
      <div><Link href="/navora" className="gp-kicker">NAVORA / SOFTWARE FACTORY</Link><h1>Now Building</h1><p>A simulated run: four specs build in parallel, and you approve each merge.</p></div>
      <div className="gp-controls">
        <label className="gp-speed">Speed <select aria-label="Simulation speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label>
        <button className="button primary gp-start" onClick={()=>setRunning(v=>!v)} disabled={raceComplete}>{running?'Pause race':elapsed?'Resume race':'Start race'}</button>
        <button className="button secondary" onClick={advance} disabled={running||raceComplete}>Advance</button>
        <button className="button secondary" onClick={reset}>Reset</button>
      </div>
    </div>
    </SignalBand>
    <div className="grand-prix">
    <div className="gp-dashboard" aria-label="Race telemetry">
      <div className="gp-stat"><span>Elapsed</span><strong>{formatTime(elapsed)}</strong></div>
      <div className="gp-stat"><span>Simulated tokens</span><strong>{fmt(tokens)}</strong></div>
      <div className="gp-stat"><span>Active agents</span><strong>{active}<small> / {specs.reduce((n,s)=>n+s.agents.length,0)}</small></strong></div>
      <div className="gp-stat"><span>Stalled</span><strong className={stalled?'gp-warning':''}>{stalled}</strong></div>
      <div className="gp-stat"><span>Teams approved</span><strong>{approved}<small> / {teams.length}</small></strong></div>
      <div className="gp-race-state"><i className={running?'live':raceComplete?'finished':''}/>{approved===teams.length?'Complete':raceComplete?'Awaiting approval':running?'Race running':elapsed?'Paused':'Ready'}</div>
    </div>

    <section className="gp-team-selector" aria-label="Parallel specification teams">
      {teams.map(t=><button key={t.id} className={'gp-team-tab'+(selected===t.id?' selected':'')} aria-pressed={selected===t.id} onClick={()=>setSelected(t.id)}>
        <div><strong>SPEC-{t.id}</strong><span>{teamLabels[t.stage]}</span></div><b>{t.progress}%</b>
        <div className="gp-tab-progress" aria-hidden="true"><i style={{width:t.progress+'%'}}/></div>
      </button>)}
    </section>

    {checkpoint==='pending'&&<section className="gp-checkpoint" role="alertdialog" aria-label="Agent needs your input">
      <p className="eyebrow">HUMAN CHECKPOINT · SPEC-0.6 / BUILDER 3</p>
      <h2>Agent needs your input</h2>
      <p>Builder 3 is stalled on a concurrency conflict: two specs write to the same ledger. It proposes serializing writes behind a lock, which is safer but ~15% slower. Approve the approach, deny it and send it back to rework, or give your own guidance.</p>
      <div className="gp-checkpoint-options">
        <div className="gp-checkpoint-option"><strong>1 · Approve</strong><span>Builder 3 proceeds with the lock.</span><button className="button primary" onClick={()=>resolveCheckpoint('Approved')}>Approve approach</button></div>
        <div className="gp-checkpoint-option"><strong>2 · Deny</strong><span>Send it back to rework the approach.</span><button className="button secondary" onClick={()=>resolveCheckpoint('Denied')}>Deny — rework</button></div>
        <div className="gp-checkpoint-option"><strong>3 · Your input</strong><span>Type guidance; it is added to the log.</span><input aria-label="Your guidance for the agent" placeholder="Type guidance for the agent…" value={guidance} onChange={e=>setGuidance(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&guidance.trim())resolveCheckpoint('Guidance')}}/><button className="button secondary" disabled={!guidance.trim()} onClick={()=>resolveCheckpoint('Guidance')}>Send guidance</button></div>
      </div>
      <span className="gp-checkpoint-note">Simulation paused — in Navora, only this spec waits; the other teams keep building.</span>
    </section>}
    {checkpoint&&checkpoint!=='pending'&&<p className="gp-checkpoint-done">Checkpoint resolved: <strong>{checkpoint.decision}</strong>{checkpoint.note?` — “${checkpoint.note}”`:''}. {checkpoint.decision==='Denied'?'Builder 3 sent back to rework — watch its progress drop and recover.':'Builder 3 resumed with your decision recorded in the ledger.'}</p>}

    <section className="gp-team" aria-label={'Specification '+team.id+' execution team'}>
      <div className="gp-team-head"><div><h2>SPEC-{team.id}</h2><p>{team.agents.length} agents · Execution team <span className="gp-team-title">· {team.title}</span></p></div><div className="gp-team-score"><strong>{team.progress}%</strong><span>{team.finished}/{team.agents.length} finished</span></div></div>
      <div className="gp-team-progress" role="progressbar" aria-label={'Specification '+team.id+' team progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={team.progress}><i style={{width:team.progress+'%'}}/></div>
      <div className="gp-race">
        <div className="gp-race-main">
          <div className="gp-circuit-wrap"><Circuit agents={team.agents} tone={roleOf} selected={selectedAgent} onSelect={setSelectedAgent} sectors={board[selectedAgent]}/>
            <div className="gp-legends"><ul className="gp-legend" aria-label="Car colors by role">{ROLES.filter(r=>team.agents.some(a=>a.id.startsWith(r.key))).map(r=><li key={r.key}><i className={'gp-dot role-'+r.key} aria-hidden="true"/>{r.label}</li>)}</ul>
            <ul className="gp-legend" aria-label="Sector colors">{Object.entries(sectorWords).map(([k,v])=><li key={k}><i className={'gp-sector-key sector-'+k} aria-hidden="true"/>{v}</li>)}</ul></div>
          </div>
          <p className="gp-telemetry-title"><span>TELEMETRY</span> SPEC-{team.id} / {agent.role}</p>
          <Telemetry spec={team.id} agent={agent} elapsed={elapsed} sectors={board[agent.id]}/>
        </div>
        <ol className="gp-tower" aria-label={'SPEC-'+team.id+' timing tower'}>
          {standings(team.agents).map(({a,pos,gap})=><li key={a.id} className={selectedAgent===a.id?'inspected':''}>
            <span className="gp-pos">{pos}</span>
            <button className="gp-agent-label" aria-pressed={selectedAgent===a.id} onClick={()=>setSelectedAgent(a.id)}><i className={'gp-dot '+roleOf(a)} aria-hidden="true"/><strong>{a.role}</strong><span className={a.stage==='Queued'?'':getTone(a)}>{a.stage}</span></button>
            <span className="gp-lap" role="progressbar" aria-label={a.role+' progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.progress}><b>{a.progress}%</b><i><i style={{width:a.progress+'%'}}/></i></span>
            <span className="gp-minisectors" aria-label={'Sectors: '+board[a.id].map((x,i)=>SECTORS[i].id+' '+(x.status?sectorWords[x.status]:'not reached')).join(', ')}>{board[a.id].map((x,i)=><i key={i} className={x.status?'sector-'+x.status:''}/>)}</span>
            <span className="gp-gap">{gap}</span>
          </li>)}
        </ol>
      </div>
      <div className="gp-gate"><button className={'button '+(team.stage==='Approval'?'primary':'secondary')} onClick={approve} disabled={team.stage!=='Approval'}>{team.stage==='Approved'?'Merge approved ✓':'Approve merge'}</button><span>{team.stage==='Approved'?'Simulated human approval recorded.':team.stage==='Approval'?`All ${team.agents.length} agents finished. Awaiting human approval.`:`Merge is locked until all ${team.agents.length} agents finish.`}</span></div>
    </section>

    <section className="gp-detail" aria-label="Factory floor">
      <article><p className="eyebrow">FACTORY FLOOR / ALL SPECS</p><h2>Where work is right now</h2>
        <div className="gp-agent-stats">
          {['Research','Plan','Build','Review','Done'].map(step=>{
            const kinds={Research:['Researching'],Plan:['Planning'],Build:['Building','Reworking','Stalled'],Review:['Testing','Reviewing','Verifying'],Done:['Finished']}[step];
            const n=teams.flatMap(t=>t.agents).filter(a=>kinds.includes(a.stage)).length;
            return <div key={step}><span>{step}</span><strong>{n}</strong></div>;
          })}
        </div>
        <p className="gp-detail-status">{waiting>0?`${waiting} spec${waiting>1?'s':''} at the merge gate, awaiting your approval.`:stalled>0?`${stalled} agent${stalled>1?'s':''} stalled — the factory routes around blocked work instead of stopping the line.`:'All lines moving. No spec is waiting on a human right now.'}</p>
      </article>
      <article><p className="eyebrow">SPEC-{team.id} / SELECTED AGENT</p><h2>{agent.role}</h2><p className="gp-detail-status">{agent.detail}</p>
        {agent.events.length?<ol className="gp-event-list">{[...agent.events].reverse().slice(0,4).map(e=><li key={e.time+'-'+e.stage}><time>{formatTime(e.time)}</time><div><strong>{e.stage}</strong><small>{e.detail}</small></div></li>)}</ol>:<p className="gp-detail-status">No events yet. Start the race.</p>}
      </article>
    </section>
    <p className="gp-note">Synthetic demonstration only. No real agent executions or repository merges occur. <Link href="/navora/replay">Watch a real recorded run instead.</Link> {waiting>0&&`${waiting} team${waiting>1?'s':''} awaiting approval.`}</p>
    </div>
  </main>;
}
