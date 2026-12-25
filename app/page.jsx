import Link from 'next/link';
import Image from 'next/image';
import SignalField from '../components/signal-field.jsx';
import RunConsole from '../components/run-console.jsx';

const guarantees = [
  { code: 'LOG', title: 'Every decision on record', text: 'Each agent step, approval and failure is written to an append-only event log.' },
  { code: 'REPLAY', title: 'Replay any run', text: 'Run state is rebuilt from that log, so any run can be inspected and replayed afterward.' },
  { code: 'BUDGET', title: 'Spend capped before each call', text: 'Every model call reserves its worst-case tokens and cost against the task budget before it is sent.' },
  { code: 'GATE', title: 'A person approves the merge', text: 'Nothing merges without an authenticated human approval, and one config file stops any role or tool mid-run.' },
];

export default function Home() {
  return <main>
    <section className="sg-hero">
      <SignalField className="sg-field" />
      <div className="sg-grid" aria-hidden="true" />
      <div className="shell sg-hero-inner">
        <div className="sg-hero-copy">
          <div className="sg-brand">
            <Image src="/prokalo-mark.svg" width={738} height={598} alt="" priority className="sg-brand-mark" />
            <Image src="/prokalo-wordmark.svg" width={918} height={154} alt="Prokalo" priority className="sg-brand-word" />
          </div>
          <div className="sg-meta"><span>PROKALO / NAVORA</span><span className="sg-live"><i aria-hidden="true" />LEDGER LIVE</span></div>
          <h1 className="sg-title"><span>AI agents that</span><span className="gradient-text">show their work.</span></h1>
          <p className="lead">Navora takes a software specification through planning, building, review and a human merge decision, and records every step so you can inspect, replay or stop any run.</p>
          <p className="hero-proof">In development · 2,982 tests passing offline · Built by <a href="#founder">Elias Arellano Campos</a>, AI engineer</p>
          <div className="actions"><Link href="/navora/demo" className="button primary">Try the demo <span className="out-arrow next-arrow" aria-hidden="true" /></Link><Link className="button secondary" href="/navora">How Navora works</Link></div>
        </div>
        <RunConsole />
      </div>
    </section>

    <section className="shell sg-why" aria-labelledby="why-title">
      <div className="sg-why-head">
        <p className="eyebrow">WHY NAVORA</p>
        <h2 id="why-title">Agents you can audit.</h2>
        <p>Teams can't hand code to AI agents they can't check. Navora is built so every run leaves evidence a reviewer can trust.</p>
        <Link className="text-link" href="/navora">See what's real today <span className="out-arrow next-arrow" aria-hidden="true" /></Link>
      </div>
      <div className="sg-cells">{guarantees.map((g) => <article key={g.code} className="sg-cell">
        <span className="sg-code"><i aria-hidden="true" />{g.code}</span>
        <h3>{g.title}</h3>
        <p>{g.text}</p>
      </article>)}</div>
    </section>

    <div className="shell">
      <section className="founder" id="founder" aria-labelledby="founder-name">
        <div>
          <p className="eyebrow">FOUNDER</p>
          <h2 id="founder-name">Elias Arellano Campos</h2>
          <p>Applied AI engineer and founder of Prokalo. I build agent workflows, retrieval and evaluation for teams that need to verify what AI does before they rely on it. Prokalo also builds applied AI for insurance operations.</p>
          <p className="founder-links"><a href="https://linkedin.com/in/eliasarellanocampos">LinkedIn <span className="out-arrow" aria-hidden="true" /></a><a href="https://eliasarellano.dev">Portfolio <span className="out-arrow" aria-hidden="true" /></a><a href="https://github.com/E-techgod">GitHub <span className="out-arrow" aria-hidden="true" /></a></p>
        </div>
        <div className="founder-cta">
          <h3>Want to see Navora on your workflow?</h3>
          <p>Tell me what your team ships and where AI agents would need a human check.</p>
          <a className="button primary" href="mailto:elias@prokalo.ai?subject=Navora">Talk to me about Navora</a>
        </div>
      </section>
    </div>
  </main>;
}
