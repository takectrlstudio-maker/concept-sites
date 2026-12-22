/* Look-dev entry: renders the scene full-window for stills (used for the concept board, not shipped). */
import { mountSolea } from './scene/world';
const qs = new URLSearchParams(location.search);
const canvas = document.querySelector('canvas')!;
const n = (k: string, d: number) => (qs.has(k) ? Number(qs.get(k)) : d);
mountSolea({ canvas, assets: 'assets/solea', quality: (qs.get('q') as 'high') || 'high', dpr: n('dpr', 1) }).then(w => {
  (window as unknown as { W: typeof w }).W = w;
  w.rig.yaw = n('yaw', w.rig.yaw); w.rig.pitch = n('pitch', w.rig.pitch); w.rig.dist = n('dist', w.rig.dist); w.rig.fov = n('fov', w.rig.fov);
  w.rig.target.set(n('tx', w.rig.target.x), n('ty', w.rig.target.y), n('tz', w.rig.target.z));
  w.place();
  const off = n('off', 0); // shift the picture sideways (fraction of the width) so the house sits right of a headline
  if (off) { const W = canvas.clientWidth, H = canvas.clientHeight; w.camera.setViewOffset(W, H, -off * W, 0, W, H); }
  if (qs.has('panels')) w.setPanels(n('panels', 30));
  w.setTime(n('t', .5));
  w.render(); w.render();
  document.body.dataset.ready = '1';
});
