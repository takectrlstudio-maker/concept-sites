// Ironhaus (concept): helpers and the sample data the page shows.
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

let tt = 0;
export function toast(msg: string, ms = 3400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(tt); tt = window.setTimeout(() => t.classList.remove('on'), ms);
}

/** wrap each word of an element in an inline-block span, for the slam-in headlines */
export function words(el: HTMLElement): HTMLElement[] {
  if (!el.dataset.split) {
    el.innerHTML = el.innerHTML.split(/(\s+)/).map((w) => (/^\s*$/.test(w) ? w : `<span class="w">${w}</span>`)).join('');
    el.dataset.split = '1';
  }
  return $$('.w', el);
}

/** the heavy-bag press: every tape button squashes and recoils when hit */
export function bagPress(gsap: typeof import('gsap').gsap) {
  if (reduced) return;
  document.addEventListener('pointerdown', (e) => {
    const b = (e.target as HTMLElement).closest('.tp, .days button, .chips button') as HTMLElement | null;
    if (!b) return;
    gsap.fromTo(b, { scaleX: 0.92, scaleY: 1.07 }, { scaleX: 1, scaleY: 1, duration: 0.55, ease: 'elastic.out(1.2,.35)', overwrite: 'auto' });
  });
}

// Classes: time, name, coach, spots taken (base), spots in all (from the old Ironhaus page)
export const CLASSES: [string, string, string, number, number][] = [
  ['5:30 AM', 'Strength 101', 'Coach Marcus', 14, 16],
  ['7:00 AM', 'Boxing Basics', 'Coach Dani', 9, 20],
  ['12:15 PM', 'Lunch Lift', 'Coach Theo', 4, 12],
  ['6:00 PM', 'Fight Conditioning', 'Coach Dani', 18, 20],
  ['7:30 PM', 'Mobility + Sauna', 'Coach Ana', 6, 10],
];

// Reels: photo, title, caption, label, length
export const REELS: [string, string, string, string, string][] = [
  ['boxer', 'Day 1 of<br><span>Ironhaus</span>', 'Doors open Monday, 5 AM. Who’s coming? #IronhausBK', 'Opening day', '0:05'],
  ['coach', 'Meet your<br><span>coaches</span>', '12 coaches. One goal: get you strong, safely.', 'Coach intro', '0:05'],
  ['ropes', '30 seconds.<br><span>All out.</span>', 'Tuesday conditioning, 6 PM. Bring a towel.', 'Class teaser', '0:05'],
  ['warehouse', 'First week<br><span>free</span>', 'No card, no catch. Link in bio to claim.', 'The offer', '0:05'],
];
