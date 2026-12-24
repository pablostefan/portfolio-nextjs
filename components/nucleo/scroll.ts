/**
 * Shared scroll state for the Cromo page.
 * `s` runs from 0 (first chapter) to chapters-1 (last chapter) and is written by
 * ScrollShell and read every frame by the 3D engine.
 */
export const scrollState = {
  s: 0,
  /** true while a solid content block covers the stage, so the engine can pause */
  covered: false,
  reduced: false,
};

/**
 * Critically damped spring towards the scroll position. Unlike a plain ease-out, its speed never
 * jumps, so mouse-wheel notches and trackpad flicks reach the scene as one continuous movement.
 */
export function createScrollSpring(rate = 11) {
  let x = scrollState.s, v = 0;
  return (dt: number) => {
    const target = scrollState.s;
    if (scrollState.reduced) { x = target; v = 0; return x; }
    const d = x - target, k = v + rate * d, e = Math.exp(-rate * dt);
    x = target + (d + k * dt) * e;
    v = (v - rate * k * dt) * e;
    return x;
  };
}

/**
 * Seconds since the previous frame, from the frame's own timestamp. Reading a clock inside the
 * callback adds a few ms of noise per frame, which shows as micro-stutter.
 */
export function createFrameClock() {
  let last = -1, elapsed = 0;
  return (now: number) => {
    const dt = last < 0 ? 0 : Math.min(Math.max(0, now - last) / 1000, 0.1);
    last = now;
    elapsed += dt;
    return { dt, elapsed };
  };
}

/**
 * Device pixel ratio capped by total pixels: a big external monitor at 2x would ask for up to
 * 15 million pixels per frame, about three times what a full-screen laptop draws.
 */
export function pixelRatioFor(width: number, height: number, small: boolean) {
  const MAX_PIXELS = 5.2e6;
  return Math.min(devicePixelRatio, small ? 1.5 : 2, Math.max(1, Math.sqrt(MAX_PIXELS / (width * height))));
}

/** Small impulses (clicks, Konami) that shake the scene; decays in the engine. */
export const impulses = { splash: 0, frenzy: 0 };
