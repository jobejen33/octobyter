// The living world. The host's computer runs this file for everyone; friends' computers only apply the changes it sends.
import { G, clamp, lerp, hash, angDiff, isNight, DAY, DIFF, ITEMS, PIECES, MOBS, NODES, TREES } from './data.js';
import * as Wd from './world.js';
import * as Sc from './scene.js';
import { AN } from './models.js';
const { heightAt, PLACES } = Wd, rnd = Math.random, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), hyp = Math.hypot;

export const hooks = { toPlayer() { }, fx() { }, local() { }, broadcast() { }, onMsg() { }, changed() { } }; // net.js and player.js fill these in
export const fresh = (name, diff) => ({ v: 1, id: 'w' + Date.now().toString(36) + (rnd() * 1e6 | 0).toString(36), name, diff, day: 1, t: .06, nid: 1, taken: {}, trees: {}, pieces: {}, drops: {}, graves: {}, lv: {}, trail: [], q: { herm: [] }, st: { kills: 0, deaths: 0, built: 0, trees: 0 }, hind: null, made: Date.now() });
export const absT = () => G.W.day + G.W.t;
let todo = []; const later = (s, f) => todo.push([G.now + s, f, G.W]);
const nid = () => (G.W.nid++).toString(36);

// ---------- changes to the world. Every computer runs these the same way.
export const support = new Map();
export function loadWorld(W) {
  G.W = W; G.ents.clear(); Sc.clearPieces(); Sc.clearLoose(); Wd.clearSolids(); Wd.resetLand(W.lv); Sc.landReset();
  for (const id of Wd.nodes.keys()) Sc.showNode(id, !W.taken[id]); for (const id of Wd.trees.keys()) { const dead = W.trees[id] && W.trees[id][0] <= 0; Sc.showTree(id, !dead); Wd.treeCol.get(id).off = !!dead; }
  hives(); for (const id in W.pieces) putPiece(W.pieces[id]); for (const id in W.drops) Sc.addDrop(W.drops[id]); for (const id in W.graves) Sc.addGrave(W.graves[id]); stumps(); Sc.setTrail(W.trail || []); restack(); homesReset(); bossT = 0;
}
const hives = () => { for (const n of Wd.nodes.values()) if (n.tree) { const t = G.W.trees[n.tree]; if (t && t[0] <= 0) Sc.showNode(n.id, false); } };
export const nodeOpen = n => !G.W.taken[n.id] && !(n.tree && G.W.trees[n.tree] && G.W.trees[n.tree][0] <= 0);
const stumps = () => Sc.setStumps(Object.keys(G.W.trees).filter(i => G.W.trees[i][0] <= 0));
function putPiece(p) { Object.defineProperty(p, 'def', { value: PIECES[p.k], enumerable: false, configurable: true }); for (const k of ['cs', 'sn', '_k']) Object.defineProperty(p, k, { value: 0, writable: true, enumerable: false, configurable: true }); Wd.addSolid(p); Sc.addPiece(p); }
export function apply(d) {
  const W = G.W; if (!W) return;
  switch (d.k) {
    case 'take': W.taken[d.id] = d.u; Sc.showNode(d.id, false); break;
    case 'grow': for (const i of d.n || []) { delete W.taken[i]; Sc.showNode(i, true); } for (const i of d.tr || []) { delete W.trees[i]; Sc.showTree(i, true); Wd.treeCol.get(i).off = false; for (const n of Wd.nodes.values()) if (n.tree === i && !W.taken[n.id]) Sc.showNode(n.id, true); } if (d.tr && d.tr.length) stumps(); break;
    case 'tree': W.trees[d.id] = [d.hp, d.u]; if (d.hp <= 0) { Sc.showTree(d.id, false); Wd.treeCol.get(d.id).off = true; Sc.fallTree(d.id, d.dir || 0); stumps(); hives(); const t = Wd.trees.get(d.id); hooks.local({ s: 'fall', x: t.x, z: t.z }, 1); } else Sc.shakeTree(d.id); break;
    case 'pc+': W.pieces[d.p.id] = d.p; putPiece(d.p); restack(); hooks.local({ s: 'place', x: d.p.x, z: d.p.z }, 1); break;
    case 'pc-': { const p = W.pieces[d.id]; if (p) { delete W.pieces[d.id]; Wd.dropSolid(p); Sc.delPiece(p, 1); restack(); hooks.local({ s: 'break', x: p.x, z: p.z }, 1); } break; }
    case 'pcu': { const p = W.pieces[d.id]; if (p) { if ('o' in d.p) hooks.local({ s: 'door', x: p.x, z: p.z }, 1); Object.assign(p, d.p); } break; }
    case 'dr+': W.drops[d.d.id] = d.d; Sc.addDrop(d.d); break;
    case 'dr-': delete W.drops[d.id]; Sc.delDrop(d.id); break;
    case 'gr+': W.graves[d.g.id] = d.g; Sc.addGrave(d.g); break;
    case 'gr-': delete W.graves[d.id]; Sc.delGrave(d.id); break;
    case 'lv': Object.assign(W.lv, d.m); for (const k in d.m) Wd.H[+k] = d.m[k]; Sc.landChanged(Object.keys(d.m).map(Number)); break;
    case 'q': Object.assign(W.q, d.q); break;
    case 'clk': W.t = d.t; W.day = d.d; break;
    case 'trail': W.trail = d.l; Sc.setTrail(d.l); break;
    case 'stat': for (const k in d.s) W.st[k] = (W.st[k] || 0) + d.s[k]; break;
  }
  hooks.changed(d);
}
export function emit(d) { apply(d); hooks.broadcast(d); }

