
/** The top band of a page (the pixel field runs behind the whole page). */
export default function SignalBand({ children, className = '' }) {
  return <section className={`sg-band ${className}`}>
    <div className="shell sg-band-inner">{children}</div>
  </section>;
}
