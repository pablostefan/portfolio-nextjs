// What is written on the 3D pieces: card faces and phone screens, painted on 2D canvases.

export interface CardCopy {
  meta: string;
  text: string;
  tone: string;
  side?: number;
  qr?: boolean;
}

export interface SceneState {
  title: string;
  subtitle: string;
  cards: CardCopy[];
}

export interface Palette {
  bg: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  onaccent: string;
  font: string;
}

export const CARD = { w: 620, h: 210 };
export const SCREEN = { w: 592, h: 1252 };

/** Painted larger than its own units, so text stays crisp on dense screens. */
const SHARP = 1.5;

export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: v('--bg'), ink: v('--ink'), muted: v('--muted'), line: v('--line'),
    accent: v('--accent'), onaccent: v('--onaccent'),
    font: getComputedStyle(document.body).fontFamily,
  };
}

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w * SHARP;
  canvas.height = h * SHARP;
  const g = canvas.getContext('2d')!;
  g.scale(SHARP, SHARP);
  draw(g);
  return canvas;
}

/** Lines that fit `max` pixels with the current font. */
function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && g.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** A square of blocks that reads as a QR code, without encoding anything. */
function fakeQr(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const n = 9, cell = size / n;
  for (let i = 0; i < n * n; i++) {
    const cx = i % n, cy = Math.floor(i / n);
    const eye = (cx < 3 && (cy < 3 || cy > 5)) || (cx > 5 && cy < 3);
    const on = eye ? !((cx % 6 === 1) && (cy % 6 === 1)) : (i * 7 + cy * 3) % 5 < 2;
    if (on) g.fillRect(x + cx * cell, y + cy * cell, cell + 0.5, cell + 0.5);
  }
}

export function drawCard(card: CardCopy, p: Palette) {
  const { w, h } = CARD;
  const accent = card.tone === 'accent', free = card.tone === 'free';
  return paint(w, h, (g) => {
    g.beginPath();
    g.roundRect(3, 3, w - 6, h - 6, 34);
    g.fillStyle = accent ? p.accent : free ? p.bg : p.line;
    g.fill();
    if (free) { g.strokeStyle = p.muted; g.lineWidth = 3; g.setLineDash([14, 10]); g.stroke(); }
    const ink = accent ? p.onaccent : p.ink;
    g.textBaseline = 'alphabetic';
    g.font = `500 28px ${p.font}`;
    g.fillStyle = accent ? p.onaccent : p.muted;
    g.fillText(card.meta, 36, 56);
    if (card.tone === 'new') { g.fillStyle = p.accent; g.beginPath(); g.arc(w - 44, 46, 10, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = ink;
    g.font = `400 44px ${p.font}`;
    wrap(g, card.text, w - (card.qr ? 210 : 72)).slice(0, 2).forEach((line, i) => g.fillText(line, 36, 118 + i * 52));
    if (card.qr) fakeQr(g, w - 164, 60, 124);
  });
}

/** Light on the glass: a lift at the top, the accent's glow at the bottom and one soft glare. */
function paintGlass(g: CanvasRenderingContext2D, p: Palette) {
  const { w, h } = SCREEN;
  const wash = (color: string, x: number, y: number, r: number, alpha: number) => {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, color);
    fill.addColorStop(1, 'transparent');
    g.globalAlpha = alpha;
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
  };
  wash(p.line, w / 2, 0, h * 0.7, 1);
  wash(p.accent, w, h, h * 0.55, 0.16);
  g.globalAlpha = 0.035;
  g.fillStyle = p.ink;
  g.beginPath();
  g.moveTo(w * 0.55, 0);
  g.lineTo(w, 0);
  g.lineTo(w * 0.2, h);
  g.lineTo(0, h);
  g.lineTo(0, h * 0.75);
  g.fill();
  g.globalAlpha = 1;
}

export function drawScreen(state: SceneState, p: Palette) {
  const { w, h } = SCREEN;
  return paint(w, h, (g) => {
    g.beginPath();
    g.roundRect(0, 0, w, h, 70);
    g.fillStyle = p.bg;
    g.fill();
    g.clip();
    paintGlass(g, p);
    g.fillStyle = '#000';
    g.beginPath();
    g.roundRect(w / 2 - 76, 26, 152, 44, 22);
    g.fill();
    g.textAlign = 'center';
    g.fillStyle = p.ink;
    const clock = /^\d/.test(state.title);
    g.font = `300 ${clock ? 110 : 56}px ${p.font}`;
    g.fillText(state.title, w / 2, 175);
    g.fillStyle = p.muted;
    g.font = `400 30px ${p.font}`;
    g.fillText(state.subtitle, w / 2, 228);
    g.fillStyle = p.line;
    g.fillRect(w / 2 - 90, h - 36, 180, 8);
  });
}
