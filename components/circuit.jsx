'use client';
import {useLayoutEffect,useRef,useState} from 'react';

// An original harbor street-circuit layout drawn for the demo, not traced from any real track:
// a long diagonal climb, a sweep over the top, a narrow harbor run, a tight hairpin at the far end,
// and a return along the water through a covered section.
// One lap is one agent's assigned work: 0% on the start line, 100% back across it.
export const TRACK_PATH = 'M110 420 C150 360 300 160 380 90 C410 62 462 54 480 84 C520 140 590 196 650 206 C700 214 718 186 760 184 L846 182 C912 182 918 262 856 266 C780 272 708 304 640 304 C566 304 516 262 492 214 C476 182 460 150 436 132 C376 196 214 372 172 442 C156 470 96 462 110 420 Z';
// The covered section, as a share of the lap.
const TUNNEL = {from:.55,to:.64};
// Three sectors, each a third of the lap.
export const SECTORS = [
  {id:'S1',from:0,to:1/3},
  {id:'S2',from:1/3,to:2/3},
  {id:'S3',from:2/3,to:1},
];

export default function Circuit({agents,tone,selected,onSelect,sectors=[]}){
  const pathRef=useRef(null);
  const svgRef=useRef(null);
  const [len,setLen]=useState(0);
  const [scale,setScale]=useState(1);
  useLayoutEffect(()=>{if(pathRef.current)setLen(pathRef.current.getTotalLength())},[]);
  // On a narrow screen the whole circuit shrinks, so the cars are drawn larger to stay readable.
  useLayoutEffect(()=>{
    const el=svgRef.current;if(!el)return;
    const fit=()=>setScale(Math.min(2.2,Math.max(1,640/(el.getBoundingClientRect().width||640))));
    fit();const ro=new ResizeObserver(fit);ro.observe(el);return ()=>ro.disconnect();
  },[]);
  const at=(d)=>{const p=pathRef.current.getPointAtLength(((d%len)+len)%len);return [p.x,p.y]};
  const sectorMarks=len?SECTORS.slice(1).map(s=>({id:s.id,pt:at(len*s.from),next:at(len*s.from+4)})):[];
  const queued=agents.filter(a=>a.stage==='Queued');
  const finished=agents.filter(a=>a.stage==='Finished');
  const cars=len?agents.map((a,i)=>{
    // Finished agents park in a row inside the front straight.
    const f=finished.indexOf(a);
    if(f>=0){const per=Math.max(1,Math.floor(360/(22*scale)));return {a,x:540+(f%per)*22*scale,y:400+Math.floor(f/per)*22*scale}}
    // Agents not yet started wait on a two-wide grid behind the start line.
    const q=queued.indexOf(a);
    const d=q>=0?-(14+Math.floor(q/2)*24*scale):len*Math.min(a.progress,100)/100;
    const [x,y]=at(d);const [x2,y2]=at(d+3);
    const dx=x2-x,dy=y2-y,m=Math.hypot(dx,dy)||1;
    // Spread cars that share a spot across the width of the road.
    const lane=(q>=0?(q%2?7:-7):((i%3)-1)*6)*scale;
    return {a,x:x+(-dy/m)*lane,y:y+(dx/m)*lane};
  }):[];
  const ordered=[...cars].sort((p,q)=>(p.a.id===selected)-(q.a.id===selected));
  return <svg ref={svgRef} className="gp-circuit" viewBox="0 0 960 500" role="img" aria-label="Race circuit: each agent is a car, and one lap is its assigned work">
    <path d={TRACK_PATH} className="gp-circuit-kerb"/>
    <path d={TRACK_PATH} className="gp-circuit-road" ref={pathRef}/>
    {len>0&&SECTORS.map((s,i)=>sectors[i]?.status&&<path key={s.id} d={TRACK_PATH} className={'gp-circuit-sector-tint sector-'+sectors[i].status} strokeDasharray={`${len/3} ${len}`} strokeDashoffset={-len*s.from}/>)}
    {len>0&&<path d={TRACK_PATH} className="gp-circuit-tunnel" strokeDasharray={`${len*(TUNNEL.to-TUNNEL.from)} ${len}`} strokeDashoffset={-len*TUNNEL.from}/>}
    <path d={TRACK_PATH} className="gp-circuit-line"/>
    <text x="640" y="345" className="gp-circuit-label">COVERED SECTION</text>
    <text x="840" y="306" className="gp-circuit-label">HAIRPIN</text>
    <text x="690" y="156" className="gp-circuit-label">HARBOR RUN</text>
    <text x="118" y="250" className="gp-circuit-label">CLIMB</text>
    {finished.length>0&&<text x="540" y="380" className="gp-circuit-label">FINISHED</text>}
    <g className="gp-circuit-start" transform="translate(110 420) rotate(36)"><rect x="-16" y="-3" width="32" height="6"/></g>
    {sectorMarks.map(s=><g key={s.id} className={'gp-circuit-sector '+s.id.toLowerCase()}>
      <circle cx={s.pt[0]} cy={s.pt[1]} r="5"/><text x={s.pt[0]+12} y={s.pt[1]-10}>{s.id}</text>
    </g>)}
    <text x="136" y="430" className="gp-circuit-sector-start">S1</text>
    {ordered.map(({a,x,y})=><g key={a.id} className={'gp-circuit-car '+tone(a)+(a.stage==='Stalled'?' stalled':'')+(a.id===selected?' selected':'')+(a.stage==='Queued'?' queued':'')} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(2)})`} onClick={()=>onSelect(a.id)} aria-hidden="true">
      {a.id===selected&&<circle r="15" className="gp-circuit-ring"/>}
      <circle r="9"/>
      <text y="3.5">{a.stage==='Stalled'?'!':a.role.split(' ').map(w=>w[0]).join('').slice(0,2)}</text>
      {a.stage==='Stalled'&&<circle r="12" className="gp-circuit-stall"/>}
    </g>)}
  </svg>;
}
