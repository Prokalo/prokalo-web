'use client';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import s from './ice-scene.module.css';
import { Sequence } from '../lib/ice/sequence.js';
import { DepthRenderer } from '../lib/ice/depth-renderer.js';
import { BurnRenderer } from '../lib/ice/burn-renderer.js';
import { clamp, lerp, damp, invLerp, smoothstep, stateStyle, trackAt } from '../lib/ice/motion.js';
import {
  FRAME_COUNT, SCROLL_SMOOTHING, POINTER_SMOOTHING, CURSOR_SMOOTHING, DEPTH_STRENGTH, TIMING,
  MIN_LOADER_MS, LOADER_TIMEOUT_MS, BURN_MS, INTRO_AT_MS, MARK_TRACK, MARK_SPIN, MARK_DEPTH,
} from '../lib/ice/config.js';

const guarantees = [
  { title: 'Every decision on record', text: 'Each agent step, approval and failure is written to an append-only event log.' },
  { title: 'Replay any run', text: 'Run state is rebuilt from that log, so any run can be inspected and replayed afterward.' },
  { title: 'Spend capped before each call', text: 'Every model call reserves its worst-case tokens and cost against the task budget before it is sent.' },
  { title: 'A person approves the merge', text: 'Nothing merges without an authenticated human approval, and one config file stops any role or tool mid-run.' },
];

// Played once per page load; coming back to the home page skips the preloader.
let preloaderPlayed = false;

function Words({ words, start }) {
  return words.map((w, k) => <Fragment key={k}>
    <span data-word className={s.word} style={{ '--i': start + k }}>{w}</span>{k < words.length - 1 ? ' ' : ''}
  </Fragment>);
}

function CopyState({ elRef, as: Tag = 'h2', line1, line2, intro, className = '', children }) {
  return <section ref={elRef} className={`${s.copy} ${intro ? s.intro : ''} ${className}`}>
    <Tag className={s.headline}>
      <span className={s.line1}><Words words={line1} start={0} /></span>{' '}
      <span className={s.line2} data-gradient-line><Words words={line2} start={line1.length} /></span>
    </Tag>
    <div data-detail className={s.detail}>{children}</div>
  </section>;
}

