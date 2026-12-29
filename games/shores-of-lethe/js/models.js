// Every model in the game, built from simple shapes. No image or model files are loaded.
import * as T from '../lib/three.module.min.js';
import { hash, TUNICS, HAIRS } from './data.js';

export const MAT = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const MATD = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
export const GLOW = new T.MeshBasicMaterial({ vertexColors: true });
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color();

/* Collects shapes into one mesh with colors baked in, so a whole tree or creature part draws in one go. */
export class Mesher {
  constructor() { this.p = []; this.c = []; this.k = 0; }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, jit = .07) {
    const n = g.index ? g.toNonIndexed() : g, a = n.attributes.position; _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); _c.set(col);
    for (let i = 0; i < a.count; i++) { if (i % 3 === 0) this.j = 1 + (hash(this.k++, 7, 3) - .5) * 2 * jit; _v.fromBufferAttribute(a, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); this.c.push(_c.r * this.j, _c.g * this.j, _c.b * this.j); }
    return this;
  }
  box(col, w, h, d, x, y, z, rx, ry, rz) { return this.add(new T.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); }
  cyl(col, r0, r1, h, x, y, z, rx, ry, rz, n = 7) { return this.add(new T.CylinderGeometry(r1, r0, h, n), col, x, y, z, rx, ry, rz); } // r0 bottom, r1 top
  ball(col, r, x, y, z, sx = 1, sy = sx, sz = sx, d = 1, rx = 0) { return this.add(new T.IcosahedronGeometry(r, d), col, x, y, z, rx, 0, 0, sx, sy, sz); }
  blob(col, r, x, y, z, sy = 1, seed = 1, d = 0) { // a lumpy ball, for leaves and rocks
    const g = new T.IcosahedronGeometry(r, d), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const h = .82 + hash(Math.round(a.getX(i) * 40), Math.round(a.getY(i) * 40) * 7 + Math.round(a.getZ(i) * 40), seed) * .36; a.setXYZ(i, a.getX(i) * h, a.getY(i) * h, a.getZ(i) * h); }
    return this.add(g, col, x, y, z, 0, seed, 0, 1, sy, 1, .11);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  mesh(mat = MAT, shadow = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; }
}
const M = () => new Mesher();

// ---------- plants and stones
export function treeGeo(t) {
  const m = M();
  if (t === 0) { m.cyl(0x6b4d33, .42, .26, 3.2, 0, 1.5, 0).cyl(0x6b4d33, .16, .1, 1.6, .55, 3, .1, 0, 0, -.8, 5).cyl(0x6b4d33, .15, .09, 1.5, -.5, 3.1, -.2, .3, 0, .8, 5); [[0, 4.9, 0, 1.9], [1.35, 4.1, .4, 1.35], [-1.3, 4.2, -.3, 1.4], [.2, 4.2, -1.3, 1.25], [-.3, 4, 1.35, 1.3], [.3, 6.1, .2, 1.25]].forEach((b, i) => m.blob([0x5f8436, 0x55782f, 0x6b913e][i % 3], b[3], b[0], b[1], b[2], .82, i + 3)); }
  if (t === 1) { m.cyl(0x7d5236, .34, .19, 6.6, .1, 3.2, 0, 0, 0, .03).cyl(0x7d5236, .1, .06, 2, .7, 6.4, 0, 0, 0, -.9, 5).cyl(0x7d5236, .1, .06, 1.9, -.6, 6.3, .3, .3, 0, .9, 5); [[0, 7.7, 0, 2], [1.6, 7.3, .5, 1.5], [-1.6, 7.35, .2, 1.5], [.2, 7.3, -1.6, 1.4], [-.2, 7.25, 1.6, 1.4]].forEach((b, i) => m.blob([0x4c7038, 0x42652f][i % 2], b[3], b[0], b[1], b[2], .42, i + 9)); }
  if (t === 2) { m.cyl(0x6d5038, .2, .15, 1.2, 0, .5, 0); const v = [[.02, .8], [.62, 1.1], [.88, 2], [.92, 3], [.8, 4.4], [.56, 5.9], [.28, 7.2], [.02, 8.3]].map(p => new T.Vector2(p[0], p[1])), g = new T.LatheGeometry(v, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const h = .9 + hash(Math.round(a.getX(i) * 30), Math.round(a.getY(i) * 30), Math.round(a.getZ(i) * 30)) * .2; a.setX(i, a.getX(i) * h); a.setZ(i, a.getZ(i) * h); } m.add(g, 0x3f6236, 0, 0, 0, 0, 0, .015, 1, 1, 1, .13); }
  if (t === 3) { m.cyl(0x7c6a52, .4, .27, 1.3, 0, .55, 0, .08, 0, .12, 6).cyl(0x7c6a52, .22, .12, 1.4, .4, 1.6, 0, 0, 0, -.6, 5).cyl(0x7c6a52, .2, .1, 1.4, -.35, 1.6, .15, .2, 0, .6, 5); [[.9, 2.6, .1, 1.1], [-.8, 2.6, .3, 1.1], [0, 3.1, -.3, 1.2], [.1, 2.5, 1, .9], [0, 2.5, -1.1, .9]].forEach((b, i) => m.blob([0x92a37c, 0x82946c, 0x9dae88][i % 3], b[3], b[0], b[1], b[2], .72, i + 21)); }
  if (t === 4) { m.cyl(0x7a5a3a, .13, .07, 2.2, 0, 1, 0, 0, 0, .04, 5); [[0, 2.5, 0, .8], [.4, 2, .2, .55], [-.35, 2.05, -.2, .55]].forEach((b, i) => m.blob([0x7da045, 0x6f933c][i % 2], b[3], b[0], b[1], b[2], .95, i + 31)); }
  return m.geo();
}
export const stumpGeo = () => M().cyl(0x6b4d33, .4, .36, .4, 0, .15, 0).cyl(0xc9a878, .33, .33, .03, 0, .36, 0).geo();
export function rockGeo(k) { return M().blob(0x9a9184, .95, 0, .3, 0, .78, 40 + k, 1).blob(0x8b8377, .55, .7, .1, .3, .7, 44 + k, 0).geo(); }
export function nodeGeo(k) {
  const m = M();
  if (k === 'branch') m.cyl(0x8a6744, .035, .03, .95, 0, .05, 0, 0, .3, 1.57, 5).cyl(0x8a6744, .022, .014, .4, .2, .07, .12, .9, .3, 1.2, 4).cyl(0x7a5838, .03, .02, .7, -.05, .04, .2, 0, -.5, 1.57, 5);
  if (k === 'stone') m.blob(0xa39a8c, .17, 0, .08, 0, .7, 3).blob(0x8f877a, .12, .2, .06, .1, .7, 4).blob(0xb0a798, .09, -.14, .05, .13, .7, 5);
  if (k === 'flint') m.blob(0x3f4348, .14, 0, .08, 0, .8, 6).blob(0x596067, .1, .15, .06, .07, .8, 7).box(0xc9c3b4, .06, .02, .06, .02, .17, 0);
  if (k === 'berry') { m.blob(0x4f7a38, .42, 0, .32, 0, .8, 8).blob(0x5b8840, .3, .3, .24, .1, .8, 9).blob(0x466e31, .3, -.25, .22, .15, .8, 10); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .34 + (i % 3) * .06; m.ball(0xa3264a, .055, Math.cos(a) * r, .28 + (i % 4) * .1, Math.sin(a) * r, 1, 1, 1, 0); } }
  if (k === 'barley') for (let i = 0; i < 7; i++) { const a = i * 2.2, r = .1 + (i % 3) * .1, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .7 + (i % 3) * .1; m.cyl(0xc7a850, .013, .01, h, x, h / 2, z, .08 * (i % 2 ? 1 : -1), 0, .06, 3).cyl(0xe3c468, .04, .018, .22, x, h + .08, z, .2 * (i % 2 ? 1 : -1), 0, .15, 4); }
  if (k === 'flax') for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .06 + (i % 4) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + (i % 3) * .12; m.cyl(0x7f9a55, .012, .009, h, x, h / 2, z, 0, 0, .05, 3).ball(0x6d8fe0, .05, x, h + .03, z, 1, .6, 1, 0); }
  if (k === 'hive') m.blob(0xd9a33c, .24, 0, 0, 0, 1.3, 11, 1).cyl(0xc48d2c, .2, .1, .16, 0, -.3, 0).ball(0x3a2613, .06, .2, -.02, 0, .6, 1, 1, 0).box(0xf3c95c, .1, .14, .02, .1, .2, .2);
  if (k === 'rattle') m.cyl(0xb9852f, .03, .03, .5, 0, .06, 0, 0, .4, 1.57, 6).cyl(0xd9a544, .16, .16, .05, .28, .08, 0, 0, 0, 0, 10).cyl(0xd9a544, .13, .13, .05, .3, .15, 0, .2, 0, .1, 10);
  return m.geo();
}

