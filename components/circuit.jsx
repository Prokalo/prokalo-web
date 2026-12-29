'use client';
import {useLayoutEffect,useRef,useState} from 'react';

// An original harbor street-circuit layout drawn for the demo, not traced from any real track:
// a long diagonal climb, a sweep over the top, a narrow harbor run, a tight hairpin at the far end,
// and a return along the water.
export const TRACK_PATH = 'M110 420 C150 360 300 160 380 90 C410 62 462 54 480 84 C520 140 590 196 650 206 C700 214 718 186 760 184 L846 182 C912 182 918 262 856 266 C780 272 708 304 640 304 C566 304 516 262 492 214 C476 182 460 150 436 132 C376 196 214 372 172 442 C156 470 96 462 110 420 Z';

// The lap is the factory workflow: one sector per stage, in order, ending at the merge gate.
export const STAGES = [
  {key:'research',label:'Research',role:'researcher',from:0,to:.17,tag:[140,236]},
  {key:'plan',label:'Plan',role:'planner',from:.17,to:.36,tag:[452,40]},
  {key:'build',label:'Build',role:'builder',from:.36,to:.56,tag:[790,160]},
  {key:'test',label:'Test',role:'tester',from:.56,to:.74,tag:[640,338]},
  {key:'review',label:'Review',role:'reviewer',from:.74,to:1,tag:[296,352]},
];
export const stageOf=agent=>STAGES.find(s=>s.role===agent.id.split('-')[0])||STAGES[4];
// Agents that have handed off their work, for now or for good, wait in the pit lane.
export const inPit=agent=>['Finished','In review','Sent back'].includes(agent.stage);
export const flagged=agent=>agent.stage==='Reworking'||agent.stage==='Stalled';
export const initials=agent=>agent.role.split(' ').map(w=>/\d/.test(w)?w:w[0]).join('').slice(0,2);

// Pit lane below the circuit, where agents that have handed off their work park, grouped by stage.
const PIT={x:432,y:404,w:98,gap:17};

export default function Circuit({agents,selected,onSelect,gate}){
  const pathRef=useRef(null);
  const svgRef=useRef(null);
  const [len,setLen]=useState(0);
  const [scale,setScale]=useState(1);
  useLayoutEffect(()=>{if(pathRef.current)setLen(pathRef.current.getTotalLength())},[]);
  // On a narrow screen the whole circuit shrinks, so cars on track are drawn larger to stay readable.
  useLayoutEffect(()=>{
    const el=svgRef.current;if(!el)return;
    const fit=()=>setScale(Math.min(2.2,Math.max(1,640/(el.getBoundingClientRect().width||640))));
    fit();const ro=new ResizeObserver(fit);ro.observe(el);return ()=>ro.disconnect();
  },[]);
  const at=(d)=>{const p=pathRef.current.getPointAtLength(((d%len)+len)%len);return [p.x,p.y]};
  const place=(d,lane)=>{const [x,y]=at(d),[x2,y2]=at(d+3);const dx=x2-x,dy=y2-y,m=Math.hypot(dx,dy)||1;return [x+(-dy/m)*lane,y+(dx/m)*lane]};
  const cars=[];const pitted=[];
  if(len)for(const s of STAGES){
    const group=agents.filter(a=>stageOf(a)===s);
    // Agents at work move through their stage's sector as their work progresses.
    group.filter(a=>a.stage!=='Queued'&&!inPit(a)).forEach((a,k)=>{const [x,y]=place(len*(s.from+(s.to-s.from)*(.06+.88*a.lapProgress/100)),((k%3)-1)*6*scale);cars.push({a,x,y,size:scale})});
    group.filter(inPit).forEach((a,k)=>pitted.push({a,s,k}));
  }
  const pitScale=Math.min(scale,1.5);
  const pitCars=pitted.map(({a,s,k})=>{const i=STAGES.indexOf(s);const per=Math.max(1,Math.floor((PIT.w-10)/(PIT.gap*pitScale)));
    return {a,x:PIT.x+i*PIT.w+11*pitScale+(k%per)*PIT.gap*pitScale,y:PIT.y+14+Math.floor(k/per)*PIT.gap*pitScale,size:pitScale*.8}});
  const all=[...pitCars,...cars].sort((p,q)=>(p.a.id===selected)-(q.a.id===selected));
  const marks=len?STAGES.slice(1).map(s=>({key:s.key,pt:at(len*s.from),nx:at(len*s.from+3)})):[];
  return <svg ref={svgRef} className="gp-circuit" viewBox="0 0 960 500" role="img" aria-label="Factory circuit: each agent is a car that runs through its stage, research, plan, build, test and review, before the merge gate">
    <path d={TRACK_PATH} className="gp-circuit-kerb"/>
    <path d={TRACK_PATH} className="gp-circuit-road" ref={pathRef}/>
    <path d={TRACK_PATH} className="gp-circuit-line"/>
    {marks.map(m=>{const r=Math.atan2(m.nx[1]-m.pt[1],m.nx[0]-m.pt[0])*180/Math.PI;
      return <rect key={m.key} className="gp-circuit-tick" x="-1.5" y="-17" width="3" height="34" transform={`translate(${m.pt[0].toFixed(1)} ${m.pt[1].toFixed(1)}) rotate(${r.toFixed(1)})`}/>;})}
    {STAGES.map(s=>{const waiting=agents.filter(a=>stageOf(a)===s&&a.stage==='Queued').length;
      // Agents not yet started stay off the track; the stage label counts them instead.
      return <text key={s.key} x={s.tag[0]} y={s.tag[1]} className="gp-circuit-stage">{s.label.toUpperCase()}{waiting>0&&<tspan className="gp-circuit-waiting" x={s.tag[0]} dy="15">{waiting} waiting</tspan>}</text>;})}
    <g className="gp-circuit-start" transform="translate(110 420) rotate(36)"><rect x="-17" y="-3" width="34" height="6"/></g>
    <text x="40" y="490" className={'gp-circuit-gate'+(gate==='Approval'?' ready':'')}>{gate==='Approval'?'MERGE GATE · AWAITING YOUR APPROVAL':gate==='Approved'?'MERGE GATE · MERGED':'MERGE GATE'}</text>
    <g className="gp-circuit-pit">
      <text x={PIT.x} y={PIT.y-8} className="gp-circuit-label">HANDED OFF</text>
      {STAGES.map((s,i)=><g key={s.key}><rect x={PIT.x+i*PIT.w} y={PIT.y} width={PIT.w-6} height="78" rx="6"/><text x={PIT.x+i*PIT.w+8} y={PIT.y+72} className="gp-circuit-pit-name">{s.label}</text></g>)}
    </g>
    {all.map(({a,x,y,size})=><g key={a.id} className={'gp-circuit-car'+(flagged(a)?' flagged':'')+(a.id===selected?' selected':'')+(inPit(a)?' done':'')} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(2)})`} onClick={()=>onSelect(a.id)} aria-hidden="true">
      {a.id===selected&&<circle r="15" className="gp-circuit-ring"/>}
      <circle r="9"/>
      <text y="3.5">{a.stage==='Stalled'?'!':initials(a)}</text>
      {a.lap>1&&!inPit(a)&&<text y="-14" className="gp-circuit-lap">LAP {a.lap}</text>}
    </g>)}
  </svg>;
}
