// SPENCER · the atelier. Built for /demo/spencer (src/demo/spencer.html); bundled with `npm run vanta`.
// A quiet coachbuilder page: the hero's light pass and paint dots, section reveals, the spec-sheet configurator
// (one layout for every option: the car on the left, an accordion of plain rows on the right, a rolling total)
// and the consultation request (inline checks, saved draft, offline and slow-network notes, a success state).
import { PAINTS, WHEELS, MATS, TUNES, BASE_PRICE, BUILD_NO } from './data';
import { Odometer } from './odometer';
import { V } from './manifest';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* /assets is cached for a year, so every image URL built here carries its content hash (manifest.ts) */
const u = (name: string) => `assets/vanta/${name}${V[name] ? '?v=' + V[name] : ''}`;
const money = (n: number) => '$' + n.toLocaleString('en-US');
const add = (n: number) => (n ? '+' + money(n) : 'incl.');
const big = () => innerWidth * Math.min(devicePixelRatio || 1, 2) > 1300;

/* ---------- header, menu, reveals ---------- */
const hd = $('#hd');
const onScroll = () => hd.classList.toggle('solid', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const menu = $<HTMLButtonElement>('.menu'), mp = $('#mp');
const setMenu = (open: boolean) => {
  mp.hidden = !open; menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  document.body.style.overflow = open ? 'hidden' : '';
};
menu.addEventListener('click', () => setMenu(mp.hidden));
mp.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mp.hidden) { setMenu(false); menu.focus(); } });

const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
$$('.rv, #steps').forEach((el) => (RM ? el.classList.add('in') : io.observe(el)));

