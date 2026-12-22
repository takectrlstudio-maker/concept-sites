/* Small helpers shared by the Soléa scene: box-mapped UVs in metres, texture sets, rounded boxes. */
import {
  BufferGeometry, Mesh, Material, MeshStandardMaterial, MeshPhysicalMaterial, Texture, TextureLoader, RepeatWrapping,
  SRGBColorSpace, Vector3, Object3D, Color
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/** Rewrites a geometry's UVs as a box projection in world units (1 UV = `size` metres), so tiled scans keep their real scale. */
export function boxUV(g: BufferGeometry, size = 1, offset = V()): BufferGeometry {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  if (!uv || !n) return g;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + offset.x, y = p.getY(i) + offset.y, z = p.getZ(i) + offset.z;
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, x / size, z / size);
    else if (ax >= az) uv.setXY(i, z / size, y / size);
    else uv.setXY(i, x / size, y / size);
  }
  uv.needsUpdate = true;
  return g;
}

/** A rounded box (soft 2–3 cm edges catch the light like real render corners) with metric UVs. */
export function rbox(w: number, h: number, d: number, mat: Material | Material[], r = .03, uvSize = 1.6): Mesh {
  const g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
  boxUV(g, uvSize, V(w / 2, h / 2, d / 2));
  const m = new Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function at<T extends Object3D>(o: T, x: number, y: number, z: number, ry = 0): T {
  o.position.set(x, y, z); o.rotation.y = ry; return o;
}

const loader = new TextureLoader();
const cache = new Map<string, Texture>();
export function tex(url: string, srgb = false, aniso = 8): Texture {
  const k = url + srgb;
  let t = cache.get(k);
  if (!t) {
    t = loader.load(url);
    t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = aniso;
    if (srgb) t.colorSpace = SRGBColorSpace;
    cache.set(k, t);
  }
  return t;
}

/** A Poly Haven style set: <name>_diff / _nor_gl / _arm (AO, roughness, metal). */
export function scanMat(base: string, name: string, o: { tint?: string; rough?: number; normal?: number; ext?: string; phys?: boolean } = {}): MeshStandardMaterial {
  const ext = o.ext || 'webp';
  const arm = tex(`${base}/${name}_arm.${ext}`);
  const M = o.phys ? MeshPhysicalMaterial : MeshStandardMaterial;
  const m = new M({
    map: tex(`${base}/${name}_diff.${ext}`, true),
    normalMap: tex(`${base}/${name}_nor_gl.${ext}`),
    roughnessMap: arm, aoMap: arm, roughness: o.rough ?? 1, metalness: 0
  });
  m.normalScale.setScalar(o.normal ?? 1);
  if (o.tint) m.color = new Color(o.tint);
  return m;
}

/** aoMap needs a second UV set in older three; 0.187 reads uv by default, so this only copies when asked. */
export function shadowAll(o: Object3D, cast = true, receive = true) {
  o.traverse(c => { const m = c as Mesh; if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
}
