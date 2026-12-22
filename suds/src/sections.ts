// The four cycles: Wash (price estimator with a programme knob and a printed ticket), Dry (four portholes),
// Fold (book a pick-up on a timer dial), Door (order tracking on an arc, ZIP check, questions).
import { gsap } from 'gsap';
import { $, $$, reduced, usd, esc, toast, S, ZIPS, STAGES } from './util';

const AREAS = 'Logan Square, Wicker Park, Bucktown, Lincoln Park and the West Loop';

export function initWash() {
  let sv = 0;
  const ANG = [-60, 0, 60], kg = $<HTMLInputElement>('#kg'), knob = $('#knob'), ptr = $('#ptr'), tkt = $('#tkt');
  const setProg = (i: number, print = true) => {
    sv = i;
    $$('#progs button').forEach((b) => b.setAttribute('aria-pressed', String(+(b.dataset.s as string) === i)));
    knob.setAttribute('aria-valuenow', String(i)); knob.setAttribute('aria-valuetext', S[i][0]);
    gsap.to(ptr, { rotation: ANG[i], duration: reduced ? 0 : 0.6, ease: 'back.out(3)' });
    const com = i === 2, was = kg.max === '10';
    if (com && !was) { kg.min = '1'; kg.max = '10'; kg.value = '2'; } else if (!com && was) { kg.min = '10'; kg.max = '60'; kg.value = '18'; }
    $('#kgL').textContent = com ? 'Pieces' : 'Weight · minimum 10 lb';
    ($('#sSel') as HTMLSelectElement).selectedIndex = i;
    est(print);
  };
  function est(print: boolean) {
    const n = +kg.value, com = sv === 2, base = n * S[sv][1];
    const adds = $$<HTMLInputElement>('#adds input:checked'), add = adds.reduce((a, i) => a + +i.value, 0);
    const del = !com && n <= 20 ? 5.99 : 0, ex = adds.some((i) => 'ex' in i.dataset);
    $('#kgO').textContent = com ? `${n} PC` : `${n} LB`;
    const r = new Date(Date.now() + (ex ? 8 : 24) * 3600e3);
    tkt.innerHTML = `<h4>Your ticket</h4><span style="font-size:11.5px;color:#6d747c">SUDS · CHICAGO · ESTIMATE</span>
      <div class="r"><span>${S[sv][0]} · ${com ? n + ' pc' : n + ' lb'}</span><span>${usd(base)}</span></div>
      ${adds.map((i) => `<div class="r"><span>${i.dataset.n}</span><span>${usd(+i.value)}</span></div>`).join('')}
      <div class="r"><span>Pick-up &amp; delivery</span><span>${del ? usd(del) : 'Free'}</span></div>
      <div class="t"><span>Total</span><span>${usd(base + add + del)}</span></div>
      <div class="ready">Ready by ${r.toLocaleDateString('en-US', { weekday: 'short' })} ${r.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} if we pick up now</div>
      <a class="kb" href="#fold" id="useEst"><i></i>Book this</a>
      <small>${del ? 'Free pick-up over 20 lb. ' : ''}We weigh it at pick-up and text the final price before washing. Sample prices for this concept.</small><div class="bar" aria-hidden="true"></div>`;
    if (print && !reduced) gsap.fromTo(tkt, { y: -tkt.offsetHeight * 0.6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.7, ease: 'steps(9)' });
  }
  $('#progs').onclick = (e) => { const b = (e.target as HTMLElement).closest('[data-s]') as HTMLElement | null; if (b) setProg(+(b.dataset.s as string)); };
  kg.oninput = () => est(false);
  kg.onchange = () => est(false);
  $('#adds').onchange = () => est(true);
  // the knob turns by drag (to the nearest programme) or arrow keys
  let dragging = false;
  const angleAt = (e: PointerEvent) => { const r = knob.getBoundingClientRect(); return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180) / Math.PI; };
  knob.addEventListener('pointerdown', (e) => { dragging = true; knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', (e) => { if (!dragging) return; const a = Math.max(-75, Math.min(75, angleAt(e))); gsap.set(ptr, { rotation: a }); });
  knob.addEventListener('pointerup', (e) => { if (!dragging) return; dragging = false; const a = angleAt(e); const i = a < -30 ? 0 : a > 30 ? 2 : 1; setProg(i); });
  knob.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setProg(Math.min(2, sv + 1)); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setProg(Math.max(0, sv - 1)); }
  });
  setProg(0, false);
}