/* the nav marks the section you're in */
const navLinks = $$<HTMLAnchorElement>('.nav a');
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  navLinks.forEach((a) => a.classList.toggle('on', a.hash === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['builds', 'atelier', 'configure', 'visit'].forEach((id) => spy.observe($('#' + id)));

/* ---------- hero: paint dots and the light pass ---------- */
const hc = [$<HTMLImageElement>('#hc0'), $<HTMLImageElement>('#hc1')];
const pass = $('#pass'), hpn = $('#hpn'), dots = $('.dots');
let hTop = 0, hPaint = 0; // starts in Onyx
const sideSet = (key: string) => ({ src: u(`car-${key}-0-1920.webp`), srcset: `${u(`car-${key}-0-960.webp`)} 960w, ${u(`car-${key}-0-1920.webp`)} 1920w` });
/* the light pass is masked by the car photo itself, so it only runs over the paint, never the box around it */
const maskPass = (img: HTMLImageElement) => { const m = `url("${img.currentSrc || img.src}")`; pass.style.setProperty('-webkit-mask-image', m); pass.style.setProperty('mask-image', m); };
const runPass = () => {
  if (RM) return;
  maskPass(hc[hTop]);
  pass.classList.remove('go'); void pass.offsetWidth; pass.classList.add('go');
};
PAINTS.forEach((p, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-pressed', String(i === hPaint)); b.setAttribute('aria-label', `Show in ${p.name}`);
  b.innerHTML = `<i style="background:${p.chip}"></i>`;
  b.addEventListener('click', () => {
    if (i === hPaint) return;
    hPaint = i;
    $$('button', dots).forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
    hpn.textContent = p.name;
    const next = hc[1 - hTop], cur = hc[hTop];
    const s = sideSet(p.key);
    next.onload = () => {
      next.classList.remove('out'); cur.classList.add('out');
      next.alt = `The SPENCER coupe from the side, in ${p.name} paint`; next.removeAttribute('aria-hidden');
      cur.alt = ''; cur.setAttribute('aria-hidden', 'true');
      hTop = 1 - hTop; runPass();
    };
    next.sizes = hc[0].sizes; next.srcset = s.srcset; next.src = s.src;
  });
  dots.appendChild(b);
});
const start = () => setTimeout(runPass, 350);
if (hc[0].complete) start(); else hc[0].addEventListener('load', start, { once: true });
$('#hcar').addEventListener('mouseenter', () => { if (!pass.classList.contains('go') || getComputedStyle(pass).opacity === '0') runPass(); });
pass.addEventListener('animationend', () => pass.classList.remove('go'));

/* ---------- configurator ---------- */
type View = 'side' | 'rim' | 'cab';
const st = { p: 0, w: 0, m: 0, t: 0 };
let view: View = 'side';

const GROUPS = [
  { key: 'p', title: 'Paint', items: PAINTS.map((p) => ({ name: p.name, sub: `${p.code} · ${p.finish}`, add: p.add, sw: `<span class="sw" style="background:${p.chip}"></span>` })), view: 'side' as View },
  { key: 'w', title: 'Wheels', items: WHEELS.map((w, i) => ({ name: w.name, sub: w.spec, add: w.add, sw: `<span class="sw"><img alt="" src="${u(`wsw-${i}.webp`)}" loading="lazy"></span>` })), view: 'rim' as View },
  { key: 'm', title: 'Interior', items: MATS.map((m, i) => ({ name: m.full, sub: m.spec, add: m.add, sw: `<span class="sw"><img alt="" src="${u(`sw-${i}.webp`)}" loading="lazy"></span>` })), view: 'cab' as View },
  { key: 't', title: 'Power', items: TUNES.map((t) => ({ name: `${t.name} tune`, sub: `${t.hp} hp · 0–100 ${t.sprint}`, add: t.add, sw: `<span class="sw n">${t.hp}</span>` })), view: 'side' as View },
] as const;
type Key = 'p' | 'w' | 'm' | 't';

const groupsEl = $('#groups');
groupsEl.innerHTML = GROUPS.map((g, gi) => `
  <div class="grp${gi === 0 ? ' open' : ''}" data-g="${g.key}">
    <h3><button class="gh" type="button" aria-expanded="${gi === 0}" aria-controls="ops-${g.key}" id="gh-${g.key}">
      <span class="cap">0${gi + 1} ${g.title}</span><span class="cur" data-cur="${g.key}"></span></button></h3>
    <div class="ops" id="ops-${g.key}" role="radiogroup" aria-labelledby="gh-${g.key}"><div>
      ${g.items.map((it, i) => `<button class="op" type="button" role="radio" aria-checked="false" data-k="${g.key}" data-i="${i}" tabindex="-1">
        ${it.sw}<span class="nm">${it.name}<small>${it.sub}</small></span><span class="pr">${add(it.add)}</span></button>`).join('')}
    </div></div>
  </div>`).join('');

const frame = $('#frame'), ly = [$('#ly0'), $('#ly1')], ftag = $('#ftag');
const sgrp = $('#sgrp'), sname = $('#sname'), perf = $('#perf');
const odo = new Odometer($('#price'), RM);
let top = 0, token = 0;

const total = () => BASE_PRICE + PAINTS[st.p].add + WHEELS[st.w].add + MATS[st.m].add + TUNES[st.t].add;
const viewImg = (v: View): { src: string; alt: string; tag: string } => {
  const p = PAINTS[st.p];
  if (v === 'side') return { src: u(`car-${p.key}-${st.w}-${big() ? 1920 : 960}.webp`), alt: `Your SPENCER from the side, in ${p.name} with ${WHEELS[st.w].name} wheels`, tag: `Side · ${TUNES[st.t].name} tune` };
  if (v === 'rim') return { src: u(`whl-${p.key}-${st.w}.webp`), alt: `The ${WHEELS[st.w].name} wheel`, tag: `Wheel · ${WHEELS[st.w].name}` };
  return { src: u(`int-${st.m}-${big() ? 2560 : 1280}.webp`), alt: `The cabin with ${MATS[st.m].full}`, tag: `Cabin · ${MATS[st.m].tag}` };
};

/* show the current view; a paint change on the same view wipes the new colour on, anything else cross-fades */
function show(wipe = false) {
  const my = ++token;
  const info = viewImg(view);
  const nxt = ly[1 - top], cur = ly[top];
  const im = $<HTMLImageElement>('img', nxt);
  nxt.className = `ly ${view} ${wipe && !RM ? 'wipe' : 'fade'}`;
  nxt.style.zIndex = '1'; cur.style.zIndex = '0';
  frame.classList.remove('bad');
  im.onload = () => {
    if (my !== token) return;
    frame.classList.toggle('dark', view === 'cab');
    requestAnimationFrame(() => {
      nxt.classList.add('go');
      if (!nxt.classList.contains('wipe')) cur.classList.add('leave');
      const done = () => { if (my !== token) return; cur.className = 'ly idle'; const ci = $<HTMLImageElement>('img', cur); ci.alt = ''; ci.removeAttribute('src'); };
      if (RM) done(); else setTimeout(done, 900);
    });
    top = 1 - top;
  };
  im.onerror = () => { if (my === token) frame.classList.add('bad'); };
  im.alt = info.alt; ftag.textContent = info.tag;
  im.src = info.src;
  if (im.complete && im.naturalWidth) im.onload!(new Event('load'));
}
$('#retry').addEventListener('click', () => show());

const ITEMS: Record<Key, { name: string }[]> = { p: PAINTS, w: WHEELS, m: MATS.map((m) => ({ name: m.full })), t: TUNES.map((t) => ({ name: `${t.name} tune` })) };
const TITLES: Record<Key, string> = { p: 'Paint', w: 'Wheels', m: 'Interior', t: 'Power' };
let focusGroup: Key = 'p';

function paintUI(animate = true) {
  (['p', 'w', 'm', 't'] as Key[]).forEach((k) => {
    $$<HTMLButtonElement>(`.op[data-k="${k}"]`).forEach((b) => {
      const on = Number(b.dataset.i) === st[k];
      b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
    });
    $(`[data-cur="${k}"]`).textContent = ITEMS[k][st[k]].name;
  });
  sgrp.textContent = TITLES[focusGroup];
  sname.textContent = ITEMS[focusGroup][st[focusGroup]].name.replace(' tune', '');
  const t = TUNES[st.t];
  perf.textContent = `0–100 in ${t.sprint} · ${t.hp} hp · ${t.weight}`;
  odo.set(total(), animate);
  summary();
}

function choose(k: Key, i: number) {
  const same = st[k] === i;
  st[k] = i; focusGroup = k;
  const g = GROUPS.find((x) => x.key === k)!;
  const wantView: View = g.view;
  const wipe = k === 'p' && wantView === view && !same;
  const changed = wantView !== view || !same;
  view = wantView; syncViews();
  paintUI();
  if (changed) show(wipe);
  saveBuild();
}

groupsEl.addEventListener('click', (e) => {
  const op = (e.target as Element).closest<HTMLButtonElement>('.op');
  if (op) { choose(op.dataset.k as Key, Number(op.dataset.i)); return; }
  const gh = (e.target as Element).closest<HTMLButtonElement>('.gh');
  if (gh) {
    const grp = gh.closest('.grp')!, open = !grp.classList.contains('open');
    $$('.grp', groupsEl).forEach((x) => { x.classList.remove('open'); $('.gh', x).setAttribute('aria-expanded', 'false'); });
    if (open) {
      grp.classList.add('open'); gh.setAttribute('aria-expanded', 'true');
      const k = (grp as HTMLElement).dataset.g as Key; focusGroup = k;
      const gv = GROUPS.find((x) => x.key === k)!.view;
      if (gv !== view) { view = gv; syncViews(); show(); }
      paintUI(false);
    }
  }
});
/* arrow keys move within a group, like radio buttons */
groupsEl.addEventListener('keydown', (e) => {
  const op = (e.target as Element).closest<HTMLButtonElement>('.op');
  if (!op || !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  const k = op.dataset.k as Key, n = ITEMS[k].length;
  const i = (Number(op.dataset.i) + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : n - 1)) % n;
  choose(k, i); $<HTMLButtonElement>(`.op[data-k="${k}"][data-i="${i}"]`).focus();
});

const viewBtns = $$<HTMLButtonElement>('.views button');
const syncViews = () => viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === view)));
viewBtns.forEach((b) => b.addEventListener('click', () => {
  const v = b.dataset.v as View; if (v === view) return;
  view = v; syncViews(); show();
}));