// ---------- how well each building piece is held up
export function boundsOf(k, x, y, z, r) { const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), D = PIECES[k]; let b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; const bx = D.boxes.length ? D.boxes : [[0, .1, 0, .4, .1, .4]]; for (const [px, py, pz, hx, hy, hz, ramp] of bx) { const wx = x + px * Math.cos(r) + pz * Math.sin(r), wz = z - px * Math.sin(r) + pz * Math.cos(r), ex = hx * c + hz * s, ez = hx * s + hz * c, eh = ramp ? D.rise / 2 : hy; b[0] = Math.min(b[0], wx - ex); b[1] = Math.min(b[1], y + py - eh); b[2] = Math.min(b[2], wz - ez); b[3] = Math.max(b[3], wx + ex); b[4] = Math.max(b[4], y + py + eh); b[5] = Math.max(b[5], wz + ez); } return b; }
const touch = (a, b, m = .11) => a[0] < b[3] + m && a[3] > b[0] - m && a[1] < b[4] + m && a[4] > b[1] - m && a[2] < b[5] + m && a[5] > b[2] - m;
const grounded = b => { for (const [u, w] of [[.5, .5], [.1, .1], [.9, .1], [.1, .9], [.9, .9]]) if (heightAt(lerp(b[0], b[3], u), lerp(b[2], b[5], w)) > b[1] - .22) return true; return false; };
export function supportFor(k, x, y, z, r, ignore) { const b = boundsOf(k, x, y, z, r); if (PIECES[k].free && k !== 'bench' || k === 'raft') return 1; if (grounded(b)) return 1; let s = 0; for (const q of around(x, z)) if (q.id !== ignore && !q.st && touch(b, q._b)) s = Math.max(s, (support.get(q.id) || 0) - PIECES[k].loss); return s; }
const around = (x, z) => { const s = new Set(); for (const dx of [-2.4, 0, 2.4]) for (const dz of [-2.4, 0, 2.4]) for (const q of Wd.solidsAt(x + dx, z + dz)) s.add(q); return s; };
function restack() {
  const P = Object.values(G.W.pieces); support.clear(); const queue = []; for (const p of P) { if (!p._b) Object.defineProperty(p, '_b', { value: boundsOf(p.k, p.x, p.y, p.z, p.r), enumerable: false, configurable: true }); if (p.k === 'raft' || grounded(p._b)) { support.set(p.id, 1); queue.push(p); } }
  while (queue.length) { queue.sort((a, b) => support.get(a.id) - support.get(b.id)); const p = queue.pop(), s = support.get(p.id); if (p.k === 'raft') continue; for (const q of around(p.x, p.z)) { if (q.st || q === p || !touch(p._b, q._b)) continue; const n = s - q.def.loss; if (n > .04 && n > (support.get(q.id) || 0) + .001) { support.set(q.id, n); if (!queue.includes(q)) queue.push(q); } } }
}
export const lvlColor = s => s > .8 ? 0x86c5f0 : s > .55 ? 0x86e0b0 : s > .3 ? 0xf0d060 : 0xf08a50;
function collapse() { if (!G.host) return; for (let i = 0; i < 40; i++) { const bad = Object.values(G.W.pieces).find(p => !(support.get(p.id) > .04)); if (!bad) return; refund(bad, .5); emit({ k: 'pc-', id: bad.id }); } }
const refund = (p, f) => { for (const i in p.def.need) { const n = Math.floor(p.def.need[i] * f); if (n) drop(i, n, p.x, p.y + .4, p.z); } if (p.c) for (const s of p.c) if (s) drop(s.i, s.n, p.x, p.y + .4, p.z); };

export function drop(i, n, x, y, z, spread = .7) { const a = rnd() * 6.28, r = rnd() * spread, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; const ks = Object.keys(G.W.drops); if (ks.length > 140) emit({ k: 'dr-', id: ks[0] }); let py = heightAt(px, pz); for (const q of Wd.solidsAt(px, pz)) if (q._b && px > q._b[0] && px < q._b[3] && pz > q._b[2] && pz < q._b[5] && q._b[4] < y + .5 && !q.def.rise) py = Math.max(py, q._b[4]); emit({ k: 'dr+', d: { id: nid(), i, n, x: +px.toFixed(2), y: +Math.max(py, -.1).toFixed(2), z: +pz.toFixed(2) } }); }
const flag = (f, say) => { if (G.W.q[f]) return false; emit({ k: 'q', q: { [f]: 1 } }); if (say) hooks.toPlayer('all', { k: 'hermes', key: say }); return true; };

// ---------- things players ask the host to do
export function request(k, a = {}) { if (G.host) handle('me', k, a); else G.net.req(k, a); }
export function handle(pid, k, a) {
  const W = G.W, me = G.pl.get(pid), to = m => hooks.toPlayer(pid, m); if (!me) return;
  switch (k) {
    case 'take': { const n = Wd.nodes.get(a.id); if (!n || !nodeOpen(n)) return; emit({ k: 'take', id: n.id, u: absT() + NODES[n.k].again }); to({ k: 'give', l: NODES[n.k].give.map(([i, lo, hi]) => [i, ri(lo, hi)]), s: 'pick' }); break; }
    case 'chop': { const t = Wd.trees.get(a.id); if (!t) return; const D = TREES[t.t], cur = W.trees[a.id], hp = (cur ? cur[0] : D.hp * t.s) - a.d; if (cur && cur[0] <= 0) return; if (hp > 0) emit({ k: 'tree', id: t.id, hp, u: absT() + 1 }); else { emit({ k: 'tree', id: t.id, hp: 0, u: absT() + 3 + rnd() * 2, dir: a.dir }); emit({ k: 'stat', s: { trees: 1 } }); const hn = Wd.nodes.get('h' + t.id); later(1.35, () => { const len = D.h * t.s * .8, n = ri(...D.wood); for (let i = 0; i < 3; i++) { const f = .25 + i * .28; drop('wood', Math.max(1, Math.round(n / 3)), t.x + Math.sin(a.dir) * len * f, t.y + 1, t.z + Math.cos(a.dir) * len * f, .5); } if (rnd() < D.resin) drop('resin', ri(1, 3), t.x, t.y + 1, t.z); if (rnd() < .5) drop('branch', ri(1, 3), t.x, t.y + 1, t.z, 1.6); if (hn && !W.taken[hn.id]) drop('honey', 2, t.x, t.y + 1, t.z); for (const [id, p] of G.pl) { const dx = p.x - t.x, dz = p.z - t.z, al = dx * Math.sin(a.dir) + dz * Math.cos(a.dir), sd = Math.abs(dx * Math.cos(a.dir) - dz * Math.sin(a.dir)); if (al > 1.5 && al < len + 1 && sd < .9 && !p.dead) hooks.toPlayer(id, { k: 'hurt', d: 14, x: t.x, z: t.z, by: 'a falling tree' }); } }); } break; }
    case 'hit': { const e = G.ents.get(a.id); if (e) strike(e, a, pid); break; }
    case 'parry': { const e = G.ents.get(a.id); if (e && e.k !== 'boss') { e.s = 'stun'; e.t = 1.9; e.an = AN.stun; } break; }
    case 'place': { const p = a.p, D = PIECES[p.k]; if (!D) return; if (p.k === 'level') { level(p); return; } p.id = nid(); p.hp = D.hp; if (p.k === 'chest') p.c = Array(16).fill(null); p.by = pid === 'me' ? 'host' : me.name; emit({ k: 'pc+', p }); emit({ k: 'stat', s: { built: 1 } }); collapse(); if (p.k === 'bench') flag('bench', 'bench'); if (p.k === 'hearth') flag('hearth'); if (p.k === 'bed') flag('bed'); if (p.k === 'raft') flag('raft'); break; }
    case 'remove': { const p = W.pieces[a.id]; if (!p) return; refund(p, 1); emit({ k: 'pc-', id: a.id }); collapse(); break; }
    case 'door': { const p = W.pieces[a.id]; if (p) emit({ k: 'pcu', id: a.id, p: { o: p.o ? 0 : 1 } }); break; }
    case 'chest': { const p = W.pieces[a.id]; if (p) emit({ k: 'pcu', id: a.id, p: { c: a.c } }); break; }
    case 'drop': drop(a.i, a.n, a.x, a.y, a.z, .2); break;
    case 'pick': { const d = W.drops[a.id]; if (!d) return; emit({ k: 'dr-', id: a.id }); to({ k: 'give', l: [[d.i, d.n]], s: 'pop' }); if (d.i === 'hide' || d.i === 'tusk') emit({ k: 'q', q: { spoils: 1 } }); break; }
    case 'dead': { emit({ k: 'stat', s: { deaths: 1 } }); if (a.items && a.items.length) emit({ k: 'gr+', g: { id: nid(), x: a.x, y: a.y, z: a.z, who: me.dev || 'host', n: me.name, c: a.items } }); for (const e of G.ents.values()) if (e.tg === pid) { e.tg = null; } break; }
    case 'loot': { const g = W.graves[a.id]; if (!g) return; if (g.who !== (me.dev || 'host')) { to({ k: 'toast', t: `That grave belongs to ${g.n}.` }); return; } emit({ k: 'gr-', id: a.id }); to({ k: 'give', l: g.c, s: 'pick', wear: 1 }); break; }
    case 'herm': { if (!W.q.herm.includes(a.id)) emit({ k: 'q', q: { herm: [...W.q.herm, a.id] } }); break; }
    case 'flag': if (a.f === 'axe') flag('axe', 'axe'); if (a.f === 'armed') flag('armed'); if (a.f === 'net') flag('net'); break;
    case 'net': netHit(pid, a); break;
    case 'rattle': for (const e of G.ents.values()) { if (e.k === 'bird' && hyp(e.x - a.x, e.z - a.z) < 75) { e.s = 'flush'; e.t = 15 + rnd() * 5; } if (e.k === 'deer' && hyp(e.x - a.x, e.z - a.z) < 40) { e.s = 'flee'; e.t = 6; e.fx = a.x; e.fz = a.z; } } break;
    case 'stolen': { const e = G.ents.get(a.id); if (e) { e.loot = { i: a.i, n: a.n }; e.s = 'escape'; e.t = 0; } else drop(a.i, a.n, me.x, me.y, me.z); break; }
    case 'altar': if (W.q.returned && !W.q.victory && !boss()) { emit({ k: 'q', q: { offered: 1 } }); summon(); } else to({ k: 'give', l: [['barley', 5], ['honey', 3], ['fat', 2]] }); break;
    case 'sail': { if (W.q.sailed) { hooks.toPlayer('all', { k: 'sail', id: a.id }); return; } emit({ k: 'q', q: { sailed: 1 } }); hooks.toPlayer('all', { k: 'sail', id: a.id }); break; }
    case 'shot': hooks.fx({ s: 'shot', ...a, pid }, 0, pid); break;
    case 'swing': hooks.fx({ s: 'swing', pid }, 0, pid); break;
  }
}
function level(p) { const m = {}, R = 2.6; for (let iz = Math.ceil((p.z - R + 256) / 2); iz <= (p.z + R + 256) / 2; iz++) for (let ix = Math.ceil((p.x - R + 256) / 2); ix <= (p.x + R + 256) / 2; ix++) { const i = iz * Wd.NV + ix, x = ix * 2 - 256, z = iz * 2 - 256; if (hyp(x - p.x, z - p.z) > R) continue; const h = Wd.H[i]; if (Math.abs(h - p.y) > 3.5 || h < -.3) continue; m[i] = +p.y.toFixed(2); } if (Object.keys(m).length) { emit({ k: 'lv', m }); restack(); collapse(); } }

