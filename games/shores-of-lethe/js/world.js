// The land of Arcadia: its shape, where everything grows, and what you bump into.
// Nothing here draws. scene.js turns this into pictures.
import { hash, clamp, lerp, smooth, TREES } from './data.js';

export const HALF = 256, CELL = 2, NV = 257;
export const PLACES = {
  spawn: { x: 0, z: 189, n: 'Landing beach' }, temple: { x: 118, z: -86, n: 'Temple of Artemis' }, altar: { x: 4, z: -158, n: 'Altar of the first fruits' },
  lake: { x: -92, z: -78, n: 'Stymphalian lake' }, ford1: { x: 6, z: 26, n: 'Upper ford' }, ford2: { x: 78, z: 92, n: 'Lower ford' },
};
export const RIVER = [[-92, -78], [-66, -34], [-34, 2], [6, 26], [44, 52], [78, 92], [112, 138], [132, 182], [146, 270]];
export const HERMS = [
  { id: 0, x: 9, z: 168, t: 'Arcadia. Woods to the west, barley in the meadow, and the river to the north.', mark: 'ford1' },
  { id: 1, x: 14, z: 44, t: 'The upper ford. The temple of Artemis stands on the hill to the north-east.', mark: 'temple' },
  { id: 2, x: -48, z: -48, t: 'The lake of Stymphalus. Look up.', mark: 'lake' },
  { id: 3, x: 92, z: -62, t: 'The altar of the first fruits lies north-west, inside the ring of stones.', mark: 'altar' },
  { id: 4, x: 92, z: 78, t: 'The lower ford. Deer cross here, and so does she.', mark: 'ford2' },
];
// where the hind can go: points and the paths between them. 3 and 8 are the fords.
export const HIND_PTS = [[-30, 60], [40, 110], [-60, 100], [6, 26], [20, -20], [70, -20], [140, -30], [130, 40], [78, 92], [-10, -70], [50, -110]];
export const HIND_WAYS = [[1, 2, 3], [0, 2, 8], [0, 1], [0, 4], [3, 5, 9], [4, 6, 7, 10], [5, 7], [5, 6, 8], [1, 7], [4, 10], [5, 9]];

function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(xi, zi, s), hash(xi + 1, zi, s), u), lerp(hash(xi, zi + 1, s), hash(xi + 1, zi + 1, s), u), v);
}
const fbm = (x, z, s) => vnoise(x, z, s) * .55 + vnoise(x * 2.1, z * 2.1, s + 1) * .3 + vnoise(x * 4.3, z * 4.3, s + 2) * .15;

export function riverDist(x, z) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, az] = RIVER[i], [bx, bz] = RIVER[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) best = d;
  }
  return best;
}
const fordDist = (x, z) => Math.min(Math.hypot(x - 6, z - 26), Math.hypot(x - 78, z - 92));
const shore = x => 207 + (vnoise(x * .03 + 9, 3.3, 7) - .5) * 22;
export const woods = (x, z) => { // 0 in the open, 1 deep in the trees
  const blob = (cx, cz, r) => 1 - smooth(r * .55, r, Math.hypot(x - cx, z - cz));
  return clamp(Math.max(blob(-135, 72, 92), blob(48, -72, 62), blob(178, 52, 70), blob(-172, -120, 80), blob(-40, -170, 60) * .7, blob(180, -170, 70)) * (.55 + vnoise(x * .04, z * .04, 31) * .9), 0, 1);
};

