// When a card is a loose 3D block and when it is a flat message on the phone's screen.
import { lerp, ss } from '@/components/nucleo/studio';

export interface DockInput {
  /** Scroll position in chapters: 0 is the first one, 1.5 is halfway from the second to the third. */
  s: number;
  /** The card's place in the list; later cards leave and land a little after. */
  i: number;
  /** Whether the card says something else in the next chapter. */
  changes: boolean;
  chapters: number;
}

/**
 * Every value follows the scroll alone, so going back undoes exactly what going forward did.
 * The turn always ends before the landing does: a card never swings through the glass.
 */
export function dock({ s, i, changes, chapters }: DockInput) {
  const from = Math.min(chapters - 2, Math.floor(s)), f = s - from, d = i * 0.035;
  if (from === 0) {
    return {
      from,
      /** 0 floating in the first chapter's spot, 1 over its place on the screen. */
      gather: ss(0.02 + d, 0.6 + d, f),
      /** Turn from one text to the next. */
      turn: ss(0.06 + d, 0.48 + d, f),
      /** 1 a thick block off the glass, 0 a flat message on it. */
      lift: 1 - ss(0.38 + d, 0.74 + d, f),
    };
  }
  if (!changes) return { from, gather: 1, turn: f, lift: 0 };
  return {
    from,
    gather: 1,
    turn: ss(0.28 + d, 0.68 + d, f),
    lift: ss(0.16 + d, 0.42 + d, f) * (1 - ss(0.56 + d, 0.82 + d, f)),
  };
}

/** Angle of the turn: edge-on halfway, when the text can change unseen. */
export const turnAngle = (turn: number) => (turn < 0.5 ? turn : turn - 1) * Math.PI;

/** Height of a card's slot on the screen, under the title that names the app. */
export const slotY = (i: number) => lerp(1.3, -1.94, i / 3);
