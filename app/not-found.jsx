import Link from 'next/link';
import SignalBand from '../components/signal-band.jsx';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <main className="not-found-page">
    <SignalBand className="not-found-band">
      <div className="not-found">
        <div className="sg-meta"><span>404</span><span className="sg-live sg-live-warn"><i aria-hidden="true" />NO ROUTE</span></div>
        <h1>This page isn't here.</h1>
        <p className="lead">The link may be old or mistyped. Here is where most people are headed.</p>
        <div className="actions">
          <Link href="/navora" className="button primary">Navora <span className="out-arrow next-arrow" aria-hidden="true"/></Link>
          <Link href="/navora/demo" className="button secondary">Try the demo</Link>
          <Link href="/" className="button secondary">Home</Link>
        </div>
      </div>
    </SignalBand>
  </main>;
}
