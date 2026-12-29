// Draws the world: land, water, sky, light, plants, buildings, creatures, sparks and smoke.
import { G, clamp, lerp, smooth, hash, dist2, DAYLIGHT, MOBS, NODES, TREES, PIECES } from './data.js';
import * as Wd from './world.js';
import * as Mo from './models.js';
const T = Mo.T, { HALF, CELL, NV, H, heightAt } = Wd;

export let R, scene, cam; let sun, hemi, sky, water, hTex, grass, chunks = [], lamps = [];
const col = new T.Color(), cC = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), v2 = new T.Vector3(), one = new T.Vector3(1, 1, 1), ZERO = new T.Matrix4().makeScale(0, 0, 0);
export const env = { t: .3, night: 0, storm: 0, fog: new T.Color(), sunDir: new T.Vector3() };

export function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); scene.fog = new T.Fog(0xbcd3dc, 70, 330); cam = new T.PerspectiveCamera(62, 1, .12, 1500);
  hemi = new T.HemisphereLight(0xcfe4f2, 0x7b6a4a, 1); scene.add(hemi); sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -52; sc.right = sc.top = 52; sc.near = 1; sc.far = 260;
  for (let i = 0; i < 5; i++) { const l = new T.PointLight(0xff9a45, 0, 15, 1.7); scene.add(l); lamps.push(l); }
  makeLand(); makeSky(); makeWater(); makePlants(); makeGrass(); makeMarks(); makeBits(); quality(); resize();
}
export function quality() {
  const lo = G.cfg.gfx === 'low'; R.setPixelRatio(Math.min(devicePixelRatio || 1, lo ? 1 : 1.75) * (lo ? .85 : 1)); sun.castShadow = !lo; sun.shadow.mapSize.set(2048, 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  scene.fog.far = lo ? 190 : 330; cam.far = 1500; grass.visible = !lo; R.shadowMap.needsUpdate = true; resize();
}
export function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); R.getDrawingBufferSize(res2.value); }

// ---------- land
function landColor(x, z, h, sl, out) {
  const w = Wd.woods(x, z), n = hash(Math.round(x), Math.round(z), 60), rd = Wd.riverDist(x, z), al = Math.hypot(x - 4, z + 158), tp = Math.hypot(x - 118, z + 86);
  out.set(0x8ea64f); out.lerp(col.set(0xb9ad5c), smooth(.35, .9, hash(Math.floor(x / 14), Math.floor(z / 14), 61)) * .5); out.lerp(col.set(0x5f7d3c), w * .8); if (al < 46) out.lerp(col.set(0xb7a35c), .75 * (1 - smooth(26, 46, al))); if (tp < 24) out.lerp(col.set(0xc9bd98), .7 * (1 - smooth(13, 24, tp)));
  const bf = Math.max(1 - Math.hypot(x + 34, z - 124) / 22, 1 - Math.hypot(x - 128, z - 20) / 20, 1 - Math.hypot(x - 52, z - 150) / 15); if (bf > 0) out.lerp(col.set(0xcfae58), Math.min(.7, bf * 1.6));
  out.lerp(col.set(0xe2cf9e), 1 - smooth(z > 150 ? 1.5 : .5, z > 150 ? 2.6 : 1.3, h)); if (h < 0) out.lerp(col.set(0x9c9268), smooth(0, -2.5, h)); if (rd < 13 && h > -.6 && z < 175) out.lerp(col.set(0xb5a372), .5 * (1 - smooth(5, 13, rd)));
  if (h > 22 && Math.abs(x) + Math.abs(z) > 190) out.lerp(col.set(0x8c9a5a), smooth(22, 34, h) * .5); out.lerp(col.set(0xb5a78e).lerp(cC.set(0xcfc6b4), smooth(20, 52, h)), smooth(.6, 1.0, sl)); out.multiplyScalar(.93 + n * .14);
}
function makeLand() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), C = 32;
  for (let cz = 0; cz < 8; cz++) for (let cx = 0; cx < 8; cx++) { const g = new T.BufferGeometry(), n = C + 1; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * n * 3), 3)); const ix = [];
    for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const a = z * n + x; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } g.setIndex(ix); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.userData = { cx, cz }; scene.add(m); chunks.push(m); fillChunk(m); }
}
function fillChunk(m) {
  const { cx, cz } = m.userData, p = m.geometry.attributes.position, c = m.geometry.attributes.color, o = new T.Color(); let k = 0;
  for (let z = 0; z <= 32; z++) for (let x = 0; x <= 32; x++, k++) { const ix = cx * 32 + x, iz = cz * 32 + z, wx = ix * CELL - HALF, wz = iz * CELL - HALF, h = H[iz * NV + ix]; p.setXYZ(k, wx, h, wz); landColor(wx, wz, h, Wd.slopeAt(wx, wz), o); c.setXYZ(k, o.r, o.g, o.b); }
  p.needsUpdate = c.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
}
export function landChanged(keys) { const s = new Set(); for (const k of keys) { const ix = k % NV, iz = k / NV | 0; for (const a of [ix, ix - 1]) for (const b of [iz, iz - 1]) { const cx = a >> 5, cz = b >> 5; if (cx >= 0 && cz >= 0 && cx < 8 && cz < 8) s.add(cz * 8 + cx); } } for (const i of s) fillChunk(chunks[i]); hTex.needsUpdate = true; gx0 = 1e9; }
export function landReset() { chunks.forEach(fillChunk); hTex.needsUpdate = true; gx0 = 1e9; }

