// Rounds 2 to 5: the undercard photos, this week's class card, the reel player and the free-week form.
import { gsap } from 'gsap';
import { $, $$, CLASSES, REELS, esc, reduced, toast } from './util';

/* ---- photos: shimmer while loading, a note if one fails ---- */
export function initPhotos() {
  $$<HTMLElement>('.ld').forEach((box) => {
    const img = $<HTMLImageElement>('img', box);
    const ok = () => box.classList.add('ok');
    const bad = () => { box.classList.add('err'); addEventListener('online', () => { box.classList.remove('err'); img.src = img.src.split('?')[0] + '?r=' + Date.now(); }, { once: true }); };
    if (img.complete && img.naturalWidth) ok(); else { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', bad, { once: true }); }
  });
}

/* ---- R3: this week's card ---- */
export function initClasses() {
  const days = $('#days'), board = $('#board'), mine = $('#mine');
  const KEY = 'ironhaus.booked';
  const booked = new Set<string>(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const save = () => localStorage.setItem(KEY, JSON.stringify([...booked]));
  const now = new Date();
  const list = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return d; });
  let day = 0, pend = 0;
  days.innerHTML = list.map((d, i) => `<button type="button" data-d="${i}" aria-pressed="${i === 0}" class="${i ? '' : 'today'}" style="--r:${((i * 37) % 5) - 2}deg">${d.toLocaleDateString('en-US', { weekday: 'short' })}<small>${d.getDate()}</small></button>`).join('');

  const key = (d: number, k: number) => list[d].toISOString().slice(0, 10) + '-' + k;
  const paintMine = () => {
    const n = [...booked].filter((k) => k >= key(0, 0).slice(0, 10)).length;
    mine.hidden = !n;
    mine.innerHTML = n ? `<span>${n} booked</span> Your spots are the red boxes. Saved on this device. <a href="#free">New here? Claim your free week first →</a>` : '';
  };
  const row = (c: (typeof CLASSES)[number], k: number) => {
    const d = list[day], id = key(day, k), me = booked.has(id);
    const past = day === 0 && (() => { const [t, ap] = c[0].split(' '); let [h, m] = t.split(':').map(Number); if (ap === 'PM' && h !== 12) h += 12; return h * 60 + m <= now.getHours() * 60 + now.getMinutes(); })();
    const others = Math.min(c[4] - (me ? 1 : 0), (c[3] + d.getDate() * 3 + k) % (c[4] + 1));
    const left = c[4] - others - (me ? 1 : 0), full = left <= 0 && !me;
    const boxes = Array.from({ length: c[4] }, (_, i) => `<i class="${i < others ? '' : me && i === others ? 'me' : 'f'}"></i>`).join('');
    const btn = past ? `<button class="tp wt" disabled>Started</button>`
      : me ? `<button class="tp rd" data-k="${k}" data-act="cancel">✓ Booked · cancel</button>`
      : full ? `<button class="tp wt" data-k="${k}" data-act="wait">Full · waitlist</button>`
      : `<button class="tp" data-k="${k}" data-act="book" style="--rot:${k % 2 ? 1.5 : -1.5}deg">Book <em>→</em></button>`;
    return `<div class="cls"><span class="tm">${c[0].replace(' ', '<small>')}</small></span><div><h3>${esc(c[1])}</h3><span>${esc(c[2])}</span></div>
      <div class="sp"><div class="spots" aria-hidden="true">${boxes}</div><span class="spl${left <= 3 && !me ? ' low' : ''}">${past ? 'Class started' : me ? 'Your spot is held' : full ? 'No spots left' : `${left} of ${c[4]} spots left`}</span></div>${btn}</div>`;
  };
  const paint = (anim = true) => {
    const d = list[day];
    if (d.getDay() === 0) {
      board.innerHTML = `<div class="empty"><b>No classes Sundays.</b><p>The open gym and recovery room run 7 AM – 8 PM. Pick another day for a class.</p></div>`;
    } else board.innerHTML = CLASSES.map(row).join('');
    if (anim && !reduced) gsap.from($$('.cls, .empty', board), { x: -24, opacity: 0, duration: 0.35, stagger: 0.05, ease: 'power3.out' });
    paintMine();
  };
  // switching days "loads" the day's card: skeleton rows first, then the card (a slow network shows a note)
  const load = () => {
    clearTimeout(pend);
    board.innerHTML = Array.from({ length: 4 }, () => '<div class="skel"></div>').join('');
    if (!navigator.onLine) {
      board.innerHTML = `<div class="empty"><b>You're offline.</b><p>We couldn't load ${list[day].toLocaleDateString('en-US', { weekday: 'long' })}'s card. It loads by itself when you're back online.</p></div>`;
      addEventListener('online', load, { once: true }); return;
    }
    pend = window.setTimeout(() => paint(), 450);
  };
  days.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-d]') as HTMLElement | null; if (!b) return;
    day = +(b.dataset.d as string); $$('button', days).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); load();
  });
  board.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-act]') as HTMLButtonElement | null; if (!b || b.disabled) return;
    const k = +(b.dataset.k as string), id = key(day, k), act = b.dataset.act;
    if (act === 'wait') { toast(`You're on the waitlist for ${CLASSES[k][1]}. We text you if a spot opens. (Concept)`); b.textContent = 'On the waitlist'; b.disabled = true; return; }
    if (!navigator.onLine) { toast("You're offline, so the spot wasn't saved. Try again when you're back online."); return; }
    b.classList.add('busy'); b.innerHTML = act === 'book' ? 'Holding <em>◌</em>' : 'Cancelling <em>◌</em>';
    setTimeout(() => {
      if (act === 'book') { booked.add(id); toast(`Spot held: ${CLASSES[k][1]}, ${CLASSES[k][0]}. On the real site you'd get a calendar invite. (Concept)`); }
      else { booked.delete(id); toast('Spot released. Someone on the waitlist gets it.'); }
      save(); paint(false);
    }, 650);
  });
  paint(false);
}