// ---------- items you hold, drop, and see in the backpack. Handles run up the y axis with the grip at 0.
const ig = new Map();
export function itemGeo(id) {
  if (ig.has(id)) return ig.get(id); const m = M(), W = 0x8a6340, W2 = 0x6f4d30, S = 0x9a9287, F = 0x4a4f55, B = 0xd0963a, L = 0x8a5a34;
  const D = {
    axe: () => m.cyl(W, .03, .035, .72, 0, .2, 0, 0, 0, 0, 5).blob(S, .15, 0, .5, .08, 1, 3).box(S, .05, .2, .16, 0, .5, .14).box(L, .08, .1, .1, 0, .48, 0),
    hammer: () => m.cyl(W, .03, .035, .66, 0, .18, 0, 0, 0, 0, 5).box(S, .16, .17, .34, 0, .5, 0).box(L, .18, .06, .08, 0, .5, 0),
    club: () => m.cyl(W2, .035, .09, .9, 0, .3, 0, 0, 0, 0, 6).blob(W2, .12, 0, .74, 0, 1.3, 5).blob(W, .05, .1, .66, 0, 1, 6).blob(W, .05, -.08, .8, .05, 1, 7),
    torch: () => m.cyl(W, .028, .04, .7, 0, .2, 0, 0, 0, 0, 5).cyl(0x4a3826, .06, .07, .18, 0, .58, 0).blob(0xffb347, .09, 0, .73, 0, 1.4, 8).blob(0xffe08a, .05, 0, .8, 0, 1.5, 9),
    spear: () => m.cyl(W, .022, .024, 2, 0, .35, 0, 0, 0, 0, 5).add(new T.ConeGeometry(.055, .28, 4), F, 0, 1.48, 0, 0, .7, 0, 1, 1, .5).box(L, .06, .1, .06, 0, 1.32, 0),
    bow: () => { for (let i = -4; i <= 4; i++) { const a = i / 4; m.cyl(W, .02, .02, .19, 0, a * .66, -.2 * a * a + .02, a * .55, 0, 0, 5); } m.cyl(0xe8dfc8, .005, .005, 1.32, 0, 0, -.18, 0, 0, 0, 3).box(L, .05, .16, .05, 0, 0, .02); },
    arrow: () => m.cyl(W, .012, .012, .8, 0, 0, 0, 0, 0, 0, 4).add(new T.ConeGeometry(.03, .12, 4), F, 0, .45, 0).box(0xe6dcc4, .07, .14, .006, 0, -.33, 0).box(0xe6dcc4, .006, .14, .07, 0, -.33, 0),
    barrow: () => m.cyl(W, .012, .012, .8, 0, 0, 0, 0, 0, 0, 4).add(new T.ConeGeometry(.035, .16, 4), B, 0, .46, 0).box(B, .07, .14, .006, 0, -.33, 0).box(B, .006, .14, .07, 0, -.33, 0),
    shield: () => m.cyl(L, .42, .36, .07, 0, 0, 0, 1.57, 0, 0, 14).cyl(0xb9502f, .33, .29, .05, 0, 0, .05, 1.57, 0, 0, 14).cyl(0xe6dcc4, .17, .13, .05, 0, 0, .08, 1.57, 0, 0, 10).ball(0x241a14, .06, 0, 0, .11, 1, 1, .6, 0),
    armor: () => m.cyl(L, .24, .27, .5, 0, 0, 0, 0, 0, 0, 8).box(0x6d4526, .12, .1, .34, .2, .28, 0).box(0x6d4526, .12, .1, .34, -.2, .28, 0).box(B, .06, .06, .03, 0, .1, .26).box(0x6d4526, .5, .05, .5, 0, -.2, 0),
    cloak: () => m.add(new T.ConeGeometry(.36, .85, 7, 1, true), 0x5d5a58, 0, -.05, 0, 0, 0, 0, 1, 1, .6).blob(0x7a7674, .2, 0, .33, 0, .6, 4).box(0xd0963a, .06, .06, .04, 0, .3, .16),
    net: () => { for (let i = -3; i <= 3; i++) m.cyl(0xc9b98c, .008, .008, .7, i * .1, 0, 0, 0, 0, .75, 3).cyl(0xc9b98c, .008, .008, .7, i * .1, 0, 0, 0, 0, -.75, 3); for (let i = 0; i < 6; i++) m.ball(0x7b7265, .04, Math.cos(i) * .4, Math.sin(i) * .3, 0, 1, 1, 1, 0); },
    rattle: () => m.cyl(0xb9852f, .025, .025, .4, 0, .08, 0, 0, 0, 0, 6).cyl(B, .15, .15, .04, 0, .32, .04, 1.57, 0, 0, 10).cyl(B, .15, .15, .04, 0, .32, -.06, 1.57, 0, 0, 10),
    pick: () => m.cyl(W, .03, .035, .78, 0, .22, 0, 0, 0, 0, 5).add(new T.ConeGeometry(.07, .5, 6), 0xefe6cf, 0, .55, .28, 1.75, 0, 0).add(new T.ConeGeometry(.07, .3, 6), 0xefe6cf, 0, .57, -.16, -1.5, 0, 0).box(L, .1, .14, .12, 0, .55, 0),
    branch: () => m.cyl(W, .035, .025, .9, 0, 0, 0, .2, 0, .8, 5).cyl(W, .02, .012, .4, .15, .15, .05, .8, 0, .2, 4),
    stone: () => m.blob(S, .28, 0, 0, 0, .75, 3, 1), flint: () => m.blob(F, .24, 0, 0, 0, .8, 6).box(0x6d757d, .1, .2, .04, .06, .06, .16, 0, .4, .3),
    wood: () => m.cyl(W2, .13, .13, .75, 0, 0, 0, 1.57, 0, .5, 7).cyl(0xd1b080, .1, .1, .77, 0, 0, 0, 1.57, 0, .5, 7), resin: () => m.blob(0xe08a22, .2, 0, 0, 0, 1.2, 4, 1).blob(0xf5b851, .1, .08, .12, .08, 1, 5),
    leather: () => m.box(L, .52, .06, .42, 0, 0, 0, .3, .3, 0).box(0x9c6a40, .4, .06, .3, .03, .07, 0, .3, .5, 0), bone: () => m.cyl(0xeee4cc, .045, .045, .5, 0, 0, 0, 0, 0, .8, 5).ball(0xeee4cc, .08, .2, .2, 0, 1, 1, 1, 0).ball(0xeee4cc, .08, .14, .24, 0, 1, 1, 1, 0).ball(0xeee4cc, .08, -.2, -.2, 0, 1, 1, 1, 0).ball(0xeee4cc, .08, -.14, -.24, 0, 1, 1, 1, 0),
    fat: () => m.blob(0xf2e3c0, .24, 0, 0, 0, .7, 6, 1), meat: () => m.blob(0xb0413a, .25, 0, 0, 0, .7, 7, 1).cyl(0xeee4cc, .04, .04, .5, .1, .08, 0, 0, 0, 1.1, 5), gmeat: () => m.blob(0x7d4522, .25, 0, 0, 0, .7, 7, 1).cyl(0xeee4cc, .04, .04, .5, .1, .08, 0, 0, 0, 1.1, 5),
    flax: () => { for (let i = 0; i < 6; i++) m.cyl(0x9fb070, .015, .012, .7, (i - 2.5) * .06, 0, 0, 0, 0, (i - 2.5) * .12, 3).ball(0x6d8fe0, .055, (i - 2.5) * .12, .36, 0, 1, .7, 1, 0); m.box(0xc9b98c, .2, .06, .1, 0, -.12, 0); },
    barley: () => { for (let i = 0; i < 6; i++) m.cyl(0xc7a850, .014, .012, .7, (i - 2.5) * .05, 0, 0, 0, 0, (i - 2.5) * .13, 3).cyl(0xe3c468, .045, .02, .24, (i - 2.5) * .13, .4, 0, 0, 0, (2.5 - i) * .13, 4); m.box(0xb9502f, .18, .06, .1, 0, -.12, 0); },
    bfeather: () => m.cyl(B, .012, .006, .8, 0, 0, 0, 0, 0, .5, 4).box(B, .16, .56, .02, .02, .06, 0, 0, 0, .5).box(0xf0c265, .06, .5, .03, -.03, .08, 0, 0, 0, .5),
    hide: () => m.box(0x4a3326, .7, .07, .56, 0, 0, 0, .35, .3, 0).blob(0x33231a, .2, 0, .1, -.05, .6, 8).box(0x5d4231, .5, .07, .4, .05, .07, .05, .35, .5, 0), tusk: () => { for (let i = 0; i < 6; i++) m.cyl(0xf0e7d0, .085 - i * .012, .073 - i * .012, .16, Math.sin(i * .34) * .3 - .15, i * .12 - .28, 0, 0, 0, -i * .34, 6); },
    berries: () => { for (let i = 0; i < 9; i++) m.ball(i % 3 ? 0xa3264a : 0xc23a60, .09, Math.cos(i * 2.4) * .13, (i % 3) * .11 - .1, Math.sin(i * 2.4) * .13, 1, 1, 1, 1); m.box(0x5b8840, .2, .02, .1, .1, .22, 0, 0, 0, .3); },
    honey: () => m.cyl(0xb06a3a, .17, .2, .34, 0, 0, 0, 0, 0, 0, 9).cyl(0xf0b030, .17, .17, .05, 0, .18, 0, 0, 0, 0, 9).ball(0xf5c04a, .06, .15, .08, .1, .8, 1.6, .6, 0),
    bread: () => m.ball(0xb9793a, .27, 0, 0, 0, 1, .5, 1).box(0xe6c288, .34, .03, .04, 0, .13, 0, 0, .5, 0).box(0xe6c288, .34, .03, .04, 0, .13, 0, 0, -.9, 0), stew: () => m.cyl(0x8a4a2c, .15, .26, .2, 0, -.02, 0, 0, 0, 0, 10).cyl(0x9c5a28, .22, .22, .03, 0, .08, 0, 0, 0, 0, 10).ball(0x6d8a35, .05, .08, .11, .02, 1, 1, 1, 0).ball(0xb0413a, .07, -.06, .1, .05, 1, 1, 1, 0),
  };
  (D[id] || D.stone)(); const g = m.geo(); ig.set(id, g); return g;
}
export function itemMesh(id) { const m = new T.Mesh(itemGeo(id), MATD); m.castShadow = true; return m; }

