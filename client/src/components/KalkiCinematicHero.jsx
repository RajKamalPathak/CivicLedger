import { useEffect, useRef, useState } from 'react';
import { initCinematic } from '../utils/cinematicEngine';

const SLOGAN_SETS = [
  ['Pin Every Hazard.', 'Verify Every Fix.'],
  ['One Geo-Ledger.', 'Zero Duplicate Noise.'],
];

export default function KalkiCinematicHero() {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [paused, setPaused] = useState(false);
  const [sloganIndex, setSloganIndex] = useState(0);
  const [phase, setPhase] = useState('in'); // 'in' | 'out' | 'reset'

  // Initialize Kalki WebGL particle mesh
  useEffect(() => {
    const engine = initCinematic(canvasRef.current, heroRef.current);
    engineRef.current = engine;
    return () => {
      if (engine) engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPausedState(paused);
    }
  }, [paused]);

  // Kalki line-by-line masked slogan loop (3.6s dwell -> slide out top -> reset bottom -> slide in)
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduced) {
      setPhase('in');
      return undefined;
    }

    let t1;
    let t2;
    let t3;
    let alive = true;

    function cycle() {
      if (!alive) return;
      t1 = setTimeout(() => {
        if (!alive) return;
        setPhase('out');
        t2 = setTimeout(() => {
          if (!alive) return;
          setPhase('reset');
          setSloganIndex((idx) => (idx + 1) % SLOGAN_SETS.length);
          t3 = setTimeout(() => {
            if (!alive) return;
            setPhase('in');
            cycle();
          }, 120);
        }, 880);
      }, 3600);
    }

    cycle();

    return () => {
      alive = false;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [paused]);

  const lines = SLOGAN_SETS[sloganIndex];

  function scrollToShowcase() {
    const el = document.getElementById('featured-showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      ref={heroRef}
      className={`cinematic-hero ${paused ? 'is-paused' : ''}`}
      aria-label="CivicLedger cinematic introduction"
    >
      <div className="hero-media">
        <canvas
          ref={canvasRef}
          className="hero-canvas"
          aria-label="Cinematic glowing 3D telemetry mesh"
        />
      </div>
      <div className="hero-shade" />

      <div className="hero-title">
        <h1 className="hero-headline">
          {lines.map((line, i) => (
            <span className="hero-line-mask" key={`${sloganIndex}-${i}`}>
              <span
                className={`hero-line-inner line-${phase}`}
                style={{ transitionDelay: `${i * 100}ms` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>
        <p className="hero-tagline">
          Track civic &amp; campus infrastructure in real time with 50m proximity deduplication—turning geo-pinned reports into photo-verified repairs.
        </p>
      </div>

      <div className="hero-bottom">
        <span>GEO-VERIFIED INFRASTRUCTURE · 50M DEDUPLICATION LEDGER</span>
        <button
          type="button"
          className="scroll-cue"
          onClick={scrollToShowcase}
          aria-label="Explore CivicLedger"
        >
          ↓
        </button>
        <button
          type="button"
          className="motion-toggle"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Resume background motion' : 'Pause background motion'}
        >
          {paused ? '▷' : 'Ⅱ'}
        </button>
      </div>
    </section>
  );
}