function rawHeight(x, z) {
  const inland = shore(x) - z, meadow = smooth(30, 95, z);
  let h = 2.6 + fbm(x * .011 + 40, z * .011 + 40, 1) * 13 * lerp(1, .5, meadow) + (vnoise(x * .07, z * .07, 5) - .5) * 1.5;
  const beach = clamp(inland * .055, -7, 1.7);
  h = lerp(beach, h, smooth(12, 78, inland));
  const edge = Math.max(smooth(178, 254, Math.abs(x) + (vnoise(z * .02, 3, 14) - .5) * 26), smooth(-182, -252, z + (vnoise(x * .02, 5, 15) - .5) * 26)) * smooth(-2, 46, inland);
  const ridge = 1 - Math.abs(vnoise(x * .028, z * .028, 12) * 2 - 1); h += Math.pow(edge, 1.45) * (26 + ridge * 34 + vnoise(x * .09, z * .09, 13) * 9);
  const hill = Math.hypot(x - 118, z + 86); h += 13 * Math.exp(-(hill * hill) / 2100); h = lerp(20, h, smooth(17, 34, hill));
  const alt = Math.hypot(x - 4, z + 158); h = lerp(12.5, h, smooth(27, 48, alt));
  const lake = Math.hypot((x + 92) * .92, z + 78) + (vnoise(x * .06, z * .06, 21) - .5) * 9; h = lerp(-3, h, smooth(27, 54, lake));
  const bank = Math.hypot(x, z - 189); h = lerp(Math.max(1.1, Math.min(h, 1.8)), h, smooth(7, 20, bank));
  const rd = riverDist(x, z), ford = 1 - smooth(6, 13, fordDist(x, z)), bed = lerp(-1.9, -.36, ford);
  h = lerp(bed, h, smooth(lerp(3.6, 5, ford), 27, rd));
  return h;
}

export const H = new Float32Array(NV * NV); const H0 = new Float32Array(NV * NV);
export const vi = (ix, iz) => iz * NV + ix;
export function buildLand() { for (let iz = 0; iz < NV; iz++) for (let ix = 0; ix < NV; ix++) H0[vi(ix, iz)] = rawHeight(ix * CELL - HALF, iz * CELL - HALF); H.set(H0); }
export function resetLand(lv) { H.set(H0); for (const k in lv || {}) H[+k] = lv[k]; }

