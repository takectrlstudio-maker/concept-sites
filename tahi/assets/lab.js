/* CTRL STUDIO concept "lab" effects (demos only). Each effect is a signature for ONE concept; see studio-memory/motion-library.md.
   canvas[data-gl="silk|sun|water|aurora"]  WebGL shader background (pauses off-screen; CSS background is the fallback); data-sx/data-sy/data-day feed the sun
   [data-ring]           3D carousel: children sit on a cylinder; drag or scroll spins it
   [data-stack]          sticky stacking cards; earlier cards shrink and dim as the next one lands
   [data-drop]           physics stickers: children fall in, bounce, and can be thrown around
   [data-imgtrail="a.webp,b.webp"]  cursor image trail inside the element (touch: a tap drops three)
   [data-repel]          letters flee from the pointer (touch: a tap scatters them)
   [data-flap="WORD|WORD"]  split-flap board cycling through words
   canvas[data-scratch]  scratch card covering its next sibling; data-scratch="cover text"
   [data-compare]        before/after slider: two images + an <input type=range>
   [data-goo]            gooey blobs chasing the pointer (SVG goo filter)
   [data-orbit]          children orbit in a tilted 3D ellipse (pauses on hover)
   [data-pscroll]        sets --p (0→1) as the element scrolls through the viewport (for CSS-only 3D scenes) */
