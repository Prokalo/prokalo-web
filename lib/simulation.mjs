// Synthetic race telemetry. Team size scales with spec complexity:
// more complex specs get more builders, researchers and reviewers.
// Dependencies are encoded in the schedule, not inferred from visual progress.
const task = (stage,duration,rate,detail) => ({stage,duration,rate,detail});
const duration = segments => segments.reduce((n,s)=>n+s.duration,0);
const makeAgent = (id,role,kind,start,segments) => ({
  id,role,kind,start,segments,finish:start+duration(segments),
});

function makeSpec(id,title,offset,variant,team={builders:5,reviewers:3,researchers:1}) {
  const researchers=Array.from({length:team.researchers},(_,i)=>makeAgent('researcher'+(i?'-'+(i+1):''),'Researcher'+(team.researchers>1?' '+(i+1):''),'planning',1+offset+i,[
    task('Researching',7+variant+i*2,120,'Gathering repository context and constraints.'),
  ]));
  // Planning starts once research is in, so the stages run in the same order as the track.
  const researchDone=Math.max(...researchers.map(a=>a.finish));
  const planners=Array.from({length:team.planners??1},(_,i)=>makeAgent('planner'+(i?'-'+(i+1):''),'Planner'+((team.planners??1)>1?' '+(i+1):''),'planning',researchDone+i,[
    task('Planning',5+variant+i*2,95,'Preparing the execution contract and task boundaries.'),
  ]));
  const buildStart=Math.max(...planners.map(a=>a.finish),...researchers.map(a=>a.finish));
  const buildLength=i=>11+((i+variant*2)%6);
  const firstPass=i=>buildStart+(i%2)+buildLength(i)+(i===2?6+variant:0);
  const testStart=Math.max(...Array.from({length:team.builders},(_,i)=>firstPass(i)));
  const tester=makeAgent('tester','Tester','testing',testStart,[
    task('Testing',6+variant,115,'Running the simulated test suite.'),
  ]);
  // On some specs, review finds a problem and sends one builder back for a second lap.
  const firstReview=5+variant;
  const sentBackAt=tester.finish+firstReview;
  const builders=Array.from({length:team.builders},(_,i)=>{
    const length=buildLength(i);
    const segments=i===2?[
      task('Building',5,240,'Implementing the assigned component.'),
      task('Stalled',6+variant,0,'Waiting for a dependency. Progress and tokens are paused.'),
      task('Building',length-5,240,'Dependency resolved; resuming implementation.'),
    ]:i===team.sendBack?[
      task('Building',length,230,'Implementing the assigned component.'),
      task('In review',sentBackAt-firstPass(i),0,'Handed off; waiting on test and review.'),
      task('Reworking',5,185,'Sent back from review: fixing the finding on a second lap.'),
    ]:[task('Building',length,210+i*15,'Implementing the assigned component.')];
    const agent=makeAgent('builder-'+(i+1),'Builder '+(i+1),'building',buildStart+(i%2),segments);
    // One builder on the bigger specs has a heavy task that takes 9 of its 10 steps.
    if(i===team.heavy)agent.heavy=true;
    return agent;
  });
  const reviewers=Array.from({length:team.reviewers},(_,i)=>makeAgent('reviewer-'+(i+1),'Reviewer '+(i+1),'reviewing',tester.finish,
    i===0&&team.sendBack!==undefined?[
      task('Reviewing',firstReview,135,'Checking the implementation and test evidence.'),
      task('Sent back',5,0,'Found a problem and sent the work back to build.'),
      task('Re-reviewing',4,135,'Checking the reworked component.'),
    ]:[
      task('Reviewing',5+i*2+variant,135+i*15,'Checking the implementation and test evidence.'),
      ...(i===1?[task('Verifying',3,105,'Verifying the final review evidence.')]:[]),
    ]));
  const agents=[...planners,...researchers,...builders,tester,...reviewers];
  return {id,title,agents,readyAt:Math.max(...agents.map(a=>a.finish))};
}

export const specs=[
  makeSpec('0.3','Provider request lifecycle',0,0,{builders:3,reviewers:1,researchers:1}),
  makeSpec('0.4','Execution telemetry',0,1,{builders:5,reviewers:3,researchers:1,sendBack:4,heavy:0}),
  makeSpec('0.5','Artifact validation',0,2,{builders:4,reviewers:2,researchers:1}),
  makeSpec('0.6','Concurrency controls',0,3,{builders:7,reviewers:3,researchers:2,planners:2,sendBack:4,heavy:5}),
];
// The human checkpoint opens while SPEC-0.6 Builder 3 is stalled, so the
// question it asks matches what the agent's own log shows at that moment.
const checkpointSpec=specs.find(s=>s.id==='0.6');
const checkpointAgent=checkpointSpec.agents.find(a=>a.id==='builder-3');
export const checkpoint={spec:checkpointSpec.id,agent:checkpointAgent.id,
  at:checkpointAgent.start+checkpointAgent.segments[0].duration+2};
export const maxRunTime=Math.max(...specs.map(s=>s.readyAt));
export const formatTime=seconds=>{
  const t=Math.max(0,Math.floor(seconds));
  return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
};

