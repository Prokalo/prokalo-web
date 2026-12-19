import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getSnapshot,getAgent,getTeam,formatTime,specs,maxRunTime} from '../lib/simulation.mjs';

test('each spec starts with the exact eleven queued agent roles',()=>{
  const expected=['Planner','Researcher','Builder 1','Builder 2','Builder 3','Builder 4','Builder 5','Tester','Reviewer 1','Reviewer 2','Reviewer 3'];
  const s=getSnapshot(0);
  assert.equal(s.tokens,0);assert.equal(s.active,0);
  for(const team of s.teams){
    assert.deepEqual(team.agents.map(a=>a.role),expected);
    assert.ok(team.agents.every(a=>a.stage==='Queued'&&a.progress===0));
  }
});

test('builders wait for planning and research; testers and reviewers wait for predecessors',()=>{
  for(const spec of specs){
    const [planner,research,...rest]=spec.agents;
    const builders=rest.slice(0,5),tester=rest[5],reviewers=rest.slice(6);
    assert.ok(builders.every(a=>a.start>=Math.max(planner.finish,research.finish)));
    assert.ok(tester.start>=Math.max(...builders.map(a=>a.finish)));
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

test('completion requires all eleven agents and approval is a separate gate',()=>{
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
