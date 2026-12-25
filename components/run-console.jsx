'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import run from '../lib/navora-run.json';
import { emitPulse } from '../lib/ledger-pulse.js';

// Plays the real recorded Navora run, event by event, then starts again.
const STRETCH = 2.6; // the run took 12.2 s; play it a little slower so it can be read
const HOLD_MS = 5000;
const ROWS = 9;
const end = run.milestones.at(-1).t;
const fmt = (n) => n.toLocaleString('en-US');
const tone = (type) => type.startsWith('human') ? 'human' : type.includes('failed') || type.includes('invalidated') ? 'warn'
  : type.startsWith('diagnosis') || type.startsWith('retry') ? 'diag' : type === 'run.transitioned' || type.startsWith('delivery') ? 'ok' : '';
const status = (shown) => {
  const last = shown.at(-1);
  if (!last) return ['queued', ''];
  if (last.type === 'run.transitioned' && last.label.includes('completed')) return ['completed', 'ok'];
  if (last.type === 'human.requested' || last.label.includes('waiting')) return ['waiting for approval', 'human'];
  if (shown.some((m) => m.type === 'integration.failed') && !shown.some((m) => m.type === 'attempt.finished' && m.t > 5)) return ['recovering', 'warn'];
  return ['running', 'live'];
};

export default function RunConsole() {
  const [t, setT] = useState(0);
  const [reduced, setReduced] = useState(false);
  const boxRef = useRef(null);
  const lastSeq = useRef(0);

  useEffect(() => {
    // Visitors who ask for less motion still see the run replay line by line (it's text, not movement);
    // only the background pulses are skipped for them, below.
    setReduced(matchMedia('(prefers-reduced-motion: reduce)').matches);
    let raf = 0, start = performance.now(), holdUntil = 0, visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.1 });
    io.observe(boxRef.current);
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (!visible) { start += 16; return; }
      if (holdUntil) { if (now > holdUntil) { holdUntil = 0; start = now; lastSeq.current = 0; setT(0); } return; }
      const next = Math.min(end, (now - start) / 1000 / STRETCH);
      setT(next);
      if (next >= end) holdUntil = now + HOLD_MS;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const shown = run.milestones.filter((m) => m.t <= t);
  const newest = shown.at(-1);
  useEffect(() => {
    if (!newest || newest.seq === lastSeq.current || reduced) return;
    lastSeq.current = newest.seq;
    const r = boxRef.current?.getBoundingClientRect();
    if (r) emitPulse({ x: r.left + 24, y: r.top + r.height * 0.55, strength: tone(newest.type) === 'warn' ? 1.1 : tone(newest.type) === 'human' ? 0.95 : 0.6 });
  }, [newest, reduced]);

  const [label, kind] = status(shown);
  const rows = shown.slice(-ROWS);
  const progress = t / end;
  return <div ref={boxRef} className="sg-console" aria-label="A recorded Navora run, replayed">
    <div className="sg-console-head">
      <span className={`sg-dot ${kind}`} aria-hidden="true" />
      <span className="sg-console-title">navora run · billing summary</span>
      <span className={`sg-chip ${kind}`}>{label}</span>
    </div>
    <ol className="sg-console-log" aria-live="off">
      {rows.map((m) => <li key={m.seq} className={`${tone(m.type)}${m === newest ? ' new' : ''}`}>
        <time>{m.t.toFixed(2).padStart(5, '0')}s</time>
        <span className="sg-seq">#{String(m.seq).padStart(3, '0')}</span>
        <span className="sg-label">{m.label}</span>
        <span className="sg-spec">{m.spec}</span>
      </li>)}
      {!rows.length && <li className="sg-idle"><span className="sg-label">Waiting for a specification…</span></li>}
    </ol>
    <div className="sg-console-bar" aria-hidden="true"><i style={{ transform: `scaleX(${progress})` }} /></div>
    <dl className="sg-console-stats">
      <div><dt>ledger events</dt><dd>{fmt(Math.round(run.events * progress))}</dd></div>
      <div><dt>tokens reserved</dt><dd>{fmt(Math.round(run.tokens_reserved * progress))}</dd></div>
      <div><dt>hash chain</dt><dd>{run.hash_chain_verified ? 'intact' : 'broken'}</dd></div>
    </dl>
    <p className="sg-console-foot">A real run from Navora's event ledger, recorded {run.recorded_at}; models and delivery mocked. <Link href="/navora/replay">Step through it <span className="out-arrow next-arrow" aria-hidden="true" /></Link></p>
  </div>;
}
