// SPENCER: the build options. A fictional brand: every price and figure here is a sample.

export interface Paint { key: string; name: string; code: string; finish: string; chip: string; tone: string; glow: string; add: number }
export interface Wheel { name: string; spec: string; add: number }
export interface Mat { name: [string, string]; full: string; tag: string; spec: string; add: number }
export interface Tune { name: string; hp: number; sprint: string; weight: string; add: number }

export const BASE_PRICE = 189000;
export const BUILD_NO = '0427';

export const PAINTS: Paint[] = [
  { key: 'onyx', name: 'Onyx', code: 'SP-00', finish: 'gloss solid', chip: '#0c0c0d', tone: '#0b0b0c', glow: '#3a3836', add: 0 },
  { key: 'crimson', name: 'Crimson', code: 'SP-01', finish: 'three-coat metallic', chip: '#b3171d', tone: '#170708', glow: '#b3171d', add: 0 },
  { key: 'green', name: 'Racing Green', code: 'SP-02', finish: 'deep metallic', chip: '#1f4a33', tone: '#08120c', glow: '#2e6a48', add: 800 },
  { key: 'blue', name: 'Midnight Blue', code: 'SP-03', finish: 'deep metallic', chip: '#1c2f6e', tone: '#070b18', glow: '#2b4596', add: 800 },
  { key: 'purple', name: 'Royal Purple', code: 'SP-04', finish: 'candy metallic', chip: '#4b1d7a', tone: '#0e0716', glow: '#6a2fa8', add: 800 },
  { key: 'gold', name: 'Gold Leaf', code: 'SP-05', finish: 'gloss metallic', chip: '#a07a1c', tone: '#151006', glow: '#b8902a', add: 1500 },
];

export const WHEELS: Wheel[] = [
  { name: 'Graphite', spec: '21 in · forged, satin graphite', add: 0 },
  { name: 'Silver', spec: '21 in · forged, brushed silver', add: 2400 },
  { name: 'Bronze', spec: '21 in · forged, satin bronze', add: 3200 },
];

export const MATS: Mat[] = [
  { name: ['Leather', 'Sport'], full: 'Leather Sport Seats', tag: 'Leather', spec: 'perforated black hide, red stitch', add: 0 },
  { name: ['Nappa', 'Diamond'], full: 'Quilted Nappa Seats', tag: 'Nappa', spec: 'diamond quilting, silver stitch', add: 3600 },
  { name: ['Charcoal', 'Wool'], full: 'Charcoal Wool Cabin', tag: 'Wool', spec: 'wool blend, copper inlays', add: 1800 },
  { name: ['Ivory', 'Nappa'], full: 'Ivory Nappa Cabin', tag: 'Ivory', spec: 'ivory hide, open-pore ash', add: 4200 },
  { name: ['Tan', 'Alcantara'], full: 'Tan Alcantara Cabin', tag: 'Alcantara', spec: 'tan Alcantara, black leather', add: 2900 },
];

export const TUNES: Tune[] = [
  { name: 'Street', hp: 612, sprint: '3.1 s', weight: '1,410 kg', add: 0 },
  { name: 'Track', hp: 645, sprint: '3.0 s', weight: '1,400 kg', add: 3900 },
  { name: 'R', hp: 680, sprint: '2.9 s', weight: '1,390 kg', add: 7500 },
];

export const STEPS = ['Paint', 'Wheels', 'Interior', 'Power', 'Build sheet'];

/* Side photo geometry, in 3840 x 2160 px units of the side photos */
export const G = { w: 3840, h: 2160, body: 3296, cx: 1878, ground: 1601, top: 640, hubs: [903, 2920], hubY: 1333, rim: 220 };
/* the rim discs (680 px squares cut from the wheel sheet) cover a 2 x DISC square around each hub */
export const DISC = G.rim * 340 / 322;