/* ---------- the build summary + request form ---------- */
const sum = $('#sum');
function summary() {
  const rows: [string, string][] = [
    ['SPENCER coupe', money(BASE_PRICE)],
    [`Paint · ${PAINTS[st.p].name}`, add(PAINTS[st.p].add)],
    [`Wheels · ${WHEELS[st.w].name}`, add(WHEELS[st.w].add)],
    [`Interior · ${MATS[st.m].full}`, add(MATS[st.m].add)],
    [`Power · ${TUNES[st.t].name} tune`, add(TUNES[st.t].add)],
  ];
  sum.innerHTML = rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('')
    + `<li class="t"><span>Total (sample)</span><span>${money(total())}</span></li>`;
}

/* the build and the half-written request survive a reload (session expiry keeps the draft) */
const KEY = 'vanta-r-build-2', DKEY = 'vanta-r-draft';
function saveBuild() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* private mode */ } }
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s) (['p', 'w', 'm', 't'] as Key[]).forEach((k) => { if (Number.isInteger(s[k]) && s[k] >= 0 && s[k] < ITEMS[k].length) st[k] = s[k]; });
} catch { /* ignore */ }

const form = $<HTMLFormElement>('#rf'), fmsg = $('#fmsg'), fwrap = $('#fwrap');
const fn = $<HTMLInputElement>('#fn'), fe = $<HTMLInputElement>('#fe'), fd = $<HTMLInputElement>('#fd'), fx = $<HTMLTextAreaElement>('#fx');
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
fd.min = iso(tomorrow);
try {
  const d = JSON.parse(localStorage.getItem(DKEY) || 'null');
  if (d) { fn.value = d.n || ''; fe.value = d.e || ''; fd.value = d.d || ''; fx.value = d.x || ''; }
} catch { /* ignore */ }
form.addEventListener('input', () => {
  try { localStorage.setItem(DKEY, JSON.stringify({ n: fn.value, e: fe.value, d: fd.value, x: fx.value })); } catch { /* ignore */ }
});