// ---------- sky and sea
function makeSky() {
  sky = new T.Mesh(new T.SphereGeometry(1200, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, sd: { value: new T.Vector3() }, md: { value: new T.Vector3() }, sc: { value: new T.Color() }, ng: { value: 0 }, st: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,hor,sd,md,sc; uniform float ng,st,t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 D=normalize(d); float y=max(D.y,0.); vec3 c=mix(hor,top,pow(y,.55)); float s=max(dot(D,sd),0.); c+=sc*(pow(s,900.)*3.+pow(s,28.)*.28+pow(s,5.)*.16)*(1.-st); float m=max(dot(D,md),0.); c+=vec3(.85,.92,1.)*(smoothstep(.99935,.9996,m)*1.5+pow(m,120.)*.12)*ng;
        if(D.y>.0){ vec2 g=D.xz/(D.y+.25)*60.; vec2 i=floor(g); float r=h(i); if(r>.982){ vec2 f=fract(g)-.5; c+=vec3(.9,.95,1.)*ng*smoothstep(.16,.0,length(f))*(.55+.45*sin(t*2.+r*900.)); }
          vec2 p=D.xz/(D.y+.18)*1.5+t*.004; float f=n(p)*.5+n(p*2.1)*.28+n(p*4.3)*.15+n(p*9.)*.07; float k=smoothstep(mix(.56,.2,st),mix(.8,.62,st),f)*smoothstep(.0,.22,D.y); vec3 cl=mix(mix(vec3(1.,.98,.94),sc*.5+.55,.45),hor*.9,.25)*(1.-.82*ng); cl=mix(cl,vec3(.16,.15,.19),st*.85); c=mix(c,cl,k*.78); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
}
function makeWater() {
  hTex = new T.DataTexture(H, NV, NV, T.RedFormat, T.FloatType); hTex.needsUpdate = true;
  water = new T.Mesh(new T.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hT: { value: hTex }, t: { value: 0 }, sd: { value: new T.Vector3() }, sc: { value: new T.Color() }, deep: { value: new T.Color() }, shal: { value: new T.Color() }, hor: { value: new T.Color() }, fr: { value: new T.Vector2() } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D hT; uniform float t; uniform vec3 sd,sc,deep,shal,hor; uniform vec2 fr;
      float g(ivec2 i){ return texelFetch(hT,clamp(i,ivec2(0),ivec2(256)),0).r; }
      float H(vec2 p){ vec2 q=(p+256.)*.5; if(q.x<0.||q.y<0.||q.x>256.||q.y>256.) return -9.; ivec2 i=ivec2(floor(q)); vec2 f=fract(q); return mix(mix(g(i),g(i+ivec2(1,0)),f.x),mix(g(i+ivec2(0,1)),g(i+ivec2(1,1)),f.x),f.y); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float wv(vec2 p){ return n(p*.35+t*.22)*.6+n(p*.9-t*.3)*.3+n(p*2.3+t*.55)*.14; }
      void main(){ float d=-H(w.xz); float D=distance(w,cameraPosition); vec2 e=vec2(.18+D*.004,0.); float a=wv(w.xz); vec3 N=normalize(vec3((a-wv(w.xz+e.xy))*1.1,e.x*2.2,(a-wv(w.xz+e.yx))*1.1)); vec3 V=normalize(cameraPosition-w);
        float f=.04+.96*pow(1.-max(dot(N,V),0.),4.); vec3 c=mix(shal,deep,smoothstep(.1,4.2,d)); c=mix(c,hor,f*.62); c+=sc*pow(max(dot(reflect(-sd,N),V),0.),140.)*1.1; float s=n(w.xz*1.7+t*.25);
        float fo=smoothstep(.34,.0,d+s*.2-.06)+smoothstep(.12,.0,abs(d-.55-.22*sin(t*.7+w.x*.05)))*smoothstep(.45,.75,s)*.55; c=mix(c,vec3(1.)*(.35+.65*length(sc)/1.4),clamp(fo,0.,1.)*.75); float al=mix(.62,.95,smoothstep(0.,2.6,d))*smoothstep(-.03,.05,d);
        c=mix(c,hor,smoothstep(fr.x,fr.y,D)); gl_FragColor=vec4(c,max(al,smoothstep(fr.x,fr.y,D)*step(0.,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); water.renderOrder = 2; scene.add(water);
}

// ---------- plants, drawn many at a time
const treeAt = new Map(), nodeAt = new Map(); let stumps, wind = { value: 0 }; export const see = { value: 0 }, res2 = { value: new T.Vector2(1, 1) };
const swayMat = (() => { const m = Mo.MAT.clone(); m.onBeforeCompile = s => { s.uniforms.wt = wind; s.uniforms.see = see; s.uniforms.rs = res2; s.fragmentShader = 'uniform float see; uniform vec2 rs;\n' + s.fragmentShader.replace('void main() {', 'void main() { { vec2 c = (gl_FragCoord.xy / rs - .5) * vec2(rs.x / rs.y, 1.); float k = smoothstep(.2, .42, length(c - vec2(-.06, -.02))); vec2 b = mod(gl_FragCoord.xy, 4.); float th = fract((b.x * 2. + b.y * 5.) / 8. + .06); if (1. / gl_FragCoord.w < see && th > k + .12) discard; }'); s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float sw=max(position.y-1.,0.)*.012; transformed.x+=sin(wt*1.3+instanceMatrix[3].x*.4+position.y*.5)*sw; transformed.z+=cos(wt*1.1+instanceMatrix[3].z*.4)*sw;\n#endif'); }; return m; })();
function makePlants() {
  const zones = new Map(); for (const t of Wd.trees.values()) { const k = `${Math.floor((t.x + HALF) / 86)},${Math.floor((t.z + HALF) / 86)},${t.t}`; if (!zones.has(k)) zones.set(k, []); zones.get(k).push(t); }
  const geo = [0, 1, 2, 3, 4].map(Mo.treeGeo);
  for (const list of zones.values()) { const im = new T.InstancedMesh(geo[list[0].t], swayMat, list.length); im.castShadow = im.receiveShadow = true; list.forEach((t, i) => { im.setMatrixAt(i, treeM(t)); treeAt.set(t.id, [im, i]); }); im.computeBoundingSphere(); scene.add(im); }
  const by = {}; for (const n of Wd.nodes.values()) (by[n.k] || (by[n.k] = [])).push(n);
  for (const k in by) { const im = new T.InstancedMesh(Mo.nodeGeo(k), Mo.MAT, by[k].length); im.castShadow = k === 'berry' || k === 'hive'; im.receiveShadow = true; im.frustumCulled = false; by[k].forEach((n, i) => { im.setMatrixAt(i, nodeM(n)); nodeAt.set(n.id, [im, i]); }); scene.add(im); }
  for (let k = 0; k < 3; k++) { const l = Wd.rocks.filter(r => r.k === k), im = new T.InstancedMesh(Mo.rockGeo(k), Mo.MAT, l.length); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; l.forEach((r, i) => im.setMatrixAt(i, m4.compose(v.set(r.x, r.y - .12, r.z), q.setFromEuler(e.set(0, r.r, 0)), v2.setScalar(r.s)))); scene.add(im); }
  stumps = new T.InstancedMesh(Mo.stumpGeo(), Mo.MAT, 600); stumps.count = 0; stumps.frustumCulled = false; stumps.receiveShadow = true; scene.add(stumps);
  const tp = Mo.temple(Wd.COLUMNS); tp.position.set(118, 20, -86); scene.add(tp); const al = Mo.altar(); al.position.set(4, 12.5, -158); scene.add(al);
  for (const s of Wd.STONES) { const m = new T.Mesh(Mo.standing(s.i), Mo.MAT); m.position.set(s.x, s.y, s.z); m.rotation.y = s.r; m.castShadow = m.receiveShadow = true; scene.add(m); }
  for (const h of Wd.HERMS) { const m = Mo.herm(); m.position.set(h.x, heightAt(h.x, h.z), h.z); m.rotation.y = Math.atan2(-h.x, 190 - h.z); scene.add(m); }
  for (let i = 0; i < 5; i++) { const g = new T.ConeGeometry(60 + i * 14, 34 + i * 9, 7, 2), a = g.attributes.position; for (let j = 0; j < a.count; j++) a.setX(j, a.getX(j) * (1 + hash(j, i, 3) * .5)); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x8b9a7a, flatShading: true })); m.position.set(-520 + i * 270, 6, 470 + (i % 2) * 110); scene.add(m); } // islands on the horizon
}
const treeM = t => m4.compose(v.set(t.x, t.y - .1, t.z), q.setFromEuler(e.set(0, t.r, 0)), v2.set(t.s, t.s, t.s));
const nodeM = n => m4.compose(v.set(n.x, n.y, n.z), q.setFromEuler(e.set(0, n.r, 0)), v2.setScalar(n.s));
const setI = (a, m) => { if (!a) return; a[0].setMatrixAt(a[1], m); a[0].instanceMatrix.needsUpdate = true; };
export function showNode(id, on) { const n = Wd.nodes.get(id); if (n) setI(nodeAt.get(id), on ? nodeM(n) : ZERO); }
export function showTree(id, on) { const t = Wd.trees.get(id); if (t) setI(treeAt.get(id), on ? treeM(t) : ZERO); }
export function setStumps(ids) { stumps.count = Math.min(600, ids.length); ids.slice(0, 600).forEach((id, i) => { const t = Wd.trees.get(id); if (t) stumps.setMatrixAt(i, m4.compose(v.set(t.x, t.y, t.z), q.setFromEuler(e.set(0, t.r, 0)), v2.setScalar(t.s * Wd.treeCol.get(id).r * 2.3))); }); stumps.instanceMatrix.needsUpdate = true; }
const falls = [];
export function fallTree(id, dir) { const t = Wd.trees.get(id); if (!t) return; const m = new T.Mesh(Mo.treeGeo(t.t), Mo.MAT); m.castShadow = true; m.position.set(t.x, t.y, t.z); m.scale.setScalar(t.s); const pv = new T.Group(); pv.position.copy(m.position); m.position.set(0, 0, 0); m.rotation.y = t.r; pv.add(m); scene.add(pv); falls.push({ pv, dir, t: 0, h: TREES[t.t].h * t.s }); }
export function shakeTree(id) { const a = treeAt.get(id), t = Wd.trees.get(id); if (a && t) falls.push({ sh: a, tr: t, t: 0 }); }

// ---------- grass that follows the camera
let gx0 = 1e9, gz0 = 1e9; const GN = 56, GS = 1.12;
function makeGrass() {
  const p = [], c = []; for (let i = 0; i < 5; i++) { const a = i * 1.3, r = .12 + (i % 3) * .07, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .24 + (i % 3) * .11, w = .05, dx = Math.cos(a * 2.1) * w, dz = Math.sin(a * 2.1) * w; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + dx * 2, h, z + dz * 3); c.push(.86, .86, .82, .86, .86, .82, 1.22, 1.2, 1.02); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.wt = wind; s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.x+=sin(wt*2.2+instanceMatrix[3].x*.7+instanceMatrix[3].z*.3)*position.y*.32;\n#endif').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
  grass = new T.InstancedMesh(g, m, GN * GN); grass.receiveShadow = true; grass.frustumCulled = false; grass.setColorAt(0, col.set(0xffffff)); scene.add(grass);
}
function moveGrass(x, z) {
  if (!grass.visible || Math.hypot(x - gx0, z - gz0) < 3) return; gx0 = x; gz0 = z; const bx = Math.round(x / GS), bz = Math.round(z / GS), o = new T.Color(); let k = 0;
  for (let j = -GN / 2; j < GN / 2; j++) for (let i = -GN / 2; i < GN / 2; i++, k++) { const cx = bx + i, cz = bz + j, r1 = hash(cx, cz, 71), r2 = hash(cx, cz, 72), wx = (cx + r1) * GS, wz = (cz + r2) * GS, d = Math.hypot(wx - x, wz - z), h = heightAt(wx, wz); let s = (1 - smooth(21, 31, d)) * (.7 + r1 * .75);
    if (h < 1.7 || s < .05 || Math.hypot(wx - 118, wz + 86) < 13.5 || Wd.riverDist(wx, wz) < 6.5) { grass.setMatrixAt(k, ZERO); continue; } const sl = Wd.slopeAt(wx, wz); if (sl > .7 || Wd.solidsAt(wx, wz).some(p => !p.st && Math.hypot(p.x - wx, p.z - wz) < 1.6)) { grass.setMatrixAt(k, ZERO); continue; }
    grass.setMatrixAt(k, m4.compose(v.set(wx, h - .02, wz), q.setFromEuler(e.set(0, r2 * 6.28, 0)), v2.set(s, s * (.8 + r2 * .7), s))); landColor(wx, wz, h, 0, o); grass.setColorAt(k, o.multiplyScalar(1.12)); }
  grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true;
}

// ---------- buildings
const batches = new Map(), pcs = new Map(), fires = [];
class Batch {
  constructor(k) { this.k = k; this.ids = []; this.at = new Map(); this.grow(32); }
  grow(n) { const o = this.im; this.im = new T.InstancedMesh(Mo.pieceGeo(this.k), Mo.MATD, n); this.im.castShadow = this.im.receiveShadow = true; this.im.frustumCulled = false; this.im.count = 0; for (let i = 0; i < n; i++) this.im.setColorAt(i, col.set(0xffffff)); if (o) { for (let i = 0; i < this.ids.length; i++) { o.getMatrixAt(i, m4); this.im.setMatrixAt(i, m4); } this.im.count = this.ids.length; o.removeFromParent(); o.dispose(); } scene.add(this.im); this.max = n; }
  add(id, m) { if (this.ids.length >= this.max) this.grow(this.max * 2); const i = this.ids.length; this.ids.push(id); this.at.set(id, i); this.im.setMatrixAt(i, m); this.im.setColorAt(i, col.set(0xffffff)); this.im.count = i + 1; this.im.instanceMatrix.needsUpdate = this.im.instanceColor.needsUpdate = true; }
  del(id) { const i = this.at.get(id), l = this.ids.length - 1; if (i == null) return; if (i !== l) { this.im.getMatrixAt(l, m4); this.im.setMatrixAt(i, m4); this.ids[i] = this.ids[l]; this.at.set(this.ids[i], i); } this.ids.pop(); this.at.delete(id); this.im.count = l; this.im.instanceMatrix.needsUpdate = true; }
  tint(id, c) { const i = this.at.get(id); if (i != null) { this.im.setColorAt(i, c === 0xffffff ? col.set(c) : col.set(c).multiplyScalar(1.7).addScalar(.35)); this.im.instanceColor.needsUpdate = true; } }
}
const batch = k => { if (!batches.has(k)) batches.set(k, new Batch(k)); return batches.get(k); };
export function addPiece(p) { batch(p.k).add(p.id, m4.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.r, 0)), one)); if (p.k === 'door') { const g = new T.Group(), l = new T.Mesh(Mo.pieceGeo('leaf'), Mo.MAT); l.castShadow = l.receiveShadow = true; const h = new T.Group(); h.position.set(-.57, 0, 0); h.add(l); g.add(h); g.position.set(p.x, p.y, p.z); g.rotation.y = p.r; scene.add(g); pcs.set(p.id, { g, h, p }); } if (PIECES[p.k].light) fires.push(p); }
export function delPiece(p, fx) { batch(p.k).del(p.id); const d = pcs.get(p.id); if (d) { d.g.removeFromParent(); pcs.delete(p.id); } const i = fires.indexOf(p); if (i >= 0) fires.splice(i, 1); if (fx) puff(p.x, p.y + .8, p.z, 0xb59a74, 14, 1.6); }
export function clearPieces() { for (const b of batches.values()) { b.ids = []; b.at.clear(); b.im.count = 0; } for (const d of pcs.values()) d.g.removeFromParent(); pcs.clear(); fires.length = 0; }
let tinted = null; export function tintPiece(p, c) { if (tinted && (!p || tinted.id !== p.id)) { batch(tinted.k).tint(tinted.id, 0xffffff); tinted = null; } if (p) { batch(p.k).tint(p.id, c); tinted = p; } }
let ghost = null, gk = null; const gm = new T.MeshBasicMaterial({ color: 0x7fd8c0, transparent: true, opacity: .45, depthWrite: false });
export function showGhost(k, x, y, z, r, ok) { if (gk !== k) { if (ghost) ghost.removeFromParent(); gk = k; ghost = k ? new T.Mesh(Mo.pieceGeo(k), gm) : null; if (ghost) { ghost.renderOrder = 5; scene.add(ghost); } } if (ghost) { ghost.position.set(x, y, z); ghost.rotation.y = r; gm.color.set(ok ? 0x86e0b0 : 0xe0553a); } }

// ---------- sparks, dust, arrows, footprints
let pts, pn = 0; const PM = 900, pd = [];
function makeBits() {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PM * 3).fill(-999), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(PM * 3), 3)); g.setAttribute('sz', new T.BufferAttribute(new Float32Array(PM), 1)); for (let i = 0; i < PM; i++) pd.push({ l: 0 });
  pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float sz; attribute vec3 color; varying vec3 c; varying float a; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=sz*620./max(-p.z,.5); a=sz>0.?1.:0.; }', fragmentShader: 'varying vec3 c; varying float a; void main(){ float d=length(gl_PointCoord-.5); if(d>.5||a<.5) discard; gl_FragColor=vec4(c,smoothstep(.5,.2,d)*.85); }' })); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
}
export function bit(x, y, z, vx, vy, vz, c, s, l, gr = 0, fade = 1) { const i = pn++ % PM, d = pd[i]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.l = d.m = l; d.g = gr; d.f = fade; pts.geometry.attributes.color.setXYZ(i, ...col.set(c).toArray()); pts.geometry.attributes.color.needsUpdate = true; }
const rn = (a = 1) => (Math.random() - .5) * 2 * a;
export function puff(x, y, z, c, n = 10, p = 1.2) { for (let i = 0; i < n; i++) bit(x + rn(.3), y + rn(.3), z + rn(.3), rn(p), Math.random() * p, rn(p), c, .1 + Math.random() * .16, .5 + Math.random() * .5, 1.5); }
export function sparks(x, y, z, c, n = 12, p = 4) { for (let i = 0; i < n; i++) bit(x, y, z, rn(p), Math.random() * p, rn(p), c, .05 + Math.random() * .05, .25 + Math.random() * .4, 9); }
export const arrows = [];
export function addArrow(kind, x, y, z, vx, vy, vz, own) { const m = Mo.itemMesh(kind === 'feather' ? 'bfeather' : kind); if (kind === 'net') m.scale.setScalar(1.8); scene.add(m); const a = { kind, x, y, z, vx, vy, vz, own, m, t: 0, g: kind === 'feather' ? 2 : kind === 'net' ? 11 : 9 }; arrows.push(a); return a; }
let prints; const trail = [];
function makeMarks() { const g = new T.CircleGeometry(.13, 6).rotateX(-Math.PI / 2); prints = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), 240); prints.count = 0; prints.frustumCulled = false; prints.renderOrder = 1; scene.add(prints); }
export function setTrail(list) { trail.length = 0; trail.push(...list); let k = 0; for (let i = 0; i < list.length && k < 238; i++) { const [x, z, r] = list[i]; for (const s of [-1, 1]) { const px = x + Math.cos(r) * .16 * s + Math.sin(r) * .3 * s, pz = z - Math.sin(r) * .16 * s + Math.cos(r) * .3 * s, sc = .75 + .5 * i / list.length; prints.setMatrixAt(k++, m4.compose(v.set(px, heightAt(px, pz) + .05, pz), q.setFromEuler(e.set(0, r, 0)), v2.set(sc * .8, 1, sc * 1.25))); } } prints.count = k; prints.instanceMatrix.needsUpdate = true; }
const drops = new Map();
export function addDrop(d) { const m = Mo.itemMesh(d.i); m.scale.setScalar(.75); m.position.set(d.x, d.y + .3, d.z); scene.add(m); drops.set(d.id, { m, d }); } export function delDrop(id) { const o = drops.get(id); if (o) { o.m.removeFromParent(); drops.delete(id); } }
const graves = new Map(); export function addGrave(g) { const m = Mo.grave(); m.position.set(g.x, g.y, g.z); m.rotation.y = g.r || 0; scene.add(m); graves.set(g.id, m); } export function delGrave(id) { const m = graves.get(id); if (m) { m.removeFromParent(); graves.delete(id); puff(m.position.x, m.position.y + .5, m.position.z, 0xcfc6b0, 18, 1.5); } }
export function clearLoose() { for (const id of [...drops.keys()]) delDrop(id); for (const m of graves.values()) m.removeFromParent(); graves.clear(); arrows.forEach(a => a.m.removeFromParent()); arrows.length = 0; for (const o of mobs.values()) o.b.root.removeFromParent(); mobs.clear(); for (const o of folk.values()) dropFolk(o); folk.clear(); flames.forEach(f => f.m.removeFromParent()); flames.length = 0; }
const flames = []; export function addFlame(x, z, t = 10) { const m = new T.Mesh(new T.CircleGeometry(1.5, 9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2a1a10, transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(x, heightAt(x, z) + .06, z); scene.add(m); flames.push({ x, z, t, m, y: m.position.y }); }
export const flameList = flames;

// ---------- creatures and people
export const mobs = new Map(), folk = new Map(); const bodies = [];
function dropFolk(o) { o.h.root.removeFromParent(); if (o.tag) o.tag.remove(); }
export function syncMobs(dt) {
  for (const [id, en] of G.ents) { let o = mobs.get(id); if (!o) { const b = Mo.mob(en.k); scene.add(b.root); o = { b, x: en.x, y: en.y, z: en.z, yaw: en.yaw, sp: 0, fl: 0 }; mobs.set(id, o); }
    const k = G.host ? 1 : 1 - Math.pow(.00002, dt), px = o.x, pz = o.z; if (Math.hypot(en.x - o.x, en.z - o.z) > 12) { o.x = en.x; o.z = en.z; o.y = en.y; } o.x += (en.x - o.x) * k; o.y += (en.y - o.y) * k; o.z += (en.z - o.z) * k; let d = (en.yaw - o.yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; o.yaw += d * (1 - Math.pow(.001, dt)); if (dt > 0) o.sp = lerp(o.sp, Math.min(16, Math.hypot(o.x - px, o.z - pz) / dt), .2);
    const far = Math.hypot(o.x - cam.position.x, o.z - cam.position.z); o.b.root.visible = far < 210; if (!o.b.root.visible) continue; o.b.root.position.set(o.x, o.y, o.z); o.b.root.rotation.y = o.yaw; Mo.poseMob(o.b, en.an, dt, o.sp);
    if (o.fl > 0) { o.fl -= dt; o.b.root.traverse(m => { if (m.isMesh && m.material === Mo.MAT) m.material = HURT; }); o.red = 1; } else if (o.red) { o.red = 0; o.b.root.traverse(m => { if (m.isMesh && m.material === HURT) m.material = Mo.MAT; }); }
    if (en.k === 'hind' && Math.random() < dt * 9) bit(o.x + rn(.5), o.y + 1 + rn(.5), o.z + rn(.5), 0, .35, 0, 0xffe27a, .055, 1.1, -.1);
    if (en.k === 'boss' && en.an === Mo.AN.breath) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); for (let i = 0; i < 5; i++) bit(o.x + s * 4.2, o.y + 1.7, o.z + c * 4.2, s * 11 + rn(3), -1.5 + rn(1.2), c * 11 + rn(3), [0xffd36a, 0xff8a2a, 0xe0481c][i % 3], .3 + Math.random() * .3, .55, -1); } }
  for (const [id, o] of mobs) if (!G.ents.has(id)) { mobs.delete(id); if (o.gone) o.b.root.removeFromParent(); else bodies.push({ b: o.b, t: 0, x: o.x, y: o.y, z: o.z }); }
  for (let i = bodies.length - 1; i >= 0; i--) { const b = bodies[i]; b.t += dt; Mo.poseMob(b.b, Mo.AN.dead, dt, 0); b.b.root.position.y = Math.max(heightAt(b.x, b.z), Math.min(b.y, b.b.root.position.y - dt * (b.b.wings ? 6 : 0))) - Math.max(0, b.t - 3) * .4; if (b.t > 5) { b.b.root.removeFromParent(); bodies.splice(i, 1); } }
}
const HURT = Mo.MAT.clone(); HURT.emissive.set(0xa02010);
export function flash(id) { const o = mobs.get(id); if (o) o.fl = .13; } export function vanish(id, c = 0xffe27a) { const o = mobs.get(id); if (o) { o.gone = 1; puff(o.x, o.y + 1, o.z, c, 40, 2.4); } }
export function syncFolk(dt, tagRoot) {
  for (const [id, p] of G.pl) { let o = folk.get(id); const lk = JSON.stringify(p.look || {}); if (o && o.lk !== lk) { dropFolk(o); folk.delete(id); o = null; } if (!o) { o = { h: Mo.human(p.look), lk, x: p.x, y: p.y, z: p.z, yaw: p.yaw, sp: 0 }; scene.add(o.h.root); folk.set(id, o); if (id !== 'me' && tagRoot) { o.tag = document.createElement('div'); o.tag.className = 'tag'; o.tag.textContent = p.name; tagRoot.appendChild(o.tag); } }
    const me = p === G.me, k = me ? 1 : 1 - Math.pow(.00001, dt), px = o.x, pz = o.z; if (Math.hypot(p.x - o.x, p.z - o.z) > 10) { o.x = p.x; o.y = p.y; o.z = p.z; } o.x += (p.x - o.x) * k; o.y += (p.y - o.y) * k; o.z += (p.z - o.z) * k; let d = (p.yaw - o.yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; o.yaw += d * (1 - Math.pow(.00002, dt)); if (dt > 0) o.sp = lerp(o.sp, Math.min(12, Math.hypot(o.x - px, o.z - pz) / dt), .25);
    if (!me) p.swr = p.an === 'roll' ? (p.swr || 0) + dt / .52 : 0; if (!me && p.sw != null) { p.sw += dt / .55; if (p.sw > 1) p.sw = null; }
    o.h.root.position.set(o.x, o.y, o.z); o.h.root.rotation.y = o.yaw; Mo.setHeld(o.h, p.eq || {}); Mo.poseHuman(o.h, p.an, dt, o.sp, p); o.h.root.visible = !(me && G.camD < .9) && !p.aboard;
    if (o.tag) { v.set(o.x, o.y + 2.15, o.z).project(cam); const vis = v.z < 1 && Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 70; o.tag.style.display = vis ? '' : 'none'; if (vis) o.tag.style.transform = `translate(-50%,-100%) translate(${(v.x * .5 + .5) * innerWidth}px,${(-v.y * .5 + .5) * innerHeight}px)`; }
    if (p.eq && p.eq.h === 'torch' && !p.dead) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); p.lx = o.x + s * .45 - c * .3; p.lz = o.z + c * .45 + s * .3; if (Math.random() < dt * 30) bit(p.lx + s * .3, o.y + 1.45, p.lz + c * .3, rn(.15), .9, rn(.15), Math.random() < .5 ? 0xffb347 : 0xff7a2a, .1, .4, -1); } }
  for (const [id, o] of folk) if (!G.pl.has(id)) { dropFolk(o); folk.delete(id); }
}
export let herald = null, lady = null;
export function placeHermes(x, z, fx) { if (!herald) { herald = Mo.hermes(); scene.add(herald.root); } if (fx) puff(herald.root.position.x, herald.root.position.y + 1, herald.root.position.z, 0xf6f0e0, 24, 2); herald.x = x; herald.z = z; herald.root.visible = x != null; if (x != null) { herald.root.position.set(x, heightAt(x, z), z); if (fx) puff(x, heightAt(x, z) + 1, z, 0xf6f0e0, 24, 2); } }
export function showArtemis(sec) { if (!lady) { lady = Mo.artemis(); scene.add(lady.root); } lady.t = sec; lady.root.position.set(118, 20.6, -88.2 + 3.4); lady.root.visible = true; }