/* ---- R4: the reel player ---- */
export function initReels() {
  const reel = $('#reel'), bars = $('#bars');
  $('#frames').innerHTML = REELS.map((f) => `<div class="fr"><img src="assets/ironhaus/p-${f[0]}-640.webp" alt="" loading="lazy"><div class="t">${f[1]}</div></div>`).join('');
  bars.innerHTML = REELS.map(() => '<i><b></b></i>').join('');
  $('#rlist').innerHTML = REELS.map((f, i) => `<li><button data-j="${i}"><em>0${i + 1}</em><div><b>${f[3]}</b><br><span>${f[2]}</span></div><span>${f[4]}</span></button></li>`).join('');
  let i = 0, t = 0, held = 0, inView = false;
  const show = (k: number) => {
    i = (k + REELS.length) % REELS.length;
    $$('.fr', reel).forEach((f, n) => f.classList.toggle('on', n === i));
    $$('i', bars).forEach((b, n) => { b.className = n < i ? 'done' : ''; });
    const cur = $$('i', bars)[i]; void cur.offsetWidth; cur.className = 'on';
    $('#capt').textContent = REELS[i][2];
    $$('#rlist button').forEach((b, n) => b.setAttribute('aria-current', String(n === i)));
    clearTimeout(t); if (!reel.classList.contains('pause') && inView) t = window.setTimeout(() => show(i + 1), 5000);
  };
  reel.addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).closest('.act')) return; held = window.setTimeout(() => { reel.classList.add('pause'); clearTimeout(t); }, 220); });
  reel.addEventListener('pointerup', (e) => {
    if ((e.target as HTMLElement).closest('.act')) return; clearTimeout(held);
    if (reel.classList.contains('pause')) { reel.classList.remove('pause'); show(i); return; }
    const z = (e.target as HTMLElement).closest('[data-dir]') as HTMLElement | null; if (z) show(i + +(z.dataset.dir as string));
  });
  $('#rlist').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('[data-j]') as HTMLElement | null; if (b) { reel.classList.remove('pause'); show(+(b.dataset.j as string)); } });
  let likes = 2400;
  $('#like').addEventListener('click', (e) => { const b = e.currentTarget as HTMLElement, on = b.classList.toggle('liked'); b.setAttribute('aria-pressed', String(on)); likes += on ? 1 : -1; $('#lk').textContent = (likes / 1000).toFixed(1) + 'k'; if (on && !reduced) gsap.fromTo($('b', b), { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1.2,.4)' }); });
  new IntersectionObserver((es) => es.forEach((en) => { inView = en.isIntersecting; if (inView) show(i); else clearTimeout(t); }), { threshold: 0.4 }).observe(reel);
  show(0);
}

/* ---- R5: the free-week form ---- */
export function initFree() {
  const f = $<HTMLFormElement>('#fwf'), out = $('#fwOut'), go = $<HTMLButtonElement>('#fwGo');
  const KEY = 'ironhaus.free';
  const pick: Record<string, string> = {};
  ['goal', 'when'].forEach((g) => $('#' + g).addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button') as HTMLElement | null; if (!b) return;
    pick[g] = b.dataset.v as string; $$('button', $('#' + g)).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (g === 'goal') $('#goalE').textContent = '';
    keep();
  }));
  const inp = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
  const keep = () => sessionStorage.setItem(KEY, JSON.stringify({ n: inp('n').value, m: inp('m').value, ...pick }));
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY) || '{}');
    if (d.n) inp('n').value = d.n; if (d.m) inp('m').value = d.m;
    ['goal', 'when'].forEach((g) => { if (d[g]) { pick[g] = d[g]; $$('button', $('#' + g)).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === d[g]))); } });
  } catch { /* nothing saved */ }
  f.addEventListener('input', keep);
  const digits = () => inp('m').value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const check = (all: boolean) => {
    let ok = true;
    const set = (n: string, msg: string) => { const lab = inp(n).closest('.f') as HTMLElement; $('small', lab).textContent = msg; lab.classList.toggle('bad', !!msg); if (msg) ok = false; };
    if (all || inp('n').value) set('n', inp('n').value.trim().length < 2 ? 'Who should the coach ask for?' : '');
    if (all || inp('m').value) set('m', digits().length !== 10 ? 'Enter a 10-digit US mobile, e.g. (718) 555-0142' : '');
    if (all && !pick.goal) { $('#goalE').textContent = 'Pick one so the right coach texts you.'; ok = false; }
    return ok;
  };
  ['n', 'm'].forEach((n) => inp(n).addEventListener('blur', () => check(false)));
  f.addEventListener('submit', (e) => {
    e.preventDefault(); out.innerHTML = '';
    if (!check(true)) { (f.querySelector('.bad input') as HTMLInputElement | null)?.focus(); return; }
    if (!navigator.onLine) { out.innerHTML = "<div class=\"note\">You're offline, so we couldn't send it. Your details are kept on this device: tap Start my week again when you're back online.</div>"; return; }
    go.classList.add('busy'); go.innerHTML = 'Sending <em>◌</em>';
    setTimeout(() => {
      go.classList.remove('busy'); go.innerHTML = 'Start my week <em>→</em>';
      const coach = pick.goal === 'Strength' ? 'Coach Marcus' : 'Coach Dani';
      const name = esc(inp('n').value.trim().split(' ')[0]);
      out.innerHTML = `<div class="done"><span class="cap" style="color:var(--tape)">Your free week starts now</span><b>You're in, ${name}.</b>
        <p>${coach} will text ${esc(inp('m').value)} within the hour to set up your first session${pick.when ? ' (' + esc(pick.when.toLowerCase()) + ')' : ''}. Concept: nothing was sent.</p>
        <a class="tp" href="#classes">Book your first class <em>→</em></a></div>`;
      sessionStorage.removeItem(KEY); f.reset(); ['goal', 'when'].forEach((g) => { delete pick[g]; $$('button', $('#' + g)).forEach((x) => x.setAttribute('aria-pressed', 'false')); });
      if (!reduced) gsap.from('.done', { y: 30, opacity: 0, duration: 0.5, ease: 'back.out(1.6)' });
    }, 1100);
  });
}