// ---------- people
export function human(look = {}) {
  const skin = 0xc98f62, tun = (TUNICS[look.tunic] || TUNICS[0])[1], hair = (HAIRS[look.hair] || HAIRS[0])[1], st = look.style | 0, dark = new T.Color(tun).multiplyScalar(.72).getHex();
  const root = new T.Group(), hips = new T.Group(); hips.position.y = .93; root.add(hips); const G = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  hips.add(M().cyl(tun, .2, .24, .5, 0, .28, 0, 0, 0, 0, 8).cyl(tun, .3, .2, .42, 0, -.12, 0, 0, 0, 0, 9).cyl(dark, .305, .3, .05, 0, -.32, 0, 0, 0, 0, 9).cyl(0x6d4526, .215, .215, .06, 0, .06, 0, 0, 0, 0, 8).ball(tun, .13, .21, .48, 0, 1, .8, 1, 0).ball(tun, .13, -.21, .48, 0, 1, .8, 1, 0).box(dark, .1, .56, .03, .1, .3, .22, 0, 0, .35).cyl(skin, .07, .065, .12, 0, .57, 0).mesh());
  const head = G(hips, 0, .74, 0), hm = M().ball(skin, .165, 0, .04, 0, .95, 1.08, 1).box(skin, .05, .06, .05, 0, .02, .16).box(0x2a1c14, .035, .03, .02, .06, .06, .15).box(0x2a1c14, .035, .03, .02, -.06, .06, .15).ball(hair, .178, 0, .09, -.03, 1, .92, 1).box(dark, .3, .03, .3, 0, .13, -.01);
  if (st === 1) hm.ball(hair, .15, 0, -.06, -.11, 1, 1.5, .6); if (st === 2) hm.ball(hair, .11, 0, -.08, .09, 1, 1, .8).box(hair, .11, .02, .03, 0, -.02, .16); if (st === 3) hm.cyl(hair, .03, .06, .5, 0, -.18, -.18, .15, 0, 0, 6).ball(0xd0963a, .04, 0, -.42, -.21, 1, 1, 1, 0);
  head.add(hm.mesh());
  const arm = s => { const a = G(hips, s * .27, .47, 0); a.add(M().cyl(skin, .048, .062, .3, 0, -.14, 0, 0, 0, 0, 6).cyl(tun, .1, .075, .14, 0, -.03, 0, 0, 0, 0, 7).mesh()); const f = G(a, 0, -.29, 0); f.add(M().cyl(skin, .038, .048, .27, 0, -.13, 0, 0, 0, 0, 6).cyl(0x6d4526, .05, .052, .1, 0, -.18, 0, 0, 0, 0, 6).ball(skin, .055, 0, -.29, 0, 1, 1, 1, 0).mesh()); const h = G(f, 0, -.29, .02); return { a, f, h }; };
  const leg = s => { const a = G(hips, s * .1, -.05, 0); a.add(M().cyl(skin, .06, .085, .42, 0, -.22, 0, 0, 0, 0, 6).mesh()); const f = G(a, 0, -.43, 0); f.add(M().cyl(skin, .045, .062, .4, 0, -.2, 0, 0, 0, 0, 6).box(0x6d4526, .11, .05, .24, 0, -.42, .04).cyl(0x6d4526, .055, .06, .04, 0, -.24, 0, 0, 0, 0, 6).cyl(0x6d4526, .052, .055, .03, 0, -.32, 0, 0, 0, 0, 6).mesh()); return { a, f }; };
  const R = arm(-1), L = arm(1), RL = leg(-1), LL = leg(1);
  const armor = new T.Mesh(M().cyl(0x8a5a34, .225, .262, .44, 0, .3, 0, 0, 0, 0, 8).box(0x6d4526, .14, .07, .3, .2, .53, 0).box(0x6d4526, .14, .07, .3, -.2, .53, 0).ball(0xd0963a, .045, 0, .34, .25, 1, 1, .5, 0).geo(), MAT); armor.visible = false; armor.castShadow = true; hips.add(armor);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; const s = M().box(0x7a4e2c, .15, .26, .03, Math.sin(a) * .285, -.06, Math.cos(a) * .285, 0, a, 0).mesh(); armor.add(s); }
  const cape = G(hips, 0, .52, -.14); cape.add(M().add(new T.BoxGeometry(.56, .95, .04, 3, 4, 1), 0x5d5a58, 0, -.48, -.06, .08).blob(0x7d7976, .2, 0, .02, -.02, .55, 5).mesh()); cape.visible = false;
  return { root, hips, head, R, L, RL, LL, armor, cape, held: {}, ph: Math.random() * 6 };
}
export function setHeld(h, eq) { // put the right things in the right hands
  const put = (k, id, parent, x, y, z, rx, ry, rz) => { if (h.held[k + 'id'] === id) return; if (h.held[k]) h.held[k].removeFromParent(); h.held[k] = null; h.held[k + 'id'] = id; if (id) { const m = itemMesh(id); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); h.held[k] = m; } };
  const bow = eq.h === 'bow'; put('m', bow ? null : eq.h, h.R.h, 0, 0, 0, 1.45, 0, 0); put('b', bow ? 'bow' : null, h.L.h, 0, 0, .02, 1.57, 0, 0); put('o', eq.o && !bow ? eq.o : null, h.L.f, .09, -.16, 0, 0, 1.57, 0); h.armor.visible = !!eq.b; h.cape.visible = !!eq.c;
}
const S = Math.sin;
export function poseHuman(h, an, dt, sp, o = {}) { // an: what they are doing. o.sw 0..1 is how far through a swing they are
  h.ph += dt * (3.2 + sp * 1.55); const p = h.ph, k = 1 - Math.pow(.0005, dt), run = Math.min(1, sp / 6.5), w = Math.min(1, sp / 1.6); let t = { hy: .93, hx: 0, hz: 0, hr: 0, rx: 0, rz: -.1, rf: -.25, lx: 0, lz: .1, lf: -.25, a: 0, b: 0, af: 0, bf: 0, hd: 0, cp: .1 + run * .7 };
  t.a = S(p) * (.35 + run * .5) * w; t.b = -t.a; t.af = Math.max(0, -S(p + .6)) * (.5 + run * .9) * w; t.bf = Math.max(0, S(p + .6)) * (.5 + run * .9) * w; t.rx = -S(p) * (.3 + run * .6) * w; t.lx = S(p) * (.3 + run * .6) * w; t.rf = -.25 - run * .9 * w; t.lf = t.rf; t.hx = run * .16 * w; t.hy = .93 + Math.abs(S(p)) * .045 * w + S(p * .3) * .006;
  if (o.cr) { t.hy -= .3; t.hx += .5; t.a -= .75; t.b -= .75; t.af += 1.25; t.bf += 1.25; t.hd = -.4; }
  if (an === 'air') { t.a = -.5; t.b = .25; t.af = .9; t.bf = .6; t.rx = -.5; t.lx = -.4; t.rz = -.6; t.lz = .6; }
  if (an === 'swim') { t.hy = .55; t.hx = 1.15; t.a = S(p * 1.4) * .4; t.b = -t.a; t.af = t.bf = .3; t.rx = -2.2 + S(p) * .9; t.lx = -2.2 - S(p) * .9; t.hd = -.9; }
  if (an === 'sleep') { t.hy = .7; t.hx = -1.55; t.a = t.b = 0; t.rx = t.lx = 0; t.rf = t.lf = -.1; }
  if (an === 'sit') { t.hy = .42; t.a = t.b = -1.45; t.af = t.bf = 1.5; t.rx = t.lx = -.5; t.rf = t.lf = -.8; }
  if (an === 'dead') { t.hy = .2; t.hx = 1.5; t.a = .2; t.b = -.1; t.rz = -1; t.lz = 1; }
  if (an === 'roll') { t.hy = .55; t.hx = (o.swr || 0) * 6.28; t.a = t.b = -1.6; t.af = t.bf = 2; t.rx = t.lx = -1.2; t.rf = t.lf = -1.6; }
  if (o.eq && o.eq.h && an !== 'swim' && an !== 'roll') { t.rx = Math.min(t.rx * .5, 0) - .25; t.rf = -.75; }
  if (o.bl) { if (o.eq && o.eq.o) { t.lx = -1.15; t.lz = -.35; t.lf = -.9; } else { t.rx = -1.35; t.rf = -.9; t.rz = .5; t.hr = -.3; } }
  if (o.eq && o.eq.h === 'bow') { t.rx *= .5; if (o.dr > 0) { t.lx = -1.5 - (o.pt || 0); t.lz = -.12; t.lf = -.05; t.rx = -1.45 - (o.pt || 0); t.rz = .15; t.rf = -.6 - o.dr * 1.5; t.hr = .55; t.hd = 0; } }
  let fast = false;
  if (o.sw != null && an !== 'roll') { const s = o.sw, e = o.eq && o.eq.h; fast = true; const wind = Math.min(1, s / .32), hit = Math.max(0, Math.min(1, (s - .32) / .2)), back = Math.max(0, (s - .62) / .38);
    if (e === 'spear') { t.rx = -.5 + wind * .75 - hit * 2.1 + back * 1.3; t.rf = -1.5 + hit * 1.4 - back * .8; t.hr = -.4 * wind + hit * .85 - back * .45; t.hx += hit * .25 * (1 - back); }
    else { t.rx = -.4 - wind * 2.2 + hit * 2.9 - back * .7; t.rz = -.25 - wind * .35 + hit * .8 * (o.alt ? -1 : 1) * (1 - back); t.rf = -.9 + hit * .7; t.hr = -.45 * wind + hit * .9 - back * .45; t.hx += -wind * .1 + hit * .35 * (1 - back); } }
  const f = fast ? 1 - Math.pow(1e-7, dt) : k, L = (a, b, g = k) => a + (b - a) * g;
  h.hips.position.y = L(h.hips.position.y, t.hy, an === 'roll' ? 1 : k); h.hips.rotation.x = an === 'roll' ? t.hx : L(h.hips.rotation.x % 6.283, t.hx, f); h.hips.rotation.y = L(h.hips.rotation.y, t.hr, f); h.head.rotation.x = L(h.head.rotation.x, t.hd - (o.pt || 0) * .5, k); h.head.rotation.y = L(h.head.rotation.y, -t.hr * .8, k);
  h.R.a.rotation.x = L(h.R.a.rotation.x, t.rx, f); h.R.a.rotation.z = L(h.R.a.rotation.z, t.rz, f); h.R.f.rotation.x = L(h.R.f.rotation.x, t.rf, f); h.L.a.rotation.x = L(h.L.a.rotation.x, t.lx, k); h.L.a.rotation.z = L(h.L.a.rotation.z, t.lz, k); h.L.f.rotation.x = L(h.L.f.rotation.x, t.lf, k);
  h.RL.a.rotation.x = L(h.RL.a.rotation.x, t.a, k); h.LL.a.rotation.x = L(h.LL.a.rotation.x, t.b, k); h.RL.f.rotation.x = L(h.RL.f.rotation.x, t.af, k); h.LL.f.rotation.x = L(h.LL.f.rotation.x, t.bf, k); h.cape.rotation.x = L(h.cape.rotation.x, t.cp + S(p * .8) * .06, k);
  if (h.held.b) h.held.b.rotation.x = 1.57;
}
export function hermes() { // winged hat, winged sandals, and the staff with two snakes
  const h = human({ tunic: 5, hair: 2, style: 0 }), B = 0xd9a544; const wing = (p, x, y, z, s, r) => { const w = M(); for (let i = 0; i < 4; i++) w.box(0xf6f0e0, .05, .26 - i * .04, .02, x + s * (i * .04), y + .1 + i * .03, z - i * .05, -.5 - i * .15, 0, r); p.add(w.mesh()); };
  h.head.add(M().cyl(B, .26, .24, .03, 0, .15, 0, 0, 0, 0, 12).ball(B, .16, 0, .16, 0, 1, .8, 1).mesh()); wing(h.head, .2, .2, 0, 1, -.3); wing(h.head, -.2, .2, 0, -1, .3); wing(h.RL.f, -.06, -.4, -.05, -1, .4); wing(h.LL.f, .06, -.4, -.05, 1, -.4);
  const st = M().cyl(B, .018, .018, 1.3, 0, .3, 0, 0, 0, 0, 5).ball(B, .06, 0, .97, 0, 1, 1, 1, 0); for (let i = 0; i < 14; i++) { const a = i * .75; st.ball(0x7a9a4a, .035, S(a) * .09, .4 + i * .035, 0, 1, 1, 1, 0).ball(0x9a6a35, .035, -S(a) * .09, .4 + i * .035, 0, 1, 1, 1, 0); } h.R.h.add(st.mesh()); h.R.h.children[0].rotation.x = 1.45; return h;
}
export function artemis() {
  const h = human({ tunic: 5, hair: 2, style: 3 }); h.head.add(M().add(new T.TorusGeometry(.1, .018, 4, 10, 3.5), 0xeaf4ff, 0, .28, .02, 0, 0, -.17).mesh(GLOW, false)); setHeld(h, { h: 'bow' }); const g = new T.Mesh(new T.SphereGeometry(1.5, 16, 12), new T.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: .13, depthWrite: false, blending: T.AdditiveBlending })); g.position.y = 1; h.root.add(g); h.root.scale.setScalar(1.35); return h;
}

