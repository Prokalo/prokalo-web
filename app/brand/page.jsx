import Image from 'next/image';
import style from '../../brand/style.json';
import './brand.css';
import SignalBand from '../../components/signal-band.jsx';

export const metadata = { title: 'Brand kit', robots: { index: false, follow: false } };

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (c) => { const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const ratio = (a, b) => { const x = lum(hex(a)), y = lum(hex(b)); return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };

const r = style.roles;
const checks = [
  ['Text on ground', r.text, r.ground], ['Text on surface', r.text, r.surface],
  ['Muted on ground', r['text-muted'], r.ground], ['Muted on surface', r['text-muted'], r.surface],
  ['Button text on Ivory', r['on-accent'], r.accent], ['Teal link on ground', r['accent-2'], r.ground],
  ['Light: muted on ground', style.themes.light['text-muted'], style.themes.light.ground],
  ['Light: teal on ground', style.themes.light.teal, style.themes.light.ground],
];

export default function BrandKit() {
  return <main className="brandkit-page">
    <SignalBand className="brandkit-band">
      <p className="eyebrow">BRAND KIT</p>
      <h1>Prokalo <span className="gradient-text">tokens.</span></h1>
      <p className="lead">Every colour, font and part the site uses, read from <code>brand/style.json</code>. Not linked from the site.</p>
    </SignalBand>
    <div className="shell brandkit">

    <h2>Palette</h2>
    <div className="bk-swatches">{style.palette.map((p) => <div key={p.name} className="bk-swatch">
      <i style={{ background: p.value }} /><strong>{p.name}</strong><span>{p.value}</span>{p.note && <span>{p.note}</span>}
    </div>)}</div>
    <div className="bk-gradient" style={{ background: style.gradients[0].css }}><span>{style.gradients[0].name}</span></div>

    <h2>Contrast</h2>
    <table className="bk-table"><tbody>{checks.map(([label, fg, bg]) => <tr key={label}>
      <td><span className="bk-chip" style={{ color: fg, background: bg }}>Aa</span></td><td>{label}</td><td>{fg} on {bg}</td><td>{ratio(fg, bg)} : 1</td>
    </tr>)}</tbody></table>

    <h2>Type</h2>
    <div className="bk-type">
      <p className="bk-display">AI agents that <span className="gradient-text">show their work.</span></p>
      <p className="bk-h2">Agents you can audit.</p>
      <p className="lead">Lead: Navora records every step so you can inspect, replay or stop any run.</p>
      <p>Body: Each agent step, approval and failure is written to an append-only event log.</p>
      <p className="eyebrow">LABEL / MONO</p>
    </div>

    <h2>Buttons and links</h2>
    <div className="actions">
      <a className="button primary" href="#">Primary <span className="out-arrow next-arrow" aria-hidden="true" /></a>
      <a className="button secondary" href="#">Secondary</a>
      <button className="button secondary" disabled>Disabled</button>
      <a className="text-link" href="#">Text link <span className="out-arrow next-arrow" aria-hidden="true" /></a>
    </div>
    <p className="bk-note">Hover lightens the primary fill and turns secondary borders teal; keyboard focus draws a 2 px teal ring.</p>

    <h2>Card</h2>
    <div className="founder-cta bk-card"><h3>Every decision on record</h3><p>Each agent step, approval and failure is written to an append-only event log.</p></div>

    <h2>Logo</h2>
    <div className="bk-logos">
      <div className="bk-logo bk-dark"><Image src="/prokalo-mark.svg" width={48} height={39} alt="" /><Image src="/prokalo-wordmark.svg" width={150} height={25} alt="Prokalo" /></div>
      <div className="bk-logo bk-light"><Image src="/prokalo-mark.svg" width={48} height={39} alt="" /><Image src="/prokalo-wordmark.svg" width={150} height={25} alt="Prokalo" style={{ filter: 'invert(1)' }} /></div>
    </div>

    <h2>Notes</h2>
    <ul className="bk-notes">{style.notes.map((n) => <li key={n}>{n}</li>)}</ul>
    </div>
  </main>;
}
