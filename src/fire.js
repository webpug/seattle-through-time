// The Great Seattle Fire, 6-7 June 1889, played hour by hour.
//
// The whole fire lasted about twelve and a half hours, which is 0.0014 of a year, so the timeline slows to a crawl
// while it burns: `advance` stretches the afternoon and night of the fire over most of a minute, then the first
// fortnight over a few seconds, then the rebuilding over a few more.
//
// What is on record: the start (about 2:30 pm, Victor Clairmont's cabinet shop in the basement of the Pontius Building,
// Front and Madison), the liquor-store explosion and the Madison-Marion block alight within the half hour, four blocks
// burning by 4 pm, the dynamited firebreak that failed, the Occidental Hotel catching about 6:20-6:30 and the fire
// jumping Yesler Way minutes later, the 8 pm curfew, the tide flats south of King Street stopping it, the last flames
// about 3 am, and the outline of the burnt district. What is fitted: the hour the front reached each lot in between,
// which is interpolated along First Avenue between those fixes, and every individual building (see 05_scene.py).
// Sources: UW Special Collections "The Great Seattle Fire", Archives West Seattle Fire photograph collection,
// Seattle Municipal Archives, HistoryLink essay 21099, P. Dorpat "Seattle Now & Then".
import { COORDINATE_SYSTEM } from '@deck.gl/core';
import { SolidPolygonLayer, ScatterplotLayer, IconLayer, PathLayer } from '@deck.gl/layers';
import { DataFilterExtension } from '@deck.gl/extensions';
import { hipRoof, kx, KY } from './scene.js';

