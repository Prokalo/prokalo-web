import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const run=JSON.parse(readFileSync(new URL('../lib/navora-run.json',import.meta.url)));

test('the recorded run is complete and its hash chain verified',()=>{
  assert.equal(run.hash_chain_verified,true);
  assert.ok(run.events>=run.milestones.length);
  assert.match(run.outcome,/COMPLETED/);
});

test('milestones are in ledger order and time never runs backwards',()=>{
  for(let i=1;i<run.milestones.length;i++){
    assert.ok(run.milestones[i].seq>run.milestones[i-1].seq);
    assert.ok(run.milestones[i].t>=run.milestones[i-1].t);
  }
});

test('the merge happens only after a human approval',()=>{
  const at=type=>run.milestones.findIndex(m=>m.type===type);
  const merged=run.milestones.findIndex(m=>m.label.startsWith('Merged'));
  assert.ok(at('human.requested')>=0&&at('human.decided')>at('human.requested'));
  assert.ok(merged>at('human.decided'));
  assert.ok(at('integration.failed')<at('diagnosis.concluded'));
});