export function initDry() {
  $$<HTMLImageElement>('.gl img').forEach((img) => {
    const gl = img.parentElement as HTMLElement;
    const ok = () => gl.classList.remove('ld');
    if (img.complete && img.naturalWidth) ok(); else img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', () => { gl.classList.remove('ld'); gl.classList.add('err'); });
  });
}

export function initFold() {
  const now = new Date(), SL = [8, 10, 12, 14, 16, 18], ANG = [-125, -75, -25, 25, 75, 125];
  const draft = (() => { try { return JSON.parse(sessionStorage.getItem('suds.bk') || '{}') as Record<string, string>; } catch { return {}; } })();
  let day = 0, slot: number | null = null, held = 0, mine = '';
  const f = $<HTMLFormElement>('#bk');
  (['n', 'm', 'a'] as const).forEach((k) => { if (draft[k]) (f.elements.namedItem(k) as HTMLInputElement).value = draft[k]; });
  f.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement; if (!t.name) return;
    draft[t.name] = t.value; try { sessionStorage.setItem('suds.bk', JSON.stringify(draft)); } catch { /* fine */ }
    if (t.closest('.f')?.classList.contains('bad')) check(false);
  });
  $('#days').innerHTML = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return `<button type="button" data-d="${i}" aria-pressed="${i === 0}"><small>${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-US', { weekday: 'short' })}</small><b>${d.getDate()}</b></button>`; }).join('');
  const label = (h: number) => `${h > 12 ? h - 12 : h}–${h + 2 > 12 ? h + 2 - 12 : h + 2} ${h + 2 >= 12 ? 'PM' : 'AM'}`;
  const timer = $('#timer'), hand = $('#hand');
  const paint = () => {
    $$('.s', timer).forEach((b) => b.remove());
    SL.forEach((h, i) => {
      const past = day === 0 && h <= now.getHours() + 1, full = (day * 3 + i) % 5 === 3;
      const b = document.createElement('button'); b.type = 'button'; b.className = 's'; b.dataset.h = String(h);
      b.textContent = full ? 'Full' : label(h); b.disabled = past || full; b.setAttribute('aria-pressed', String(slot === h));
      b.setAttribute('aria-label', `${label(h)}${past ? ', passed' : full ? ', full' : ''}`);
      const a = (ANG[i] * Math.PI) / 180, R = timer.offsetWidth * 0.43;
      b.style.transform = `translate(${(Math.sin(a) * R).toFixed(1)}px,${(-Math.cos(a) * R).toFixed(1)}px)`;
      timer.appendChild(b);
    });
    $('#slotT').textContent = slot === null ? 'Turn me' : label(slot);
  };
  paint(); addEventListener('resize', paint);
  $('#days').onclick = (e) => {
    const b = (e.target as HTMLElement).closest('[data-d]') as HTMLElement | null; if (!b) return;
    day = +(b.dataset.d as string); slot = null; $$('#days button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    gsap.to(hand, { rotation: -170, duration: reduced ? 0 : 0.7, ease: 'back.out(2)' }); paint();
  };
  gsap.set(hand, { rotation: -170 });
  timer.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('.s') as HTMLButtonElement | null; if (!b || b.disabled) return;
    slot = +(b.dataset.h as string); held = Date.now();
    gsap.to(hand, { rotation: ANG[SL.indexOf(slot)], duration: reduced ? 0 : 0.8, ease: 'back.out(2.5)' });
    paint(); $('#bkOut').innerHTML = '';
  });
  const out = $('#bkOut');
  const check = (all = true) => {
    let ok = true;
    const zip = (f.a.value.match(/\b6\d{4}\b/) || [''])[0];
    const rules: [string, string][] = [
      ['n', f.n.value.trim() ? '' : 'Who should the driver ask for?'],
      ['m', f.m.value.replace(/\D/g, '').length >= 10 ? '' : 'Enter a 10-digit mobile, e.g. (312) 555-0123'],
      ['a', f.a.value.trim().length < 6 ? 'Add your street, apartment and ZIP' : !zip ? 'Add your ZIP code so we know which driver comes' : !ZIPS[zip] ? `We don't reach ${zip} yet. We pick up in ${AREAS}.` : ''],
    ];
    rules.forEach(([k, m]) => { const el = (f.elements.namedItem(k) as HTMLInputElement).closest('.f') as HTMLElement; const sm = $('small', el); sm.textContent = m; sm.className = ''; el.classList.toggle('bad', !!m); if (m) ok = false; });
    if (all && ok && zip) { const sm = $('small', (f.a as HTMLInputElement).closest('.f') as HTMLElement); sm.textContent = `${ZIPS[zip]}: driver runs there every day`; sm.className = 'ok'; }
    return ok;
  };
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = check();
    if (slot === null) { out.innerHTML = '<div class="note err">Pick a slot on the timer first: tap one of the times around it.</div>'; return; }
    if (!ok) { ($('.f.bad input', f) as HTMLInputElement)?.focus(); return; }
    if (Date.now() - held > 10 * 60e3) { out.innerHTML = `<div class="note err">We held ${label(slot)} for 10 minutes and the hold ran out. It's still free: tap it on the timer again. Your details are kept.</div>`; slot = null; paint(); return; }
    if (!navigator.onLine) { out.innerHTML = "<div class=\"note err\">You're offline, so we couldn't book it. Your details are saved on this phone: tap Book again when you're back online.</div>"; return; }
    const btn = $('#bkGo'); btn.classList.add('busy'); (btn as HTMLButtonElement).disabled = true; btn.lastChild!.textContent = 'Booking…';
    setTimeout(() => {
      btn.classList.remove('busy'); (btn as HTMLButtonElement).disabled = false; btn.lastChild!.textContent = 'Book the pick-up';
      mine = 'SD-' + (3000 + Math.floor((Date.now() / 1000) % 6000));
      const d = new Date(now); d.setDate(d.getDate() + day);
      out.innerHTML = `<div class="done"><span class="mono" style="color:var(--lcdT)">Booked · your code</span><div class="code">${mine}</div>
        <p>${esc(f.n.value.trim())}, a driver comes ${d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}, ${label(slot as number)}. We'll text this code to ${esc(f.m.value.trim())}. Concept only: nothing was booked.</p>
        <a class="kb" href="#door" id="toTrack"><i></i>Track it</a></div>`;
      if (!reduced) gsap.from('.done', { y: 30, opacity: 0, duration: 0.6, ease: 'back.out(2)' });
      sessionStorage.removeItem('suds.bk');
      document.dispatchEvent(new CustomEvent('suds:booked', { detail: mine }));
    }, 900);
  });
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('#useEst')) toast('Programme carried over to the booking form.'); });
}

