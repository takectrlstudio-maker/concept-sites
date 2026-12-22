// The sun over Phoenix, worked out in the browser: no API, no network.
// Position from the standard low-precision solar formulas (good to a fraction of a degree, plenty for a page),
// output as a clear-sky estimate on a south-facing panel tilted 25 degrees.

export const PHX = { lat: 33.4484, lon: -112.074, tz: 'America/Phoenix', utcOffset: -7 } as const; // Arizona keeps MST all year

const RAD = Math.PI / 180;
const TILT = 25 * RAD;

export interface SunPos {
  alt: number; // degrees above the horizon (negative = below)
  az: number; // degrees clockwise from north
}

export function sunAt(t: number): SunPos {
  const n = t / 86400000 + 2440587.5 - 2451545.0; // days since J2000
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const gmst = (((18.697374558 + 24.06570982441908 * n) % 24) + 24) % 24;
  const ha = (gmst * 15 + PHX.lon) * RAD - ra;
  const lat = PHX.lat * RAD;
  const sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha);
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(ha));
  return { alt: alt / RAD, az: ((az / RAD) + 360) % 360 };
}

/** Share of a panel's rated peak (0..1) under a clear sky at this sun position. */
export function output(p: SunPos): number {
  if (p.alt <= 0) return 0;
  const s = Math.sin(p.alt * RAD);
  const am = 1 / (s + 0.50572 * Math.pow(p.alt + 6.07995, -1.6364)); // air mass (Kasten & Young)
  const dni = 1353 * Math.pow(0.7, Math.pow(am, 0.678)); // W/m² straight from the sun
  const cosInc = s * Math.cos(TILT) + Math.cos(p.alt * RAD) * Math.sin(TILT) * Math.cos((p.az - 180) * RAD);
  const poa = dni * Math.max(0, cosInc) + 0.1 * dni * s; // direct on the panel + a little sky light
  return Math.min(1, poa / 1000);
}

/** Phoenix midnight (as a UTC timestamp) for the Phoenix calendar day that contains t. */
export function phxMidnight(t: number): number {
  const off = PHX.utcOffset * 3600000;
  return Math.floor((t + off) / 86400000) * 86400000 - off;
}

export interface SunDay {
  rise: number;
  noon: number;
  set: number;
  noonAlt: number;
}

const days = new Map<number, SunDay>();

/** Sunrise, solar noon and sunset for the Phoenix day containing t (minute steps, then refined). */
export function sunDay(t: number): SunDay {
  const m0 = phxMidnight(t);
  const hit = days.get(m0);
  if (hit) return hit;
  const H = -0.833; // refraction + the sun's radius
  let rise = 0, set = 0, noon = m0, noonAlt = -90, prev = sunAt(m0).alt;
  for (let i = 1; i <= 1440; i++) {
    const ti = m0 + i * 60000;
    const a = sunAt(ti).alt;
    if (prev < H && a >= H) rise = ti - 60000 * ((a - H) / (a - prev));
    if (prev >= H && a < H) set = ti - 60000 * ((a - H) / (a - prev));
    if (a > noonAlt) { noonAlt = a; noon = ti; }
    prev = a;
  }
  const d = { rise, noon, set, noonAlt };
  days.set(m0, d);
  return d;
}

const fmt = new Intl.DateTimeFormat('en-US', { timeZone: PHX.tz, hour: 'numeric', minute: '2-digit' });
const fmtH = new Intl.DateTimeFormat('en-US', { timeZone: PHX.tz, hour: 'numeric' });
export const clock = (t: number) => fmt.format(t);
export const hourLabel = (t: number) => fmtH.format(t).replace(' AM', 'a').replace(' PM', 'p');