// ---------- time of day
const KEY = [ // when, sky top, horizon, sunlight, sun strength, sky-light strength
  [0, 0x3b5d94, 0xf3b184, 0xffb27a, 1.3, .75], [.08, 0x3f82c4, 0xf0d9b4, 0xffdcae, 2.3, 1.05], [.35, 0x2f7fcb, 0xc6dfe6, 0xfff3dc, 2.9, 1.25], [.58, 0x3a78bd, 0xecd9ae, 0xffe0a8, 2.5, 1.1], [.67, 0x47598f, 0xf09a5e, 0xff9a55, 1.5, .8], [.72, 0x1c2748, 0x5d5272, 0x9aa8e0, .45, .5], [.78, 0x0b1430, 0x1d2c4c, 0x9db8f0, .62, .5], [.95, 0x0b1430, 0x223150, 0x9db8f0, .62, .5], [1, 0x3b5d94, 0xf3b184, 0xffb27a, 1.0, .7]];
const cA = new T.Color(), cB = new T.Color(), pickC = (o, a, b, i, k) => o.set(a[i]).lerp(cB.set(b[i]), k);
export function daylight(t, dt) {
  env.t = t; let i = 0; while (i < KEY.length - 2 && t >= KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), U = sky.material.uniforms, w = water.material.uniforms; env.night = smooth(.68, .75, t) * (1 - smooth(.96, 1, t)); const st = env.storm;
  pickC(U.top.value, a, b, 1, k).lerp(cA.set(0x23252f), st * .8); pickC(U.hor.value, a, b, 2, k).lerp(cA.set(0x5a5552), st * .75); pickC(U.sc.value, a, b, 3, k); U.ng.value = env.night * (1 - st); U.st.value = st; U.t.value = G.now;
  const sa = t < DAYLIGHT ? Math.PI * (t / DAYLIGHT) : Math.PI * ((t - DAYLIGHT) / (1 - DAYLIGHT)), day = t < DAYLIGHT; env.sunDir.set(Math.cos(sa) * .9, Math.sin(sa) * .95 + .12, .42).normalize(); if (day) { U.sd.value.copy(env.sunDir); U.md.value.set(0, -1, 0); } else { U.md.value.copy(env.sunDir); U.sd.value.set(0, -1, 0); }
  sun.color.copy(U.sc.value); sun.intensity = lerp(a[4], b[4], k) * (1 - st * .55); hemi.intensity = lerp(a[5], b[5], k) * (1 - st * .3) * 1.35; hemi.color.copy(U.top.value).lerp(cA.set(0xffffff), .55); hemi.groundColor.set(0x8a7450).lerp(cA.set(0x2a3350), env.night * .8);
  scene.fog.color.copy(U.hor.value); env.fog.copy(U.hor.value); scene.fog.near = lerp(80, 22, Math.max(env.night * .6, st * .7)); const far = (G.cfg.gfx === 'low' ? 190 : 330); scene.fog.far = lerp(far, far * .55, Math.max(env.night * .5, st * .6)); R.setClearColor(U.hor.value);
  w.t.value = G.now; w.sd.value.copy(env.sunDir); w.sc.value.copy(sun.color).multiplyScalar(sun.intensity * .5); const lum = lerp(1, .22, env.night) * (1 - st * .35); w.deep.value.set(0x0f5a72).multiplyScalar(lum); w.shal.value.set(0x4fb9ad).multiplyScalar(lum); w.hor.value.copy(U.hor.value); w.fr.value.set(scene.fog.near, scene.fog.far);
}

