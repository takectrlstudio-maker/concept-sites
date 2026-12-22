// A price that rolls like an odometer: each digit is a column of 0-9 that slides to its number.
import { gsap } from 'gsap';

const fmt = (v: number) => '$' + Math.round(v).toLocaleString('en-US');

export class Odometer {
  private el: HTMLElement;
  private value = -1;
  private reduce: boolean;
  constructor(el: HTMLElement, reduce: boolean) { this.el = el; this.reduce = reduce; }

  set(v: number, animate = true) {
    if (v === this.value) return;
    const text = fmt(v), prev = this.value < 0 ? '' : fmt(this.value);
    this.value = v;
    this.el.setAttribute('aria-label', text);
    // rebuild the columns only when the shape (number of digits) changes
    if (text.length !== prev.length || !this.el.children.length) {
      this.el.innerHTML = [...text].map(ch => /\d/.test(ch)
        ? `<span class="od-d" aria-hidden="true"><span class="od-c">${'0123456789'.split('').map(n => `<i>${n}</i>`).join('')}</span></span>`
        : `<span class="od-s" aria-hidden="true">${ch}</span>`).join('');
      animate = animate && prev !== '';
    }
    const cols = [...this.el.querySelectorAll<HTMLElement>('.od-c')];
    const digits = text.replace(/\D/g, '');
    cols.forEach((c, i) => {
      const to = -Number(digits[i]) * 10;
      if (!animate || this.reduce) gsap.set(c, { yPercent: to });
      else gsap.to(c, { yPercent: to, duration: .7, ease: 'power3.inOut', delay: (cols.length - 1 - i) * .035, overwrite: true });
    });
    // the digits that changed flash red for a moment
    if (animate && !this.reduce) {
      this.el.classList.remove('od-hot'); void this.el.offsetWidth; this.el.classList.add('od-hot');
    }
  }
}
