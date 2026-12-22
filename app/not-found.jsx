import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <main className="shell not-found">
    <p className="eyebrow">404</p>
    <h1>This page isn't here.</h1>
    <p className="lead">The link may be old or mistyped. Here is where most people are headed.</p>
    <div className="actions">
      <Link href="/navora" className="button primary">Navora <span className="out-arrow next-arrow" aria-hidden="true"/></Link>
      <Link href="/navora/demo" className="button secondary">Try the demo</Link>
      <Link href="/" className="button secondary">Home</Link>
    </div>
  </main>;
}
