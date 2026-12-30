import {test} from 'node:test';
import assert from 'node:assert/strict';
const firstPass=a=>{let t=a.start;for(const p of a.segments){if(p.stage==='In review')return t;t+=p.duration}return t};
import {getSnapshot,getAgent,getTeam,formatTime,specs,maxRunTime,checkpoint,LIMITS,nearLimit} from '../lib/simulation.mjs';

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


test('tokens per second reads the same instant as active agents: zero when nobody is working',()=>{
  assert.equal(getSnapshot(0).rate,0);
  assert.equal(getSnapshot(maxRunTime).rate,0);
  assert.equal(getSnapshot(maxRunTime).active,0);
  for(let t=0;t<=maxRunTime;t+=0.5){const s=getSnapshot(t);if(s.active===0)assert.equal(s.rate,0);else assert.ok(s.rate>0)}
});

test('every number adds up over a full run: agents to specs to the run, and the flow chart to the total',()=>{
  for(const s of specs)for(const a of s.agents)assert.equal(a.start+a.segments.reduce((n,p)=>n+p.duration,0),a.finish);
  let area=0;
  for(let t=0;t<=maxRunTime;t++){
    const S=getSnapshot(t);
    assert.equal(S.tokens,S.teams.reduce((n,x)=>n+x.tokens,0));
    assert.equal(S.active,S.teams.reduce((n,x)=>n+x.active,0));
    for(const T of S.teams){
      assert.equal(T.tokens,T.agents.reduce((n,a)=>n+a.tokens,0));
      for(const a of T.agents){
        // A worker counts as active exactly when it is generating tokens.
        assert.equal(a.rate>0,!['Queued','Finished','Stalled','In review','Sent back'].includes(a.stage));
        assert.ok(a.elapsed<=t);
      }
    }
    // Each second's rate is exactly the tokens added in that second, so the chart's area is the total.
    if(t<maxRunTime)assert.equal(getSnapshot(t+1).tokens-S.tokens,S.rate);
    area+=S.rate;
  }
  assert.equal(area,getSnapshot(maxRunTime).tokens);
});

test('steps, tool calls and attempts stay inside Navora\'s limits and only grow within an attempt',()=>{
  for(const s of specs)for(const a of s.agents){
    let prev={lap:1,steps:0,toolCalls:0};
    for(let t=0;t<=maxRunTime;t+=0.5){
      const g=getAgent(a,t);
      assert.ok(g.lap<=LIMITS.maxAttempts);
      assert.ok(g.steps<=LIMITS.maxSteps&&g.toolCalls<=LIMITS.maxToolCalls);
      assert.ok(g.toolCalls>=g.steps);
      if(g.lap===prev.lap){assert.ok(g.steps>=prev.steps);assert.ok(g.toolCalls>=prev.toolCalls)}
      prev=g;
    }
  }
});

test('the near-limit warning only marks agents at work, and only past 80% of a limit or on the last attempt',()=>{
  let seen=0;
  for(const s of specs)for(const a of s.agents)for(let t=0;t<=maxRunTime;t+=0.5){
    const g=getAgent(a,t),near=nearLimit(g);
    if(near){seen++;assert.ok(g.rate>0)}
    if(near==='steps')assert.ok(g.steps>=8);
    if(near==='toolCalls')assert.ok(g.toolCalls>=24);
    if(g.rate>0&&(g.steps>=8||g.toolCalls>=24))assert.ok(near);
  }
  assert.ok(seen>0,'the demo run shows the warning at least once');
});
