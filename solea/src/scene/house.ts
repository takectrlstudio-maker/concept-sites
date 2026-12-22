/* The Phoenix house: a desert-modern build on a cut slab of desert ground.
   Massing and materials follow Phoenix/Scottsdale contemporary homes: stucco boxes with parapets and metal coping,
   a cantilevered roof edge over floor-to-ceiling glass, a cedar slat screen, a pool with concrete coping, a steel carport
   with a solar roof, gravel xeriscape. Surfaces are Poly Haven CC0 scans (tools/solea/README.md lists which). */
import {
  Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, BoxGeometry, CylinderGeometry, PlaneGeometry, Shape,
  ExtrudeGeometry, CanvasTexture, SRGBColorSpace, RepeatWrapping, Matrix4, Euler, Quaternion, Vector3, Color,
  CatmullRomCurve3, TubeGeometry, MeshBasicMaterial, DoubleSide, BackSide, Object3D, CircleGeometry
} from 'three';
import { boxUV, rbox, at, scanMat, V, tex } from './util';
import { PANEL } from './panels';

export type HouseParts = {
  root: Group;
  slots: Matrix4[];          // panel placements: main roof rows first, then the wing, then the carport
  glow: MeshStandardMaterial[]; // interior and lamp materials that light up at night
  water: MeshStandardMaterial;
  battery: Object3D; inverter: Object3D; charger: Object3D; meter: Object3D; pole: Object3D; poleTop: Vector3;
  anchors: Record<string, Vector3>; // where energy lines start/end
  battLed: MeshStandardMaterial;
};

function strataTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!;
  const bands = ['#cfa676', '#c39363', '#dab88c', '#b07f52', '#c79a6a', '#9e6d45', '#b98a5c', '#8a5c3a'];
  let y = 0, i = 0;
  while (y < 512) {
    const h = 26 + ((i * 37) % 40);
    x.fillStyle = bands[i % bands.length];
    x.beginPath(); x.moveTo(0, y);
    for (let s = 0; s <= 512; s += 16) x.lineTo(s, y + Math.sin(s * .02 + i) * 3 + Math.sin(s * .07 + i * 2) * 1.5);
    x.lineTo(512, y + h + 4); x.lineTo(0, y + h + 4); x.closePath(); x.fill();
    y += h; i++;
  }
  const d = x.getImageData(0, 0, 512, 512); let s = 3;
  for (let p = 0; p < d.data.length; p += 4) { s = (s * 16807) % 2147483647; const n = (s / 2147483647 - .5) * 34; d.data[p] += n; d.data[p + 1] += n; d.data[p + 2] += n * .8; }
  x.putImageData(d, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8;
  return t;
}

