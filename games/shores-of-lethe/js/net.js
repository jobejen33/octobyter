// Playing together. One computer hosts; the others connect to it and nobody gets in without the host's yes.
// On a normal website players connect straight to each other (Trystero). Inside Claude it uses Claude's own live room.
import { G, cleanName } from './data.js';
import * as Sim from './sim.js';
import { startMe } from './player.js';

export const cb = { status() { }, pending() { }, joined() { }, ended() { }, fx() { }, saved() { return null; } };
export const MAX = 4; let N = null; const VER = 1;
export const state = () => N;
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () => { const r = new Uint32Array(8); crypto.getRandomValues(r); return [...r].map(v => ABC[v % ABC.length]).join(''); };
export const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const showCode = c => c.slice(0, 4) + '-' + c.slice(4);
export const deviceId = () => { let d = null; try { d = localStorage.getItem('lethe-device'); } catch (e) { } if (!d) { d = 'd' + newCode() + newCode(); try { localStorage.setItem('lethe-device', d); } catch (e) { } } return d; };
async function roomKey(code, pw) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`shores-of-lethe|${code}|${pw}`)); return [...new Uint8Array(b)].slice(0, 14).map(x => x.toString(16).padStart(2, '0')).join(''); }

async function webTransport(name, pw) {
  const { joinRoom } = await import('../lib/trystero.js'); const cfg = { appId: 'octobyter-shores-of-lethe', identity: 'none', password: pw }; if (window.LETHE_RELAYS) cfg.relayConfig = { urls: window.LETHE_RELAYS };
  const room = joinRoom(cfg, name), act = room.makeAction('m'), T = { kind: 'web', ids: new Set(), msg() { }, left() { }, came() { } }; act.onMessage((d, c) => { T.ids.add(c.peerId); T.msg(c.peerId, d); }); room.onPeerJoin(({ peerId }) => { T.ids.add(peerId); T.came(peerId); }); room.onPeerLeave(({ peerId }) => { T.ids.delete(peerId); T.left(peerId); });
  T.send = (d, to) => { const t = (to || [...T.ids]).filter(i => T.ids.has(i)); if (t.length) act.send(d, { target: t }).catch(() => { }); }; T.leave = () => { try { room.leave(); } catch (e) { } }; return T;
}
async function claudeTransport(room, name) { // messages here may be at most 4 KB and about 40 a second, so big ones are cut up and queued
  const r = await room.join(name), T = { kind: 'claude', ids: new Set(), msg() { }, left() { }, came() { } }, q = [], parts = new Map(); let sid = 0; const mine = m => m.sameTab;
  r.on('m', m => { if (mine(m) || !m.data) return; const d = m.data, me = (r.peers().find(p => p.sameTab) || {}).peer; if (d.to && !d.to.includes(me)) return; if (d.n === 1) { try { T.msg(m.peer, JSON.parse(d.s)); } catch (e) { } return; } const k = m.peer + d.i; let b = parts.get(k); if (!b) parts.set(k, b = { a: [], c: 0 }); if (b.a[d.x] == null) { b.a[d.x] = d.s; b.c++; } if (b.c === d.n) { parts.delete(k); try { T.msg(m.peer, JSON.parse(b.a.join(''))); } catch (e) { } } });
  r.onPeers(c => { for (const p of c.joined) if (!p.sameTab && p.kind === 'viewer') { T.ids.add(p.peer); T.came(p.peer); } for (const p of c.left) { T.ids.delete(p.peer); T.left(p.peer); } });
  T.send = (d, to) => { if (d.t === 'st' && q.length > 12) return; const s = JSON.stringify(d).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), L = 2600, n = Math.ceil(s.length / L), i = ++sid; for (let x = 0; x < n; x++) q.push({ to: to || null, i, x, n, s: s.slice(x * L, x * L + L) }); };
  const pump = setInterval(() => { const m = q.shift(); if (m) r.emit('m', m).catch(() => { }); }, 30); T.leave = () => { clearInterval(pump); r.leave().catch(() => { }); }; return T;
}

