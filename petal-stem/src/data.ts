// Petal & Stem: the shop's data. Prices in US dollars (Ian, 17 Dec 2026); the studio is fictional. Bouquet photos are cut out (transparent WebP)
// and their URLs come from the page's #img JSON, so the build can stamp them with content hashes.

export interface Bouquet {
  id: string;
  n: string; // name
  it: string; // Italian name, under the name
  stems: string; // what's in it, one line
  d: string; // the sheet's description
  p: number; // Classic price
  c: string; // filter categories
  t?: string; // flag
  k: string; // words people may search for
}

export const P: Bouquet[] = [
  { id: 'dozen', n: 'The Dozen', it: 'La dozzina', stems: '12 red roses, baby\'s breath', d: 'Twelve red roses with baby\'s breath and eucalyptus, in white paper edged with gold and tied with a burgundy satin bow. The one people come in for.', p: 79, c: 'roses', t: 'Bestseller', k: 'red roses dozen twelve love anniversary valentine' },
  { id: 'cipria', n: 'Blush', it: 'Cipria', stems: '24 pink roses', d: 'Two dozen soft pink roses in a full, round dome, wrapped in cream paper. For mums, birthdays and big thank-yous.', p: 89, c: 'roses', k: 'pink blush roses birthday mum mother' },
  { id: 'sole', n: 'Sun & Sweet', it: 'Sole e cioccolato', stems: 'Sunflowers, red roses, chocolates', d: 'Three sunflowers and three red roses with white statice and eucalyptus, in kraft paper with a burgundy bow. Comes with a box of chocolates.', p: 68, c: 'sunflowers roses mixed gift', t: 'With chocolates', k: 'sunflower sunflowers red roses chocolates gift birthday' },
  { id: 'gigli', n: 'Lilies & Roses', it: 'Gigli e rose', stems: 'White lilies, 20 red roses', d: 'White lilies rising over twenty red roses and baby\'s breath, wrapped in wine-red paper with a long white ribbon.', p: 96, c: 'roses mixed lilies', k: 'white lilies lily red roses anniversary elegant' },
  { id: 'tresoli', n: 'Three Suns', it: 'Tre soli', stems: '3 sunflowers, white statice', d: 'Three sunflowers with white statice, layered in sage green and kraft paper and tied with a cream bow. Hard to be sad near these.', p: 49, c: 'sunflowers', k: 'sunflower sunflowers yellow get well cheer' },
  { id: 'eucalipto', n: 'Roses & Eucalyptus', it: 'Rose e eucalipto', stems: '12 red roses, eucalyptus', d: 'Twelve red roses tucked between silver-green eucalyptus, in a taupe wrap with a sunny yellow ribbon.', p: 75, c: 'roses', k: 'red roses eucalyptus dozen' },
  { id: 'stargazer', n: 'Stargazer', it: 'Gigli rosa', stems: 'Pink stargazer lilies, limonium', d: 'Pink stargazer lilies, some open and some still in bud, with lilac limonium, in blush and taupe paper. They open over the week and fill the room with scent.', p: 98, c: 'mixed lilies', t: 'New', k: 'pink stargazer lilies lily scent' },
  { id: 'sette', n: 'Seven Roses', it: 'Sette rose', stems: '7 red roses, baby\'s breath', d: 'Seven red roses with baby\'s breath and green leaves, in soft white paper with a red satin ribbon.', p: 59, c: 'roses', k: 'red roses seven small simple' },
  { id: 'gerbera', n: 'Pink Gerbera', it: 'Gerbera rosa', stems: 'Pink gerberas, carnations', d: 'Pink gerberas over a bed of pink carnations, in matching pink paper with a silver ribbon. Cheerful and very pink.', p: 52, c: 'mixed', k: 'pink gerbera gerberas carnations daisy birthday' },
  { id: 'grande', n: 'Big Sunday', it: 'Domenica grande', stems: '7 sunflowers, 7 red roses', d: 'Seven sunflowers and seven red roses with eucalyptus, in layers of blush and white paper, tied with burgundy and gold ribbons. Big enough to hide behind.', p: 119, c: 'sunflowers roses mixed', k: 'big sunflowers red roses large grand' },
  { id: 'tramonto', n: 'Sunset', it: 'Tramonto', stems: 'Red and orange roses, waxflower', d: 'Red and orange roses with waxflower, thistle and greenery, in kraft and black paper with a red bow. Warm, a little wild.', p: 64, c: 'roses mixed', k: 'orange red roses sunset autumn warm' },
  { id: 'dolce', n: 'Sweet Seven', it: 'Dolce', stems: '7 red roses, chocolates', d: 'Seven red roses with baby\'s breath in white paper and a red bow, and a box of chocolates beside them.', p: 72, c: 'roses gift', t: 'With chocolates', k: 'red roses chocolates gift sweet' },
  { id: 'sei', n: 'Six Reds', it: 'Sei rosse', stems: '6 red roses', d: 'Six red roses in a tall cone of taupe paper with a burgundy ribbon. Small, simple, says it all.', p: 45, c: 'roses', k: 'red roses six small simple' },
  { id: 'noir', n: 'Noir', it: 'Nero', stems: '36 red roses, black wrap', d: 'Three dozen red roses in a deep dome, wrapped in black paper and grey tissue with a wine-red organza ribbon.', p: 139, c: 'roses', k: 'black red roses dramatic luxury three dozen' },
  { id: 'amore', n: 'Grand Amore', it: 'Grande amore', stems: '40 long-stem red roses', d: 'Forty long-stem red roses, tied by hand with red satin, stems left long. For proposals, big birthdays and big apologies.', p: 159, c: 'roses', t: 'Order a day ahead', k: 'forty 40 red roses long stem proposal grand love' },
];

export const FILTERS: [string, string][] = [['all', 'All'], ['roses', 'Roses'], ['sunflowers', 'Sunflowers'], ['lilies', 'Lilies'], ['mixed', 'Mixed'], ['gift', 'With chocolates'], ['u60', 'Under $60']];
export const SZ: [string, string, number][] = [['Classic', 'as shown', 0], ['Grand', 'half as many again', 25], ['Abbondante', 'twice the flowers', 55]];
export const DAYS: [string, string][] = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['later', 'Another day']];
/** delivery zones by Florence postcode (CAP) */
export const ZN: Record<string, [string, number, string]> = {
  c: ['Centro storico, Oltrarno', 9, 'today'],
  n: ['Campo di Marte, Novoli, Rifredi, Gavinana', 14, 'today'],
  f: ['Fiesole, Bagno a Ripoli, Sesto, Scandicci', 20, 'tomorrow'],
};
export const zoneOf = (cap: string): string | null => {
  const n = +cap;
  if (n >= 50121 && n <= 50125) return 'c';
  if (n >= 50126 && n <= 50145) return 'n';
  if ([50014, 50012, 50019, 50018, 50013].includes(n)) return 'f';
  return null;
};

type Img = Record<string, string>;
let IMG: Img = {};
try { IMG = JSON.parse((document.getElementById('img') as HTMLElement).textContent || '{}') as Img; } catch { /* no photos: the cards show their error state */ }
export const img = (k: string) => IMG[k] || '';
export const srcset = (id: string) => `${img(id + '-640')} 640w, ${img(id + '-1200')} 1200w`;

export const eur = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