export default function IceScene() {
  const mainRef = useRef(null), stageRef = useRef(null), probeRef = useRef(null), caveHostRef = useRef(null);
  const burnHostRef = useRef(null), counterRef = useRef(null), barRef = useRef(null);
  const heroRef = useRef(null), midRef = useRef(null), finalRef = useRef(null), cardsRef = useRef(null);
  const markRef = useRef(null), markImgRef = useRef(null), cursorRef = useRef(null), labelRef = useRef(null);
  const [phase, setPhase] = useState(() => (preloaderPlayed ? 'done' : 'loading'));
  const introStarted = phase === 'ready' || phase === 'done';

  useEffect(() => {
    let alive = true, raf = 0;
    const timers = [];
    const root = document.documentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(pointer: fine)').matches;
    const stage = stageRef.current, main = mainRef.current;
    const sequence = new Sequence();

    // Canvases are made here, not in JSX, so StrictMode's second mount gets fresh contexts.
    const cave = document.createElement('canvas');
    cave.className = s.canvas; cave.setAttribute('role', 'img'); cave.setAttribute('aria-label', 'Journey through an ice cave');
    caveHostRef.current.appendChild(cave);
    let depth = null;
    try { depth = new DepthRenderer(cave); } catch (e) { console.warn(e.message); }

    let burn = null, burnCanvas = null;
    const skipPreloader = preloaderPlayed;
    if (!skipPreloader) {
      burnCanvas = document.createElement('canvas');
      burnCanvas.className = s.canvas;
      burnHostRef.current.appendChild(burnCanvas);
      try { burn = new BurnRenderer(burnCanvas); burn.draw(0); } catch (e) { console.warn(e.message); }
    }

    // Design unit, gradient offsets for the teal-to-lime words.
    let unit = 1;
    const measure = () => {
      unit = probeRef.current.getBoundingClientRect().width / 100 || 1;
      for (const line of stage.querySelectorAll('[data-gradient-line]')) {
        const lr = line.getBoundingClientRect();
        line.style.setProperty('--lw', `${lr.width}px`);
        for (const w of line.querySelectorAll('[data-word]')) w.style.setProperty('--x', `${w.offsetLeft - line.offsetLeft}px`);
      }
      if (burn && phaseRef.current === 'loading') burn.draw(0);
    };
    const phaseRef = { current: skipPreloader ? 'done' : 'loading' };
    const go = (p) => { if (!alive) return; phaseRef.current = p; setPhase(p); if (p === 'ready' || p === 'done') root.classList.add('ice-intro'); };

    // Scroll progress
    let target = 0, progress = 0;
    const readScroll = () => { target = clamp(-main.getBoundingClientRect().top / Math.max(1, main.offsetHeight - innerHeight)); };
    const onResize = () => { measure(); readScroll(); };
    readScroll(); measure();
    if (skipPreloader) progress = target;

    // Pointer
    const pointerTarget = { x: 0, y: 0 }, pointer = { x: 0, y: 0 };
    const cursor = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2 };
    const onMove = (e) => {
      pointerTarget.x = (e.clientX / innerWidth - 0.5) * 2; pointerTarget.y = (0.5 - e.clientY / innerHeight) * 2;
      cursor.tx = e.clientX; cursor.ty = e.clientY;
      cursorRef.current?.classList.add(s.cursorOn);
    };
    const onLeave = () => { pointerTarget.x = 0; pointerTarget.y = 0; cursorRef.current?.classList.remove(s.cursorOn); };
    const onOver = (e) => {
      const el = e.target instanceof Element ? e.target.closest('a, button, [data-cursor-label]') : null;
      const c = cursorRef.current; if (!c) return;
      c.classList.toggle(s.cursorHover, !!el);
      const label = el?.getAttribute('data-cursor-label');
      if (label) labelRef.current.textContent = label;
      c.classList.toggle(s.cursorLabel, !!label);
    };
    if (finePointer) root.classList.add('ice-cursor');

    addEventListener('scroll', readScroll, { passive: true });
    addEventListener('resize', onResize);
    addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('mouseleave', onLeave);
    document.addEventListener('pointerover', onOver);
    document.fonts?.ready.then(() => alive && measure());

    // Preloader (M1) → burn (M2) → intro (M3)
    const loaderStart = performance.now();
    let ready = false;
    const markReady = () => { ready = true; };
    Promise.all([sequence.start(), document.fonts?.ready ?? Promise.resolve()]).then(markReady, markReady);
    timers.push(setTimeout(markReady, LOADER_TIMEOUT_MS));
    if (skipPreloader) { sequence.start(); go('done'); }

    let burnStart = -1;
    const startBurn = (now) => {
      preloaderPlayed = true;
      if (reduced || !burn) {
        go('ready');
        timers.push(setTimeout(() => go('done'), 200));
        return;
      }
      go('burning');
      burnStart = now;
      timers.push(setTimeout(() => go('ready'), INTRO_AT_MS));
    };

    const glassCanvases = [...stage.querySelectorAll('canvas[data-blur]')];
    const drawGlass = () => {
      const src = cave.getBoundingClientRect();
      if (!src.width || !cave.width) return;
      const scale = cave.width / src.width;
      for (const canvas of glassCanvases) {
        const host = canvas.parentElement;
        const r = host.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(host).visibility === 'hidden') continue;
        const blur = Number(canvas.dataset.blur), pad = blur * 2;
        const cssW = r.width + pad * 2, cssH = r.height + pad * 2;
        const w = Math.max(1, Math.round(cssW * scale)), h = Math.max(1, Math.round(cssH * scale));
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${cssW}px`, height: `${cssH}px` });
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
        ctx.filter = `blur(${blur * scale}px)`;
        ctx.drawImage(cave, -(r.left - src.left - pad) * scale, -(r.top - src.top - pad) * scale);
        ctx.filter = 'none';
      }
    };

    const placeMark = (frameIndex) => {
      const el = markRef.current; if (!el || !depth) return;
      const W = cave.clientWidth, H = cave.clientHeight; if (!W || !H) return;
      const [cx, cy, w] = trackAt(MARK_TRACK, frameIndex);
      const [sx, sy] = depth.coverScale();
      const d = lerp(MARK_DEPTH[0], MARK_DEPTH[1], frameIndex / (FRAME_COUNT - 1));
      const ux = cx - pointer.x * DEPTH_STRENGTH.x * (d - 0.5) * 2;
      const uy = (1 - cy) - pointer.y * DEPTH_STRENGTH.y * (d - 0.5) * 2;
      const vx = (ux - 0.5) / sx + 0.5, vy = (uy - 0.5) / sy + 0.5;
      el.style.transform = `translate3d(${vx * W}px, ${(1 - vy) * H}px, 0) translate(-50%, -50%)`;
      el.style.setProperty('--mark-w', `${(w / sx) * W}px`);
      // A full turn, so the mark ends the right way round.
      const spin = 360 * smoothstep(invLerp(MARK_SPIN[0], MARK_SPIN[1], frameIndex));
      markImgRef.current.style.transform = `rotateY(${spin}deg)`;
      el.style.opacity = '1';
    };

    const applyState = (el, timing) => {
      const st = stateStyle(progress, timing);
      el.style.opacity = String(st.opacity);
      el.style.transform = `translate3d(0, ${st.y * unit}px, 0)`;
      el.style.visibility = st.visible ? 'visible' : 'hidden';
    };
    const revealWords = (el, timing) => {
      const local = invLerp(timing.enter[0], timing.enter[1], progress);
      const words = el.querySelectorAll('[data-word]');
      words.forEach((w, i) => w.style.setProperty('--reveal', String(clamp((local - (i / words.length) * 0.58) / 0.34))));
      el.querySelector('[data-detail]').style.setProperty('--detail', String(clamp((local - 0.62) / 0.38)));
    };

    let last = performance.now(), wasPast = false;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, now - last); last = now;

      // Counter and burn
      if (phaseRef.current === 'loading' && !skipPreloader) {
        const elapsed = Math.max(0, now - loaderStart);
        const value = Math.floor(Math.min(elapsed / MIN_LOADER_MS, 1, ready ? 1 : 0.99) * 100);
        if (counterRef.current) counterRef.current.textContent = String(value);
        if (barRef.current) barRef.current.style.transform = `scaleX(${value / 100})`;
        if (value >= 100) startBurn(now);
      }
      if (burnStart >= 0 && burn) {
        const t = Math.min(Math.max(0, now - burnStart) / BURN_MS, 1);
        burn.draw(t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        if (t >= 1) { burnStart = -1; go('done'); }
      }

      // Scene
      progress = lerp(progress, target, damp(SCROLL_SMOOTHING, dt));
      if (!reduced) {
        const k = damp(POINTER_SMOOTHING, dt);
        pointer.x = lerp(pointer.x, pointerTarget.x, k); pointer.y = lerp(pointer.y, pointerTarget.y, k);
      }
      const index = Math.round(progress * (FRAME_COUNT - 1));
      sequence.request(index);
      const frame = sequence.nearest(index);
      if (depth && frame) { depth.draw(frame, pointer); placeMark(frame.index); drawGlass(); }

      // Header floats over the scene and steps away once the scene has scrolled past.
      const past = main.getBoundingClientRect().bottom < 80;
      if (past !== wasPast) { wasPast = past; root.classList.toggle('ice-past', past); }

      applyState(heroRef.current, TIMING.hero);
      applyState(midRef.current, TIMING.mid); revealWords(midRef.current, TIMING.mid);
      applyState(cardsRef.current, TIMING.cards);
      applyState(finalRef.current, TIMING.final); revealWords(finalRef.current, TIMING.final);

      // Cursor
      if (finePointer && cursorRef.current) {
        const kc = damp(CURSOR_SMOOTHING, dt);
        cursor.x = lerp(cursor.x, cursor.tx, kc); cursor.y = lerp(cursor.y, cursor.ty, kc);
        cursorRef.current.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      sequence.destroy();
      removeEventListener('scroll', readScroll);
      removeEventListener('resize', onResize);
      removeEventListener('pointermove', onMove);
      root.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('pointerover', onOver);
      root.classList.remove('ice-cursor', 'ice-intro', 'ice-past');
      depth?.destroy(); cave.remove();
      burn?.destroy(); burnCanvas?.remove();
    };
  }, []);

  return <>
    <main ref={mainRef} className={s.scene} data-ice-stage data-phase={phase}>
      <div ref={stageRef} className={`${s.stage} ${s.stageTheme}`}>
        <div ref={probeRef} className={s.probe} aria-hidden="true" />
        <div ref={caveHostRef} className={s.host} />
        <div ref={markRef} className={s.mark} aria-hidden="true">
          <div className={s.markHalo} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={markImgRef} className={s.markImg} src="/prokalo-mark.svg" alt="" width={300} height={243} />
        </div>
        <div className={s.shade} />

        <div className={s.content}>
          <div ref={cardsRef} className={s.cards}>
            {guarantees.map((g) => <article key={g.title} className={s.card}>
              <canvas data-blur="24" className={s.glass} />
              <div className={s.cardText}><h3>{g.title}</h3><p>{g.text}</p></div>
            </article>)}
          </div>

          <CopyState elRef={heroRef} as="h1" intro={introStarted} className={s.hero}
            line1={['AI', 'agents', 'that']} line2={['show', 'their', 'work.']}>
            <p className={s.lead}>Navora takes a software specification through planning, building, review and a human merge decision, and records every step so you can inspect, replay or stop any run.</p>
            <p className={s.proof}>In development · 2,982 tests passing offline · Built by <a href="#founder">Elias Arellano Campos</a>, AI engineer</p>
            <div className={`actions ${s.actions}`}>
              <Link href="/navora/demo" className="button primary" data-cursor-label="Enter">Try the demo <span className="out-arrow next-arrow" aria-hidden="true" /></Link>
              <Link className="button secondary" href="/navora">How Navora works</Link>
            </div>
          </CopyState>

          <CopyState elRef={midRef} className={s.later} line1={['Agents', 'you']} line2={['can', 'audit.']}>
            <p className={s.eyebrowLine}>WHY NAVORA</p>
            <p>Teams can't hand code to AI agents they can't check. Navora is built so every run leaves evidence a reviewer can trust.</p>
            <Link className={`text-link ${s.link}`} href="/navora">See what's real today <span className="out-arrow next-arrow" aria-hidden="true" /></Link>
          </CopyState>

          <CopyState elRef={finalRef} className={`${s.later} ${s.final}`} line1={['Intelligence']} line2={['orchestrated.']}>
            <p>Tell me what your team ships and where AI agents would need a human check.</p>
            <a className={`button primary ${s.cta}`} href="mailto:elias@prokalo.ai?subject=Navora" data-cursor-label="Write">Talk to me about Navora</a>
          </CopyState>
        </div>

        {phase !== 'done' && <div className={`${s.preloader} ${phase !== 'loading' ? s.preloaderOut : ''}`}>
          <div ref={burnHostRef} className={s.host} />
          <div className={s.preloaderUi}>
            <p className={s.counter} role="status" aria-label="Loading"><span ref={counterRef}>0</span>%</p>
            <div className={s.track}><div ref={barRef} className={s.bar} /></div>
          </div>
        </div>}
      </div>
    </main>
    <div ref={cursorRef} className={s.cursor} aria-hidden="true" data-intro={introStarted ? '1' : undefined}>
      <div className={s.ring} /><div className={s.dot} /><div ref={labelRef} className={s.label} />
    </div>
  </>;
}