// ---------- creatures
export function spawn(k, x, z, o = {}) { const M = MOBS[k], hp = Math.round(M.hp * (k === 'hind' ? 1 : DIFF[G.W.diff].hp) * (o.mul || 1)), e = { id: 'e' + nid(), k, x, y: heightAt(x, z), z, yaw: rnd() * 6.28, hp, max: hp, an: AN.idle, s: 'idle', t: rnd() * 2, cd: 0, hx: x, hz: z, tg: null, av: 0, blk: 0, ...o }; G.ents.set(e.id, e); return e; }
const kill = (e, gone) => { if (gone) hooks.fx({ s: 'vanish', id: e.id, x: e.x, z: e.z }, 1); G.ents.delete(e.id); };
const boss = () => { for (const e of G.ents.values()) if (e.k === 'boss') return e; };
const alive = () => [...G.pl].filter(([, p]) => !p.dead && !p.aboard);
const nearest = (x, z, pred) => { let b = null, bd = 1e9; for (const [id, p] of alive()) { const d = hyp(p.x - x, p.z - z); if (d < bd && (!pred || pred(p, d))) { b = id; bd = d; } } return [b, bd]; };

function strike(e, a, pid) {
  const M = MOBS[e.k], p = G.pl.get(pid); if (e.dead) return;
  if (e.k === 'hind') { if (e.s === 'net') return; hooks.toPlayer('all', { k: 'toast', t: 'You wounded her. Artemis hides the hind until tomorrow.', bad: 1 }); kill(e, 1); G.W.hind = { until: G.W.day + 1.05 }; emit({ k: 'trail', l: [] }); return; }
  let d = a.d * (.92 + rnd() * .16), crit = 0; const calm = e.s === 'idle' || e.s === 'graze' || e.s === 'wander'; if (calm && e.k !== 'boss' && p && p.cr) { d *= 3; crit = 2; } else if (e.s === 'stun') { d *= e.k === 'boss' ? 1.6 : 2; crit = 1; }
  e.hp -= d; hooks.fx({ s: 'hurt', id: e.id, x: e.x, y: e.y + 1, z: e.z, n: Math.round(d), c: crit }, 1);
  if (e.k === 'boss') { if (a.kind === 'bows' && !G.W.q.blood) { emit({ k: 'q', q: { blood: 1 } }); e.s = 'stun'; e.t = 2.6; e.an = AN.stun; hooks.toPlayer('all', { k: 'toast', t: "Atalanta's shot! The first blood staggers him." }); hooks.toPlayer('all', { k: 'codex', id: 'atalanta' }); } }
  else { const kb = Math.min(1.1, d / 22); if (p && e.k !== 'lycaon') { const l = hyp(e.x - p.x, e.z - p.z) || 1; e.x += (e.x - p.x) / l * kb; e.z += (e.z - p.z) / l * kb; } e.calm = 0; if (M.dmg) { if (e.s !== 'escape' && e.s !== 'stun') { e.tg = pid; if (calm) { e.s = 'chase'; e.t = 0; } } } else { e.s = 'flee'; e.t = 7; e.fx = p ? p.x : e.x; e.fz = p ? p.z : e.z; } for (const o of G.ents.values()) if (o !== e && o.k === e.k && !o.tg && hyp(o.x - e.x, o.z - e.z) < 16) { if (M.dmg && o.k !== 'bird') { o.tg = pid; o.s = 'chase'; } else if (!M.dmg) { o.s = 'flee'; o.t = 6; o.fx = e.x; o.fz = e.z; } } }
  if (e.hp > 0) return;
  e.dead = 1; const land = e.k === 'bird' ? 0 : e.y; for (const [i, lo, hi, ch] of M.drops) if (ch == null || rnd() < ch) { let n = ri(lo, hi); const boat = heightAt(e.x, e.z) < -.8; let x = e.x, z = e.z; if (boat) { const g = shoreFrom(x, z); x = g[0]; z = g[1]; } drop(i, n, x, land, z, e.k === 'boss' ? 2.5 : .6); } if (e.loot) drop(e.loot.i, e.loot.n, e.x, e.y, e.z);
  hooks.fx({ s: 'die', id: e.id, x: e.x, y: e.y, z: e.z, m: e.k }, 1); G.ents.delete(e.id); emit({ k: 'stat', s: { kills: 1 } }); const cx = { kobalos: 'kobalos', bird: 'birds', lycaon: 'lycaon' }[e.k]; if (cx) hooks.toPlayer('all', { k: 'codex', id: cx });
  if (e.k === 'boss') { emit({ k: 'q', q: { victory: 1 } }); hooks.toPlayer('all', { k: 'victory' }); later(9, () => hooks.toPlayer('all', { k: 'hermes', key: 'victory' })); }
}
const shoreFrom = (x, z) => { for (let r = 2; r < 50; r += 2) for (let a = 0; a < 12; a++) { const px = x + Math.cos(a / 12 * 6.28) * r, pz = z + Math.sin(a / 12 * 6.28) * r; if (heightAt(px, pz) > -.3) return [px, pz]; } return [x, z]; };

