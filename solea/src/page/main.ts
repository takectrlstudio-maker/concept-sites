// Soléa · the sun dial page. The hero reads the real sun over Phoenix and lets you drag it through the day.
import { gsap } from 'gsap';
import { sunAt, sunDay, output, clock, hourLabel, type SunDay } from './sun';
import { Dial } from './dial';
import { reveals, statement, savings, day as daySection, roofs, how, guidesFaq, chrome } from './sections';
import { roofCheck } from './form';
import { titles } from './titles';
import { loader } from './loader';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

const dial = new Dial($('#dial'));
const pctEl = $('#pct'), readTxt = $('#readTxt'), readLbl = $('#readLbl');
const tip = $('#tip'), back = $('#back'), clockEl = $('#clock');
const picDusk = $('.pic-dusk'), tint = $('.tint'), hero = $('.hero');

let day: SunDay = sunDay(Date.now());
let scrubbing = false; // showing a time the visitor chose, not now
let shownPct = -1;

const fracOf = (t: number) => (t - day.rise) / (day.set - day.rise);
const timeOf = (f: number) => day.rise + f * (day.set - day.rise);

function hoursOfDay() {
  const out: { f: number; label: string }[] = [];
  const h0 = Math.ceil(day.rise / 3600000) * 3600000;
  for (let t = h0; t < day.set; t += 3600000) out.push({ f: fracOf(t), label: hourLabel(t) });
  return out;
}

function setPct(v: number) {
  if (v === shownPct) return;
  shownPct = v;
  pctEl.textContent = String(v);
}

/** paint the page for time t (now or scrubbed) */
function show(t: number, isNow: boolean) {
  const night = t < day.rise || t > day.set;
  const pos = sunAt(t);
  const pct = Math.round(output(pos) * 100);
  dial.set(night ? (t < day.rise ? 0 : 1) : fracOf(t));
  setPct(pct);
  hero.classList.toggle('night', night);
  // light: the dusk photo comes in below 14 degrees, a night tint below the horizon
  const duskOp = Math.min(1, Math.max(0, (14 - pos.alt) / 12));
  if (duskOp > 0) picDusk.classList.add('on'); // the dusk photo only downloads once it's needed (or after the page has loaded)
  picDusk.style.opacity = String(duskOp);
  tint.style.opacity = String(Math.min(0.78, Math.max(0, -pos.alt / 6) * 0.78));
  root.style.setProperty('--lsun', String(Math.min(1, Math.max(0, pos.alt / 35))));
  tip.textContent = night ? 'Sun’s down' : clock(t);
  dial.sun.setAttribute('aria-valuenow', String(Math.round(Math.min(1, Math.max(0, fracOf(t))) * 100)));
  dial.sun.setAttribute('aria-valuetext', `${clock(t)}, panels at ${pct} percent`);
  if (night) {
    readLbl.textContent = t > day.set ? `Resting · sun set ${clock(day.set)}` : `Resting · sunrise ${clock(day.rise)}`;
    readTxt.innerHTML = 'The battery is<br>running the house';
  } else {
    readLbl.textContent = `Of peak · sun ${Math.round(pos.alt)}° up`;
    readTxt.innerHTML = isNow ? 'Phoenix panels<br>right now' : `Phoenix panels<br>at ${clock(t)}`;
  }
}

function now() {
  const t = Date.now();
  if (sunDay(t) !== day) {
    day = sunDay(t);
    dial.setHours(hoursOfDay());
    $('#rise').textContent = clock(day.rise);
    $('#set').textContent = clock(day.set);
  }
  clockEl.textContent = clock(t);
  if (!scrubbing) show(t, true);
}

