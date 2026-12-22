// Ironhaus (concept): "Twelve rounds". Starts the poster, the round clock and the rounds; the top bar, the phone menu,
// reveals, the heavy-bag button press and the offline / slow-network notices.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, bagPress, reduced, toast } from './util';
import { initHero } from './hero';
import { initClock } from './clock';
import { initClasses, initFree, initPhotos, initReels } from './sections';

gsap.registerPlugin(ScrollTrigger);

const startClock = initClock();
initHero(startClock);
initPhotos();
initClasses();
initReels();
initFree();
bagPress(gsap);

/* ---- top bar: solid once you scroll, the round you are in is marked ---- */
const bar = $('#bar');
const solid = () => bar.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', solid, { passive: true }); solid();
$$<HTMLElement>('section[id]').forEach((s) => ScrollTrigger.create({
  trigger: s, start: 'top 50%', end: 'bottom 50%',
  onToggle: (st) => $$('#nav a').forEach((a) => a.classList.toggle('on', st.isActive && a.getAttribute('href') === '#' + s.id)),
}));

/* ---- phone menu: the poster drops down ---- */
const mk = $('#mk'), mnav = $('#mnav');
const menu = (on: boolean) => {
  mnav.classList.toggle('on', on); mk.setAttribute('aria-expanded', String(on)); mk.textContent = on ? 'Close' : 'Menu';
  if (on && !reduced) gsap.from($$('a', mnav), { y: -50, opacity: 0, duration: 0.45, stagger: 0.06, delay: 0.15, ease: 'back.out(1.8)' });
};
mk.addEventListener('click', () => menu(!mnav.classList.contains('on')));
$$('a', mnav).forEach((a) => a.addEventListener('click', () => menu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && mnav.classList.contains('on')) { menu(false); mk.focus(); } });

/* ---- reveals: bouts punch in from both corners, the rest rises ---- */
if (!reduced) {
  $$<HTMLElement>('.bout').forEach((b) => {
    gsap.set(b, { opacity: 1, y: 0 });
    gsap.timeline({ scrollTrigger: { trigger: b, start: 'top 82%', toggleActions: 'play none none none' } })
      .from($('.a', b), { x: -160, opacity: 0, duration: 0.3, ease: 'power4.in' }, 0)
      .from($('.b', b), { x: 160, opacity: 0, duration: 0.3, ease: 'power4.in' }, 0.08)
      .from($('.ph', b), { scale: 0.86, opacity: 0, duration: 0.3, ease: 'power3.out' }, 0)
      .fromTo($('.vs', b), { x: -8, rotation: -1 }, { x: 0, rotation: 0, duration: 0.5, ease: 'elastic.out(1.3,.3)' }, 0.36)
      .from($('.vsb', b), { scale: 2.2, opacity: 0, duration: 0.25, ease: 'back.out(3)' }, 0.32);
  });
  $$<HTMLElement>('[data-up]').filter((e) => !e.classList.contains('bout')).forEach((el, i) => gsap.to(el, {
    opacity: 1, y: 0, duration: 0.6, delay: el.classList.contains('post') ? (i % 3) * 0.07 : 0, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' },
  }));
} else $$<HTMLElement>('[data-up]').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });

/* ---- demo-only links ---- */
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('[data-demo]') as HTMLElement | null;
  if (a) { e.preventDefault(); toast(a.dataset.demo as string); }
});

/* ---- offline and slow network ---- */
{
  const n = $('#netw'); let hide = 0;
  const say = (t: string, ms = 0) => { n.textContent = t; n.classList.add('on'); clearTimeout(hide); if (ms) hide = window.setTimeout(() => n.classList.toggle('on', false), ms); };
  addEventListener('offline', () => say("You're offline · what you type is kept"));
  addEventListener('online', () => say('Back online', 2200));
  if (!navigator.onLine) say("You're offline · what you type is kept");
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
  if (conn?.effectiveType && /2g/.test(conn.effectiveType)) say('Slow connection · photos are still loading', 4200);
  else setTimeout(() => { if (document.readyState !== 'complete') say('Slow connection · photos are still loading', 4200); }, 3500);
}