const res = {}; const box = { x: 0, y: 0, z: 0 };
function walk(e, yaw, sp, dt, turn = 6, wade = -.75) {
  if (e.av > 0) { e.av -= dt; yaw += e.as * 1.15; } const d = angDiff(e.yaw, yaw); e.yaw += clamp(d, -turn * dt, turn * dt); const f = Math.max(.25, 1 - Math.abs(d) * .45); box.x = e.x + Math.sin(e.yaw) * sp * f * dt; box.z = e.z + Math.cos(e.yaw) * sp * f * dt; box.y = e.y; const h = heightAt(box.x, box.z);
  if (h < wade || (h - heightAt(e.x, e.z)) > 1.25 * hyp(box.x - e.x, box.z - e.z) + .02) { if (e.av <= 0) { e.as = rnd() < .5 ? -1.6 : 1.6; e.av = .7; } e.yaw += e.as * dt * 3; e.hitp = null; return false; }
  const wx = box.x, wz = box.z; Wd.collide(box, MOBS[e.k].r, 1.1, .55, res); e.hitp = null; if (res.hit && hyp(box.x - wx, box.z - wz) > sp * dt * .35) { if (res.hit.def) e.hitp = res.hit; if (e.av <= 0) { e.as = rnd() < .5 ? -1 : 1; e.av = .35 + rnd() * .3; } }
  e.x = box.x; e.z = box.z; e.y = res.ground < e.y ? Math.max(res.ground, e.y - 14 * dt) : Math.min(res.ground, e.y + 9 * dt); return true;
}
const face = (e, x, z) => Math.atan2(x - e.x, z - e.z);
const hurtP = (id, e, d, o = {}) => hooks.toPlayer(id, { k: 'hurt', d: d * DIFF[G.W.diff].hurt, x: e.x, z: e.z, id: e.id, by: MOBS[e.k].n, ...o });
const firesAt = (x, z, r) => { for (const p of fireP) if (hyp(p.x - x, p.z - z) < r) return p; for (const [, p] of G.pl) if (p.eq && p.eq.h === 'torch' && !p.dead && hyp(p.x - x, p.z - z) < r - 1.2) return p; return null; }; let fireP = [];
const noise = p => (p.nz == null ? .6 : p.nz);
function notice(e, mul = 1) { const M = MOBS[e.k], [id, d] = nearest(e.x, e.z, (p, d) => d < M.see * mul * noise(p) && Math.abs(p.y - e.y) < 14); return d < 1e8 ? id : null; }
function wander(e, dt, R = 14, an = AN.walk) { e.t -= dt; if (e.s !== 'wander') { e.an = e.k === 'deer' && e.gz ? AN.graze : AN.idle; if (e.t <= 0) { e.s = 'wander'; e.t = 3 + rnd() * 4; const a = rnd() * 6.28, r = rnd() * R; e.wx = e.hx + Math.cos(a) * r; e.wz = e.hz + Math.sin(a) * r; } return; } e.an = an; if (!walk(e, face(e, e.wx, e.wz), MOBS[e.k].sp, dt, 3, .1) || hyp(e.wx - e.x, e.wz - e.z) < 1 || e.t <= 0) { e.s = 'idle'; e.t = 2 + rnd() * 5; e.gz = rnd() < .7; } }
function flee(e, dt, sp) { e.t -= dt; e.an = AN.run; walk(e, Math.atan2(e.x - e.fx, e.z - e.fz) + Math.sin(e.t * 2 + e.hx) * .4, sp, dt, 5, .05); if (e.t <= 0) { e.s = 'idle'; e.t = 1; e.hx = e.x; e.hz = e.z; } }

