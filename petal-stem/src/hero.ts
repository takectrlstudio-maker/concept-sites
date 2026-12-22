// Petal & Stem: the hero. A bouquet of nineteen red roses seen from above, drawn on a canvas from painted petal sprites
// (no photos, no 3D). Each rose is a golden-angle spiral of 24 wide petals; the roses are packed so they touch. Each rose
// casts a small shadow onto its neighbours only: the bouquet is drawn on its own layer and cut to the petals, so nothing
// falls on the cream page.
// The bouquet scrolls up with the page. When the headline reaches the middle of the screen, it bursts: every petal flies
// outward and toward you, spinning and flipping, and drifts down over the shop. Scrolling back up ties it together again.
// The canvas is fixed over the page (pointer-events: none) so the petals can fly over the next section.

interface Head { x: number; y: number; r: number }
interface Petal { hd: Head; t: number; a: number; spr: HTMLCanvasElement; dir: number; sp: number; spin: number; flip: number; dz: number; drift: number; lag: number }

let seed = 7;
const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rnd = (a: number, b: number) => a + sr() * (b - a);

/** one petal sprite: a cupped petal, base at the bottom, painted in layers */
function sprite(h: number, light: number, w = 220, hgt = 260) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const shape = () => {
    g.beginPath(); g.moveTo(w / 2, hgt - 4);
    g.bezierCurveTo(w * 0.08, hgt * 0.8, w * -0.04, hgt * 0.3, w * 0.17, hgt * 0.1);
    g.bezierCurveTo(w * 0.32, hgt * -0.03, w * 0.68, hgt * -0.03, w * 0.83, hgt * 0.1);
    g.bezierCurveTo(w * 1.04, hgt * 0.3, w * 0.92, hgt * 0.8, w / 2, hgt - 4); g.closePath();
  };
  shape(); g.save(); g.clip();
  // body: dark at the base, warm crimson at the lip
  const lg = g.createLinearGradient(0, hgt, 0, 0);
  lg.addColorStop(0, `hsl(${h},78%,${12 + light * 6}%)`); lg.addColorStop(0.45, `hsl(${h},80%,${26 + light * 8}%)`);
  lg.addColorStop(0.85, `hsl(${h + 3},82%,${38 + light * 10}%)`); lg.addColorStop(1, `hsl(${h + 5},80%,${44 + light * 10}%)`);
  g.fillStyle = lg; g.fillRect(0, 0, w, hgt);
  // cup shading: sides darker, a soft sheen down the middle
  const sg = g.createLinearGradient(0, 0, w, 0);
  sg.addColorStop(0, 'rgba(30,0,8,.55)'); sg.addColorStop(0.28, 'rgba(30,0,8,0)'); sg.addColorStop(0.5, 'rgba(255,190,200,.10)');
  sg.addColorStop(0.72, 'rgba(30,0,8,0)'); sg.addColorStop(1, 'rgba(30,0,8,.6)'); g.fillStyle = sg; g.fillRect(0, 0, w, hgt);
  // fine veins
  g.globalAlpha = 0.09; g.strokeStyle = '#2a0008'; g.lineWidth = 1.2;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(w / 2, hgt); g.quadraticCurveTo(w / 2 + i * 9, hgt * 0.5, w / 2 + i * 21, hgt * 0.06); g.stroke(); }
  g.globalAlpha = 1; g.restore();
  // rim light along the lip
  shape(); g.save(); g.clip(); g.lineWidth = 10; g.strokeStyle = `hsla(${h + 6},90%,${62 + light * 8}%,.55)`; g.filter = 'blur(3px)';
  g.beginPath(); g.moveTo(w * 0.14, hgt * 0.14); g.bezierCurveTo(w * 0.32, hgt * -0.03, w * 0.68, hgt * -0.03, w * 0.86, hgt * 0.14); g.stroke(); g.restore();
  return c;
}

/** the soft shadow a rose throws on the roses under it */
function disc() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d') as CanvasRenderingContext2D, rg = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  rg.addColorStop(0, 'rgba(18,0,4,.95)'); rg.addColorStop(0.55, 'rgba(25,1,6,.85)'); rg.addColorStop(0.8, 'rgba(25,1,6,.45)'); rg.addColorStop(1, 'rgba(25,1,6,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256); return c;
}

