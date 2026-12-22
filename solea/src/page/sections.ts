// Everything below the hero. Each section's motion comes from the same idea as the page: the sun moving through a day.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, Roll, Seg, reduce, toast, usd } from './ui';

gsap.registerPlugin(ScrollTrigger);
const phone = () => innerWidth <= 760;
const fine = matchMedia('(pointer: fine)').matches;

/* ---------- headings, kickers and photos come in as you reach them ---------- */
export function reveals() {
  if (reduce) return;
  $$('.sec h2, .day h2').filter((h) => !h.closest('.tb')).forEach((h) => {
    gsap.from($$('.ln>span', h), { yPercent: 112, duration: 1.1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
  });
  $$('.sec .kick, .sec .sub, .day .kick').filter((el) => !el.closest('.tb')).forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 18, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  // guide photos rise from their horizon line
  $$('.g .ph').forEach((ph, i) => {
    gsap.fromTo(ph, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, delay: (i % 3) * 0.12, ease: 'expo.out', scrollTrigger: { trigger: ph, start: 'top 88%', once: true } });
  });
}

/* ---------- 01 the statement catches the light as you scroll; the stats roll in ---------- */
export function statement() {
  const p = $('[data-lit]');
  const words = p.textContent!.trim().split(/\s+/);
  p.innerHTML = words.map((w) => `<span class="w">${w}</span> `).join('');
  const ws = $$('.w', p);
  if (reduce) { ws.forEach((w) => w.classList.add('on')); }
  else {
    ScrollTrigger.create({
      trigger: p, start: 'top 82%', end: 'bottom 42%', scrub: true,
      onUpdate: (st) => {
        const lit = st.progress * (ws.length + 4);
        ws.forEach((w, i) => {
          w.classList.toggle('on', i < lit - 3);
          w.classList.toggle('hot', i >= lit - 3 && i < lit);
        });
      },
    });
  }
  $$('.stat .roll').forEach((el, i) => {
    const r = new Roll(el);
    const v = Number(el.dataset.roll);
    if (reduce) { r.set(v, false); return; }
    r.set(0, false);
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.delayedCall(i * 0.12, () => r.set(v, true)) });
  });
}

/* ---------- 02 savings: the bill slider, the result card and a Phoenix year of bills ---------- */
const PROPS = {
  home: { bill: 180, perKw: 2000, battery: 8400 },
  biz: { bill: 900, perKw: 1700, battery: 25000 },
  ranch: { bill: 320, perKw: 2200, battery: 8400 },
} as const;
type Prop = keyof typeof PROPS;
const SEASON = [0.72, 0.64, 0.66, 0.78, 1.0, 1.42, 1.62, 1.62, 1.38, 0.98, 0.66, 0.72];

