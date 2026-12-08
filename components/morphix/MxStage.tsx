'use client';

import { useEffect, useRef } from 'react';
import type { MxConfig } from './engine';

interface MxStageProps {
  config: MxConfig;
}

/** Fixed full-screen canvas with the Morphix scene; rebuilt if the browser drops the WebGL context. */
export function MxStage({ config }: MxStageProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(config);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const cfg = JSON.parse(key) as MxConfig;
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
        .catch(() => { /* keep the plain background */ });

    const onLost = (e: Event) => { e.preventDefault(); dispose?.(); dispose = undefined; };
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
