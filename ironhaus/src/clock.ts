// The round clock: the one object on the stage. On the poster it counts down 3:00 in real time. Past the poster it docks in
// the corner and becomes the page's progress: each section is a round, and the clock runs that round down from 3:00 as you
// scroll through it. When a new round starts the bell rings: the red lamp flashes, the clock jolts, the round's title slams
// in with a speed blur and a hard stop (no screen flash: Ian, 20 Dec 2026).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reduced, words } from './util';

gsap.registerPlugin(ScrollTrigger);

const P: Record<string, string> = { a: '10,4 50,4 44,12 16,12', b: '52,6 52,46 46,42 46,14', c: '52,54 52,94 46,86 46,58', d: '10,96 50,96 44,88 16,88', e: '8,54 14,58 14,86 8,94', f: '8,6 14,14 14,42 8,46', g: '10,50 16,45 44,45 50,50 44,55 16,55' };
const D = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const last: Record<string, number> = {};
function digit(id: string, n: number) {
  if (last[id] === n) return; last[id] = n;
  $('#' + id).innerHTML = Object.entries(P).map(([k, p]) => `<polygon class="seg${D[n].includes(k) ? ' on' : ''}" points="${p}"/>`).join('');
}
function show(round: number, secs: number) {
  const s = Math.max(0, Math.min(180, Math.round(secs)));
  digit('dR', round % 10); digit('dM', Math.floor(s / 60)); digit('dS1', Math.floor((s % 60) / 10)); digit('dS2', s % 10);
}

export function initClock() {
  const clock = $('#clock'), lamp = $('#lampR'), capR = $('#capR'), capN = $('#capN');
  let round = 1, live = 180, liveT = 0;
  show(1, 180);

  const bell = (el?: HTMLElement) => {
    if (reduced) return;
    const tl = gsap.timeline();
    [0, 0.2, 0.4].forEach((t) => tl.call(() => lamp.classList.add('on'), [], t).call(() => lamp.classList.remove('on'), [], t + 0.1));
    tl.fromTo(clock, { rotation: -4 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1.4,.25)' }, 0);
    if (el) {
      const w = words(el);
      tl.fromTo(w, { x: (i: number) => (i % 2 ? 260 : -260), scaleX: 1.5, scaleY: 0.75, opacity: 0, filter: 'blur(8px)' }, { x: 0, scaleX: 1, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: 0.24, stagger: 0.12, ease: 'power4.in', clearProps: 'filter' }, 0)
        .fromTo(w, { scaleX: 1.06, scaleY: 0.94 }, { scaleX: 1, scaleY: 1, duration: 0.4, stagger: 0.12, ease: 'elastic.out(1.1,.35)', transformOrigin: '0% 100%' }, 0.24);
    }
  };

  // the poster's live countdown, from the moment the bell rings on load
  const tick = () => { if (round === 1) { live = live > 0 ? live - 1 : 180; show(1, live); } };
  const start = () => { clearInterval(liveT); liveT = window.setInterval(tick, 1000); };

  // dock in the corner once the poster has gone by
  const hero = $('#hero');
  const dock = () => {
    const on = hero.getBoundingClientRect().bottom < innerHeight * 0.3;
    if (on === clock.classList.contains('dock')) return;
    clock.classList.toggle('dock', on);
    gsap.set(clock, { scale: size() });
    if (!reduced) gsap.fromTo(clock, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
  };
  // its size: full on the poster, small when docked (smaller still on phones); set by GSAP so the tweens keep it
  const size = () => { const stk = document.body.classList.contains('stk'), d = clock.classList.contains('dock'); return d ? (stk ? 0.5 : 0.62) : stk ? 0.52 : 1; };
  addEventListener('resize', () => gsap.set(clock, { scale: size() }));
  requestAnimationFrame(() => gsap.set(clock, { scale: size() }));
  addEventListener('scroll', dock, { passive: true }); dock();

  // each round runs the clock down as you scroll through it
  $$<HTMLElement>('[data-round]').forEach((sec) => {
    const r = +(sec.dataset.round as string);
    const head = $<HTMLElement>('[data-slam]', sec);
    if (head && !reduced) gsap.set(words(head), { opacity: 0 });
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (st) => {
        if (!st.isActive) return;
        if (r !== round) {
          round = r; capR.textContent = String(Math.min(r, 5)); capN.textContent = sec.dataset.name as string;
          if (r > 1) bell(head && !head.dataset.done ? head : undefined);
          if (head) head.dataset.done = '1';
        }
      },
    });
    // the countdown: 3:00 as the round reaches the top of the screen, 0:00 as it ends
    ScrollTrigger.create({
      trigger: sec, start: 'top 12%', end: 'bottom bottom',
      onUpdate: (st) => { if (r > 1 && r === round) show(Math.min(r, 5), r === 6 ? 0 : 180 * (1 - st.progress)); },
    });
  });
  // smaller titles inside a round (the feed) slam in on their own
  $$<HTMLElement>('[data-slam]').filter((h) => !h.closest('.rh')).forEach((h) => {
    if (reduced) return;
    gsap.set(words(h), { opacity: 0 });
    ScrollTrigger.create({ trigger: h, start: 'top 80%', onEnter: () => { if (h.dataset.done) return; h.dataset.done = '1';
      gsap.fromTo(words(h), { y: 60, opacity: 0, scaleY: 1.3 }, { y: 0, opacity: 1, scaleY: 1, duration: 0.4, stagger: 0.07, ease: 'back.out(2)' });
    } });
  });
  return start;
}
