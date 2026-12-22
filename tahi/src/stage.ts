// TAHI · the runway (20 Dec 2026): one look at a time in front of the giant TAHI letters.
// Swipe, drag, tap a stitch mark or use the arrow keys; it moves on by itself every 5 s until you take over.
// Changing a look: an orange stitch sews along the floor, the model slides off, the next one rises in. The letters never move.
import { gsap } from 'gsap';

type Look = { src: string; w: number; h: number; key: string; name: string; price: string; tag: string };

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AUTO = 5000; // ms a look stays on
const HOLD = 12000; // after the visitor takes over, autoplay waits this long

export function stage() {
  const hero = $('#drop');
  const data = JSON.parse($('script[type="application/json"]', hero).textContent || '{}') as { looks: Look[] };
  const looks = data.looks;
  const stg = $('.stg', hero), word = $('.word', stg), floor = $('.sew', stg);
  const nameEl = $('#lkName'), priceEl = $('#lkPrice'), metaEl = $('#lkMeta'), live = $('#lkLive');
  const marks = $('.marks', hero), hint = $('.swipe', hero);
  const n = looks.length;

  // the six models on one strip: the look on air in the centre, the next one comes in from the right as you swipe
  const imgs = looks.map((l, i) => {
    const im = document.createElement('img');
    im.src = l.src; im.width = l.w; im.height = l.h; im.alt = `${l.name}, look ${i + 1} of ${n}`;
    im.className = 'mdl'; im.draggable = false;
    if (i) { im.loading = 'eager'; im.decoding = 'async'; }
    stg.insertBefore(im, floor);
    gsap.set(im, { xPercent: -50, transformOrigin: '50% 100%' });
    return im;
  });
  // the call to swipe, beside the stitch marks (phones and tablets get the swipe bar instead)
  const cue = document.createElement('span');
  cue.className = 'cue mono'; cue.setAttribute('aria-hidden', 'true'); cue.innerHTML = '<b>←</b> Swipe';

  // pos is the look on air as a float: 2.4 means look 3 is 40% of the way to the left slot
  let pos = 0;
  const gap = () => stg.clientWidth * (innerWidth <= 760 ? 0.44 : 0.36);
  const SMALL = 0.5; // the waiting look's size
  function render() {
    const g = gap();
    imgs.forEach((im, k) => {
      let r = (((k - pos) % n) + n) % n; if (r > n / 2) r -= n; // -3..3, the shortest way round
      const a = Math.min(1, Math.abs(r));
      const op = 1 - a; // only the look on air shows; the next one appears as you swipe
      const bl = +(3.5 * a).toFixed(1);
      gsap.set(im, { x: r * g, scale: 1 - (1 - SMALL) * a, autoAlpha: Math.max(0, op), zIndex: 10 - Math.round(a * 4) });
      const f = `drop-shadow(0 22px 26px rgba(17,17,17,${(0.22 * (1 - a)).toFixed(2)}))${bl ? ` blur(${bl}px)` : ''}`;
      if (im.style.filter !== f) im.style.filter = f;
    });
  }
  // the stitch marks, one per look
  const btns = looks.map((l, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mk'; b.setAttribute('aria-label', `Look ${i + 1}: ${l.name}`);
    b.innerHTML = '<i></i>';
    b.addEventListener('click', () => { take(); go(i); });
    marks.appendChild(b);
    return b;
  });
  marks.appendChild(cue);

  // the word fills the stage's width, but never so tall it reaches the headline
  function fit() {
    word.style.fontSize = '300px';
    const byW = (300 * stg.clientWidth) / word.scrollWidth;
    const head = $('.top', hero).getBoundingClientRect().bottom - stg.getBoundingClientRect().top;
    const room = stg.clientHeight - head - 18;
    stg.style.setProperty('--room', `${Math.round(room)}px`);
    word.style.fontSize = `${Math.max(80, Math.min(byW, room / 0.8))}px`;
  }
  fit();
  document.fonts.ready.then(fit);
  new ResizeObserver(() => { fit(); render(); }).observe(stg);

  let cur = 0, busy = false, timer = 0, heldUntil = 0, hover = false;
  const pad = (v: number) => String(v).padStart(2, '0');

  function label(i: number) {
    const l = looks[i];
    metaEl.textContent = `Look ${pad(i + 1)} / ${pad(n)}${l.tag ? ' · ' + l.tag : ''}`;
    nameEl.textContent = l.name;
    priceEl.textContent = l.price;
    hero.dataset.rwKey = l.key;
    btns.forEach((b, k) => { b.classList.toggle('done', k < i); b.setAttribute('aria-current', String(k === i)); });
    live.textContent = `Look ${i + 1} of ${n}: ${l.name}, ${l.price}`;
    // the mark on air sews itself while its look is on
    const on = btns[i].querySelector('i')!;
    on.style.animation = 'none'; void on.offsetWidth; on.style.animation = '';
  }

  function go(i: number, dir = 0) {
    i = (i + n) % n;
    if (i === cur || busy) return;
    const d = dir || (i > cur ? 1 : -1);
    cur = i;
    label(i);
    // the strip moves the short way round: one step for a swipe, more for a stitch mark
    let to = Math.round(pos) + (((i - Math.round(pos)) % n) + n) % n;
    if (d < 0 && to > pos) to -= n;
    if (d > 0 && to < pos) to += n;
    if (reduce) { pos = to; render(); return; }
    busy = true;
    const st = { p: pos };
    gsap.timeline({ onComplete: () => { busy = false; pos = ((to % n) + n) % n; render(); } })
      .fromTo(floor, { scaleX: 0, transformOrigin: d > 0 ? 'left' : 'right' }, { scaleX: 1, duration: 0.55, ease: 'power2.inOut' }, 0)
      .to(st, { p: to, duration: 0.75 + 0.12 * (Math.abs(to - pos) - 1), ease: 'power3.inOut', onUpdate: () => { pos = st.p; render(); } }, 0);
    schedule();
  }

  // autoplay: stops while the pointer is on the stage or the visitor has just taken over
  function schedule() {
    clearTimeout(timer);
    if (reduce) return;
    const wait = Math.max(AUTO, heldUntil - Date.now());
    timer = window.setTimeout(() => { if (hover || document.hidden || !onScreen) schedule(); else go(cur + 1, 1); }, wait);
  }
  function take() {
    heldUntil = Date.now() + HOLD;
    hero.classList.add('taken'); // the swipe hint has done its job: it quietens
    schedule();
  }

  // swipe or drag: the model follows the finger, then lets go to the next look or springs back
  let x0 = 0, y0 = 0, dx = 0, drag = false, axis: '' | 'x' | 'y' = '', t0 = 0;
  stg.addEventListener('pointerdown', (e) => {
    if (busy || (e.target as HTMLElement).closest('button')) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; drag = true; axis = ''; t0 = performance.now();
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!axis && Math.hypot(mx, my) > 8) {
      axis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (axis === 'x') { stg.setPointerCapture(e.pointerId); stg.classList.add('dragging'); take(); }
    }
    if (axis !== 'x') return;
    dx = mx;
    pos = cur - Math.max(-1, Math.min(1, dx / gap()));
    render();
  });
  const release = () => {
    if (!drag) return;
    drag = false;
    stg.classList.remove('dragging');
    if (axis !== 'x') return;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.5;
    if (Math.abs(dx) > Math.min(70, stg.clientWidth * 0.15) || (fast && Math.abs(dx) > 24)) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else {
      const st = { p: pos };
      gsap.to(st, { p: cur, duration: 0.5, ease: 'elastic.out(1,0.6)', onUpdate: () => { pos = st.p; render(); } });
    }
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  // a tap (not a drag) on the model opens the piece
  stg.addEventListener('click', (e) => {
    if (axis === 'x' || (e.target as HTMLElement).closest('button')) return;
    const t = e.target as HTMLElement;
    if (!t.classList.contains('mdl')) return;
    if (t === imgs[cur]) hero.dispatchEvent(new CustomEvent('rw:open', { detail: { look: looks[cur] } }));
    else { take(); go(imgs.indexOf(t as HTMLImageElement), 1); }
  });
  stg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); take(); go(cur + 1, 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); take(); go(cur - 1, -1); }
    if (e.key === 'Enter') hero.dispatchEvent(new CustomEvent('rw:open', { detail: { look: looks[cur] } }));
  });
  $('#swPrev', hero).addEventListener('click', () => { take(); go(cur - 1, -1); });
  $('#swNext', hero).addEventListener('click', () => { take(); go(cur + 1, 1); });
  stg.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  stg.addEventListener('pointerleave', () => { hover = false; });

  let onScreen = true;
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }).observe(stg);

  // first paint: the letters rise, then the model, then the rail; the swipe hint nudges the model once to show it moves
  label(0); render();
  if (!reduce) {
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from(word.children, { yPercent: 40, autoAlpha: 0, duration: 0.9, ease: 'power4.out', stagger: 0.06 })
      .from(imgs[0], { y: '8%', autoAlpha: 0, duration: 0.9, ease: 'power3.out', immediateRender: false }, 0.35)

      .from('.rail > :not(.swipe)', { y: 14, autoAlpha: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, 0.6)
      .from(hint, { autoAlpha: 0, y: 10, duration: 0.5 }, 1.0)
      // a nudge: the model leans left and the next look peeks in, then both settle, to show it swipes
      .to({ p: 0 }, { p: 0.22, duration: 0.45, ease: 'power2.inOut', yoyo: true, repeat: 1, repeatDelay: 0.15, onUpdate() { pos = this.targets()[0].p; render(); } }, 1.7);
  }
  schedule();
}
