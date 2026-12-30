// 바다에 사는 것들. 물속에서 헤엄치는 것과 뛰어오르는 것은 그림일 뿐이고, 배·고래 등·물기둥만 게임 규칙에 들어간다.
import * as T from '../../vendor/three-lite.js';
import { Kit, B } from './worlds.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ------------------------------------------------ under the water: seen from above, so every shape is pressed flat. Heads look to +z
const flatY = .012, F = (k, g, c, x, z, ry, sx, sz, y = 0) => k.add(g, c, x, y, z, 0, ry, 0, sx, flatY, sz);
const SWIM = {
  fish(k, a, b) { F(k, B.ball, a, 0, 0, 0, .13, .27); F(k, B.ball, b, 0, .05, 0, .135, .05, .006); F(k, B.ball, a, 0, .1, 0, .1, .12, .008); for (const s of [-1, 1]) F(k, B.ball, b, s * .07, -.33, s * -.6, .05, .13); },
  koi(k, a, b) { F(k, B.ball, a, 0, 0, 0, .15, .36); F(k, B.ball, b, .03, .12, 0, .1, .1, .008); F(k, B.ball, b, -.03, -.12, 0, .09, .08, .008); for (const s of [-1, 1]) { F(k, B.ball, a, s * .08, -.42, s * -.5, .05, .17); F(k, B.ball, b, s * .17, .1, s * -.9, .04, .1); } },
  manta(k, a, b) { F(k, B.ball, a, 0, 0, 0, .3, .5); for (const s of [-1, 1]) { F(k, B.ball, a, s * .42, -.04, s * .35, .46, .2); F(k, B.ball, a, s * .74, -.2, s * .7, .26, .09); F(k, B.ball, b, s * .16, .5, s * .3, .04, .13); F(k, B.ball, b, s * .2, .12, 0, .07, .1, .008); } F(k, B.box, b, 0, -.85, 0, .025, .8); },
  jelly(k, a, b) { for (let i = 0; i < 6; i++) F(k, B.ball, b, (i - 2.5) * .1, -.38 - (i % 2) * .1, 0, .025, .26); F(k, B.ball, a, 0, 0, 0, .34, .27, .004); F(k, B.ball, b, 0, .05, 0, .17, .11, .012); },
  diver(k, a, b) { F(k, B.ball, a, 0, 0, 0, .15, .32); F(k, B.ball, b, 0, -.02, 0, .09, .2, .008); F(k, B.cone, '#ffa62b', 0, .36, 0, .04, .1); for (const s of [-1, 1]) F(k, B.ball, a, s * .19, -.02, s * -.7, .05, .17); },
  shell(k, a, b) { F(k, B.ball, '#8fc97a', 0, .5, 0, .13, .17); F(k, B.ball, a, 0, 0, 0, .38, .44, .004); for (const [x, z] of [[0, 0], [0, .24], [0, -.24], [.2, .12], [-.2, .12], [.2, -.13], [-.2, -.13]]) F(k, B.ball, b, x, z, 0, .085, .1, .014); },
  fin(k) { F(k, B.ball, '#8fc97a', .2, 0, 0, .24, .09); },
};
// what lives in each of the six worlds: [shape, colour, second colour, how many swim together, speed]
const LIFE = [
  [['fish', '#ff9d2e', '#ffffff', 5, .8], ['fish', '#ffe14d', '#2f6bff', 4, 1], ['turtle', '#3f8f5c', '#7cc08a', 1, .45], ['manta', '#2c5f8a', '#dff4ff', 1, .6]],
  [['koi', '#ffffff', '#ff5a3c', 3, .5], ['koi', '#ffb52e', '#fff3d8', 3, .55], ['turtle', '#4c9a62', '#9ad3a0', 1, .4], ['fish', '#ff8fb8', '#ffffff', 5, .8]],
  [['fish', '#7a2f5c', '#ffd27a', 5, .9], ['turtle', '#7a5a34', '#c79a5c', 1, .45], ['manta', '#7a3357', '#ffd9b0', 1, .6], ['fish', '#ffe08a', '#ff6a3c', 4, .8]],
  [['diver', '#1d2a44', '#ffffff', 4, 1.3], ['diver', '#1d2a44', '#ffffff', 3, 1.1], ['fish', '#bfeaff', '#ffffff', 5, .8], ['manta', '#0f3566', '#cdeaff', 1, .5]],
  [['jelly', '#ffd6ff', '#ffffff', 3, .22], ['fish', '#ffe58a', '#ffffff', 5, .7], ['jelly', '#b9d4ff', '#ffffff', 2, .2], ['manta', '#3c2f8a', '#e6dcff', 1, .5]],
  [['jelly', '#7ff0ff', '#ffffff', 3, .22], ['fish', '#7dffcf', '#ffffff', 5, .9], ['manta', '#7a5cff', '#c8fff4', 1, .6], ['jelly', '#ff9df0', '#ffffff', 2, .2]],
];
export function makeSea(scene) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 }), geos = {}, root = new T.Group(), W = 21, D = 27; scene.add(root); let now = -1, packs = [];
  const geo = (kind, a, b) => { const key = kind + a + b; if (!geos[key]) { const k = new Kit(); SWIM[kind](k, a, b); geos[key] = k.geo(); } return geos[key]; }, mesh = (g, p) => { const m = new T.Mesh(g, mat); m.renderOrder = -1; p.add(m); return m; };
  function fill(i) { for (const p of packs) root.remove(p.g); packs = LIFE[i].map(([kind, a, b, n, v], j) => { const g = new T.Group(), one = []; root.add(g); for (let q = 0; q < n; q++) { const o = new T.Group(); g.add(o); if (kind === 'turtle') { mesh(geo('shell', a, b), o); o.fins = [[1, .24], [-1, .24], [1, -.3], [-1, -.3]].map(([s, z]) => { const h = new T.Group(); h.position.set(s * .27, -.004, z); h.scale.setScalar(z > 0 ? 1 : .7); h.side = s; mesh(geo('fin', '', ''), h); if (s < 0) h.base = Math.PI; else h.base = 0; o.add(h); return h; }); } else mesh(geo(kind, a, b), o); o.position.set(n > 1 ? rnd(-.75, .75) : 0, q * .0006, n > 1 ? -q * .42 + rnd(-.1, .1) : 0); o.scale.setScalar(n > 1 ? rnd(.85, 1.15) : 1.15); o.ph = rnd(0, 6); one.push(o); } return { g, one, kind, v, x: rnd(0, W), z: D * (j + rnd(.1, .9)) / 4, a: rnd(0, 6.28), turn: rnd(0, 9) }; }); }
  return { get count() { return packs.length; }, update(dt, t, look, world) {
    if (world !== now) { mat.opacity -= dt * 1.2; if (mat.opacity <= 0) { now = world; fill(world); mat.opacity = 0; } } else mat.opacity = Math.min(.62, mat.opacity + dt * .7);
    for (const p of packs) { p.a += Math.sin(t * .23 + p.turn) * dt * .35; p.x += Math.sin(p.a) * p.v * dt; p.z += Math.cos(p.a) * p.v * dt; p.g.position.set(look.x + ((p.x - look.x) % W + W) % W - W / 2, -1.138, look.z - 2 + ((p.z - look.z) % D + D) % D - D / 2); p.g.rotation.y = p.a;
      for (const o of p.one) { if (p.kind === 'jelly') { const q = 1 + .13 * Math.sin(t * 2.4 + o.ph); o.scale.set(q, 1, 2 - q); } else if (o.fins) for (const h of o.fins) h.rotation.y = h.base + h.side * (.35 + .5 * Math.sin(t * 2.2 + (h.position.z > 0 ? 0 : 1.6))); else if (p.kind === 'manta') o.scale.x = 1.15 + .14 * Math.sin(t * 2.1 + o.ph); else o.rotation.y = .16 * Math.sin(t * (6 + p.v * 3) + o.ph); } } } };
}

