import SignalField from './signal-field.jsx';

/** The top band of a page: the signal field and column grid behind its content. */
export default function SignalBand({ children, className = '' }) {
  return <section className={`sg-band ${className}`}>
    <SignalField className="sg-field" />
    <div className="sg-grid" aria-hidden="true" />
    <div className="shell sg-band-inner">{children}</div>
  </section>;
}
