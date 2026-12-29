import {getSnapshot} from './simulation.mjs';

// One bucket per simulated second, across every spec: tokens generated in that second,
// agents working at that moment, and whether the floor is flowing, stalled or waiting on a person.
// Buckets are derived from the simulation rather than appended, so Advance, Reset and a
// rewound checkpoint all draw the right window.
export function flowBuckets(elapsed,approvals={},window=60){
  const end=Math.max(0,Math.floor(elapsed));
  const start=Math.max(0,end-window+1);
  const out=[];
  let prev=start>0?getSnapshot(start-1,approvals).tokens:0;
  for(let t=start;t<=end;t++){
    const s=getSnapshot(t,approvals);
    out.push({t,tokensPerSec:t===0?0:s.tokens-prev,activeAgents:s.active,
      state:s.waiting>0?'approval':s.stalled>0?'stalled':'running'});
    prev=s.tokens;
  }
  return out;
}
