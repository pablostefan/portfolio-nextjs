'use client';

import { useEffect, useRef } from 'react';
import type { EngineConfig } from './engine';

interface StageProps {
  config: EngineConfig;
}

/**
 * Fixed full-screen WebGL canvas with the chrome drop. Falls back to the plain background without WebGL.
 * Phones drop the WebGL context under memory pressure (backgrounded tab, low memory); the drop is
 * rebuilt when the context comes back instead of leaving an empty canvas.
 */
export function Stage({ config }: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(config);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cfg = JSON.parse(key) as EngineConfig;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return;

    const start = () =>
      import('./engine')
        .then(({ startEngine }) => {
          if (cancelled) return;
          dispose = startEngine(canvas, cfg);
          canvas.dataset.ready = '1';
        })
        .catch(() => { /* keep the static background */ });

    const onLost = (e: Event) => {
      e.preventDefault();
      dispose?.();
      dispose = undefined;
    };
    const onRestored = () => { if (!dispose) start(); };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    start();

    return () => {
      cancelled = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      dispose?.();
    };
  }, [key]);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
