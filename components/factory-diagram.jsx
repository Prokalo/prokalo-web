export default function FactoryDiagram(){
  const node=(x,y,w,h,title,sub,cls='')=>(
    <g className={'fd-node '+cls}>
      <rect x={x} y={y} width={w} height={h} rx="10"/>
      <text className="fd-title" x={x+w/2} y={y+h/2-(sub?2:-4)} textAnchor="middle">{title}</text>
      {sub&&<text className="fd-sub" x={x+w/2} y={y+h/2+15} textAnchor="middle">{sub}</text>}
    </g>
  );
  return <svg className="factory-diagram" viewBox="0 0 660 600" role="img" aria-label="Navora factory diagram: implementation enters the orchestrator, is routed by complexity level into an execution loop with builder, reviewer and test, retries up to twice, escalates to a human if retries are exhausted, then passes approval and merges.">
    <defs>
      <marker id="fd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" className="fd-arrowhead"/>
      </marker>
    </defs>

    {/* connectors */}
    <g className="fd-links" fill="none">
      <path d="M260 62 V84" markerEnd="url(#fd-arrow)"/>
      <path d="M260 140 V158 M70 158 H450 M70 158 V176 M260 158 V176 M450 158 V176" markerEnd="url(#fd-arrow)"/>
      <path d="M70 232 V248 H450 V232 M260 248 V272" markerEnd="url(#fd-arrow)"/>
      <path d="M196 330 H222" markerEnd="url(#fd-arrow)"/>
      <path d="M340 330 H366" markerEnd="url(#fd-arrow)"/>
      <path d="M450 356 V378 H130 V356" markerEnd="url(#fd-arrow)"/>
      <path d="M260 398 V424" markerEnd="url(#fd-arrow)"/>
      <path d="M260 480 V512" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-reject" d="M130 452 H44 V330 H64" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-escalate" d="M492 330 H520 V300 H540" markerEnd="url(#fd-arrow)"/>
      <path className="fd-link-escalate" d="M590 338 V362" markerEnd="url(#fd-arrow)"/>
    </g>

    {node(150,14,220,48,'IMPLEMENTATION','Feature or change')}
    {node(90,88,340,52,'ORCHESTRATOR','Assess · Route · Dispatch')}
    {node(8,180,150,52,'L1 · SIMPLE','Direct execution')}
    {node(185,180,150,52,'L2 · COMPLEX','Research · Plan')}
    {node(362,180,176,52,'L3 · ADVANCED','Decompose · Coordinate')}

    <g className="fd-loop">
      <rect x="28" y="276" width="464" height="122" rx="14"/>
      <text className="fd-loop-title" x="48" y="300">EXECUTION LOOP</text>
      <text className="fd-sub" x="196" y="300">|  Max 2 automatic retries</text>
    </g>
    {node(66,312,130,40,'BUILDER','')}
    {node(224,312,116,40,'REVIEWER','')}
    {node(368,312,104,40,'TEST','')}
    <g className="fd-pill"><rect x="218" y="368" width="150" height="20" rx="10"/><text x="293" y="382" textAnchor="middle">If review or tests fail</text></g>

    {node(130,428,260,52,'APPROVAL','Required quality gate')}
    <g className="fd-pill fd-pill-ok"><rect x="226" y="486" width="68" height="20" rx="10"/><text x="260" y="500" textAnchor="middle">Approved</text></g>
    <g className="fd-pill fd-pill-warn"><rect x="52" y="442" width="66" height="20" rx="10"/><text x="85" y="456" textAnchor="middle">Rejected</text></g>
    {node(130,516,260,52,'MERGE','Integrate and deliver')}

    {node(540,278,112,60,'Retries','exhausted (≥ 2)','fd-node-danger')}
    {node(540,366,112,64,'ESCALATE','Notify human, pause','fd-node-danger')}

    {/* a task traveling the factory: route -> L2 -> build/review/test -> one retry -> approval -> merge */}
    <circle className="fd-task-halo" r="11">
      <animateMotion dur="16s" repeatCount="indefinite" path="M260 38 V114 V206 V260 H131 V332 H282 V420 H450 V378 H130 V332 H282 V420 H260 V454 V542"/>
    </circle>
    <circle className="fd-task" r="5.5">
      <animateMotion dur="16s" repeatCount="indefinite" path="M260 38 V114 V206 V260 H131 V332 H282 V420 H450 V378 H130 V332 H282 V420 H260 V454 V542"/>
    </circle>
  </svg>;
}
