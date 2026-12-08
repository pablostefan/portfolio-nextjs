'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

export interface Shot { src: string; w: number; h: number; label: string; desc: string; alt: string }

interface ShotViewerProps {
  shots: Shot[];
  ariaLabel: string;
  open: string;
  openHref: string;
}

const AUTO_MS = 6000;

/** One big screenshot with a list of screens beside it. Rotates by itself until the visitor picks one. */
export function ShotViewer({ shots, ariaLabel, open, openHref }: ShotViewerProps) {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !seen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setTimeout(() => setI((n) => (n + 1) % shots.length), AUTO_MS);
    return () => clearTimeout(id);
  }, [auto, seen, i, shots.length]);

  const pick = (n: number) => { setAuto(false); setI(n); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); pick((i + 1) % shots.length); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); pick((i - 1 + shots.length) % shots.length); }
  };

  return (
    <div className="viewer" ref={root}>
      <div className="viewer-side">
      <div className="viewer-list" role="tablist" aria-label={ariaLabel} aria-orientation="vertical" onKeyDown={onKey}>
        {shots.map((s, n) => (
          <button
            key={s.src}
            id={`shot-tab-${n}`}
            role="tab"
            aria-selected={i === n}
            aria-controls="shot-panel"
            tabIndex={i === n ? 0 : -1}
            className={`viewer-tab${i === n ? ' on' : ''}`}
            onClick={() => pick(n)}
          >
            <span className="mono">{String(n + 1).padStart(2, '0')}</span>
            <b>{s.label}</b>
            <i aria-hidden="true" style={i === n && auto && seen ? { animationDuration: `${AUTO_MS}ms` } : undefined} />
            <em>{s.desc}</em>
          </button>
        ))}
      </div>
      <a className="viewer-open mono" href={openHref} target="_blank" rel="noopener noreferrer">{open} ↗</a>
      </div>
      <div className="viewer-stage" id="shot-panel" role="tabpanel" aria-labelledby={`shot-tab-${i}`}>
        <div className="viewer-bar mono" aria-hidden="true">
          <span>Morphix Studio</span><span>{shots[i].label}</span>
        </div>
        <div className="viewer-frame">
          {shots.map((s, n) => (
            <Image
              key={s.src}
              src={s.src}
              alt={s.alt}
              width={s.w}
              height={s.h}
              sizes="(max-width: 900px) 92vw, 760px"
              className={n === i ? 'on' : ''}
              aria-hidden={n !== i}
            />
          ))}
        </div>
        <p className="viewer-cap mono"><a href={openHref} target="_blank" rel="noopener noreferrer">{open} ↗</a></p>
      </div>
    </div>
  );
}
