// Section titles: each one is an hour of the Phoenix day. The clock rolls to the hour, the title rises,
// then its paragraph; the paper warms towards sunset.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sunDay, clock } from './sun';
import { $$, reduce } from './ui';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const PAPER = ['#F3EEE5', '#F4EDE3', '#F4ECE0', '#F4EADC', '#F4E7D7', '#F3E4D2'];

/** wrap every letter in a span (words stay together), keeping elements like <em> */
function split(el: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  [...el.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent!.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'w';
        for (const ch of part) {
          const c = document.createElement('span');
          c.className = 'c';
          c.textContent = ch;
          w.append(c);
          out.push(c);
        }
        frag.append(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) out.push(...split(n as Element));
  });
  return out;
}

/** odometer: roll from the last section's number to this one */
function roll(odo: HTMLElement, from: string, to: string) {
  const s = odo.firstElementChild as HTMLElement;
  const list = from === to ? [to] : [from, to];
  s.innerHTML = list.map((x) => `<i>${x}</i>`).join('');
  gsap.set(s, { y: 0 });
  return gsap.to(s, { y: () => -(list.length - 1) * odo.offsetHeight, duration: 0.9, ease: 'power3.out' });
}

export function titles() {
  (window as unknown as { __tb: boolean }).__tb = true;
  const day = sunDay(Date.now());
  const rise = clock(day.rise), set = clock(day.set);
  let prev = rise;

  $$('.tb').forEach((tb, i) => {
    const at = tb.dataset.at === 'set' ? set : tb.dataset.at!;
    const [h, rest] = at.split(':');
    const [mm, ap] = rest.split(' ');
    const hh = tb.querySelector<HTMLElement>('.hh')!, mmEl = tb.querySelector<HTMLElement>('.mm')!;
    hh.firstElementChild!.innerHTML = `<i>${h}</i>`;
    mmEl.firstElementChild!.innerHTML = `<i>${mm}</i>`;
    tb.querySelector('.clk small')!.textContent = ap;
    const sec = tb.closest('section')!;

    // the paper warms as the day goes on (back up the page, it cools again)
    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom 55%',
      onToggle: (st) => { if (st.isActive) root.style.setProperty('--page', PAPER[Math.min(i, PAPER.length - 1)]); },
      onLeaveBack: () => { if (i === 0) root.style.setProperty('--page', PAPER[0]); },
    });

    if (reduce) return;

    const [ph, prest] = prev.split(':');
    const pm = prest.split(' ')[0];
    prev = at;
    const h2 = tb.querySelector('h2')!;
    h2.setAttribute('aria-label', h2.textContent!.replace(/\s+/g, ' ').trim());
    const lines = [...h2.querySelectorAll('.ln')];
    lines.forEach((l) => l.setAttribute('aria-hidden', 'true'));
    const A = split(lines[0]), B = split(lines[1]);
    const kick = tb.querySelector('.kick')!, clk = tb.querySelector('.clk')!;
    const sub = tb.querySelector('.sub')!;
    const words = split(sub);

    gsap.set(A, { yPercent: 115 });
    gsap.set(B, { yPercent: 115, rotation: () => gsap.utils.random(-9, 9) });
    gsap.set([kick, clk], { autoAlpha: 0, y: 10 });
    gsap.set(words, { autoAlpha: 0, y: 14 });
    gsap.set([h2, sub], { visibility: 'visible' });

    const tl = gsap.timeline({ paused: true });
    tl.to([clk, kick], { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, 0.05)
      .add(roll(hh, ph, h), 0.1)
      .add(roll(mmEl, pm, mm), 0.1)
      .to(A, { yPercent: 0, duration: 0.8, ease: 'power4.out', stagger: 0.022 }, 0.2)
      .to(B, { yPercent: 0, rotation: 0, duration: 1, ease: 'back.out(1.6)', stagger: 0.03 }, 0.45)
      .to(words, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.012 }, 0.8);

    ScrollTrigger.create({ trigger: tb, start: 'top 80%', once: true, onEnter: () => tl.play() });
  });
  root.classList.toggle('tbjs', false);
}