(() => {
  const d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = d) => [...r.querySelectorAll(s)], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const onScreen = (el, cb) => new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: '80px' }).observe(el);

  /* ---------- WebGL shaders ---------- */
  const N = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.02;a*=.5;}return v;}`;
  const FS = {
    // gold satin folds on deep green
    silk: `vec2 q=uv*vec2(r.x/r.y,1.)*1.3;float w=fbm(q*1.2+vec2(t*.03,t*.02)+m*.25);float f=sin((q.x*.9+q.y*1.3+w*1.7)*2.4+t*.18);
      float s=f*.5+.5;vec3 c=mix(vec3(.05,.13,.10),vec3(.11,.25,.19),smoothstep(.1,.9,w));c=mix(c,vec3(.72,.56,.28),pow(s,9.)*.55);c+=vec3(1.,.88,.58)*pow(s,40.)*.35;c*=.85+.15*smoothstep(1.2,.2,length(uv-.5));`,
    // a living sun on a desert sky; data-sx/data-sy move the sun, data-day (0 night → 1 noon) sets the light
    sun: `vec2 p=(uv-sp)*vec2(r.x/r.y,1.);float d=length(p),day=clamp(dl,0.,1.),up=smoothstep(-.06,.12,sp.y);
      vec3 top=mix(vec3(.02,.03,.09),vec3(.16,.36,.70),day),hz=mix(vec3(.12,.06,.18),vec3(1.,.58,.30),clamp(day*1.8,0.,1.));hz=mix(hz,vec3(.98,.86,.66),smoothstep(.55,1.,day));
      vec3 c=mix(hz,top,smoothstep(0.,.95,uv.y));float an=atan(p.y,p.x),cor=fbm(vec2(an*3.,d*6.-t*.6));
      c+=vec3(1.,.5,.18)*(.045/(d+.03))*(.6+cor*.5)*up;c+=vec3(1.,.7,.3)*pow(max(0.,sin(an*12.+t*.25+cor*3.)),10.)*smoothstep(.5,.07,d)*.25*up;
      c=mix(c,vec3(1.,.96,.82),smoothstep(.07,.06,d)*up);c+=step(.996,h(floor(gl_FragCoord.xy/2.)))*(1.-smoothstep(0.,.35,day))*smoothstep(.25,.8,uv.y)*.9;`,
    // sunlit caustics under clear water
    water: `vec2 p=mod(uv*vec2(r.x/r.y,1.)*5.+m*.4,6.28318)-250.;float c0=1.;vec2 i=p;for(int k=0;k<4;k++){float tt=t*.3*(1.-3.5/float(k+1));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
      c0+=1./length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005)));}c0/=4.;c0=1.17-pow(c0,1.4);float v=pow(abs(c0),8.);
      vec3 c=mix(vec3(.02,.17,.22),vec3(.03,.30,.36),uv.y)+vec3(.62,.95,.9)*clamp(v,0.,1.)*.55;`,
    // soft aurora of skin tones
    aurora: `vec2 p=uv*vec2(r.x/r.y,1.);float a=fbm(p*1.4+vec2(t*.05,-t*.02)+m*.3),b=fbm(p*2.2-vec2(t*.03,t*.04)+a*1.3);
      float rb=sin(p.x*2.2+a*3.+t*.12)*.5+.5;rb=pow(rb,3.)*smoothstep(.05,.9,uv.y+b*.3);
      vec3 c=mix(vec3(.985,.95,.92),vec3(.97,.82,.77),smoothstep(.35,.85,a));c=mix(c,vec3(.84,.82,.96),smoothstep(.45,.9,b)*.6);c=mix(c,vec3(.78,.90,.84),rb*.5);
      vec2 l=vec2((.5+m.x)*r.x/r.y,.55+m.y);c+=vec3(1.,.93,.84)*.24*exp(-length(p-l)*2.6);c=min(c,vec3(1.));`
  };
  if (!reduce) $$('canvas[data-gl]').forEach(cv => {
    const body = FS[cv.dataset.gl]; const g = body && cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!g) return;
    const src = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;uniform vec2 sp;uniform float dl;${N}void main(){vec2 uv=gl_FragCoord.xy/r;${body}gl_FragColor=vec4(c,1.);}`;
    const sh = (ty, s) => { const o = g.createShader(ty); g.shaderSource(o, s); g.compileShader(o); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, src)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return; g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const al = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(al); g.vertexAttribPointer(al, 2, g.FLOAT, false, 0, 0);
    const uR = g.getUniformLocation(pr, 'r'), uT = g.getUniformLocation(pr, 't'), uM = g.getUniformLocation(pr, 'm'), uS = g.getUniformLocation(pr, 'sp'), uD = g.getUniformLocation(pr, 'dl');
    const q = +(cv.dataset.q || .5); let vis = false, raf = 0, mx = 0, my = 0, tx = 0, ty = 0; const t0 = performance.now();
    const size = () => { const b = cv.getBoundingClientRect(); cv.width = Math.max(1, b.width * q); cv.height = Math.max(1, b.height * q); g.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = .5 - e.clientY / innerHeight; }, { passive: true });
    const draw = () => { mx += (tx - mx) * .05; my += (ty - my) * .05; g.uniform2f(uR, cv.width, cv.height); g.uniform1f(uT, (performance.now() - t0) / 1000); g.uniform2f(uM, mx, my); g.uniform2f(uS, +(cv.dataset.sx || .5), +(cv.dataset.sy || .45)); g.uniform1f(uD, +(cv.dataset.day ?? 1)); g.drawArrays(g.TRIANGLES, 0, 3); raf = vis ? requestAnimationFrame(draw) : 0; };
    onScreen(cv, v => { vis = v; if (v && !raf) raf = requestAnimationFrame(draw); });
    cv.classList.add('lab-on');
  });

  /* ---------- scroll progress for CSS scenes ---------- */
  const ps = $$('[data-pscroll]');
  if (ps.length) { const f = () => { for (const s of ps) { const r = s.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) continue; s.style.setProperty('--p', cl(-r.top / Math.max(1, r.height - innerHeight)).toFixed(4)); } requestAnimationFrame(f); }; requestAnimationFrame(f); }

  /* ---------- 3D ring carousel ---------- */
  $$('[data-ring]').forEach(ring => {
    const kids = [...ring.children], n = kids.length; let rot = 0, vel = reduce ? 0 : .08, drag = null, lastY = scrollY;
    const lay = () => { const w = kids[0].offsetWidth, R = Math.round(w / 2 / Math.tan(Math.PI / n) * 1.12); ring.style.setProperty('--R', R + 'px'); kids.forEach((k, i) => k.style.transform = `rotateY(${i * 360 / n}deg) translateZ(${R}px)`); };
    lay(); addEventListener('resize', lay);
    ring.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rot }; ring.setPointerCapture(e.pointerId); });
    ring.addEventListener('pointermove', e => { if (drag) { const nr = drag.r + (e.clientX - drag.x) * .25; vel = nr - rot; rot = nr; } });
    ring.addEventListener('pointerup', () => drag = null); ring.addEventListener('pointercancel', () => drag = null);
    let vis = false; onScreen(ring, v => vis = v);
    const f = () => { if (vis && !drag) { const dy = scrollY - lastY; vel += dy * .01; vel *= .95; if (!reduce && Math.abs(vel) < .08) vel = .08 * Math.sign(vel || 1); rot += vel; } lastY = scrollY;
      ring.style.transform = `translateZ(calc(var(--R) * -1)) rotateY(${rot.toFixed(2)}deg)`;
      const fr = ((-rot % 360) + 360) % 360; kids.forEach((k, i) => { const a = Math.abs(((i * 360 / n - fr + 540) % 360) - 180); k.classList.toggle('front', a < 180 / n); });
      requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });

  /* ---------- sticky stack ---------- */
  $$('[data-stack]').forEach(st => {
    const cards = [...st.children]; cards.forEach((c, i) => c.style.setProperty('--i', i));
    if (reduce) return;
    const f = () => { cards.forEach((c, i) => { const nx = cards[i + 1]; if (!nx) return; const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
      const k = cl(1 - (b.top - a.top) / Math.max(1, a.height)); c.style.setProperty('--k', k.toFixed(3)); }); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });

  /* ---------- physics stickers ---------- */
  $$('[data-drop]').forEach(box => {
    const its = [...box.children].map((el, i) => ({ el, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, w: 0, h: 0, i }));
    const W = () => box.clientWidth, H = () => box.clientHeight;
    const place = () => its.forEach((p, i) => { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.x = (W() - p.w) * ((i * .37 + .1) % 1); p.y = -p.h - i * 90; p.vx = (Math.random() - .5) * 3; p.a = (Math.random() - .5) * 40; p.va = (Math.random() - .5) * 4; });
    const put = p => p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.a.toFixed(1)}deg)`;
    if (reduce) { its.forEach((p, i) => { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; p.x = (W() - p.w) * ((i * .37 + .1) % 1); p.y = H() - p.h - (i % 2) * p.h * .6; p.a = (i % 3 - 1) * 8; put(p); }); return; }
    let go = false, grab = null, raf = 0;
    const step = () => {
      for (const p of its) { if (p === grab) continue; p.vy += .55; p.vx *= .995; p.x += p.vx; p.y += p.vy; p.a += p.va; p.va *= .98;
        if (p.y + p.h > H()) { p.y = H() - p.h; p.vy *= -.45; p.vx *= .8; p.va = p.vx * .6; if (Math.abs(p.vy) < 1) p.vy = 0; }
        if (p.x < 0) { p.x = 0; p.vx *= -.6; } if (p.x + p.w > W()) { p.x = W() - p.w; p.vx *= -.6; } }
      for (let i = 0; i < its.length; i++) for (let j = i + 1; j < its.length; j++) { const A = its[i], B = its[j];
        const dx = (B.x + B.w / 2) - (A.x + A.w / 2), dy = (B.y + B.h / 2) - (A.y + A.h / 2), md = (A.w + B.w) * .42, dd = Math.hypot(dx, dy) || 1;
        if (dd < md) { const o = (md - dd) / 2, ux = dx / dd, uy = dy / dd; if (A !== grab) { A.x -= ux * o; A.y -= uy * o; } if (B !== grab) { B.x += ux * o; B.y += uy * o; } } }
      its.forEach(put); raf = requestAnimationFrame(step);
    };
    onScreen(box, v => { if (v && !go) { go = true; place(); } if (v && !raf) raf = requestAnimationFrame(step); if (!v && raf) { cancelAnimationFrame(raf); raf = 0; } });
    let lx = 0, ly = 0;
    box.addEventListener('pointerdown', e => { const el = e.target.closest('[data-drop] > *'); if (!el) return; grab = its.find(p => p.el === el); const r = box.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; grab.ox = lx - grab.x; grab.oy = ly - grab.y; el.setPointerCapture(e.pointerId); el.classList.add('held'); });
    box.addEventListener('pointermove', e => { if (!grab) return; const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; grab.vx = x - lx; grab.vy = y - ly; lx = x; ly = y; grab.x = x - grab.ox; grab.y = y - grab.oy; });
    const up = () => { if (grab) { grab.el.classList.remove('held'); grab.va = grab.vx * .8; } grab = null; }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  });

  /* ---------- image trail ---------- */
  if (!reduce) $$('[data-imgtrail]').forEach(z => {
    const srcs = z.dataset.imgtrail.split(','); let i = 0, lx = -999, ly = -999;
    srcs.forEach(s => { const im = new Image(); im.src = s; });
    const drop = (x, y) => { const r = z.getBoundingClientRect(), im = d.createElement('img'); im.src = srcs[i++ % srcs.length]; im.alt = ''; im.className = 'lab-trail';
      im.style.left = (x - r.left) + 'px'; im.style.top = (y - r.top) + 'px'; im.style.setProperty('--r', ((Math.random() - .5) * 16).toFixed(1) + 'deg');
      z.appendChild(im); setTimeout(() => im.remove(), 1100); };
    if (fine) z.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - lx, e.clientY - ly) < 90) return; lx = e.clientX; ly = e.clientY; drop(e.clientX, e.clientY); });
    // touch: a tap on empty space drops a short fan of three photos
    else z.addEventListener('pointerdown', e => { if (e.target.closest('a,button,input,select,label,summary,[data-no-trail]')) return;
      [0, 1, 2].forEach(k => setTimeout(() => drop(e.clientX + (k - 1) * 70, e.clientY + (k === 1 ? -36 : 24)), k * 110)); });
  });

  /* ---------- letters that flee ---------- */
  if (!reduce) $$('[data-repel]').forEach(el => {
    const t = el.textContent; el.setAttribute('aria-label', t); el.textContent = '';
    const cs = [...t].map(ch => { const s = d.createElement('span'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.className = 'lab-ch'; el.appendChild(s); return s; });
    const push = (x, y, R, amp) => cs.forEach(s => { const r = s.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = cx - x, dy = cy - y, dd = Math.max(1, Math.hypot(dx, dy));
      if (dd < R) { const k = (1 - dd / R) * amp; s.style.translate = `${(dx / dd * k).toFixed(1)}px ${(dy / dd * k).toFixed(1)}px`; s.style.rotate = `${(dx / dd * k * .4).toFixed(1)}deg`; } else { s.style.translate = ''; s.style.rotate = ''; } });
    if (fine) addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); if (e.clientY < b.top - 200 || e.clientY > b.bottom + 200) return; push(e.clientX, e.clientY, 180, 46); }, { passive: true });
    // touch: a tap scatters the letters, then they settle back
    else { let tm; el.addEventListener('pointerdown', e => { const b = el.getBoundingClientRect(); push(e.clientX, e.clientY, Math.max(240, b.width * .35), 80); clearTimeout(tm); tm = setTimeout(() => push(-9e3, -9e3, 1, 0), 700); }); }
  });

  /* ---------- split-flap board ---------- */
  $$('[data-flap]').forEach(el => {
    const words = el.dataset.flap.split('|'), L = Math.max(...words.map(w => w.length)), A = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#·:₱';
    el.setAttribute('aria-label', words[0]); el.innerHTML = '';
    const cells = Array.from({ length: L }, () => { const c = d.createElement('span'); c.className = 'lab-flap'; c.setAttribute('aria-hidden', 'true'); c.textContent = ' '; el.appendChild(c); return c; });
    let wi = 0;
    const show = w => { w = w.padEnd(L); el.setAttribute('aria-label', w.trim()); cells.forEach((c, i) => { const target = w[i].toUpperCase(); if (reduce) { c.textContent = target; return; }
      let k = 0; const spins = 4 + i % 5; const tk = () => { c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); c.textContent = k++ < spins ? A[(Math.random() * A.length) | 0] : target; if (k <= spins) setTimeout(tk, 70); }; setTimeout(tk, i * 35); }); };
    let vis = false; onScreen(el, v => { if (v && !vis) show(words[0]); vis = v; });
    if (words.length > 1) setInterval(() => { if (vis) show(words[wi = (wi + 1) % words.length]); }, 3600);
  });

  /* ---------- scratch card ---------- */
  $$('canvas[data-scratch]').forEach(cv => {
    const x = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1); let done = false, down = false, n = 0;
    const paint = () => { const b = cv.getBoundingClientRect(); cv.width = b.width * dpr; cv.height = b.height * dpr; x.scale(dpr, dpr);
      const gr = x.createLinearGradient(0, 0, b.width, b.height); gr.addColorStop(0, '#C9CED6'); gr.addColorStop(.5, '#EEF1F4'); gr.addColorStop(1, '#AEB5BF'); x.fillStyle = gr; x.fillRect(0, 0, b.width, b.height);
      x.fillStyle = 'rgba(0,0,0,.45)'; x.font = '700 15px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText(cv.dataset.scratch || 'Scratch here', b.width / 2, b.height / 2 + 5); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; };
    paint();
    const scr = e => { if (!down || done) return; const b = cv.getBoundingClientRect(); x.beginPath(); x.arc(e.clientX - b.left, e.clientY - b.top, 22, 0, 7); x.fill();
      if (++n % 12 === 0) { const px = x.getImageData(0, 0, cv.width, cv.height).data; let c = 0; for (let i = 3; i < px.length; i += 64) if (px[i] < 40) c++; if (c / (px.length / 64) > .45) win(); } };
    const win = () => { if (cv.classList.contains('gone')) return; done = true; cv.classList.add('gone'); cv.dispatchEvent(new CustomEvent('scratched', { bubbles: true })); };
    if (!cv.hasAttribute('tabindex')) cv.tabIndex = 0; if (!cv.hasAttribute('role')) { cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', (cv.dataset.scratch || 'Scratch card') + ' (press Enter to reveal)'); }
    cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); scr(e); }); cv.addEventListener('pointermove', scr);
    cv.addEventListener('pointerup', () => down = false); cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); win(); } });
  });

  /* ---------- before / after ---------- */
  $$('[data-compare]').forEach(c => { const r = c.querySelector('input[type=range]'); if (!r) return; const set = () => c.style.setProperty('--c', r.value + '%'); r.addEventListener('input', set); set(); });

  /* ---------- goo blobs ---------- */
  if (!reduce) $$('[data-goo]').forEach(z => {
    const n = +(z.dataset.goo || 7), bs = Array.from({ length: n }, (_, i) => { const b = d.createElement('i'); b.className = 'lab-blob'; b.style.setProperty('--s', (1 - i / n * .65).toFixed(2)); z.appendChild(b); return { b, x: 0, y: 0 }; });
    let tx = z.clientWidth * .7, ty = z.clientHeight * .4, vis = false, t = 0;
    z.parentElement.addEventListener('pointermove', e => { const r = z.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; }, { passive: true });
    onScreen(z, v => vis = v);
    const f = () => { if (vis) { t += .016; if (!fine) { tx = z.clientWidth * (.5 + Math.sin(t * .7) * .3); ty = z.clientHeight * (.5 + Math.cos(t * .9) * .3); }
      let px = tx, py = ty; bs.forEach((o, i) => { o.x += (px - o.x) * (.32 - i * .025); o.y += (py - o.y) * (.32 - i * .025); o.b.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; px = o.x; py = o.y; }); }
      requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });

  /* ---------- 3D orbit ---------- */
  $$('[data-orbit]').forEach(o => {
    const kids = [...o.children], n = kids.length; let a = 0, hold = false, vis = false;
    o.addEventListener('pointerenter', () => hold = true); o.addEventListener('pointerleave', () => hold = false); onScreen(o, v => vis = v);
    const f = () => { if (vis && !hold && !reduce) a += .0035; const W = o.clientWidth / 2, H = o.clientHeight / 2;
      kids.forEach((k, i) => { const t = a + i / n * Math.PI * 2, z = Math.sin(t), s = .72 + (z + 1) * .18;
        const rx = Math.max(0, W - k.offsetWidth / 2 - 4); k.style.transform = `translate(-50%,-50%) translate(${(Math.cos(t) * rx).toFixed(1)}px,${(z * H * .55).toFixed(1)}px) scale(${s.toFixed(3)})`; k.style.zIndex = z > 0 ? 3 : 1; k.style.opacity = (.55 + (z + 1) * .225).toFixed(2); });
      requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
})();
