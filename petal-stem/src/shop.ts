// Petal & Stem: the shop. The bouquet grid (filters, search, sort), the bouquet sheet (size, day, card), the bag drawer
// with its checkout (bag → delivery → pay → done). The bag is kept in localStorage; the checkout draft in sessionStorage.
// UI states: loading (tiles shimmer until the cut-out arrives), photo error (tap to retry), zero results, empty bag,
// validation at the field, offline (pay blocked, bag kept), session expiry (same-day hold ran out), success + next step.
import { gsap } from 'gsap';
import { P, FILTERS, SZ, DAYS, ZN, zoneOf, img, srcset, eur, esc, $, $$, reduced, type Bouquet } from './data';

interface Item { id: string; size: number; day: string; card: string; q: number }

let toastT = 0;
export function toast(msg: string, ms = 3600) {
  const t = $('#toast'); $('#toastT').textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = window.setTimeout(() => t.classList.remove('on'), ms);
}

const byId = (id: string) => P.find((b) => b.id === id) as Bouquet;
const priceOf = (it: Item) => byId(it.id).p + SZ[it.size][2];

/** fly the cut-out from where it was added to the bag button */
function fly(from: HTMLElement) {
  if (reduced) return;
  const r = from.getBoundingClientRect(), t = $('#bagBtn').getBoundingClientRect();
  const g = from.cloneNode(true) as HTMLElement;
  g.style.cssText = `position:fixed;z-index:95;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;object-fit:contain;pointer-events:none;margin:0`;
  document.body.appendChild(g);
  gsap.to(g, { x: t.left + t.width / 2 - (r.left + r.width / 2), y: t.top + t.height / 2 - (r.top + r.height / 2), scale: 36 / Math.max(r.width, r.height), rotation: -25, duration: 0.8, ease: 'power3.in', onComplete: () => g.remove() });
}

/** the red button: petals burst out below it, then stream into the bag (Ian, 17 Dec 2026); resolves when they land */
function petalsToBag(btn: HTMLElement): Promise<void> {
  if (reduced) return Promise.resolve();
  const r = btn.getBoundingClientRect(), t = $('#bagBtn').getBoundingClientRect();
  const ox = r.left + r.width / 2, oy = r.bottom - 6, tx = t.left + t.width / 2, ty = t.top + t.height / 2;
  const tones = ['#B3122E', '#C8213B', '#8E0D22', '#D9344B', '#A10F28'];
  let last = 0;
  for (let i = 0; i < 22; i++) {
    const el = document.createElement('i'), w = 11 + Math.random() * 9;
    el.className = 'pf';
    el.style.cssText = `width:${w}px;height:${w * 1.25}px;left:${ox - w / 2}px;top:${oy - w * 0.6}px;--c:${tones[i % tones.length]}`;
    document.body.appendChild(el);
    // below the button if there is room; near the bottom of the screen the burst spreads sideways instead
    const room = Math.max(0, innerHeight - oy - 24), spread = room < 90 ? 1.8 : 1;
    const bx = (Math.random() - 0.5) * Math.min(340 * spread, innerWidth - 40), by = Math.min(40 + Math.random() * 110, room) - (room < 90 ? Math.random() * 60 : 0), d = Math.random() * 0.12;
    const tl = gsap.timeline({ delay: d, onComplete: () => el.remove() });
    tl.fromTo(el, { x: 0, y: 0, scale: 0.3, rotation: Math.random() * 360 }, { x: bx, y: by, scale: 1, rotation: `+=${(Math.random() - 0.5) * 260}`, duration: 0.45, ease: 'power2.out' })
      .to(el, { x: tx - ox, y: ty - oy, scale: 0.35, rotation: `+=${(Math.random() - 0.5) * 400}`, duration: 0.6 + Math.random() * 0.2, ease: 'power2.in' })
      .to(el, { opacity: 0, duration: 0.08 }, '-=0.08');
    last = Math.max(last, d + 0.45 + 0.8);
  }
  return new Promise((res) => setTimeout(res, last * 1000));
}

