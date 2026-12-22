// Soléa · the loading screen. Nothing starts until every photo, font and the script are in: the sun rises over
// a small horizon as the real downloads finish, then the screen lifts away and the hero's intro plays.
// If something stalls for 12 seconds, the page opens anyway and says the photos are still coming.
import { gsap } from 'gsap';
import { $, $$, reduce, toast } from './ui';

const LIMIT = 12000;

export function loader(): Promise<void> {
  const root = document.documentElement;
  const ld = $('#ld');
  if (!ld || !root.classList.contains('ldjs')) return Promise.resolve();
  (window as unknown as { __ld: boolean }).__ld = true;
  const sun = $('.hzn', ld), num = $('#ldp');
  const t0 = performance.now();

  // ask for every photo now, including the lazy ones and the dusk photo the hero swaps in
  document.querySelector('.pic-dusk')?.classList.add('on');
  const imgs = $$<HTMLImageElement>('img');
  imgs.forEach((im) => { im.loading = 'eager'; });
  const jobs: Promise<unknown>[] = [
    ...imgs.map((im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }))),
    document.fonts.ready,
  ];
  const total = jobs.length + 1; // + the script, which is already here
  let done = 1;
  const shown = { p: 0 };
  const paint = () => {
    sun.style.setProperty('--p', String(shown.p));
    num.textContent = `${Math.round(shown.p * 100)}%`;
  };
  const ease = (p: number) => gsap.to(shown, { p, duration: reduce ? 0 : 0.45, ease: 'power2.out', overwrite: true, onUpdate: paint });
  jobs.forEach((j) => j.then(() => { done += 1; ease(done / total); }));
  ease(done / total);

  const all = Promise.all(jobs).then(() => 'ok' as const);
  const late = new Promise<'late'>((r) => setTimeout(() => r('late'), LIMIT));

  return Promise.race([all, late]).then(async (how) => {
    // keep the screen up long enough to read (no flash on a warm cache)
    const wait = Math.max(0, (reduce ? 0 : 700) - (performance.now() - t0));
    await new Promise((r) => setTimeout(r, wait));
    await new Promise<void>((r) => {
      gsap.timeline({ onComplete: r })
        .to(shown, { p: 1, duration: reduce ? 0 : 0.5, ease: 'power2.out', overwrite: true, onUpdate: paint });
    });
    if (how === 'late') {
      toast('Still loading photos. They’ll appear as they arrive.');
    }
    ld.style.pointerEvents = 'none';
    ld.classList.add('go');
    root.classList.remove('ldjs');
    const out = () => ld.remove();
    if (reduce) out();
    else gsap.to(ld, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'power4.inOut', onComplete: out });
  });
}
