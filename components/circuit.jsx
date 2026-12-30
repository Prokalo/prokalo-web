'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {getAgent,maxRunTime,nearLimit} from '../lib/simulation.mjs';

// The track is the outline of the Prokalo bolt mark, the same path as public/prokalo-mark.svg,
// moved to sit in the left of the drawing. The lap starts halfway up the left edge, so every sector
// line sits in the middle of a straight stretch, never on a corner: along the top, round the curve,
// through the notch, down the long stroke to the tail, and back up to the start.
export const TRACK_PATH = 'M123 159L206 16H493C555 16 597 59 597 121C597 185 552 233 491 233H360L486 120H254L193 233H330L76 484L161 302H40L123 159Z';

// The lap is the factory workflow: one sector per stage, in order, ending at the merge gate.
export const STAGES = [
  {key:'research',label:'Research',role:'researcher',from:0,to:.127,tag:[232,64]},
  {key:'plan',label:'Plan',role:'planner',from:.127,to:.3519,tag:[616,130]},
  {key:'build',label:'Build',role:'builder',from:.3519,to:.6248,tag:[300,186]},
  {key:'test',label:'Test',role:'tester',from:.6248,to:.7263,tag:[282,326]},
  {key:'review',label:'Review',role:'reviewer',from:.7263,to:.841,tag:[128,474]},
];
// The last sector, after review, is the merge gate: it opens once every agent has finished.
export const MERGE={key:'merge',label:'Merge',from:.841,to:1,tag:[14,344]};
export const stageOf=agent=>STAGES.find(s=>s.role===agent.id.split('-')[0])||STAGES[4];
// Agents that have handed off their work, for now or for good, wait in the pit lane.
export const inPit=agent=>['Finished','In review','Sent back'].includes(agent.stage);
export const flagged=agent=>agent.stage==='Reworking'||agent.stage==='Stalled'||nearLimit(agent)!==null;
export const initials=agent=>agent.role.split(' ').map(w=>/\d/.test(w)?w:w[0]).join('').slice(0,2);

// Pit lane below the circuit, where agents that have handed off their work park, grouped by stage.
// The boxes stack down the right of the drawing, beside the mark.
const PIT={x:684,y:40,w:256,h:70,step:80,gap:17};
const pitBox=i=>({x:PIT.x,y:PIT.y+i*PIT.step});

// Positions of every car at time t, in the circuit's own 960 x 500 drawing units.
function layout(agents,at,place,scale){
  const out={};
  for(const s of STAGES){
    // Each car keeps one lane for its whole run, so nothing shifts sideways when another car leaves.
    agents.filter(a=>stageOf(a)===s).forEach((a,k)=>{
      if(a.stage==='Queued')return;
      if(inPit(a))return;
      const [x,y]=place(s.from+(s.to-s.from)*(.06+.88*a.lapExact),((k%3)-1)*6*scale);
      out[a.id]={x,y,k:1};
    });
    const pitScale=Math.min(scale,1.5),per=Math.max(1,Math.floor((PIT.w-20)/(PIT.gap*pitScale))),b=pitBox(STAGES.indexOf(s));
    agents.filter(a=>stageOf(a)===s&&inPit(a)).forEach((a,k)=>{
      out[a.id]={x:b.x+12*pitScale+(k%per)*PIT.gap*pitScale,y:b.y+14+Math.floor(k/per)*PIT.gap*pitScale,k:.8*pitScale/scale};
    });
  }
  return out;
}

