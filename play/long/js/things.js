// What the ball meets on the fairway: the landing mark, the trampoline, the bus, the pig, and the signs beside it.
import * as T from '../../vendor/three-lite.js';
import { townReady, unpack } from '../../js/town.js';
import { filmMat } from '../../js/film.js';
import { makeAnimal, updateAnimal } from '../../js/animals.js';
import { M, HALF } from './places.js';
// yellow = a tap counts from now on (`ok`: seconds before the landing)
const F = 'Jua,"Malgun Gothic",sans-serif', flat = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
const label = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; g.textAlign = 'center'; g.textBaseline = 'middle'; return { g, t, w, h }; };
// where the ball comes down: a red disc, and a white ring that closes on it
export function makeMark(scene) {
  const g = new T.Group(), mat = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), glow = flat(new T.CircleGeometry(.52, 36), mat('#ffffff', .75), .02), disc = flat(new T.CircleGeometry(.36, 32), mat('#f0401c', 1), .024), ring = flat(new T.RingGeometry(.93, 1, 56), mat('#ffffff', .95), .028);
  glow.renderOrder = 3; disc.renderOrder = 4; ring.renderOrder = 5; g.add(glow, disc, ring); scene.add(g);
  return { set(on, z, left, top = 0, ok = .12) { g.visible = on; if (!on) return; g.position.set(0, top, z); disc.scale.setScalar(top ? .62 : 1); glow.scale.setScalar(top ? .62 : 1); ring.visible = left < .6; ring.scale.setScalar(.4 + Math.max(0, left) * 13 * M); ring.material.color.set(left < ok ? '#ffe14a' : '#ffffff'); } };
}
// the driver at the tee: it swings on its own, back and up while the finger is down, and through the ball when it leaves
export function makeClub(scene) {
  const g = new T.Group(), L = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o }), len = 1.72, add = (geo, m, y, z = 0, x = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  add(new T.CylinderGeometry(.026, .02, len, 10), L('#dfe6ee', { emissive: '#30343a' }), -len / 2); add(new T.CylinderGeometry(.045, .035, .46, 12), L('#23262f'), -.2); add(new T.CylinderGeometry(.036, .036, .05, 12), L('#ffd24a'), -.46); add(new T.CylinderGeometry(.034, .034, .12, 10), L('#23262f'), -len + .1);
  const head = add(new T.SphereGeometry(.25, 24, 16), L('#e3262f', { emissive: '#3a0508' }), -len, -.12, -.12); head.scale.set(1.12, .62, 1); const top = add(new T.SphereGeometry(.252, 24, 8, 0, 6.2832, 0, .5), L('#ffffff'), -len + .008, -.12, -.12); top.scale.set(1.12, .64, 1); const face = add(new T.CylinderGeometry(.2, .2, .03, 20), L('#c9d2dc'), -len, .11, -.12); face.rotation.x = Math.PI / 2; face.scale.set(1.1, 1, .62);
  const pivot = new T.Vector3(.78, 1.62, -.16), down = new T.Vector3(.12, .16, -.16).sub(pivot).normalize(), back = new T.Vector3(0, 0, -1), dir = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M4 = new T.Matrix4(); scene.add(g);
  // a: 0 = at the ball, 1 = fully back, negative = through
  return { g, set(a) { const q = a * 2.35; dir.copy(down).multiplyScalar(Math.cos(q)).addScaledVector(back, Math.sin(q)); Y.copy(dir).negate(); Z.copy(down).multiplyScalar(Math.sin(q)).addScaledVector(back, -Math.cos(q)); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y).normalize(); g.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); g.position.copy(pivot); } };
}
// the power on the tee: a ring round the ball that fills up. Its last bit is gold
export function makeGauge(scene) {
  const N = 72, g = new T.Group(), ring = (r0, r1, c, o, a0 = 0, a = 6.2832, n = N) => { const m = flat(new T.RingGeometry(r0, r1, n, 1, a0, a), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide }), 0); m.renderOrder = 7; g.add(m); return m; };
  ring(.56, .86, '#10301c', .5); const fill = ring(.6, .82, '#fff', 1, Math.PI / 2, -6.2832), gold = ring(.58, .84, '#ffd21f', .95, Math.PI / 2, .62, 10); g.position.y = .04; scene.add(g);
  return { g, set(on, p, q, t) { g.visible = on; if (!on) return; fill.geometry.setDrawRange(0, Math.max(1, Math.round(p * N)) * 6); fill.material.color.set(q === 'nice' ? '#ffffff' : p > .75 ? '#ff7a1c' : p > .4 ? '#ffc21c' : '#7be04a'); gold.material.opacity = q === 'nice' ? 1 : .7 + .25 * Math.sin(t * 12); g.scale.setScalar(q === 'nice' ? 1.12 : 1); } };
}
function trampoline() {
  const g = new T.Group(), R = 1.15, L = c => new T.MeshLambertMaterial({ color: c }), pad = new T.TorusGeometry(R, .13, 12, 40), rim = new T.Mesh(pad, L('#ff4f9a')); rim.rotation.x = Math.PI / 2; rim.position.y = .42; g.add(rim);
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#2f3b6a'; q.fillRect(0, 0, 256, 256); for (const [r, k] of [[104, '#ffd84a'], [84, '#2f3b6a'], [58, '#ffffff'], [40, '#ff4f9a']]) { q.fillStyle = k; q.beginPath(); q.arc(128, 128, r, 0, 7); q.fill(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const net = flat(new T.CircleGeometry(R * .95, 36), new T.MeshLambertMaterial({ map: t }), .4); g.add(net); const leg = new T.CylinderGeometry(.05, .05, .42, 8), ml = L('#e9eef2'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, m = new T.Mesh(leg, ml); m.position.set(Math.cos(a) * R, .21, Math.sin(a) * R); g.add(m); }
  const star = new T.Mesh(new T.TorusGeometry(R + .2, .05, 8, 40), new T.MeshBasicMaterial({ color: '#ffe14a' })); star.rotation.x = Math.PI / 2; star.position.y = .06; g.add(star); g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.userData = { top: .42, update(t, hit) { const k = Math.exp(-hit * 5) * Math.sin(hit * 26); net.position.y = .4 - .26 * k; star.scale.setScalar(1 + .06 * Math.sin(t * 9)); } }; return g;
}
// sculpted models: the town's own (town.bin) and those of this game (ride.bin, trip.bin)
const RIDE = {}; export const loadRides = () => Promise.all(['./char/3d/ride.bin', './char/3d/trip.bin'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); }).then(b => Object.assign(RIDE, unpack(b)))));
export function model(kind, color = '#ffffff', n = 1) { const g = RIDE[kind] || townReady()?.[kind]; if (!g) throw new Error('no model ' + kind); const m = new T.InstancedMesh(g, filmMat({}, { rim: .5, own: 1 }), n); for (let i = 0; i < n; i++) { m.setMatrixAt(i, new T.Matrix4()); m.setColorAt(i, new T.Color(color)); } m.castShadow = true; m.frustumCulled = false; return m; }
// the ball rides at height `top` above the point `z0` of the model; `shake` = how it moves on the way
function vehicle(kind, top, { color, z0 = 0, shake = .02, hz = 17, sway = 0, scale = 1, more } = {}) {
  const g = new T.Group(), body = new T.Group(); body.add(model(kind, color)); body.scale.setScalar(scale); body.position.z = -z0 * scale; g.add(body); more?.(g, body);
  g.userData = { top: top * scale, bob: 0, update(t, hit, on) { const d = hit < 2 ? .14 * Math.exp(-hit * 6) * Math.cos(hit * 20) : 0; g.userData.bob = (on ? Math.abs(Math.sin(t * hz)) * shake : 0) - d; body.position.y = g.userData.bob; body.rotation.z = on ? Math.sin(t * hz * .5) * sway : 0; g.userData.live?.(t, hit, on); } }; return g;
}
function rocketShip() {
  const g = vehicle('rocket', 1.24, { shake: .03, hz: 60, scale: 1.15 }), fm = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }), F = [['#ff6a1c', .8, .32, 1.5], ['#ffd84a', .95, .19, .9]].map(([c, o, r, l]) => { const q = new T.ConeGeometry(r, l, 14, 1, true); q.rotateX(-Math.PI / 2); q.translate(0, .72, -1.4 - l / 2); const m = new T.Mesh(q, fm(c, o)); m.scale.setScalar(1.15); g.add(m); return m; });
  g.userData.live = (t, hit, on) => { for (const [i, m] of F.entries()) { m.visible = on; m.scale.z = 1.15 * (1 + .25 * Math.sin(t * (50 + i * 23))); } }; return g;
}
function trainCars() { return vehicle('train', 2.12, { shake: .012, hz: 22, sway: .012, scale: .64, more(g, body) { for (const z of [-3.95, -7.85]) { const w = model('wagon'); w.position.z = z; body.add(w); } } }); }
function turboStrip() { // running arrows between two rows of lights
  const g = new T.Group(), W = 1.5, L = 3.2, c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#5b2bd6'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#ffe14a'; q.lineWidth = 22; q.lineJoin = 'miter'; q.beginPath(); q.moveTo(12, 100); q.lineTo(64, 44); q.lineTo(116, 100); q.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 3); t.anisotropy = 4;
  const p = flat(new T.PlaneGeometry(W, L), new T.MeshBasicMaterial({ map: t }), .05); p.rotation.z = Math.PI; g.add(p); const base = new T.Mesh(new T.BoxGeometry(W + .3, .07, L + .2), new T.MeshLambertMaterial({ color: '#2f2350' })); base.position.y = .01; g.add(base); const lm = new T.MeshBasicMaterial({ color: '#7ff4ff' }), lg = new T.SphereGeometry(.07, 8, 6), B = []; for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const m = new T.Mesh(lg, lm.clone()); m.position.set(e * (W / 2 + .08), .1, -L / 2 + .2 + i * (L - .4) / 5); g.add(m); B.push([m, i]); }
  g.userData = { top: .06, update(t) { t0(t); } }; const t0 = s => { t.offset.y = -(s * 2.6) % 1; for (const [m, i] of B) m.material.color.set((s * 9 | 0) % 6 === i ? '#ffffff' : '#25b8d8'); }; return g;
}
function gun() { // the ball drops on the barrel, the barrel kicks back
  const g = new T.Group(), b = model('cannon'), k = 1.25; b.scale.setScalar(k); g.add(b); g.userData = { top: 1.3 * k, update(t, hit) { const q = hit < 1 ? Math.exp(-hit * 6) : 0; b.position.z = -.35 - .7 * q * Math.sin(Math.min(1, hit * 9) * Math.PI / 2); b.scale.set(k * (1 + .2 * q), k * (1 - .12 * q), k * (1 + .12 * q)); } }; return g;
}
function piggy() {
  const r = .95, a = makeAnimal('pig', r), g = new T.Group(), st = { pos: [0, 0, 0], vel: [0, 0, 0], q: { T: [0, 0, -1], U: [0, 1, 0], R: [-1, 0, 0] }, dir: 1 }; g.add(a);
  const N = 12, puffs = Array.from({ length: N }, () => { const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#c8e86a', transparent: true })); g.add(m); m.visible = false; return m; });
  g.userData = { top: 1.7, update(t, hit) { updateAnimal(a, st, t, false); const k = hit < 1.2 ? Math.exp(-hit * 4) * Math.sin(hit * 22 + 1.2) : 0; a.scale.set(1 + .35 * k, 1 - .35 * k, 1 + .35 * k); puffs.forEach((m, i) => { const e = hit * 1.3 - i * .012, on = e > 0 && e < 1 && hit < 3; m.visible = on; if (!on) return; const q = i * 2.4; m.position.set(Math.cos(q) * (.3 + e * 1.5), .55 + Math.sin(i) * .3 + e * 1.3, .9 + e * (1.2 + i % 3 * .5)); m.scale.setScalar(.16 + e * .6); m.material.opacity = .85 * (1 - e); }); } }; return g;
}
export function makePads(scene, tops) { // tops: heights of the ways to other worlds, which are drawn in worlds.js
  const P = { tramp: trampoline(), turbo: turboStrip(), pig: piggy(), cannon: gun(), cart: vehicle('cart', .62, { shake: .09, hz: 13, sway: .07, scale: 1.25 }), bus: vehicle('bus', 1.8, { z0: -.5, shake: .025 }), bike: vehicle('rider', 1.02, { color: '#f2643c', z0: -.55, shake: .02, hz: 30, sway: .05, scale: 1.2 }), train: trainCars(), rocket: rocketShip() }; for (const k in tops) { const g = new T.Group(); g.userData = { top: tops[k], bob: 0, update() { } }; P[k] = g; }
  for (const k in P) { P[k].visible = false; P[k].userData.hit = 99; scene.add(P[k]); }
  let now = '', riding = '', gone = '', v = 0, up = 0; return { P, top: k => k ? P[k].userData.top : 0,
    put(k, x) { now = k; if (!k) return; const g = P[k]; g.visible = true; g.rotation.x = 0; g.position.set(0, 0, x * M); g.userData.hit = 99; if (gone === k) gone = ''; },
    hit(k) { if (k) P[k].userData.hit = 0; }, ride(k, x, y) { riding = k; const g = P[k]; g.position.z = x * M; g.position.y = y; }, bob: k => P[k].userData.bob || 0,
    leave(speed) { gone = riding; riding = ''; v = speed * M * .3; up = 0; }, // it brakes and stays behind; the rocket goes on up into the sky
    clear() { for (const k in P) { P[k].visible = false; P[k].position.y = P[k].rotation.x = 0; } now = riding = gone = ''; },
    update(t, dt, z, eye = -99) { if (gone) { const g = P[gone]; if (gone === 'rocket') { up += 60 * dt; g.position.y += up * dt; g.position.z += 26 * dt; g.rotation.x = -Math.min(1.2, up * .06); if (g.position.y > 40) { g.visible = false; gone = ''; } } else { g.position.z += v * dt; v *= Math.exp(-dt * 3); } } for (const k in P) { const g = P[k]; if (!g.visible) continue; g.userData.hit += dt; g.userData.update(t, g.userData.hit, k === riding || k === gone); if (k !== riding && g.position.z < z - 8 && k !== now || k === gone && g.position.z < z && g.position.z - eye < 3.4) g.visible = false; /* one left behind never stands right in front of the camera */ } } };
}
// flags with the names of the players on the board, each at the length of its best run. A few are enough: the ones just ahead
export function makeRivals(scene) {
  const post = new T.MeshLambertMaterial({ color: '#fff6e2' }), COL = ['#ffd21f', '#4fb4ff', '#8ee06a', '#ff9ad0'], L = COL.map((col, i) => { const g = new T.Group(), q = label(384, 144), p = new T.Mesh(new T.CylinderGeometry(.045, .045, 3.5, 8), post), c = new T.Mesh(new T.PlaneGeometry(2.1, .79, 8, 1), new T.MeshBasicMaterial({ map: q.t, side: T.DoubleSide })); p.position.y = 1.6; c.rotation.y = Math.PI; c.position.set(-.3, 3, 0); g.add(p, c); g.position.x = HALF + .25; scene.add(g); return { g, q, c, col, on: null }; });
  return { L, update(t, x, list, lo, hi) { let k = list.findIndex(r => r.m > x - 14); if (k < 0) k = list.length; L.forEach((f, i) => { const n = k + ((i - k) % 4 + 4) % 4, r = list[n]; f.g.visible = !!r && r.m > lo && r.m < hi; if (!f.g.visible) return; if (f.on !== r) { f.on = r; const g = f.q.g; g.fillStyle = f.col; g.fillRect(0, 0, 384, 144); g.fillStyle = '#17304a'; let s = 74; do g.font = `${s}px ${F}`; while (g.measureText(r.name).width > 350 && (s -= 4) > 24); g.fillText(r.name, 192, 78); f.q.t.needsUpdate = true; f.g.position.z = r.m * M; } const P = f.c.geometry.attributes.position; for (let j = 0; j < P.count; j++) P.setZ(j, Math.sin(t * 6 + P.getX(j) * 3 + i) * .08 * (P.getX(j) + 1.05)); P.needsUpdate = true; }); } };
}
// a board every 100 m on the right-hand edge, and the flag at the player's own best
export function makeSigns(scene) {
  const post = new T.MeshLambertMaterial({ color: '#fff6e2' }), L = Array.from({ length: 5 }, () => { const g = new T.Group(), q = label(256, 128), b = new T.Mesh(new T.PlaneGeometry(1.7, .85), new T.MeshBasicMaterial({ map: q.t })), p = new T.Mesh(new T.CylinderGeometry(.045, .045, 1.5, 8), post); b.rotation.y = Math.PI; b.position.y = 1.7; p.position.y = .7; g.add(b, p); g.position.x = -(HALF + .15); scene.add(g); return { g, q, m: -1 }; });
  const flag = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(.05, .05, 4.2, 8), post), q = label(384, 192), cloth = new T.Mesh(new T.PlaneGeometry(2, 1, 8, 1), new T.MeshBasicMaterial({ map: q.t, side: T.DoubleSide })); q.g.fillStyle = '#ef3d1f'; q.g.fillRect(0, 0, 384, 192); q.g.fillStyle = '#fff'; q.g.font = '84px ' + F; q.g.fillText('내 최고', 192, 100); pole.position.y = 2.1; cloth.rotation.y = Math.PI; cloth.position.set(-1.05, 3.6, 0); flag.add(pole, cloth); flag.position.x = HALF - .1; scene.add(flag);
  const P0 = cloth.geometry.attributes.position; return { flag,
    update(t, x, best, lo, hi) { L.forEach((s, i) => { const first = Math.max(1, Math.ceil((x - 14) / 100)), m = first + ((i - first) % 5 + 5) % 5; if (m !== s.m) { s.m = m; const g = s.q.g; g.fillStyle = '#1c6b46'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(7, 7, 242, 114); g.fillStyle = '#fff'; g.font = (m > 99 ? 58 : 70) + 'px ' + F; g.fillText(m * 100 + 'm', 128, 68); s.q.t.needsUpdate = true; s.g.position.z = m * 100 * M; } s.g.visible = m * 100 > lo && m * 100 < hi; });
      flag.visible = best > lo && best < hi; flag.position.z = best * M; if (flag.visible) { for (let i = 0; i < P0.count; i++) P0.setZ(i, Math.sin(t * 6 + P0.getX(i) * 3) * .09 * (1 - P0.getX(i))); P0.needsUpdate = true; } } };
}