// ---------- four-legged creatures
function beast(o) {
  const root = new T.Group(), body = new T.Group(); body.position.y = o.h; root.add(body); const c = o.c, c2 = o.c2 || c, w = o.w, l = o.l, m = M();
  m.ball(c, 1, 0, 0, l * .22, w, w * 1.08, l * .36).ball(c, 1, 0, .02, -l * .2, w * .93, w * .98, l * .36).ball(c2, 1, 0, -w * .3, 0, w * .75, w * .7, l * .42); if (o.extraBody) o.extraBody(m); body.add(m.mesh());
  const head = new T.Group(); head.position.set(0, o.ny || w * .5, l * .48); body.add(head); const hm = M(); o.head(hm, head); head.add(hm.mesh());
  const legs = [], lh = o.h; for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const g = new T.Group(); g.position.set(x * w * .62, -w * .25, z * l * .3); const ll = lh - w * .25; g.add(M().cyl(c, o.lr * .8, o.lr * 1.5, ll * .55, 0, -ll * .24, 0, 0, 0, 0, 6).cyl(o.c3 || c2, o.lr * .75, o.lr * .8, ll * .5, 0, -ll * .7, 0, 0, 0, 0, 5).box(0x2a211b, o.lr * 2, ll * .08, o.lr * 2.6, 0, -ll * .96, o.lr * .4).mesh()); body.add(g); legs.push(g); }
  const tail = new T.Group(); tail.position.set(0, w * .4, -l * .52); const tm = M(); o.tail(tm); tail.add(tm.mesh()); body.add(tail);
  return { root, body, head, legs, tail, h0: o.h, ph: Math.random() * 6, hy: head.position.y };
}
const eyes = (m, x, y, z, r, c = 0x1a120e) => m.ball(c, r, x, y, z, 1, 1, 1, 0).ball(c, r, -x, y, z, 1, 1, 1, 0);
function deer(gold) {
  const c = gold ? 0xf0e2bd : 0xa9743f, c2 = gold ? 0xfff6de : 0xd9b98a, h = 1; const b = beast({ c, c2, c3: gold ? 0xe0b04a : 0x7c5430, h, w: .27, l: 1.15, lr: .045, ny: .3,
    head: m => { m.cyl(c, .13, .085, .5, 0, .16, .1, .5, 0, 0, 7).ball(c, .13, 0, .46, .24, .85, .85, 1.2).ball(c2, .08, 0, .41, .4, .85, .8, 1.2).ball(0x241a14, .03, 0, .43, .49, 1, 1, 1, 0).box(c2, .06, .17, .03, .15, .55, .16, 0, 0, -.9).box(c2, .06, .17, .03, -.15, .55, .16, 0, 0, .9); eyes(m, .1, .49, .3, .025);
      if (!gold) for (const s of [1, -1]) m.cyl(0x8a6a48, .025, .015, .4, s * .14, .75, .14, -.2, 0, -s * .45, 5).cyl(0x8a6a48, .016, .008, .22, s * .27, .84, .22, .8, 0, -s * .3, 4); }, tail: m => m.ball(gold ? 0xffffff : 0xf0e2c8, .08, 0, -.04, 0, .8, 1.3, .6, 0),
    extraBody: m => { if (!gold) for (let i = 0; i < 8; i++) m.ball(0xe6cfa0, .028, (i % 2 ? 1 : -1) * .21, .14 - (i % 3) * .04, -.4 + i * .1, 1, 1, 1, 0); } });
  if (gold) { const a = M(); for (const s of [1, -1]) { a.cyl(0xffcf4d, .035, .02, .62, s * .19, .87, .12, -.25, 0, -s * .5, 6).cyl(0xffcf4d, .022, .01, .34, s * .32, .92, .26, .9, 0, -s * .2, 5).cyl(0xffdf7a, .022, .01, .36, s * .4, 1.12, .1, .2, 0, s * .3, 5).cyl(0xffcf4d, .02, .008, .26, s * .25, 1.12, -.02, -.8, 0, -s * .1, 5); } b.head.add(a.mesh(GLOW, false)); b.body.children[0].material = b.body.children[0].material.clone(); b.body.children[0].material.emissive.set(0x4a3510); b.gold = 1; }
  return b;
}
function boar(big) {
  const c = big ? 0x4a342a : 0x5e4634, c2 = big ? 0x34241c : 0x45332a; return beast({ c, c2, h: .62, w: .33, l: 1.2, lr: .055, ny: .06,
    head: m => { m.ball(c, .27, 0, .02, .12, .88, .95, 1.1).cyl(c2, .17, .1, .36, 0, -.05, .42, 1.57, 0, 0, 8).cyl(0x8d6656, .1, .1, .04, 0, -.05, .61, 1.57, 0, 0, 8).box(c2, .1, .15, .03, .17, .26, .06, 0, 0, -.4).box(c2, .1, .15, .03, -.17, .26, .06, 0, 0, .4); eyes(m, .14, .1, .3, .03, big ? 0xff5a2a : 0x1a120e); const k = big ? 1.7 : 1; for (const s of [1, -1]) m.cyl(0xf0e7d0, .032 * k, .02 * k, .16 * k, s * .11, -.04 + .03 * k, .48, -.2, 0, -s * .7, 5).cyl(0xf0e7d0, .02 * k, .004, .14 * k, s * (.12 + .06 * k), .03 + .1 * k, .47, -.2, 0, s * .15, 5); },
    tail: m => m.cyl(c2, .025, .012, .26, 0, -.1, -.03, .3, 0, 0, 4), extraBody: m => { for (let i = 0; i < (big ? 13 : 8); i++) { const z = .5 - i * (big ? .082 : .12); m.add(new T.ConeGeometry(.045, big ? .3 : .16, 4), big ? 0x1d1410 : 0x35271f, (i % 2 ? .02 : -.02), .36 + (big ? .06 : 0) - Math.abs(z) * .08, z, -.5); if (big) for (const s of [1, -1]) m.add(new T.ConeGeometry(.035, .22, 4), 0x241913, s * .14, .33, z, -.5, 0, -s * .5); } } });
}
function wolf(king) {
  const c = king ? 0x3b3a40 : 0x77716a, c2 = king ? 0x57545a : 0xa39c92; return beast({ c, c2, h: .72, w: .24, l: 1.15, lr: .045, ny: .2,
    head: m => { m.cyl(c, .19, .15, .34, 0, .02, .02, .9, 0, 0, 7).ball(c, .17, 0, .16, .2, .95, .9, 1.1).cyl(c2, .1, .06, .27, 0, .1, .43, 1.57, 0, 0, 7).ball(0x1a120e, .035, 0, .13, .57, 1, 1, 1, 0).add(new T.ConeGeometry(.065, .17, 4), c, .1, .36, .14, 0, .7, -.12).add(new T.ConeGeometry(.065, .17, 4), c, -.1, .36, .14, 0, .7, .12); eyes(m, .08, .2, .34, .026, king ? 0xffd24a : 0xe8c33a); m.box(0xf0e7d0, .1, .03, .12, 0, .035, .44);
      if (king) { m.cyl(0xd9a544, .15, .16, .05, 0, .33, .16, .1, 0, 0, 9); for (let i = 0; i < 7; i++) m.add(new T.ConeGeometry(.03, .11, 4), 0xd9a544, S(i * .9) * .15, .39, .16 + Math.cos(i * .9) * .15); } }, tail: m => m.ball(c, .1, 0, -.08, -.18, .8, .8, 2.6, 1, .5), extraBody: m => { m.blob(c, .27, 0, .07, .36, .95, 6); if (king) m.box(0x5b1f2c, .5, .05, .7, 0, .25, -.02).box(0x5b1f2c, .04, .34, .66, .26, .07, -.06).box(0x5b1f2c, .04, .3, .5, -.26, .09, 0).box(0xd9a544, .52, .055, .05, 0, .252, .32); } });
}
function kobalos() { // small, big-eared, and very pleased with itself
  const root = new T.Group(), body = new T.Group(); body.position.y = .42; root.add(body); const c = 0x8a9a4e, c2 = 0x6f7d3c;
  body.add(M().ball(c, .2, 0, .12, 0, 1, 1.15, .85).ball(c2, .16, 0, .06, .07, .9, .9, .8).cyl(0x6b4a30, .2, .16, .16, 0, -.06, 0, 0, 0, 0, 7).mesh()); const head = new T.Group(); head.position.set(0, .36, .03); head.add(M().ball(c, .19, 0, .08, 0, 1.05, .95, 1).box(c, .04, .3, .1, .27, .16, -.02, 0, .3, -1.1).box(c, .04, .3, .1, -.27, .16, -.02, 0, -.3, 1.1).ball(c2, .05, 0, .05, .19, 1, 1, 1.4, 0).ball(0xffe27a, .05, .08, .12, .15, 1, 1, 1, 0).ball(0xffe27a, .05, -.08, .12, .15, 1, 1, 1, 0).ball(0x1a120e, .025, .08, .12, .195, 1, 1, 1, 0).ball(0x1a120e, .025, -.08, .12, .195, 1, 1, 1, 0).box(0x2a1c14, .13, .02, .03, 0, -.02, .17).add(new T.ConeGeometry(.16, .3, 7), 0xb9502f, 0, .32, -.03, -.25).mesh()); body.add(head);
  const legs = []; for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .09, -.05, 0); g.add(M().cyl(c2, .04, .055, .34, 0, -.17, 0, 0, 0, 0, 5).box(c2, .09, .05, .18, 0, -.34, .04).mesh()); body.add(g); legs.push(g); } const arms = []; for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .2, .22, 0); g.add(M().cyl(c, .035, .045, .32, 0, -.15, 0, 0, 0, 0, 5).ball(c2, .05, 0, -.33, 0, 1, 1, 1, 0).mesh()); body.add(g); arms.push(g); }
  return { root, body, head, legs: [legs[0], legs[1], arms[0], arms[1]], arms, tail: null, h0: .42, ph: Math.random() * 6, imp: 1, hy: .36 };
}
function bird() {
  const root = new T.Group(), body = new T.Group(); body.position.y = .55; root.add(body); const B = 0xc98f35, D = 0x6e4c22; body.add(M().ball(0x57432c, .24, 0, 0, 0, .9, .9, 1.5).ball(D, .17, 0, -.05, .1, .9, .9, 1.3).box(B, .26, .03, .42, 0, .03, -.5, .15).box(B, .1, .03, .5, .1, .03, -.52, .15, -.2).box(B, .1, .03, .5, -.1, .03, -.52, .15, .2).cyl(D, .02, .02, .5, .09, -.36, .02, 0, 0, 0, 4).cyl(D, .02, .02, .5, -.09, -.36, .02, 0, 0, 0, 4).mesh());
  const head = new T.Group(); head.position.set(0, .16, .34); head.add(M().cyl(0x57432c, .09, .065, .3, 0, .08, 0, .5, 0, 0, 6).ball(0x57432c, .1, 0, .25, .1, .9, .9, 1.1).add(new T.ConeGeometry(.045, .34, 5), 0xe0a83e, 0, .23, .32, 1.62).ball(0xff5a2a, .024, .07, .28, .16, 1, 1, 1, 0).ball(0xff5a2a, .024, -.07, .28, .16, 1, 1, 1, 0).mesh()); body.add(head);
  const wings = []; for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .17, .1, .05); const m = M(); for (let i = 0; i < 6; i++) m.box(i % 2 ? B : 0xe3b050, .17, .02, .5 - i * .045, s * (.12 + i * .16), 0, -.12 + i * .015, 0, s * -.05 * i, 0); m.box(D, 1, .04, .1, s * .5, .01, .12, 0, s * -.08, 0); g.add(m.mesh()); body.add(g); wings.push(g); }
  return { root, body, head, legs: [], wings, tail: null, h0: .55, ph: Math.random() * 6, hy: .16 };
}
export function mob(k) { const b = k === 'deer' ? deer(0) : k === 'hind' ? deer(1) : k === 'boar' ? boar(0) : k === 'boss' ? boar(1) : k === 'wolf' ? wolf(0) : k === 'lycaon' ? wolf(1) : k === 'kobalos' ? kobalos() : bird(); if (k === 'boss') b.root.scale.setScalar(3.3); if (k === 'lycaon') b.root.scale.setScalar(1.75); if (k === 'hind') b.root.scale.setScalar(1.18); b.k = k; return b; }
export const AN = { idle: 0, walk: 1, run: 2, wind: 3, hit: 4, stun: 5, dead: 6, fly: 7, breath: 8, net: 9, gloat: 10, graze: 11 };
export function poseMob(b, an, dt, sp, since) {
  const big = b.k === 'boss' ? .42 : 1; b.ph += dt * (2 + sp * (b.k === 'boss' ? .75 : 1.7)); const p = b.ph, k = 1 - Math.pow(.001, dt), w = Math.min(1, sp / 1.2), run = Math.min(1, sp / 6), L = (a, c) => a + (c - a) * k; let by = b.h0, bx = 0, bz = 0, hx = 0, hy = 0, am = (.35 + run * .55) * w;
  if (b.wings) { const fly = an === AN.fly || an === AN.hit || an === AN.wind; const f = fly ? S(p * 2.2) * .75 : 1.25; b.wings[0].rotation.z = L(b.wings[0].rotation.z, fly ? f : -1.2); b.wings[1].rotation.z = L(b.wings[1].rotation.z, fly ? -f : 1.2); if (fly && dt) { b.wings[0].rotation.z = f; b.wings[1].rotation.z = -f; } if (an === AN.wind) bx = -.6; if (an === AN.dead) { bz = 2.6; by = .2; } }
  else if (b.imp) { b.legs[0].rotation.x = S(p * 1.5) * am * 1.3; b.legs[1].rotation.x = -S(p * 1.5) * am * 1.3; b.arms[0].rotation.x = L(b.arms[0].rotation.x, an === AN.hit ? -2.4 : an === AN.gloat ? -2.6 + S(p * 5) * .5 : -S(p * 1.5) * am); b.arms[1].rotation.x = L(b.arms[1].rotation.x, an === AN.wind || an === AN.hit ? -2.2 : an === AN.gloat ? -2.6 - S(p * 5) * .5 : S(p * 1.5) * am); by += Math.abs(S(p * 1.5)) * .07 * w + (an === AN.gloat ? Math.abs(S(p * 4)) * .14 : 0); if (an === AN.stun) bz = S(p * 6) * .3; if (an === AN.dead) { bx = -1.5; by = .15; } }
  else { const g = run > .6 ? [0, .5, 2.8, 3.3] : [0, 3.14, 3.14, 0]; b.legs.forEach((l, i) => { l.rotation.x = L(l.rotation.x, an === AN.dead ? .3 : S(p * 1.25 + g[i]) * am); }); by += run > .6 ? Math.abs(S(p * 1.25)) * .1 * w * big : 0; bx = run > .6 ? S(p * 1.25) * .07 * w : 0;
    if (an === AN.graze) { hx = 1; hy = -.18; } if (an === AN.wind) { hx = .45; hy = -.1; bx = .1; if (b.k === 'boss') { b.legs[0].rotation.x = S(p * 9) * .7; bx = .06 + S(p * 9) * .02; } } if (an === AN.hit) { hx = -.5; bx = -.12; } if (an === AN.stun) { hx = .5 + S(p * 5) * .15; bz = S(p * 3) * .09; by -= .1; } if (an === AN.breath) { hx = -.12 + S(p * 4) * .06; } if (an === AN.dead) { bz = 1.5; by = b.h0 * .42; } if (an === AN.net) { hx = .25; by -= .04; } if (b.tail) b.tail.rotation.y = S(p * .9) * .3; }
  b.body.position.y = L(b.body.position.y, by); b.body.rotation.x = L(b.body.rotation.x, bx); b.body.rotation.z = L(b.body.rotation.z, bz); b.head.rotation.x = L(b.head.rotation.x, hx); b.head.position.y = L(b.head.position.y, b.hy + hy);
}

