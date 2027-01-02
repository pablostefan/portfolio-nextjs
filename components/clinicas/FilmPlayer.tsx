'use client';

import { useEffect, useState } from 'react';

interface FilmPlayerProps {
  pause: string;
  play: string;
}

/** Plays the page's silent films only while they are on screen, and lets the visitor stop them all. */
export function FilmPlayer({ pause, play }: FilmPlayerProps) {
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    if (stopped || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const films = [...document.querySelectorAll<HTMLVideoElement>('video[data-film]')];
    const onPlaying = (e: Event) => (e.currentTarget as HTMLVideoElement).classList.add('on');
    const io = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      const film = target as HTMLVideoElement;
      if (!isIntersecting) { film.pause(); return; }
      film.muted = true; // React does not write the attribute, and phones only autoplay muted films.
      film.play().catch(() => {}); // Low-power mode refuses autoplay: the still picture stays.
    }), { threshold: 0.15 });
    films.forEach((film) => { film.addEventListener('playing', onPlaying); io.observe(film); });
    return () => {
      io.disconnect();
      films.forEach((film) => { film.removeEventListener('playing', onPlaying); film.pause(); });
    };
  }, [stopped]);

  return (
    <button className="film-toggle mono" type="button" onClick={() => setStopped(!stopped)}>
      {stopped ? play : pause}
    </button>
  );
}
