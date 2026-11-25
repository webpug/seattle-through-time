// Story animations: short scenes that play on their own clock when an event is opened, while the year stands nearly still.
//
// What is from the record and what is staging:
//   exact    - the schooner Exact reached Alki on 13 November 1851 and landed the Denny Party by ship's boat, in the rain;
//              her course in, the number of boat trips and where each person stands are staged.
//   sounding - early in 1852 Arthur Denny, Carson Boren and William Bell sounded the east shore of Elliott Bay from a canoe
//              with a horseshoe on a clothesline and staked claims, Bell to the north, Denny in the middle, Boren to the south.
//              The depths marked are illustrative (shoal over the southern flats, deep close in off the bluff), not their figures.
//   battle   - 26 January 1856: the sloop-of-war Decatur shelled the woods behind the village while settlers ran for the
//              blockhouse and her sailors and marines held a line across the clearing; firing went on until evening and two
//              settlers were killed. Where each shot lands, and each figure, is staged.
//   millfire - 4 February 1888: the Port Blakely mill burned, the ships were hauled clear, and a bigger mill was cutting
//              within the year (drawn by the mill itself in bainbridge.js; this file only keeps its clock).
//   removal  - 30 March 1942: 227 Japanese Americans from Bainbridge Island were walked down the Eagledale dock under
//              armed guard and put aboard the ferry Kehloken, the first community removed under Executive Order 9066.
import { frame, poly, box, ngon, MODELS, kx, KY } from './scene.js';

// seconds each scene runs, and the stretch of years the story crosses while it does
export const SCENES = {
  exact: { seconds: 42, years: [1851.868, 1851.925] },
  sounding: { seconds: 36, years: [1852.11, 1852.15] },
  battle: { seconds: 40, years: [1856.07, 1856.074] },
  millfire: { seconds: 38, years: [1888 + 35 / 365, 1888.5] },
  removal: { seconds: 36, years: [1942.243, 1942.246] },
};

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (i) => { let x = (i * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const heading = (a, b) => (Math.atan2((b[0] - a[0]) * kx(a[1]), (b[1] - a[1]) * KY) * 180) / Math.PI;
const off = (p, east, north) => [p[0] + east / kx(p[1]), p[1] + north / KY];
// position and heading at fraction f of a polyline, by length
function along(pts, f) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * kx(pts[i][1]), (pts[i][1] - pts[i - 1][1]) * KY));
  const d = clamp(f) * cum[cum.length - 1];
  let i = 1; while (i < pts.length - 1 && cum[i] < d) i++;
  const g = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return { p: lerp(pts[i - 1], pts[i], g), head: heading(pts[i - 1], pts[i]) };
}
// a standing figure: [lon, lat], scale, coat colour, child
function person(out, p, k, coat, child) {
  const o = frame(p[0], p[1], 0, k * (child ? 0.68 : 1));
  box(out, o, -0.34, -0.26, 0.34, 0.26, 0, 1.35, coat); box(out, o, -0.2, -0.2, 0.2, 0.2, 1.35, 0.38, [224, 190, 160]);
}
const COATS = [[58, 52, 48], [86, 70, 56], [70, 76, 88], [112, 92, 70], [128, 60, 52], [60, 78, 66], [150, 140, 120]];
const NAVY = [36, 48, 82], OLIVE = [98, 104, 70];
function rowboat(out, p, head, k, crew, t) {
  const o = frame(p[0], p[1], head, k);
  poly(out, o, [[0, 4.2], [1.1, 2.6], [1.25, -3], [0.8, -4], [-0.8, -4], [-1.25, -3], [-1.1, 2.6]], 0, 0.8, [226, 220, 204]);
  const s = Math.sin(t * 5) * 1.4;
  for (const y of [-1, 1]) box(out, o, -3.6, y + s * 0.4 - 0.12, 3.6, y + s * 0.4 + 0.12, 0.8, 0.14, [150, 120, 86]);
  for (let i = 0; i < crew; i++) box(out, o, (i % 2 ? 0.45 : -0.45) - 0.3, 2 - Math.floor(i / 2) * 1.3 - 0.3, (i % 2 ? 0.45 : -0.45) + 0.3, 2 - Math.floor(i / 2) * 1.3 + 0.3, 0.8, 0.9, COATS[i % COATS.length]);
}
const ripple = (dots, p, age, r = 26) => { if (age > 0 && age < 1) dots.push({ p: [p[0], p[1], 0.3], r: 3 + age * r, line: [255, 255, 255, 200 * (1 - age)] }); };
const wake = (dots, pts, k) => pts.forEach((q, i) => dots.push({ p: [q[0], q[1], 0.2], r: (2 + i * 1.3) * k, fill: [255, 255, 255, 90 * (1 - i / pts.length)] }));