export function heightAt(x, z) { // matches the drawn triangles exactly
  const gx = clamp((x + HALF) / CELL, 0, NV - 1.001), gz = clamp((z + HALF) / CELL, 0, NV - 1.001), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, i = iz * NV + ix;
  const a = H[i], b = H[i + 1], c = H[i + NV], d = H[i + NV + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
export function slopeAt(x, z) { return Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2; }

// ---- what grows where. Every plant is keyed by its grid square, so its id never depends on anything else.
export const trees = new Map(), nodes = new Map(), rocks = [], statics = [];
const near = (x, z, p, r) => Math.hypot(x - p.x, z - p.z) < r;
function openGround(x, z, pad = 0) { // true where nothing should be in the way
  return near(x, z, PLACES.spawn, 13 + pad) || near(x, z, PLACES.temple, 21 + pad) || near(x, z, PLACES.altar, 31 + pad) || HERMS.some(h => near(x, z, h, 4 + pad)) || fordDist(x, z) < 12 + pad;
}
function plant() {
  const S = 6.4, n = Math.floor(488 / S);
  for (let gz = 0; gz < n; gz++) for (let gx = 0; gx < n; gx++) {
    const r1 = hash(gx, gz, 101), r2 = hash(gx, gz, 102), r3 = hash(gx, gz, 103), r4 = hash(gx, gz, 104), r5 = hash(gx, gz, 105);
    const x = -244 + (gx + .15 + r1 * .7) * S, z = -244 + (gz + .15 + r2 * .7) * S, h = heightAt(x, z), id = 't' + (gz * n + gx);
    if (h < 1.5 || openGround(x, z)) continue; const sl = slopeAt(x, z); if (sl > .95) continue;
    const w = woods(x, z), rd = riverDist(x, z); if (rd < 8) continue;
    if (r3 > w * .74 + .045 + (sl > .5 ? .06 : 0)) continue;
    let t; if (w > .35) t = r4 < .42 ? 0 : r4 < .72 ? 1 : r4 < .8 ? 2 : 4; else t = r4 < .3 ? 3 : r4 < .5 ? 2 : r4 < .62 ? 1 : 4;
    trees.set(id, { id, t, x, z, y: h, s: .8 + r5 * .5, r: r5 * 40 });
  }
  const P = 4.6, m = Math.floor(488 / P);
  for (let gz = 0; gz < m; gz++) for (let gx = 0; gx < m; gx++) {
    const r1 = hash(gx, gz, 201), r2 = hash(gx, gz, 202), r3 = hash(gx, gz, 203), r4 = hash(gx, gz, 204);
    const x = -244 + (gx + .1 + r1 * .8) * P, z = -244 + (gz + .1 + r2 * .8) * P, h = heightAt(x, z), id = 'n' + (gz * m + gx);
    if (h < .25 || slopeAt(x, z) > .8 || near(x, z, PLACES.altar, 24) || near(x, z, PLACES.temple, 15)) continue;
    const w = woods(x, z), rd = riverDist(x, z), beach = h < 2.1 && z > 150, lake = Math.hypot(x + 92, z + 78), wet = rd < 17 || (lake < 62 && lake > 38);
    const field = Math.max(1 - Math.hypot(x + 34, z - 124) / 20, 1 - Math.hypot(x - 128, z - 20) / 18, 1 - Math.hypot(x - 52, z - 150) / 13);
    let k = null;
    if (beach) k = r3 < .11 ? 'branch' : r3 < .22 ? 'stone' : r3 < .29 ? 'flint' : null;
    else if (field > 0 && r3 < .62) k = 'barley';
    else if (wet && h < 6) k = r3 < .17 ? 'flax' : r3 < .33 ? 'flint' : r3 < .38 ? 'stone' : null;
    else if (w > .3) k = r3 < .1 ? 'branch' : r3 < .125 ? 'stone' : r3 < .145 ? 'berry' : null;
    else k = r3 < .022 ? 'branch' : r3 < .05 ? 'stone' : r3 < .078 ? 'berry' : null;
    if (k) nodes.set(id, { id, k, x, z, y: h, r: r4 * 6.28, s: .85 + r4 * .35 });
  }
  let hv = 0; for (const t of trees.values()) if (t.t === 0 && hash(+t.id.slice(1), 5, 77) < .075) { const a = hash(+t.id.slice(1), 6, 77) * 6.28; nodes.set('h' + t.id, { id: 'h' + t.id, k: 'hive', x: t.x + Math.cos(a) * .46 * t.s, z: t.z + Math.sin(a) * .46 * t.s, y: t.y + 1.5, r: -a, s: 1, tree: t.id }); hv++; }
  nodes.set('rattle', { id: 'rattle', k: 'rattle', x: 113.4, z: -95, y: 20.62, r: 0, s: 1 });
  for (let gz = 0; gz < 34; gz++) for (let gx = 0; gx < 34; gx++) {
    const r1 = hash(gx, gz, 301), r2 = hash(gx, gz, 302), r3 = hash(gx, gz, 303), x = -238 + (gx + r1) * 14, z = -238 + (gz + r2) * 14, h = heightAt(x, z);
    if (r3 > .2 + Math.min(.3, slopeAt(x, z) * .4) || slopeAt(x, z) > .85 || h < .4 || openGround(x, z, 3) || riverDist(x, z) < 7) continue; rocks.push({ x, z, y: h, s: .7 + hash(gx, gz, 304) * 1.5, r: r3 * 60, k: gx % 3 });
  }
}

// ---- things you can bump into
const cg = new Map(), pg = new Map(), CK = 8, PK = 4;
const key = (x, z, s) => Math.floor(x / s) * 4096 + Math.floor(z / s);
const put = (map, k, v) => { let a = map.get(k); if (!a) map.set(k, a = []); a.push(v); };
export const STONES = [];
export const circle = (x, z, r, top, tag, id) => { const c = { x, z, r, top, tag, id, off: false }; put(cg, key(x, z, CK), c); return c; };
export function circlesNear(x, z, fn) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = cg.get(key(x + i * CK, z + j * CK, CK)); if (a) for (const c of a) if (!c.off) fn(c); } }
export function addSolid(p) { const s = new Set(); for (const dx of [-1.6, 0, 1.6]) for (const dz of [-1.6, 0, 1.6]) s.add(key(p.x + dx, p.z + dz, PK)); p._k = [...s]; for (const k of p._k) put(pg, k, p); p.cs = Math.cos(p.r); p.sn = Math.sin(p.r); }
export function dropSolid(p) { for (const k of p._k || []) { const a = pg.get(k), i = a ? a.indexOf(p) : -1; if (i >= 0) a.splice(i, 1); } }
export function clearSolids() { pg.clear(); for (const s of statics) addSolid(s); }
export const solidsAt = (x, z) => pg.get(key(x, z, PK)) || [];
export const boxesOf = p => p.def.shut && !p.o ? p.def.boxes.concat([p.def.shut]) : p.def.boxes;

