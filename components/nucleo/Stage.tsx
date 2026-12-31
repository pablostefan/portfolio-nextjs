'use client';

import { useEffect, useRef, type RefObject } from 'react';
import type { SceneConfig } from './engine';

type Start = (canvas: HTMLCanvasElement) => () => void;

/**
 * Mounts a WebGL engine on the returned canvas. Without WebGL the plain background stays.
 * Phones drop the WebGL context under memory pressure (backgrounded tab, low memory); the scene is
 * rebuilt when the context comes back instead of leaving an empty canvas.
 * `load` imports the engine lazily; the scene restarts when `key` changes.
 */
export function useEngine(load: () => Promise<Start>, key: string): RefObject<HTMLCanvasElement | null> {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2') && !probe.getContext('webgl')) return;

    const start = () =>
      load()
        .then((run) => {
          if (cancelled) return;
          dispose = run(canvas);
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
    // `load` is a fresh closure on every render; `key` says when the scene really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return ref;
}

interface StageProps {
  config: SceneConfig;
}

/** Fixed full-screen canvas with the Núcleo scene. */
export function Stage({ config }: StageProps) {
  const key = JSON.stringify(config);
  const ref = useEngine(async () => {
    const { startEngine } = await import('./engine');
    return (canvas) => startEngine(canvas, JSON.parse(key) as SceneConfig);
  }, key);

  return <canvas ref={ref} className="stage" aria-hidden="true" />;
}
