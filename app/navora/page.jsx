import Link from 'next/link';

export const metadata = {title:'Navora — Software Factory',description:'Explore specification-driven AI software delivery with Navora.'};

const stages = [
  {role:'Orchestrator', action:'Plan & dispatch',desc:'Turn a specification into bounded work and coordinate dependencies.'},
  {role:'Builder',action:'Implement',desc:'Execute the assigned work in an isolated context.'},
  {role:'Reviewer',action:'Verify',desc:'Check implementation against the specification and surface findings.'},
  {role:'Human',action:'Approve',desc:'Review the evidence and decide whether the work advances.'},
];

export default function Navora() {
  return <main className="shell product-page">
    <section className="navora-hero">
      <div>
        <p className="eyebrow">A PROKALO PROJECT</p>
        <h1>Navora<span className="gradient-text">.</span></h1>
        <h2>The software factory.</h2>
        <p className="lead">A specification-driven approach to coordinating AI development. Separate execution from verification, make progress observable, and keep people in control of delivery.</p>
        <div className="actions"><Link className="button primary" href="/navora/demo">Enter the factory <span className="out-arrow" aria-hidden="true"/></Link><a href="https://github.com/Prokalo/Navora" className="button secondary">View repository</a></div>
      </div>
      <div className="architecture" aria-label="Specification workflow illustration">
        <div className="arch-top"><span className="arch-light"/> SPECIFICATION</div>
        <div className="arch-line"/>
        <div className="arch-node arch-wide">ORCHESTRATOR <span>Plan · Dispatch</span></div>
        <div className="arch-line"/>
        <div className="arch-grid"><div className="arch-node">BUILDER <span>Implementation</span></div><div className="arch-arrow" aria-hidden="true">→</div><div className="arch-node">REVIEWER <span>Verification</span></div></div>
        <div className="arch-line"/>
        <div className="arch-node arch-gate">HUMAN APPROVAL <span>Quality gate</span></div>
      </div>
    </section>
    <section className="workflow-section">
      <p className="eyebrow">WORKFLOW</p><h2>From spec to reviewed work.</h2>
      <div className="workflow-grid">{stages.map(s=><article className="workflow-step" key={s.role}><span className="role">{s.role}</span><h3>{s.action}</h3><p>{s.desc}</p></article>)}</div>
    </section>
    <section className="demo-entry">
      <div><p className="eyebrow">INTERACTIVE SIMULATION</p><h2>See the work in motion.</h2><p>Follow parallel specifications, track agent handoffs, and watch how stalls and review gates affect delivery. The demo uses synthetic telemetry rather than live agent runs.</p></div>
      <Link className="button primary" href="/navora/demo">Launch demo <span className="out-arrow" aria-hidden="true"/></Link>
    </section>
  </main>
}