const AI = {
  deer(e, dt) { if (e.s === 'flee') return flee(e, dt, 8.2); const id = notice(e); if (id) { const p = G.pl.get(id); e.s = 'flee'; e.t = 4 + rnd() * 3; e.fx = p.x; e.fz = p.z; return; } wander(e, dt); },
  boar(e, dt) { melee(e, dt, { range: 2, wind: .5, hit: .42, lunge: 9.5, cd: 1.5, near: 7 }); },
  wolf(e, dt) { if (G.W.t > .03 && G.W.t < .6) { const [id, d] = nearest(e.x, e.z); e.tg = null; if (!id || d > 42) return kill(e); const p = G.pl.get(id); e.fx = p.x; e.fz = p.z; e.s = 'flee'; e.t = 5; return flee(e, dt, 7); } melee(e, dt, { range: 2.1, wind: .42, hit: .34, lunge: 9, cd: 1.6, near: 3.4, fire: 6.2, circle: 1 }); },
  lycaon(e, dt) { if (G.W.t < .55 && G.W.t > .02) { const [, d] = nearest(e.x, e.z); if (d > 40) return kill(e, 1); } e.how = (e.how || 8) - dt; if (e.how < 0 && e.tg) { e.how = 16; hooks.fx({ s: 'howl', x: e.x, z: e.z }, 1); if ([...G.ents.values()].filter(o => o.k === 'wolf').length < 3) for (let i = 0; i < 2; i++) { const w = spawn('wolf', e.x + ri(-6, 6), e.z + ri(-6, 6)); w.tg = e.tg; w.s = 'chase'; } } melee(e, dt, { range: 3.2, wind: .6, hit: .42, lunge: 11, cd: 1.5, near: 6, fire: 3.4, circle: 1 }); },
  kobalos(e, dt) {
    if (e.s === 'escape') { e.t += dt; const [id, d] = nearest(e.x, e.z); if (e.t > 7 && d > 26) { e.an = AN.gloat; e.yaw += dt * 2; return; } if (d > 60) return; const p = G.pl.get(id); e.an = AN.run; walk(e, (p ? Math.atan2(e.x - p.x, e.z - p.z) : e.yaw) + Math.sin(e.t * 1.7) * .7, MOBS.kobalos.run * (e.t > 14 ? .72 : .93), dt, 7, 0); return; }
    if (e.s === 'stun') { e.t -= dt; if (e.t <= 0) e.s = e.loot ? 'escape' : 'chase'; return; }
    if (!e.tg) { e.tg = notice(e); if (!e.tg) { const [, d] = nearest(e.x, e.z); if (d > 90 && !e.loot) return kill(e); return wander(e, dt, 10); } e.s = 'chase'; hooks.fx({ s: 'giggle', x: e.x, z: e.z }, 1); }
    const p = G.pl.get(e.tg); if (!p || p.dead) { e.tg = null; e.s = 'idle'; return; } const d = hyp(p.x - e.x, p.z - e.z); e.cd -= dt; if (d > 45) { e.tg = null; e.s = 'idle'; return; }
    if (e.s === 'wind') { e.t -= dt; e.an = AN.wind; if (e.t <= 0) { e.s = 'after'; e.t = .5; e.an = AN.hit; if (d < 1.9) { if (rnd() < .6 && !e.tried) { hooks.toPlayer(e.tg, { k: 'steal', id: e.id, x: e.x, z: e.z }); e.tried = 1; } else hurtP(e.tg, e, MOBS.kobalos.dmg); } } return; }
    if (e.s === 'after') { e.t -= dt; if (e.t <= 0) { e.s = 'chase'; e.tried = 0; } return; }
    if (d < 1.6 && e.cd <= 0) { e.s = 'wind'; e.t = .35; e.cd = 1.5; return; } e.an = AN.run; if (d > 1.3) walk(e, face(e, p.x, p.z) + Math.sin(G.now * 3 + e.hx) * .35, MOBS.kobalos.run * .85, dt);
  },
  bird(e, dt) {
    const L = PLACES.lake; e.a = e.a == null ? rnd() * 6.28 : e.a; e.alt = e.alt || 10 + rnd() * 4; e.rr = e.rr || 18 + rnd() * 14; e.cd -= dt; e.an = AN.fly; let tx, tz, ty, sp = 6;
    if (e.s === 'stun') { e.t -= dt; e.y = Math.max(heightAt(e.x, e.z), e.y - 8 * dt); if (e.t <= 0) e.s = 'chase'; return; }
    if (e.s === 'flush') { e.t -= dt; const [id] = nearest(e.x, e.z), p = id && G.pl.get(id); e.a += dt * .55; const cx = p ? lerp(p.x, L.x, .45) : L.x, cz = p ? lerp(p.z, L.z, .45) : L.z; tx = cx + Math.cos(e.a) * 13; tz = cz + Math.sin(e.a) * 13; ty = Math.max(0, heightAt(e.x, e.z)) + 3 + Math.sin(e.a * 3) * .8; sp = 7.5; if (e.t <= 0) e.s = 'chase'; }
    else { if (!e.tg) { e.tg = notice(e, 1.15); e.cd = 1.5 + rnd() * 2; } const p = e.tg && G.pl.get(e.tg); if (p && !p.dead && hyp(p.x - L.x, p.z - L.z) < 78) { e.a += dt * .35; const d = hyp(p.x - e.x, p.z - e.z); tx = p.x + Math.cos(e.a + e.rr) * 13; tz = p.z + Math.sin(e.a + e.rr) * 13; ty = p.y + 6.5 + Math.sin(G.now + e.rr) * 1.2; if (e.s === 'wind') { e.t -= dt; e.an = AN.wind; e.yaw = face(e, p.x, p.z); if (e.t <= 0) { e.s = 'chase'; e.cd = 2.6 + rnd() * 2; const D = hyp(p.x - e.x, p.z - e.z, p.y + 1 - e.y) || 1, v = 17; hooks.fx({ s: 'feather', id: e.id, x: e.x, y: e.y, z: e.z, vx: (p.x - e.x + (rnd() - .5) * 1.6) / D * v, vy: (p.y + 1.1 - e.y) / D * v + 1, vz: (p.z - e.z + (rnd() - .5) * 1.6) / D * v }, 1); } return; } if (e.cd <= 0 && d < 24) { e.s = 'wind'; e.t = .55; hooks.fx({ s: 'screech', x: e.x, z: e.z }, 1); return; } } else { e.tg = null; e.s = 'idle'; e.a += dt * 6 / e.rr; tx = L.x + Math.cos(e.a) * e.rr; tz = L.z + Math.sin(e.a) * e.rr; ty = e.alt; } }
    const y = face(e, tx, tz); e.yaw += clamp(angDiff(e.yaw, y), -3 * dt, 3 * dt); const dd = Math.min(1, hyp(tx - e.x, tz - e.z) / 3); e.x += Math.sin(e.yaw) * sp * dd * dt; e.z += Math.cos(e.yaw) * sp * dd * dt; e.y += clamp(Math.max(ty, heightAt(e.x, e.z) + 2) - e.y, -4 * dt, 4 * dt);
  },
  hind, boss: bossAI,
};
function melee(e, dt, o) {
  const M = MOBS[e.k]; e.cd -= dt; if (e.s === 'stun') { e.t -= dt; e.an = AN.stun; if (e.t <= 0) e.s = 'chase'; return; }
  if (e.calm > 0) { e.calm -= dt; return wander(e, dt, 6, AN.walk); }
  if (!e.tg) { e.tg = notice(e, e.k === 'boar' ? 1 : 1.2); if (!e.tg) return wander(e, dt); e.s = 'chase'; if (e.k === 'boar') hooks.fx({ s: 'snort', x: e.x, z: e.z }, 1); if (e.k === 'wolf') hooks.fx({ s: 'growl', x: e.x, z: e.z }, 1); }
  const p = G.pl.get(e.tg); if (!p || p.dead || p.aboard) { e.tg = null; e.s = 'idle'; e.t = 2; return; } const d = hyp(p.x - e.x, p.z - e.z); if (d > (e.k === 'lycaon' ? 70 : 38)) { e.tg = null; e.s = 'idle'; e.hx = e.x; e.hz = e.z; return; }
  if (e.s === 'wind') { e.t -= dt; e.an = AN.wind; e.yaw += clamp(angDiff(e.yaw, face(e, p.x, p.z)), -5 * dt, 5 * dt); if (e.t <= 0) { e.s = 'lunge'; e.t = o.hit; e.did = 0; e.ly = e.yaw; } return; }
  if (e.s === 'lunge') { e.t -= dt; e.an = AN.hit; walk(e, e.ly, o.lunge, dt, 1); for (const [id, q] of alive()) if (!e.did && hyp(q.x - e.x, q.z - e.z) < M.r + 1.05 && Math.abs(q.y - e.y) < 1.8) { e.did = 1; hurtP(id, e, M.dmg); } if (e.hitp && e.hitp.id && !e.did) { e.did = 1; hitPiece(e, M.dmg * .4); e.gn = (e.gn || 0) + 1; if (e.gn > 5 && e.k !== 'lycaon') { e.gn = 0; e.calm = 28; e.tg = null; e.s = 'idle'; e.t = 0; const a = Math.atan2(e.x - p.x, e.z - p.z); e.hx = e.x + Math.sin(a) * 26; e.hz = e.z + Math.cos(a) * 26; return; } } if (e.t <= 0) { e.s = 'chase'; e.cd = o.cd * (.8 + rnd() * .5); } return; }
  if (o.fire) { const f = firesAt(p.x, p.z, o.fire), g = firesAt(e.x, e.z, o.fire + .6); if (g) { e.an = AN.run; walk(e, Math.atan2(e.x - g.x, e.z - g.z), M.run * .8, dt); return; } if (f && d < o.fire + 5) { e.an = AN.walk; walk(e, face(e, p.x, p.z) + (e.hx % 2 > 1 ? 1.5 : -1.5), M.sp * 1.4, dt); e.bored = (e.bored || 0) + dt; if (e.bored > 25) { e.tg = null; e.s = 'idle'; e.bored = 0; e.hx = e.x + ri(-20, 20); e.hz = e.z + ri(-20, 20); } return; } }
  if (d < o.near && e.cd <= 0) { e.s = 'wind'; e.t = o.wind; return; }
  if (o.circle && e.cd > 0 && d < 5) { e.an = AN.run; walk(e, face(e, p.x, p.z) + (hash(e.hx * 9, 1) > .5 ? 1.7 : -1.7), M.run * .55, dt); return; }
  if (d > o.range * .8) { e.an = AN.run; const ok = walk(e, face(e, p.x, p.z), M.run, dt); if (e.hitp && e.hitp.id) { e.blk += dt; if (e.blk > .9 && e.cd <= 0) { e.blk = 0; e.s = 'wind'; e.t = o.wind; } } else e.blk = Math.max(0, e.blk - dt); if (!ok) e.blk += dt * .3; } else { e.an = AN.idle; e.yaw += clamp(angDiff(e.yaw, face(e, p.x, p.z)), -4 * dt, 4 * dt); }
}
function hitPiece(e, d) { const p = G.W.pieces[e.hitp.id]; if (!p) return; const hp = p.hp - d; if (hp <= 0) { refund(p, .5); emit({ k: 'pc-', id: p.id }); collapse(); } else emit({ k: 'pcu', id: p.id, p: { hp } }); hooks.fx({ s: 'thud', x: e.x, z: e.z }, 1); }

