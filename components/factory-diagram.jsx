export default function FactoryDiagram(){
  const node=(x,y,w,h,title,sub,cls='')=>(
    <g className={'fd-node '+cls}>
      <rect x={x} y={y} width={w} height={h} rx="10"/>
      <text className="fd-title" x={x+w/2} y={y+h/2-(sub?2:-4)} textAnchor="middle">{title}</text>
      {sub&&<text className="fd-sub" x={x+w/2} y={y+h/2+15} textAnchor="middle">{sub}</text>}
    </g>
  );
  return <svg className="factory-diagram" viewBox="0 0 660 580" role="img" aria-label="Navora factory diagram: implementation enters the orchestrator, is routed by complexity level into build, review and test with up to two retries, escalates if retries are exhausted, then passes approval and merges.">
    <defs>
      <marker id="fd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" className="fd-arrowhead"/>
      </marker>
    </defs>

    <g className="fd-links" fill="none">
      <path d="M260 62 V84" markerEnd="url(#fd-arrow)"/>
      <path d="M260 140 V158 M70 158 H450 M70 158 V176 M260 158 V176 M450 158 V176" markerEnd="url(#fd-arrow)"/>
      <path d="M70 232 V248 H450 V232 M260 248 V262"/>
      <path d="M260 290 V306" markerEnd="url(#fd-arrow)"/>
      <path d="M198 340 H220" markerEnd="url(#fd-arrow)"/>
      <path d="M336 340 H358" markerEnd="url(#fd-arrow)"/>
      <path d="M260 384 V410" markerEnd="url(#fd-arrow)"/>
      <path d="M260 462 V488" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-dashed" d="M130 436 H44 V340 H62" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-dashed fd-link-escalate" d="M492 340 H556 V366" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-dashed" d="M390 436 H556 V428"/>
    </g>

    {node(150,14,220,48,'IMPLEMENTATION','Feature or change')}
    {node(90,88,340,52,'ORCHESTRATOR','Assess · Route · Dispatch')}
    {node(8,180,150,52,'L1 · SIMPLE','Direct execution')}
    {node(185,180,150,52,'L2 · COMPLEX','Research · Plan')}
    {node(362,180,176,52,'L3 · ADVANCED','Decomposition · Orchestrate')}

    <g className="fd-pill fd-pill-ok"><rect x="172" y="266" width="176" height="24" rx="12"/><text x="260" y="282" textAnchor="middle">REWORK · MAX 2 RETRIES</text></g>

    <g className="fd-loop"><rect x="28" y="310" width="464" height="74" rx="14"/></g>
    {node(66,322,132,36,'BUILD','')}
    {node(222,322,114,36,'REVIEW','')}
    {node(360,322,104,36,'TEST','')}
    <text className="fd-sub" x="260" y="376" textAnchor="middle">Execution and verification</text>

    {node(500,370,140,52,'ESCALATE','Retries exhausted','fd-node-danger')}
    {node(130,414,260,48,'APPROVAL','Required quality gate')}
    {node(130,492,260,52,'MERGE','Integrate and deliver')}

    <circle className="fd-task-halo" r="11">
      <animateMotion dur="16s" repeatCount="indefinite" path="M260 38 V114 V206 V278 H132 V340 H279 H412 V396 H132 V340 H279 H412 V396 H260 V438 V518"/>
    </circle>
    <circle className="fd-task" r="5.5">
      <animateMotion dur="16s" repeatCount="indefinite" path="M260 38 V114 V206 V278 H132 V340 H279 H412 V396 H132 V340 H279 H412 V396 H260 V438 V518"/>
    </circle>
  </svg>;
}
