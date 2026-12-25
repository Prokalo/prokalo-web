import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stateStyle, trackAt, damp} from '../lib/ice/motion.js';
import {TIMING, MARK_TRACK} from '../lib/ice/config.js';

test('copy blocks enter and leave on their scroll windows',()=>{
  assert.equal(stateStyle(0,TIMING.hero).opacity,1);
  assert.equal(stateStyle(0.3,TIMING.hero).visible,false);
  assert.equal(stateStyle(0.2,TIMING.mid).visible,false);
  assert.equal(stateStyle(0.5,TIMING.mid).opacity,1);
  assert.equal(stateStyle(1,TIMING.final).opacity,1);
  const mid=stateStyle(0.42,TIMING.mid);
  assert.ok(mid.opacity>0&&mid.opacity<1&&mid.y>0);
});

test('sculpture track interpolates between sampled frames',()=>{
  assert.deepEqual(trackAt(MARK_TRACK,0),MARK_TRACK[0].slice(1));
  assert.deepEqual(trackAt(MARK_TRACK,119),MARK_TRACK.at(-1).slice(1));
  const [x,,w]=trackAt(MARK_TRACK,82.5);
  assert.ok(x>0.49&&x<0.51);
  assert.ok(w>0.103&&w<0.1625);
});

test('damping is frame-rate independent',()=>{
  const one=damp(0.1,33.34), two=1-(1-damp(0.1,16.67))**2;
  assert.ok(Math.abs(one-two)<1e-6);
});