// ---------- the golden hind
function hind(e, dt) {
  const P = Wd.HIND_PTS, W = Wd.HIND_WAYS, wet = heightAt(e.x, e.z) < .12, slow = wet ? .4 : 1; e.wet = wet; e.wind = e.wind == null ? 100 : e.wind;
  if (e.s === 'net') { const p = G.pl.get(e.by); e.an = AN.net; const [near0] = nearest(e.x, e.z); if (!p || p.dead) { if (near0) e.by = near0; return; } const d = hyp(p.x - e.x, p.z - e.z); if (d > 2.6 && d < 60) walk(e, face(e, p.x, p.z), Math.min(6, d * 1.2) * Math.max(slow, .7), dt, 6); if (hyp(e.x - PLACES.temple.x, e.z - PLACES.temple.z) < 19 && !G.W.q.returned) { emit({ k: 'q', q: { returned: 1, caught: 1 } }); hooks.toPlayer('all', { k: 'artemis' }); kill(e, 1); emit({ k: 'trail', l: [] }); later(12, () => hooks.toPlayer('all', { k: 'hermes', key: 'returned' })); } return; }
  const id = notice(e, e.s === 'flee' ? 1.5 : 1), p = id && G.pl.get(id);
  if (e.wind <= 0) { e.worn = 9; e.wind = 1; } if (e.worn > 0) { e.worn -= dt; e.wind = Math.min(100, e.wind + dt * 4); }
  if (e.s === 'flee') { e.t -= dt; e.wind -= dt * 3.2; e.an = AN.run; const g = P[e.to]; walk(e, face(e, g[0], g[1]), (e.worn > 0 ? 3.4 : MOBS.hind.run) * slow, dt, 5, -.9); if (hyp(g[0] - e.x, g[1] - e.z) < 3.5) { e.at = e.to; if (p || e.t > 0) e.to = bestWay(e); else { e.s = 'idle'; e.t = 3; } } if (!p && e.t <= 0 && !wet) { e.s = 'idle'; e.t = 4; } if (p) e.t = 3; }
  else { e.wind = Math.min(100, e.wind + dt * 7); if (p && !(e.worn > 0)) { e.s = 'flee'; e.t = 3; e.to = bestWay(e); hooks.fx({ s: 'bolt', x: e.x, z: e.z }, 1); return; } if (p) { e.s = 'flee'; e.t = 3; e.to = bestWay(e); return; } e.t -= dt; if (e.s === 'walk') { const g = P[e.to]; e.an = AN.walk; walk(e, face(e, g[0], g[1]), MOBS.hind.sp * Math.max(slow, .6), dt, 3, -.9); if (hyp(g[0] - e.x, g[1] - e.z) < 3) { e.at = e.to; e.s = 'idle'; e.t = 6 + rnd() * 10; } } else { e.an = e.t > 2 ? AN.graze : AN.idle; if (e.t <= 0) { const w = W[e.at]; e.to = w[rnd() * w.length | 0]; e.s = 'walk'; } } }
  const T = G.W.trail || [], l = T[T.length - 1]; if (!wet && (!l || hyp(l[0] - e.x, l[1] - e.z) > 2.6)) { const n = T.slice(-54); n.push([+e.x.toFixed(1), +e.z.toFixed(1), +e.yaw.toFixed(2)]); e.pend = (e.pend || 0) + 1; G.W.trail = n; if (e.pend >= 3) { e.pend = 0; emit({ k: 'trail', l: n }); } }
}
function bestWay(e) { const [id] = nearest(e.x, e.z), p = id && G.pl.get(id); let b = -1, bs = -1e9; const P = Wd.HIND_PTS; for (const n of Wd.HIND_WAYS[e.at]) { const g = P[n], ax = g[0] - e.x, az = g[1] - e.z, l = hyp(ax, az) || 1; let s = rnd() * 8; if (p) { const px = p.x - e.x, pz = p.z - e.z, pl = hyp(px, pz) || 1; s -= (ax * px + az * pz) / l / pl * 60; s += hyp(g[0] - p.x, g[1] - p.z) * .12; } if (s > bs) { bs = s; b = n; } } return b; }
function netHit(pid, a) { const e = G.ents.get(a.id); if (!e || e.k !== 'hind' || e.s === 'net') { drop('net', 1, a.x, 0, a.z, .3); return; } const calm = e.s !== 'flee'; if (e.wet || e.worn > 0 || calm) { e.s = 'net'; e.by = pid; e.an = AN.net; emit({ k: 'q', q: { caught: 1 } }); hooks.fx({ s: 'caught', x: e.x, z: e.z }, 1); hooks.toPlayer('all', { k: 'hermes', key: 'caught' }); hooks.toPlayer('all', { k: 'codex', id: 'hind' }); emit({ k: 'trail', l: [] }); } else { drop('net', 1, e.x, 0, e.z, .5); hooks.toPlayer(pid, { k: 'toast', t: 'She slips the net. Catch her wading, worn out, or unaware.', bad: 1 }); } }

