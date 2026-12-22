// The free roof check form, with every state a real booking form needs:
// empty, inline validation, ZIP lookup (and its zero-results state), location (and permission denied),
// sending, slow network, offline, error with retry, session expiry (the draft is kept), and success with a next step.
// This is a concept: nothing leaves the browser. ?fail=1 shows the error state, ?slow=1 the slow-network state.
import { gsap } from 'gsap';
import { $, $$, Seg, reduce } from './ui';

const DRAFT = 'solea.roofcheck.draft';
const SESSION_MIN = 30;
const PHX = { lat: 33.4484, lon: -112.074 };
// ZIP prefixes of the Phoenix metro (Maricopa and Pinal counties)
const COVERED = /^85(0[0-9]|1[0-9]|2[0-9]|3[0-9]|4[0-2]|5[0-9]|6[0-9]|7[0-5])/;

type Field = 'name' | 'email' | 'zip' | 'phone' | 'bill';

export function roofCheck(getBill: () => number) {
  const form = $<HTMLFormElement>('#rc');
  const q = new URLSearchParams(location.search);
  const inp = (n: Field) => $<HTMLInputElement>(`[name=${n}]`, form);
  const box = (n: Field) => inp(n).closest('.fld2') as HTMLElement;
  const send = $<HTMLButtonElement>('#send'), lb = $('.lb', send), ld = $('.ld', send);
  const notes = { off: $('#nOffline'), restore: $('#nRestore'), err: $('#nError'), slow: $('#nSlow') };
  const zipr = $('#zipr');
  const when = new Seg($('[data-seg=when]', form), () => save());
  let busy = false, billTouched = false, lastEdit = 0, expiredShown = false;

  const show = (el: HTMLElement, on: boolean) => el.classList.toggle('on', on);

  /* ---- validation, inline at the field ---- */
  const rules: Record<Field, (v: string) => boolean> = {
    name: (v) => v.trim().length >= 2,
    email: (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()),
    zip: (v) => /^\d{5}$/.test(v),
    phone: (v) => !v.trim() || v.replace(/\D/g, '').replace(/^1/, '').length === 10,
    bill: (v) => { const n = Number(v.replace(/[^\d.]/g, '')); return !v.trim() || (n >= 20 && n <= 5000); },
  };
  const check = (n: Field) => {
    const ok = rules[n](inp(n).value);
    box(n).classList.toggle('bad', !ok);
    inp(n).setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  (['name', 'email', 'zip', 'phone', 'bill'] as Field[]).forEach((n) => {
    const el = inp(n);
    el.setAttribute('aria-describedby', `e${n[0].toUpperCase()}${n.slice(1)}${n === 'zip' ? ' zipr' : ''}`);
    el.addEventListener('blur', () => { if (el.value) check(n); });
    el.addEventListener('input', () => {
      lastEdit = Date.now();
      if (box(n).classList.contains('bad')) check(n);
      if (n === 'bill') billTouched = true;
      if (n === 'zip') { el.value = el.value.replace(/\D/g, '').slice(0, 5); zipLookup(); }
      save();
    });
  });

  /* ---- ZIP lookup: covered, or zero results with a way forward ---- */
  function zipLookup() {
    const z = inp('zip').value;
    zipr.className = 'zipr';
    if (z.length < 5) { zipr.textContent = 'We cover the Phoenix metro area.'; return; }
    if (COVERED.test(z)) { zipr.classList.add('ok'); zipr.textContent = `✓ ${z} is in our area. A crew can be there this week.`; }
    else { zipr.classList.add('no'); zipr.innerHTML = `No crews near ${z} yet: we only install around Phoenix. <a href="#check" id="wait">Tell me when you're nearby</a>`; $('#wait').addEventListener('click', (e) => { e.preventDefault(); zipr.className = 'zipr ok'; zipr.textContent = `Noted. We'll email you if we start working near ${z}.`; }); }
  }

  /* ---- "use my location": works, or explains a denied permission ---- */
  $('#useLoc').addEventListener('click', () => {
    if (!('geolocation' in navigator)) { zipr.className = 'zipr no'; zipr.textContent = "This browser can't share a location. Type your ZIP instead."; return; }
    zipr.className = 'zipr'; zipr.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition((p) => {
      const km = 111 * Math.hypot(p.coords.latitude - PHX.lat, (p.coords.longitude - PHX.lon) * Math.cos((PHX.lat * Math.PI) / 180));
      if (km < 90) { zipr.className = 'zipr ok'; zipr.textContent = `✓ You're about ${Math.round(km)} km from downtown Phoenix: in our area. Add your ZIP so we find the right roof.`; }
      else { zipr.className = 'zipr no'; zipr.textContent = `You're about ${Math.round(km).toLocaleString('en-US')} km from Phoenix, outside our area. Booking for a home there? Type its ZIP.`; }
      inp('zip').focus();
    }, (err) => {
      zipr.className = 'zipr no';
      zipr.textContent = err.code === err.PERMISSION_DENIED
        ? 'Location is blocked for this site. Allow it in your browser settings, or just type your ZIP.'
        : "We couldn't find your location. Type your ZIP instead.";
      inp('zip').focus();
    }, { timeout: 8000, maximumAge: 600000 });
  });

  /* ---- the draft: saved as you type, restored on return; an old one means the session expired ---- */
  function save() {
    try { localStorage.setItem(DRAFT, JSON.stringify({ t: Date.now(), when: when.value, ...Object.fromEntries((['name', 'email', 'zip', 'phone', 'bill'] as Field[]).map((n) => [n, inp(n).value])) })); } catch { /* private mode: no draft */ }
  }
  function restore() {
    let d: Record<string, string> & { t?: number } | null = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch { d = null; }
    if (!d || !(d.name || d.email || d.zip)) return;
    (['name', 'email', 'zip', 'phone', 'bill'] as Field[]).forEach((n) => { if (d![n]) inp(n).value = d![n]; });
    if (d.bill) billTouched = true;
    if (d.when) when.pick(d.when, true);
    zipLookup();
    const old = Date.now() - (d.t || 0) > SESSION_MIN * 60000;
    $('#nRestoreT').textContent = old ? 'Your last visit timed out, so we kept your answers. Check them and send.' : 'We kept your answers from last time.';
    show(notes.restore, true);
  }
  $('#clearDraft').addEventListener('click', () => {
    try { localStorage.removeItem(DRAFT); } catch { /* ignore */ }
    form.reset(); billTouched = false; syncBill(); zipLookup(); show(notes.restore, false);
    $$('.bad', form).forEach((b) => b.classList.remove('bad'));
    inp('name').focus();
  });
  // left the form half-filled for a long time: the session expires but the answers stay
  setInterval(() => {
    if (!expiredShown && lastEdit && Date.now() - lastEdit > SESSION_MIN * 60000) {
      expiredShown = true;
      $('#nRestoreT').textContent = 'This page sat for a while and your session timed out. Your answers are saved: check them and send.';
      show(notes.restore, true);
    }
  }, 60000);

  // the bill follows the savings slider until you type your own
  function syncBill() { if (!billTouched) inp('bill').value = `$${getBill()}`; }

  /* ---- offline ---- */
  const net = () => {
    show(notes.off, !navigator.onLine);
    $('#sendHint').textContent = navigator.onLine ? 'Takes a minute. No card, no deposit.' : "Offline: we'll keep your answers until you're back.";
  };
  addEventListener('online', net); addEventListener('offline', net);

  /* ---- the send button: label out, the pill folds to a circle, a sun rises in it ---- */
  function busyOn(on: boolean) {
    busy = on;
    send.disabled = on;
    form.setAttribute('aria-busy', String(on));
    $$<HTMLInputElement>('input, .seg button, .loc', form).forEach((el) => { (el as HTMLInputElement).disabled = on; });
    if (reduce) { lb.style.opacity = on ? '0' : '1'; ld.style.opacity = on ? '1' : '0'; return; }
    if (on) {
      const w = send.offsetWidth;
      gsap.timeline()
        .to(lb, { yPercent: -120, autoAlpha: 0, duration: 0.3, ease: 'power2.in' })
        .fromTo(send, { width: w }, { width: 58, minWidth: 58, padding: 0, duration: 0.45, ease: 'power3.inOut' }, 0.1)
        .fromTo(ld, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.4)
        .fromTo($('i', ld), { y: 26 }, { y: 0, duration: 0.6, ease: 'back.out(2)' }, 0.4)
        .to($('i', ld), { scale: 1.25, repeat: -1, yoyo: true, duration: 0.6, ease: 'sine.inOut' });
    } else {
      gsap.killTweensOf($('i', ld));
      gsap.timeline()
        .to(ld, { autoAlpha: 0, duration: 0.2 })
        .to(send, { width: 'auto', minWidth: 230, padding: '0 28px', duration: 0.45, ease: 'power3.inOut', clearProps: 'width,minWidth,padding' })
        .to(lb, { yPercent: 0, autoAlpha: 1, duration: 0.35, ease: 'power3.out' }, '-=0.15');
    }
  }

  async function fakeRequest(): Promise<void> {
    const slow = q.has('slow') || ((navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType || '').includes('2g');
    const t = window.setTimeout(() => show(notes.slow, true), 3500);
    await new Promise((r) => setTimeout(r, slow ? 6000 : 1500));
    clearTimeout(t); show(notes.slow, false);
    if (!navigator.onLine) throw new Error('offline');
    if (q.has('fail')) throw new Error('503');
  }

  async function submit() {
    if (busy) return;
    show(notes.err, false);
    const bad = (['name', 'email', 'zip', 'phone', 'bill'] as Field[]).filter((n) => !check(n));
    if (bad.length) {
      inp(bad[0]).focus();
      if (!reduce) gsap.fromTo(box(bad[0]), { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
      return;
    }
    if (!navigator.onLine) { net(); notes.off.focus?.(); return; }
    save();
    busyOn(true);
    try {
      await fakeRequest();
      done();
    } catch (e) {
      busyOn(false);
      const off = (e as Error).message === 'offline';
      $('#nErrorT').textContent = off
        ? 'The connection dropped while sending. Your answers are saved; try again when you are back online.'
        : "We couldn't reach our booking system (error 503). Your answers are saved: try again in a minute.";
      show(notes.err, true);
      $<HTMLButtonElement>('#retry').focus();
    }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
  $('#retry').addEventListener('click', submit);

  /* ---- success, with the next step ---- */
  function done() {
    const name = inp('name').value.trim().split(/\s+/)[0];
    try { localStorage.removeItem(DRAFT); } catch { /* ignore */ }
    $('#doneH').textContent = `You're booked, ${name}.`;
    $('#doneP').textContent = `Tonight we look at your roof on satellite. By 10 AM tomorrow you'll get an email at ${inp('email').value.trim()} to pick a ${when.value} for the 30-minute visit.`;
    const start = new Date(Date.now() + 86400000); start.setUTCHours(17, 0, 0, 0); // 10 AM Phoenix tomorrow
    const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soléa concept//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@solea.example`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + 1800000))}`, 'SUMMARY:Soléa: pick a time for your roof check', 'DESCRIPTION:Look out for our email to set the 30-minute visit.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    $<HTMLAnchorElement>('#ics').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    const kids = [...form.children].filter((c) => c.id !== 'done') as HTMLElement[];
    const d = $('#done');
    const tl = gsap.timeline();
    tl.to(kids, { autoAlpha: 0, y: -10, duration: reduce ? 0 : 0.35, stagger: reduce ? 0 : 0.02, onComplete: () => { kids.forEach((k) => (k.style.display = 'none')); d.classList.add('on'); d.focus(); } });
    if (!reduce) {
      tl.from('#done .seal', { y: 60, scale: 0.4, duration: 0.9, ease: 'back.out(1.8)' })
        .fromTo('#done .seal path', { strokeDasharray: 30, strokeDashoffset: 30 }, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' }, '-=0.35')
        .from(['#done h3', '#done p', '#done .row'], { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, '-=0.4');
    }
  }
  $('#again').addEventListener('click', () => {
    const d = $('#done');
    d.classList.remove('on');
    [...form.children].forEach((c) => { (c as HTMLElement).style.display = ''; gsap.set(c, { clearProps: 'opacity,visibility,transform' }); });
    $$('.note', form).forEach((n) => n.classList.remove('on'));
    form.reset(); billTouched = false; syncBill(); zipLookup(); if (busy || send.style.width) busyOn(false); net();
    inp('name').focus();
  });

  restore();
  syncBill();
  net();
  return { syncBill };
}
