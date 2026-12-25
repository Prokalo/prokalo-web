// A tiny event bus: the run console announces each ledger event, the signal field answers with a pulse.
const target = typeof window !== 'undefined' ? new EventTarget() : null;
export const emitPulse = (detail) => target?.dispatchEvent(new CustomEvent('pulse', { detail }));
export const onPulse = (fn) => {
  if (!target) return () => {};
  const h = (e) => fn(e.detail);
  target.addEventListener('pulse', h);
  return () => target.removeEventListener('pulse', h);
};
