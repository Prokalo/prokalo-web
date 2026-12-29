'use client';
import {useEffect,useRef,useState} from 'react';
import {getSnapshot,maxRunTime} from '../lib/simulation.mjs';

// Live flow chart for the demo: tokens per second (emerald) and agents at work (teal) over the
// last 60 simulated seconds, as two smooth curves in plain SVG with no chart library.
// Like the cars, the waves run on their own clock and are redrawn every animation frame,
// so they scroll continuously instead of stepping once a second.
const W=600,H=140,PAD=10,SPAN=60;
const fmt=n=>n>=10000?Math.round(n/1000)+'K':n>=1000?(n/1000).toFixed(1).replace(/\.0$/,'')+'K':String(Math.round(n));

// A smooth curve through the points (Catmull-Rom turned into cubic Bezier segments).
function spline(pts){
  if(!pts.length)return '';
  let d=`M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const clamp=v=>Math.min(H-PAD+1,Math.max(PAD-1,v));
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    const c1=[p1[0]+(p2[0]-p0[0])/6,clamp(p1[1]+(p2[1]-p0[1])/6)],c2=[p2[0]-(p3[0]-p1[0])/6,clamp(p2[1]-(p3[1]-p1[1])/6)];
    d+=` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

// Tokens generated in the second before t, and agents at work at t. Works for any t, whole or not.
function sample(t,approvals){
  const now=getSnapshot(t,approvals);
  const before=t>=1?getSnapshot(t-1,approvals).tokens:0;
  return {t,tokensPerSec:Math.max(0,now.tokens-before),activeAgents:now.active};
}

export default function FlowTelemetry({elapsed,running,speed,approvals,status,sectorAt}){
  const refs={tokLine:useRef(null),agLine:useRef(null),tokArea:useRef(null),agArea:useRef(null),
    tokDot:useRef(null),agDot:useRef(null),tokVal:useRef(null),agVal:useRef(null),cross:useRef(null),tip:useRef(null)};
  const live=useRef({});
  live.current={...live.current,elapsed,running,speed,approvals};
  const hoverRef=useRef(null);
  const [hover,setHover]=useState(null);
  const started=elapsed>0;

  useEffect(()=>{
    let raf,last=performance.now(),t=live.current.elapsed,prevElapsed=live.current.elapsed,cache=new Map(),cacheFor=live.current.approvals;
    let sTok=600,sAg=6;
    const step=now=>{
      const L=live.current,dt=Math.min(.1,(now-last)/1000);last=now;
      // The same clock as the cars: race speed, never more than a tick ahead, back in time at once on reset.
      if(L.running){
        t+=L.speed*dt;
        // The motion is read from the simulation itself, so the clock may run up to a few ticks ahead when a tick is late.
        if(t>L.elapsed+L.speed*3)t=L.elapsed+L.speed*3;
        if(t<L.elapsed-L.speed)t+=(L.elapsed-t)*Math.min(1,dt*6);
        t=Math.min(t,maxRunTime);
      }else if(t<L.elapsed){t+=Math.max(L.speed*dt,(L.elapsed-t)*Math.min(1,dt*6));t=Math.min(t,L.elapsed)}
      // Reset, or a checkpoint sent back, moves the simulation back: follow it at once.
      if(L.elapsed<prevElapsed)t=L.elapsed;
      prevElapsed=L.elapsed;
      if(cacheFor!==L.approvals){cache=new Map();cacheFor=L.approvals}
      const bucket=k=>{let b=cache.get(k);if(!b){b=sample(k,L.approvals);cache.set(k,b)}return b};
      // Whole seconds in the window, then the live point at this exact instant.
      const pts=[];
      for(let k=Math.max(0,Math.ceil(t-SPAN));k<=Math.floor(t);k++)pts.push(bucket(k));
      if(t>Math.floor(t)+1e-3)pts.push(sample(t,L.approvals));
      // Until a full minute has run, the waves grow from the left edge; after that they scroll.
      const off=Math.max(0,t-SPAN),x=p=>(p.t-off)*(W/SPAN);
      // The vertical scale eases toward the window's peak, so it never jumps.
      const tTok=Math.max(600,...pts.map(p=>p.tokensPerSec))*1.15,tAg=Math.max(6,...pts.map(p=>p.activeAgents))*1.15;
      sTok+=(tTok-sTok)*Math.min(1,dt*3);sAg+=(tAg-sAg)*Math.min(1,dt*3);
      const y=(v,m)=>H-PAD-(v/m)*(H-PAD*2);
      const tok=pts.map(p=>[x(p),y(p.tokensPerSec,sTok)]),ag=pts.map(p=>[x(p),y(p.activeAgents,sAg)]);
      const area=(p,d)=>p.length>1?`${d} L${p.at(-1)[0].toFixed(1)} ${H} L${p[0][0].toFixed(1)} ${H} Z`:'';
      const tokD=pts.length>1?spline(tok):'',agD=pts.length>1?spline(ag):'';
      const R=refs;
      if(R.tokLine.current){
        R.tokLine.current.setAttribute('d',tokD);R.agLine.current.setAttribute('d',agD);
        R.tokArea.current.setAttribute('d',area(tok,tokD));R.agArea.current.setAttribute('d',area(ag,agD));
        const lp=pts.at(-1),box=R.tokDot.current.parentNode,ph=box.clientHeight,pw=box.clientWidth;
        if(lp&&pts.length>1){
          const dx=(x(lp)/W*pw).toFixed(1);
          R.tokDot.current.style.transform=`translate3d(${dx}px,${(y(lp.tokensPerSec,sTok)/H*ph).toFixed(1)}px,0)`;
          R.agDot.current.style.transform=`translate3d(${dx}px,${(y(lp.activeAgents,sAg)/H*ph).toFixed(1)}px,0)`;
          R.tokDot.current.style.opacity=R.agDot.current.style.opacity='1';
          R.tokVal.current.textContent=fmt(lp.tokensPerSec);R.agVal.current.textContent=String(lp.activeAgents);
        }else{R.tokDot.current.style.opacity=R.agDot.current.style.opacity='0';R.tokVal.current.textContent='0';R.agVal.current.textContent='0'}
        // The hover line stays on its second as the waves scroll under it.
        const hk=hoverRef.current;
        if(hk!==null&&hk>=off&&hk<=t){const hx=(hk-off)*(W/SPAN);
          R.cross.current.setAttribute('x1',hx);R.cross.current.setAttribute('x2',hx);R.cross.current.style.opacity='1';
          if(R.tip.current){R.tip.current.style.left=(hx/W*100)+'%';R.tip.current.classList.toggle('left',hx>W*.5)}}
        else R.cross.current.style.opacity='0';
      }
      live.current.t=t;
      raf=requestAnimationFrame(step);
    };
    raf=requestAnimationFrame(step);
    return ()=>cancelAnimationFrame(raf);
  },[]);

  const pick=e=>{
    const r=e.currentTarget.getBoundingClientRect(),t=live.current.t??elapsed;
    const k=Math.round(Math.max(0,t-SPAN)+(e.clientX-r.left)/r.width*SPAN);
    if(k<0||k>Math.floor(t)){hoverRef.current=null;setHover(null);return}
    if(hoverRef.current!==k){hoverRef.current=k;setHover(sample(k,approvals))}
  };
  const muted=status==='approval'||status==='checkpoint';
  const tag=status==='checkpoint'?'NEEDS YOUR INPUT':status==='approval'?'AWAITING APPROVAL':status==='stalled'?'STALLED':running?'LIVE':'PAUSED';
  return <section className={'gp-flow'+(muted?' muted':'')} aria-label="Flow telemetry: tokens per second and active workers over the last 60 seconds">
    <header className="gp-flow-head">
      <span className="gp-flow-title">FLOW TELEMETRY<small>ALL SPECS</small><em className={'gp-flow-tag '+(status==='approval'?'gate':status==='checkpoint'?'approval':status==='stalled'?'stalled':running?'live':'')}>{tag}</em></span>
      <span className="gp-flow-pills">
        <span className="gp-flow-pill tok"><i/>TOK/S <b ref={refs.tokVal}>0</b></span>
        <span className="gp-flow-pill ag"><i/>WORKERS <b ref={refs.agVal}>0</b></span>
      </span>
    </header>
    <p className="gp-flow-about"><b className="tok">Emerald</b> is tokens produced per second, and <b className="ag">teal</b> is how many agents are working. Rising together means work is flowing in parallel. A drop or a flat line means the factory is stalled or waiting on you.</p>
    <div className="gp-flow-plot" onPointerMove={pick} onPointerLeave={()=>{hoverRef.current=null;setHover(null)}}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gpFlowTok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--emerald)" stopOpacity=".28"/><stop offset="1" stopColor="var(--emerald)" stopOpacity="0"/></linearGradient>
          <linearGradient id="gpFlowAg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--teal)" stopOpacity=".22"/><stop offset="1" stopColor="var(--teal)" stopOpacity="0"/></linearGradient>
        </defs>
        {[.25,.5,.75].map(f=><line key={f} x1="0" x2={W} y1={H*f} y2={H*f} className="gp-flow-grid" vectorEffect="non-scaling-stroke"/>)}
        <line x1={W/2} x2={W/2} y1="0" y2={H} className="gp-flow-grid v" vectorEffect="non-scaling-stroke"/>
        <path ref={refs.agArea} fill="url(#gpFlowAg)"/>
        <path ref={refs.tokArea} fill="url(#gpFlowTok)"/>
        <path ref={refs.agLine} className="gp-flow-line ag" vectorEffect="non-scaling-stroke"/>
        <path ref={refs.tokLine} className="gp-flow-line tok" vectorEffect="non-scaling-stroke"/>
        <line ref={refs.cross} y1="0" y2={H} className="gp-flow-cross" vectorEffect="non-scaling-stroke" style={{opacity:0}}/>
      </svg>
      {/* The live point sits on the right edge; drawn outside the SVG so it stays round. */}
      <i ref={refs.tokDot} className={'gp-flow-dot tok'+(running?' live':'')}/>
      <i ref={refs.agDot} className={'gp-flow-dot ag'+(running?' live':'')}/>
      {hover&&<div ref={refs.tip} className="gp-flow-tip">
        <span>T+{hover.t}s</span>
        <span>TOK/S <b>{fmt(hover.tokensPerSec)}</b></span>
        <span>ACTIVE WORKERS <b>{hover.activeAgents}</b></span>
        <span>SECTOR <b>{sectorAt(hover.t)}</b></span>
      </div>}
      {!started&&<p className="gp-flow-empty">Start the race to see the flow.</p>}
    </div>
    {/* Time along the bottom: seconds since the start while the first minute fills, then time before now. */}
    <div className="gp-flow-axis" aria-hidden="true">
      {elapsed<SPAN?<><span>0s</span><span>30s</span><span>60s</span></>:<><span>60s ago</span><span>30s ago</span><span>now</span></>}
    </div>
  </section>;
}