let ft = 0;
export function update(dt, focus) {
  wind.value = G.now; sky.position.copy(cam.position); moveGrass(focus.x, focus.z);
  const tx = Math.round(focus.x * 4) / 4, tz = Math.round(focus.z * 4) / 4; sun.target.position.set(tx, focus.y, tz); sun.position.set(tx + env.sunDir.x * 120, focus.y + env.sunDir.y * 120, tz + env.sunDir.z * 120);
  // the five nearest fires get real light
  const L = []; for (const p of fires) L.push([p.x, p.y + (p.k === 'lamp' ? 1.65 : .75), p.z, p.k === 'hearth' ? 1.25 : 1, p]); for (const p of G.pl.values()) if (p.lx != null && p.eq && p.eq.h === 'torch') L.push([p.lx, p.y + 1.7, p.lz, 1.1]);
  L.sort((a, b) => Math.hypot(a[0] - focus.x, a[2] - focus.z) - Math.hypot(b[0] - focus.x, b[2] - focus.z)); lamps.forEach((l, i) => { const f = L[i]; if (!f || Math.hypot(f[0] - focus.x, f[2] - focus.z) > 70) { l.intensity = 0; return; } l.position.set(f[0], f[1] + .25, f[2]); l.intensity = f[3] * lerp(5, 17, Math.max(env.night, env.storm)) * (.88 + Math.sin(G.now * 9 + i * 2) * .06 + Math.sin(G.now * 23 + i) * .05); });
  ft += dt; if (ft > .05) { for (const f of L) if (f[4] && Math.hypot(f[0] - focus.x, f[2] - focus.z) < 45) { const big = f[4].k === 'hearth'; bit(f[0] + rn(big ? .24 : .05), f[1] - (big ? .5 : .1), f[2] + rn(big ? .24 : .05), rn(.12), big ? 1.1 : .8, rn(.12), [0xffd36a, 0xff9a3a, 0xf0581c][Math.random() * 3 | 0], big ? .2 : .11, big ? .6 : .4, -.6); if (big && Math.random() < .25) bit(f[0], f[1] + .7, f[2], rn(.2) + .2, .9, rn(.2), 0x8d8780, .3, 2.2, -.1); } ft = 0; }
  for (let i = flames.length - 1; i >= 0; i--) { const f = flames[i]; f.t -= dt; if (Math.random() < dt * 16) bit(f.x + rn(1.2), f.y, f.z + rn(1.2), 0, 1.5, 0, [0xffb347, 0xf0581c][Math.random() * 2 | 0], .26, .6, -1); if (f.t < 0) { f.m.material.opacity -= dt * .3; if (f.m.material.opacity <= 0) { f.m.removeFromParent(); flames.splice(i, 1); } } }
  const pa = pts.geometry.attributes; for (let i = 0; i < PM; i++) { const d = pd[i]; if (d.l <= 0) { if (pa.sz.array[i] !== 0) pa.sz.array[i] = 0; continue; } d.l -= dt; d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; pa.position.setXYZ(i, d.x, d.y, d.z); pa.sz.array[i] = d.l <= 0 ? 0 : d.s * Math.min(1, d.l / d.m * 1.6); } pa.position.needsUpdate = pa.sz.needsUpdate = true;
  for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.t += dt; if (f.sh) { const s = Math.max(0, .3 - f.t); if (!f.gone) { m4.compose(v.set(f.tr.x, f.tr.y - .1, f.tr.z), q.setFromEuler(e.set(Math.sin(f.t * 40) * s * .06, f.tr.r, 0)), v2.setScalar(f.tr.s)); if (G.W && !(G.W.trees[f.tr.id] && G.W.trees[f.tr.id][0] <= 0)) setI(f.sh, m4); } if (f.t > .3) falls.splice(i, 1); continue; }
    const a = Math.min(1.5, f.t * f.t * .85); f.pv.rotation.set(Math.cos(f.dir) * a, 0, -Math.sin(f.dir) * a); if (a >= 1.5 && !f.dn) { f.dn = 1; for (let j = 0; j < 5; j++) puff(f.pv.position.x + Math.sin(f.dir) * j * f.h / 5, f.pv.position.y + .4, f.pv.position.z + Math.cos(f.dir) * j * f.h / 5, 0xb9a37a, 7, 1.7); } if (f.t > 2.2) { f.pv.removeFromParent(); falls.splice(i, 1); } }
  for (const o of drops.values()) { o.m.rotation.y += dt * 1.3; o.m.position.y = o.d.y + .34 + Math.sin(G.now * 2 + o.d.x) * .06; }
  for (const d of pcs.values()) { const t = d.p.o ? -1.75 : 0; d.h.rotation.y += (t - d.h.rotation.y) * Math.min(1, dt * 9); }
  if (herald && herald.root.visible) { Mo.poseHuman(herald, 'idle', dt, 0, { eq: { h: 'staff' } }); herald.root.position.y = heightAt(herald.x, herald.z) + .12 + Math.sin(G.now * 1.7) * .08; herald.root.rotation.y = Math.atan2(focus.x - herald.x, focus.z - herald.z); if (Math.random() < dt * 4) bit(herald.x + rn(.5), herald.root.position.y + 1.4 + rn(.6), herald.z + rn(.5), 0, .3, 0, 0xfff2c0, .05, 1); }
  if (lady && lady.root.visible) { lady.t -= dt; Mo.poseHuman(lady, 'idle', dt, 0, {}); lady.root.rotation.y = Math.atan2(focus.x - 118, focus.z + 84.8); if (Math.random() < dt * 24) bit(lady.root.position.x + rn(1.1), 21 + Math.random() * 2.4, lady.root.position.z + rn(1.1), 0, .5, 0, 0xdce9ff, .06, 1.4, -.1); if (lady.t < 0) { lady.root.visible = false; puff(118, 22, -84.8, 0xdce9ff, 40, 2.5); } }
}
export function raftShow(p, crew) { // the raft with everyone on it, for the farewell
  const g = new T.Group(), m = new T.Mesh(Mo.pieceGeo('raft'), Mo.MATD); m.castShadow = m.receiveShadow = true; g.add(m); crew.forEach((c, i) => { const h = Mo.human(c.look); h.root.position.set([0, -.9, .9, 0][i], .3, [-1.7, -.4, -.4, -.7][i]); for (let k = 0; k < 40; k++) Mo.poseHuman(h, i ? 'sit' : 'idle', .05, 0, {}); h.root.rotation.y = i ? (i - 2) * .7 : 0; g.add(h.root); }); g.position.set(p.x, 0, p.z); g.rotation.y = p.r; scene.add(g); return g;
}
export function render() { R.render(scene, cam); }

