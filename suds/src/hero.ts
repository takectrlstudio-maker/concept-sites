// The hero. On load, "tumble dry": the drum spins up, the letters of CLEAN BY SIX. are tossed out of the door one by one and
// fall onto their places (each squashes a little as it lands), the orange full stop drops last like a button, the drum rocks
// to a stop and the rest settles in. Scrolling is a plain page scroll (Ian, 20 Dec 2026: no zoom into the washer); only the drum turns a little with it.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reduced } from './util';

gsap.registerPlugin(ScrollTrigger);

// On phones the door fills whatever height is left in its grid row (read from the grid itself), as a true circle:
// width and height are both set, never left to aspect-ratio (iPad Safari stretched it into an oval, 20 Dec 2026).
const PHONE = matchMedia('(max-width:760px)');
function fitDoor(door: HTMLElement) {
  door.style.removeProperty('--D');
  if (!PHONE.matches) return;
  const rows = getComputedStyle($('#face')).gridTemplateRows.split(' ').map(parseFloat);
  const row = rows[2];
  if (row > 40) door.style.setProperty('--D', Math.floor(Math.min(innerWidth * 0.76, row)) + 'px');
}

export function initHero() {
  const h = $('#h'), door = $('#wdoor'), spin = $('#spin');
  fitDoor(door);
  addEventListener('resize', () => fitDoor(door));
  // letters
  $$('span', h).forEach((s) => { s.innerHTML = [...(s.textContent || '')].map((c) => `<b class="ch">${c}</b>`).join(''); });
  const ch = $$('.ch', h), dot = ch[ch.length - 1], body = ch.slice(0, -1);

  const settle = () => document.body.classList.remove('pre');
  if (reduced) { settle(); return; }

  const play = () => {
    settle();
    const d = door.getBoundingClientRect();
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from(door, { opacity: 0, scale: 0.94, duration: 0.5, ease: 'power3.out' }, 0)
      .fromTo(spin, { rotation: 0 }, { rotation: 720, duration: 2.1, ease: 'power2.out' }, 0)
      .to(spin, { rotation: 700, duration: 0.35, ease: 'sine.inOut' }, 2.1)
      .to(spin, { rotation: 705, duration: 0.3, ease: 'sine.inOut' }, 2.45);
    const order = body.map((_, i) => i).sort(() => Math.random() - 0.5);
    order.forEach((i, k) => {
      const el = body[i], r = el.getBoundingClientRect();
      const fx = d.left + d.width * (0.3 + Math.random() * 0.4) - (r.left + r.width / 2), fy = d.top + d.height * 0.5 - (r.top + r.height / 2);
      const t = 0.05 + k * 0.05, turn = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 260);
      tl.fromTo(el, { x: fx, y: fy, rotation: turn, scale: 0.35, opacity: 0 }, {
        keyframes: [
          { x: fx * 0.55, y: -innerHeight * 0.28 - Math.random() * 120, rotation: turn * 0.45, scale: 0.8, opacity: 1, duration: 0.38, ease: 'power2.out' },
          { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.5, ease: 'power2.in' },
        ],
      }, t)
        .to(el, { scaleY: 0.82, scaleX: 1.12, y: 6, transformOrigin: '50% 100%', duration: 0.07, ease: 'power1.out' }, t + 0.88)
        .to(el, { scaleY: 1, scaleX: 1, y: 0, duration: 0.5, ease: 'elastic.out(1,.45)' }, t + 0.95);
    });
    const end = 0.05 + body.length * 0.05 + 0.45;
    // the rest comes in only once the headline has landed: nothing shows before its own animation (Ian, 20 Dec 2026)
    const s0 = 0.05 + (body.length - 1) * 0.05 + 1.2; // the last letter has landed and squashed
    tl.fromTo(dot, { y: -innerHeight * 0.6 }, { y: 0, duration: 0.55, ease: 'bounce.out' }, end)
      .from('#sub', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out' }, s0 + 0.15)
      // the header's pick-up box waits too: the tumbling letters fly through it (Ian, 20 Dec 2026)
      .from('#lcd', { opacity: 0, y: -6, duration: 0.35, ease: 'power2.out' }, s0)
      .from('#lcd span', { opacity: 0, x: -8, stagger: 0.15, duration: 0.3 }, s0 + 0.1)
      .from('#kick', { opacity: 0, x: -10, duration: 0.4 }, s0)
      .from('#panel', { y: 22, opacity: 0, duration: 0.55, ease: 'power3.out' }, s0 + 0.25)
      .from('#panel .key', { y: 8, opacity: 0, stagger: 0.07, duration: 0.35, ease: 'back.out(2)' }, s0 + 0.35)
      .from('#wdoor .tick', { opacity: 0, stagger: 0.07, duration: 0.3 }, s0 + 0.4)
      .from('#acts .kb', { scale: 0.7, opacity: 0, duration: 0.5, ease: 'back.out(2)' }, s0 + 0.5)
      .from('#hint', { opacity: 0, duration: 0.5 }, s0 + 0.7)
      .add(idle, end + 1.2);
  };
  // after the load: the drum keeps washing (turn, pause, turn back, like a real wash rhythm) and the orange full stop
  // hops now and then like a start button. Runs on the photo inside the drum, so the scroll turn on #spin is untouched;
  // paused whenever the hero is off screen.
  const idle = () => {
    const photo = $('img', spin);
    const wash = gsap.timeline({ repeat: -1, defaults: { ease: 'sine.inOut' } })
      .to(photo, { rotation: 150, duration: 2.4, transformOrigin: '50% 51%' })
      .to(photo, { rotation: 150, duration: 0.7 })
      .to(photo, { rotation: 20, duration: 2, ease: 'power2.inOut' })
      .to(photo, { rotation: 20, duration: 0.6 })
      .to(photo, { rotation: 0, duration: 0.8 });
    const hop = gsap.timeline({ repeat: -1, repeatDelay: 4.5, delay: 2 })
      .to(dot, { y: -26, scaleY: 1.08, duration: 0.28, ease: 'power2.out' })
      .to(dot, { y: 0, scaleY: 1, duration: 0.6, ease: 'bounce.out' });
    ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '35% top', onToggle: (st) => { wash.paused(!st.isActive); hop.paused(!st.isActive); } });
  };
  // wait for the wide face and the drum photo, so letters are measured where they really sit
  const img = $<HTMLImageElement>('img', spin);
  let started = false;
  const go = () => { if (!started) { started = true; play(); } };
  // the hero shows only once the drum photo AND the fonts are ready (Ian, 20 Dec 2026: "Only load the site when the drum
  // is loaded"); until then a small loader spins. A failed photo or a very slow line still starts after 10 s.
  Promise.all([document.fonts.ready, img.complete && img.naturalWidth ? Promise.resolve() : img.decode().catch(() => undefined)])
    .then(() => requestAnimationFrame(go));
  setTimeout(go, 10000);

  // a clean scroll: the hero moves away like any page; the drum inside the glass turns with the scroll
  gsap.to(spin, { rotation: '+=120', ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

  initPanel();
}

// The control panel: four programme keys (and the four marks round the door) pick a programme. The key lights, the
// readout shows what that step costs or promises, and the drum turns to it (on .turn, so the load spin, the idle wash
// on the photo and the scroll turn on #spin never fight over the same transform).
const READ: [string, string][] = [
  ['Wash &amp; fold · <b>$1.95/lb</b>', 'Min 10 lb'],
  ['Tumble dry · <b>low heat</b>', 'Never mixed'],
  ['Folded by hand · <b>tagged</b>', 'Your name on it'],
  ['Back to your door · <b>24 h</b>', '8 h express'],
];
function initPanel() {
  const keys = $$<HTMLButtonElement>('#panel .key'), ticks = $$('#wdoor .tick'), read = $('#read'), turn = $('#turn');
  let cur = 0;
  const pick = (i: number) => {
    if (i === cur) return;
    cur = i;
    keys.forEach((k, j) => { k.classList.toggle('on', j === i); k.setAttribute('aria-pressed', String(j === i)); });
    ticks.forEach((t, j) => t.classList.toggle('on', j === i));
    read.innerHTML = READ[i].map((t) => `<span>${t}</span>`).join('');
    if (!reduced) {
      gsap.fromTo(read, { opacity: 0.2 }, { opacity: 1, duration: 0.35 });
      gsap.to(turn, { rotation: '+=300', duration: 1.1, ease: 'power3.out' });
    }
  };
  keys.forEach((k, i) => k.addEventListener('click', () => pick(i)));
  ticks.forEach((t, i) => t.addEventListener('click', () => pick(i)));
}