function roundRect(w: number, d: number, r: number) {
  const s = new Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function buildHouse(A: string): HouseParts {
  const T = `${A}/tex`;
  const root = new Group();
  const plaster = scanMat(T, 'painted_plaster_wall', { tint: '#f4efe6', normal: .6 });
  const sand = scanMat(T, 'painted_plaster_wall', { tint: '#e8d2ad', normal: .7 });
  const gravel = scanMat(T, 'gravel_ground_01', { tint: '#efe0c8', normal: 1.2 });
  const pavers = scanMat(T, 'concrete_pavers_02', { tint: '#eee3d3', normal: .8 });
  const concrete = scanMat(T, 'brushed_concrete_03', { tint: '#e7e1d8', normal: .5 });
  const wood = scanMat(T, 'fine_grained_wood', { tint: '#e0a875', normal: .8 });
  const steel = new MeshStandardMaterial({ color: '#1c1d20', roughness: .45, metalness: .7 });
  const coping = new MeshStandardMaterial({ color: '#2a2b2e', roughness: .35, metalness: .8 });
  const glass = new MeshPhysicalMaterial({ color: '#2a3a44', roughness: .03, metalness: 0, transparent: true, opacity: .58, envMapIntensity: 1.6, clearcoat: 1, specularIntensity: 1 });
  const glow: MeshStandardMaterial[] = [];

  /* ---------- the slab: desert ground with its strata showing on the cut edge ---------- */
  const W = 24, D = 19.5, TH = 1.25;
  const slabGeo = new ExtrudeGeometry(roundRect(W, D, 1.2), { depth: TH, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 3, curveSegments: 12 });
  slabGeo.rotateX(Math.PI / 2); slabGeo.translate(-.5, 0, .75);
  boxUV(slabGeo, 3.2);
  const strata = new MeshStandardMaterial({ map: strataTexture(), roughness: .95 });
  const slab = new Mesh(slabGeo, [gravel, strata]); slab.receiveShadow = true; slab.castShadow = true;
  root.add(slab);

  /* ---------- hardscape ---------- */
  const patio = rbox(11.2, .06, 6.2, pavers, .02, 2.4); at(patio, -2.6, .03, 5.75); root.add(patio);
  const drive = rbox(5.8, .05, 13.2, concrete, .02, 3); at(drive, 6.2, .025, 3.9); root.add(drive);
  const path = rbox(1.6, .05, 3.2, pavers, .02, 2.4); at(path, 2.2, .03, 9.2); root.add(path);

  const dg = scanMat(T, 'gravel_ground_01', { tint: '#b89c7c', normal: 1.4 });
  for (const [x, z, r] of [[-9.8, 7.4, 2.6], [2.6, 9.3, 1.7], [10.2, 6.6, 1.6], [-10.2, -4.2, 2.4], [9.9, -5.4, 2], [1.6, -5.6, 1.4]]) {
    const bed = new Mesh(boxUV(new CircleGeometry(r, 40).rotateX(-Math.PI / 2), 3), dg); at(bed, x, .012, z); bed.receiveShadow = true; root.add(bed);
  }

  /* ---------- pool: coping, tiled basin, water ---------- */
  const pool = new Group(); at(pool, -3.2, 0, 5.9);
  const pw = 6.2, pd = 2.8;
  const cop = new MeshStandardMaterial({ color: '#efe9df', roughness: .7 });
  for (const [w, d, x, z] of [[pw + .7, .35, 0, pd / 2 + .175], [pw + .7, .35, 0, -pd / 2 - .175], [.35, pd, pw / 2 + .175, 0], [.35, pd, -pw / 2 - .175, 0]] as number[][]) {
    const c = rbox(w, .1, d, cop, .025); at(c, x, .1, z); pool.add(c);
  }
  const basin = new Mesh(new BoxGeometry(pw, .02, pd), new MeshStandardMaterial({ color: '#7fd0d8', roughness: .4 })); at(basin, 0, .02, 0); pool.add(basin);
  const water = new MeshStandardMaterial({ color: '#2fa4bd', roughness: .04, metalness: .1, transparent: true, opacity: .9, envMapIntensity: 1.4 });
  water.normalMap = tex(`${T}/water_nor.webp`); water.normalMap.repeat.set(2.2, 1); water.normalScale.setScalar(.35);
  const wm = new Mesh(new PlaneGeometry(pw, pd).rotateX(-Math.PI / 2), water); at(wm, 0, .085, 0); wm.receiveShadow = true; pool.add(wm);
  root.add(pool);

  /* ---------- main volume A: living wing, white stucco ---------- */
  const A0 = { x0: -7, x1: 3, z0: -4, z1: 3, h: 3.6, par: .55 };
  const aw = A0.x1 - A0.x0, ad = A0.z1 - A0.z0, ax = (A0.x0 + A0.x1) / 2, az = (A0.z0 + A0.z1) / 2;
  // back and side walls as one block, the front is mostly glass so it is built from pieces
  const back = rbox(aw, A0.h + A0.par, ad - 1.6, plaster, .04); at(back, ax, (A0.h + A0.par) / 2, az - .8); root.add(back);
  const pierR = rbox(1.9, A0.h + A0.par, 1.6, plaster, .04); at(pierR, A0.x1 - .95, (A0.h + A0.par) / 2, A0.z1 - .8); root.add(pierR);
  const pierL = rbox(.5, A0.h + A0.par, 1.6, plaster, .04); at(pierL, A0.x0 + .25, (A0.h + A0.par) / 2, A0.z1 - .8); root.add(pierL);
  const lintel = rbox(aw - 2.4, .65, 1.6, plaster, .04); at(lintel, ax - .7, A0.h + A0.par - .325, A0.z1 - .8); root.add(lintel);
  // the warm room seen through the glass
  const room = new MeshStandardMaterial({ color: '#d9c2a2', roughness: .9, emissive: new Color('#ffb46b'), emissiveIntensity: 0, side: BackSide });
  glow.push(room);
  const inside = new Mesh(new BoxGeometry(aw - 2.5, A0.h - .55, 1.3), room); at(inside, ax - .7, (A0.h - .55) / 2 + .02, A0.z1 - .95); root.add(inside);
  // furniture silhouettes inside, so the glass reads as a room
  const sofa = rbox(2.6, .45, .8, new MeshStandardMaterial({ color: '#b9a78f', roughness: .9 }), .08); at(sofa, ax - 2.6, .23, A0.z1 - 1.3); root.add(sofa);
  const lampIn = rbox(.4, 1.6, .4, new MeshStandardMaterial({ color: '#efe6d6', roughness: .8 }), .1); at(lampIn, ax + 1.4, .8, A0.z1 - 1.3); root.add(lampIn);
  // floor-to-ceiling sliders: glass + black frames + mullions
  const gl = new Mesh(new PlaneGeometry(aw - 2.4, A0.h - .45), glass); at(gl, ax - .7, (A0.h - .45) / 2, A0.z1 - .22); root.add(gl);
  const fr = steel;
  const gw = aw - 2.4;
  for (let i = 0; i <= 4; i++) { const m = rbox(.07, A0.h - .45, .08, fr, .01); at(m, ax - .7 - gw / 2 + i * gw / 4, (A0.h - .45) / 2, A0.z1 - .2); root.add(m); }
  for (const y of [.03, A0.h - .47]) { const m = rbox(gw, .07, .1, fr, .01); at(m, ax - .7, y, A0.z1 - .2); root.add(m); }
  // cantilevered roof edge over the glass: a thin dark fascia
  const roofEdge = rbox(aw + .4, .32, 1.5, plaster, .03); at(roofEdge, ax, A0.h + A0.par - .16, A0.z1 + .55); root.add(roofEdge);
  const fascia = rbox(aw + .44, .06, 1.54, coping, .01); at(fascia, ax, A0.h + A0.par + .02, A0.z1 + .55); root.add(fascia);
  // parapet coping on the other three sides
  for (const [w, d, x, z] of [[aw + .1, .3, ax, A0.z0 + .1], [.3, ad, A0.x0 + .1, az], [.3, ad, A0.x1 - .1, az]] as number[][]) {
    const c = rbox(w, .06, d, coping, .01); at(c, x, A0.h + A0.par + .03, z); root.add(c);
  }
  // roof deck (light membrane) inside the parapet
  const deck = new Mesh(new BoxGeometry(aw - .6, .05, ad - .4), new MeshStandardMaterial({ color: '#d8d4cc', roughness: .9 }));
  at(deck, ax, A0.h + A0.par + .005, az - .1); deck.receiveShadow = true; root.add(deck);
  // front door: tall pivot door in cedar, set into the right pier
  const door = rbox(1.15, 2.75, .08, wood, .01, 1.2); at(door, A0.x1 - 1.05, 1.375, A0.z1 + .02); root.add(door);
  const pull = rbox(.04, 1.3, .06, coping, .01); at(pull, A0.x1 - .6, 1.3, A0.z1 + .09); root.add(pull);
  const sconce = new MeshStandardMaterial({ color: '#2a2b2e', emissive: new Color('#ffd29a'), emissiveIntensity: 0, roughness: .4 }); glow.push(sconce);
  const lampA = rbox(.12, .32, .1, sconce, .02); at(lampA, A0.x1 - 1.85, 2.2, A0.z1 + .06); root.add(lampA);

  /* ---------- wing B: two storeys in sand stucco with a cedar slat screen ---------- */
  const B = { x0: -8.2, x1: -2.9, z0: -6.4, z1: -.6, h: 6.7, par: .5 };
  const bw = B.x1 - B.x0, bd = B.z1 - B.z0, bx = (B.x0 + B.x1) / 2, bz = (B.z0 + B.z1) / 2;
  const wing = rbox(bw, B.h + B.par, bd, sand, .05); at(wing, bx, (B.h + B.par) / 2, bz); root.add(wing);
  for (const [w, d, x, z] of [[bw + .1, .3, bx, B.z0 + .1], [bw + .1, .3, bx, B.z1 - .1], [.3, bd, B.x0 + .1, bz], [.3, bd, B.x1 - .1, bz]] as number[][]) {
    const c = rbox(w, .06, d, coping, .01); at(c, x, B.h + B.par + .03, z); root.add(c);
  }
  const deckB = new Mesh(new BoxGeometry(bw - .6, .05, bd - .6), new MeshStandardMaterial({ color: '#d8d4cc', roughness: .9 }));
  at(deckB, bx, B.h + B.par - .04, bz); deckB.receiveShadow = true; root.add(deckB);
  // upper window facing the street, with a deep reveal and a slat screen
  const roomB = new MeshStandardMaterial({ color: '#cdb491', roughness: .9, emissive: new Color('#ffb46b'), emissiveIntensity: 0, side: BackSide }); glow.push(roomB);
  const recess = new Mesh(new BoxGeometry(3.4, 2.2, .4), roomB); at(recess, bx + .2, B.h - 1.75, B.z1 - .1); root.add(recess);
  const gB = new Mesh(new PlaneGeometry(3.4, 2.2), glass); at(gB, bx + .2, B.h - 1.75, B.z1 + .1); root.add(gB);
  for (let i = 0; i < 17; i++) { const s = rbox(.07, 2.6, .12, wood, .01, 1.2); at(s, bx + .2 - 1.75 + i * .22, B.h - 1.75, B.z1 + .3); root.add(s); }
  const rail = rbox(3.8, .08, .16, wood, .01, 1.2); at(rail, bx + .2, B.h - .4, B.z1 + .3); root.add(rail);
  const rail2 = rail.clone(); rail2.position.y = B.h - 3.1; root.add(rail2);
  // east face of the wing above the living roof: a tall slot window
  const slotIn = new Mesh(new BoxGeometry(.3, 2.4, 1.1), roomB); at(slotIn, B.x1 - .1, B.h - 1.6, bz - 1); root.add(slotIn);
  const slotGl = new Mesh(new PlaneGeometry(1.1, 2.4).rotateY(Math.PI / 2), glass); at(slotGl, B.x1 + .03, B.h - 1.6, bz - 1); root.add(slotGl);

  /* ---------- garden wall: a low stucco block wall with dark coping along the back and west side ---------- */
  for (const [w, d, x, z] of [[20.4, .22, -1.6, -8.75], [.22, 9.6, -11.75, -3.95]] as number[][]) {
    const wl = rbox(w, 1.15, d, sand, .03); at(wl, x, .575, z); root.add(wl);
    const cp = rbox(w + .06, .05, d + .08, coping, .01); at(cp, x, 1.17, z); root.add(cp);
  }

  /* ---------- solar slots ---------- */
  const slots: Matrix4[] = [];
  const tilt = (deg: number) => new Quaternion().setFromEuler(new Euler(deg * Math.PI / 180, 0, 0)); // positive tips the face toward +z (south)
  const legs = new Group(); root.add(legs);
  const railMat = new MeshStandardMaterial({ color: '#a4abb5', roughness: .35, metalness: .9 });
  const ballast = new MeshStandardMaterial({ color: '#cfc9bf', roughness: .95 });
  const addRow = (x0: number, n: number, z: number, y: number, deg: number, racks = true) => {
    const q = tilt(deg), pw = PANEL.w + .025;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * pw + pw / 2;
      slots.push(new Matrix4().compose(V(x, y + .42, z), q, V(1, 1, 1)));
    }
    if (!racks) return;
    // two rails under each row, legs front and back, concrete ballast blocks: a ballasted flat-roof rack
    const len = n * pw, cx = x0 + len / 2;
    for (const dz of [-.55, .55]) {
      const r = rbox(len + .1, .05, .05, railMat, .008); r.position.set(cx, y + .36 - dz * Math.tan(deg * Math.PI / 180) - .06, z + dz); legs.add(r);
    }
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * pw;
      for (const [dz, h] of [[.62, .26], [-.62, .5]] as number[][]) {
        const l = rbox(.05, h, .05, railMat, .008); l.position.set(x, y + h / 2 + .06, z + dz); legs.add(l);
        const b = rbox(.42, .1, .2, ballast, .015, .6); b.position.set(x, y + .05, z + dz); legs.add(b);
      }
    }
  };
  const roofY = A0.h + A0.par - .05;
  addRow(-2.6, 5, 1.55, roofY, 10);
  addRow(-2.6, 5, -.55, roofY, 10);
  addRow(-2.6, 5, -2.65, roofY, 10);
  addRow(B.x0 + .45, 4, B.z1 - 1.45, B.h + B.par - .05, 10);
  addRow(B.x0 + .45, 4, B.z0 + 1.55, B.h + B.par - .05, 10);

  /* ---------- carport: steel frame, solar roof, EV charger ---------- */
  const C = { x0: 3.6, x1: 8.9, z0: -2.8, z1: 3.4, h: 2.9 };
  const cpx = (C.x0 + C.x1) / 2, cpz = (C.z0 + C.z1) / 2;
  for (const [x, z] of [[C.x0 + .15, C.z0 + .2], [C.x1 - .15, C.z0 + .2], [C.x0 + .15, C.z1 - .3], [C.x1 - .15, C.z1 - .3]]) {
    const p = rbox(.16, C.h, .16, steel, .015); at(p, x, C.h / 2, z); root.add(p);
    const f = rbox(.36, .06, .36, concrete, .02); at(f, x, .03, z); root.add(f);
  }
  for (const z of [C.z0 + .2, C.z1 - .3]) { const b = rbox(C.x1 - C.x0 + .4, .3, .16, steel, .015); at(b, cpx, C.h + .15, z); root.add(b); }
  for (const x of [C.x0 + .15, C.x1 - .15]) { const b = rbox(.16, .3, C.z1 - C.z0 + .2, steel, .015); at(b, x, C.h + .15, cpz - .05); root.add(b); }
  for (let i = 1; i < 6; i++) { const b = rbox(.08, .12, C.z1 - C.z0, steel, .01); at(b, C.x0 + i * (C.x1 - C.x0) / 6, C.h + .36, cpz - .05); root.add(b); }
  { const pw = PANEL.w + .02, n = 4, q = tilt(5);
    for (const z of [C.z1 - 1.05, C.z1 - 2.85, C.z1 - 4.65]) for (let i = 0; i < n; i++)
      slots.push(new Matrix4().compose(V(C.x0 + .35 + i * pw + pw / 2, C.h + .44 - .42, z), q, V(1, 1, 1))); }
  const charger = new Group();
  const cbody = rbox(.32, .5, .16, new MeshStandardMaterial({ color: '#f2f2f0', roughness: .35 }), .05); at(cbody, 0, 1.25, 0); charger.add(cbody);
  const cface = rbox(.24, .1, .02, new MeshStandardMaterial({ color: '#111', emissive: new Color('#7cc4ff'), emissiveIntensity: 1.2 }), .01); at(cface, 0, 1.38, .085); charger.add(cface);
  const holster = rbox(.1, .16, .1, steel, .02); at(holster, .1, 1.0, .1); charger.add(holster);
  const cable = new Mesh(new TubeGeometry(new CatmullRomCurve3([V(-.08, 1.02, .05), V(-.18, .6, .14), V(0, .4, .2), V(.18, .62, .16), V(.1, .95, .12)]), 30, .022, 8), new MeshStandardMaterial({ color: '#111214', roughness: .5 }));
  cable.castShadow = true; charger.add(cable);
  at(charger, C.x0 + .15, 0, C.z1 - .2); charger.rotation.y = Math.PI / 2; root.add(charger);

  /* ---------- battery, inverter, meter on the living wing's east wall ---------- */
  const wallX = A0.x1 + .01;
  const battery = new Group();
  const bbody = rbox(.16, 1.15, .76, new MeshStandardMaterial({ color: '#f3f3f1', roughness: .28, metalness: .05 }), .05); battery.add(bbody);
  const battLed = new MeshStandardMaterial({ color: '#0d0e10', emissive: new Color('#5cf2c8'), emissiveIntensity: 1.6 });
  const led = rbox(.012, .5, .025, battLed, .005); at(led, .085, .05, -.26); battery.add(led);
  at(battery, wallX + .08, 1.2, -1.2); root.add(battery);
  const inverter = new Group();
  const ibody = rbox(.2, .62, .46, new MeshStandardMaterial({ color: '#c9ccd1', roughness: .4, metalness: .3 }), .03); inverter.add(ibody);
  const ifins = rbox(.03, .5, .4, new MeshStandardMaterial({ color: '#8a8e95', roughness: .5, metalness: .5 }), .005); at(ifins, -.11, 0, 0); inverter.add(ifins);
  const iled = rbox(.01, .04, .04, new MeshStandardMaterial({ color: '#111', emissive: new Color('#6bff9e'), emissiveIntensity: 2 }), .005); at(iled, .105, .18, .12); inverter.add(iled);
  at(inverter, wallX + .1, 1.75, -2.4); root.add(inverter);
  const meter = new Group();
  const mbox = rbox(.14, .5, .34, new MeshStandardMaterial({ color: '#9da3ab', roughness: .45, metalness: .5 }), .02); meter.add(mbox);
  at(meter, wallX + .07, 1.45, -3.35); root.add(meter);
  // conduit: roof edge down to the inverter, inverter to the battery and the meter
  const pipe = new MeshStandardMaterial({ color: '#b7bcc3', roughness: .4, metalness: .6 });
  const run = (pts: Vector3[]) => { const t = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts, false, 'catmullrom', .05), 40, .022, 8), pipe); t.castShadow = true; root.add(t); };
  run([V(wallX + .06, A0.h + A0.par - .05, -2.25), V(wallX + .06, 2.3, -2.25), V(wallX + .06, 2.08, -2.3)]);
  run([V(wallX + .06, 1.44, -2.2), V(wallX + .06, 1.3, -1.85), V(wallX + .06, 1.3, -1.6)]);
  run([V(wallX + .06, 1.5, -2.62), V(wallX + .06, 1.4, -3.0), V(wallX + .06, 1.45, -3.2)]);

  /* ---------- utility pole and service drop ---------- */
  const pole = new Group();
  const woodPole = scanMat(T, 'fine_grained_wood', { tint: '#7d6a58' });
  const p = new Mesh(new CylinderGeometry(.11, .15, 8.4, 12), woodPole); p.position.y = 4.2; p.castShadow = true; pole.add(p);
  const arm = rbox(1.6, .1, .1, woodPole, .01); at(arm, 0, 7.7, 0); pole.add(arm);
  for (const x of [-.65, 0, .65]) { const ins = new Mesh(new CylinderGeometry(.04, .05, .16, 10), new MeshStandardMaterial({ color: '#c9d6dc', roughness: .2 })); ins.position.set(x, 7.85, 0); pole.add(ins); }
  const xf = new Mesh(new CylinderGeometry(.22, .22, .6, 16), new MeshStandardMaterial({ color: '#8e959d', roughness: .5, metalness: .4 })); xf.position.set(.3, 6.6, 0); pole.add(xf);
  at(pole, 10.6, 0, -8.2); root.add(pole);
  const poleTop = V(10.6, 7.3, -8.2);
  const drop = new Mesh(new TubeGeometry(new CatmullRomCurve3([poleTop.clone(), V(7, 5.6, -6.4), V(wallX + .1, 3.9, -3.4)]), 40, .015, 6), new MeshStandardMaterial({ color: '#1a1a1a', roughness: .6 }));
  drop.castShadow = true; root.add(drop);

  /* ---------- garden lights (on at night) ---------- */
  const bollard = new MeshStandardMaterial({ color: '#2a2b2e', emissive: new Color('#ffcf8f'), emissiveIntensity: 0, roughness: .4 }); glow.push(bollard);
  for (const [x, z] of [[2.2, 7.6], [2.2, 10.2], [-7.8, 8.6], [.8, 8.6]]) { const b = rbox(.12, .55, .12, bollard, .02); at(b, x, .28, z); root.add(b); }
  const poolLight = new MeshBasicMaterial({ color: '#8ff3ff', transparent: true, opacity: 0, side: DoubleSide });
  const pl = new Mesh(new PlaneGeometry(pw * .9, pd * .9).rotateX(-Math.PI / 2), poolLight); at(pl, -3.2, .09, 5.9); root.add(pl);
  (glow as unknown as { pool?: MeshBasicMaterial }).pool = poolLight;

  const anchors = {
    panels: V(0, roofY + .9, -.5), inverter: V(wallX + .2, 1.75, -2.4), battery: V(wallX + .2, 1.2, -1.2),
    house: V(-2, 1.6, 1.8), ev: V(C.x0 + .3, 1.25, C.z1 - .2), meter: V(wallX + .2, 1.45, -3.35), grid: poleTop.clone(),
    sun: V(0, 0, 0)
  };
  return { root, slots, glow, water, battery, inverter, charger, meter, pole, poleTop, anchors, battLed };
}
