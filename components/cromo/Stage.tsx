'use client';

import { useEffect, useRef } from 'react';
import type { EngineConfig } from './engine';

interface StageProps {
  config: EngineConfig;
}

/** Fixed full-screen WebGL canvas with the chrome drop. Falls back to the plain background without WebGL. */
export function Stage({ config }: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return;
    import('./engine')
      .then(({ startEngine }) => {
        if (cancelled) return;
        dispose = startEngine(canvas, config);
        canvas.dataset.ready = '1';
      })
      .catch(() => { /* keep the static background */ });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [config]);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