/* Push a standing thing (p.x, p.z changed in place) out of trees, rocks and walls, and find the ground under it. */
export function collide(p, r, h, step, res) {
  let ground = heightAt(p.x, p.z), ceil = 1e9, hit = null; const feet = p.y;
  circlesNear(p.x, p.z, c => { if (feet > c.top) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { hit = c; if (d < .001) p.x += m; else { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } });
  for (const q of solidsAt(p.x, p.z)) for (const b of boxesOf(q)) {
    let dx = p.x - q.x, dz = p.z - q.z, lx = dx * q.cs - dz * q.sn - b[0], lz = dx * q.sn + dz * q.cs - b[2]; const [, cy, , hx, hy, hz, ramp] = b;
    if (ramp) { if (Math.abs(lx) > hx + .1 || Math.abs(lz) > hz + .12) continue; const top = q.y + q.def.rise * clamp((lz + hz) / (2 * hz), 0, 1) + hy * .6; if (feet >= top - .8) ground = Math.max(ground, top); else if (feet + h > top - .3) ceil = Math.min(ceil, top - .2); continue; }
    const y0 = q.y + cy - hy, y1 = q.y + cy + hy;
    if (feet >= y1 - step) { if (Math.abs(lx) < hx + r * .7 && Math.abs(lz) < hz + r * .7) ground = Math.max(ground, y1); continue; }
    if (feet + h <= y0 + .08) { if (Math.abs(lx) < hx + r * .5 && Math.abs(lz) < hz + r * .5) ceil = Math.min(ceil, y0); continue; }
    const nx = clamp(lx, -hx, hx), nz = clamp(lz, -hz, hz); let ox = lx - nx, oz = lz - nz, d = Math.hypot(ox, oz), mx = 0, mz = 0;
    if (d >= r) continue;
    if (d > 1e-4) { mx = ox / d * (r - d); mz = oz / d * (r - d); } else { const px = hx + r - Math.abs(lx), pz = hz + r - Math.abs(lz); if (px < pz) mx = Math.sign(lx || 1) * px; else mz = Math.sign(lz || 1) * pz; }
    p.x += mx * q.cs + mz * q.sn; p.z += -mx * q.sn + mz * q.cs; hit = q;
  }
  p.x = clamp(p.x, -250, 250); p.z = clamp(p.z, -250, 262);
  res.ground = ground; res.ceil = ceil; res.hit = hit; return res;
}

/* How far a ray goes before it hits something. what: 1 land, 2 walls, 4 trees. */
export function ray(o, d, max, what = 7, out = {}) {
  let best = max; out.p = null; out.kind = null; out.n = null;
  if (what & 1) { let t = 0, pt = 0; const st = .35; while (t < best) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < heightAt(x, z)) { let a = pt, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (o.y + d.y * m < heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } best = b; out.kind = 'land'; break; } pt = t; t += st + t * .012; } }
  if (what & 2) { const seen = new Set(); const steps = Math.ceil(Math.min(best, max) / 2) + 1; for (let i = 0; i <= steps; i++) { const t = Math.min(best, i * 2); for (const q of solidsAt(o.x + d.x * t, o.z + d.z * t)) { if (seen.has(q)) continue; seen.add(q);
    const bs = boxesOf(q).length ? boxesOf(q) : [[0, .3, 0, .6, .3, .6]];
    for (const b of bs) { const dx = o.x - q.x, dz = o.z - q.z; let ox = dx * q.cs - dz * q.sn - b[0], oz = dx * q.sn + dz * q.cs - b[2], oy = o.y - q.y - b[1], vx = d.x * q.cs - d.z * q.sn, vz = d.x * q.sn + d.z * q.cs, vy = d.y, hx = b[3], hy = b[4], hz = b[5];
      if (b[6]) { const a = Math.atan2(q.def.rise, 2 * hz), ca = Math.cos(a), sa = Math.sin(a), y2 = oy * ca - oz * sa, z2 = oy * sa + oz * ca, w2 = vy * ca - vz * sa, u2 = vy * sa + vz * ca; oy = y2; oz = z2; vy = w2; vz = u2; hz = hz / ca; }
      let t0 = 0, t1 = best, ax = -1, sg = 0; const O = [ox, oy, oz], V = [vx, vy, vz], E = [hx, hy, hz]; let ok = true;
      for (let k = 0; k < 3; k++) { if (Math.abs(V[k]) < 1e-7) { if (Math.abs(O[k]) > E[k]) { ok = false; break; } continue; } let a = (-E[k] - O[k]) / V[k], c = (E[k] - O[k]) / V[k], s = -1; if (a > c) { const w = a; a = c; c = w; s = 1; } if (a > t0) { t0 = a; ax = k; sg = s; } if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } }
      if (ok && t0 < best && ax >= 0) { best = t0; out.p = q; out.kind = 'piece'; out.n = [ax, sg]; } } } } }
  if (what & 4) { for (let t = 0; t < best; t += 5) circlesNear(o.x + d.x * t, o.z + d.z * t, c => { const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z; if (a < 1e-6) return; const b = ox * d.x + oz * d.z, e = ox * ox + oz * oz - c.r * c.r, q = b * b - a * e; if (q < 0) return; const s = (-b - Math.sqrt(q)) / a; if (s > .05 && s < best && o.y + d.y * s < c.top) { best = s; out.kind = c.tag || 'tree'; out.p = c; } }); }
  out.t = best; return out;
}