/* Little pictures for the backpack, made by photographing the models. */
export const icons = {};
export function makeIcons(ids, pieces) {
  const c = document.createElement('canvas'); c.width = c.height = 96; let r; try { r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (err) { return; } r.setSize(96, 96, false); const s = new T.Scene(), k = new T.PerspectiveCamera(28, 1, .05, 60); s.add(new T.HemisphereLight(0xffffff, 0x9a8a70, 2.6)); const d = new T.DirectionalLight(0xfff0d8, 2.4); d.position.set(2, 3, 4); s.add(d);
  const shot = (geo, id, ry, rx) => { const m = new T.Mesh(geo, Mo.MATD), g = new T.Group(); m.geometry.computeBoundingBox(); m.geometry.boundingBox.getCenter(v); m.position.copy(v).negate(); g.add(m); g.rotation.set(rx, ry, 0); s.add(g); m.geometry.computeBoundingSphere(); k.position.set(0, 0, m.geometry.boundingSphere.radius * 4.05); k.lookAt(0, 0, 0); r.render(s, k); icons[id] = c.toDataURL('image/png'); s.remove(g); };
  const lean = { spear: 1, axe: 1, club: 1, torch: 1, hammer: 1, arrow: 1, barrow: 1, bow: 1, pick: 1 }; for (const id of ids) { const g = Mo.itemGeo(id); if (lean[id]) { const f = id === 'spear' ? 3 : id === 'bow' || id === 'arrow' || id === 'barrow' ? 2.2 : 1.3, c2 = g.clone().scale(f, 1, f).rotateZ(-.75); shot(c2, id, .5, .1); } else shot(g, id, .5, .45); } for (const id of pieces) shot(Mo.pieceGeo(id), 'p_' + id, id === 'roof' ? 3.7 : id === 'stairs' ? 3.9 : .6, id === 'roof' ? .5 : .35);
  for (const [id, h] of [['hermes', Mo.hermes()], ['artemis', Mo.artemis()]]) { h.root.scale.setScalar(1); for (let i = 0; i < 40; i++) Mo.poseHuman(h, 'idle', .05, 0, {}); s.add(h.root); k.position.set(.35, 1.78, 1.75); k.lookAt(0, 1.66, 0); r.render(s, k); icons[id] = c.toDataURL('image/png'); s.remove(h.root); } r.dispose();
}