/* ---- drag the sun ---- */
let fCur = 0;
function scrubTo(f: number) {
  fCur = f;
  scrubbing = true;
  back.classList.add('on');
  show(timeOf(f), false);
}
function backToNow() {
  const t = Date.now();
  const night = t < day.rise || t > day.set;
  const target = night ? (t < day.rise ? 0 : 1) : fracOf(t);
  const o = { f: fCur };
  gsap.to(o, {
    f: target, duration: reduce ? 0 : 0.9, ease: 'power3.inOut',
    onUpdate: () => show(timeOf(o.f), false),
    onComplete: () => { scrubbing = false; back.classList.remove('on'); now(); },
  });
}
const sun = dial.sun;
sun.addEventListener('pointerdown', (e) => {
  sun.setPointerCapture(e.pointerId);
  sun.classList.add('drag');
  gsap.killTweensOf(intro);
  const move = (ev: PointerEvent) => scrubTo(dial.fractionAt(ev.clientX, ev.clientY));
  const up = () => { sun.classList.remove('drag'); sun.removeEventListener('pointermove', move); };
  sun.addEventListener('pointermove', move);
  sun.addEventListener('pointerup', up, { once: true });
  sun.addEventListener('pointercancel', up, { once: true });
});
sun.addEventListener('keydown', (e) => {
  const step = 0.25 / ((day.set - day.rise) / 3600000); // 15 minutes
  const cur = scrubbing ? fCur : Math.min(1, Math.max(0, fracOf(Date.now())));
  const k: Record<string, number> = { ArrowRight: cur + step, ArrowUp: cur + step, ArrowLeft: cur - step, ArrowDown: cur - step, Home: 0, End: 1 };
  if (e.key in k) { e.preventDefault(); scrubTo(Math.min(1, Math.max(0, k[e.key]))); }
  if (e.key === 'Escape' && scrubbing) backToNow();
});
back.addEventListener('click', backToNow);

/* ---- the hero's buttons stand on the headline's baseline (desktop and landscape iPad, where they sit beside it) ---- */
const side = $('.head .side'), base = $('h1 .bl');
function alignActs() {
  if (getComputedStyle($('.head')).gridTemplateColumns.split(' ').length < 2) { side.style.removeProperty('--bl'); return; }
  side.style.setProperty('--bl', '0px');
  const gap = side.getBoundingClientRect().bottom - base.getBoundingClientRect().bottom;
  side.style.setProperty('--bl', Math.max(0, Math.round(gap)) + 'px');
}
alignActs();
document.fonts.ready.then(alignActs);
new ResizeObserver(alignActs).observe($('.head'));

/* ---- one "Check my roof" at a time: the bar's button waits until the hero's has scrolled away ---- */
new IntersectionObserver(([e]) => document.body.classList.toggle('inhero', e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe($('.head .acts'));

/* ---- first paint: the window rises like a sunrise and the sun travels from dawn to now ---- */
dial.setHours(hoursOfDay());
$('#rise').textContent = clock(day.rise);
$('#set').textContent = clock(day.set);
const intro = { f: 0 };
function start() {
  const t = Date.now();
  clockEl.textContent = clock(t);
  // ?at=0.5 holds the sun at that point of the day (used for the concept's thumbnail, so it never shows night)
  const at = Number(new URLSearchParams(location.search).get('at'));
  if (at > 0 && at < 1) { scrubTo(at); back.classList.remove('on'); return; }
  if (reduce) { now(); return; }
  const night = t < day.rise || t > day.set;
  const target = night ? (t < day.rise ? 0 : 1) : fracOf(t);
  gsap.set('.win', { clipPath: 'inset(100% 0% 0% 0% round 26px)' });
  gsap.set('h1 .ln>span', { yPercent: 110 });
  gsap.set(['.eyebrow', '.lede', '.acts', '.read', '.horizon', '.fine', '.path'], { autoAlpha: 0, y: 14 });
  gsap.set(sun, { autoAlpha: 0 });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.eyebrow', { autoAlpha: 1, y: 0, duration: 0.8 }, 0.05)
    .to('h1 .ln>span', { yPercent: 0, duration: 1.1, stagger: 0.09 }, 0.1)
    .to(['.lede', '.acts'], { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.35)
    .to('.win', { clipPath: 'inset(0% 0% 0% 0% round 26px)', duration: 1.4, ease: 'power4.out' }, 0.2)
    .to(['.path', '.horizon'], { autoAlpha: 1, y: 0, duration: 0.8 }, 0.7)
    .to('.read', { autoAlpha: 1, y: 0, duration: 0.8 }, 0.8)
    .to(sun, { autoAlpha: 1, duration: 0.4 }, 0.9)
    .to(intro, {
      f: target, duration: 1.8, ease: 'power2.inOut',
      onUpdate: () => { if (!scrubbing) show(night ? Date.now() : timeOf(intro.f), true); },
      onComplete: now,
    }, 0.9)
    .to('.fine', { autoAlpha: 1, y: 0, duration: 0.6 }, 1.6);
  if (night) show(t, true);
}
// the hero waits for the loading screen: everything is in before anything moves
const ready = loader();
ready.then(() => { start(); ScrollTrigger.refresh(); });
setInterval(now, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) now(); });

/* ---- the rest of the page ---- */
let billNow = 180;
const rc = roofCheck(() => billNow);
savings((b) => { billNow = b; rc.syncBill(); });
statement();
daySection();
roofs();
how();
guidesFaq();
chrome(() => clock(Date.now()));
titles();
reveals();

