// Suds (concept): small helpers shared by the page scripts.
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const usd = (n: number) => '$' + n.toFixed(2);
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

let tt = 0;
export function toast(msg: string, ms = 3400) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(tt); tt = window.setTimeout(() => t.classList.remove('on'), ms);
}

/** split an element's text into letters (words kept together) for the drop animations */
export function letters(el: HTMLElement): HTMLElement[] {
  const walk = (n: Node) => {
    [...n.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        (c.textContent || '').split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; }
          const word = document.createElement('span'); word.style.display = 'inline-block'; word.style.whiteSpace = 'nowrap';
          [...w].forEach((ch) => { const b = document.createElement('b'); b.className = 'ch'; b.textContent = ch; b.style.font = 'inherit'; b.style.color = 'inherit'; word.appendChild(b); });
          f.appendChild(word);
        });
        c.replaceWith(f);
      } else walk(c);
    });
  };
  walk(el);
  return $$('.ch', el);
}

// Programmes, served ZIP codes and the order stages
export const S: [string, number][] = [['Wash & fold', 1.95], ['Wash & press', 3.25], ['Comforters', 32]];
export const ZIPS: Record<string, string> = {
  '60647': 'Logan Square', '60622': 'Wicker Park', '60614': 'Lincoln Park', '60607': 'West Loop', '60661': 'West Loop', '60618': 'Bucktown (north)',
};
export const STAGES: [string, string][] = [
  ['Booked', 'Pick-up slot confirmed'], ['Picked up', 'Weighed: 14.2 lb · $27.69 · paid by card'], ['Washing', 'Machine 4 · 40° everyday'],
  ['Dry & fold', 'Folded and bagged'], ['On the way', 'Driver: Marcus · about 25 min'], ['At your door', 'Left with your doorman'],
];
