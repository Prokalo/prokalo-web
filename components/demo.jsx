'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {getSnapshot,getTeam,getAgent,formatTime,maxRunTime,specs,LIMITS,nearLimit,checkpoint as checkpointPlan} from '../lib/simulation.mjs';
import FlowTelemetry from './flow-telemetry.jsx';
import SignalBand from './signal-band.jsx';
import Circuit,{STAGES,stageOf,flagged,initials} from './circuit.jsx';
import {emitPulse} from '../lib/ledger-pulse.js';

const fmt=n=>n.toLocaleString('en-US');
const teamLabels={Queued:'Queued',Racing:'In progress',Approval:'Ready for approval',Approved:'Approved'};
const started=a=>a.stage!=='Queued'&&a.elapsed>0;
const pace=a=>started(a)?a.progress/a.elapsed:0;
// The timing tower groups cars by the stage they run, so each sector of the track has its own block.
function stageGroups(agents){
  return STAGES.map(s=>{
    const cars=agents.filter(a=>stageOf(a)===s);
    const best=cars.length>1?cars.filter(started).sort((p,q)=>pace(q)-pace(p))[0]:null;
    return {s,cars,best,done:cars.filter(a=>a.stage==='Finished').length,tokens:cars.reduce((n,a)=>n+a.tokens,0)};
  }).filter(g=>g.cars.length);
}
// In the tower, an agent near a limit says which one, so the amber explains itself.
function statusOf(a){
  const near=nearLimit(a);
  if(near==='steps')return a.steps+' of '+LIMITS.maxSteps+' steps used';
  if(near==='toolCalls')return a.toolCalls+' of '+LIMITS.maxToolCalls+' tool calls used';
  if(near==='attempts')return 'Last attempt';
  return stageStatus(a);
}
function stageStatus(a){
  if(a.stage==='Reworking')return 'Sent back from review';
  if(a.stage==='In review')return 'Handed off to review';
  if(a.stage==='Sent back')return 'Waiting on rework';
  return a.stage;
}

// Time the spec has been on track: from its first dispatch to now, or to its last agent's finish.
function specTime(team){
  const run=team.agents.filter(a=>a.stage!=='Queued');
  if(!run.length)return 0;
  return Math.max(...run.map(a=>a.start+a.elapsed))-Math.min(...run.map(a=>a.start));
}

// Where the spec as a whole is: the furthest stage any of its agents has reached, then the merge gate.
function specSector(team){
  if(team.stage==='Approval')return ['Merge','Ready to merge'];
  if(team.stage==='Approved')return ['Merge','Merged'];
  if(team.stage==='Queued')return [STAGES[0].label,'Stage 1 of 5 · starting'];
  const i=Math.max(...team.agents.filter(a=>a.stage!=='Queued').map(a=>STAGES.indexOf(stageOf(a))));
  const back=team.agents.some(a=>a.stage==='Reworking');
  return [STAGES[i].label,back?(i+1)+' of 5 · rework':'Stage '+(i+1)+' of 5'];
}

