/* Real plants, rocks and furniture: Poly Haven photogrammetry scans (CC0), decimated and packed by tools/solea/prepare.mjs.
   Desert planting is a Phoenix xeriscape: aloe (quiver) trees, low shrubs, succulents and boulders in gravel. */
import { Group, LoadingManager, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

type Place = [name: string, x: number, z: number, ry: number, s: number, y?: number];

// [model, x, z, rotation, scale]: placed around the house in the plan from house.ts
export const PLACES: Place[] = [
  ['quiver_tree_02', -10.2, 7.0, .4, 1.7],
  ['quiver_tree_01', 10.1, -5.4, 2.1, 1.5],
  ['quiver_tree_02', -10.4, -4.6, 1.6, 1.35],
  ['wild_rooibos_bush', -8.6, 6.1, 0, 1.6],
    ['wild_rooibos_bush', 1.4, -5.5, 1.2, 1.4],
    ['wild_rooibos_bush', -9.2, -3, 3.3, 1.3],
  ['namaqualand_boulder_04', 3.6, 8.9, .8, .42],
  ['namaqualand_boulder_05', -9.4, 8.4, 2, .4],
  ['namaqualand_boulder_05', 9.4, 6.1, 4, .34],
  ['namaqualand_stones_01', 10.4, 5.4, 0, 1],
  ['namaqualand_stones_01', -10.8, -5.6, 1.2, .9],
  ['namaqualand_boulder_04', 9.2, -4.6, 3, .38],
  ['cheiridopsis_succulent', 1.9, 8.6, 0, 2.6],
  ['cheiridopsis_succulent', -10.4, 6.0, 1, 2.4],
  ['cheiridopsis_succulent', 10.8, 6.9, 2, 2.2],
  ['crystalline_iceplant', 2.8, 10.4, .5, 3],
  ['crystalline_iceplant', -8.6, 8.7, 2, 3],
  ['crystalline_iceplant', -11.0, -3.6, 4, 2.6],
  ['potted_plant_04', 2.65, 3.45, 0, 1.4],
  ['planter_pot_clay', 1.45, 3.4, 0, 1.7],
  ['mid_century_lounge_chair', -.9, 4.1, Math.PI * .9, 1],
  ['mid_century_lounge_chair', .4, 4.3, Math.PI * .82, 1],
  ['outdoor_table_chair_set_01', -7.6, 4.3, .3, .95]
];

export async function loadProps(A: string, manager?: LoadingManager, only?: string[]): Promise<Group> {
  const g = new Group();
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const names = [...new Set(PLACES.map(p => p[0]))].filter(n => !only || only.includes(n));
  const scenes = new Map<string, Object3D>();
  await Promise.all(names.map(n => loader.loadAsync(`${A}/models/${n}.glb`).then(gl => { scenes.set(n, gl.scene); }).catch(() => {})));
  for (const [n, x, z, ry, s, y = 0] of PLACES) {
    const src = scenes.get(n); if (!src) continue;
    const o = src.clone(true);
    o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s);
    o.traverse(c => {
      const m = c as Mesh; if (!m.isMesh) return;
      m.castShadow = true; m.receiveShadow = true;
      const mat = m.material as MeshStandardMaterial;
      if (mat && mat.map) { mat.map.anisotropy = 8; mat.envMapIntensity = .9; }
      if (mat && mat.alphaTest === 0 && mat.transparent) { mat.alphaTest = .45; mat.transparent = false; } // leaves: cut-out, sorts and shadows correctly
    });
    g.add(o);
  }
  return g;
}