export function savings(onBill: (bill: number) => void) {
  let prop: Prop = 'home', bill = 180, battery = false, span: 'm' | 'y' | 'l' = 'm';
  const saveRoll = new Roll($('#save'), usd);
  const rng = $('#bill'), th = $('.th', rng), fi = $('.fi', rng), rays = $('.rays', rng);
  const MIN = 60, MAX = 1200, STEP = 10;

  // the year of bills: today against with Soléa
  const yr = $('#yr');
  let billsShown = reduce;

  function calc() {
    const P = PROPS[prop];
    const rate = battery ? 0.9 : 0.8;
    const save = bill * rate;
    const kw = Math.max(3, Math.round((bill / 30) * 2) / 2);
    const cost = kw * P.perKw + (battery ? P.battery : 0);
    // payback with bills rising 2% a year
    let paid = 0, yrs = 0;
    while (paid < cost && yrs < 40) { const y = save * 12 * Math.pow(1.02, yrs); if (paid + y >= cost) { yrs += (cost - paid) / y; paid = cost; } else { paid += y; yrs += 1; } }
    let life = 0; for (let y = 0; y < 25; y++) life += save * 12 * Math.pow(1.02, y);
    return { save, kw, cost, yrs, life, rate };
  }

  function paint(animate = true) {
    const r = calc();
    const v = span === 'm' ? r.save : span === 'y' ? r.save * 12 : r.life;
    saveRoll.set(Math.round(v / (span === 'l' ? 100 : 1)) * (span === 'l' ? 100 : 1), animate);
    $('#saveper').textContent = span === 'm' ? `every month, from a ${usd(bill)} bill` : span === 'y' ? `in the first year, from a ${usd(bill)} monthly bill` : 'over 25 years, with rates rising 2% a year';
    $('#kw').textContent = `${r.kw % 1 ? r.kw.toFixed(1) : r.kw} kW`;
    $('#cost').textContent = r.cost >= 100000 ? `$${Math.round(r.cost / 1000)}k` : `$${(r.cost / 1000).toFixed(1)}k`;
    $('#pay').textContent = `${r.yrs.toFixed(1)} yrs`;
    $('#billv').textContent = usd(bill);
    // the year of bills
    const sum = SEASON.reduce((x, y) => x + y, 0);
    const yearNow = bill * sum, yearAfter = yearNow * (1 - r.rate);
    $('#yrT').textContent = usd(yearNow);
    $('#yrS').textContent = usd(yearAfter);
    $('#yrG').textContent = usd(yearNow - yearAfter);
    $('#fJb').textContent = usd(bill * 1.62);
    $('#fJa').textContent = usd(bill * 1.62 * (1 - r.rate));
    $('#fPct').textContent = `${Math.round(r.rate * 100)}%`;
    $('#fPay').textContent = `${r.yrs.toFixed(1)} yrs`;
    $('#billnote').textContent = `From a ${usd(bill)} monthly bill. Move the slider above and both bars change.`;
    yr.setAttribute('aria-label', `A year of bills: ${usd(yearNow)} today, ${usd(yearAfter)} with Soléa. The sun pays ${usd(yearNow - yearAfter)}.`);
    // the Soléa bar is drawn to scale, but never so thin its number can't fit
    if (billsShown) yr.style.setProperty('--a', `${Math.max(phone() ? 28 : 14, (1 - r.rate) * 100)}%`);
  }

  // slider
  const pos = (v: number) => (v - MIN) / (MAX - MIN);
  function setBill(v: number, animate = false) {
    bill = Math.min(MAX, Math.max(MIN, Math.round(v / STEP) * STEP));
    const p = pos(bill) * 100;
    if (animate && !reduce) { gsap.to(th, { left: `${p}%`, duration: 0.6, ease: 'power3.inOut' }); gsap.to(fi, { width: `${p}%`, duration: 0.6, ease: 'power3.inOut' }); }
    else { th.style.left = `${p}%`; fi.style.width = `${p}%`; }
    gsap.set(rays, { rotation: bill * 0.6, transformOrigin: '22px 22px' });
    th.setAttribute('aria-valuenow', String(bill));
    th.setAttribute('aria-valuetext', `${usd(bill)} a month`);
    paint();
    onBill(bill);
  }
  const fromX = (x: number) => { const r = rng.getBoundingClientRect(); return MIN + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (MAX - MIN); };
  rng.addEventListener('pointerdown', (e) => {
    rng.setPointerCapture(e.pointerId);
    rng.classList.add('drag');
    setBill(fromX(e.clientX));
    const mv = (ev: PointerEvent) => setBill(fromX(ev.clientX));
    rng.addEventListener('pointermove', mv);
    const up = () => { rng.classList.remove('drag'); rng.removeEventListener('pointermove', mv); };
    rng.addEventListener('pointerup', up, { once: true });
    rng.addEventListener('pointercancel', up, { once: true });
  });
  th.addEventListener('keydown', (e) => {
    const k: Record<string, number> = { ArrowRight: bill + STEP, ArrowUp: bill + STEP, ArrowLeft: bill - STEP, ArrowDown: bill - STEP, PageUp: bill + 100, PageDown: bill - 100, Home: MIN, End: MAX };
    if (e.key in k) { e.preventDefault(); setBill(k[e.key]); }
  });

  new Seg($('[data-seg=prop]'), (v) => { prop = v as Prop; setBill(PROPS[prop].bill, true); });
  new Seg($('[data-seg=bat]'), (v) => { battery = v === '1'; paint(); });
  new Seg($('[data-seg=span]'), (v) => { span = v as typeof span; paint(); });

  setBill(bill);
  if (!reduce) {
    // on arrival: today's bar runs the full year, then the Soléa bar shrinks back to what's left and the sun's share is marked
    const tb = $('.t .b', yr), sb = $('#yrBar'), gap = $('#yrGap');
    gsap.set(tb, { scaleX: 0 });
    gsap.set(gap, { autoAlpha: 0 });
    yr.style.setProperty('--a', '100%');
    sb.style.transition = 'none';
    ScrollTrigger.create({
      trigger: yr, start: 'top 82%', once: true,
      onEnter: () => {
        gsap.timeline()
          .to(tb, { scaleX: 1, duration: 0.9, ease: 'power3.out' })
          .add(() => { sb.style.transition = 'width 1.1s cubic-bezier(.2,.7,.2,1)'; billsShown = true; paint(false); }, 0.5)
          .to(gap, { autoAlpha: 1, duration: 0.6 }, 1.3)
          .add(() => { sb.style.transition = ''; }, 1.8);
      },
    });
  } else paint(false);
}