// ---------- the Exact at Alki ----------
const EXACT_IN = [[-122.4460, 47.6400], [-122.4330, 47.6130], [-122.4225, 47.5930], [-122.4165, 47.5850], [-122.4140, 47.5822]];
const EXACT_OUT = [[-122.4140, 47.5822], [-122.4200, 47.5815], [-122.4300, 47.5760], [-122.4380, 47.5650]];
const BEACH = [-122.4113, 47.5792];
function exact(s, t, out) {
  const K = 2.3, anchor = EXACT_IN[EXACT_IN.length - 1];
  let ship, sails = true;
  if (s < 15) { const f = 1 - (1 - s / 15) ** 1.8; ship = along(EXACT_IN, f); const tail = [1, 2, 3, 4, 5].map((i) => along(EXACT_IN, f - i * 0.012 * (1 - f + 0.1)).p); if (s < 14) wake(out.dots, tail, K); }
  else if (s < 37) { ship = { p: anchor, head: 205 + Math.sin(t * 0.4) * 3 }; sails = false; }
  else { const f = ease((s - 37) / 9); ship = along(EXACT_OUT, f * 0.6); wake(out.dots, [1, 2, 3, 4].map((i) => along(EXACT_OUT, f * 0.6 - i * 0.012).p), K); }
  MODELS.schooner(out.prisms, frame(ship.p[0], ship.p[1], ship.head, K), sails ? 0 : 'bare');
  if (s > 15 && s < 16.5) ripple(out.dots, off(anchor, 18, 30), (s - 15) / 1.5, 40);   // the anchor goes down
  // the ship's boat: three trips to the beach
  const side = off(anchor, 16, -8), TRIP = 6.6;
  let ashore = 0;
  for (let k = 0; k < 3; k++) {
    const u = s - 16.5 - k * TRIP;
    if (u >= 3.4) ashore = [7, 15, 22][k];
    if (u < 0 || u >= TRIP) continue;
    const going = u < 3.2, f = going ? ease(u / 3.2) : u < 4 ? 1 : 1 - ease((u - 4) / 2.6), p = lerp(side, BEACH, f);
    rowboat(out.prisms, p, heading(side, BEACH) + (going || u < 4 ? 0 : 180), K * 1.5, going ? 8 : 2, t);
    if (f > 0.03 && f < 0.97) wake(out.dots, [1, 2, 3].map((i) => lerp(side, BEACH, f - (going ? 1 : -1) * i * 0.02)), 1.2);
  }
  // on the beach: the two men already there, then the twenty-two as they land (ten adults, twelve children)
  for (let i = 0; i < 2 + ashore; i++) {
    const j = i - 2, trip = j < 7 ? 0 : j < 15 ? 1 : 2;
    const a = rnd(i * 3 + 11) * 6.2832, r = 6 + rnd(i * 3 + 12) * 30, settle = i < 2 ? 1 : ease((s - 16.5 - trip * TRIP - 3.4) / 3);
    const home = off(BEACH, 22 + Math.cos(a) * r, -26 + Math.sin(a) * r * 0.7), p = lerp(off(BEACH, 2, -2), home, settle);
    person(out.prisms, p, K * 1.6, COATS[i % COATS.length], j >= 10);
  }
  return { rain: clamp(s / 3) * (1 - clamp((s - 39) / 3)) };
}

