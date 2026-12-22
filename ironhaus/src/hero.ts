// Round 1, the poster. HIT HARDER. crosses the edge of the photo block (two copies of the headline, each clipped to its
// side). On phones and portrait tablets the photo goes on top and HARDER straddles its foot. On load, the bell: the clock's
// lamp flashes, the photo block drops in, HIT and HARDER. punch in one after the other (each word flies in with a speed blur
// and stops hard; only the headline jolts, like a punch landing on a bag), then the rest settles and the round clock starts. Scrolling away pushes the photo slowly.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reduced } from './util';

gsap.registerPlugin(ScrollTrigger);

const STK = matchMedia('(max-width:760px), (max-width:1100px) and (orientation:portrait)');

// The first screen is one organized card that always fits between the header and the CTRL bar. layout() measures and
// sets the sizes as CSS variables on #hero: --top0/--bot0 (the card's top and bottom), --F (headline size), --colW
// (the copy column), --blkL (the photo's left edge), --hlT (headline top); stacked: --phH, --subT, --totT.
const clamp = (a: number, v: number, b: number) => Math.max(a, Math.min(v, b));
export function layout() {
  const body = document.body, hero = $('#hero'), blk = $('#blk'), sub = $('#sub'), tot = $('#tot');
  const stk = STK.matches;
  body.classList.toggle('stk', stk);
  // The hero is 100svh tall, which stays put while mobile Safari's toolbars shrink and grow on scroll; innerHeight
  // doesn't, so sizing from it made the poster jump on iPad. Measure the hero itself instead.
  const W = innerWidth, H = Math.min(innerHeight, hero.offsetHeight) || innerHeight;
  const set = (k: string, v: number) => hero.style.setProperty(k, Math.round(v) + 'px');
  const side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--side')) || 32;
  const barB = $('#bar').getBoundingClientRect().bottom;
  const cdb = document.querySelector('.cdb');
  // the CTRL bar is fixed to the bottom of the screen: keep its gap from the bottom, not its position (which moves with the toolbar)
  const cdbGap = cdb ? Math.max(0, innerHeight - cdb.getBoundingClientRect().top) : 0;
  const floor = H - cdbGap - (stk ? 10 : 14);
  const top0 = barB + (stk ? 10 : clamp(12, H * 0.022, 24));
  set('--top0', top0); set('--bot0', hero.offsetHeight - floor);
  const hl = $('.hl.off-blk');
  if (!stk) {
    const F = Math.min(clamp(110, W * 0.156, 250), (floor - top0 - 210) / 1.84);
    const colW = F * 2.05;
    set('--F', F); set('--colW', colW); set('--blkL', side + colW + clamp(20, W * 0.026, 40));
    const subTop = sub.getBoundingClientRect().top + scrollY - hero.offsetTop;
    set('--hlT', subTop - hl.offsetHeight - clamp(10, H * 0.02, 22));
  } else {
    const F = Math.min(W * 0.29, H * 0.2), g = clamp(10, H * 0.016, 18);
    set('--F', F);
    const hlH = hl.offsetHeight, subH = sub.offsetHeight, totH = tot.offsetHeight;
    const phH = Math.max(120, floor - top0 - hlH * 0.26 - g * 0.6 - subH - g - totH);
    const hlT = top0 + phH - hlH * 0.74;
    set('--phH', phH); set('--hlT', hlT); set('--subT', hlT + hlH + g * 0.6); set('--totT', hlT + hlH + g * 0.6 + subH + g);
  }
  // where the photo's edge cuts the headline (two copies, each clipped to its side)
  const b = blk.getBoundingClientRect(), h = hl.getBoundingClientRect();
  $$('.hl').forEach((e) => {
    e.style.setProperty('--cut', b.left - h.left + 'px');
    e.style.setProperty('--cutB', h.bottom - b.bottom + 'px');
    e.style.setProperty('--cutT', b.bottom - h.top + 'px');
  });
}

export function initHero(start: () => void) {
  layout();
  // Re-lay out only for a real size change (rotation, window resize), not when the browser's toolbar slides on scroll.
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) return;
    lastW = innerWidth; lastH = innerHeight;
    layout(); ScrollTrigger.refresh();
  });
  const today = new Date().getDay();
  $('#today').textContent = today === 0 || today === 6 ? '7 AM – 8 PM' : '5 AM – 11 PM';

  const root = document.documentElement;
  const ready = () => root.classList.toggle('pre', false);
  if (reduced) { ready(); start(); return; }

  const play = () => {
    ready(); layout();
    const W = $$('.off-blk .w'), W2 = $$('.on-blk .w');
    const tl = gsap.timeline({ delay: 0.15 });
    const lamp = $('#lampR');
    [0, 0.24].forEach((t) => tl.call(() => lamp.classList.add('on'), [], t).call(() => lamp.classList.remove('on'), [], t + 0.12));
    tl.from('#clock', { y: -30, opacity: 0, duration: 0.4, ease: 'back.out(2)' }, 0)
      .from('#blk', { clipPath: 'inset(0 0 100% 0)', duration: 0.55, ease: 'power4.inOut' }, 0.1)
      .from('#blk img', { scale: 1.25, duration: 1.2, ease: 'power3.out' }, 0.1);
    [0, 1].forEach((i) => {
      const at = 0.55 + i * 0.42, fx = i ? 140 : -140;
      tl.fromTo([W[i], W2[i]], { x: fx * 4, scaleX: 1.6, scaleY: 0.7, opacity: 0, filter: 'blur(10px)' }, { x: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: 0.22, ease: 'power4.in', clearProps: 'filter' }, at)
        .fromTo('.hl', { x: i ? 6 : -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1.2,.3)', clearProps: 'transform' }, at + 0.22)
        .fromTo([W[i], W2[i]], { scaleX: 1.08, scaleY: 0.92 }, { scaleX: 1, scaleY: 1, duration: 0.35, ease: 'elastic.out(1.1,.35)', transformOrigin: '0% 100%' }, at + 0.22);
    });
    tl.from('#bar', { opacity: 0, y: -10, duration: 0.4 }, 1.4)
      .from('.sub h2', { y: 30, opacity: 0, duration: 0.4, ease: 'power3.out' }, 1.5)
      .from('.sub p', { y: 20, opacity: 0, duration: 0.4 }, 1.6)
      .from('.tot', { opacity: 0, duration: 0.2 }, 1.65)
      .from('.tot div', { y: 40, opacity: 0, stagger: 0.06, duration: 0.35, ease: 'power3.out' }, 1.7)
      .from('#pline', { opacity: 0, y: -8, duration: 0.35 }, 1.5)
      .from('.sub .tp', { scaleX: 0, transformOrigin: '0% 50%', stagger: 0.15, duration: 0.35, ease: 'power2.out' }, 1.8)
      .from('.blk .fine', { opacity: 0, duration: 0.4 }, 2)
      .add(start, 2.2);
    $$('.tot b[data-n]').forEach((b, i) => {
      const n = { v: 0 }, to = Number(b.dataset.n);
      tl.to(n, { v: to, duration: 0.7, ease: 'power2.out', onUpdate: () => { b.textContent = String(Math.round(n.v)); } }, 1.75 + i * 0.06);
    });
  };
  const img = $<HTMLImageElement>('#blk img');
  let started = false;
  const go = () => { if (!started) { started = true; play(); } };
  Promise.all([document.fonts.ready, img.decode().catch(() => undefined)]).then(() => requestAnimationFrame(go));
  setTimeout(go, 2500);

  // leaving the poster: the photo drifts up inside its block
  gsap.to('#blk img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
}
