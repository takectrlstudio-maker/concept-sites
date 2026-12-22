// Petal & Stem (concept): page script. The rose hero (hero.ts), the shop (shop.ts), and here: the menu, section reveals,
// the postcode check, the wedding enquiry, order tracking, and the offline / slow-network notices.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ZN, zoneOf, $, $$, reduced, esc } from './data';
import { initHero } from './hero';
import { initShop, toast } from './shop';

gsap.registerPlugin(ScrollTrigger);
initHero(reduced);
initShop();

/* ---- mobile menu ---- */
const burger = $('#burger'), mnav = $('#mnav');
const setMenu = (o: boolean) => {
  mnav.classList.toggle('on', o); burger.setAttribute('aria-expanded', String(o)); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('lock', o);
  if (o && !reduced) gsap.from($$('a', mnav), { y: 30, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', delay: 0.1 });
};
burger.onclick = () => setMenu(burger.getAttribute('aria-expanded') !== 'true');
$$('a', mnav).forEach((a) => (a.onclick = () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---- reveals: headings rise, the grid's tiles come up one after another ---- */
if (!reduced) {
  $$('[data-up]').forEach((el) => gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
  ScrollTrigger.create({ trigger: '#grid', start: 'top 92%', once: true, onEnter: () => $('#grid').classList.add('go') });
  // the bench photos drift a little against the scroll
  $$('.bench figure img').forEach((im, i) => gsap.fromTo(im, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: im.parentElement as Element, scrub: 0.6 + (i % 3) * 0.2 } }));
} else $('#grid').classList.add('go');

/* ---- delivery: check a postcode ---- */
$('#capForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $<HTMLInputElement>('#cap').value.trim(), out = $('#capOut'), f = $('#capForm');
  f.classList.remove('bad'); out.className = 'capout';
  if (!/^\d{5}$/.test(v)) { f.classList.add('bad'); out.textContent = 'A Florence postcode has five digits, e.g. 50125.'; return; }
  const z = zoneOf(v);
  if (!z) { out.classList.add('no'); out.innerHTML = `We don't ride to <b>${esc(v)}</b> yet. Order for pick-up at the studio on Via de' Serragli, or send it to someone in town.`; return; }
  const [name, fee, when] = ZN[z];
  out.classList.add('yes');
  out.innerHTML = `<b>${esc(v)} · ${name}</b> Delivery by bike, $${fee}. ${when === 'today' ? 'Order by 14:00 and it arrives today.' : 'It arrives tomorrow morning.'}`;
  $$('.zones li').forEach((li) => li.classList.toggle('on', li.dataset.z === z));
});

/* ---- weddings: the enquiry form, with the draft kept in this tab ---- */
{
  const fm = $<HTMLFormElement>('#wed'), K = 'ps2.wed';
  const fields = $$<HTMLInputElement>('input, textarea, select', fm);
  try { const d = JSON.parse(sessionStorage.getItem(K) || '{}') as Record<string, string>; fields.forEach((f) => { if (d[f.name]) f.value = d[f.name]; }); } catch { /* fine */ }
  const keep = () => { const d: Record<string, string> = {}; fields.forEach((f) => (d[f.name] = f.value)); try { sessionStorage.setItem(K, JSON.stringify(d)); } catch { /* fine */ } };
  const rules: Record<string, (v: string) => string> = {
    names: (v) => (v.trim() ? '' : 'Your names, so we know who we are talking to'),
    date: (v) => { if (!v) return 'The date, even a rough one'; const d = new Date(v), t = new Date(); t.setDate(t.getDate() + 30); return d < t ? 'We need at least 30 days for a wedding: for sooner, call the studio' : ''; },
    venue: (v) => (v.trim() ? '' : 'Where it is: a church, a villa, a terrace'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'An email we can reply to, e.g. bea@gmail.com'),
  };
  const check = (f: HTMLInputElement) => { const r = rules[f.name]; if (!r) return true; const m = r(f.value); const w = f.closest('.f') as HTMLElement; ($('small', w) as HTMLElement).textContent = m; w.classList.toggle('bad', !!m); return !m; };
  fields.forEach((f) => { f.addEventListener('input', () => { keep(); if ((f.closest('.f') as HTMLElement)?.classList.contains('bad')) check(f); }); f.addEventListener('blur', () => f.value && check(f)); });
  fm.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); return; }
    const out = $('#wedOut'), b = $<HTMLButtonElement>('button[type=submit]', fm);
    if (!navigator.onLine) { out.className = 'note warn'; out.textContent = "You're offline, so this can't be sent yet. We've kept everything you wrote: send it again when you're back online."; return; }
    b.disabled = true; b.textContent = 'Sending…'; out.className = 'note'; out.textContent = '';
    setTimeout(() => {
      const names = esc((fm.elements.namedItem('names') as HTMLInputElement).value.trim());
      fm.outerHTML = `<div class="wdone"><h3>Grazie, ${names}.</h3><p>Chiara, our wedding florist, will reply within two working days with three ideas and a first price. Next: send her a few photos of the venue by replying to her email.</p><p class="note">This is a concept: nothing was sent.</p></div>`;
      try { sessionStorage.removeItem(K); } catch { /* fine */ }
    }, 1000);
  });
}

/* ---- track an order: found, not found, someone else's (permission denied), bad input ---- */
$('#track').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $<HTMLInputElement>('#trkN').value.trim().toUpperCase(), out = $('#trk');
  out.className = 'trk';
  if (!/^PS-\d{4}$/.test(v)) { out.classList.add('bad'); out.textContent = v ? 'Order numbers look like PS-2041: "PS-" and four digits.' : 'Enter the order number from your text message, e.g. PS-2041.'; return; }
  if (!navigator.onLine) { out.classList.add('bad'); out.textContent = "You're offline. Try again when you're back online."; return; }
  out.textContent = 'Looking it up…';
  setTimeout(() => {
    if (v === 'PS-1999') { out.classList.add('bad'); out.textContent = 'That order was placed from another phone number, so we can only show it there. Ask the sender, or reply to your order text.'; return; }
    const n = +v.slice(3);
    if (n >= 2040 && n <= 2092) out.innerHTML = `<b>${v}</b> · on the bike, Oltrarno → Santo Spirito. Arriving by 17:30.`;
    else { out.classList.add('bad'); out.textContent = `We can't find ${v}. Check the number in your order text.`; }
  }, 700);
});

/* ---- links that are not part of the concept ---- */
$$('[data-demo]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); toast('This is a concept: that page is not part of it.'); }));

/* ---- offline and slow network ---- */
{
  const n = $('#netw');
  let hide = 0;
  const say = (t: string, ms = 0) => { n.textContent = t; n.classList.add('on'); clearTimeout(hide); if (ms) hide = window.setTimeout(() => n.classList.remove('on'), ms); };
  addEventListener('offline', () => say("You're offline · your bag is saved"));
  addEventListener('online', () => say('Back online', 2200));
  if (!navigator.onLine) say("You're offline · your bag is saved");
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
  const slow = () => say('Slow connection · the bouquet photos are on their way', 4200);
  if (conn?.effectiveType && /2g/.test(conn.effectiveType)) slow();
  else setTimeout(() => { if (document.readyState !== 'complete') slow(); }, 3500);
}