// ---------- sounding the east shore ----------
// [lon, lat, fathoms]: shoal over the flats to the south, deep water close under the bluff further north
const SOUNDINGS = [[-122.3360, 47.5990, 2], [-122.3362, 47.6012, 5], [-122.3378, 47.6032, 11], [-122.3392, 47.6050, 16], [-122.3410, 47.6072, 20], [-122.3432, 47.6092, 24], [-122.3452, 47.6108, 27]];
const CLAIMS = [['Boren’s claim', -122.3330, 47.6040], ['Denny’s claim', -122.3372, 47.6085], ['Bell’s claim', -122.3442, 47.6140]];
function sounding(s, t, out) {
  const K = 6, START = [-122.3420, 47.5975], LEG = 4.1, n = SOUNDINGS.length;
  const i = Math.min(n - 1, Math.floor(s / LEG)), u = s - i * LEG, from = i ? SOUNDINGS[i - 1] : START, to = SOUNDINGS[i];
  const done = s >= n * LEG, moving = !done && u < 2.2, f = moving ? ease(u / 2.2) : 1;
  const p = done ? lerp(SOUNDINGS[n - 1], [-122.3470, 47.6120], ease((s - n * LEG) / 6)) : lerp(from, to, f);
  const head = done ? heading(SOUNDINGS[n - 1], [-122.3470, 47.6120]) : heading(from, to);
  const o = frame(p[0], p[1], head, K);
  MODELS.canoe(out.prisms, o);
  if (moving || done) wake(out.dots, [1, 2, 3].map((k) => (done ? lerp(SOUNDINGS[n - 1], [-122.3470, 47.6120], ease((s - n * LEG) / 6) - k * 0.03) : lerp(from, to, f - k * 0.04))), 1.4);
  else {
    // one man stands and pays out the line; the horseshoe goes down beside the canoe
    box(out.prisms, o, -0.3, -0.3, 0.3, 0.3, 1.6, 1.3, [58, 52, 48]);
    const drop = clamp((u - 2.2) / 0.5), side = off(p, 9, 3);
    box(out.prisms, frame(side[0], side[1], 0, 1), -0.25, -0.25, 0.25, 0.25, 0, 9 * (1 - drop) + 0.4, [236, 226, 198]);
    ripple(out.dots, side, (u - 2.6) / 1.4);
  }
  for (let k = 0; k < n; k++) {
    const age = s - k * LEG - 2.8; if (age < 0) continue;
    const [lon, lat, fm] = SOUNDINGS[k];
    out.dots.push({ p: [lon, lat, 0.2], r: 5, fill: [255, 255, 255, 220], line: [40, 60, 80, 255] });
    out.marks.push({ lon, lat, name: `${fm} fm`, color: [222, 240, 252, 255 * clamp(age * 2)], size: 17, dy: -16 });
  }
  if (s > n * LEG + 1) CLAIMS.forEach(([name, lon, lat], k) => {
    const age = s - n * LEG - 1 - k * 1.2; if (age < 0) return;
    const o2 = frame(lon, lat, 0, 2.5);
    box(out.prisms, o2, -0.25, -0.25, 0.25, 0.25, 0, 4 * clamp(age * 2), [236, 226, 198]);
    out.marks.push({ lon, lat, name, color: [255, 232, 176, 255 * clamp(age)], size: 17, dy: -26 });
  });
  return {};
}

