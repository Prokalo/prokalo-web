import Link from 'next/link';
import Image from 'next/image';

export default function Home() {
  return <main className="shell">
    <section className="home-hero">
      <div className="hero-copy">
        <div className="eyebrow">PROKALO / APPLIED AI</div>
        <h1>Intelligence<br/><span className="gradient-text">orchestrated.</span></h1>
        <p className="lead">We build AI systems that work together. From a single specification to coordinated execution, with human oversight at every critical step.</p>
        <p className="hero-proof">Applied AI for insurance and operations teams — built by Elias Arellano, AI engineer.</p>
        <div className="actions"><Link href="/navora" className="button primary">Explore Navora <span className="out-arrow" aria-hidden="true"/></Link><a className="button secondary" href="https://github.com/Prokalo/Navora">View Navora repo</a><a className="button secondary" href="mailto:elias@prokalo.ai">Get in touch</a></div>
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
      <div><p className="eyebrow">THE SOFTWARE FACTORY</p><h2>Navora</h2><p>Specification-driven software delivery, orchestrated through builders, reviewers, and quality gates.</p></div>
      <Link className="text-link" href="/navora">Discover the factory <span className="out-arrow" aria-hidden="true"/></Link>
    </section>
    <div className="principles"><div><h3>Orchestration</h3><p>Coordinate work across specialized roles.</p></div><div><h3>Verification</h3><p>Review evidence before advancing a specification.</p></div><div><h3>Visibility</h3><p>Understand progress, constraints, and decisions.</p></div></div>
  </main>
}
