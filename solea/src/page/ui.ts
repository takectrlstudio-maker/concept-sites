// Small shared pieces: rolling digits, the sliding segmented control, and a toast.
import { gsap } from 'gsap';

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const usd = (v: number) => '$' + Math.round(v).toLocaleString('en-US');

/** Digits that roll like a meter: each digit is a column of 0-9 that slides to its value. */
export class Roll {
  private el: HTMLElement;
  private text = '';
  constructor(el: HTMLElement, private fmt: (v: number) => string = (v) => Math.round(v).toLocaleString('en-US')) {
    this.el = el;
  }

  set(v: number, animate = true, from?: number) {
    const text = this.fmt(v);
    if (text === this.text) return;
    const prev = this.text;
    this.text = text;
    this.el.setAttribute('aria-label', text);
    if (text.length !== prev.length || !this.el.querySelector('.rc')) {
      this.el.innerHTML = [...text].map((ch) => /\d/.test(ch)
        ? `<span class="rd" aria-hidden="true"><span class="rc">${'0123456789'.split('').map((n) => `<i>${n}</i>`).join('')}</span></span>`
        : `<span class="rs" aria-hidden="true">${ch}</span>`).join('');
      if (from !== undefined) {
        // start every column at the "from" value's digits (or 0) so the first roll has somewhere to come from
        const f = this.fmt(from).replace(/\D/g, '').padStart(text.replace(/\D/g, '').length, '0');
        $$<HTMLElement>('.rc', this.el).forEach((c, i) => gsap.set(c, { yPercent: -Number(f[i] || 0) * 10 }));
      } else if (!prev) animate = false;
    }
    const digits = text.replace(/\D/g, '');
    const cols = $$<HTMLElement>('.rc', this.el);
    cols.forEach((c, i) => {
      const to = -Number(digits[i]) * 10;
      if (!animate || reduce) gsap.set(c, { yPercent: to });
      else gsap.to(c, { yPercent: to, duration: 0.9 + i * 0.08, ease: 'power3.inOut', overwrite: true });
    });
  }
}

/** A row of radio buttons with a pill that slides to the checked one and squashes as it lands. */
export class Seg {
  readonly el: HTMLElement;
  private ind: HTMLElement;
  private btns: HTMLButtonElement[];
  value: string;
  constructor(el: HTMLElement, private onChange: (v: string) => void = () => {}) {
    this.el = el;
    this.ind = $('.ind', el);
    this.btns = $$<HTMLButtonElement>('button', el);
    const on = this.btns.find((b) => b.getAttribute('aria-checked') === 'true') || this.btns[0];
    this.value = on.dataset.v || '';
    this.btns.forEach((b, i) => {
      b.tabIndex = b === on ? 0 : -1;
      b.addEventListener('click', () => this.pick(b.dataset.v || ''));
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const nb = this.btns[(i + d + this.btns.length) % this.btns.length];
        this.pick(nb.dataset.v || '');
        nb.focus();
      });
    });
    new ResizeObserver(() => this.place(false)).observe(el);
  }

  pick(v: string, silent = false) {
    const changed = v !== this.value;
    this.value = v;
    this.btns.forEach((b) => {
      const on = b.dataset.v === v;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    this.place(true);
    if (changed && !silent) this.onChange(v);
  }

  private place(animate: boolean) {
    const b = this.btns.find((x) => x.dataset.v === this.value);
    if (!b || !b.offsetWidth) return;
    const x = b.offsetLeft - 4, w = b.offsetWidth;
    if (!animate || reduce) { gsap.set(this.ind, { x, width: w }); return; }
    gsap.timeline()
      .to(this.ind, { x, width: w, duration: 0.5, ease: 'power3.out' }, 0)
      .fromTo(this.ind, { scaleY: 0.78, scaleX: 1.06 }, { scaleY: 1, scaleX: 1, duration: 0.7, ease: 'elastic.out(1.1,0.45)' }, 0.12);
  }
}

let toastT = 0;
export function toast(msg: string) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => t.classList.remove('on'), 2600);
}