export default function Circuit({plans,elapsed,running,speed,selected,onSelect,gate}){
  // React draws the cars' look once a second; their positions are written straight to the page
  // every animation frame, so they move like video instead of stepping with the simulation.
  const agents=plans.map(p=>getAgent(p,elapsed));
  const svgRef=useRef(null),pathRef=useRef(null),carRefs=useRef({});
  const [len,setLen]=useState(0);
  const [box,setBox]=useState({w:800,scale:1});
  const lut=useRef(null);
  const live=useRef({});
  live.current={plans,elapsed,running,speed,box};
  // The track's points are measured once, so placing a car is a table lookup.
  useLayoutEffect(()=>{const el=pathRef.current;if(!el)return;const L=el.getTotalLength(),n=1200;
    lut.current=Float32Array.from({length:(n+1)*2},(_,i)=>{const q=el.getPointAtLength(L*Math.floor(i/2)/n);return i%2?q.y:q.x});setLen(L)},[]);
  // On a narrow screen the whole circuit shrinks, so cars are drawn larger to stay readable.
  useLayoutEffect(()=>{
    const el=svgRef.current;if(!el)return;
    const fit=()=>{const w=el.getBoundingClientRect().width||800;setBox({w,scale:Math.min(2.2,Math.max(1,640/w))})};
    fit();const ro=new ResizeObserver(fit);ro.observe(el);return ()=>ro.disconnect();
  },[]);
  const at=f=>{const n=1200,g=((f%1)+1)%1*n,i=Math.min(n-1,Math.floor(g)),k=g-i,T=lut.current;
    return [T[i*2]+(T[i*2+2]-T[i*2])*k,T[i*2+1]+(T[i*2+3]-T[i*2+1])*k]};
  // The lane offset follows the road's direction averaged over a short stretch, so cars round the mark's sharp corners without swinging.
  const place=(f,lane)=>{const [x,y]=at(f),[x1,y1]=at(f-.008),[x2,y2]=at(f+.008);const dx=x2-x1,dy=y2-y1,m=Math.hypot(dx,dy)||1;return [x+(-dy/m)*lane,y+(dx/m)*lane]};
  // One animation loop: a clock that runs at the race speed, and every car moved to where it is at that instant.
  useEffect(()=>{
    if(!len)return;
    let raf,last=performance.now(),t=live.current.elapsed,prevElapsed=live.current.elapsed,shownPlans=null;const shown={};
    const step=now=>{
      const L=live.current,dt=Math.min(.1,(now-last)/1000);last=now;
      if(L.running){
        t+=L.speed*dt;
        // Stay within a tick of the simulation: ease back if a tick is late, catch up after Advance.
        // The motion is read from the simulation itself, so the clock may run up to a few ticks ahead when a tick is late.
        if(t>L.elapsed+L.speed*3)t=L.elapsed+L.speed*3;
        if(t<L.elapsed-L.speed)t+=(L.elapsed-t)*Math.min(1,dt*6);
        t=Math.min(t,maxRunTime);
      }else if(t<L.elapsed){t+=Math.max(L.speed*dt,(L.elapsed-t)*Math.min(1,dt*6));t=Math.min(t,L.elapsed)}
      // Reset, or a checkpoint sent back, moves the simulation back: follow it at once.
      if(L.elapsed<prevElapsed)t=L.elapsed;
      prevElapsed=L.elapsed;
      if(shownPlans!==L.plans){shownPlans=L.plans;for(const k in shown)delete shown[k]}
      const f=L.box.w/960,pos=layout(L.plans.map(p=>getAgent(p,t)),at,place,L.box.scale);
      for(const [id,target] of Object.entries(pos)){
        const el=carRefs.current[id];if(!el)continue;
        let c=shown[id];
        // A car that changes place in one step (into the pit, or back onto the track) glides there.
        if(!c)c=shown[id]={...target};
        else if(!c.glide&&Math.hypot(c.x-target.x,c.y-target.y)>30)c.glide={x:c.x,y:c.y,k:c.k,at:now-60};
        if(c.glide){
          // Ease in and out over 0.8 s, so the car speeds up and slows down like a real move.
          const q=Math.min(1,(now-c.glide.at)/800),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2,g=c.glide;
          c.x=g.x+(target.x-g.x)*e;c.y=g.y+(target.y-g.y)*e;c.k=g.k+(target.k-g.k)*e;
          if(q>=1)c.glide=null;
        }else{c.x=target.x;c.y=target.y;c.k=target.k}
        el.style.opacity='1';el.style.transform=`translate3d(${(c.x*f).toFixed(2)}px,${(c.y*f).toFixed(2)}px,0) scale(${c.k.toFixed(3)})`;
      }
      raf=requestAnimationFrame(step);
    };
    raf=requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(raf);
  },[len]);

  const active=new Set(agents.filter(a=>a.stage!=='Queued'&&!inPit(a)).map(a=>stageOf(a).key));
  // Each sector line is drawn square to the road: its angle comes from the road's direction across a short stretch around it.
  const marks=len?[...STAGES,MERGE].map(s=>({key:s.key,pt:place(s.from,0),a:place(s.from-.004,0),b:place(s.from+.004,0)})):[];
  const sector=s=>`${len*(s.to-s.from)} ${len}`;
  const mergeState=gate==='Approval'?'ready':gate==='Approved'?'merged':'';
  const size=18*(box.w/960)*box.scale+4;
  return <div className="gp-circuit-stack">
  <svg ref={svgRef} className="gp-circuit" viewBox="0 0 960 500" role="img" aria-label="Factory circuit in the shape of the Prokalo mark: each agent is a car that runs through its stage, research, plan, build, test and review, and the last sector opens for merge once review passes">
    <path d={TRACK_PATH} className="gp-circuit-kerb"/>
    <path d={TRACK_PATH} className="gp-circuit-road" ref={pathRef}/>
    {len>0&&STAGES.filter(s=>active.has(s.key)).map(s=><path key={s.key} d={TRACK_PATH} className="gp-circuit-active" strokeDasharray={sector(s)} strokeDashoffset={-len*s.from}/>)}
    {len>0&&mergeState&&<path d={TRACK_PATH} className={'gp-circuit-merge '+mergeState} strokeDasharray={sector(MERGE)} strokeDashoffset={-len*MERGE.from}/>}
    <path d={TRACK_PATH} className="gp-circuit-line"/>
    {/* The merge stretch has its own teal centre line, so it reads as a separate sector right before the start line. */}
    {len>0&&<path d={TRACK_PATH} className="gp-circuit-merge-line" strokeDasharray={`0 ${(len*MERGE.from).toFixed(1)} ${(len*(MERGE.to-MERGE.from)).toFixed(1)} ${len}`}/>}
    {marks.map(m=>{const r=Math.atan2(m.b[1]-m.a[1],m.b[0]-m.a[0])*180/Math.PI,start=m.key==='research';
      return <rect key={m.key} className={start?'gp-circuit-start-line':'gp-circuit-tick'} x={start?-3:-1.5} y="-13" width={start?6:3} height="26" transform={`translate(${m.pt[0].toFixed(1)} ${m.pt[1].toFixed(1)}) rotate(${r.toFixed(1)})`}/>;})}
    {STAGES.map(s=>{const waiting=agents.filter(a=>stageOf(a)===s&&a.stage==='Queued').length;
      // Agents not yet started stay off the track; the stage label counts them instead.
      return <text key={s.key} x={s.tag[0]} y={s.tag[1]} className={'gp-circuit-stage'+(active.has(s.key)?' active':'')}>{s.label.toUpperCase()}{waiting>0&&<tspan className="gp-circuit-waiting" x={s.tag[0]} dy="15">{waiting} waiting</tspan>}</text>;})}
    <text x={MERGE.tag[0]} y={MERGE.tag[1]} className={'gp-circuit-stage merge '+mergeState}>MERGE<tspan className="gp-circuit-waiting" x={MERGE.tag[0]} dy="15">{mergeState==='ready'?'Ready to merge':mergeState==='merged'?'Merged':'After review'}</tspan></text>
    <g className="gp-circuit-pit">
      <text x={PIT.x} y={PIT.y-10} className="gp-circuit-label">HANDED OFF</text>
      {STAGES.map((s,i)=>{const b=pitBox(i);return <g key={s.key}><rect x={b.x} y={b.y} width={PIT.w} height={PIT.h} rx="6"/><text x={b.x+10} y={b.y+PIT.h-8} className="gp-circuit-pit-name">{s.label}</text></g>;})}
    </g>
  </svg>
  <div className="gp-cars" style={{'--car-size':size.toFixed(1)+'px'}} aria-hidden="true">
    {agents.filter(a=>a.stage!=='Queued').map(a=><div key={a.id} data-id={a.id} ref={el=>{if(el)carRefs.current[a.id]=el;else delete carRefs.current[a.id]}}
      className={'gp-car'+(flagged(a)?' flagged':'')+(a.id===selected?' selected':'')+(inPit(a)?' done':'')} onClick={()=>onSelect(a.id)}>
      <span>{a.stage==='Stalled'?'!':initials(a)}</span>
      {a.lap>1&&!inPit(a)&&<em>LAP {a.lap}</em>}
    </div>)}
  </div>
  </div>;
}