export function initDoor() {
  let mine = '';
  document.addEventListener('suds:booked', (e) => { mine = (e as CustomEvent<string>).detail; $<HTMLInputElement>('#code').value = mine; track(); });
  // the arc: six stages around a half dial
  const fg = $<SVGPathElement>('#arcFg'), L = fg.getTotalLength();
  gsap.set(fg, { strokeDasharray: L, strokeDashoffset: L });
  $('#nodes').innerHTML = STAGES.map((s, i) => {
    const a = Math.PI - (i / 5) * Math.PI, x = 260 + Math.cos(a) * 210, y = 270 - Math.sin(a) * 210;
    const tx = 260 + Math.cos(a) * 168, ty = 270 - Math.sin(a) * 168 + 4;
    return `<circle class="nd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${i === 0 ? 'start' : i === 5 ? 'end' : 'middle'}">${s[0]}</text>`;
  }).join('');
  const msg = $('#trm');
  const show = (at: number, code: string) => {
    gsap.to(fg, { strokeDashoffset: L * (1 - at / 5), duration: reduced ? 0 : 1.1, ease: 'power3.inOut' });
    $$('#nodes circle').forEach((c, i) => c.classList.toggle('on', i <= at));
    $$('#nodes text').forEach((c, i) => c.classList.toggle('on', i === at));
    $('#stgB').textContent = STAGES[at][0];
    $('#stgS').textContent = `${code} · ${code === mine && at === 0 ? 'Driver assigned, see you soon' : STAGES[at][1]}`;
  };
  const clear = () => { gsap.to(fg, { strokeDashoffset: L, duration: 0.5 }); $$('#nodes circle').forEach((c) => c.classList.remove('on')); $$('#nodes text').forEach((c) => c.classList.remove('on')); $('#stgB').textContent = '—'; $('#stgS').textContent = ''; };
  function track() {
    const c = $<HTMLInputElement>('#code').value.trim().toUpperCase();
    msg.textContent = '';
    if (!c) { clear(); msg.textContent = 'Enter the code from your text, e.g. SD-2417.'; return; }
    if (!/^SD-\d{4}$/.test(c)) { clear(); msg.textContent = 'Codes look like SD-2417: "SD-" and four digits.'; return; }
    if (!navigator.onLine) { msg.textContent = "You're offline. We'll show the latest when you're back online."; return; }
    if (c === 'SD-1999') { clear(); msg.textContent = 'That order belongs to another phone number, so we only show it there. Ask whoever booked it, or text us from that number.'; return; }
    if (+c.slice(3) < 2000) { clear(); msg.textContent = `We can't find ${c}. Check the code in your text.`; return; }
    show(c === mine ? 0 : c === 'SD-2417' ? 3 : +c.slice(3) % 6, c);
  }
  $('#trf').addEventListener('submit', (e) => { e.preventDefault(); track(); });
  // shown once the arc scrolls into view
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { track(); o.disconnect(); } }, { threshold: 0.4 }).observe($('#arc'));
  // ZIP check: a zero-result answer says where we do go
  $('#zipF').addEventListener('submit', (e) => {
    e.preventDefault();
    const z = $<HTMLInputElement>('#zip').value.trim(), o = $('#zout');
    o.className = 'zout';
    if (!/^\d{5}$/.test(z)) { o.classList.add('no'); o.textContent = 'Enter a 5-digit ZIP, e.g. 60647.'; return; }
    if (ZIPS[z]) o.innerHTML = `Yes: <b>${ZIPS[z]}</b>. Pick-ups every day, 8 AM to 8 PM.`;
    else { o.classList.add('no'); o.textContent = `Not ${z} yet. We go to ${AREAS} (60647, 60622, 60614, 60607, 60661, 60618).`; }
  });
  // questions
  const QA: [string, string][] = [
    ['Where do you pick up?', `${AREAS}. Pick-up and delivery are free over 20 lb.`],
    ['What if something gets damaged or lost?', 'We count and tag every item at pick-up. If anything goes missing, we cover it up to 10× the wash price.'],
    ['How do I pay?', "Card, Apple Pay or Google Pay, charged once we've weighed your load and texted the final price."],
    ['Do you handle delicates?', 'Yes. Tick "separate whites" or add a note at pick-up; silk and wool go to our hand-wash partner.'],
    ['What about winter coats?', 'Puffers and wool coats go to our dry-clean partner in West Town and come back in 3 days. Ask your driver at pick-up.'],
    ['Can I leave it with my doorman?', "Yes. Add a note when you book and we'll pick up and drop off at the front desk."],
  ];
  $('#qa').innerHTML = QA.map((q, i) => `<div class="qa"><button aria-expanded="false" aria-controls="qa${i}">${q[0]}<i aria-hidden="true"></i></button><div class="a" id="qa${i}" role="region"><div><p>${q[1]}</p></div></div></div>`).join('');
  $('#qa').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')); });
  $$<HTMLAnchorElement>('[data-demo]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); toast(a.dataset.demo + ' (concept)'); }));
}