export async function open(code, pw, isHost) {
  if (!crypto.subtle) throw new Error('This page needs a secure address (https) for online play.'); const name = 'sl-' + await roomKey(code, pw); let T = null, room = null;
  if (window.claude && window.claude.use) { room = await Promise.race([window.claude.use('room').catch(() => null), new Promise(r => setTimeout(() => r(null), 9000))]); if (!room) throw new Error('Online play is not available in this view. Open the game on the Octobyter website instead.'); }
  T = room ? await claudeTransport(room, name) : await webTransport(name, pw);
  N = { T, code, pw, host: isHost, hostId: null, ok: new Map(), pend: new Map(), ban: new Set(), log: [], seq: 0, rid: 0, wait: new Map(), done: new Map(), hi: 0, last: G.now, t: 0, buf: new Map(), names: new Map() }; T.msg = onMsg; T.left = onLeft; G.net = { req }; return N;
}
export function close(why) { if (!N) return; const n = N; N = null; if (n.host) n.T.send({ t: 'end' }); else if (n.hostId) n.T.send({ t: 'bye' }, [n.hostId]); setTimeout(() => n.T.leave(), 250); G.net = null; for (const id of [...G.pl.keys()]) if (id !== 'me') G.pl.delete(id); if (!n.host) cb.ended(why); }
function onLeft(id) { if (!N) return; if (N.host) { N.pend.delete(id); if (N.ok.has(id)) { const nm = N.ok.get(id).name; N.ok.delete(id); G.pl.delete(id); Sim.hooks.toPlayer('all', { k: 'toast', t: `${nm} left.` }); } cb.pending(); } else if (id === N.hostId) close(N.in ? 'The host closed the world.' : 'The host left.'); }

// ---------- host
export function approve(id) { const p = N && N.pend.get(id); if (!p || N.ok.size + 1 >= MAX) return; N.pend.delete(id); N.ok.set(id, p); G.pl.set(id, { name: p.name, look: p.look, dev: p.dev, x: 0, y: 2, z: 190, yaw: Math.PI, an: 'idle', eq: {}, hp: 25, mx: 25, aboard: true }); welcome(id); Sim.hooks.toPlayer('all', { k: 'toast', t: `${p.name} has washed ashore.` }); cb.pending(); }
export function refuse(id) { const p = N && N.pend.get(id); if (!p) return; N.pend.delete(id); N.ban.add(p.dev); N.T.send({ t: 'no', why: 'The host said no.' }, [id]); cb.pending(); }
export function kick(id) { const p = N && N.ok.get(id); if (!p) return; N.ok.delete(id); G.pl.delete(id); N.ban.add(p.dev); N.ban.add(id); N.T.send({ t: 'no', why: 'The host removed you from this world.' }, [id]); Sim.hooks.toPlayer('all', { k: 'toast', t: `${p.name} was removed.` }); cb.pending(); }
const welcome = id => N.T.send({ t: 'in', v: VER, n: N.seq, w: JSON.stringify(G.W), hn: G.me.name }, [id]);
const oks = () => [...N.ok.keys()];
const pack = p => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +(p.yaw % 6.2832).toFixed(2), p.an, Math.round(p.hp), Math.round(p.mx), (p.dead ? 1 : 0) | (p.sleep ? 2 : 0) | (p.cr ? 4 : 0) | (p.bl ? 8 : 0) | (p.aboard ? 16 : 0), +(p.dr || 0).toFixed(2), +(p.nz || 0).toFixed(2), +(p.pt || 0).toFixed(2), p.eq && p.eq.h || 0, p.eq && p.eq.o || 0, p.eq && p.eq.b || 0, p.eq && p.eq.c || 0];
const NUM = v => typeof v === 'number' && isFinite(v) ? v : 0;
function unpack(p, a) { if (!Array.isArray(a)) return; p.x = NUM(a[0]); p.y = NUM(a[1]); p.z = NUM(a[2]); p.yaw = NUM(a[3]); p.an = String(a[4]); p.hp = NUM(a[5]); p.mx = NUM(a[6]) || 25; const f = a[7] | 0; p.dead = !!(f & 1); p.sleep = !!(f & 2); p.cr = !!(f & 4); p.bl = !!(f & 8); p.aboard = !!(f & 16); p.dr = NUM(a[8]); p.nz = NUM(a[9]); p.pt = NUM(a[10]); p.eq = { h: a[11] || undefined, o: a[12] || undefined, b: a[13] || undefined, c: a[14] || undefined }; }
const cleanLook = l => ({ tunic: (l && l.tunic | 0) % 6, hair: (l && l.hair | 0) % 4, style: (l && l.style | 0) % 4 });

