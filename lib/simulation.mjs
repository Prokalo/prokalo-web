// Synthetic telemetry only. Every value is derived from elapsed simulated time.
const phase = (name, duration, progress, rate, detail) => ({name,duration,progress,rate,detail});
const plan = n => phase('Planning',n,12,85,'Orchestrator is preparing the execution contract.');
const build = n => phase('Building',n,62,235,'Builder is implementing the assigned specification.');
const review = n => phase('Reviewing',n,90,125,'Reviewer is checking requirements and evidence.');
const stall = n => phase('Stalled',n,62,0,'Waiting for a dependency; token consumption is paused.');
const rework = n => phase('Reworking',n,92,210,'Builder is addressing review findings.');
const verify = n => phase('Verifying',n,95,135,'Reviewer is verifying the updated evidence.');

export const specs = [
  {id:'003.3',title:'Provider request lifecycle',start:0,phases:[plan(5),build(16),review(11),rework(8),verify(6)]},
  {id:'003.4',title:'Execution telemetry',start:3,phases:[plan(4),build(15),stall(13),review(10),verify(5)]},
  {id:'003.5',title:'Artifact validation',start:6,phases:[plan(6),build(18),review(12),verify(6)]},
  {id:'003.6',title:'Concurrency controls',start:10,phases:[plan(5),build(22),review(10),rework(7),verify(6)]},
];
export const maxRunTime = Math.max(...specs.map(s=>s.start+s.phases.reduce((n,p)=>n+p.duration,0)));
export const formatTime = seconds => `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;

export function getLane(spec, seconds, approvedAt) {
  const t = Math.max(0, Math.floor(seconds));
  if(t < spec.start) return {stage:'Queued',progress:0,tokens:0,elapsed:0,detail:'Waiting for orchestrator dispatch.',events:[]};
  let remaining=t-spec.start, tokens=0, prior=0, cursor=spec.start;
  const events=[];
  for(const p of spec.phases) {
    events.push({time:cursor,stage:p.name,detail:p.detail});
    const used=Math.min(remaining,p.duration);
    tokens+=used*p.rate;
    if(remaining<p.duration) return {stage:p.name,progress:Math.round(prior+(p.progress-prior)*used/p.duration),tokens,elapsed:t-spec.start,detail:p.detail,events};
    prior=p.progress;remaining-=p.duration;cursor+=p.duration;
  }
  events.push({time:cursor,stage:'Approval',detail:'Verification complete. Human approval required.'});
  const complete=Number.isFinite(approvedAt)&&approvedAt>=cursor&&t>=approvedAt;
  if(complete) events.push({time:approvedAt,stage:'Approved',detail:'Human approved the simulated evidence.'});
  return {stage:complete?'Approved':'Approval',progress:complete?100:95,tokens,elapsed:(complete?approvedAt:t)-spec.start,detail:events.at(-1).detail,events};
}

export function getSnapshot(seconds, approvals={}) {
  const lanes=specs.map(spec=>({...spec,...getLane(spec,seconds,approvals[spec.id])}));
  return {lanes,tokens:lanes.reduce((n,l)=>n+l.tokens,0),active:lanes.filter(l=>!['Queued','Approval','Approved','Stalled'].includes(l.stage)).length,stalled:lanes.filter(l=>l.stage==='Stalled').length,approved:lanes.filter(l=>l.stage==='Approved').length,waiting:lanes.filter(l=>l.stage==='Approval').length};
}
