import Link from 'next/link';
import Image from 'next/image';

const guarantees = [
  {title:'Every decision on record', text:'Each agent step, approval and failure is written to an append-only event log.'},
  {title:'Replay any run', text:'Run state is rebuilt from that log, so any run can be inspected and replayed afterward.'},
  {title:'Spend capped before each call', text:'Every model call reserves its worst-case tokens and cost against the task budget before it is sent.'},
  {title:'A person approves the merge', text:'Nothing merges without an authenticated human approval, and one config file stops any role or tool mid-run.'},
];

export default function Home() {
  return <main className="shell">
    <section className="home-hero">
      <div className="hero-copy">
        <div className="eyebrow">PROKALO / NAVORA</div>
        <h1>AI agents that<br/><span className="gradient-text">show their work.</span></h1>
        <p className="lead">Navora takes a software specification through planning, building, review and a human merge decision, and records every step so you can inspect, replay or stop any run.</p>
        <p className="hero-proof">In development · 2,982 tests passing offline · Built by <a href="#founder">Elias Arellano Campos</a>, AI engineer</p>
        <div className="actions"><Link href="/navora/demo" className="button primary">Try the demo <span className="out-arrow next-arrow" aria-hidden="true"/></Link><Link className="button secondary" href="/navora">How Navora works</Link></div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-one"><div className="orbit-point point-one"/></div>
        <div className="orbit orbit-two"><div className="orbit-point point-two"/></div>
        <div className="orbit orbit-three"><div className="orbit-point point-three"/></div>
        <div className="orbit orbit-four"><div className="orbit-point point-four"/></div>
        <div className="orbit orbit-five"><div className="orbit-point point-five"/></div>
        <div className="hero-mark"><Image src="/prokalo-mark.svg" width={300} height={243} alt="" priority/></div>
      </div>
    </section>
    <section className="product-entry">
      <div><p className="eyebrow">WHY NAVORA</p><h2>Agents you can audit.</h2><p>Teams can't hand code to AI agents they can't check. Navora is built so every run leaves evidence a reviewer can trust.</p></div>
      <Link className="text-link" href="/navora">See what's real today <span className="out-arrow next-arrow" aria-hidden="true"/></Link>
    </section>
    <div className="principles guarantees">{guarantees.map(g=><div key={g.title}><h3>{g.title}</h3><p>{g.text}</p></div>)}</div>
    <section className="founder" id="founder" aria-labelledby="founder-name">
      <div>
        <p className="eyebrow">FOUNDER</p>
        <h2 id="founder-name">Elias Arellano Campos</h2>
        <p>Applied AI engineer and founder of Prokalo. I build agent workflows, retrieval and evaluation for teams that need to verify what AI does before they rely on it. Prokalo also builds applied AI for insurance operations.</p>
        <p className="founder-links"><a href="https://linkedin.com/in/eliasarellanocampos">LinkedIn <span className="out-arrow" aria-hidden="true"/></a><a href="https://eliasarellano.dev">Portfolio <span className="out-arrow" aria-hidden="true"/></a><a href="https://github.com/E-techgod">GitHub <span className="out-arrow" aria-hidden="true"/></a></p>
      </div>
      <div className="founder-cta">
        <h3>Want to see Navora on your workflow?</h3>
        <p>Tell me what your team ships and where AI agents would need a human check.</p>
        <a className="button primary" href="mailto:elias@prokalo.ai?subject=Navora">Talk to me about Navora</a>
      </div>
    </section>
  </main>
}
