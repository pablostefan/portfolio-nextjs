'use client';

import { useEffect } from 'react';
import { scrollState } from './scroll';

/**
 * Turns page scroll into the chapter position read by the 3D engine,
 * reveals chapter text, drives the side index and the progress rule,
 * and tells the engine when a solid section hides the stage.
 */
export function ScrollShell() {
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    scrollState.reduced = motion.matches;
    const onMotion = () => { scrollState.reduced = motion.matches; };
    motion.addEventListener('change', onMotion);

    const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
    const solids = [...document.querySelectorAll<HTMLElement>('[data-solid]')];
    const index = [...document.querySelectorAll<HTMLElement>('[data-index-item]')];
    const indexTargets = index.map((li) => {
      const id = li.dataset.indexItem;
      return id ? document.getElementById(id) : null;
    });
    const bar = document.querySelector<HTMLElement>('[data-progress]');
    const last = chapters.length - 1;
    let shownIndex = -1;

    const update = () => {
      const mid = innerHeight * 0.5;
      let s = 0;
      chapters.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.top > mid) return;
        // A pinned chapter plays its whole step while it holds still; the next one takes over from there.
        if (el.dataset.pin) s = i + clamp(-r.top / (r.height - innerHeight));
        else s = Math.max(s, i + Math.min(1, (mid - r.top) / r.height) - 0.5);
      });
      // Ease into the last chapter as the page bottoms out, so it always reaches it.
      const maxY = document.documentElement.scrollHeight - innerHeight;
      const tail = clamp((scrollY - (maxY - innerHeight * 0.6)) / (innerHeight * 0.6));
      s += (last - s) * tail * tail;
      scrollState.s = clamp(s, 0, last);
      scrollState.covered = solids.some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 0 && r.bottom >= innerHeight;
      });

      let activeIndex = 0;
      const refY = innerHeight * 0.42;
      indexTargets.forEach((target, i) => {
        if (!target) return;
        if (target.getBoundingClientRect().top <= refY) activeIndex = i;
      });
      if (maxY > 0 && scrollY >= maxY - 24) activeIndex = index.length - 1;

      if (activeIndex !== shownIndex) index.forEach((li, i) => {
        const isActive = i === activeIndex;
        li.classList.toggle('on', isActive);
        const link = li.querySelector('a');
        if (link) {
          if (isActive) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      });
      shownIndex = activeIndex;
      if (bar) bar.style.transform = `scaleY(${maxY > 0 ? scrollY / maxY : 0})`;
    };
    // Browsers fire scroll and resize once per frame, right before the animation callbacks. Updating
    // here, and not in another callback, lets the 3D engine draw this frame's scroll position.
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();

    const io = new IntersectionObserver(
      // Reveal once: replaying titles on every pass read as the page restarting.
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (e.target.closest('.ch') ?? e.target).classList.add('in');
        io.unobserve(e.target);
      }),
      // Ratio thresholds never fire for blocks taller than the screen (the Work list is ~5 screens),
      // so reveal when the top enters the lower part of the viewport instead.
      { threshold: 0, rootMargin: '0px 0px -18% 0px' },
    );
    // Watch the words, not the section around them: sections start with a lot of empty space, so
    // titles used to finish rising before they were on screen.
    const reveals = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].map((el) => (el.matches('.ch') ? el.querySelector('.copy') ?? el : el));
    // Coming from the other page through a view transition, the opening title is already on screen.
    if ('onpagereveal' in window && document.referrer.startsWith(location.origin)) {
      reveals.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.closest('.ch')?.classList.add('in'); });
    }
    reveals.push(...document.querySelectorAll<HTMLElement>('.sec'));
    reveals.forEach((el) => io.observe(el));
    // Cards, rows and quotes appear one by one as each reaches the viewport (small targets, so a plain ratio works).
    const itemIo = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.classList.add('in');
        itemIo.unobserve(el);
        // A swipeable strip (apps on phones) reveals together, so nothing pops in while the finger drags it.
        if (el.dataset.strip) el.parentElement?.querySelectorAll('.rv').forEach((s) => { s.classList.add('in'); itemIo.unobserve(s); });
      }),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );
    document.querySelectorAll<HTMLElement>('.apps > li, .work > li, .career > li, .issuers > li, .rows > li, .quotes > figure, .quotes figure, .highlights > *').forEach((el, i, all) => {
      const sibs = el.parentElement ? Array.from(el.parentElement.children) : [];
      el.style.setProperty('--i', String(Math.max(0, sibs.indexOf(el)) % 3));
      el.classList.add('rv');
      const strip = el.parentElement && /auto|scroll/.test(getComputedStyle(el.parentElement).overflowX);
      if (strip && sibs.indexOf(el) > 0) return; // the first card of a strip speaks for all of them
      if (strip) el.dataset.strip = '1';
      itemIo.observe(el);
    });
    document.documentElement.classList.add('js');

    return () => {
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      motion.removeEventListener('change', onMotion);
      io.disconnect();
      itemIo.disconnect();
    };
  }, []);

  return null;
}

function clamp(v: number, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}