// ---------- the Battle of Seattle ----------
const DECATUR = [-122.3408, 47.6030], BLOCKHOUSE = [-122.3349, 47.6033];
const WOODS = { x0: -122.3322, x1: -122.3276, y0: 47.6000, y1: 47.6072 };
function tree(out, lon, lat, k) {
  const o = frame(lon, lat, 0, k);
  poly(out, o, ngon(0.5, 5), 0, 5, [86, 66, 50]); poly(out, o, ngon(4.2, 7), 4, 6, [44, 82, 54]); poly(out, o, ngon(3, 7), 10, 6, [52, 92, 60]); poly(out, o, ngon(1.6, 6), 16, 6, [60, 102, 66]);
}
function shot(out, from, to, age, flight, h, big) {
  // muzzle flash and smoke, the shell in the air, the burst where it lands
  if (age < 0) return;
  if (age < 0.25) out.flames.push({ p: [from[0], from[1], from[2] ?? 4], r: big ? 7 : 2.4, c: [255, 220, 120, 240] });
  if (age < 3.2) { const a = age / 3.2; out.smoke.push({ p: [from[0] + a * 0.00012, from[1] + a * 0.00005, (from[2] ?? 4) + a * (big ? 26 : 9)], r: (big ? 6 : 2) + a * (big ? 22 : 7), a: 200 * (1 - a) }); }
  if (!to) return;
  const f = age / flight;
  if (f < 1) { const p = lerp(from, to, f); out.flames.push({ p: [p[0], p[1], 4 + Math.sin(f * Math.PI) * h], r: 1.6, c: [30, 30, 34, 255] }); return; }
  const b = age - flight;
  if (b < 0.35) out.flames.push({ p: [to[0], to[1], 6], r: 12, c: [255, 190, 80, 235] });
  if (b < 4) { const a = b / 4; out.smoke.push({ p: [to[0] + a * 0.00016, to[1] + a * 0.00006, 8 + a * 46], r: 8 + a * 26, a: 190 * (1 - a), dark: true }); }
}
function battle(s, t, out) {
  // the forest that still stood behind the village
  for (let i = 0; i < 130; i++) {
    const lon = WOODS.x0 + rnd(i * 2 + 1) ** 0.8 * (WOODS.x1 - WOODS.x0), lat = WOODS.y0 + rnd(i * 2 + 2) * (WOODS.y1 - WOODS.y0);
    tree(out.prisms, lon, lat, 1.3 + rnd(i + 500) * 0.9);
  }
  // the Decatur, broadside to the town
  const ship = frame(DECATUR[0], DECATUR[1], 350, 1.9);
  MODELS.bark(out.prisms, ship, 'navy');
  const gun = (y) => [ship.lon + (7 * ship.k * ship.c + y * ship.k * ship.s) * ship.ikx, ship.lat + (-7 * ship.k * ship.s + y * ship.k * ship.c) / KY, 9];
  const fight = s > 3 && s < 35;
  if (s > 3) for (let g = 0; g < 5; g++) for (let n = 0; n < 9; n++) {
    const t0 = 3 + g * 0.9 + n * 4.3 + rnd(g * 31 + n) * 1.2; if (t0 > 34) continue;
    const to = [WOODS.x0 + 0.0004 + rnd(g * 17 + n * 5) * 0.0032, WOODS.y0 + 0.0006 + rnd(g * 13 + n * 7 + 3) * 0.006];
    shot(out, gun(-16 + g * 8), to, s - t0, 2.1, 70, true);
  }
  // attackers firing from the edge of the trees
  if (s > 4.2) for (let i = 0; i < 46; i++) {
    const per = 2.6 + rnd(i + 70) * 3, age = (s - 4.2 - rnd(i + 90) * per) % per, at = [WOODS.x0 - 0.00012 + rnd(i * 3) * 0.0005, WOODS.y0 + 0.0006 + rnd(i * 3 + 1) * 0.0062, 3];
    if (s - age < 35) shot(out, at, null, age, 0, 0, false);
  }
  // sailors and marines in a line across the clearing, a howitzer on the sandspit, and the blockhouse
  for (let i = 0; i < 26; i++) {
    const p = [-122.3336 + Math.sin(i * 1.7) * 0.00012, 47.6009 + i * 0.00016], up = clamp((s - 1.5 - i * 0.12) / 2);
    if (up <= 0) continue;
    person(out.prisms, lerp([-122.3352, 47.6022], p, ease(up)), 2.3, i % 5 === 0 ? [140, 40, 40] : NAVY);
    const per = 3.1 + rnd(i + 200) * 2.4, age = (s - 5 - rnd(i + 230) * per) % per;
    if (s > 5 && s - age < 35 && up >= 1) shot(out, [p[0] + 0.00003, p[1], 3], null, age, 0, 0, false);
  }
  const how = [-122.3344, 47.6014, 3];
  box(out.prisms, frame(how[0], how[1], 80, 2), -0.5, -1, 0.5, 2.4, 0.9, 0.6, [60, 60, 58]); for (const x of [-1, 1]) poly(out.prisms, frame(how[0], how[1], 80, 2), ngon(0.75, 8, x, 0), 0, 1.5, [86, 66, 50]);
  if (fight) for (let n = 0; n < 6; n++) shot(out, how, [WOODS.x0 + 0.0006 + rnd(n + 300) * 0.002, 47.6004 + rnd(n + 310) * 0.003], s - 6 - n * 5.1, 1.5, 34, true);
  if (fight) for (let i = 0; i < 4; i++) { const per = 2.2 + i * 0.7, age = (s - 5 - i * 0.6) % per; shot(out, [BLOCKHOUSE[0] + 0.00006, BLOCKHOUSE[1] + (i - 1.5) * 0.00002, 12], null, age, 0, 0, false); }
  // the first shots send the settlers running for the blockhouse
  for (let i = 0; i < 18; i++) {
    const home = [-122.3352 + rnd(i * 5 + 1) * 0.0022, 47.6004 + rnd(i * 5 + 2) * 0.0044], f = ease((s - 3.4 - rnd(i + 40) * 2.5) / (5 + rnd(i + 60) * 3));
    if (f < 1) person(out.prisms, lerp(home, off(BLOCKHOUSE, -4, -6), f), 2.2, COATS[i % COATS.length], i % 3 === 0);
  }
  return {};
}