// ---------- buildings
const PL = 0xeae0c8, WD = 0x7d5a3c, WD2 = 0x65472f, TR = 0xb85a36, TR2 = 0xa54c2c;
function pg(k) {
  const m = M();
  if (k === 'floor') { for (let i = 0; i < 5; i++) m.box(i % 2 ? 0x9a7550 : 0x8d6a47, .39, .09, 2, -.8 + i * .4, -.045, 0); m.box(WD2, 2, .08, .14, 0, -.12, .8).box(WD2, 2, .08, .14, 0, -.12, -.8); }
  const frame = (h) => { m.box(WD, .12, h, .2, -.94, h / 2, 0).box(WD, .12, h, .2, .94, h / 2, 0).box(WD, 1.9, .12, .2, 0, h - .06, 0).box(WD2, 1.9, .1, .2, 0, .05, 0); };
  if (k === 'wall') { m.box(PL, 1.86, 1.86, .13, 0, 1, 0); frame(2); m.box(TR, 1.76, .1, .15, 0, .42, 0); }
  if (k === 'half') { m.box(PL, 1.86, .86, .13, 0, .5, 0); frame(1); }
  if (k === 'window') { m.box(PL, 1.86, .84, .13, 0, .46, 0).box(PL, 1.86, .34, .13, 0, 1.8, 0).box(PL, .4, .8, .13, -.75, 1.24, 0).box(PL, .4, .8, .13, .75, 1.24, 0); frame(2); m.box(TR, 1.76, .1, .15, 0, .42, 0).box(WD, 1.2, .07, .22, 0, .89, 0).box(WD, 1.2, .07, .2, 0, 1.62, 0).box(WD, .05, .72, .08, 0, 1.25, 0).box(WD, 1.1, .05, .08, 0, 1.25, 0); }
  if (k === 'door') { m.box(PL, .3, 1.86, .13, -.76, 1, 0).box(PL, .3, 1.86, .13, .76, 1, 0); m.box(WD, .1, 1.86, .22, -.62, .93, 0).box(WD, .1, 1.86, .22, .62, .93, 0).box(WD, .12, 2, .2, -.94, 1, 0).box(WD, .12, 2, .2, .94, 1, 0).box(WD, 2, .14, .22, 0, 1.93, 0); }
  if (k === 'leaf') { for (let i = 0; i < 4; i++) m.box(i % 2 ? 0x2f6f7f : 0x296373, .29, 1.82, .07, .15 + i * .29, .93, 0); m.box(WD2, 1.1, .1, .1, .58, .4, 0).box(WD2, 1.1, .1, .1, .58, 1.45, 0).ball(0xd9a544, .05, 1.02, .95, .06, 1, 1, 1, 0).ball(0xd9a544, .05, 1.02, .95, -.06, 1, 1, 1, 0); }
  if (k === 'gable') { const g = new T.BufferGeometry(), v = [], q = (a, b, c) => v.push(...a, ...b, ...c), z = .065; q([-1, 0, z], [1, 0, z], [1, 1, z]); q([-1, 0, -z], [1, 1, -z], [1, 0, -z]); q([1, 0, z], [1, 0, -z], [1, 1, -z]); q([1, 0, z], [1, 1, -z], [1, 1, z]); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); m.add(g, PL).box(WD, 2.2, .1, .2, 0, .47, 0, 0, 0, .4636).box(WD2, 1.95, .1, .2, 0, .05, 0); }
  if (k === 'roof') { const a = Math.atan(.5); m.box(WD2, 2, .06, 2.24, 0, .47, 0, -a, 0, 0); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const t = -.92 + r * .46; m.cyl(i % 2 ? TR : TR2, .16, .14, .5, -.83 + i * .333, .55 + t * .5, t, 1.57 - a, 0, 0, 5); } }
  if (k === 'stairs') { for (let i = 0; i < 7; i++) m.box(i % 2 ? 0x9a7550 : 0x8d6a47, 1.8, .09, .34, 0, .24 + i * .28, -.86 + i * .286); m.box(WD, .1, 2.7, .16, .88, .95, 0, .785 - 1.5708 + .785 * 2, 0, 0).box(WD, .1, 2.7, .16, -.88, .95, 0, .785, 0, 0); }
  if (k === 'column') { m.cyl(TR, .24, .24, .12, 0, .06, 0, 0, 0, 0, 10).cyl(PL, .19, .16, 1.68, 0, .94, 0, 0, 0, 0, 10).cyl(TR, .165, .165, .06, 0, 1.72, 0, 0, 0, 0, 10).cyl(PL, .17, .25, .1, 0, 1.82, 0, 0, 0, 0, 10).box(PL, .5, .13, .5, 0, 1.935, 0); }
  if (k === 'fence') { for (let i = 0; i < 3; i++) m.cyl(WD, .06, .05, 1.1, -.9 + i * .9, .5, 0, 0, 0, 0, 5); m.box(0x9a7550, 2, .1, .05, 0, .35, .05).box(0x9a7550, 2, .1, .05, 0, .8, .05, 0, 0, .03); }
  if (k === 'bench') { m.box(0x9a7550, 1.9, .1, .86, 0, .82, 0).box(WD, .12, .78, .12, .85, .39, .33).box(WD, .12, .78, .12, -.85, .39, .33).box(WD, .12, .78, .12, .85, .39, -.33).box(WD, .12, .78, .12, -.85, .39, -.33).box(WD2, 1.7, .08, .6, 0, .22, 0).cyl(WD2, .1, .1, .6, -.4, .97, .1, 1.57, 0, .6, 7).box(0x9a9287, .16, .12, .28, .5, .93, 0).cyl(WD, .025, .025, .5, .5, .92, .3, 1.57, 0, .3, 5).box(0x8a5a34, .3, .04, .3, 0, .89, -.2, 0, .4, 0); }
  if (k === 'hearth') { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; m.blob(i % 2 ? 0x9a9184 : 0x857d71, .2, S(a) * .56, .1, Math.cos(a) * .56, .85, 50 + i); } m.cyl(0x3a2f28, .5, .5, .06, 0, .03, 0, 0, 0, 0, 10).cyl(WD2, .07, .07, .85, 0, .16, 0, 1.4, 0, .5, 6).cyl(WD2, .07, .07, .85, 0, .16, 0, 1.4, 0, -.7, 6).cyl(0x5a3a24, .06, .06, .7, 0, .22, 0, 1.3, 0, 1.6, 6).box(WD, .06, 1.1, .06, -.75, .55, 0).box(WD, .06, 1.1, .06, .75, .55, 0).cyl(WD, .03, .03, 1.6, 0, 1.06, 0, 0, 0, 1.57, 5).cyl(0x4a2c1e, .12, .2, .24, 0, .74, 0, 0, 0, 0, 9).cyl(0x2a211b, .01, .01, .24, 0, .95, 0, 0, 0, 0, 3); }
  if (k === 'bed') m.box(WD, 1.1, .22, 2, 0, .2, 0).box(0xe6dcc4, 1, .16, 1.9, 0, .38, 0).box(0x2f6f8f, 1.04, .1, 1.25, 0, .46, .33).box(TR, 1.05, .11, .14, 0, .462, -.2).box(0xf6f0e0, .7, .15, .36, 0, .5, -.72).box(WD2, 1.14, .75, .1, 0, .4, -1).box(WD2, 1.14, .45, .1, 0, .28, 1);
  if (k === 'chest') m.box(0x8d6a47, 1.15, .44, .7, 0, .24, 0).cyl(0x9a7550, .36, .36, 1.15, 0, .46, 0, 0, 0, 1.57, 9).box(0xc98f35, 1.17, .06, .72, 0, .45, 0).box(0xc98f35, .16, .2, .06, 0, .42, .37).box(WD2, .1, .62, .74, .45, .32, 0).box(WD2, .1, .62, .74, -.45, .32, 0);
  if (k === 'lamp') m.cyl(WD, .06, .05, 1.35, 0, .67, 0, 0, 0, 0, 6).blob(0x9a9184, .14, .08, .05, 0, .7, 61).blob(0x857d71, .13, -.08, .05, .06, .7, 62).cyl(0xb9852f, .06, .14, .18, 0, 1.42, 0, 0, 0, 0, 8).cyl(0x3a2f28, .1, .1, .04, 0, 1.5, 0, 0, 0, 0, 8);
  if (k === 'table') m.box(0x9a7550, 1.8, .09, 1, 0, .76, 0).box(WD, .12, .72, .8, .7, .36, 0).box(WD, .12, .72, .8, -.7, .36, 0).cyl(TR, .07, .11, .2, .3, .9, .1, 0, 0, 0, 8).cyl(0x2f6f8f, .16, .2, .04, -.25, .82, -.05, 0, 0, 0, 10);
  if (k === 'stool') m.cyl(0x9a7550, .25, .25, .07, 0, .46, 0, 0, 0, 0, 9).cyl(WD, .03, .03, .46, .13, .22, .13, .15, 0, -.15, 5).cyl(WD, .03, .03, .46, -.13, .22, .13, .15, 0, .15, 5).cyl(WD, .03, .03, .46, 0, .22, -.17, -.2, 0, 0, 5);
  if (k === 'rug') m.box(0xa9743f, 1.3, .03, 1.7, 0, .02, 0).box(0xd9b98a, .8, .035, 1.2, 0, .022, 0).box(0xa9743f, .3, .03, .4, .7, .02, .8, 0, .7, 0).box(0xa9743f, .3, .03, .4, -.7, .02, .8, 0, -.7, 0).box(0xa9743f, .3, .03, .4, .7, .02, -.8, 0, -.7, 0).box(0xa9743f, .3, .03, .4, -.7, .02, -.8, 0, .7, 0);
  if (k === 'banner') { m.cyl(WD, .03, .03, 2.1, 0, 1.05, 0, 0, 0, 0, 5).cyl(WD, .025, .025, .9, 0, 2, .02, 0, 0, 1.57, 5).box(TR, .76, 1.2, .02, 0, 1.38, .04).box(0x241a14, .78, .1, .024, 0, 1.86, .04).box(0x241a14, .78, .1, .024, 0, .86, .04); for (let i = 0; i < 4; i++) m.box(0xe6dcc4, .09, .03, .03, -.27 + i * .18, 1.86, .045); m.ball(0x241a14, .13, 0, 1.4, .05, 1, 1.4, .2).box(0xe6dcc4, .1, .02, .03, 0, 1.45, .07); }
  if (k === 'jar') m.cyl(TR, .1, .24, .32, 0, .16, 0, 0, 0, 0, 10).cyl(0x241a14, .245, .24, .1, 0, .37, 0, 0, 0, 0, 10).cyl(TR, .24, .1, .22, 0, .53, 0, 0, 0, 0, 10).cyl(0x241a14, .09, .14, .14, 0, .7, 0, 0, 0, 0, 10).cyl(0x241a14, .02, .02, .28, .19, .62, 0, 0, 0, .35, 4).cyl(0x241a14, .02, .02, .28, -.19, .62, 0, 0, 0, -.35, 4);
  if (k === 'level') m.cyl(0xc9b98c, 2, 2, .05, 0, .02, 0, 0, 0, 0, 16);
  if (k === 'raft') { for (let i = 0; i < 7; i++) m.cyl(i % 2 ? 0x8d6a47 : 0x7d5a3c, .23, .22, 4.8, -1.35 + i * .45, 0, 0, 1.57, 0, 0, 7); m.box(WD2, 3.1, .12, .16, 0, .24, 1.7).box(WD2, 3.1, .12, .16, 0, .24, -1.7).box(WD2, 3.1, .12, .16, 0, .24, .1).cyl(WD, .09, .06, 4, 0, 2.1, .3, 0, 0, 0, 7).cyl(WD, .05, .05, 2.8, 0, 3.7, .36, 0, 0, 1.57, 6).cyl(WD, .05, .05, 2.6, 0, 1.4, .36, 0, 0, 1.57, 6).cyl(WD, .05, .04, 2, .4, .7, -2.3, .7, 0, 0, 5); const g = new T.BoxGeometry(2.5, 2.25, .04, 5, 5, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + (1 - (a.getX(i) / 1.25) ** 2) * (1 - (a.getY(i) / 1.2) ** 2) * .45); m.add(g, 0x6b4a36, 0, 2.55, .42).ball(0xe6dcc4, .3, 0, 2.6, .88, 1, 1, .12); }
  return m.geo();
}
const pgs = new Map(); export const pieceGeo = k => { if (!pgs.has(k)) pgs.set(k, pg(k)); return pgs.get(k); };