/* ---------- 03 a day on a Soléa roof: one card, four hours; scroll (or tap an hour) and the light, the sun and the ledger follow ---------- */
const STOPS = [0.1, 0.37, 0.62, 0.88];
const MOMENTS = [
  { mins: 6 * 60 + 30, bg: '#F6DCC4', dark: false, v: [1.2, 1.8, 40, 0.6], grid: 'bought' },
  { mins: 12 * 60 + 30, bg: '#F8F4EB', dark: false, v: [7.4, 2.1, 92, 2.3], grid: 'sold back' },
  { mins: 18 * 60, bg: '#3A2030', dark: true, v: [0.2, 3.1, 71, 0], grid: 'bought' },
  { mins: 23 * 60, bg: '#12152A', dark: true, v: [0, 0.9, 38, 0.9], grid: 'bought' },
];
const MAX = [7.4, 3.2, 100, 3];
const KEYS = ['pv', 'home', 'bat', 'grid'];

export function day() {
  const sec = $('#day'), card = $('#dcard');
  const steps = $$<HTMLButtonElement>('.trk .stop', sec);
  const ms = $$('.moment>div', sec);
  const dot = $('#dsun');
  const clockEl = $('#dclock'), ampm = $('#dampm');
  const bars = KEYS.map((k) => $(`#b-${k}`)), vals = KEYS.map((k) => $(`#v-${k}`));
  const gridCap = $('#c-grid');
  const clk = { m: MOMENTS[0].mins };
  const shown = [0, 0, 0, 0];
  let cur = -1;

  const fmt = (m: number) => {
    const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
    clockEl.textContent = `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
    ampm.textContent = h < 12 ? 'AM' : 'PM';
  };
  const label = (k: number, v: number) => (k === 2 ? `${Math.round(v)}%` : `${v.toFixed(1).replace(/\.0$/, '')} kW`);
  const paintVals = () => vals.forEach((el, k) => { el.textContent = label(k, shown[k]); });

  function go(i: number, instant = false) {
    if (i === cur) return;
    const prev = cur;
    cur = i;
    const M = MOMENTS[i], d = instant || reduce ? 0 : 1;
    steps.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    gsap.to(card, {
      '--dbg': M.bg, '--dfg': M.dark ? '#F3EEE5' : '#1A1611', '--rule': M.dark ? 'rgba(243,238,229,.16)' : 'rgba(26,22,17,.14)',
      '--hc': M.dark ? '#C9BFB0' : '#7A7166', '--x': `${STOPS[i] * 100}%`, duration: d, ease: 'power2.inOut',
    });
    dot.classList.toggle('moon', i === 3);
    // the clock winds forward to the new hour (backwards if you scroll back)
    gsap.to(clk, { m: M.mins, duration: d * 1.1, ease: 'power2.inOut', onUpdate: () => fmt(clk.m) });
    if (!d) fmt(M.mins);
    // the moment's words: the old one sinks, the new one rises
    gsap.killTweensOf(ms);
    ms.forEach((m, k) => {
      if (k === i) gsap.fromTo(m, { autoAlpha: 0, y: prev < i ? 22 : -22 }, { autoAlpha: 1, y: 0, duration: d * 0.8, delay: d * 0.15, ease: 'power3.out' });
      else if (k === prev) gsap.fromTo(m, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: prev < i ? -18 : 18, duration: d * 0.35 });
      else gsap.set(m, { autoAlpha: 0 });
    });
    // the ledger: bars slide to the new reading, the numbers count with them
    bars.forEach((b, k) => gsap.to(b, { scaleX: Math.max(0.02, M.v[k] / MAX[k]), duration: d * 0.9, ease: 'power3.inOut' }));
    gsap.to(shown, { 0: M.v[0], 1: M.v[1], 2: M.v[2], 3: M.v[3], duration: d * 0.9, ease: 'power3.inOut', onUpdate: paintVals });
    if (!d) { M.v.forEach((v, k) => { shown[k] = v; }); paintVals(); }
    gridCap.textContent = M.grid;
  }
  gsap.set(ms, { autoAlpha: 0 });
  go(0, true);

  let st: ScrollTrigger | null = null;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 761px) and (min-height: 600px)', () => {
    if (reduce) return;
    // the card holds still in the middle of the screen while you scroll through the four hours
    st = ScrollTrigger.create({
      trigger: card, start: 'center 52%', end: '+=180%', pin: true, scrub: true,
      onUpdate: (s) => go(Math.min(3, Math.floor(s.progress * 4))),
    });
    return () => { st = null; };
  });
  steps.forEach((b, i) => b.addEventListener('click', () => {
    if (st) window.scrollTo({ top: st.start + ((st.end - st.start) * (i + 0.5)) / 4, behavior: reduce ? 'auto' : 'smooth' });
    else go(i);
  }));
}

/* ---------- 04 roofs: they tilt up like panels being mounted; one opens at a time ---------- */
export function roofs() {
  const rs = $$('.roof');
  const open = (r: HTMLElement) => rs.forEach((x) => { x.classList.toggle('open', x === r); x.setAttribute('aria-expanded', String(x === r)); });
  rs.forEach((r) => {
    r.addEventListener('click', () => open(r));
    r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(r); } });
    if (fine) r.addEventListener('pointerenter', () => { if (!phone()) open(r); });
  });
  if (reduce) return;
  gsap.from(rs, { rotateX: 64, y: 70, autoAlpha: 0, duration: 1.3, ease: 'power3.out', stagger: 0.13, scrollTrigger: { trigger: '#roofset', start: 'top 82%', once: true } });
}

/* ---------- 05 how it works: a sun rides the line and lights each step as it passes ---------- */
export function how() {
  const wrap = $('#howl'), line = $('.line i', wrap), rider = $('.rider', wrap);
  const sts = $$('.st', wrap);
  let lit = -1;
  const paint = (p: number) => {
    const v = phone();
    gsap.set(line, v ? { scaleY: p, scaleX: 1 } : { scaleX: p, scaleY: 1 });
    gsap.set(rider, v ? { x: 0, y: p * wrap.clientHeight } : { y: 0, x: p * wrap.clientWidth });
    const n = Math.min(sts.length - 1, Math.floor(p * sts.length + 0.15));
    sts.forEach((s, i) => {
      const on = p > 0.02 && i <= n;
      if (on && !s.classList.contains('reached') && i > lit && !reduce) gsap.fromTo($('.n', s), { scale: 1.35 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1,0.5)' });
      s.classList.toggle('reached', on);
    });
    lit = p > 0.02 ? n : -1;
  };
  if (reduce) { paint(1); return; }
  paint(0);
  ScrollTrigger.create({ trigger: wrap, start: 'top 78%', end: 'bottom 55%', scrub: 0.6, onUpdate: (s) => paint(s.progress) });
}

/* ---------- 06 guides and 07 FAQ ---------- */
export function guidesFaq() {
  $$('[data-soon]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); toast('A sample guide: in the real site it opens the article.'); }));
  $$('.q').forEach((q) => {
    const b = $<HTMLButtonElement>('button', q), ans = $('.ans', q);
    b.addEventListener('click', () => {
      const open = !q.classList.contains('open');
      q.classList.toggle('open', open);
      b.setAttribute('aria-expanded', String(open));
      gsap.to(ans, { height: open ? 'auto' : 0, duration: reduce ? 0 : 0.6, ease: 'power3.inOut' });
      if (open && !reduce) gsap.from($('p', ans), { y: 14, autoAlpha: 0, duration: 0.6, delay: 0.1, ease: 'power3.out' });
    });
  });
}

/* ---------- chrome: the bar, the phone menu, the footer sunset, the Growth lens, magnetic buttons ---------- */
export function chrome(clock: () => string) {
  const bar = $('.bar');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    bar.classList.toggle('s', y > 8);
    if (!document.body.classList.contains('menu-open')) bar.classList.toggle('hid', y > 320 && y > lastY + 2 ? true : y < lastY - 2 ? false : bar.classList.contains('hid'));
    lastY = y;
  }, { passive: true });

  // phone menu: a paper sheet rises from the bottom and the links come up after it
  const menu = $<HTMLButtonElement>('.menu'), sheet = $('#sheet');
  const links = $$('a', sheet);
  const setMenu = (open: boolean) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    sheet.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $('#sheetClock').textContent = `Phoenix · ${clock()}`;
    if (open) {
      gsap.set(sheet, { visibility: 'visible' });
      gsap.fromTo(sheet, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: reduce ? 0 : 0.7, ease: 'expo.out' });
      if (!reduce) gsap.from(links, { yPercent: 60, autoAlpha: 0, duration: 0.7, stagger: 0.05, delay: 0.15, ease: 'power3.out' });
      links[0].focus();
    } else {
      gsap.to(sheet, { clipPath: 'inset(100% 0 0 0)', duration: reduce ? 0 : 0.5, ease: 'power3.in', onComplete: () => { gsap.set(sheet, { visibility: 'hidden' }); } });
    }
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  links.forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });

  // footer: the sun sets behind the name as you reach the bottom
  if (!reduce) {
    gsap.fromTo('#sunset', { yPercent: -55 }, { yPercent: 62, ease: 'none', scrollTrigger: { trigger: '#foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }
  $('#up').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  // the Growth lens
  const lb = $<HTMLButtonElement>('#lensb'), lens = $('#lens');
  const panes = $$('.pane', lens);
  new Seg($('[data-seg=lens]'), (v) => panes.forEach((p) => p.classList.toggle('on', p.dataset.p === v)));
  const setLens = (on: boolean) => { lens.classList.toggle('on', on); lb.setAttribute('aria-expanded', String(on)); };
  lb.addEventListener('click', () => setLens(!lens.classList.contains('on')));
  $('#lensx').addEventListener('click', () => { setLens(false); lb.focus(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && lens.classList.contains('on')) { setLens(false); lb.focus(); } });

  // the big buttons lean toward the pointer a little
  if (fine && !reduce) {
    $$('.cta, .send, .lensb').forEach((b) => {
      const qx = gsap.quickTo(b, 'x', { duration: 0.5, ease: 'power3.out' }), qy = gsap.quickTo(b, 'y', { duration: 0.5, ease: 'power3.out' });
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.18); qy((e.clientY - r.top - r.height / 2) * 0.28); });
      b.addEventListener('pointerleave', () => { qx(0); qy(0); });
    });
  }
}
