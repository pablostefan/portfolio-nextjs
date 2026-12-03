// Scroll → capítulo contínuo (0..n-1), revelação de texto e índice lateral.
export const scrollState = { s: 0, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('snap') };

const secs = [...document.querySelectorAll('section.ch')];
const idx = [...document.querySelectorAll('.index li')];
const bar = document.querySelector('.progress i');

function update() {
  const mid = innerHeight * .5;
  let s = 0;
  secs.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    if (r.top <= mid) s = i + Math.min(1, (mid - r.top) / r.height) - .5;
  });
  const maxY = document.documentElement.scrollHeight - innerHeight;
  const tail = Math.min(1, Math.max(0, (scrollY - (maxY - innerHeight * .6)) / (innerHeight * .6)));
  s = s + (secs.length - 1 - s) * tail * tail;
  scrollState.s = Math.max(0, Math.min(secs.length - 1, s));
  const active = Math.round(scrollState.s);
  idx.forEach((li, i) => li.classList.toggle('on', i === active));
  if (bar) bar.style.transform = `scaleY(${scrollY / (document.documentElement.scrollHeight - innerHeight || 1)})`;
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
update();

const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: .35 });
secs.forEach(s => io.observe(s));
idx.forEach((li, i) => li.addEventListener('click', () => secs[i].scrollIntoView({ behavior: 'smooth' })));