// 6 June is day 157; 2:30 pm
export const F0 = 1889 + (156 + 14.5 / 24) / 365;
const SPAN = 15;                                   // hours played slowly: 2:30 pm to 5:30 am
export const F1 = F0 + SPAN / 8760;
const A1 = F0 + 16 / 365, A2 = 1890.75;            // the first fortnight; the rebuilding
export const hourOf = (year) => (year - F0) * 8760;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (i, k = 0) => { let h = (Math.imul(i + 1, 374761393) + Math.imul(k + 7, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const g = (p, q) => rnd(p * 131 + q * 7919, 3), p = g(i, j), q = g(i + 1, j), r = g(i, j + 1), t = g(i + 1, j + 1);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
}

// ---------- where and when ----------
const O = [-122.3370, 47.6046], KX = kx(O[1]);     // Front (1st) and Madison
const M = (lon, lat) => [(lon - O[0]) * KX, (lat - O[1]) * KY];
const LL = (x, y) => [O[0] + x / KX, O[1] + y / KY];
// The burnt district: the wharves from University Street to King Street, Front Street and the west side of 2nd down to
// Cherry, then everything west of 3rd to Yesler Way and west of 4th from there to the tide flats.
const BURNT = [[-122.3415, 47.6068], [-122.3392, 47.6074], [-122.3380, 47.6066], [-122.3362, 47.6059], [-122.3349, 47.6045], [-122.3344, 47.6039], [-122.3336, 47.6031],
  [-122.3322, 47.6028], [-122.3317, 47.6026], [-122.3306, 47.6018], [-122.3290, 47.6017], [-122.3290, 47.5983], [-122.3362, 47.5983], [-122.3382, 47.6013], [-122.3404, 47.6043]].map(([a, b]) => M(a, b));
function inside(x, y) {
  let inn = false;
  for (let i = 0, j = BURNT.length - 1; i < BURNT.length; j = i++) { const [xi, yi] = BURNT[i], [xj, yj] = BURNT[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inn = !inn; }
  return inn;
}
// the fire's road: down Front Street to Yesler Way, then down Commercial Street to King
const AX = [[0, 0], M(-122.3339, 47.6018), M(-122.3340, 47.5983)];
const L1 = Math.hypot(AX[1][0], AX[1][1]), L2 = Math.hypot(AX[2][0] - AX[1][0], AX[2][1] - AX[1][1]);
// [metres along that road from Madison, hours after 2:30 pm]; negative is north, against the wind
const FIX = [[-330, 4.6], [-240, 3.2], [-160, 2.0], [-80, 0.9], [0, 0], [78, 0.45], [156, 1.4], [234, 2.4], [312, 3.4], [L1, 3.9], [L1 + 35, 4.2], [L1 + 90, 4.7], [L1 + 180, 5.4], [L1 + 270, 6.2], [L1 + 390, 7.3]];
function along(x, y) {
  const seg = (a, b, len, lo, hi) => {
    const dx = (b[0] - a[0]) / len, dy = (b[1] - a[1]) / len, t = clamp((x - a[0]) * dx + (y - a[1]) * dy, lo, hi), px = x - a[0] - dx * t, py = y - a[1] - dy * t;
    return [t, dx * py - dy * px, px * px + py * py];
  };
  const a = seg(AX[0], AX[1], L1, -400, L1), b = seg(AX[1], AX[2], L2, 0, L2 + 60);
  return a[2] <= b[2] ? [a[0], a[1]] : [L1 + b[0], b[1]];
}
// hours after 2:30 pm at which the front reaches a point
function arrivalM(x, y) {
  const [s, c] = along(x, y);
  let i = 1; while (i < FIX.length - 1 && FIX[i][0] < s) i++;
  const [s0, t0] = FIX[i - 1], [s1, t1] = FIX[i];
  const t = t0 + ((t1 - t0) * clamp((s - s0) / (s1 - s0), 0, 1.3));
  // uphill to the east it went slowly; the wharves to the west went nearly as fast as the street
  return Math.max(0, t + (c > 0 ? c / 230 : -c / 300) + (noise(x / 55, y / 55) - 0.5) * 0.5 * Math.min(1, Math.hypot(x, y) / 60));
}
// what the fire does to an (illustrative) lot: null if it lay outside the burnt district
export function fate(lon, lat, i) {
  const [x, y] = M(lon, lat);
  if (!inside(x, y)) return null;
  const a = arrivalM(x, y), D = 0.9 + rnd(i, 1) * 0.7;
  return { a, D, gone: a + D * 0.72 };
}

// ---------- playback ----------
// The year moves at `speed` years a second everywhere but here.
export function advance(year, dt, speed) {
  if (year < F0) return Math.min(F0, year + dt * speed);
  if (year < F1) return Math.min(F1, year + (dt * (F1 - F0)) / clamp(46 * Math.sqrt(6 / speed), 26, 70));
  if (year < A1) return Math.min(A1, year + (dt * (A1 - F1)) / 7);
  if (year < A2) return year + dt * Math.min(speed, 0.3);
  return year + dt * speed;
}
// the story stop: f runs 0..1 over the dwell
export const STORY_SECONDS = 58;
export function storyYear(f) {
  if (f < 0.8) return F0 + (F1 - F0) * (f / 0.8);
  if (f < 0.9) return F1 + (A1 - F1) * ((f - 0.8) / 0.1);
  return A1 + (1890.6 - A1) * ((f - 0.9) / 0.1);
}
// 0 by day, 1 by night. Sunset on 6 June was about 9:05 pm, first light about 4:30 am.
export function night(year) {
  const h = hourOf(year);
  if (h < 5 || h > SPAN + 1) return 0;
  return sstep(6.1, 7.7, h) * (1 - sstep(13.2, 14.9, h));
}

const LOG = [
  [0, 'A glue pot boils over in Victor Clairmont’s cabinet shop, in the basement of the Pontius Building at Front and Madison.'],
  [0.25, 'The volunteer firemen arrive. Smoke hides the seat of the fire, and the private water mains give the hoses little more than a trickle.'],
  [0.5, 'The Dietz & Mayer liquor store explodes; two saloons follow. The whole block from Madison to Marion is alight.'],
  [1.0, 'The fire crosses Front Street. Frye’s Opera House burns.'],
  [1.5, 'Four blocks are burning. Mayor Moran takes command and has buildings blown up for a firebreak. The fire crosses it.'],
  [2.3, 'Flames run along the wharves and the planked streets, driven south by a wind out of the north-west.'],
  [3.1, 'Bucket brigades and wet blankets save the Boston Block, the courthouse and Henry Yesler’s house on Third.'],
  [3.85, 'The Occidental Hotel, at James and Yesler, catches fire.'],
  [4.15, 'The fire jumps Yesler Way into the wooden town south of it. Yesler’s wharf and mill go.'],
  [5.5, 'Curfew at eight o’clock. The saloons are shut and the militia is called out.'],
  [6.6, 'Sunset. Everything south of Yesler Way and west of Fourth is burning.'],
  [7.6, 'The fire reaches the tide flats south of King Street and has nothing left to burn.'],
  [9.6, 'The district burns down to its foundations. Engines sent from Tacoma, Olympia, Portland and Victoria stand by.'],
  [12.5, 'About three in the morning the last flames die. Some 25 blocks and every wharf and mill from Union to Jackson are gone. No death is recorded.'],
  [14.2, 'First light. The sawdust and slab piles will smoulder for days.'],
];
const DAYS = [
  [0.85, 'At eleven the next morning 600 businessmen meet at the Armory and resolve to rebuild at once, and in brick.'],
  [2.5, 'The National Guard patrols the ruins. Relief comes in from Tacoma, Portland, San Francisco.'],
  [4, 'Canvas goes up over the ashes: more than a hundred permits for tents have been issued. The sawdust is still burning.'],
  [9, 'Business carries on under canvas. The guard is withdrawn on 18 June.'],
  [14, 'The council bans wooden buildings in the burnt district and sets about widening and raising the streets.'],
];
// what the corner readout says: [date and time, what is happening] or null
export function hud(year) {
  const h = hourOf(year);
  if (h < -0.02 || year >= A1) return null;
  const pick = (list, v) => { let s = ''; for (const [t, text] of list) if (t <= v) s = text; return s; };
  if (h < SPAN) {
    const m = Math.round((14.5 + Math.max(0, h)) * 12) * 5, hh = Math.floor(m / 60) % 24, mm = m % 60;
    return [`${m >= 1440 ? 7 : 6} June 1889 · ${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`, pick(LOG, h)];
  }
  const d = (year - F0) * 365 + 14.5 / 24;
  return [`${6 + Math.floor(d)} June 1889`, pick(DAYS, d) || pick(LOG, h)];
}

// named places: [name, lon, lat, hour it caught fire (null = saved), what became of it]
const NAMED = [
  ['Pontius Building', -122.33745, 47.60445, 0, 'where it began'],
  ['Frye’s Opera House', -122.33585, 47.60435, 1.0, 'burned'],
  ['Colman Block', -122.33575, 47.60335, 1.5, 'burned'],
  ['Occidental Hotel', -122.33285, 47.60205, 3.85, 'burned'],
  ['Yesler’s wharf and mill', -122.33640, 47.60150, 4.2, 'burned'],
  ['Trinity Church', -122.33190, 47.60225, 4.4, 'burned'],
  ['Skid Road', -122.33330, 47.60000, 5.0, 'burned'],
  ['Boston Block', -122.33360, 47.60395, null, 'saved'],
  ['Courthouse', -122.32985, 47.60225, null, 'saved'],
  ['Yesler’s house', -122.33090, 47.60285, null, 'saved'],
];
export function labels(year) {
  const h = hourOf(year);
  if (h < -40 || year > F0 + 12 / 365) return [];
  return NAMED.map(([name, lon, lat, t, end]) => {
    if (t == null) return { name: h > 3.1 ? `${name} · ${end}` : name, lon, lat, color: h > 3.1 ? [190, 240, 190, 255] : [255, 246, 226, 255] };
    if (h < t) return { name, lon, lat, color: [255, 246, 226, 255] };
    return h < t + 1.6 ? { name, lon, lat, color: [255, 190, 96, 255] } : { name: `${name} · ${end}`, lon, lat, color: [208, 200, 192, 255] };
  });
}

// ---------- sprites ----------
function atlas() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  // soft puff
  let gr = g.createRadialGradient(48, 48, 2, 48, 48, 46);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.72)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  // flame: a soft teardrop
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
    const v = 1 - y / 127, w = 0.5 * Math.sin(Math.PI * v ** 0.62) ** 0.9 * (1 - 0.25 * v), d = Math.abs(x / 63 - 0.5) / Math.max(0.02, w);
    const a = clamp(1 - d, 0, 1) ** 1.3 * clamp(v * 9, 0, 1) * clamp((1 - v) * 3.2, 0, 1) ** 0.7;
    if (a > 0.003) { g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; g.fillRect(100 + x, y, 1, 1); }
  }
  // spark
  gr = g.createRadialGradient(188, 20, 0, 188, 20, 14);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(172, 4, 32, 32);
  return { cv, mapping: { puff: { x: 0, y: 0, width: 96, height: 96, mask: true }, flame: { x: 100, y: 0, width: 64, height: 128, anchorY: 124, mask: true }, spark: { x: 172, y: 4, width: 32, height: 32, mask: true } } };
}

