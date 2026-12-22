// Suds (concept): page script. Hero (hero.ts), the four cycles (sections.ts), and here: the control strip that follows the
// cycle you are in, the menu knob, big cycle names dropping in, porthole photos turning in, offline and slow-network notices.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reduced, letters } from './util';
import { initHero } from './hero';
import { initWash, initDry, initFold, initDoor } from './sections';

gsap.registerPlugin(ScrollTrigger);
if (reduced) document.documentElement.classList.add('rm');

initHero(); initWash(); initDry(); initFold(); initDoor();

/* ---- the strip follows the cycle: tabs light up, the LCD shows the cycle, dark over dark sections ---- */
const strip = $('#strip'), lcd = $('#lcd'), tabs = $$<HTMLAnchorElement>('#cyc a'), kn = $('.mk .kn'), mkL = $('#mkL');
const LCD = ['<span>CYCLE <b>01 WASH</b></span><span>40° · <b>PRICES</b></span>', '<span>CYCLE <b>02 DRY</b></span><span><b>HOW IT WORKS</b></span>', '<span>CYCLE <b>03 FOLD</b></span><span>BOOK <b>A PICK-UP</b></span>', '<span>CYCLE <b>04 DOOR</b></span><span><b>TRACK</b> · FAQ</span>'];
const HOME = lcd.innerHTML, NAMES = ['Wash', 'Dry', 'Fold', 'Door'];
let cur = -2;
const setCycle = (i: number) => {
  if (i === cur) return; cur = i;
  tabs.forEach((t, k) => t.classList.toggle('on', k === i));
  lcd.innerHTML = i < 0 ? HOME : LCD[i];
  kn.style.setProperty('--r', `${i < 0 ? -60 : -60 + (i + 1) * 30}deg`);
  mkL.textContent = i < 0 ? 'Menu' : NAMES[i];
};
const secs = $$('[data-cycle]');
const onScroll = () => {
  const y = innerHeight * 0.4;
  let i = -1;
  secs.forEach((s, k) => { const r = s.getBoundingClientRect(); if (r.top < y && r.bottom > y) i = k; });
  setCycle(i);
  const dark = (i === 0 || i === 3) || ($('footer').getBoundingClientRect().top < 40);
  strip.classList.toggle('dkh', dark);
  strip.classList.toggle('on', scrollY > 10);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---- menu knob (phone) ---- */
const mk = $('#mk'), mnav = $('#mnav');
const setMenu = (o: boolean) => {
  mnav.classList.toggle('on', o); mk.setAttribute('aria-expanded', String(o)); mk.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  document.documentElement.style.overflow = o ? 'hidden' : '';
  if (o && !reduced) gsap.from($$('a', mnav), { x: -40, opacity: 0, rotation: -4, duration: 0.6, stagger: 0.06, ease: 'back.out(2)' });
};
mk.onclick = () => setMenu(mk.getAttribute('aria-expanded') !== 'true');
$$('a', mnav).forEach((a) => (a.onclick = () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---- reveals ---- */
if (!reduced) {
  // each cycle's big name drops in like the hero's letters, smaller toss
  $$('[data-drop]').forEach((h) => {
    const ch = letters(h);
    // every letter is hidden by its own inline style from the start (gsap.set, which no ScrollTrigger refresh undoes), and only
    // the drop itself (a plain .to) makes it visible, letter by letter: nothing shows before its animation (Ian, 20 Dec 2026)
    gsap.set(ch, { y: -120, rotation: () => gsap.utils.random(-90, 90), opacity: 0 });
    gsap.to(ch, { y: 0, rotation: 0, opacity: 1, duration: 0.9, ease: 'bounce.out', stagger: { each: 0.06, from: 'random' }, scrollTrigger: { trigger: h, start: 'top 92%', once: true } });
  });
  $$('[data-up]').forEach((el) => gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
  // porthole photos turn in like a drum settling
  $$('.port .gl img').forEach((img, i) => gsap.fromTo(img, { rotation: -120 - i * 20, scale: 1.25 }, { rotation: 0, scale: 1, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: img, start: 'top 90%' } }));
} else {
  $$('[data-up]').forEach((el) => { el.style.opacity = '1'; el.style.transform = 'none'; });
}

/* ---- offline and slow network ---- */
{
  const n = $('#netw'); let hide = 0;
  const say = (t: string, ms = 0) => { n.textContent = t; n.classList.add('on'); clearTimeout(hide); if (ms) hide = window.setTimeout(() => n.classList.remove('on'), ms); };
  addEventListener('offline', () => say("You're offline · what you type is kept"));
  addEventListener('online', () => say('Back online', 2200));
  if (!navigator.onLine) say("You're offline · what you type is kept");
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
  if (conn?.effectiveType && /2g/.test(conn.effectiveType)) say('Slow connection · photos are still loading', 4200);
  else setTimeout(() => { if (document.readyState !== 'complete') say('Slow connection · photos are still loading', 4200); }, 3500);
}
