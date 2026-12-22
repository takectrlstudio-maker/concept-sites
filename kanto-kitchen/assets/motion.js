/* CTRL STUDIO concept motion kit (used by /demo pages only). Opt-in with data attributes:
   data-split="rise|blur|stamp|chars|wave"  headline that animates in word by word / letter by letter
   data-reveal="up|blur|clip|wipe|bloom|scale|left|right|pop", data-stagger="<type>" on a parent   scroll reveals
   data-parallax="px"  drifts with the mouse (lerped)      data-scroll="factor"  moves with scroll
   data-tilt  3D tilt toward the pointer                   data-magnet  buttons lean toward the pointer
   data-count  counts up its number when seen              data-scramble  text decodes from random letters
   data-sweep="s"  a light band sweeps across every s seconds
   data-draw  SVG stroke draws itself when seen            data-eyes + .m-pupil  pupils follow the pointer
   canvas[data-particles="steam|flour|petals|bubbles|sparkle|dust|sparks|confetti"] (data-colors="#a,#b", data-n=count)
   <body data-cursor="ring|dot|blob">  follow cursor; [data-cursor-label="VIEW"] shows a label
   window.ctrlFly(fromEl, toEl)  flies a copy of an image into the cart/tray and bumps it
   Everything is skipped with prefers-reduced-motion. */