// ---------- the scene ----------
const WIND = [0.78, -0.62];                         // a north-westerly: everything drifts south-east
const MILL = M(-122.3353, 47.6019);
const BLASTS = [[0.5, -122.33725, 47.60405, 1], [1.52, -122.33560, 47.60310, 0.8], [1.62, -122.33530, 47.60285, 0.8], [1.75, -122.33585, 47.60290, 0.7], [3.55, -122.33400, 47.60190, 0.7], [3.7, -122.33330, 47.60170, 0.7]];
const ext2 = new DataFilterExtension({ filterSize: 2 });
const ADD = { depthWriteEnabled: false, blend: true, blendColorOperation: 'add', blendColorSrcFactor: 'src-alpha', blendColorDstFactor: 'one', blendAlphaSrcFactor: 'zero', blendAlphaDstFactor: 'one' };
const SOFT = { depthWriteEnabled: false };
const NIGHT_BOX = [[[-124.6, 46.2], [-124.6, 49.2], [-119.8, 49.2], [-119.8, 46.2]]];

export function create(lots) {
  // lots: [{lon, lat, w, h, a, D, k}] - every lot the fire took
  for (const b of lots) { [b.x, b.y] = M(b.lon, b.lat); b.r = rnd(b.k, 2); b.q = rnd(b.k, 3); b.saw = Math.hypot(b.x - MILL[0], b.y - MILL[1]) < 130; }
  const sprites = atlas();

  // ash: the ground the fire has passed over, cell by cell, until the rebuilding covers it
  const ash = (() => {
    const p = [], c = [], f = [], st = [0], G = 6;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of BURNT) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    for (let y = y0; y < y1; y += G) for (let x = x0; x < x1; x += G) {
      const cx = x + G / 2, cy = y + G / 2;
      if (!inside(cx, cy)) continue;
      let near = false; for (const b of lots) if (Math.abs(b.x - cx) < 30 && Math.abs(b.y - cy) < 30) { near = true; break; }
      if (!near) continue;
      const n = noise(cx / 14, cy / 14), v = 50 + n * 46, a = arrivalM(cx, cy) + 0.45, fade = 1889.85 + noise(cx / 40 + 9, cy / 40) * 1.2;
      for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]) { const q = LL(x + u * (G + 0.4), y + w * (G + 0.4)); p.push(q[0], q[1], 0.15); c.push(v, v * 0.93, v * 0.86, 225); f.push(a, fade); }
      st.push(p.length / 3);
    }
    return { length: st.length - 1, startIndices: new Uint32Array(st), attributes: { getPolygon: { value: new Float64Array(p), size: 3 }, getFillColor: { value: new Uint8Array(c), size: 4, normalized: true }, getFilterValue: { value: new Float32Array(f), size: 2 } } };
  })();

  // tents: canvas over the ashes within days, struck as the brick blocks went up
  const origin = [O[0], O[1], 0];
  const tents = (() => {
    const p = [], c = [], f = [], st = [0], sx = 1 / KX, sy = 1 / KY;
    for (const b of lots) {
      if (b.r > 0.46) continue;
      const S = F0 + (2.5 + b.q * 15) / 365, E = 1889.8 + rnd(b.k, 5) * 0.75, th = b.y > AX[1][1] ? 0.56 : 0, big = rnd(b.k, 6) > 0.7;
      hipRoof(p, c, st, () => f.push(S, E), b.x + (b.q - 0.5) * 3, b.y + (b.r - 0.25) * 4, Math.cos(th), Math.sin(th), big ? 7.5 : 4.6, big ? 4 : 2.9, 0.3, big ? 4.2 : 3.2, [246, 242, 230], sx, sy);
    }
    return { length: st.length - 1, startIndices: new Uint32Array(st), attributes: { getPolygon: { value: new Float32Array(p), size: 3 }, getFillColor: { value: new Uint8Array(c), size: 4, normalized: true }, getFilterValue: { value: new Float32Array(f), size: 2 } } };
  })();

  function layers(year, now, zoom) {
    const out = { ground: [], fx: [] };
    if (year < F0 - 0.001 || year > 1891.3) return out;
    const h = clamp(hourOf(year), -40, 9e4), nt = night(year);
    out.ground.push(new SolidPolygonLayer({ id: 'fire-ash', data: ash, positionFormat: 'XYZ', extruded: false, _normalize: false, material: false, extensions: [ext2],
      filterRange: [[-99, h], [year, 1e5]], filterSoftRange: [[-99, h - 0.35], [year + 0.35, 1e5]], parameters: { depthCompare: 'always' } }));
    if (year > F0 + 1 / 365) out.fx.push(new SolidPolygonLayer({ id: 'fire-tents', data: tents, coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS, coordinateOrigin: origin, positionFormat: 'XYZ', extruded: false,
      _normalize: false, material: false, extensions: [ext2], filterRange: [[0, year], [year, 1e5]], filterSoftRange: [[0, year - 0.004], [year + 0.05, 1e5]] }));
    if (nt > 0.01) out.fx.push(new SolidPolygonLayer({ id: 'fire-night', data: NIGHT_BOX, getPolygon: (d) => d, getFillColor: [8, 11, 34, 168 * nt], extruded: false, updateTriggers: { getFillColor: Math.round(nt * 60) }, parameters: { depthCompare: 'always', depthWriteEnabled: false } }));
    if (h > 190) return out;

    const glow = [], embers = [], flames = [], smoke = [], sparks = [], hot = [];
    const far = zoom < 13.2;
    for (const b of lots) {
      const u = (h - b.a) / b.D, k = b.k;
      if (u < -0.14) continue;
      const I = sstep(0, 0.12, u) * (1 - sstep(0.7, 1.08, u));
      if (I > 0.02) {
        hot.push(b, I);
        const z0 = b.h * 0.3 * (1 - clamp(u, 0, 1));
        glow.push({ p: [b.lon, b.lat, 1.2], s: 2.6 * (30 + b.w * 1.4), c: [255, 128, 40, (5 + 80 * nt) * I] });
        for (let j = 0; j < (far ? 1 : 3); j++) {
          const fl = 0.5 + 0.5 * Math.sin(now * (7.3 + j * 1.9 + b.r * 4) + k * 1.3 + j * 2.1), fl2 = 0.5 + 0.5 * Math.sin(now * (11 + j) + k);
          const [lon, lat] = LL(b.x + (rnd(k, 10 + j) - 0.5) * b.w * 0.9 + fl2 * 0.8, b.y + (rnd(k, 20 + j) - 0.5) * b.w * 0.9);
          const s = (9 + b.h * 1.5 + 9 * fl) * (0.4 + 0.6 * I) * (far ? 1.7 : 1);
          flames.push({ p: [lon, lat, z0], s, c: [255, 82, 16, 215] }, { p: [lon, lat, z0 + 0.3], s: s * 0.7, c: [255, 158, 34, 235] }, { p: [lon, lat, z0 + 0.6], s: s * (0.36 + 0.1 * fl2), c: [255, 240, 170, 240] });
        }
        if (!far) for (let j = 0; j < 2; j++) {
          const f = (now * (0.45 + 0.3 * rnd(k, 30 + j)) + rnd(k, 32 + j)) % 1, wob = Math.sin(f * 9 + k) * 6;
          const [lon, lat] = LL(b.x + WIND[0] * f * 110 - WIND[1] * wob, b.y + WIND[1] * f * 110 + WIND[0] * wob);
          sparks.push({ p: [lon, lat, b.h + 6 + 70 * f - 55 * f * f], s: 2.2 - f, c: [255, 220 - 90 * f, 110 - 80 * f, 255 * (1 - f) * I] });
        }
      }
      // smoke: thick and dark off a burning lot, thin and pale off the ruin for two or three days after
      const after = h - b.a - b.D, ruin = after > -0.2 ? Math.exp(-Math.max(0, after) / (b.saw ? 60 : 22)) : 0;
      const n = I > 0.02 ? 3 : u < 0 ? 1 : ruin > 0.04 ? 1 : 0;
      for (let j = 0; j < n; j++) {
        const f = (now * 0.1 * (0.7 + 0.6 * rnd(k, 40 + j)) + j / 3 + b.q) % 1, st = I > 0.02 ? I : u < 0 ? 0.25 : 0.3 + 0.45 * ruin;
        const run = (200 + 320 * st) * f, wob = Math.sin(f * 5 + k + j) * 14 * f;
        const [lon, lat] = LL(b.x + WIND[0] * run - WIND[1] * wob, b.y + WIND[1] * run + WIND[0] * wob);
        const g = I > 0.02 ? 34 + f * 78 : 96 + f * 60, under = I > 0.02 ? (1 - f) ** 3 * (0.35 + 0.65 * nt) : 0;
        smoke.push({ p: [lon, lat, b.h * 0.6 + f ** 0.8 * (90 + 330 * st)], s: 2 * (13 + f * (40 + 80 * st)),
          c: [g + (255 - g) * under * 0.7, g * 0.96 + (110 - g) * under * 0.6, g * 0.92 * (1 - under * 0.6), (I > 0.02 ? 215 : 200) * st * Math.min(1, f * 7) * (1 - f) ** 1.15] });
      }
      // what is left glows: embers for hours, the mill's sawdust for days
      if (u > 0.62 && !far) {
        const g = clamp(Math.exp(-Math.max(0, after) / (b.saw ? 40 : 5)) * (b.saw ? 1 : 0.9), 0, 1);
        if (g > 0.03) for (let j = 0; j < 4; j++) {
          const tw = 0.55 + 0.45 * Math.sin(now * (2.1 + rnd(k, 50 + j) * 3) + j * 1.7 + k), [lon, lat] = LL(b.x + (rnd(k, 54 + j) - 0.5) * b.w * 1.1, b.y + (rnd(k, 58 + j) - 0.5) * b.w * 1.1);
          embers.push({ p: [lon, lat, 0.8], r: 0.9 + rnd(k, 62 + j) * 1.5, c: [255, 96 + 110 * tw, 24, 255 * g * tw] });
        }
      }
    }
    // the column: one great cloud off the burning blocks, leaning south-east over the bay and the tide flats
    const nHot = hot.length / 2;
    if (nHot) {
      const P = Math.min(150, 26 + nHot * 2);
      for (let i = 0; i < P; i++) {
        const b = hot[2 * Math.floor(rnd(i, 70) * nHot)], I = hot[2 * Math.floor(rnd(i, 70) * nHot) + 1], grow = Math.min(1, nHot / 45);
        const f = (now * 0.035 * (0.7 + 0.6 * rnd(i, 71)) + rnd(i, 72)) % 1, run = f * (700 + 1500 * grow), wob = (rnd(i, 73) - 0.5) * 420 * f;
        const [lon, lat] = LL(b.x + WIND[0] * run - WIND[1] * wob, b.y + WIND[1] * run + WIND[0] * wob), g = 44 + f * 84;
        smoke.push({ p: [lon, lat, 60 + f ** 0.7 * (380 + 720 * grow)], s: 2 * (40 + f * (140 + 240 * grow)), c: [g, g * 0.96, g * 0.92, 175 * I * Math.min(1, f * 5) * (1 - f) ** 1.2] });
      }
    }
    // blasts: the liquor store, then the dynamited firebreaks
    for (const [t, lon, lat, size] of BLASTS) {
      const d = (h - t) / 0.3;
      if (d < 0 || d > 1) continue;
      flames.push({ p: [lon, lat, 2], s: size * (30 + 150 * d ** 0.5), c: [255, 236, 170, 255 * (1 - d) ** 1.5], icon: 'puff' }, { p: [lon, lat, 4], s: size * (16 + 90 * d ** 0.5), c: [255, 255, 240, 255 * (1 - d) ** 2.5], icon: 'puff' });
      for (let j = 0; j < 14; j++) {
        const a = j * 2.4, r = 55 * size * d ** 0.6 * (0.5 + rnd(j, 80)), [x, y] = M(lon, lat), q = LL(x + Math.cos(a) * r, y + Math.sin(a) * r);
        sparks.push({ p: [q[0], q[1], 4 + 60 * d * (1 - d) * (1 + rnd(j, 81))], s: 3, c: [255, 210, 120, 255 * (1 - d)] });
      }
    }
    // the hoses at Front and Madison: no pressure to speak of
    if (h > 0.22 && h < 1.5 && !far) {
      const jets = [];
      for (const [x, y, tx, ty, ph] of [[16, 14, -4, 0, 0], [20, -12, -2, -8, 2], [-6, -34, -8, -14, 4]]) {
        const reach = 0.42 + 0.2 * Math.sin(now * 1.3 + ph) + 0.08 * Math.sin(now * 7 + ph), path = [];
        for (let i = 0; i <= 8; i++) { const s = (i / 8) * reach, q = LL(x + (tx - x) * s, y + (ty - y) * s); path.push([q[0], q[1], 1.2 + 12 * s * (0.8 - s)]); }
        jets.push(path);
      }
      out.fx.push(new PathLayer({ id: 'fire-hoses', data: jets, getPath: (d) => d, getColor: [196, 222, 240, 215], getWidth: 0.7, widthUnits: 'meters', widthMinPixels: 1.2, capRounded: true, jointRounded: true }));
    }
    const icon = (id, data, parameters, billboard = true) => new IconLayer({ id, data, iconAtlas: sprites.cv, iconMapping: sprites.mapping, getIcon: (d) => d.icon || (id === 'fire-flames' ? 'flame' : id === 'fire-sparks' ? 'spark' : 'puff'),
      getPosition: (d) => d.p, getSize: (d) => d.s, sizeUnits: 'meters', sizeMinPixels: id === 'fire-sparks' ? 1.5 : 0, getColor: (d) => d.c, billboard, alphaCutoff: 0.004, parameters });
    if (glow.length) out.fx.push(icon('fire-glow', glow, { ...ADD, depthCompare: 'always' }, false));
    if (embers.length) out.fx.push(new ScatterplotLayer({ id: 'fire-embers', data: embers, getPosition: (d) => d.p, getRadius: (d) => d.r, radiusMinPixels: 0.8, getFillColor: (d) => d.c, parameters: SOFT }));
    if (smoke.length) out.fx.push(icon('fire-smoke', smoke, SOFT));
    if (flames.length) out.fx.push(icon('fire-flames', flames, SOFT));
    if (sparks.length) out.fx.push(icon('fire-sparks', sparks, SOFT));
    return out;
  }
  return { layers };
}