// ------------------------------------------------ jumping out of the water: a fish now and then, dolphins when the ball is put next to the pin
const SKIN = [['#3f86b8', '#eaf6ff'], ['#7f9fd0', '#fff3f8'], ['#7a4f7c', '#ffe3c4'], ['#4a6f9a', '#f2fbff'], ['#8d7ae0', '#f3ecff'], ['#35c9b4', '#eafff9']];
const LEAP = {
  dolphin(k, [a, b], w) { k.add(B.ball, a, 0, 0, 0, 0, 0, 0, .23, .25, .72).add(B.ball, b, 0, -.09, .08, 0, 0, 0, .19, .19, .56).add(B.ball, a, 0, -.03, .74, 0, 0, 0, .075, .06, .17).add(B.leaf, a, 0, .3, -.06, -.5, .78, 0, .16, .3, .3); for (const s of [-1, 1]) k.add(B.ball, a, s * .26, -.12, .2, .5, 0, s * .5, .17, .03, .09).add(B.ball, a, s * .17, 0, -.8, 0, s * -.5, 0, .2, .035, .1).add(B.ball, '#182338', s * .17, .05, .52, 0, 0, 0, .035); if (w === 3) k.add(B.cone, '#fff4d8', 0, .02, 1.08, 1.57, 0, 0, .04, .55, .04); },
  fish(k, [a, b]) { k.add(B.ball, a, 0, 0, 0, 0, 0, 0, .09, .14, .25).add(B.ball, b, 0, -.04, .04, 0, 0, 0, .075, .1, .19).add(B.leaf, a, 0, 0, -.32, 1.57, 0, 0, .06, .22, .3); for (const s of [-1, 1]) k.add(B.ball, '#182338', s * .075, .03, .15, 0, 0, 0, .024); },
};
export function makeLeap(scene, splash) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#1c2a33' }), geos = {}, pool = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.BufferGeometry(), mat); m.visible = false; m.castShadow = true; scene.add(m); return { m, t: 9, wait: 0 }; });
  return { get busy() { return pool.filter(p => p.t < p.len).length; },
    go(kind, x, z, dx, dz, wait, w, high = 1.5, reach = 1.7) { const p = pool.find(p => p.t >= (p.len || 0)); if (!p) return; const key = kind + w; if (!geos[key]) { const k = new Kit(); LEAP[kind](k, SKIN[w], w); geos[key] = k.geo(); } p.m.geometry = geos[key]; const l = Math.hypot(dx, dz) || 1; Object.assign(p, { t: 0, wait, len: .95 + high * .08, x, z, dx: dx / l, dz: dz / l, high, reach, up: false, down: false, big: kind === 'dolphin' ? 1 : .45 }); },
    clear() { for (const p of pool) { p.t = 9; p.m.visible = false; } },
    update(dt) { for (const p of pool) { if (p.wait > 0) { p.wait -= dt; continue; } if (!(p.t < p.len)) { p.m.visible = false; continue; } p.t += dt; const k = Math.min(1, p.t / p.len), s = (k - .5) * p.reach, y = -1.65 + (p.high + 1.65) * 4 * k * (1 - k), v = (p.high + 1.65) * 4 * (1 - 2 * k); p.m.visible = true; p.m.position.set(p.x + p.dx * s, y, p.z + p.dz * s); p.m.rotation.set(0, 0, 0); p.m.rotateY(Math.atan2(p.dx, p.dz)); p.m.rotateX(-Math.atan2(v, p.reach) * .8); if (!p.up && y > -1.1) { p.up = true; splash(p.m.position.x, p.m.position.z, p.big); } if (!p.down && k > .5 && y < -1.1) { p.down = true; splash(p.m.position.x, p.m.position.z, p.big); } } } };
}

