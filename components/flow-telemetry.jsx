'use client';
import {useState} from 'react';

// Live flow chart for the demo: tokens per second (emerald) and agents at work (teal) over the
// last 60 simulated seconds, drawn as two smooth curves in plain SVG, with no chart library.
const W=600,H=96,PAD=8,SLOTS=60;
const fmt=n=>n>=10000?Math.round(n/1000)+'K':n>=1000?(n/1000).toFixed(1).replace(/\.0$/,'')+'K':String(Math.round(n));

// A smooth curve through the points (Catmull-Rom turned into cubic Bezier segments).
function spline(pts){
  if(!pts.length)return '';
  if(pts.length===1)return `M${pts[0][0]} ${pts[0][1]}`;
  let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    // Keep the curve inside the plot so it never dips below zero between two points.
    const clamp=v=>Math.min(H-PAD+.5,Math.max(PAD-.5,v));
    d+=` C${c1[0].toFixed(1)} ${clamp(c1[1]).toFixed(1)} ${c2[0].toFixed(1)} ${clamp(c2[1]).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

export default function FlowTelemetry({buckets,status,sectorAt,running}){
  const [hover,setHover]=useState(null);
  const x=i=>W-(buckets.length-1-i)*(W/(SLOTS-1));
  const maxTok=Math.max(400,...buckets.map(b=>b.tokensPerSec))*1.15;
  const maxAg=Math.max(4,...buckets.map(b=>b.activeAgents))*1.15;
  const y=(v,m)=>H-PAD-(v/m)*(H-PAD*2);
  const tok=buckets.map((b,i)=>[x(i),y(b.tokensPerSec,maxTok)]);
  const ag=buckets.map((b,i)=>[x(i),y(b.activeAgents,maxAg)]);
  const area=(pts,d)=>pts.length>1?`${d} L${pts.at(-1)[0].toFixed(1)} ${H} L${pts[0][0].toFixed(1)} ${H} Z`:'';
  const tokD=spline(tok),agD=spline(ag);
  const last=buckets.at(-1)||{tokensPerSec:0,activeAgents:0};
  const muted=status==='approval'||status==='checkpoint';
  const tag=status==='checkpoint'||status==='approval'?'AWAITING APPROVAL':status==='stalled'?'STALLED':running?'LIVE':'PAUSED';
  const pick=e=>{
    const r=e.currentTarget.getBoundingClientRect();
    const vx=(e.clientX-r.left)/r.width*W;
    let best=-1,dist=Infinity;
    buckets.forEach((b,i)=>{const d=Math.abs(x(i)-vx);if(d<dist){dist=d;best=i}});
    setHover(best>=0&&dist<W/(SLOTS-1)?best:null);
  };
  const h=hover!==null?buckets[hover]:null;
  return <section className={'gp-flow'+(muted?' muted':'')} aria-label="Flow telemetry: tokens per second and active workers over the last 60 seconds">
    <header className="gp-flow-head">
      <span className="gp-flow-title">FLOW TELEMETRY<em className={'gp-flow-tag '+(muted?'approval':status==='stalled'?'stalled':running?'live':'')}>{tag}</em></span>
      <span className="gp-flow-pills">
        <span className="gp-flow-pill tok"><i/>TOK/S <b>{fmt(last.tokensPerSec)}</b></span>
        <span className="gp-flow-pill ag"><i/>WORKERS <b>{last.activeAgents}</b></span>
      </span>
    </header>
    <div className="gp-flow-plot" onPointerMove={pick} onPointerLeave={()=>setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gpFlowTok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--emerald)" stopOpacity=".28"/><stop offset="1" stopColor="var(--emerald)" stopOpacity="0"/></linearGradient>
          <linearGradient id="gpFlowAg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--teal)" stopOpacity=".22"/><stop offset="1" stopColor="var(--teal)" stopOpacity="0"/></linearGradient>
        </defs>
        {[.25,.5,.75].map(f=><line key={f} x1="0" x2={W} y1={H*f} y2={H*f} className="gp-flow-grid" vectorEffect="non-scaling-stroke"/>)}
        <path d={area(ag,agD)} fill="url(#gpFlowAg)"/>
        <path d={area(tok,tokD)} fill="url(#gpFlowTok)"/>
        <path d={agD} className="gp-flow-line ag" vectorEffect="non-scaling-stroke"/>
        <path d={tokD} className="gp-flow-line tok" vectorEffect="non-scaling-stroke"/>
        {h&&<line x1={x(hover)} x2={x(hover)} y1="0" y2={H} className="gp-flow-cross" vectorEffect="non-scaling-stroke"/>}
      </svg>
      {/* The live tick sits on the right edge; drawn outside the SVG so it stays round. */}
      {buckets.length>0&&<>
        <i className={'gp-flow-dot tok'+(running?' live':'')} style={{top:(tok.at(-1)[1]/H*100)+'%'}}/>
        <i className={'gp-flow-dot ag'+(running?' live':'')} style={{top:(ag.at(-1)[1]/H*100)+'%'}}/>
      </>}
      {h&&<div className={'gp-flow-tip'+(x(hover)>W*.5?' left':'')} style={{left:(x(hover)/W*100)+'%'}}>
        <span>T+{h.t}s</span>
        <span>TOK/S <b>{fmt(h.tokensPerSec)}</b></span>
        <span>ACTIVE WORKERS <b>{h.activeAgents}</b></span>
        <span>SECTOR <b>{sectorAt(h.t)}</b></span>
      </div>}
      {buckets.length<2&&<p className="gp-flow-empty">Start the race to see the flow.</p>}
    </div>
  </section>;
}
