import { useEffect, useRef, useState } from 'react';

const LINES = [
  'Pin every hazard across your campus.',
  'Stop duplicate complaints before they pile up.',
  'Verify every repair with before-and-after proof.',
  'Build toward accountable civic infrastructure.',
];

const ALL_WORDS = LINES.flatMap((line, lineIdx) => {
  const words = line.split(/\s+/);
  return words.map((word, wordIdx) => ({
    word,
    isLineEnd: wordIdx === words.length - 1,
    lineIdx,
  }));
});

export default function KalkiManifesto() {
  const boxRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setProgress(1);
      return undefined;
    }

    let rafId = 0;

    function updateProgress() {
      rafId = 0;
      const el = boxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const winH = window.innerHeight || 800;

      // Match Kalki/public/motion.js scrub window:
      // starts when top enters 78% of viewport, finishes when bottom reaches 42% of viewport
      const docTop = rect.top + window.scrollY;
      const start = docTop - winH * 0.78;
      const end = docTop + rect.height - winH * 0.42;
      const span = Math.max(1, end - start);
      const next = Math.max(0, Math.min(1, (window.scrollY - start) / span));
      setProgress(next);
    }

    function onScroll() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    }

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const total = ALL_WORDS.length;

  return (
    <section className="manifesto-section" aria-label="CivicLedger operational imperative">
      <div className="manifesto-box" ref={boxRef}>
        <span className="eyebrow">THE OPERATIONAL IMPERATIVE</span>
        <p className="manifesto">
          {LINES.map((line, lIdx) => {
            const offset = LINES.slice(0, lIdx).reduce(
              (acc, prev) => acc + prev.split(/\s+/).length,
              0
            );
            const words = line.split(/\s+/);
            return (
              <span key={line}>
                {words.map((w, wIdx) => {
                  const globalIdx = offset + wIdx;
                  const threshold = globalIdx / total;
                  const wordProgress = Math.max(0, Math.min(1, (progress - threshold) * total));
                  const opacity = 0.14 + 0.86 * wordProgress;
                  return (
                    <span key={`${lIdx}-${wIdx}`}>
                      <span className="manifesto-word" style={{ opacity }}>
                        {w}
                      </span>{' '}
                    </span>
                  );
                })}
                {lIdx < LINES.length - 1 && <br />}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
