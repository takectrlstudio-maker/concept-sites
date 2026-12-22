/* Solar modules modelled on the reference photos (references/ in the kit): all-black monocrystalline, 120 half-cut cells
   (6 × 20), thin silver busbars, a 35 mm black anodised frame, glass that throws the sun back as a glint.
   One InstancedMesh for the glass faces and one for the frames, so 6–30 panels cost two draw calls. */
import {
  CanvasTexture, SRGBColorSpace, MeshPhysicalMaterial, MeshStandardMaterial, InstancedMesh, BoxGeometry, Matrix4,
  BufferGeometry, Group, Object3D, Color, PlaneGeometry
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PANEL = { w: 1.134, h: 1.722, t: .035 };

function cellTexture(px = 1024) {
  const W = px, H = Math.round(px * PANEL.h / PANEL.w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1a2130'; x.fillRect(0, 0, W, H); // backsheet between cells
  const cols = 6, rows = 20, m = W * .018, gx = W * .006, mid = H * .012;
  const cw = (W - 2 * m - (cols - 1) * gx) / cols;
  const ch = (H - 2 * m - mid - (rows - 2) * gx) / rows;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const X = m + k * (cw + gx), Y = m + r * (ch + gx) + (r >= rows / 2 ? mid - gx : 0);
    const v = 20 + rnd() * 7;
    const g = x.createLinearGradient(X, Y, X + cw, Y + ch);
    g.addColorStop(0, `rgb(${v},${v + 4},${v + 16})`); g.addColorStop(1, `rgb(${v - 4},${v - 1},${v + 9})`);
    x.fillStyle = g;
    // half-cut mono cells: chamfered corners on the outer edge only
    const cr = cw * .09, top = r % 2 === 0;
    x.beginPath();
    if (top) { x.moveTo(X + cr, Y); x.lineTo(X + cw - cr, Y); x.lineTo(X + cw, Y + cr); x.lineTo(X + cw, Y + ch); x.lineTo(X, Y + ch); x.lineTo(X, Y + cr); }
    else { x.moveTo(X, Y); x.lineTo(X + cw, Y); x.lineTo(X + cw, Y + ch - cr); x.lineTo(X + cw - cr, Y + ch); x.lineTo(X + cr, Y + ch); x.lineTo(X, Y + ch - cr); }
    x.closePath(); x.fill();
    // 9 thin busbars along the long side, and faint fingers across
    x.fillStyle = 'rgba(168,178,196,.58)';
    for (let b = 1; b <= 9; b++) x.fillRect(X + b * cw / 10 - .6, Y, 1.2, ch);
    x.fillStyle = 'rgba(120,130,150,.06)';
    for (let f = 0; f < ch; f += 3.2) x.fillRect(X, Y + f, cw, .7);
  }
  // ribbon interconnects at the module ends and the split
  x.fillStyle = 'rgba(170,176,188,.5)';
  x.fillRect(m, m * .45, W - 2 * m, 1.6); x.fillRect(m, H - m * .55, W - 2 * m, 1.6); x.fillRect(m, H / 2 - .8, W - 2 * m, 1.6);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16;
  return t;
}

export function panelMaterials() {
  const map = cellTexture(innerWidth < 700 ? 768 : 1024);
  const glass = new MeshPhysicalMaterial({
    map, color: new Color('#ffffff'), roughness: .42, metalness: .15,
    clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.25, specularIntensity: 1
  });
  const frame = new MeshStandardMaterial({ color: '#16181c', roughness: .38, metalness: .85 });
  const rail = new MeshStandardMaterial({ color: '#9aa1ab', roughness: .35, metalness: .9 });
  return { glass, frame, rail };
}

/** Frame geometry for one module (four bars), centred on the module, panel lying in XZ with its face up (+Y). */
function frameGeometry(): BufferGeometry {
  const { w, h, t } = PANEL, b = .035;
  const parts = [
    new BoxGeometry(w, t, b).translate(0, -t / 2 + .004, h / 2 - b / 2),
    new BoxGeometry(w, t, b).translate(0, -t / 2 + .004, -h / 2 + b / 2),
    new BoxGeometry(b, t, h - 2 * b).translate(w / 2 - b / 2, -t / 2 + .004, 0),
    new BoxGeometry(b, t, h - 2 * b).translate(-w / 2 + b / 2, -t / 2 + .004, 0)
  ];
  return mergeGeometries(parts)!;
}

export type Slot = { m: Matrix4 };

/** Builds an array of modules from slot matrices (each places a face-up module). `count` shows the first n. */
export function panelArray(slots: Matrix4[], mats = panelMaterials()) {
  const faceGeo = new PlaneGeometry(PANEL.w - .05, PANEL.h - .05).rotateX(-Math.PI / 2).translate(0, .002, 0);
  const face = new InstancedMesh(faceGeo, mats.glass, slots.length);
  const frame = new InstancedMesh(frameGeometry(), mats.frame, slots.length);
  face.castShadow = frame.castShadow = true; face.receiveShadow = frame.receiveShadow = true;
  const g = new Group(); g.add(face, frame);
  const tmp = new Matrix4(), drop = new Object3D();
  const show = new Float32Array(slots.length); // 0 hidden … 1 seated
  function write() {
    let n = 0;
    slots.forEach((m, i) => {
      const s = show[i];
      if (s <= 0) return;
      drop.position.set(0, (1 - s) * 2.2, 0); drop.rotation.set((1 - s) * .5, 0, 0); drop.scale.setScalar(.6 + .4 * Math.min(1, s * 1.4));
      drop.updateMatrix();
      tmp.multiplyMatrices(m, drop.matrix);
      face.setMatrixAt(n, tmp); frame.setMatrixAt(n, tmp); n++;
    });
    face.count = frame.count = n;
    face.instanceMatrix.needsUpdate = frame.instanceMatrix.needsUpdate = true;
    face.computeBoundingSphere(); frame.computeBoundingSphere();
  }
  show.fill(1); write();
  return { group: g, face, frame, show, write, slots, mats };
}