// ---------- landmarks
export function temple(cols) {
  const m = M(), W = 0xe9e2d2, W2 = 0xd8cfbb; for (let gx = -1; gx <= 1; gx += 2) for (let i = 0; i < 1; i++); m.box(W2, 15.2, .3, 21.2, 0, .15, 0).box(W, 14, .3, 20, 0, .45, 0);
  for (const [x, z, h] of cols) { const y = .6; m.cyl(W, .5, h > 4.5 ? .4 : .48, h, x, y + h / 2, z, 0, x + z, 0, 10); if (h > 4.5) m.cyl(W, .42, .62, .28, x, y + h + .1, z, 0, 0, 0, 10).box(W, 1.3, .28, 1.3, x, y + h + .36, z); else { m.cyl(W2, .46, .42, 1.7, x * 1.35, y - .1, z * 1.14 + .8, 1.57, x, .4, 10); } }
  m.box(W, 7, .7, 1.1, -1.9, 6.45, -8.6).box(TR, 7.1, .16, 1.2, -1.9, 6.75, -8.6).box(W, 1.1, .7, 8, -5.5, 6.45, -2.5).box(TR, 1.2, .16, 8.1, -5.5, 6.75, -2.5).box(W2, 3.4, .7, 1, 5, .95, 6.4, .1, .6, .24);
  // the goddess at the back, bow in hand, with a deer beside her
  m.box(W2, 1.9, .9, 1.5, 0, 1, -6.2).cyl(W, .52, .34, 1.9, 0, 2.3, -6.2, 0, 0, 0, 9).cyl(W, .34, .4, .9, 0, 3.6, -6.2, 0, 0, 0, 9).ball(W, .28, 0, 4.4, -6.2, .9, 1.1, 1).ball(W2, .2, 0, 4.6, -6.4, 1, 1, 1).cyl(W, .1, .08, 1.1, .62, 3.6, -5.95, .7, 0, .5, 6).cyl(W, .1, .08, 1, -.6, 3.5, -6.1, .2, 0, -.4, 6).add(new T.TorusGeometry(.95, .05, 5, 14, 2.6), 0xd9a544, .95, 3.4, -5.6, 0, 1.57, -1.3 + .3).add(new T.TorusGeometry(.17, .03, 4, 10, 3.4), 0xd9a544, 0, 4.78, -6.15, 0, 0, -.13).ball(W2, .3, -1, 1.9, -5.9, .7, .8, 1.4).cyl(W2, .1, .08, .6, -1, 2.3, -5.5, .4, 0, 0, 6).ball(W2, .14, -1, 2.6, -5.35, .8, .8, 1.3);
  m.box(W, 1.8, .9, 1, 0, 1.05, -1.5).box(W2, 2, .14, 1.2, 0, 1.55, -1.5).cyl(0xd9a544, .1, .3, .16, 0, 1.7, -1.5, 0, 0, 0, 10); return m.mesh();
}
export function altar() { const W = 0xd8cfbb; return M().box(W, 4.4, .3, 3.2, 0, .15, 0).box(0xe3dac6, 2.6, .95, 1.5, 0, .78, 0).box(W, 3, .16, 1.8, 0, 1.32, 0).ball(0xe3dac6, .22, 1.35, 1.5, 0, 1, 1, 3.6, 1).ball(0xe3dac6, .22, -1.35, 1.5, 0, 1, 1, 3.6, 1).cyl(0x3a2f28, .55, .55, .05, 0, 1.42, 0, 0, 0, 0, 10).box(TR, 2.62, .1, 1.52, 0, 1.05, 0).mesh(); }
export function standing(i) { return M().add(new T.CylinderGeometry(.62, .95, 4.6 + (i % 3) * .5, 6, 3), 0x8b8579, 0, 2, 0, (i % 2 ? .05 : -.04), i, .04, 1, 1, .72, .1).blob(0x7d9155, .5, .5, .12, .3, .35, i + 70).geo(); }
export function herm() { const W = 0xd8cfbb; return M().box(0xb3a98f, .8, .16, .8, 0, .08, 0).box(W, .42, 1.5, .36, 0, .85, 0).box(W, .8, .13, .13, 0, 1.32, 0).ball(W, .2, 0, 1.8, 0, .95, 1.15, 1).ball(0xc4b99e, .21, 0, 1.87, -.04, 1, 1, 1, 0).ball(0xc4b99e, .13, 0, 1.68, .09, 1, 1.2, .8, 0).box(0x5a5040, .04, .03, .02, .07, 1.84, .18).box(0x5a5040, .04, .03, .02, -.07, 1.84, .18).box(TR, .44, .07, .38, 0, .5, 0).mesh(); }
export function grave() { return M().box(0xcfc6b0, .62, .95, .16, 0, .48, 0, -.05).add(new T.CylinderGeometry(.31, .31, .16, 10, 1, false, 0, 3.1416), 0xcfc6b0, 0, .95, .02, 1.57, 0, 1.57).cyl(TR, .06, .14, .26, .32, .16, .3, 0, 0, 0, 8).box(0x7a5a3a, .8, .08, 1.3, 0, .03, .65).mesh(); }
export { M as mk, T };
