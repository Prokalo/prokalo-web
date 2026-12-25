import IceScene from '../components/ice-scene.jsx';

export default function Home() {
  return <>
    <IceScene />
    <div className="shell">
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
    </div>
  </>;
}
