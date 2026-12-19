import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getSnapshot,getLane,formatTime,specs,maxRunTime} from '../lib/simulation.mjs';

test('starts first lane and queues future lanes',()=>{
  const s=getSnapshot(0);
  assert.equal(s.lanes[0].stage,'Planning');
  assert.equal(s.lanes[1].stage,'Queued');
  assert.equal(s.tokens,0);
});
test('the stall stops token consumption and progress',()=>{
  const spec=specs[1], a=getLane(spec,22),b=getLane(spec,30);
  assert.equal(a.stage,'Stalled');
  assert.equal(b.stage,'Stalled');
  assert.equal(a.tokens,b.tokens);
  assert.equal(a.progress,b.progress);
  assert.ok(b.elapsed>a.elapsed);
});
test('no lane is approved without a valid human decision',()=>{
  const s=getSnapshot(maxRunTime);
  assert.equal(s.waiting,specs.length);
  assert.equal(s.approved,0);
  assert.ok(s.lanes.every(l=>l.progress===95));
  assert.equal(getLane(specs[0],maxRunTime,1).stage,'Approval');
});
test('approval fixes lane elapsed time and preserves token usage',()=>{
  const at=maxRunTime;
  const a=getSnapshot(at,{'003.3':at});
  const b=getSnapshot(at+5,{'003.3':at});
  assert.equal(a.approved,1);assert.equal(a.lanes[0].progress,100);
  assert.equal(a.lanes[0].tokens,b.lanes[0].tokens);
  assert.equal(a.lanes[0].elapsed,b.lanes[0].elapsed);
});
test('all times have non-decreasing bounded progress and tokens',()=>{
  for(const spec of specs){
    let prev=getLane(spec,0);
    for(let t=1;t<=maxRunTime;t++){
      const next=getLane(spec,t);
      assert.ok(next.progress>=prev.progress&&next.progress<=100);
      assert.ok(next.tokens>=prev.tokens);
      prev=next;
    }
  }
  assert.equal(formatTime(61),'01:01');
});