export const treeCol = new Map();
export function buildWorld() {
  buildLand(); plant();
  for (const t of trees.values()) treeCol.set(t.id, circle(t.x, t.z, TREES[t.t].r * t.s, t.y + TREES[t.t].h * t.s, 'tree', t.id));
  for (const r of rocks) if (r.s > .95) circle(r.x, r.z, r.s * .78, r.y + r.s * .9, 'rock');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .2, x = 4 + Math.cos(a) * 21, z = -158 + Math.sin(a) * 21, s = { x, z, y: heightAt(x, z), r: -a, i }; STONES.push(s); circle(x, z, 1.15, s.y + 4, 'stone'); }
  for (const h of HERMS) circle(h.x, h.z, .34, heightAt(h.x, h.z) + 2, 'herm');
  // the temple: three steps, a ring of columns, and a statue at the back
  const T = PLACES.temple, y = 20; const solid = (boxes, x, z) => statics.push({ x, z, y, r: 0, def: { boxes, rise: 0 }, st: 1 });
  for (let gx = -2; gx <= 2; gx++) for (let gz = -3; gz <= 3; gz++) { const ex = Math.abs(gx) === 2, ez = Math.abs(gz) === 3; solid([[0, .1, 0, 1.6, .2, 1.6]], T.x + gx * 3, T.z + gz * 3); if (!ex && !ez) solid([[0, .3, 0, 1.6, .3, 1.6]], T.x + gx * 3, T.z + gz * 3); else solid([[ex ? -Math.sign(gx) * .4 : 0, .3, ez ? -Math.sign(gz) * .4 : 0, ex ? 1.1 : 1.6, .3, ez ? 1.1 : 1.6]], T.x + gx * 3, T.z + gz * 3); }
  for (const c of COLUMNS) circle(T.x + c[0], T.z + c[1], .5, y + .6 + c[2], 'column');
  circle(T.x, T.z - 6.2, .9, y + 5, 'statue'); solid([[0, 1.05, 0, .9, .45, .5]], T.x, T.z - 1.5);
  const A = PLACES.altar; statics.push({ x: A.x, z: A.z, y: 12.5, r: 0, def: { boxes: [[0, .15, 0, 2.2, .15, 1.6], [0, .75, 0, 1.4, .6, .8]] }, st: 1 });
  clearSolids();
}
export const COLUMNS = []; // [x, z, height] around the temple; some have fallen
for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) COLUMNS.push([i * 2.75, s * 8.6, hash(i, s, 9) < .3 ? 1 + hash(i, s, 10) * 2 : 5]);
for (let j = -2; j <= 2; j++) for (const s of [-1, 1]) COLUMNS.push([s * 5.5, j * 2.87, hash(j, s, 19) < .28 ? .8 + hash(j, s, 20) * 2.4 : 5]);
