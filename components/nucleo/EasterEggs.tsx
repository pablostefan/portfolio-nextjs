'use client';

import { useEffect } from 'react';
import { impulses } from './scroll';

interface EasterEggsProps {
  consoleMessage: string;
  konami: boolean;
  splash: boolean;
  goldenHour: boolean;
}

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/**
 * - a note for developers in the console
 * - clicking empty space knocks the pieces loose for a moment
 * - the Konami code sends the phone into a spin
 * - on repeating times (11:11, 22:22) the orange accent turns gold, like the GTA VI HUD watch face
 */
export function EasterEggs({ consoleMessage, konami, splash, goldenHour }: EasterEggsProps) {
  useEffect(() => {
    // eslint-disable-next-line no-console -- intentional easter egg for developers
    console.info(`%c${consoleMessage}`, 'font:italic 16px serif;padding:8px 0');

    // click, not pointerdown: on phones every scroll starts with a pointerdown.
    const onDown = (e: MouseEvent) => {
      if (!splash) return;
      if ((e.target as HTMLElement).closest('a,button,input,textarea,summary,[data-solid]')) return;
      impulses.splash = 1;
    };
    let pos = 0;
    const onKey = (e: KeyboardEvent) => {
      if (!konami) return;
      pos = e.key === KONAMI[pos] ? pos + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (pos === KONAMI.length) { impulses.frenzy = 1; pos = 0; }
    };
    const checkGold = () => {
      if (!goldenHour) return;
      const d = new Date();
      document.documentElement.dataset.gold = d.getHours() === d.getMinutes() ? '1' : '0';
    };
    addEventListener('click', onDown);
    addEventListener('keydown', onKey);
    checkGold();
    const timer = setInterval(checkGold, 15000);
    return () => {
      removeEventListener('click', onDown);
      removeEventListener('keydown', onKey);
      clearInterval(timer);
    };
  }, [consoleMessage, konami, splash, goldenHour]);

  return null;
}