const err = (el: HTMLInputElement, msg: string) => {
  el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  $('#' + el.id + '-e').textContent = msg;
  return !msg;
};
const checkName = () => err(fn, fn.value.trim().length < 2 ? 'Please add your name.' : '');
const checkMail = () => err(fe, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fe.value.trim()) ? '' : 'Please check your email, like name@example.com.');
const checkDay = () => {
  if (!fd.value) return err(fd, 'Pick a day for the call.');
  const day = new Date(fd.value + 'T12:00');
  if (fd.value < fd.min) return err(fd, 'Pick a day from tomorrow on.');
  if (day.getDay() === 0) return err(fd, 'We don’t call on Sundays. Pick another day.');
  return err(fd, '');
};
fn.addEventListener('blur', () => fn.value && checkName());
fe.addEventListener('blur', () => fe.value && checkMail());
fd.addEventListener('change', checkDay);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  fmsg.className = ''; fmsg.textContent = '';
  const ok = [checkName(), checkMail(), checkDay()];
  if (ok.includes(false)) { ([fn, fe, fd][ok.indexOf(false)]).focus(); return; }
  if (!navigator.onLine) {
    fmsg.className = 'bad'; fmsg.textContent = 'You’re offline. Your build and details are saved here; send again when you’re back online.';
    return;
  }
  const btn = $<HTMLButtonElement>('button[type=submit]', form);
  btn.disabled = true; btn.firstChild!.textContent = 'Sending ';
  const slow = setTimeout(() => { fmsg.textContent = 'Still sending, the connection is slow. Please keep this page open.'; }, 4000);
  // a concept site: nothing is sent anywhere, the request is only shown as received
  setTimeout(() => {
    clearTimeout(slow);
    try { localStorage.removeItem(DKEY); } catch { /* ignore */ }
    const first = fn.value.trim().split(/\s+/)[0];
    const when = new Date(fd.value + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    fwrap.innerHTML = `<div class="ok" tabindex="-1"><p class="k">Request received · Build N° ${BUILD_NO}</p>
      <h3>Thank you,<br>${first.replace(/[<>&"]/g, '')}.</h3>
      <p>A builder will email you today to confirm a call on ${when}. Bring any photos or ideas; nothing is decided until you've seen the drawings.</p>
      <p style="font-size:13.5px;color:#8f8a82">This is a concept site: nothing was sent and nothing was charged.</p>
      <button class="lnk ul cap" type="button" id="again">Change my build</button></div>`;
    const okEl = $('.ok', fwrap); okEl.focus();
    $('#again').addEventListener('click', () => { location.hash = '#configure'; location.reload(); });
  }, 1100);
});

/* ---------- recent commissions: a sideways strip with two arrow buttons ---------- */
{
  const strip = document.getElementById('strip'), prev = document.getElementById('sprev') as HTMLButtonElement | null, next = document.getElementById('snext') as HTMLButtonElement | null;
  if (strip && prev && next) {
    const step = () => { const c = strip.querySelector<HTMLElement>('.bc'); return c ? c.offsetWidth + 24 : strip.clientWidth; };
    const sync = () => { prev.disabled = strip.scrollLeft < 4; next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4; };
    prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }));
    strip.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
  }
}

/* ---------- start ---------- */
paintUI(false);
show();