// ------------------------------------------------ greens that move: a small boat, a whale's back. The green stays a circle in the middle, so turning round changes nothing for the ball
const rideMat = new T.MeshLambertMaterial({ vertexColors: true });
function hull(L, w) { const N = 28, at = (i, k, y) => { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a); return [Math.sign(s) * Math.abs(s) ** .8 * w * k, y, (c > 0 ? c ** 1.15 * L * 1.12 : c * L) * k]; }, p = [], R = [[1, 0], [1.03, -.14], [.93, -.62], [.78, -1.1]]; for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const a = at(i, ...R[j]), b = at(i + 1, ...R[j]), c = at(i, ...R[j + 1]), d = at(i + 1, ...R[j + 1]); p.push(...a, ...c, ...b, ...b, ...c, ...d); } const g = new T.BufferGeometry(), d = []; for (let i = 0; i < N; i++) d.push(0, -.13, 0, ...at(i, .95, -.13), ...at(i + 1, .95, -.13)); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(d, 3)); e.computeVertexNormals(); return [g, e]; }
const eyes = (k, x, y, z, s) => { for (const q of [-1, 1]) k.add(B.ball, '#ffffff', q * x, y, z, 0, 0, 0, s * 1.35).add(B.ball, '#16213a', q * x * 1.04, y + s * .35, z + s * .75, 0, 0, 0, s * .95).add(B.ball, '#ffffff', q * x * 1.0, y + s * 1.0, z + s * 1.15, 0, 0, 0, s * .32).add(B.ball, '#ff9fb4', q * x * .98, y - s * 1.1, z + s * 1.2, 0, 0, 0, s * .75, s * .4, s * .4); };
export function ride(kind, w) {
  const g = new T.Group(), k = new Kit(), put = (kit, y = 0, z = 0) => { const m = new T.Mesh(kit.geo(), rideMat); m.position.set(0, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (kind === 'boat') { const [h, d] = hull(w + .95, w + .3), z = -(w + .42); k.add(h, '#ff6a4d').add(d, '#e3b87a'); k.add(B.box, '#ffffff', 0, .16, z, 0, 0, 0, 1.05, .6, .62).add(B.box, '#3a7fb0', 0, .22, z + .32, 0, 0, 0, .78, .24, .02).add(B.box, '#2f6d9c', 0, .5, z, 0, 0, 0, 1.25, .09, .82).add(B.cyl, '#ffd23f', .26, .74, z - .1, 0, 0, 0, .12, .42, .12).add(B.cyl, '#3b3f4c', .26, .97, z - .1, 0, 0, 0, .135, .07, .135); for (const s of [-1, 1]) for (const q of [-.35, .45]) k.add(B.tor, '#ffffff', s * (w + .3), -.32, q, 0, Math.PI / 2, 0, .15, .15, .2); eyes(k, .42, -.02, w + .72, .1); put(k); }
  else { const c = '#3d6fb5', c2 = '#345f9e'; k.add(B.ball, c, 0, -1.02, .1, 0, 0, 0, w + .42, .8, w + 1.0).add(B.ball, c, 0, -.78, w + .28, 0, 0, 0, w * .84, .66, .95).add(B.ball, '#dcecff', 0, -.98, w + .5, 0, 0, 0, w * .8, .48, .88); for (const s of [-1, 1]) k.add(B.ball, c2, s * (w + .62), -1.02, .35, 0, s * -.5, s * -.15, .52, .1, .27); k.add(B.ball, '#26487c', 0, -.13, w + .42, 0, 0, 0, .12, .04, .08); eyes(k, w * .62, -.42, w + .72, .13); put(k); const t = new Kit(); t.add(B.ball, c, 0, 0, -.35, .25, 0, 0, .34, .26, .72); for (const s of [-1, 1]) t.add(B.ball, c2, s * .42, .26, -1.02, .25, s * .55, s * .2, .5, .08, .27); g.tail = put(t, -.72, -(w + .62)); }
  return g;
}

// ------------------------------------------------ a whale between the ball and the green. It blows at a steady beat: rest, a short sign, then the water goes up
export function makeSpout(scene) {
  const g = new T.Group(), body = ride('whale', .72), wet = new T.MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: .72, depthWrite: false, side: T.DoubleSide }), col = new T.Mesh(new T.CylinderGeometry(.3, .4, 1, 18, 1, true), wet), core = new T.Mesh(new T.CylinderGeometry(.15, .24, 1, 12, 1, true), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false })), cap = new T.Mesh((() => { const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * .9; k.add(B.ball, '#ffffff', Math.cos(a) * .62, -.12 - .08 * (i % 2), Math.sin(a) * .62, 0, 0, 0, .34, .3, .34); } k.add(B.ball, '#ffffff', 0, .16, 0, 0, 0, 0, .55, .42, .55); return k.geo(); })(), new T.MeshLambertMaterial({ color: '#f4fdff', emissive: '#5f9fb8', transparent: true, opacity: .86 })); body.position.y = -.28; body.scale.setScalar(.92); g.add(body, col, core, cap); g.visible = false; scene.add(g);
  const HEAD = .72 + .42, s = { on: false, t: 0, rest: 2.6, up: 1.05, k: 0, out: 9, HIGH: 4.7 };
  // how high the water stands (0..1) at a time from now. The picture and the ball both ask here, so what is seen is what counts
  const level = (more = 0) => { const T1 = s.t + more; if (T1 < 0) return 0; const q = T1 % (s.rest + s.up) - s.rest; if (q <= 0) return 0; const e = Math.min(1, q / .14, (s.up - q) / .22); return e * e * (3 - 2 * e); }, topAt = more => level(more) * s.HIGH;
  return { s, topAt, get at() { return g.position; }, get blowing() { return s.on && level() > .5; },
    start(x, z, yaw, rest) { Object.assign(s, { on: true, rest, t: rest - .9, k: 0, out: 0 }); g.position.set(x, -1.8, z); g.rotation.y = yaw; g.visible = true; body.position.z = -HEAD * .92; },
    stop(now) { s.on = false; if (now) { g.visible = false; s.out = 9; } },
    update(dt, t) { if (!g.visible) return ''; let news = ''; const was = s.on && level() > 0, near0 = s.on && s.t % (s.rest + s.up) > s.rest - .6; s.t += dt; const now = s.on && level() > 0, q = s.t % (s.rest + s.up), sign = s.on && q > s.rest - .6 && q < s.rest; if (now && !was) news = 'up'; else if (sign && !near0) news = 'sign';
      if (!s.on) { s.out += dt; if (s.out > .9) { g.visible = false; return ''; } } s.k = s.on ? level() : s.k * Math.exp(-dt * 11); g.position.y += ((s.on ? 0 : -2.2) - g.position.y) * (1 - Math.exp(-dt * 5)); body.position.y = -.28 + .05 * Math.sin(t * 1.8) + (sign ? .07 * Math.sin(t * 42) : 0) - .1 * s.k; body.tail.rotation.x = .22 * Math.sin(t * 2.2);
      const h = Math.max(.001, s.k * s.HIGH), y0 = -.35; col.visible = core.visible = cap.visible = s.k > .03; col.scale.set(1 + .08 * Math.sin(t * 31), h, 1 + .08 * Math.cos(t * 27)); core.scale.set(1, h, 1); col.position.y = core.position.y = y0 + h / 2; cap.position.y = y0 + h; cap.scale.set(.95 + .1 * Math.sin(t * 24), .9, .95 + .1 * Math.cos(t * 21)); cap.rotation.y = t * 5; return news; } };
}
