/* CTRL flavour slider: a full-screen product/dish slider re-made from the MotionSites "Blendy" benchmark
   (vision board repo: library/motionsites/blendy/SPEC.md) with our own cut-out photos.
   Each slide floods the stage with one colour; a giant word sits behind the hero item; cut-out pieces float at
   different depths (sharp mid-size ones and big blurred ones in the corners). A change is a measured panel wipe:
   the old slide is clipped away with a slow-start / rush / long-settle curve while its layers drift off, and the
   new slide's layers arrive with parallax (pieces travel farther than the word).

   Markup: <section class="fls" data-flavour> with a <script type="application/json"> config inside, plus optional
   .fls-tabs (buttons are made from the config), [data-fls-prev] [data-fls-next], [data-fls-name] [data-fls-price]
   [data-fls-desc] [data-fls-cta]. Config: { frame:[1440,900], autoplay:ms, slides:[{ key, tab, word, color,
   name, price, desc, hero:{src,w,h,x,y,width,spin}, shadow:[cx,cy,w,h], pieces:[{src,w,h,x,y,width,rot,mirror,layer}] }] }
   Design units: x/y/width in frame pixels (1440 × 900); the frame is fitted to the stage. */
(() => {
  const root = document.querySelector('[data-flavour]'); if (!root) return;
  const cfg = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  const S = cfg.slides, N = S.length, [FW, FH] = cfg.frame || [1440, 900];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = root.querySelector('.fls-stage'), tabs = root.querySelector('.fls-tabs');
  const LAYERS = ['word', 'shadow', 'hero', 'fruit', 'corner'], FACT = { word: .40, shadow: .30, hero: .15, fruit: .55, corner: .75 };
  /* the measured cover curve (t → c), smoothstep between points */
  const CT = [0, .031, .134, .206, .278, .34, .412, .485, .546, .583, .62, .69, .79, .85, .93, 1];
  const CC = [0, .006, .012, .023, .047, .07, .105, .158, .246, .55, .825, .9, .94, .956, .975, 1];
  const cover = t => { if (t >= 1) return 1; let i = 0; while (CT[i + 1] < t) i++; const k = (t - CT[i]) / (CT[i + 1] - CT[i]), s = k * k * (3 - 2 * k); return CC[i] + (CC[i + 1] - CC[i]) * s; };
  const eoq = k => 1 - (1 - k) * (1 - k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- build ---------- */
  const px = v => `calc(${v} * var(--u))`;
  const img = (p, eager) => `<img src="${p.src}" alt="" width="${p.w}" height="${p.h}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} draggable="false">`;
  stage.innerHTML = S.map((s, i) => {
    const H = s.hero, hh = H.width * H.h / H.w, sh = s.shadow || [H.x + H.width / 2, H.y + hh * .92, H.width * .8, 40];
    const pieces = l => s.pieces.filter(p => (p.layer || 'fruit') === l).map(p => `<span class="fls-pc" style="left:${px(p.x)};top:${px(p.y)};width:${px(p.width)};${p.mirror ? 'scale:-1 1;' : ''}"><span style="--r:${p.rot || 0}deg;--d:${(3.2 + Math.random() * 1.8).toFixed(2)}s;--dl:${(-Math.random() * 4).toFixed(2)}s">${img(p, false)}</span></span>`).join('');
    return `<div class="fls-slide" data-i="${i}" style="background:${s.color}"${i ? ' hidden' : ''} aria-hidden="${i ? 'true' : 'false'}"><div class="fls-frame">
      <div class="fls-l" data-l="word"><svg class="fls-wsvg" viewBox="0 0 ${FW} ${FH}" aria-hidden="true"><text class="fls-word" x="${FW / 2}" y="${FH / 2}" text-anchor="middle">${s.word}</text></svg></div>
      <div class="fls-l" data-l="shadow"><i class="fls-sh" style="left:${px(sh[0] - sh[2] / 2)};top:${px(sh[1] - sh[3] / 2)};width:${px(sh[2])};height:${px(sh[3])}"></i></div>
      <div class="fls-l" data-l="hero"><span class="fls-hero${H.spin ? ' spin' : ''}" style="left:${px(H.x)};top:${px(H.y)};width:${px(H.width)}">${img(H, i === 0)}</span></div>
      <div class="fls-l" data-l="fruit">${pieces('fruit')}</div>
      <div class="fls-l fls-blur" data-l="corner">${pieces('corner')}</div>
    </div></div>`;
  }).join('');
  const slides = [...stage.children], layers = slides.map(sl => Object.fromEntries([...sl.querySelectorAll('[data-l]')].map(e => [e.dataset.l, e])));
  if (tabs) { tabs.innerHTML = S.map((s, i) => `<button type="button" role="tab" aria-selected="${!i}" data-go="${i}">${s.tab || s.name}</button>`).join('') + '<i class="fls-ul"></i>'; }
  const tabBtns = tabs ? [...tabs.querySelectorAll('button')] : [], ul = tabs && tabs.querySelector('.fls-ul');
  const $t = k => root.querySelector(`[data-fls-${k}]`);

  /* ---------- fit: one unit = min(W/1440, H/900); phones show the centre of the frame ---------- */
  let W = 1, Hh = 1, u = 1, mob = false;
  const meas = document.createElement('canvas').getContext('2d');
  function fitWords() {
    const font = getComputedStyle(slides[0].querySelector('.fls-word')).fontFamily;
    const visW = mob ? Math.min(FW, W / u) * .92 : 1360;
    slides.forEach(sl => {
      const el = sl.querySelector('.fls-word'), txt = el.textContent;
      meas.font = `400 100px ${font}`; const m = meas.measureText(txt);
      const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, asc = m.actualBoundingBoxAscent / 100, desc = m.actualBoundingBoxDescent / 100;
      const F = Math.min(cfg.wordMax || 330, visW / (ink / 100));
      const capMid = (mob && cfg.wordYm) || cfg.wordY || 400;   // the word's ink is centred on this line, whatever its length (SVG text sits on its baseline)
      el.setAttribute('font-size', F.toFixed(1)); el.setAttribute('y', (capMid + F * (asc - desc) / 2).toFixed(1));
    });
  }
  function layout() {
    W = stage.clientWidth; Hh = stage.clientHeight; mob = W <= 820 || Hh > W;
    u = mob ? Math.min(W / 640, (Hh - 190) / 620) : Math.min(W / FW, Hh / FH);
    root.style.setProperty('--u', u + 'px');
    root.style.setProperty('--fx', (W / 2 - FW * u / 2) + 'px'); root.style.setProperty('--fy', (Hh / 2 - FH * u / 2 + (mob ? -66 : 8)) + 'px');
    fitWords(); moveUL();
  }

  /* ---------- state ---------- */
  let cur = 0, busy = false, lastUser = -1e9, timer = 0, visible = true;
  function moveUL() { const b = tabBtns[cur]; if (!ul || !b) return; ul.style.width = b.offsetWidth + 'px'; ul.style.translate = b.offsetLeft + 'px 0'; }
  function info(i) {
    const s = S[i];
    for (const k of ['name', 'price', 'desc']) { const e = $t(k); if (e && s[k] != null) { e.classList.remove('in'); void e.offsetWidth; e.textContent = s[k]; e.classList.add('in'); } }
    tabBtns.forEach((b, j) => b.setAttribute('aria-selected', j === i)); root.style.setProperty('--fls-c', s.color);
  }
  function go(to, dir) {
    if (busy || to === cur) return; to = (to + N) % N; busy = true;
    const A = slides[cur], B = slides[to], LA = layers[cur], LB = layers[to], fw = FW * u;
    B.hidden = false; B.setAttribute('aria-hidden', 'false'); A.setAttribute('aria-hidden', 'true');
    A.style.zIndex = 2; B.style.zIndex = 1;
    const prev = cur; cur = to; moveUL(); info(to);
    if (reduce) { A.hidden = true; A.style.zIndex = B.style.zIndex = ''; busy = false; return; }
    const t0 = performance.now(), DUR = 970;
    const step = now => {
      const t = (now - t0) / DUR, c = cover(Math.min(t, 1)), k = eoq(clamp((t - .5) / .42));
      if (t <= 1) {
        A.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
        for (const l of LAYERS) LA[l].style.transform = `translate3d(${-dir * c * .14 * fw}px,0,0)`;
      } else if (!A.hidden) { A.hidden = true; A.style.clipPath = ''; A.style.zIndex = ''; for (const l of LAYERS) LA[l].style.transform = ''; }
      for (const l of LAYERS) LB[l].style.transform = k < 1 ? `translate3d(${dir * (1 - k) * FACT[l] * fw}px,0,0)` : '';
      if (t < 1 || k < 1) requestAnimationFrame(step);
      else { B.style.zIndex = ''; busy = false; slides.forEach((s, j) => { if (j !== cur) s.hidden = true; }); }
    };
    requestAnimationFrame(step);
  }
  const next = () => go(cur + 1, 1), prev = () => go(cur - 1, -1);
  const user = f => { lastUser = performance.now(); f(); };

  tabBtns.forEach((b, i) => b.addEventListener('click', () => user(() => go(i, i > cur ? 1 : -1))));
  root.querySelector('[data-fls-prev]')?.addEventListener('click', () => user(prev));
  root.querySelector('[data-fls-next]')?.addEventListener('click', () => user(next));
  root.addEventListener('keydown', e => { if (e.key === 'ArrowRight') user(next); if (e.key === 'ArrowLeft') user(prev); });
  let sx = 0, sy = 0, down = false;
  stage.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; });
  addEventListener('pointerup', e => { if (!down) return; down = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) user(dx < 0 ? next : prev); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; root.classList.toggle('fls-off', !visible); }, { threshold: .25 }).observe(root);
  const AUTO = cfg.autoplay || 4200;
  timer = setInterval(() => { if (!reduce && visible && !document.hidden && performance.now() - lastUser > 7000 && !root.matches(':hover')) next(); }, AUTO);

  /* ---------- opening: the first slide's layers slide in with parallax ---------- */
  layout(); info(0);
  addEventListener('resize', layout);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    layout(); root.classList.add('fls-ready');
    if (reduce) return;
    const L = layers[0], fw = FW * u;
    for (const l of LAYERS) { const e = L[l]; e.animate([{ transform: `translate3d(${FACT[l] * fw}px,0,0)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.22,.8,.3,1)' }); }
  });
})();
