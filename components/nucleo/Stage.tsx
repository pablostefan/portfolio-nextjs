'use client';

import { useEffect, useRef } from 'react';
import type { SceneConfig } from './engine';

interface StageProps {
  config: SceneConfig;
}

/**
 * Fixed full-screen WebGL canvas with the Núcleo scene. Falls back to the plain background without WebGL.
 * Phones drop the WebGL context under memory pressure (backgrounded tab, low memory); the scene is
 * rebuilt when the context comes back instead of leaving an empty canvas.
 */
export function Stage({ config }: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(config);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cfg = JSON.parse(key) as SceneConfig;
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
    // Build the scene once the browser is idle, so text paints and taps respond first.
    const idle = 'requestIdleCallback' in window;
    const pending = idle ? requestIdleCallback(() => start(), { timeout: 800 }) : window.setTimeout(start, 200);

    return () => {
      cancelled = true;
      if (idle) cancelIdleCallback(pending);
      else clearTimeout(pending);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      dispose?.();
    };
  }, [key]);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