function onMsg(from, m) {
  if (!N || !m || typeof m !== 'object') return;
  if (N.host) {
    if (m.t === 'hi') { const dev = String(m.dev || '').slice(0, 40), name = cleanName(m.name) || 'Traveler'; if (N.ban.has(from) || N.ban.has(dev)) return N.T.send({ t: 'no', why: 'The host removed you from this world.' }, [from]); if (m.v !== VER) return N.T.send({ t: 'no', why: 'Your copies of the game are different versions. Both reload the page and try again.' }, [from]); if (N.ok.has(from)) { if (G.now - (N.ok.get(from).re || -9) > 6) { N.ok.get(from).re = G.now; welcome(from); } return; } if (N.ok.size + 1 >= MAX) return N.T.send({ t: 'no', why: 'This world is full.' }, [from]); if (!N.pend.has(from)) { if (N.pend.size > 5) return; N.pend.set(from, { name, dev, look: cleanLook(m.look) }); cb.pending(1); } N.T.send({ t: 'host', name: G.me.name }, [from]); return; }
    if (!N.ok.has(from)) return; const p = G.pl.get(from); if (!p) return; p.at = G.now;
    if (m.t === 'me') unpack(p, m.s); if (m.t === 'bye') onLeft(from);
    if (m.t === 'rq') { let d = N.done.get(from); if (!d) N.done.set(from, d = new Set()); N.T.send({ t: 'ak', i: m.i }, [from]); if (!d.has(m.i)) { d.add(m.i); if (d.size > 400) d.delete(d.values().next().value); Sim.handle(from, String(m.k), m.a || {}); } }
    if (m.t === 'need') { const f = N.log.findIndex(l => l.n === m.n); if (f < 0) welcome(from); else for (const l of N.log.slice(f, f + 80)) N.T.send(l, [from]); } return;
  }
  if (N.hostId && from !== N.hostId) return;
  if (m.t === 'host' && !N.in) { N.hostId = from; N.last = G.now; cb.status(`Waiting for ${cleanName(m.name)} to let you in…`); }
  if (m.t === 'no' && (N.hostId === from || !N.hostId)) { N.hostId = from; close(String(m.why).slice(0, 120)); return; }
  if (m.t === 'in') { N.hostId = from; N.last = G.now; let W; try { W = JSON.parse(m.w); } catch (e) { return; } const first = !N.in; N.in = true; N.seq = m.n; N.buf.clear(); Sim.loadWorld(W); if (first) { startMe(cb.saved(W.id)); cb.joined(); } return; }
  if (!N.in) return; N.last = G.now;
  if (m.t === 'd') { if (m.n <= N.seq) return; N.buf.set(m.n, m.d); while (N.buf.has(N.seq + 1)) { N.seq++; const d = N.buf.get(N.seq); N.buf.delete(N.seq); Sim.apply(d); } if (N.buf.size && G.now - (N.ask || 0) > .7) { N.ask = G.now; N.T.send({ t: 'need', n: N.seq + 1 }, [N.hostId]); } }
  if (m.t === 'st') { const seen = new Set(); for (const a of m.e) { seen.add(a[0]); let e = G.ents.get(a[0]); if (!e) { e = { id: a[0], k: a[1], dead: 0 }; G.ents.set(e.id, e); e.x = a[2]; e.y = a[3]; e.z = a[4]; e.yaw = a[5]; } e.x = a[2]; e.y = a[3]; e.z = a[4]; e.yaw = a[5]; e.hp = a[6]; e.max = a[7]; e.an = a[8]; e.tg = a[9] ? 'x' : null; } for (const id of G.ents.keys()) if (!seen.has(id)) G.ents.delete(id); const ps = new Set(['me']); for (const [id, s, name, look] of m.p) { if (id === m.you) continue; ps.add(id); let p = G.pl.get(id); if (!p) G.pl.set(id, p = { name: cleanName(name), look: cleanLook(look), x: 0, y: 0, z: 0, yaw: 0, eq: {} }); unpack(p, s); } for (const id of [...G.pl.keys()]) if (!ps.has(id)) G.pl.delete(id); if (m.n > N.seq && !N.buf.size && G.now - (N.ask || 0) > 1.2) { N.ask = G.now; N.T.send({ t: 'need', n: N.seq + 1 }, [N.hostId]); } }
  if (m.t === 'm') Sim.hooks.onMsg(m.m); if (m.t === 'fx') cb.fx(m.f); if (m.t === 'ak') N.wait.delete(m.i); if (m.t === 'end') close('The host closed the world.');
}
function req(k, a) { if (!N || !N.in) return; const i = ++N.rid, m = { t: 'rq', i, k, a }; if (k !== 'shot' && k !== 'swing') N.wait.set(i, { m, at: G.now }); N.T.send(m, [N.hostId]); }

