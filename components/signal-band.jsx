
/** The top band of a page: the column grid behind its content (the pixel field runs behind the whole page). */
export default function SignalBand({ children, className = '' }) {
  return <section className={`sg-band ${className}`}>
    <div className="sg-grid" aria-hidden="true" />
    <div className="shell sg-band-inner">{children}</div>
  </section>;
}