export function initHero(reduced: boolean) {
  const cv = document.getElementById('cv') as HTMLCanvasElement, hero = document.getElementById('hero') as HTMLElement, h1 = hero.querySelector('h1') as HTMLElement;
  const cx = cv.getContext('2d') as CanvasRenderingContext2D;
  // 1.5x is sharp enough for soft petals and saves almost half the pixels on iPad and phone
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  const LAY = document.createElement('canvas'), lx = LAY.getContext('2d') as CanvasRenderingContext2D;
  const MSK = document.createElement('canvas'), mx = MSK.getContext('2d') as CanvasRenderingContext2D;
  const SPR = Array.from({ length: 6 }, (_, i) => sprite(350 + i * 1.6, i / 5)), DISC = disc();

  // nineteen roses: one in the middle, a ring of six, a ring of twelve, packed so they touch
  const HEADS: Head[] = [{ x: 0, y: 0, r: 0.27 }];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; HEADS.push({ x: Math.cos(a) * 0.45, y: Math.sin(a) * 0.45, r: 0.27 + sr() * 0.02 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.3 + (i % 2) * 0.03, d = 0.84 + (i % 2 ? -0.03 : 0.02); HEADS.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.25 + sr() * 0.02 }); }
  // petals: outer roses first, and each rose's outer petals first, so the middle sits on top
  const P: Petal[] = [], GA = Math.PI * (3 - Math.sqrt(5));
  [...HEADS].sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y)).forEach((hd) => {
    const n = 24, spin0 = sr() * Math.PI * 2, out = Math.atan2(hd.y, hd.x), far = Math.hypot(hd.x, hd.y);
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1);
      P.push({ hd, t, a: spin0 + i * GA + sr() * 0.2, spr: SPR[Math.min(5, Math.floor(t * 5.6 + sr() * 0.8))],
        dir: (far > 0.1 ? out : sr() * 6.28) + rnd(-0.9, 0.9), sp: rnd(0.5, 1.3), spin: rnd(-2.6, 2.6), flip: rnd(1.5, 4.5), dz: rnd(0.2, 0.95), drift: rnd(0, 1), lag: far * 0.12 + rnd(0, 0.1) });
    }
  });

  let W = 0, H = 0, R = 0, cy0 = 0, trig = 0, span = 1;
  const measure = () => {
    W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; LAY.width = MSK.width = cv.width; LAY.height = MSK.height = cv.height;
    const hh = hero.offsetHeight;
    // the bouquet lives in the space between the header and the headline, never over the words (Ian, 19 Dec 2026: on a short,
    // wide screen it sat on "Fresh this morning"); it reaches about 1.22 R out from its middle, petals included
    const hdH = (document.querySelector('.hd') as HTMLElement).offsetHeight;
    const h1Top = h1.getBoundingClientRect().top + scrollY;
    const top = hero.offsetTop + hdH + 14, bot = h1Top - 16, room = Math.max(0, bot - top);
    const byWidth = W < 900 ? (hh < W * 1.6 ? W * 0.41 : W * 0.35) : W * 0.23;
    R = Math.max(40, Math.min(byWidth, room / 2.44));
    cy0 = top + room / 2;
    // it bursts when the headline's middle reaches the middle of the screen, and is done half a screen later
    const r = h1.getBoundingClientRect();
    trig = Math.max(H * 0.06, r.top + scrollY + r.height / 2 - H / 2); span = H * 0.6;
  };

  const burstPos = (o: Petal, b: number, x: number, y: number) => {
    const e = 1 - Math.pow(1 - b, 2.2), dist = Math.max(W, H) * 0.85 * o.sp * e;
    return [x + Math.cos(o.dir) * dist, y + Math.sin(o.dir) * dist + o.drift * H * 0.35 * b * b, e];
  };

  type Item = { z: number; x: number; y: number; ang: number; sx: number; alpha: number; spr: HTMLCanvasElement; w: number; len: number; k: number };
  const put = (c: CanvasRenderingContext2D, it: Item) => {
    const k = 1 / (1 - Math.max(0, it.z) * 0.75);
    c.save(); c.globalAlpha = it.alpha; c.translate(it.x, it.y); c.rotate(it.ang); c.scale(k * (Math.abs(it.sx) < 0.08 ? 0.08 : it.sx), k);
    c.drawImage(it.spr, -it.w / 2, -it.len, it.w, it.len * 1.02); c.restore();
  };

  let sm = 0, running = false, lastDrawn = -1;
  const frame = (now: number) => {
    running = false;
    const time = reduced ? 0 : now / 1000, y = scrollY;
    const target = Math.max(0, Math.min(1, (y - trig) / span));
    sm += (target - sm) * (reduced ? 1 : 0.16); if (Math.abs(target - sm) < 0.0005) sm = target;
    const burst = sm, by = cy0 - y, bx = W / 2;
    // nothing to draw: fully burst, or the bouquet is far off screen
    if ((burst >= 1 && lastDrawn >= 1) || by + R * 1.3 < -H * 0.2) { if (lastDrawn !== 2) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); lastDrawn = 2; } if (sm !== target) tick(); return; }
    lastDrawn = burst;
    const breathe = 0.5 + 0.5 * Math.sin(time * 0.9), sway = Math.sin(time * 0.5) * 0.02;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, W, H);
    const clip = burst < 0.2, g = clip ? lx : cx;
    if (clip) { lx.setTransform(DPR, 0, 0, DPR, 0, 0); lx.clearRect(0, 0, W, H); mx.setTransform(DPR, 0, 0, DPR, 0, 0); mx.clearRect(0, 0, W, H); }
    const items: Item[] = [];
    let hi = 0, lastHd: Head | null = null, hcx = 0, hcy = 0;
    const o = 0.97 + 0.03 * breathe;
    for (const p of P) {
      const hd = p.hd, hr = R * hd.r;
      if (hd !== lastHd) {
        lastHd = hd;
        hcx = bx + (hd.x * Math.cos(sway) - hd.y * Math.sin(sway)) * R * (0.94 + 0.06 * breathe);
        hcy = by + (hd.x * Math.sin(sway) + hd.y * Math.cos(sway)) * R * (0.94 + 0.06 * breathe);
        items.push({ z: -1, x: hcx + hr * 0.1, y: hcy + hr * 1.32, ang: 0, sx: 1, alpha: 0.75 * Math.max(0, 1 - burst * 14), spr: DISC, w: hr * 2.6, len: (hr * 2.6) / 1.02, k: hi++ });
      }
      const r = hr * (-0.05 + 0.45 * p.t) * o, len = hr * (0.2 + 0.66 * p.t) * o, wid = hr * (0.34 + 0.9 * p.t);
      const rot = time * 0.04 * (hd.x > 0 ? 1 : -1);
      let x = hcx + Math.cos(p.a + rot) * r, yy = hcy + Math.sin(p.a + rot) * r, ang = p.a + rot + Math.PI / 2, sx = 1, alpha = 1, z = 0;
      const b = Math.max(0, Math.min(1, (burst - p.lag) / (1 - p.lag)));
      if (b > 0) { const q = burstPos(p, b, x, yy); x = q[0]; yy = q[1]; ang += p.spin * q[2]; sx = Math.cos(p.flip * q[2]); z = p.dz * (1 - Math.pow(1 - b, 2)); alpha = 1 - Math.max(0, b - 0.7) / 0.3; }
      items.push({ z, x, y: yy, ang, sx, alpha, spr: p.spr, w: wid, len, k: hi++ });
    }
    // before the burst keep the built order; after, nearer petals on top
    if (burst > 0) items.sort((a, b) => a.z - b.z || a.k - b.k);
    for (const it of items) {
      if (it.alpha <= 0.01) continue;
      put(g, it); if (clip && it.spr !== DISC) put(mx, it);
    }
    if (clip) {
      lx.save(); lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'destination-in'; lx.drawImage(MSK, 0, 0); lx.restore();
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(LAY, 0, 0);
    }
    // the bouquet breathes while it is on screen; otherwise draw only when scrolling
    if (!reduced && by > -R * 1.3 && burst < 1) tick(); else if (sm !== target) tick();
  };
  const tick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  measure();
  addEventListener('resize', () => { measure(); lastDrawn = -1; tick(); });
  addEventListener('scroll', () => { if (lastDrawn === 2 && scrollY >= trig + span) return; lastDrawn = -1; tick(); }, { passive: true });
  document.fonts?.ready.then(() => { measure(); tick(); });
  tick();
  // for tests: jump the burst to a value
  (window as unknown as { __burst: (v: number) => void }).__burst = (v: number) => { scrollTo(0, trig + v * span); sm = v; lastDrawn = -1; tick(); };
}