// ---------- the Calydonian Boar
let bossT = 0;
function summon() { const A = PLACES.altar; hooks.toPlayer('all', { k: 'storm', on: 1 }); later(4.2, () => { if (boss() || G.W.q.victory) return; const n = Math.max(1, alive().length); const e = spawn('boss', A.x, A.z - 34, { mul: 1 + (n - 1) * .5 }); e.s = 'roar'; e.t = 2.8; e.yaw = 0; hooks.fx({ s: 'roar', x: e.x, z: e.z }, 1); hooks.toPlayer('all', { k: 'hermes', key: 'boss' }); hooks.toPlayer('all', { k: 'codex', id: 'boar' }); }); }
function bossAI(e, dt) {
  const A = PLACES.altar, H = MOBS.boss, low = e.hp < e.max * .5, mad = e.hp < e.max * .22 ? 1.18 : 1; e.cd -= dt; e.bc = (e.bc == null ? 5 : e.bc) - dt; e.y = heightAt(e.x, e.z);
  const [id, d0] = nearest(e.x, e.z, (p) => hyp(p.x - A.x, p.z - A.z) < 62); if (!id || d0 > 1e8) { e.lone = (e.lone || 0) + dt; if (e.lone > 9) { e.hp = Math.min(e.max, e.hp + e.max * .05 * dt); e.an = AN.idle; if (hyp(e.x - A.x, e.z - A.z + 30) > 4) { e.an = AN.walk; walk(e, face(e, A.x, A.z - 30), 4, dt, 2, -2); } e.s = 'stalk'; return; } } else e.lone = 0;
  if (e.s === 'roar') { e.t -= dt; e.an = AN.hit; if (e.t <= 0) { e.s = 'stalk'; e.cd = 1; } return; } if (e.s === 'stun') { e.t -= dt; e.an = AN.stun; if (e.t <= 0) { e.s = 'stalk'; e.cd = .8; } return; }
  if (!e.tg || !G.pl.get(e.tg) || G.pl.get(e.tg).dead || e.sw <= 0) { e.tg = id; e.sw = 9; } e.sw -= dt; const p = G.pl.get(e.tg); if (!p) { e.an = AN.idle; return; } const d = hyp(p.x - e.x, p.z - e.z), y = face(e, p.x, p.z);
  if (e.s === 'aim') { e.t -= dt; e.an = AN.wind; e.yaw += clamp(angDiff(e.yaw, y), -3.2 * dt, 3.2 * dt); if (e.t <= 0) { e.s = 'charge'; e.t = 2.3; e.did = {}; hooks.fx({ s: 'charge', x: e.x, z: e.z }, 1); } return; }
  if (e.s === 'charge') { e.t -= dt; e.an = AN.run; const sp = H.run * mad; e.yaw += clamp(angDiff(e.yaw, y), -.32 * dt, .32 * dt); const nx = e.x + Math.sin(e.yaw) * sp * dt, nz = e.z + Math.cos(e.yaw) * sp * dt; let bang = null; Wd.circlesNear(nx, nz, c => { if (hyp(c.x - nx, c.z - nz) < c.r + 1.5) { if (c.tag === 'tree') { emit({ k: 'tree', id: c.id, hp: 0, u: absT() + 3, dir: e.yaw }); drop('wood', 4, c.x, 0, c.z, 2); } else if (c.tag === 'stone' || c.tag === 'rock') bang = c; } });
    for (const q of [...Wd.solidsAt(nx, nz)]) if (q.id && hyp(q.x - nx, q.z - nz) < 2.4) { refund(q, .5); emit({ k: 'pc-', id: q.id }); } if (bang) { e.s = 'stun'; e.t = 4; e.an = AN.stun; hooks.fx({ s: 'bang', x: bang.x, z: bang.z }, 1); return; } const h = heightAt(nx, nz); if (h - e.y > sp * dt * 1.2 || hyp(nx - A.x, nz - A.z) > 46 || h < -.5) { e.s = 'stalk'; e.cd = .9; return; } e.x = nx; e.z = nz; e.y = h;
    for (const [pid, q] of alive()) if (!e.did[pid] && hyp(q.x - e.x, q.z - e.z) < 2.5 && q.y - e.y < 2.4) { e.did[pid] = 1; hurtP(pid, e, 35, { kb: 9, heavy: 1 }); } if (e.t <= 0) { e.s = 'stalk'; e.cd = 1.1 / mad; } return; }
  if (e.s === 'sweep') { e.t -= dt; e.an = e.t > .28 ? AN.wind : AN.hit; if (e.t > .28) e.yaw += clamp(angDiff(e.yaw, y), -2 * dt, 2 * dt); if (e.t <= .28 && !e.did) { e.did = 1; hooks.fx({ s: 'whoosh', x: e.x, z: e.z }, 1); for (const [pid, q] of alive()) if (hyp(q.x - e.x, q.z - e.z) < 5 && Math.abs(angDiff(e.yaw, face(e, q.x, q.z))) < 1.15) hurtP(pid, e, H.dmg, { kb: 6 }); } if (e.t <= 0) { e.s = 'stalk'; e.cd = .7 / mad; } return; }
  if (e.s === 'breath') { e.t -= dt; e.yaw += clamp(angDiff(e.yaw, y), -.85 * dt, .85 * dt); if (e.t > 2.4) { e.an = AN.wind; return; } e.an = AN.breath; e.tk = (e.tk || 0) - dt; if (e.tk <= 0) { e.tk = .34; for (const [pid, q] of alive()) { const D = hyp(q.x - e.x, q.z - e.z); if (D < 12 && Math.abs(angDiff(e.yaw, face(e, q.x, q.z))) < .42) hurtP(pid, e, 7, { fire: 1 }); } } e.fp = (e.fp || 0) - dt; if (e.fp <= 0) { e.fp = .42; const r = 5 + rnd() * 6, a = e.yaw + (rnd() - .5) * .5; const f = { x: +(e.x + Math.sin(a) * r).toFixed(1), z: +(e.z + Math.cos(a) * r).toFixed(1) }; hooks.fx({ s: 'flame', ...f }, 1); } if (e.t <= 0) { e.s = 'stalk'; e.cd = 1; e.bc = 13; } return; }
  e.s = 'stalk'; if (e.cd <= 0) { if (low && e.bc <= 0 && d < 14) { e.s = 'breath'; e.t = 3.3; return; } if (d < 5 && Math.abs(angDiff(e.yaw, y)) < 1) { e.s = 'sweep'; e.t = .85 / mad; e.did = 0; return; } if (d > 6.5) { e.s = 'aim'; e.t = 1.15 / mad; hooks.fx({ s: 'snortb', x: e.x, z: e.z }, 1); return; } }
  if (d > 3.6) { e.an = AN.walk; walk(e, y, H.sp * mad, dt, 1.7, -.6); } else { e.an = AN.idle; e.yaw += clamp(angDiff(e.yaw, y), -1.5 * dt, 1.5 * dt); }
}

