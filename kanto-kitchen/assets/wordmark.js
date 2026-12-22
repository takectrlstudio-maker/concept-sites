// One word, one idea: plays the one change in a concept site's logo once it is in view, and again on hover.
// The logos are drawn by tools/wordmarks/wordmarks.py (which also writes their CSS into the page head).
(() => {
  const marks = [...document.querySelectorAll('svg.wmk:not(.wmk-cur)')]; if (!marks.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (m, wait) => { m.classList.remove('on'); clearTimeout(m._t); m._t = setTimeout(() => m.classList.add('on'), reduce ? 0 : wait); };
  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target); play(e.target, 1100);
  }), { threshold: .5 });
  marks.forEach(m => {
    if (io) io.observe(m); else play(m, 0);
    const host = m.parentElement;
    host.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && m.classList.contains('on')) play(m, 450); });
  });
})();