// ---------- Eagledale, 30 March 1942 ----------
const DOCK = [[-122.5106, 47.61455], [-122.5106, 47.6157], [-122.5106, 47.61695]];
const FERRY_OUT = [[-122.5103, 47.6174], [-122.5030, 47.6196], [-122.4960, 47.6200], [-122.4800, 47.6188]];
function removal(s, t, out) {
  const o = frame(DOCK[1][0], DOCK[1][1], 0);
  box(out.prisms, o, -3.5, 0, 3.5, 150, 0, 2.2, [172, 152, 122]); box(out.prisms, o, -9, 132, 9, 150, 0, 2.2, [172, 152, 122]);
  for (const x of [-9, 9]) box(out.prisms, o, x - 0.6, 150, x + 0.6, 168, 0, 5, [86, 70, 56]);
  // the Kehloken waits at the end of the dock, then takes them to Seattle and the train
  const sail = ease((s - 27) / 14), fp = along(FERRY_OUT, sail * 0.55);
  const f = frame(fp.p[0], fp.p[1], s < 27 ? 90 : fp.head, 0.62);
  MODELS.ferry(out.prisms, f);
  if (s > 27) wake(out.dots, [1, 2, 3, 4].map((i) => along(FERRY_OUT, sail * 0.55 - i * 0.012).p), 3);
  // families walk down the dock road in a column, soldiers with fixed bayonets beside them
  const N = 60;
  for (let i = 0; i < N; i++) {
    const g = (s - 1.5 - i * 0.3) / 12; if (g <= 0 || g >= 1) continue;
    const q = along(DOCK, g).p;
    person(out.prisms, off(q, (i % 3) - 1 + Math.sin(i) * 0.3, 0), 1.9, COATS[(i * 3) % COATS.length], i % 4 === 1);
  }
  for (let i = 0; i < 10; i++) { const q = along(DOCK, 0.08 + i * 0.1).p; if (s < 32) person(out.prisms, off(q, i % 2 ? 4.2 : -4.2, 0), 1.9, OLIVE); }
  // islanders who came to see their neighbours off
  for (let i = 0; i < 14; i++) person(out.prisms, off(DOCK[0], -14 + rnd(i + 5) * 28 + (rnd(i + 5) > 0.5 ? 6 : -6), -6 + rnd(i + 9) * 22), 1.9, COATS[i % COATS.length]);
  return {};
}

const RUN = { exact, sounding, battle, removal, millfire: () => ({}) };

export function create() {
  let cur = null;
  return {
    get key() { return cur && cur.key; },
    // loop: play again after a pause (an event opened from the timeline); otherwise hold the last moment
    // held: stand at the first moment until release() (while the story's camera is still flying in)
    start(key, loop, held) { cur = SCENES[key] ? { key, t0: performance.now() / 1000, loop, held } : null; },
    seek(tau) { if (cur) cur.fixed = tau; },   // for tests: stand at one moment
    release() { if (cur && cur.held) { cur.held = false; cur.t0 = performance.now() / 1000; } },
    stop() { cur = null; },
    state(now) {
      if (!cur) return null;
      const len = SCENES[cur.key].seconds, raw = cur.held ? 0 : Math.max(0, now - cur.t0);
      return { key: cur.key, tau: cur.fixed ?? Math.min(len, cur.loop ? raw % (len + 5) : raw) };
    },
    // adds the scene's prisms, smoke, flames, flat marks on the water and labels to `out`; returns { rain }
    build(v, t, out) { return v ? RUN[v.key](v.tau, t, out) : {}; },
  };
}
