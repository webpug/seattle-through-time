// Bainbridge Island's hand-placed landmarks: the Port Blakely and Port Madison mills, the Hall Brothers shipyards,
// Fort Ward and its batteries, the wartime radio stations, the creosote works, the Eagledale dock and the Agate Pass Bridge.
//
// Dates are from the record (HistoryLink essays 1053, 7864, 8274, 9648, 9699 and 7136; the Coast Defense Study Group;
// Friends of Fort Ward; the Port Blakely Mill Company records at the University of Washington). The shapes are not:
// each is a period-typical model set down where the thing stood, to the nearest block or so.
//
// Takes scene.js's drawing helpers, so that scene.js can import this file without a cycle.
export const MILL_FIRE_1 = 1888 + 35 / 365;    // 4 February 1888
export const MILL_FIRE_2 = 1907 + 112 / 365;   // the night of 22 April 1907
export const MILL_FIRE_SECONDS = 38;

const WOOD = [150, 122, 92], ROOF = [96, 88, 80], IRON = [158, 160, 158], DECK = [172, 152, 122], LUMBER = [214, 184, 130], LOG = [120, 88, 58], CHAR = [52, 46, 42],
  CONCRETE = [176, 174, 166], GUN = [58, 62, 60], WHITE = [244, 242, 234], BRICK = [150, 78, 60], TAR = [44, 40, 38], STEEL = [96, 124, 110];