// ---------- who lives where
let homes = []; const homesReset = () => { homes = makeHomes(); };
function makeHomes() { const L = [], add = (k, n, ok) => { let c = 0; for (let i = 0; i < 900 && c < n; i++) { const x = (hash(i, k.length, 401) - .5) * 440, z = (hash(i, k.length, 402) - .5) * 430, h = heightAt(x, z); if (h < 1.8 || h > 32 || Wd.slopeAt(x, z) > .5 || !ok(x, z) || L.some(o => o.k === k && hyp(o.x - x, o.z - z) < 34) || hyp(x, z - 189) < 40 || hyp(x - 4, z + 158) < 45) continue; L.push({ k, x, z, id: null, next: 0 }); c++; } }; add('deer', 12, (x, z) => Wd.woods(x, z) < .2); add('boar', 12, (x, z) => Wd.woods(x, z) > .4); for (let i = 0; i < 7; i++) L.push({ k: 'bird', x: PLACES.lake.x + Math.cos(i) * 24, z: PLACES.lake.z + Math.sin(i) * 24, id: null, next: 0 }); return L; }
let st = 0, slow = 0, clk = 0, wolfT = 0, kobT = 0;
export function tick(dt) {
  const W = G.W; if (!W) return; if (todo.length) { const now = todo.filter(d => d[0] <= G.now); if (now.length) { todo = todo.filter(d => d[0] > G.now); for (const d of now) if (d[2] === W) d[1](); } } const was = W.t; W.t += dt / DAY; const pls = alive();
  if (W.t >= 1) { W.t -= 1; W.day++; emit({ k: 'clk', t: W.t, d: W.day }); } if (was < .665 && W.t >= .665) { flag('dusk', 'night'); hooks.toPlayer('all', { k: 'toast', t: W.day % 5 === 0 ? 'A king howls in the hills tonight.' : 'Night is falling.' }); }
  if (pls.length && pls.every(([, p]) => p.sleep) && (W.t > .62 || W.t < .01)) { sleepT += dt; if (sleepT > 3.2) { sleepT = 0; W.day += W.t > .5 ? 1 : 0; W.t = .03; emit({ k: 'clk', t: W.t, d: W.day }); for (const e of [...G.ents.values()]) if (e.k === 'wolf' || e.k === 'lycaon' || (e.k === 'kobalos' && !e.loot)) kill(e); hooks.toPlayer('all', { k: 'slept' }); if (!W.q.slept) { emit({ k: 'q', q: { slept: 1 } }); hooks.toPlayer('all', { k: 'hermes', key: 'hunt' }); } } } else sleepT = 0;
  if (W.q.slept !== 1 && W.day > 1 && W.t > .04) { emit({ k: 'q', q: { slept: 1 } }); hooks.toPlayer('all', { k: 'hermes', key: 'hunt' }); }
  if (W.q.armed && W.q.slept && !W.q.explore && !W.q.temple) flag('explore', 'explore');
  clk += dt; if (clk > 5) { clk = 0; hooks.broadcast({ k: 'clk', t: W.t, d: W.day }); }
  for (const e of [...G.ents.values()]) { const [, d] = nearest(e.x, e.z); if (d > 150 && e.k !== 'boss') { if (e.k === 'hind') hind(e, dt); continue; } AI[e.k](e, dt); }
  st += dt; if (st < 1) return; st = 0; fireP = Object.values(W.pieces).filter(p => PIECES[p.k].light);
  const cnt = k => { let n = 0; for (const e of G.ents.values()) if (e.k === k) n++; return n; }, night = isNight(W.t);
  for (const h of homes) { const e = h.id && G.ents.get(h.id); if (h.id && !e) { h.id = null; h.next = absT() + (h.k === 'bird' ? .5 : .22); } const [, d] = nearest(h.x, h.z); if (e) { if (d > 185 && !e.tg) { G.ents.delete(e.id); h.id = null; } continue; } if (d < 135 && d > (h.k === 'bird' ? 30 : 34) && absT() > h.next) { if (Object.values(W.pieces).some(p => hyp(p.x - h.x, p.z - h.z) < 14)) continue; h.id = spawn(h.k, h.x + (rnd() - .5) * 6, h.z + (rnd() - .5) * 6, h.k === 'bird' ? { y: 11 } : {}).id; if (h.k === 'bird') G.ents.get(h.id).y = 11; } }
  const ring = (p, r0, r1, ok) => { for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = r0 + rnd() * (r1 - r0), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = heightAt(x, z); if (h < 1 || h > 34 || Math.abs(x) > 235 || Wd.slopeAt(x, z) > .8 || firesAt(x, z, 14) || (ok && !ok(x, z)) || nearest(x, z)[1] < r0 * .8) continue; return [x, z]; } return null; };
  if (night && !boss()) { wolfT -= 1; if (wolfT <= 0 && cnt('wolf') < Math.min(6, 1 + W.day + pls.length)) { wolfT = 34 + rnd() * 30; const c = pls[rnd() * pls.length | 0]; if (c) { const s = ring(c[1], 32, 50); if (s) { hooks.fx({ s: 'howl', x: s[0], z: s[1] }, 1); const n = W.day < 2 ? 2 : ri(2, 3); for (let i = 0; i < n; i++) { const w = spawn('wolf', s[0] + ri(-3, 3), s[1] + ri(-3, 3)); w.hx = lerp(s[0], c[1].x, .6); w.hz = lerp(s[1], c[1].z, .6); } } } }
    if (W.day % 5 === 0 && W.lyc !== W.day && W.t > .74) { const c = pls[0], s = c && ring(c[1], 40, 60); if (s) { W.lyc = W.day; const e = spawn('lycaon', ...s); e.tg = c[0]; e.s = 'chase'; hooks.fx({ s: 'howl', x: s[0], z: s[1], big: 1 }, 1); hooks.toPlayer('all', { k: 'toast', t: 'Lycaon, the wolf king, has your scent.', bad: 1 }); } } }
  kobT -= 1; if (kobT <= 0) { kobT = 22 + rnd() * 25; const c = pls[rnd() * pls.length | 0]; if (c && cnt('kobalos') < 1 + (pls.length > 2 ? 1 : 0) && W.t > .5 && !boss()) { const s = ring(c[1], 24, 38, (x, z) => Wd.woods(x, z) > .25); if (s) spawn('kobalos', ...s); } }
  if (!W.q.temple && pls.some(([, p]) => hyp(p.x - PLACES.temple.x, p.z - PLACES.temple.z) < 17)) { flag('temple', 'temple'); hooks.toPlayer('all', { k: 'codex', id: 'artemis' }); }
  if (W.q.temple && !W.q.returned && !cnt('hind') && !(W.hind && W.hind.until > absT())) { let b = 0, bd = 0; Wd.HIND_PTS.forEach((p, i) => { const d = nearest(p[0], p[1])[1]; if (i !== 3 && i !== 8 && d < 1e8 && d > bd && d < 190) { bd = d; b = i; } }); const e = spawn('hind', ...Wd.HIND_PTS[b]); e.at = b; W.hind = null; W.trail = []; }
  slow++; if (slow % 5 === 0) { const n = [], tr = [], T = absT(); for (const i in W.taken) if (W.taken[i] < T) { const o = Wd.nodes.get(i); if (o && nearest(o.x, o.z)[1] > 16) n.push(i); } for (const i in W.trees) if (W.trees[i][1] < T) { const o = Wd.trees.get(i); if (o && nearest(o.x, o.z)[1] > 20 && !Object.values(W.pieces).some(p => hyp(p.x - o.x, p.z - o.z) < 4)) tr.push(i); } if (n.length || tr.length) emit({ k: 'grow', n: n.slice(0, 60), tr: tr.slice(0, 40) }); }
}
let sleepT = 0;
export const bossEnt = boss;
