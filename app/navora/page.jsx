import Link from 'next/link';
import FactoryDiagram from '../../components/factory-diagram.jsx';
import SignalBand from '../../components/signal-band.jsx';

export const metadata = {title:'Navora — Software Factory',description:'Explore specification-driven AI software delivery with Navora.'};

const realToday = [
  'Typed handoffs: each agent receives and returns a validated record.',
  'An append-only SQLite event log; run state is rebuilt from it for replay and crash recovery.',
  'Human approval gates that authenticate every reply before anything is written.',
  'Token and cost budgets reserved before each model call and settled after.',
  'An emergency stop: one revocations file holds any role or tool in running work.',
  'Offline evals that fail CI when a run\'s outcome or tool sequence changes.',
];
const stillMocked = [
  'Live model calls and the sandbox (an Anthropic adapter exists, off by default)',
  'Complexity scoring',
  'Parallel workers and real branch integration',
  'GitHub, code review and CI integration',
  'Real Telegram notifications',
];
const numbers = [
  {value:'2,982', label:'tests passing offline'},
  {value:'96%', label:'line and branch coverage'},
  {value:'17', label:'gate scenarios passing'},
  {value:'8', label:'CI shards on Linux'},
];
const stack = ['Python 3.14','LangGraph','BAML','Pydantic','SQLite','LangSmith evals','Anthropic Messages API','Next.js'];

const stages = [
  {role:'Orchestrator', action:'Plan & dispatch',desc:'Turn a specification into bounded work and coordinate dependencies.'},
  {role:'Builder',action:'Implement',desc:'Execute the assigned work in an isolated context.'},
  {role:'Reviewer',action:'Verify',desc:'Check implementation against the specification and surface findings.'},
  {role:'Human',action:'Approve',desc:'Review the evidence and decide whether the work advances.'},
];

export default function Navora() {
  return <main className="product-page">
    <SignalBand>
    <div className="navora-hero">
      <div>
        <div className="sg-meta"><span>A PROKALO PROJECT</span><span className="sg-live"><i aria-hidden="true" />IN DEVELOPMENT</span></div>
        <h1>Navora</h1>
        <h2>The software factory.</h2>
        <p className="lead">A specification-driven approach to coordinating AI development. Separate execution from verification, make progress observable, and keep people in control of delivery.</p>
        <div className="actions"><Link className="button primary" href="/navora/demo">Enter the factory <span className="out-arrow next-arrow" aria-hidden="true"/></Link><a href="https://github.com/Prokalo/Navora" className="button secondary">View repository</a></div>
      </div>
      <div className="architecture"><div className="diagram-scroll" tabIndex={0} aria-label="Navora factory diagram, scrolls sideways on small screens"><FactoryDiagram/></div><p className="diagram-hint" aria-hidden="true">Swipe sideways to see the whole diagram</p></div>
    </div>
    </SignalBand>
    <div className="shell">
    <section className="workflow-section">
      <p className="eyebrow">WORKFLOW</p><h2>From spec to reviewed work.</h2>
      <div className="workflow-grid">{stages.map(s=><article className="workflow-step" key={s.role}><span className="role">{s.role}</span><h3>{s.action}</h3><p>{s.desc}</p></article>)}</div>
    </section>
    <section className="status-section" id="status">
      <p className="eyebrow">STATUS · DECEMBER 2026</p><h2>What's real today.</h2>
      <p className="status-lead">Navora is in development. The full workflow runs offline: models, delivery and every unsafe operation are mocked, so a passing run is not yet proof of production readiness.</p>
      <div className="status-numbers">{numbers.map(n=><div key={n.label}><strong>{n.value}</strong><span>{n.label}</span></div>)}</div>
      <p className="status-source">Figures from the <a href="https://github.com/Prokalo/Navora/blob/main/docs/architecture/SPEC-002.10-CLOSEOUT.md">December 17 validation report <span className="out-arrow" aria-hidden="true"/></a></p>
      <div className="status-grid">
        <article className="status-working"><h3>Working now</h3><ul>{realToday.map(t=><li key={t}>{t}</li>)}</ul></article>
        <article className="status-mocked"><h3>Still mocked</h3><ul>{stillMocked.map(t=><li key={t}>{t}</li>)}</ul></article>
      </div>
      <p className="status-stack"><span>Built with</span>{stack.map(t=><code key={t}>{t}</code>)}</p>
    </section>
    <section className="demo-entry">
      <div><p className="eyebrow">INTERACTIVE SIMULATION</p><h2>See the work in motion.</h2><p>Follow parallel specifications, track agent handoffs, and watch how stalls and review gates affect delivery. The demo uses synthetic telemetry; the replay steps through a real recorded run from Navora's event ledger.</p></div>
      <div className="actions"><Link className="button primary" href="/navora/demo">Launch demo <span className="out-arrow next-arrow" aria-hidden="true"/></Link><Link className="button secondary" href="/navora/replay">Watch a real run</Link></div>
    </section>
    </div>
  </main>
}