const rnd = (i) => { let x = (i * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export function bainbridge({ frame, poly, box, ngon, MODELS, kx, KY }) {
  // a frame set down at local (x, y) of another
  const sub = (o, x, y, head, k = 1) => frame(o.lon + (x * o.c + y * o.s) * o.ikx, o.lat + (-x * o.s + y * o.c) / KY, head, k, o.z);
  const world = (o, x, y, z) => [o.lon + (x * o.c + y * o.s) * o.ikx, o.lat + (-x * o.s + y * o.c) / KY, o.z + z];
  const fire = (fx, o, t, x0, y0, x1, y1, h, n, amt) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd(i * 3 + 1) * (x1 - x0), y = y0 + rnd(i * 3 + 2) * (y1 - y0), f = 0.5 + 0.5 * Math.sin(t * (5 + (i % 5)) + i * 1.7);
      fx.flames.push({ p: world(o, x, y, h * (0.3 + 0.7 * f) * amt + 2), r: (5 + 7 * f) * amt, c: [255, 120 + f * 110, 24, 220] });
      if (i % 2 === 0) { const age = (t * 0.25 + rnd(i * 7)) % 1; fx.smoke.push({ p: world(o, x + age * 60, y + age * 30, h + 10 + age * 150), r: (10 + age * 34) * (0.5 + 0.5 * amt), a: (1 - age) * 170 * amt, dark: true }); }
    }
  };
  const mast = (out, o, x, y, h, r = 0.9) => { for (let z = 0, i = 0; z < h; z += h / 6, i++) poly(out, o, ngon(r, 6, x, y), z, h / 6, i % 2 ? WHITE : [196, 70, 52]); };
  const shed = (out, o, x0, y0, x1, y1, h, wall = WOOD, roof = ROOF) => { box(out, o, x0, y0, x1, y1, 0, h, wall); box(out, o, x0 - 0.6, y0 - 0.6, x1 + 0.6, y1 + 0.6, h, 0.5, roof); box(out, o, x0 + (x1 - x0) * 0.3, y0, x1 - (x1 - x0) * 0.3, y1, h + 0.5, Math.min(2, (x1 - x0) * 0.08), roof); };
  const stack = (out, o, x, y, h, smoke, s = 1) => { poly(out, o, ngon(1.1, 8, x, y), 0, h, BRICK); if (smoke) smoke.push([x, y, h + 1, s]); };
  // a hull on the building ways: f = 0 keel only, 1 planked up
  const onWays = (out, o, x, y, L, W, f) => {
    box(out, o, x - 1.2, y - L / 2 - 6, x + 1.2, y + L / 2 + 14, 0, 0.8, WOOD);
    const H = [[x, y + L / 2], [x + W * 0.36, y + L * 0.35], [x + W / 2, y + L * 0.2], [x + W / 2, y - L * 0.38], [x + W * 0.3, y - L / 2], [x - W * 0.3, y - L / 2], [x - W / 2, y - L * 0.38], [x - W / 2, y + L * 0.2], [x - W * 0.36, y + L * 0.35]];
    poly(out, o, H, 0.8, 0.6 + 4.4 * f, f > 0.9 ? [70, 56, 46] : [196, 160, 110]);
    for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) box(out, o, x + s * (W / 2 + 1.6) - 0.3, y + k * L * 0.18 - 0.3, x + s * (W / 2 + 1.6) + 0.3, y + k * L * 0.18 + 0.3, 0, 7, WOOD);
  };

  // ---------- Port Blakely ----------
  // Local frame: y runs east down the harbor from the jetty at its head, x south. The log pond is the lagoon behind the jetty.
  // state of the mill at a moment: which mill stands (1-3), how much of it (0-1), how hard it burns (0-1), ships hauled clear (0-1)
  function millState(year, vig) {
    if (vig && vig.key === 'millfire') {
      const s = vig.tau;
      if (s < 4) return { n: 1, up: 1, burn: 0, away: 0, run: 1 };
      if (s < 17) return { n: 1, up: 1 - 0.85 * clamp((s - 7) / 10), burn: clamp((s - 4) / 3), away: clamp((s - 5) / 7), run: 0 };
      if (s < 22) return { n: 0, up: 0, burn: 0.35 * (1 - (s - 17) / 5), away: 1, run: 0 };
      if (s < 33) return { n: 2, up: clamp((s - 22) / 10), burn: 0, away: 1 - clamp((s - 26) / 6), run: 0 };
      return { n: 2, up: 1, burn: 0, away: 0, run: 1 };
    }
    const st = (n, t0, f0) => ({ n, up: clamp((year - t0) / 0.35), burn: 0, away: 0, run: year > t0 + 0.35 ? 1 : 0, ...f0 });
    if (year < MILL_FIRE_1) return st(1, 1863.95);
    if (year < MILL_FIRE_1 + 0.08) return { n: 0, up: 0, burn: 1 - (year - MILL_FIRE_1) / 0.08, away: 1, run: 0 };
    if (year < MILL_FIRE_2) return st(2, MILL_FIRE_1 + 0.08);
    if (year < MILL_FIRE_2 + 0.08) return { n: 0, up: 0, burn: 1 - (year - MILL_FIRE_2) / 0.08, away: 1, run: 0 };
    if (year < 1924.4) { const s = st(3, MILL_FIRE_2 + 0.3); s.run = year < 1922.5 && (year < 1912 || year > 1915.5 || Math.sin(year * 9) > 0) ? s.run : 0; return s; }
    return { n: 0, up: 0, burn: 0, away: 0, run: 0, gone: true };
  }
  const MILLS = [null, { w: 15, l: 78, h: 9, wharf: 190, stacks: 1, ships: 2 }, { w: 30, l: 150, h: 13, wharf: 330, stacks: 4, ships: 7 }, { w: 17, l: 90, h: 10, wharf: 330, stacks: 2, ships: 2 }];
  function portBlakely(out, o, t, smoke, year, fx) {
    const S = millState(year, fx.vig), gone = S.gone, era = S.n || (year < MILL_FIRE_1 + 0.2 ? 1 : 2), M = MILLS[S.n] || MILLS[era];
    // the pond, full of logs while there is a mill to cut them
    if (!gone) for (let i = 0; i < 70; i++) {
      const a = rnd(i * 5 + 3) * 6.2832, r = Math.sqrt(rnd(i * 5 + 4)), x = -22 + Math.cos(a) * r * 62, y = -128 + Math.sin(a) * r * 60 + Math.sin(t * 0.3 + i) * 0.6, d = rnd(i * 5 + 1) * 3.1416;
      const c = Math.cos(d) * 5.5, s = Math.sin(d) * 5.5;
      poly(out, o, [[x - c - s * 0.12, y - s + c * 0.12], [x + c - s * 0.12, y + s + c * 0.12], [x + c + s * 0.12, y + s - c * 0.12], [x - c + s * 0.12, y - s - c * 0.12]], 0, 0.7, LOG);
    }
    if (gone) { // what is left: the pilings, and the concrete powerhouse that still stands in the park
      if (year < 1960) for (let i = 0; i < 26; i++) box(out, o, -20 + (i % 2) * 40 - 0.5, 30 + i * 11, -20 + (i % 2) * 40 + 0.5, 31 + i * 11, 0, 1.4, CHAR);
      box(out, o, 28, -22, 40, -4, 0, 7, CONCRETE);
      return;
    }
    // wharf, and lumber stacked on it
    box(out, o, -30, 0, 30, M.wharf, 0, 1.8, DECK);
    if (S.burn < 0.5) for (let i = 0; i < Math.round(M.wharf / 9); i++) {
      const y = M.l + 12 + Math.floor(i / 3) * 24, x = -24 + (i % 3) * 17;
      if (y < M.wharf - 20) box(out, o, x, y, x + 12, y + 18, 1.8, 2 + 3 * rnd(i + 40), LUMBER);
    }
    if (S.n && S.up > 0.02) {
      const h = M.h * S.up, col = S.burn > 0.2 ? CHAR : S.n === 2 ? IRON : WOOD, framing = S.up < 0.98 && !S.burn;
      box(out, o, -M.w, 0, M.w, M.l, 1.8, h, framing ? [206, 176, 126] : col);
      if (S.up > 0.9) { box(out, o, -M.w - 0.8, -0.8, M.w + 0.8, M.l + 0.8, 1.8 + h, 0.6, ROOF); box(out, o, -M.w * 0.35, 0, M.w * 0.35, M.l, 2.4 + h, 2.2, S.n === 2 ? [120, 122, 120] : ROOF); }
      // boiler house and stacks at the pond end; the refuse burner off to the south
      box(out, o, -M.w - 14, 4, -M.w, 30, 0, 7 * S.up, BRICK);
      for (let k = 0; k < M.stacks; k++) stack(out, o, -M.w - 7, 8 + k * 6, 26 * S.up, S.run ? smoke : null, 1.5);
      poly(out, o, ngon(7, 10, M.w + 16, 22), 0, 9 * S.up, [110, 70, 54]); poly(out, o, ngon(4.5, 10, M.w + 16, 22), 9 * S.up, 6 * S.up, [96, 62, 50]);
      if (S.run) smoke.push([M.w + 16, 22, 16, 1.1]);
    } else for (let i = 0; i < 40; i++) box(out, o, -M.w + rnd(i) * 2 * M.w, rnd(i + 99) * M.l, -M.w + rnd(i) * 2 * M.w + 3, rnd(i + 99) * M.l + 6, 1.8, 0.6 + rnd(i + 7) * 1.6, CHAR);
    if (S.burn > 0.02) fire(fx, o, t, -M.w, 0, M.w, M.l, M.h + 14, 26, S.burn);
    // the lumber fleet: alongside the wharf and at anchor down the harbor. Hauled out into the Sound when the mill burns.
    const n = year < 1870 ? 1 : year < 1880 ? 3 : M.ships + (year > 1885 && year < 1905 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const berth = i < 2 ? [i ? 38 : -38, M.wharf - 70 - (i ? 0 : 30), 90] : [-36 + ((i * 53) % 90), M.wharf + 60 + (i - 2) * 105, 80 + ((i * 37) % 30)];
      const so = sub(o, berth[0], berth[1] + S.away * (500 + i * 60), berth[2], 1.25);
      if (i % 3 === 2) MODELS.schooner(out, so); else MODELS.bark(out, so);
    }
  }

  const L = [
    { from: 1863.95, to: 9999, lon: -122.5160, lat: 47.5962, head: 90, draw: portBlakely },
    // Hall Brothers' yard on the north shore, 1881 until the move to Eagle Harbor in 1903: 77 vessels
    { from: 1881.0, to: 1903.2, lon: -122.5129, lat: 47.5971, head: 180, draw(out, o, t, smoke, year) {
      shed(out, o, -34, -34, -8, -18, 7); shed(out, o, 10, -40, 24, -20, 5.5); box(out, o, -40, -16, 30, -12, 0, 2.4, LUMBER);
      onWays(out, o, -14, 6, 50, 11, ((year * 1.6) % 1)); onWays(out, o, 14, 2, 42, 9.5, ((year * 1.6 + 0.5) % 1));
    } },
    // the yard's second home on Eagle Harbor (Winslow is named for Winslow Hall). Wooden minesweepers in the Second World War; closed 1959.
    { from: 1903.2, to: 1959.5, lon: -122.5136, lat: 47.6221, head: 160, draw(out, o, t, smoke, year) {
      const war = year > 1941.5 && year < 1945.7;
      shed(out, o, -52, -46, -16, -20, 9); shed(out, o, 6, -50, 40, -26, 8, war ? IRON : WOOD); shed(out, o, 46, -36, 62, -20, 5);
      box(out, o, -60, -16, 66, -12, 0, 2.4, LUMBER); box(out, o, 50, -10, 58, 70, 0, 1.8, DECK);
      onWays(out, o, -30, 8, 54, 11, (year * (war ? 3 : 0.9)) % 1); onWays(out, o, -4, 6, 48, 10, (year * (war ? 3 : 0.9) + 0.5) % 1);
      if (war || year > 1916.5 && year < 1919.5) onWays(out, o, 22, 6, 48, 10, (year * 3 + 0.25) % 1);
      if (war) { const so = sub(o, 66, 40, 160); const H = [[0, 21], [3, 16], [4, 8], [4, -18], [2.6, -21], [-2.6, -21], [-4, -18], [-4, 8], [-3, 16]]; poly(out, so, H, 0, 3, [120, 128, 134]); box(out, so, -2.4, -2, 2.4, 8, 3, 3, [136, 142, 148]); poly(out, so, ngon(0.8, 6, 0, -5), 3, 4, [110, 116, 122]); }
      stack(out, o, -34, -52, 16, smoke, 0.7);
    } },
    // George Meigs' mill at Port Madison, about 1854 to 1892; the county seat until 1893
    { from: 1854.3, to: 1895, lon: -122.5306, lat: 47.6971, head: 0, draw(out, o, t, smoke, year) {
      const run = year < 1892.5;
      shed(out, o, -10, -8, 10, 46, 8); box(out, o, -8, 46, 8, 120, 0, 1.6, DECK); box(out, o, -22, 96, 22, 120, 0, 1.6, DECK);
      box(out, o, 10, 0, 20, 16, 0, 5, BRICK); stack(out, o, 15, 8, 20, run ? smoke : null, 1.3);
      if (run) { for (let i = 0; i < 8; i++) box(out, o, -6 + (i % 2) * 7, 52 + Math.floor(i / 2) * 10, -1 + (i % 2) * 7, 59 + Math.floor(i / 2) * 10, 1.6, 1.5 + (i % 3), LUMBER);
        for (let i = 0; i < 14; i++) box(out, o, -44 + (i % 5) * 4.4, 20 + Math.floor(i / 5) * 13, -41 + (i % 5) * 4.4, 31 + Math.floor(i / 5) * 13, 0, 0.7, LOG);
        MODELS.bark(out, sub(o, 34, 104, 5, 1.2)); if (year > 1862) MODELS.schooner(out, sub(o, -36, 150, 290, 1.3)); }
    } },
    // the creosote works on Bill Point, 1905 to 1988 (Pacific Creosoting, later Wyckoff): now a Superfund site and a park
    { from: 1905.0, to: 1988.9, lon: -122.5010, lat: 47.6167, head: 0, draw(out, o, t, smoke, year) {
      for (let i = 0; i < 4; i++) { box(out, o, -40 + i * 9, -6, -34 + i * 9, 44, 0, 3.2, TAR); }
      for (const [x, y, r, h] of [[26, 10, 9, 10], [48, 6, 9, 10], [36, 32, 7, 12], [58, 30, 6, 8], [14, 36, 5, 9]]) poly(out, o, ngon(r, 12, x, y), 0, h, year > 1950 ? [176, 176, 170] : [70, 62, 58]);
      shed(out, o, -52, -36, -14, -16, 7, IRON); box(out, o, -6, 50, 6, 150, 0, 1.6, [96, 78, 62]);
      for (let i = 0; i < 12; i++) box(out, o, -64 + (i % 4) * 7, 56 + Math.floor(i / 4) * 16, -59 + (i % 4) * 7, 70 + Math.floor(i / 4) * 16, 0, 1.2 + (i % 3) * 0.6, [86, 62, 46]);
      stack(out, o, -8, -26, 22, null); fx_dark(smoke, o, t, -8, -26, 23);
    } },
    // Eagledale ferry dock, where the island's Japanese Americans were put aboard the Kehloken on 30 March 1942
    { from: 1915, to: 1950.5, lon: -122.5106, lat: 47.6157, head: 0, hide: 'removal', draw(out, o) { eagledale(out, o); } },
    // Naval Radio Station at Battle Point: four 300-foot towers from 1942 and an 800-foot one later, taken down in 1972
    { from: 1942.7, to: 1972.2, lon: -122.5773, lat: 47.6630, head: 0, draw(out, o, t, smoke, year) {
      for (const [x, y] of [[-110, -110], [110, -110], [110, 110], [-110, 110]]) mast(out, o, x, y, 91);
      if (year > 1944.5) mast(out, o, 0, 0, 244, 1.4);
      box(out, o, -14, -160, 14, -140, 0, 6, CONCRETE);
    } },
    // Agate Pass Bridge, opened 7 October 1950: a steel cantilever truss 1,229 feet long, 75 feet over the water
    { from: 1950.77, to: 9999, lon: -122.56585, lat: 47.71237, head: 302.6, draw(out, o) {
      box(out, o, -5, -190, 5, 190, 21, 1.6, [150, 148, 142]);
      for (const y of [-150, -46, 46, 150]) box(out, o, -4, y - 2.5, 4, y + 2.5, 0, 21, CONCRETE);
      for (const x of [-5.6, 5]) { box(out, o, x, -150, x + 0.6, 150, 12, 9, STEEL); box(out, o, x, -60, x + 0.6, -32, 6, 6, STEEL); box(out, o, x, 32, x + 0.6, 60, 6, 6, STEEL); }
    } },
    // the footbridge across the gap in the mill pond's jetties, set by crane in November 2019 to close the park's loop trail:
    // 65 feet of aluminum and fiberglass on concrete abutments, with rock-bag approaches
    { from: 2019.88, to: 9999, lon: -122.516494, lat: 47.596036, head: 30, draw(out, o) {
      const RAIL = [104, 70, 54], ROCK = [118, 116, 110];
      box(out, o, -3, -18, 3, -12.5, 0, 1.4, ROCK); box(out, o, -3, 12.5, 3, 18, 0, 1.4, ROCK);
      box(out, o, -2.2, -12.5, 2.2, -9.9, 0, 1.8, CONCRETE); box(out, o, -2.2, 9.9, 2.2, 12.5, 0, 1.8, CONCRETE);
      box(out, o, -1.1, -9.9, 1.1, 9.9, 1.45, 0.35, [158, 156, 150]);
      for (const x of [-1.3, 1.05]) { box(out, o, x, -9.9, x + 0.25, 9.9, 2.75, 0.18, RAIL); for (let y = -9.9; y <= 9.95; y += 2.475) box(out, o, x, y - 0.12, x + 0.25, y + 0.12, 1.8, 1.1, RAIL); }
    } },
  ];
  function eagledale(out, o) { box(out, o, -3.5, 0, 3.5, 150, 0, 2.2, DECK); box(out, o, -9, 132, 9, 150, 0, 2.2, DECK); for (const x of [-9, 9]) box(out, o, x - 0.6, 150, x + 0.6, 168, 0, 5, [86, 70, 56]); shed(out, o, -9, 118, -4, 130, 3.4); }
  function fx_dark(smoke, o, t, x, y, z) { smoke.push([x, y, z, 1.2, true]); }

  // ---------- Fort Ward ----------
  // Coast artillery, 1903-1928: batteries built 1900-04, guns mounted 1904-07 and taken out between 1917 and 1926.
  // [name, lon, lat, way the guns face, number of guns, bore in inches, first year, last year]
  const BATTERIES = [['Nash', -122.5191, 47.5756, 205, 3, 8, 1904.3, 1918.5], ['Warner', -122.5215, 47.5750, 190, 2, 5, 1907.8, 1926.5],
    ['Vinton', -122.5261, 47.5813, 255, 2, 3, 1904.6, 1920.55], ['Thornburgh', -122.5314, 47.5896, 250, 4, 3, 1904.6, 1920.55]];
  for (const [, lon, lat, head, n, bore, g0, g1] of BATTERIES) L.push({ from: 1901.5, to: 9999, lon, lat, head, draw(out, o, t, smoke, year) {
    const w = n * 16, old = year > 1960;
    box(out, o, -w / 2, -9, w / 2, 3, 0, 4.2, old ? [150, 152, 140] : CONCRETE); box(out, o, -w / 2, 3, w / 2, 6.5, 0, 5.4, old ? [150, 152, 140] : CONCRETE); box(out, o, -w / 2 - 6, 6.5, w / 2 + 6, 15, 0, 3.4, [138, 156, 112]);
    if (year >= g0 && year < g1) for (let i = 0; i < n; i++) {
      const x = -w / 2 + 8 + i * 16, len = bore * 1.3 + 2;
      poly(out, o, ngon(2.6, 8, x, -2), 4.2, 1, GUN); box(out, o, x - bore * 0.06 - 0.25, -2, x + bore * 0.06 + 0.25, -2 + len, 5.2, 0.8, GUN);
      // target practice down Rich Passage, now and then
      if (bore === 8 && year < 1917.3 && ((t * 0.09 + i * 0.33) % 1) < 0.05) smoke.push([x, len, 6, 1.6]);
    }
  } });
  L.push({ from: 1903.45, to: 1958.5, lon: -122.5216, lat: 47.5801, head: 0, draw(out, o, t, smoke, year) {
    // parade ground: the flag, and from 1939 the Navy's rhombic antennas listening to Tokyo ("Station S")
    box(out, o, -0.25, -0.25, 0.25, 0.25, 0, 22, WHITE); const w = Math.sin(t * 2.2) * 0.8;
    poly(out, o, [[0.25, 0], [7, w], [7, w + 0.3], [0.25, 0.3]], 17.5, 4, year > 1928.5 && year < 1938.8 ? [200, 200, 196] : [178, 40, 52]);
    if (year > 1939.7 && year < 1953.95) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; box(out, o, Math.cos(a) * 70 - 0.3, -40 + Math.sin(a) * 38 - 0.3, Math.cos(a) * 70 + 0.3, -40 + Math.sin(a) * 38 + 0.3, 0, 24, [120, 96, 70]); }
  } });
  // the anti-submarine net across Rich Passage, 1942-45
  L.push({ from: 1942.3, to: 1945.7, lon: -122.5356, lat: 47.5791, head: 82, draw(out, o, t) {
    for (let y = -680; y <= 680; y += 34) poly(out, o, ngon(2.4, 6, Math.sin(t * 0.8 + y) * 1.2, y), 0, 1.6, Math.abs(y) < 50 ? [196, 70, 52] : [70, 74, 78]);
    box(out, o, 14, -30, 22, -6, 0, 3, [110, 116, 122]);   // the net tender at the gate
  } });
  return L;
}