(() => {
  const d = document, root = d.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('m-js');
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, moved: false };
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.moved = true; }, { passive: true });

  /* ---------- split text ---------- */
  function split(el) {
    if (el.dataset.splitDone) return; el.dataset.splitDone = 1;
    const mode = el.dataset.split, chars = mode === 'chars' || mode === 'wave'; let i = 0;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            const w = d.createElement('span'); w.className = 'm-w'; w.setAttribute('aria-hidden', 'true');
            if (chars) [...part].forEach(ch => { const c = d.createElement('span'); c.className = 'm-i'; c.style.setProperty('--i', i++); c.textContent = ch; w.appendChild(c); });
            else { const c = d.createElement('span'); c.className = 'm-i'; c.style.setProperty('--i', i++); c.textContent = part; w.appendChild(c); }
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
  }

  /* ---------- in-view observer (reveal, split, count, draw, scramble) ---------- */
  const seen = el => {
    el.classList.add('m-in');
    if (el.hasAttribute('data-count')) count(el);
    if (el.hasAttribute('data-scramble')) scramble(el);
    if (el.hasAttribute('data-draw')) el.style.strokeDashoffset = 0;
  };
  // clip-path reveals start fully clipped, and Chromium's observer counts a target's own clip-path, so those are watched through their parent
  const proxied = new Map();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
    const list = proxied.get(e.target); if (list) { proxied.delete(e.target); list.forEach(seen); } if (!list || e.target.dataset.mWatch) seen(e.target); }), { rootMargin: '0px 0px -8% 0px', threshold: .12 }) : null;
  const watch = el => { if (el.dataset.mWatch) return; el.dataset.mWatch = 1; if (reduce || !io) return seen(el);
    if (/^(clip|wipe|bloom)$/.test(el.dataset.reveal || '') && el.parentElement) { const t = el.parentElement; if (!proxied.has(t)) { proxied.set(t, []); io.observe(t); } proxied.get(t).push(el); } else io.observe(el); };
  function scan(r = d) {
    $$('[data-stagger]', r).forEach(p => [...p.children].forEach((c, i) => { if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', p.dataset.stagger || 'up'); c.style.setProperty('--i', i % 12); }));
    $$('[data-split]', r).forEach(split);
    $$('[data-draw]', r).forEach(p => { if (p.dataset.mLen) return; const L = p.getTotalLength ? Math.ceil(p.getTotalLength()) : 1000; p.dataset.mLen = L; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    $$('[data-reveal],[data-split],[data-count],[data-draw],[data-scramble]', r).forEach(watch);
    $$('[data-sweep]', r).forEach(el => { if (el.querySelector(':scope>.m-sweep')) return; el.classList.add('m-sweep-host'); const s = d.createElement('span'); s.className = 'm-sweep'; s.style.setProperty('--m-sweep', (+el.dataset.sweep || 6) + 's'); el.appendChild(s); });
    $$('canvas[data-particles]', r).forEach(particles);
    $$('[data-tilt]', r).forEach(tilt);
    $$('[data-magnet]', r).forEach(magnet);
  }
  window.ctrlMotion = { scan };
  // new content (menus re-rendered by filters, checkout steps…) animates too
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.closest('.m-w')) scan(n.parentNode || n); }))).observe(d.body || root, { childList: true, subtree: true });

  /* ---------- count up ---------- */
  function count(el) {
    const txt = el.textContent, m = txt.match(/[\d][\d,]*(\.\d+)?/); if (!m || reduce) return;
    const end = parseFloat(m[0].replace(/,/g, '')), dec = (m[1] || '').length - (m[1] ? 1 : 0), comma = m[0].includes(','), pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length);
    const dur = +el.dataset.count || 1600, t0 = performance.now();
    const fmt = v => { let s = v.toFixed(Math.max(0, dec)); if (comma) s = (+s).toLocaleString('en-US', { minimumFractionDigits: Math.max(0, dec), maximumFractionDigits: Math.max(0, dec) }); return pre + s + post; };
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(end * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- scramble ---------- */
  function scramble(el) {
    if (reduce) return; const final = el.textContent, glyphs = '!<>-_\\/[]{}—=+*^?#0123456789ABCDEFGHJKLMNPRSTUVWXYZ'; let f = 0;
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', final);
    const run = () => { f++; el.textContent = [...final].map((c, i) => c === ' ' ? ' ' : i < f / 2 ? c : glyphs[(Math.random() * glyphs.length) | 0]).join(''); if (f / 2 < final.length) setTimeout(run, 28); else el.textContent = final; };
    run();
  }

  /* ---------- pointer effects ---------- */
  function tilt(el) {
    if (reduce || !fine || el.dataset.mTilt) return; el.dataset.mTilt = 1; const max = +el.dataset.tilt || 8;
    el.style.transition = (el.style.transition ? el.style.transition + ',' : '') + 'transform .5s cubic-bezier(.16,1,.3,1)';
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`; el.style.setProperty('--mx', (x + .5) * 100 + '%'); el.style.setProperty('--my', (y + .5) * 100 + '%'); });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
  function magnet(el) {
    if (reduce || !fine || el.dataset.mMag) return; el.dataset.mMag = 1; const k = +el.dataset.magnet || .3;
    el.style.transition = (el.style.transition ? el.style.transition + ',' : '') + 'translate .45s cubic-bezier(.16,1,.3,1)';
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.translate = `${((e.clientX - r.left - r.width / 2) * k).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * k).toFixed(1)}px`; });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  }

  /* one animation loop for parallax, scroll motion, eyes, cursor and progress */
  const par = [], scr = [], eyes = [];
  let cur = null, curX = ptr.x, curY = ptr.y, prog = null;
  function loop() {
    const cx = innerWidth / 2, cy = innerHeight / 2;
    par.forEach(p => { const s = +p.el.dataset.parallax || 20; p.x = lerp(p.x, ((ptr.x - cx) / cx) * s, .06); p.y = lerp(p.y, ((ptr.y - cy) / cy) * s, .06); p.el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`; });
    scr.forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; const f = +el.dataset.scroll || .15; el.style.translate = `0 ${((r.top + r.height / 2 - cy) * -f).toFixed(1)}px`; });
    if (ptr.moved) eyes.forEach(pu => { const e = pu.parentElement.getBoundingClientRect(), ex = e.left + e.width / 2, ey = e.top + e.height / 2, a = Math.atan2(ptr.y - ey, ptr.x - ex), dist = Math.min(1, Math.hypot(ptr.x - ex, ptr.y - ey) / 220), R = e.width * .24 * dist;
      pu.style.translate = `${(Math.cos(a) * R).toFixed(1)}px ${(Math.sin(a) * R).toFixed(1)}px`; });
    if (cur) { curX = lerp(curX, ptr.x, .2); curY = lerp(curY, ptr.y, .2); cur.style.transform = `translate3d(${curX.toFixed(1)}px,${curY.toFixed(1)}px,0)`; }
    if (prog) { const h = root.scrollHeight - innerHeight; prog.style.scale = `${h > 0 ? Math.min(1, scrollY / h) : 0} 1`; }
    requestAnimationFrame(loop);
  }

  /* ---------- particles ---------- */
  function particles(cv) {
    if (reduce || cv.dataset.mP) return; cv.dataset.mP = 1;
    const kind = cv.dataset.particles, cols = (cv.dataset.colors || '').split(',').filter(Boolean), ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), on = true, ps = [];
    const N = +cv.dataset.n || { steam: 26, flour: 70, petals: 26, bubbles: 22, sparkle: 26, dust: 60, sparks: 50, confetti: 60 }[kind] || 40;
    const rnd = (a, b) => a + Math.random() * (b - a), col = () => cols.length ? cols[(Math.random() * cols.length) | 0] : '#fff';
    const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const ox = +(cv.dataset.x || 50) / 100, oy = +(cv.dataset.y || 100) / 100;
    const make = (fresh) => {
      const p = { c: col(), a: rnd(0, Math.PI * 2), t: 0 };
      if (kind === 'steam') Object.assign(p, { x: W * ox + rnd(-W * .06, W * .06), y: H * oy, r: rnd(8, 22), vy: rnd(-.6, -1.2), life: rnd(140, 220) });
      else if (kind === 'flour' || kind === 'dust') Object.assign(p, { x: rnd(0, W), y: fresh ? rnd(0, H) : -10, r: rnd(.6, kind === 'dust' ? 2.4 : 1.8), vy: rnd(.08, .45) * (kind === 'dust' ? .5 : 1), vx: rnd(-.15, .15), o: rnd(.25, .9) });
      else if (kind === 'petals') Object.assign(p, { x: rnd(0, W), y: fresh ? rnd(-H, H) : rnd(-60, -20), r: rnd(6, 12), vy: rnd(.5, 1.3), vx: rnd(-.4, .4), spin: rnd(-.03, .03), sway: rnd(.01, .03) });
      else if (kind === 'bubbles') Object.assign(p, { x: rnd(0, W), y: fresh ? rnd(0, H) : H + 30, r: rnd(6, 26), vy: rnd(-.25, -.8), sway: rnd(.008, .02) });
      else if (kind === 'sparkle') Object.assign(p, { x: rnd(0, W), y: rnd(0, H), r: rnd(3, 8), life: rnd(90, 200), t: fresh ? rnd(0, 150) : 0 });
      else if (kind === 'sparks') Object.assign(p, { x: rnd(0, W), y: H + 5, r: rnd(.8, 2.2), vy: rnd(-1.5, -4), vx: rnd(-.6, .6), life: rnd(60, 160), t: fresh ? rnd(0, 100) : 0 });
      else if (kind === 'confetti') Object.assign(p, { x: rnd(0, W), y: fresh ? rnd(-H, H) : -10, r: rnd(3, 6), vy: rnd(.6, 1.6), vx: rnd(-.5, .5), spin: rnd(-.08, .08) });
      return p;
    };
    const pops = [];
    if (kind === 'bubbles') addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      ps.forEach((p, i) => { if (Math.hypot(p.x - x, p.y - y) < p.r + 10) { pops.push({ x: p.x, y: p.y, r: p.r, t: 0 }); ps[i] = make(false); } }); });
    const draw = () => {
      if (!on) return requestAnimationFrame(draw);
      ctx.clearRect(0, 0, W, H);
      const r = cv.getBoundingClientRect(), mx = ptr.x - r.left, my = ptr.y - r.top;
      ps.forEach((p, i) => {
        p.t++;
        if (kind === 'steam') { p.y += p.vy; p.x += Math.sin(p.t * .03 + p.a) * .5; p.r += .18; const o = Math.sin(Math.PI * Math.min(1, p.t / p.life)) * .16;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, `rgba(255,255,255,${o})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); if (p.t > p.life) ps[i] = make(false); }
        else if (kind === 'flour' || kind === 'dust') { const dx = p.x - mx, dy = p.y - my, dd = Math.hypot(dx, dy); if (dd < 90) { p.x += dx / dd * 1.2; p.y += dy / dd * 1.2; }
          p.y += p.vy; p.x += p.vx + Math.sin(p.t * .01 + p.a) * .15; ctx.globalAlpha = p.o * (.6 + .4 * Math.sin(p.t * .04 + p.a)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; if (p.y > H + 10) ps[i] = make(false); }
        else if (kind === 'petals') { p.y += p.vy; p.x += p.vx + Math.sin(p.t * p.sway) * .8; p.a += p.spin; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, .55 + .45 * Math.sin(p.t * .05));
          ctx.fillStyle = p.c; ctx.globalAlpha = .85; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .6, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; if (p.y > H + 20) ps[i] = make(false); }
        else if (kind === 'bubbles') { p.y += p.vy; p.x += Math.sin(p.t * p.sway + p.a) * .4; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.fillStyle = 'rgba(255,255,255,.12)';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(p.x - p.r * .35, p.y - p.r * .4, p.r * .22, p.r * .12, -.6, 0, 7); ctx.fill(); if (p.y < -40) ps[i] = make(false); }
        else if (kind === 'sparkle') { const k = Math.sin(Math.PI * Math.min(1, p.t / p.life)), s = p.r * k; ctx.fillStyle = p.c; ctx.globalAlpha = k; ctx.beginPath();
          ctx.moveTo(p.x, p.y - s * 2); ctx.quadraticCurveTo(p.x, p.y, p.x + s * 2, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s * 2); ctx.quadraticCurveTo(p.x, p.y, p.x - s * 2, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s * 2); ctx.fill(); ctx.globalAlpha = 1; if (p.t > p.life) ps[i] = make(false); }
        else if (kind === 'sparks') { p.y += p.vy; p.x += p.vx; p.vy *= .995; const o = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, o); ctx.fillRect(p.x, p.y, p.r, p.r * 4); ctx.globalAlpha = 1; if (p.t > p.life) ps[i] = make(false); }
        else if (kind === 'confetti') { p.y += p.vy; p.x += p.vx; p.a += p.spin; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); if (p.y > H + 10) ps[i] = make(false); }
      });
      pops.forEach((q, i) => { q.t++; ctx.strokeStyle = `rgba(255,255,255,${1 - q.t / 18})`; ctx.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, r1 = q.r + q.t * 1.2, r2 = r1 + 5; ctx.beginPath(); ctx.moveTo(q.x + Math.cos(a) * r1, q.y + Math.sin(a) * r1); ctx.lineTo(q.x + Math.cos(a) * r2, q.y + Math.sin(a) * r2); ctx.stroke(); } if (q.t > 18) pops.splice(i, 1); });
      requestAnimationFrame(draw);
    };
    const start = () => { size(); ps = Array.from({ length: N }, () => make(true)); draw(); };
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv);
    if (io) new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(cv);
    requestAnimationFrame(start);
  }

  /* ---------- fly an image into the cart ---------- */
  window.ctrlFly = (from, to) => {
    if (!from || !to) return;
    const bump = () => { to.classList.remove('m-bump'); void to.offsetWidth; to.classList.add('m-bump'); };
    if (reduce || !from.getBoundingClientRect) return bump();
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), c = from.cloneNode(true);
    Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 9999, pointerEvents: 'none', borderRadius: '18px', objectFit: 'cover', boxShadow: '0 20px 50px rgba(0,0,0,.3)' });
    d.body.appendChild(c);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const an = c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5 - 120}px) scale(.55) rotate(-8deg)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.08) rotate(-20deg)`, opacity: .4 }], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' });
    an.onfinish = () => { c.remove(); bump(); };
  };

  /* ---------- start ---------- */
  const go = () => {
    scan();
    $$('[data-parallax]').forEach(el => !reduce && par.push({ el, x: 0, y: 0 }));
    $$('[data-scroll]').forEach(el => !reduce && scr.push(el));
    $$('[data-eyes] .m-pupil').forEach(p => !reduce && eyes.push(p));
    $$('[data-eyes]').forEach(e => { if (reduce) return; const blink = () => { e.classList.add('blink'); setTimeout(() => e.classList.remove('blink'), 160); setTimeout(blink, 2500 + Math.random() * 3500); }; setTimeout(blink, 2000); });
    prog = d.querySelector('.m-progress');
    const mode = d.body.dataset.cursor;
    if (mode && fine && !reduce) {
      cur = d.createElement('div'); cur.className = 'm-cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span></span>'; d.body.appendChild(cur);
      const lab = cur.firstChild;
      d.addEventListener('pointerover', e => { const l = e.target.closest('[data-cursor-label]'), h = e.target.closest('a,button,label,select,input,summary,[data-cursor-label]');
        cur.classList.add('on'); cur.classList.toggle('lab', !!l); cur.classList.toggle('hov', !!h && !l); if (l) lab.textContent = l.dataset.cursorLabel; });
      d.addEventListener('pointerleave', () => cur.classList.remove('on'));
      addEventListener('pointerdown', () => cur.classList.add('down')); addEventListener('pointerup', () => cur.classList.remove('down'));
    }
    requestAnimationFrame(loop);
  };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', go); else go();
})();