export function initShop() {
  // the CTRL bar at the bottom would cover the sheet's red button and the checkout buttons: hide it while either is open
  const panels = ['.sheet', '.drawer'].map((q) => document.querySelector(q)).filter(Boolean) as HTMLElement[];
  const syncBar = () => document.documentElement.classList.toggle('cdb-off', panels.some((el) => el.classList.contains('on')));
  panels.forEach((el) => new MutationObserver(syncBar).observe(el, { attributes: true, attributeFilter: ['class'] }));
  /* ---------- the bag, kept between visits; a same-day slot is held for 30 minutes ---------- */
  let bag: Item[] = [];
  const save = () => { try { localStorage.setItem('ps2.bag', JSON.stringify({ t: Date.now(), bag })); } catch { /* private mode: the bag lives for this visit */ } };
  try {
    const s = JSON.parse(localStorage.getItem('ps2.bag') || 'null') as { t: number; bag: Item[] } | null;
    if (s?.bag?.length) {
      bag = s.bag.filter((i) => P.some((b) => b.id === i.id));
      const late = (Date.now() - s.t) / 60000 > 30 && bag.some((i) => i.day === 'today');
      if (late) bag.forEach((i) => { if (i.day === 'today') i.day = 'tomorrow'; });
      setTimeout(() => toast(late ? 'Your same-day hold ran out, so we moved your bag to tomorrow. Change the day in the bag if you like.' : `Welcome back: your bag still has ${bag.length} ${bag.length === 1 ? 'bouquet' : 'bouquets'}.`, 5600), 1800);
    }
  } catch { /* a broken saved bag is dropped */ }

  /* ---------- the grid ---------- */
  const grid = $('#grid');
  let filter = 'all', q = '', sort = 'pop';
  $('#filters').innerHTML = FILTERS.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('');
  const card = (b: Bouquet, k: number) =>
    `<article class="bq" style="--k:${k}"><button class="tile ld" type="button" data-open="${b.id}" aria-label="${esc(b.n)}, ${eur(b.p)}: see options">
      <img srcset="${srcset(b.id)}" src="${img(b.id + '-640')}" sizes="(max-width:600px) 46vw, (max-width:1000px) 46vw, 31vw" alt="${esc(b.n)}: ${esc(b.stems)}" width="1200" height="1200" loading="${k < 3 ? 'eager' : 'lazy'}" decoding="async">
      ${b.t ? `<span class="flag">${b.t}</span>` : ''}<span class="err">Photo didn't load<u>Tap to try again</u></span></button>
      <div class="bi"><div><h3>${b.n}</h3><p><i>${b.it}</i> · ${b.stems}</p></div><b class="pr">${eur(b.p)}</b>
      <button class="add" type="button" data-add="${b.id}" aria-label="Add ${esc(b.n)} to the bag"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg></button></div></article>`;
  const list = () => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const l = P.filter((b) => (filter === 'all' || (filter === 'u60' ? b.p < 60 : b.c.split(' ').includes(filter)))
      && words.every((w) => `${b.n} ${b.it} ${b.stems} ${b.k}`.toLowerCase().includes(w)));
    if (sort === 'lo') l.sort((a, b) => a.p - b.p); else if (sort === 'hi') l.sort((a, b) => b.p - a.p);
    return l;
  };
  const paint = () => {
    const l = list();
    $('#count').textContent = `${l.length} of ${P.length} bouquets`;
    grid.innerHTML = l.length ? l.map(card).join('')
      : `<div class="zero"><h3>Nothing called “${esc(q.trim())}” today</h3><p>${filter !== 'all' ? 'Nothing matches in this filter. ' : ''}Try roses, sunflowers, lilies or pink, or ask us: we tie anything we have on the bench.</p><div class="zb">${['roses', 'sunflowers', 'pink'].map((w) => `<button type="button" data-try="${w}">${w}</button>`).join('')}<button type="button" data-clear>Clear the search</button></div></div>`;
    $$<HTMLImageElement>('img', grid).forEach((im) => {
      const box = im.parentElement as HTMLElement;
      const ok = () => box.classList.remove('ld', 'bad');
      if (im.complete && im.naturalWidth) ok(); else im.addEventListener('load', ok, { once: true });
      im.addEventListener('error', () => { box.classList.remove('ld'); box.classList.add('bad'); });
      if (!im.getAttribute('src')) { box.classList.remove('ld'); box.classList.add('bad'); }
    });
  };
  paint();
  $('#filters').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('[data-f]') as HTMLElement | null; if (!b) return;
    filter = b.dataset.f as string; $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); paint();
  };
  $<HTMLSelectElement>('#sort').onchange = (e) => { sort = (e.target as HTMLSelectElement).value; paint(); };
  let qt = 0;
  const find = $<HTMLInputElement>('#find');
  find.addEventListener('input', () => { clearTimeout(qt); qt = window.setTimeout(() => { q = find.value; paint(); }, 150); });
  grid.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const tr = t.closest('[data-try]') as HTMLElement | null;
    if (tr) { q = find.value = tr.dataset.try as string; filter = 'all'; $$('#filters button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === 'all'))); paint(); return; }
    if (t.closest('[data-clear]')) { q = find.value = ''; paint(); find.focus(); return; }
    const bad = t.closest('.tile.bad') as HTMLElement | null;
    if (bad) { e.stopPropagation(); const im = $<HTMLImageElement>('img', bad); bad.classList.remove('bad'); bad.classList.add('ld'); const s = im.src; im.removeAttribute('srcset'); im.src = s.split('#')[0] + (s.includes('?') ? '&' : '?') + 'r=' + Date.now(); return; }
    const add = t.closest('[data-add]') as HTMLElement | null;
    if (add) { const id = add.dataset.add as string; push({ id, size: 0, day: 'today', card: '', q: 1 }); fly($('img', add.closest('.bq') as HTMLElement)); toast(`${byId(id).n} is in your bag · Classic, today`); }
  }, true);

  /* ---------- the bouquet sheet ---------- */
  const scrim = $('#scrim'), sheet = $('#sheet'), drawer = $('#drawer');
  let cur: Bouquet = P[0], size = 0, day = 'today', lastFocus: HTMLElement | null = null;
  const close = () => {
    [scrim, sheet, drawer].forEach((el) => el.classList.remove('on'));
    sheet.setAttribute('aria-hidden', 'true'); drawer.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('lock'); lastFocus?.focus({ preventScroll: true });
  };
  const show = (el: HTMLElement) => {
    lastFocus = document.activeElement as HTMLElement; scrim.classList.add('on'); el.classList.add('on'); el.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('lock');
    setTimeout(() => ($('.x', el) as HTMLElement).focus({ preventScroll: true }), 60);
  };
  scrim.onclick = close; $$('[data-close]').forEach((b) => (b.onclick = close));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  const opts = () => {
    $('#sSize').innerHTML = SZ.map((s, i) => `<button type="button" data-z="${i}" aria-pressed="${i === size}"><b>${s[0]}</b><small>${s[1]}</small><span>${eur(cur.p + s[2])}</span></button>`).join('');
    $('#sDay').innerHTML = DAYS.map(([k, l]) => `<button type="button" data-d="${k}" aria-pressed="${k === day}">${l}</button>`).join('');
    $('#sPrice').textContent = eur(cur.p + SZ[size][2]);
    $('#sNote').textContent = cur.id === 'amore' && day === 'today' ? 'Forty long-stem roses take a morning to tie: we deliver this one from tomorrow.' : day === 'today' ? 'Order by 14:00 and it arrives this afternoon.' : day === 'tomorrow' ? 'It leaves the studio tomorrow morning.' : "Pick the date at checkout; we'll hold it for you.";
  };
  $('#sSize').onclick = (e) => { const b = (e.target as HTMLElement).closest('[data-z]') as HTMLElement | null; if (b) { size = +(b.dataset.z as string); opts(); } };
  $('#sDay').onclick = (e) => { const b = (e.target as HTMLElement).closest('[data-d]') as HTMLElement | null; if (b) { day = b.dataset.d as string; opts(); } };
  const sCard = $<HTMLTextAreaElement>('#sCard');
  sCard.addEventListener('input', () => ($('#sCc').textContent = `${sCard.value.length} / 140`));
  const open = (id: string) => {
    cur = byId(id); size = 0; day = cur.id === 'amore' ? 'tomorrow' : 'today';
    const im = $<HTMLImageElement>('#sImg'); im.srcset = srcset(cur.id); im.sizes = '(max-width:820px) 80vw, 480px'; im.src = img(cur.id + '-1200'); im.alt = cur.n;
    $('#sKick').textContent = `${cur.it}${cur.t ? ' · ' + cur.t : ''}`; $('#sTitle').textContent = cur.n; $('#sStems').textContent = cur.stems; $('#sDesc').textContent = cur.d;
    sCard.value = ''; $('#sCc').textContent = '0 / 140'; opts(); show(sheet);
  };
  document.addEventListener('click', (e) => { const o = (e.target as HTMLElement).closest('[data-open]') as HTMLElement | null; if (o && !o.classList.contains('bad')) open(o.dataset.open as string); });
  let busy = false;
  $('#sAdd').onclick = () => {
    if (cur.id === 'amore' && day === 'today') day = 'tomorrow';
    if (busy) return; busy = true;
    const it = { id: cur.id, size, day, card: sCard.value.trim(), q: 1 }, btn = $('#sAdd');
    const landed = petalsToBag(btn);
    // the sheet steps aside so the petals can be seen reaching the bag; the bag opens once they land
    setTimeout(() => { scrim.classList.remove('on'); sheet.classList.remove('on'); sheet.setAttribute('aria-hidden', 'true'); }, reduced ? 0 : 380);
    landed.then(() => { push(it); busy = false; step = 0; openBag(); });
  };

  /* ---------- bag + checkout ---------- */
  function push(it: Item) {
    const same = bag.find((b) => b.id === it.id && b.size === it.size && b.day === it.day && b.card === it.card);
    if (same) same.q++; else bag.push(it);
    count();
  }
  const count = () => { const n = bag.reduce((a, b) => a + b.q, 0), el = $('#bagN'); el.textContent = String(n); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); save(); };
  $('#bagN').textContent = String(bag.reduce((a, b) => a + b.q, 0));
  const sub = () => bag.reduce((a, b) => a + priceOf(b) * b.q, 0);
  const form: Record<string, string> = (() => { try { return JSON.parse(sessionStorage.getItem('ps2.form') || '{}') as Record<string, string>; } catch { return {}; } })();
  const keep = () => { try { sessionStorage.setItem('ps2.form', JSON.stringify(form)); } catch { /* fine */ } };
  const zone = () => zoneOf(form.cap || '');
  const fee = () => { const z = zone(); return z ? ZN[z][1] : 0; };
  let step = 0;
  const openBag = () => { show(drawer); draw(); };
  $('#bagBtn').onclick = () => { step = 0; openBag(); };
  const btn = (id: string, label: string, cls = '') => `<button class="b full ${cls}" id="${id}" type="button">${label}</button>`;
  function draw() {
    $$('.steps span').forEach((s) => s.classList.toggle('on', +(s.dataset.s as string) <= step));
    const db = $('#db'), df = $('#df');
    if (step === 0) {
      $('#dTitle').textContent = 'Your bag';
      db.innerHTML = bag.length ? bag.map((it, i) => { const b = byId(it.id); return `<div class="li"><img src="${img(b.id + '-640')}" alt=""><div><b>${esc(b.n)}</b><small>${SZ[it.size][0]} · ${DAYS.find((d) => d[0] === it.day)?.[1]}${it.card ? ' · card: “' + esc(it.card) + '”' : ''}</small><span class="pr">${eur(priceOf(it) * it.q)}</span></div><div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One less ${esc(b.n)}">−</button><span>${it.q}</span><button type="button" data-q="${i}" data-d="1" aria-label="One more ${esc(b.n)}">+</button></div></div>`; }).join('')
        : `<div class="empty"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30"/><path d="M28 34c4-6 20-6 24 0M30 48c6 6 14 6 20 0"/></svg><h4>Your bag is empty</h4><p>Pick one of today's fifteen bouquets. Everything is tied the morning it leaves.</p></div>`;
      df.innerHTML = bag.length ? `<div class="tot big"><span>Bouquets</span><span>${eur(sub())}</span></div>${btn('go', 'Delivery details →')}` : btn('browse', "See today's bouquets");
    } else if (step === 1) {
      $('#dTitle').textContent = 'Where to?';
      db.innerHTML = `<label class="f">Who it's for<input id="fN" autocomplete="off" value="${esc(form.n || '')}"><small></small></label>
        <label class="f">Their mobile<input id="fM" type="tel" inputmode="tel" placeholder="+39 333 123 4567" value="${esc(form.m || '')}"><small></small></label>
        <label class="f">Street and number<input id="fA" placeholder="Via de' Serragli 12, buzzer Bianchi" value="${esc(form.a || '')}"><small></small></label>
        <label class="f">Postcode (CAP)<input id="fC" inputmode="numeric" maxlength="5" placeholder="50125" value="${esc(form.cap || '')}"><small></small></label>
        ${bag.some((i) => i.day === 'later') ? `<label class="f">Delivery date<input id="fD" type="date" value="${esc(form.d || '')}"><small></small></label>` : ''}`;
      const sum = () => (df.innerHTML = `<div class="tot"><span>Bouquets</span><span>${eur(sub())}</span></div><div class="tot"><span>Delivery by bike</span><span>${zone() ? eur(fee()) : '—'}</span></div><div class="tot big"><span>Total</span><span>${eur(sub() + fee())}</span></div>${btn('go', 'Continue to payment →')}`);
      ([['#fN', 'n'], ['#fM', 'm'], ['#fA', 'a'], ['#fC', 'cap'], ['#fD', 'd']] as const).forEach(([s, k]) => {
        const el = $<HTMLInputElement>(s); if (!el) return;
        el.addEventListener('input', () => { form[k] = el.value; keep(); if (k === 'cap') sum(); if ((el.closest('.f') as HTMLElement).classList.contains('bad')) check(); });
      });
      sum();
    } else if (step === 2) {
      $('#dTitle').textContent = 'Payment';
      db.innerHTML = `<div class="pay">${[['card', 'Card'], ['Apple Pay', 'Apple Pay'], ['Satispay', 'Satispay']].map(([v, l], i) => `<label><input type="radio" name="pm" value="${v}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</div>
        <p class="note" id="payNote">You'll pay on a secure payment page. We never see or keep your card details.</p>`;
      df.innerHTML = `<div class="tot big"><span>Total</span><span>${eur(sub() + fee())}</span></div>${btn('go', 'Pay ' + eur(sub() + fee()))}`;
    } else {
      const no = 'PS-' + (2042 + Math.floor(Math.random() * 50));
      $('#dTitle').textContent = 'Grazie!';
      db.innerHTML = `<div class="done"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30"/><path d="M27 41l9 9 18-20"/></svg><h4>Order ${no} is in</h4>
        <p>We'll text ${esc(form.n || 'them')} a photo of the bouquet before it leaves the studio, and you'll get a message when it's delivered.</p>
        <p class="note">Next: track it any time with <b>${no}</b> at the bottom of this page. This is a concept, so no payment was taken and nothing was sent.</p></div>`;
      df.innerHTML = btn('again', 'Back to the bouquets');
      bag = []; count(); try { sessionStorage.removeItem('ps2.form'); } catch { /* fine */ }
    }
    if (!reduced) gsap.from(db.children, { y: 14, opacity: 0, duration: 0.4, stagger: 0.04, ease: 'power3.out' });
  }
  const check = () => {
    const cap = (form.cap || '').trim(), z = zoneOf(cap);
    const rules: [string, string][] = [
      ['#fN', (form.n || '').trim() ? '' : 'Who should we give it to?'],
      ['#fM', (form.m || '').replace(/\D/g, '').length >= 9 ? '' : 'A mobile number, so the rider can call: e.g. +39 333 123 4567'],
      ['#fA', (form.a || '').trim().length > 4 ? '' : 'The street, number and the name on the buzzer'],
      ['#fC', !/^\d{5}$/.test(cap) ? 'Five digits, e.g. 50125' : z ? '' : `We don't ride to ${cap} yet. We deliver across Florence, Fiesole, Bagno a Ripoli, Sesto and Scandicci.`],
    ];
    if ($('#fD')) { const d = form.d ? new Date(form.d) : null, t = new Date(); t.setHours(0, 0, 0, 0); rules.push(['#fD', !d ? 'Pick a day' : d <= t ? 'Pick a day after today' : '']); }
    let ok = true;
    rules.forEach(([s, m]) => { const f = $(s).closest('.f') as HTMLElement; ($('small', f) as HTMLElement).textContent = m; f.classList.toggle('bad', !!m); if (m) ok = false; });
    return ok;
  };
  $('#db').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-q]') as HTMLElement | null; if (!b) return;
    const i = +(b.dataset.q as string); bag[i].q += +(b.dataset.d as string);
    if (bag[i].q < 1) bag.splice(i, 1);
    count(); draw();
  });
  $('#df').addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!t) return;
    if (t.id === 'browse' || t.id === 'again') { step = 0; close(); if (t.id === 'browse') $('#bouquets').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); return; }
    if (t.id !== 'go') return;
    if (step === 1 && !check()) { ($('.f.bad input') as HTMLElement)?.focus(); return; }
    if (step === 2) {
      form.pm = $<HTMLInputElement>('[name=pm]:checked').value;
      const note = $('#payNote');
      if (!navigator.onLine) { note.className = 'note warn'; note.textContent = "You're offline, so the payment page can't open. Your bag and details are saved: tap Pay again when you're back online."; return; }
      t.textContent = 'Opening ' + form.pm + '…'; t.disabled = true;
      setTimeout(() => { step = 3; draw(); }, 1100);
      return;
    }
    step++; draw();
  });
}