// Telemetry: the spec's current sector, then the selected agent's lap, speed and time on track.
function Telemetry({agent,spec,team}){
  const [sectorName,sectorNote]=specSector(team);
  const near=nearLimit(agent);
  // Top row: where the agent is. Bottom row: what it has used, against Navora's limits.
  const cells=[
    ['Sector',sectorName,sectorNote],
    ['Attempt',agent.lap+' of '+LIMITS.maxAttempts,agent.lap>1?'Retry '+(agent.lap-1)+' of '+(LIMITS.maxAttempts-1)+', after review':'First try'],
    ['Lap progress',agent.lapProgress+'%',stageStatus(agent)],
    ['On track',formatTime(agent.elapsed),'time since dispatch'],
    ['Steps',agent.steps+' / '+LIMITS.maxSteps,'model steps this attempt'],
    ['Tool calls',agent.toolCalls+' / '+LIMITS.maxToolCalls,'this attempt'],
    ['Speed',agent.rate,'tokens per second'],
    ['Tokens',fmt(agent.tokens),'simulated'],
  ];
  return <div className="gp-telemetry" aria-label={agent.role+' telemetry'}>
    {cells.map(([k,v,note])=><div key={k} className={'gp-sector'+((k==='Lap progress'&&(agent.stage==='Reworking'||agent.stage==='Stalled'))||(k==='Steps'&&near==='steps')||(k==='Tool calls'&&near==='toolCalls')||(k==='Attempt'&&near==='attempts')?' flagged':'')+(k==='Sector'?' spec'+(team.stage==='Approval'?' ready':''):'')}><span>{k}</span><strong>{v}</strong><small>{note}</small></div>)}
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
          <div className="gp-circuit-wrap"><Circuit plans={specs.find(s=>s.id===team.id).agents} elapsed={elapsed} running={running&&checkpoint!=='pending'} speed={speed} selected={selectedAgent} onSelect={setSelectedAgent} gate={team.stage}/>
            <ul className="gp-legend" aria-label="How to read the circuit">
              <li><i className="gp-dot active" aria-hidden="true"/>Sector with work in progress</li>
              <li><i className="gp-dot flagged" aria-hidden="true"/>Blocked, sent back, or near a limit</li>
              <li><i className="gp-dot fastest" aria-hidden="true"/>Fastest in its stage</li>
            </ul>
          </div>
          <p className="gp-telemetry-title"><span>TELEMETRY</span> SPEC-{team.id} / {agent.role}</p>
          <Telemetry spec={team.id} agent={agent} team={team}/>
          <FlowTelemetry elapsed={elapsed} speed={speed} approvals={approvals} running={running&&checkpoint!=='pending'} status={checkpoint==='pending'?'checkpoint':waiting>0?'approval':stalled>0?'stalled':'running'} sectorAt={t=>specSector(getTeam(specs.find(s=>s.id===team.id),t,approvals[team.id]))[0]}/>
        </div>
        <div className="gp-tower" aria-label={'SPEC-'+team.id+' timing tower'}>
          {stageGroups(team.agents).map(({s,cars,best,done,tokens:stageTokens})=><section key={s.key} className="gp-tower-stage" aria-label={s.label+' stage'}>
            <h3><span>{s.label}</span><small>{done}/{cars.length} done · {fmt(stageTokens)} tokens</small></h3>
            <ol>{cars.map(a=><li key={a.id} className={(selectedAgent===a.id?'inspected':'')+(flagged(a)?' flagged':'')}>
              <button className="gp-agent-label" aria-pressed={selectedAgent===a.id} onClick={()=>setSelectedAgent(a.id)}>
                <b className="gp-initials" aria-hidden="true">{a.stage==='Stalled'?'!':initials(a)}</b>
                <strong>{a.role}{a===best&&<em className="gp-fastest">Fastest</em>}</strong>
                <span>{statusOf(a)}</span>
              </button>
              <span className="gp-lap" role="progressbar" aria-label={a.role+' lap progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.lapProgress}><b>{a.lap>1?'Lap '+a.lap+' · ':''}{a.lapProgress}%</b><i><i style={{width:a.lapProgress+'%'}}/></i></span>
              <span className="gp-gap">{a.stage==='Queued'?'—':<>{formatTime(a.elapsed)}<small>{fmt(a.tokens)}<i> tokens</i></small></>}</span>
            </li>)}</ol>
          </section>)}
          <div className="gp-tower-total"><span>SPEC-{team.id} total</span><strong>{formatTime(specTime(team))}<small>{fmt(team.tokens)} tokens</small></strong></div>
        </div>
      </div>
      <div className="gp-gate"><button className={'button '+(team.stage==='Approval'?'primary':'secondary')} onClick={approve} disabled={team.stage!=='Approval'}>{team.stage==='Approved'?'Merge approved ✓':'Approve merge'}</button><span>{team.stage==='Approved'?'Simulated human approval recorded.':team.stage==='Approval'?`All ${team.agents.length} agents finished. Awaiting human approval.`:`Merge is locked until all ${team.agents.length} agents finish.`}</span></div>
    </section>

    <section className="gp-detail" aria-label="Factory floor">
      <article><p className="eyebrow">FACTORY FLOOR / ALL SPECS</p><h2>Where work is right now</h2>
        <div className="gp-agent-stats">
          {['Research','Plan','Build','Test','Review','Done'].map(step=>{
            const kinds={Research:['Researching'],Plan:['Planning'],Build:['Building','Reworking','Stalled'],Test:['Testing'],Review:['Reviewing','Verifying','In review','Sent back','Re-reviewing'],Done:['Finished']}[step];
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
