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

/** Small impulses (clicks, Konami) that make the drop wobble; decays in the engine. */
export const impulses = { splash: 0, frenzy: 0 };