Sim.hooks.toPlayer = (pid, m) => { if (pid === 'me' || pid === 'all') Sim.hooks.onMsg(m); if (N && N.host && pid !== 'me') N.T.send({ t: 'm', m }, pid === 'all' ? oks() : [pid]); };
Sim.hooks.local = f => cb.fx(f);
Sim.hooks.fx = (f, _, except) => { if (except !== 'me') cb.fx(f); if (N && N.host) { const to = oks().filter(i => i !== except); if (to.length) N.T.send({ t: 'fx', f: f.pid === 'me' ? { ...f, pid: 'H' } : f }, to); } };
Sim.hooks.broadcast = d => { if (!N || !N.host) return; N.seq++; const l = { t: 'd', n: N.seq, d }; N.log.push(l); if (N.log.length > 500) N.log.splice(0, 200); if (N.ok.size) N.T.send(l, oks()); };

export function tick(dt) {
  if (!N) return; N.t += dt;
  if (!N.host && !N.in) { N.hi -= dt; if (N.hi <= 0) { N.hi = 1.6; N.T.send({ t: 'hi', v: VER, name: G.cfg.name, dev: deviceId(), look: G.cfg.look }); } if (N.t > 45 && !N.hostId) close('No world found with that code and password. Check both with the host, and that the host is in the game.'); return; }
  N.s = (N.s || 0) + dt; if (N.s < .1) return; N.s = 0;
  if (N.host) { if (!N.ok.size) return; const e = []; for (const o of G.ents.values()) e.push([o.id, o.k, +o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2), +(o.yaw % 6.2832).toFixed(2), Math.round(o.hp), o.max, o.an, o.tg ? 1 : 0]); const p = [['H', pack(G.me), G.me.name, G.me.look]]; for (const id of N.ok.keys()) { const q = G.pl.get(id); if (q) p.push([id, pack(q), q.name, q.look]); } for (const id of N.ok.keys()) N.T.send({ t: 'st', n: N.seq, e, p, you: id }, [id]); for (const id of [...N.ok.keys()]) { const q = G.pl.get(id); if (q && q.at && G.now - q.at > 20) { N.T.send({ t: 'no', why: 'Connection lost.' }, [id]); onLeft(id); } } }
  else { N.T.send({ t: 'me', s: pack(G.me) }, [N.hostId]); for (const w of N.wait.values()) if (G.now - w.at > 2) { w.at = G.now; N.T.send(w.m, [N.hostId]); } if (G.now - N.last > 15) close('Lost the connection to the host.'); }
}
