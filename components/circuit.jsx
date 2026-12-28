'use client';
import {useLayoutEffect,useRef,useState} from 'react';

// An original street-circuit layout drawn for the demo: a long curved front straight,
// a fast sweeper, a chicane, a covered section, a second chicane and a tight hairpin.
// One lap is one agent's assigned work: 0% on the start line, 100% back across it.
export const TRACK_PATH = 'M180 432 C330 436 500 444 640 440 C740 437 812 420 852 376 C892 332 898 278 868 240 L846 212 C828 190 836 160 864 148 C904 132 922 102 902 76 C882 52 834 56 784 70 L700 92 L568 124 C526 134 498 114 508 88 C516 64 490 48 458 58 L304 108 C238 132 158 122 122 92 C98 70 62 78 62 112 C62 150 110 162 152 176 C224 200 262 250 234 300 C208 342 124 350 112 390 C102 424 140 431 180 432 Z';
// The covered section, drawn as its own stretch of the same line.
const TUNNEL_PATH = 'M784 70 L700 92 L568 124';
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
    if(f>=0)return {a,x:236+f*22*scale,y:398};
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
    <path d={TUNNEL_PATH} className="gp-circuit-tunnel"/>
    <path d={TRACK_PATH} className="gp-circuit-line"/>
    <text x="676" y="128" className="gp-circuit-label">COVERED SECTION</text>
    <text x="40" y="66" className="gp-circuit-label">HAIRPIN</text>
    <text x="350" y="474" className="gp-circuit-label">FRONT STRAIGHT</text>
    {finished.length>0&&<text x="226" y="378" className="gp-circuit-label">FINISHED</text>}
    <g className="gp-circuit-start" transform="translate(180 432)"><rect x="-3" y="-16" width="6" height="32"/></g>
    {sectorMarks.map(s=><g key={s.id} className={'gp-circuit-sector '+s.id.toLowerCase()}>
      <circle cx={s.pt[0]} cy={s.pt[1]} r="5"/><text x={s.pt[0]+12} y={s.pt[1]-10}>{s.id}</text>
    </g>)}
    <text x="196" y="410" className="gp-circuit-sector-start">S1</text>
    {ordered.map(({a,x,y})=><g key={a.id} className={'gp-circuit-car '+tone(a)+(a.stage==='Stalled'?' stalled':'')+(a.id===selected?' selected':'')+(a.stage==='Queued'?' queued':'')} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(2)})`} onClick={()=>onSelect(a.id)} aria-hidden="true">
      {a.id===selected&&<circle r="15" className="gp-circuit-ring"/>}
      <circle r="9"/>
      <text y="3.5">{a.stage==='Stalled'?'!':a.role.split(' ').map(w=>w[0]).join('').slice(0,2)}</text>
      {a.stage==='Stalled'&&<circle r="12" className="gp-circuit-stall"/>}
    </g>)}
  </svg>;
}
