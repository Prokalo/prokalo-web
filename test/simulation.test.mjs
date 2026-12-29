import {test} from 'node:test';
import assert from 'node:assert/strict';
const firstPass=a=>{let t=a.start;for(const p of a.segments){if(p.stage==='In review')return t;t+=p.duration}return t};
import {getSnapshot,getAgent,getTeam,formatTime,specs,maxRunTime,checkpoint} from '../lib/simulation.mjs';

test('team size scales with spec complexity and all specs start together',()=>{
  const s=getSnapshot(0);
  assert.equal(s.tokens,0);assert.equal(s.active,0);
  assert.deepEqual(s.teams.map(t=>t.agents.length),[7,11,9,15]);
  for(const team of s.teams){
    assert.ok(team.agents[0].role.startsWith('Planner'));
    assert.ok(team.agents.every(a=>a.stage==='Queued'&&a.progress===0));
    assert.equal(Math.min(...team.agents.map(a=>a.start)),1);
  }
});

test('builders wait for planning and research; testers and reviewers wait for predecessors',()=>{
  for(const spec of specs){
    const planners=spec.agents.filter(a=>a.role.startsWith('Planner'));
    const researchers=spec.agents.filter(a=>a.role.startsWith('Researcher'));
    const builders=spec.agents.filter(a=>a.role.startsWith('Builder'));
    const tester=spec.agents.find(a=>a.role==='Tester');
    const reviewers=spec.agents.filter(a=>a.role.startsWith('Reviewer'));
    assert.ok(planners.every(p=>p.start>=Math.max(...researchers.map(r=>r.finish))));
    assert.ok(builders.every(a=>a.start>=Math.max(...planners.map(p=>p.finish),...researchers.map(r=>r.finish))));
    assert.ok(tester.start>=Math.max(...builders.map(firstPass)));
    assert.ok(reviewers.every(a=>a.start>=tester.finish));
    assert.equal(getAgent(tester,tester.start-1).stage,'Queued');
  }
});

test('parallel teams overlap and a stall stops progress and tokens',()=>{
  const builder=specs[0].agents.find(a=>a.id==='builder-3');
  const a=getAgent(builder,builder.start+5),b=getAgent(builder,builder.start+9);
  assert.equal(a.stage,'Stalled');assert.equal(b.stage,'Stalled');
  assert.equal(a.tokens,b.tokens);assert.equal(a.progress,b.progress);assert.ok(b.elapsed>a.elapsed);
  assert.ok(getSnapshot(14).teams.filter(t=>t.active>0).length>1);
});

test('completion requires all agents and approval is a separate gate',()=>{
  for(const spec of specs){
    assert.notEqual(getTeam(spec,spec.readyAt-1,spec.readyAt-1).stage,'Approved');
    assert.equal(getTeam(spec,spec.readyAt).stage,'Approval');
    assert.equal(getTeam(spec,spec.readyAt).progress,100);
    assert.equal(getTeam(spec,spec.readyAt,spec.readyAt-1).stage,'Approval');
    assert.equal(getTeam(spec,spec.readyAt,spec.readyAt).stage,'Approved');
  }
  assert.equal(getSnapshot(maxRunTime).waiting,specs.length);
  assert.equal(getSnapshot(maxRunTime).approved,0);
});

test('agent progress and token usage are monotonic and finished telemetry is frozen',()=>{
  for(const spec of specs)for(const agent of spec.agents){
    let prior=getAgent(agent,0);
    for(let t=1;t<=maxRunTime+5;t++){
      const next=getAgent(agent,t);
      assert.ok(next.progress>=prior.progress&&next.progress<=100);
      assert.ok(next.tokens>=prior.tokens);
      if(prior.stage==='Finished')assert.equal(next.elapsed,prior.elapsed);
      prior=next;
    }
    assert.equal(prior.progress,100);
  }
  assert.equal(formatTime(61),'01:01');
});

test('the human checkpoint opens while its builder is stalled',()=>{
  const spec=specs.find(s=>s.id===checkpoint.spec);
  const agent=spec.agents.find(a=>a.id===checkpoint.agent);
  assert.equal(getAgent(agent,checkpoint.at).stage,'Stalled');
  assert.ok(checkpoint.at<maxRunTime);
});

test('review can send work back to build for a second lap before the merge gate',()=>{
  for(const id of ['0.4','0.6']){
    const spec=specs.find(s=>s.id===id);
    const builder=spec.agents.find(a=>a.segments.some(p=>p.stage==='Reworking'));
    const reviewer=spec.agents.find(a=>a.segments.some(p=>p.stage==='Sent back'));
    const back=builder.finish-5;
    assert.equal(getAgent(builder,back-1).stage,'In review');
    assert.equal(getAgent(builder,back).stage,'Reworking');
    assert.equal(getAgent(builder,back).lap,2);
    assert.equal(getAgent(reviewer,back).stage,'Sent back');
    assert.ok(spec.readyAt>=builder.finish);
  }
  assert.ok(!specs.find(s=>s.id==='0.5').agents.some(a=>a.segments.some(p=>p.stage==='Reworking')));
});

test('agents can be read between ticks, and position moves smoothly with time',()=>{
  const builder=specs[1].agents.find(a=>a.id==='builder-1');
  const a=getAgent(builder,builder.start+2),b=getAgent(builder,builder.start+2.5),c=getAgent(builder,builder.start+3);
  assert.ok(a.lapExact<b.lapExact&&b.lapExact<c.lapExact);
  assert.ok(Math.abs((b.lapExact-a.lapExact)-(c.lapExact-b.lapExact))<1e-9);
});

test('flow telemetry keeps a rolling 60-second window that matches the token totals',async()=>{
  const {flowBuckets}=await import('../lib/flow.mjs');
  assert.deepEqual(flowBuckets(0).map(b=>b.tokensPerSec),[0]);
  const b=flowBuckets(maxRunTime);
  assert.equal(b.length,Math.min(60,maxRunTime+1));
  assert.equal(b.at(-1).t,maxRunTime);
  const whole=flowBuckets(maxRunTime,{},maxRunTime+1);
  assert.equal(whole.reduce((n,x)=>n+x.tokensPerSec,0),getSnapshot(maxRunTime).tokens);
  assert.equal(whole.at(-1).state,'approval');
  assert.ok(whole.some(x=>x.state==='stalled'));
  assert.ok(whole.every(x=>x.activeAgents>=0&&x.tokensPerSec>=0));
});