// Limits from Navora's own config (github.com/Prokalo/Navora, config/factory.yaml and config/agents/*.yaml):
// each agent invocation may take at most 10 model steps and 30 tool calls, and a spec gets its first
// attempt plus at most 2 automatic retries (rework), so 3 attempts in all.
export const LIMITS={maxSteps:10,maxToolCalls:30,maxAttempts:3};
// An agent at work is near its limit once it has used 80% of its steps or tool calls (8 of 10, 24 of 30),
// or is on its last attempt. The demo marks it amber so it stands out before it runs out.
export function nearLimit(a){
  if(!(a.rate>0))return null;
  if(a.steps>=LIMITS.maxSteps*.8)return 'steps';
  if(a.toolCalls>=LIMITS.maxToolCalls*.8)return 'toolCalls';
  if(a.lap>=LIMITS.maxAttempts)return 'attempts';
  return null;
}
// A small stable hash, so each agent's simulated step plan is the same on every run.
const hash=str=>{let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// How many steps an agent's attempt takes and how many tool calls each step makes. Stays inside LIMITS.
function stepPlan(agent,lap){
  const seed=agent.id+':'+agent.start+':'+agent.segments.length+':'+lap;
  const steps=agent.heavy?9:4+hash(seed)%4;
  const calls=Array.from({length:steps},(_,i)=>1+hash(seed+':'+i)%3);
  return {steps,calls};
}
function usage(agent,lap,lapExact,queued){
  if(queued)return {steps:0,toolCalls:0};
  const plan=stepPlan(agent,lap);
  const steps=lapExact>=1?plan.steps:Math.min(plan.steps,Math.floor(lapExact*plan.steps)+1);
  return {steps,toolCalls:plan.calls.slice(0,steps).reduce((n,c)=>n+c,0)};
}

// Seconds may be fractional, so the demo can place cars between one-second ticks.
export function getAgent(agent,seconds) {
  const t=Math.max(0,seconds);
  if(t<agent.start)return {...agent,stage:'Queued',progress:0,tokens:0,elapsed:0,detail:'Waiting for dispatch or prerequisite agents.',rate:0,events:[],lap:1,laps:1,lapProgress:0,lapExact:0,steps:0,toolCalls:0};
  const totalWork=agent.segments.filter(p=>p.rate>0).reduce((sum,p)=>sum+p.duration,0);
  let cursor=agent.start,remaining=t-agent.start,work=0,tokens=0,lap=1,lapWork=0;
  // A lap is one pass through the agent's stage; work sent back from review starts another.
  const laps=[[]];for(const p of agent.segments){if(p.stage==='Reworking'||p.stage==='Re-reviewing')laps.push([]);laps.at(-1).push(p)}
  const lapTotal=n=>laps[n-1].filter(p=>p.rate>0).reduce((sum,p)=>sum+p.duration,0);
  const events=[];
  for(const p of agent.segments){
    if(p.stage==='Reworking'||p.stage==='Re-reviewing'){lap++;lapWork=0}
    events.push({time:cursor,stage:p.stage,detail:p.detail});
    const used=Math.min(remaining,p.duration);
    if(p.rate>0){work+=used;lapWork+=used}
    tokens+=used*p.rate;
    if(remaining<p.duration)return {...agent,stage:p.stage,progress:Math.min(99,Math.floor(work/totalWork*100)),tokens:Math.floor(tokens),rate:p.rate,elapsed:t-agent.start,detail:p.detail,events,
      lap,laps:laps.length,lapProgress:Math.min(100,Math.floor(lapWork/lapTotal(lap)*100)),lapExact:Math.min(1,lapWork/lapTotal(lap)),
      ...usage(agent,lap,Math.min(1,lapWork/lapTotal(lap)),false)};
    remaining-=p.duration;cursor+=p.duration;
  }
  events.push({time:agent.finish,stage:'Finished',detail:'Assigned work completed in the simulation.'});
  return {...agent,stage:'Finished',progress:100,rate:0,tokens,elapsed:agent.finish-agent.start,detail:events.at(-1).detail,events,lap:laps.length,laps:laps.length,lapProgress:100,lapExact:1,...usage(agent,laps.length,1,false)};
}

export function getTeam(spec,seconds,approvedAt){
  const t=Math.max(0,Math.floor(seconds));
  const agents=spec.agents.map(a=>getAgent(a,t));
  const finished=agents.filter(a=>a.stage==='Finished').length;
  const complete=finished===agents.length;
  const approved=complete&&Number.isFinite(approvedAt)&&approvedAt>=spec.readyAt&&approvedAt<=t;
  const started=agents.some(a=>a.stage!=='Queued');
  return {...spec,agents,finished,stage:approved?'Approved':complete?'Approval':started?'Racing':'Queued',
    progress:Math.floor(agents.reduce((n,a)=>n+a.progress,0)/agents.length),
    tokens:agents.reduce((n,a)=>n+a.tokens,0),
    // Tokens per second being generated at this instant: the sum of each working agent's current rate.
    rate:agents.reduce((n,a)=>n+a.rate,0),
    stalled:agents.filter(a=>a.stage==='Stalled').length,
    active:agents.filter(a=>!['Queued','Finished','Stalled','In review','Sent back'].includes(a.stage)).length,
  };
}

export function getSnapshot(seconds,approvals={}){
  const teams=specs.map(s=>getTeam(s,seconds,approvals[s.id]));
  return {teams,tokens:teams.reduce((n,s)=>n+s.tokens,0),rate:teams.reduce((n,s)=>n+s.rate,0),active:teams.reduce((n,s)=>n+s.active,0),
    stalled:teams.reduce((n,s)=>n+s.stalled,0),approved:teams.filter(s=>s.stage==='Approved').length,
    waiting:teams.filter(s=>s.stage==='Approval').length};
}
