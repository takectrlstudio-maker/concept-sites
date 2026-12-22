// The hero's day strip: today's sun path runs straight along the foot of the photo, sunrise on the left and
// sunset on the right, with a tick on every hour. The sun sits where it is right now and can be dragged through the day.

const SVGNS = 'http://www.w3.org/2000/svg';

export class Dial {
  readonly el: HTMLElement;
  private rail: HTMLElement;
  private track: SVGPathElement;
  private done: SVGPathElement;
  private ticks: SVGGElement;
  readonly sun: HTMLElement;
  private w = 0;
  private h = 0;
  private f = 0;
  private hours: { f: number; label: string }[] = [];

  constructor(el: HTMLElement) {
    this.el = el;
    this.rail = el.querySelector('#rail') as HTMLElement;
    const svg = this.rail.querySelector('svg.path') as SVGSVGElement;
    this.track = svg.querySelector('.track') as SVGPathElement;
    this.done = svg.querySelector('.done') as SVGPathElement;
    this.ticks = svg.querySelector('.ticks') as SVGGElement;
    this.sun = el.querySelector('#sun') as HTMLElement;
    new ResizeObserver(() => this.layout()).observe(this.rail);
  }

  /** point on the path, f = 0 at sunrise, 1 at sunset */
  point(f: number) {
    return { x: f * this.w, y: this.h / 2 };
  }

  /** the day fraction under a pointer */
  fractionAt(clientX: number, _clientY?: number) {
    const r = this.rail.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / (r.width || 1)));
  }

  setHours(hours: { f: number; label: string }[]) {
    this.hours = hours;
    this.drawTicks();
  }

  set(f: number) {
    this.f = f;
    const p = this.point(f);
    this.sun.style.transform = `translate(${p.x}px,${p.y}px)`;
    this.done.setAttribute('d', f <= 0.001 ? '' : `M0,${p.y} H${p.x}`);
  }

  private layout() {
    this.w = this.rail.clientWidth;
    this.h = this.rail.clientHeight;
    this.track.setAttribute('d', `M0,${this.h / 2} H${this.w}`);
    this.drawTicks();
    this.set(this.f);
  }

  private drawTicks() {
    if (!this.w) return;
    this.ticks.textContent = '';
    const y = this.h / 2;
    for (const hr of this.hours) {
      const ln = document.createElementNS(SVGNS, 'line');
      ln.setAttribute('class', 'tick');
      const x = String(hr.f * this.w);
      ln.setAttribute('x1', x); ln.setAttribute('x2', x);
      ln.setAttribute('y1', String(y - 4)); ln.setAttribute('y2', String(y + 4));
      this.ticks.appendChild(ln);
    }
  }
}
