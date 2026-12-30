// Moving things: animals, ball, trail, aim arrow, obstacle props and particle bursts.
import * as THREE from '../vendor/three-lite.js';
import { BALL } from './physics.js';
import { glowTexture, mergeParts } from './scenery.js';

const G = THREE;
const lam = (c, extra = {}) => new G.MeshLambertMaterial({ color: c, flatShading: true, ...extra });
const ball3 = (r, c, sx = 1, sy = 1, sz = 1, d = 1) => { const m = new G.Mesh(new G.IcosahedronGeometry(r, d), lam(c)); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };

export { makeAnimal, updateAnimal, ANIMAL_KINDS, hurtAnimal } from './animals.js';
const _m = new G.Matrix4(), _v1 = new G.Vector3(), _v2 = new G.Vector3(), _v3 = new G.Vector3();
// ---- ball -----------------------------------------------------------------------------
export function makeBall(accent = '#ff7a59') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = accent; g.fillRect(0, 54, 256, 20); g.fillStyle = '#2b2f4a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, 20, 6, 0, 7); g.arc(16 + i * 32, 108, 6, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(Math.random() * 256, Math.random() * 128, 1.6, 0, 7); g.fill(); }
  const tex = new G.CanvasTexture(c); tex.colorSpace = G.SRGBColorSpace; tex.userData.disposable = true;
  const mesh = new G.Mesh(new G.SphereGeometry(BALL, 28, 20), new G.MeshStandardMaterial({ map: tex, roughness: .28, metalness: 0, emissive: '#223', emissiveIntensity: .08 }));
  mesh.castShadow = true; mesh.userData.quat = new G.Quaternion();
  return mesh;
}
const _ax = new G.Vector3(), _q = new G.Quaternion();
export function spinBall(mesh, vel, U, dt, grounded) {
  const sp = Math.hypot(vel[0], vel[1], vel[2]); if (sp < 1e-3) return;
  _ax.set(U[1] * vel[2] - U[2] * vel[1], U[2] * vel[0] - U[0] * vel[2], U[0] * vel[1] - U[1] * vel[0]); // U x v : rotation axis for rolling
  if (!grounded) _ax.set(vel[2], 0, -vel[0]);
  const l = _ax.length(); if (l < 1e-6) return; _ax.divideScalar(l);
  _q.setFromAxisAngle(_ax, sp * dt / BALL * (grounded ? 1 : .35)); mesh.quaternion.premultiply(_q);
}

// ---- ball trail ------------------------------------------------------------------------
export function makeTrail(n = 44) {
  const geo = new G.BufferGeometry(), pos = new Float32Array(n * 2 * 3), colr = new Float32Array(n * 2 * 4), idx = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setAttribute('position', new G.BufferAttribute(pos, 3)); geo.setAttribute('color', new G.BufferAttribute(colr, 4)); geo.setIndex(idx);
  const mesh = new G.Mesh(geo, new G.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: G.DoubleSide, blending: G.AdditiveBlending })); mesh.frustumCulled = false; mesh.renderOrder = 3;
  const pts = [];
  mesh.userData.update = (p, cam, tint, active, dt, boost = 0) => { // boost 0..1: a full swing or a booster makes it longer, wider and brighter
    if (active) { const last = pts[pts.length - 1]; if (!last || Math.hypot(p[0] - last.x, p[1] - last.y, p[2] - last.z) > .12 + .16 * boost) { pts.push({ x: p[0], y: p[1], z: p[2], a: 1 }); if (pts.length > n) pts.shift(); } }
    for (const q of pts) q.a -= dt * (active ? .9 : 2.4); while (pts.length && pts[0].a <= 0) pts.shift();
    const c = new G.Color(tint);
    for (let i = 0; i < n; i++) {
      const q = pts[Math.max(0, pts.length - n + i)] || pts[0], k = i < n - pts.length ? 0 : 1;
      if (!q) { for (let j = 0; j < 2; j++) { pos.set([0, -999, 0], (i * 2 + j) * 3); colr.set([0, 0, 0, 0], (i * 2 + j) * 4); } continue; }
      const nx = pts[Math.min(pts.length - 1, Math.max(0, pts.length - n + i) + 1)], pv = pts[Math.max(0, Math.max(0, pts.length - n + i) - 1)];
      let tx = nx.x - pv.x, ty = nx.y - pv.y, tz = nx.z - pv.z; const vx = q.x - cam.position.x, vy = q.y - cam.position.y, vz = q.z - cam.position.z;
      let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const sl = Math.hypot(sx, sy, sz) || 1, w = BALL * (.85 + .75 * boost) * Math.max(0, q.a) * (i / n * .7 + .3);
      sx = sx / sl * w; sy = sy / sl * w; sz = sz / sl * w;
      pos.set([q.x - sx, q.y - sy, q.z - sz, q.x + sx, q.y + sy, q.z + sz], i * 6);
      const al = Math.min(1, Math.max(0, q.a) * (i / n) * (.7 + .5 * boost)) * k; colr.set([c.r, c.g, c.b, al, c.r, c.g, c.b, al], i * 8);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  mesh.userData.clear = () => { pts.length = 0; };
  return mesh;
}

// ---- aim arrow -----------------------------------------------------------------------------
export function makeAim() {
  const g = new G.Group(), dashes = [], mat = i => new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, opacity: .95 });
  for (let i = 0; i < 14; i++) { const m = new G.Mesh(new G.PlaneGeometry(.2, .34), mat()); m.rotation.x = -Math.PI / 2; m.renderOrder = 10; g.add(m); dashes.push(m); }
  const head = new G.Mesh(new G.ConeGeometry(.4, .8, 3), mat()); head.rotation.x = Math.PI / 2; head.renderOrder = 10; g.add(head);
  const back = new G.Mesh(new G.PlaneGeometry(.1, 1), new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthTest: false, depthWrite: false })); back.rotation.x = -Math.PI / 2; back.renderOrder = 10; g.add(back);
  const ring = new G.Mesh(new G.RingGeometry(.3, .36, 40), new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthTest: false, depthWrite: false, side: G.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 10; g.add(ring);
  // the first part of the ball's real path (from the physics): dots that bend with slopes, banks and walls
  const path = new G.InstancedMesh(new G.CircleGeometry(.105, 14), new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92, depthTest: false, depthWrite: false }), 40), qz = new G.Quaternion(), z0 = new G.Vector3(0, 0, 1), sc = new G.Vector3(), pp = new G.Vector3(); path.frustumCulled = false; path.renderOrder = 10; path.count = 0; path.visible = false;
  g.userData.path = path; g.userData.setPath = pts => { path.count = Math.min(40, pts.length); path.visible = path.count > 0; for (let i = 0; i < path.count; i++) { const q = pts[i]; qz.setFromUnitVectors(z0, _v1.set(...q.U)); const k = (1 - i / path.count * .55) * (q.air ? .7 : 1); path.setMatrixAt(i, _m.compose(pp.set(...q.p), qz, sc.set(k, k, k))); } path.instanceMatrix.needsUpdate = true; };
  // where the ball would stop: a ring on the grass
  const stop = new G.Group(); for (const [a, b, o] of [[.2, .27, 1], [0, .07, 1]]) { const m = new G.Mesh(a ? new G.RingGeometry(a, b, 32) : new G.CircleGeometry(b, 16), new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o, depthTest: false, depthWrite: false })); m.renderOrder = 11; stop.add(m); } stop.visible = false; g.userData.stop = stop;
  g.userData.setStop = e => { stop.visible = !!e; if (e) { stop.position.set(...e.p); stop.quaternion.setFromUnitVectors(z0, _v1.set(...e.U)); } };
  g.visible = false;
  const cl = new G.Color(), c0 = new G.Color('#6dffb0'), c1 = new G.Color('#ffe45e'), c2 = new G.Color('#ff6a4f'), c3 = new G.Color('#ffffff');
  g.userData.set = (power, ballPos, U, dir, putt) => { // putt: a slim arrow, so the dots and the ring stay readable
    // dir is unit tangent direction; basis (right, U, dir)
    const r = [U[1] * dir[2] - U[2] * dir[1], U[2] * dir[0] - U[0] * dir[2], U[0] * dir[1] - U[1] * dir[0]];
    _m.makeBasis(_v1.set(...r), _v2.set(...U), _v3.set(...dir)); g.quaternion.setFromRotationMatrix(_m);
    g.position.set(ballPos[0] - U[0] * BALL + U[0] * .06, ballPos[1] - U[1] * BALL + U[1] * .06, ballPos[2] - U[2] * BALL + U[2] * .06);
    const len = putt ? .35 + power * .5 : .7 + power * 2.0, cnt = Math.max(2, Math.min(dashes.length, Math.round(len / .5)));
    cl.copy(power < .5 ? c0.clone().lerp(c1, power * 2) : c1.clone().lerp(c2, (power - .5) * 2));
    dashes.forEach((d, i) => { d.visible = i < cnt; d.position.set(0, 0, .55 + i * (len - .55) / Math.max(1, cnt)); d.material.color.copy(cl); d.material.opacity = .95 - i / cnt * .45; d.scale.set(1 + power * .4, 1, 1); });
    head.position.set(0, 0, .55 + len + .1); head.scale.setScalar(putt ? .45 : .7 + power * .5); head.material.color.copy(cl);
    back.scale.set(1, power * 1.6 + .1, 1); back.position.set(0, 0, -(power * 1.6 + .1) / 2 - .15); ring.scale.setScalar(1 + power * .7); ring.material.color.copy(cl); path.material.color.copy(cl).lerp(c3, putt ? .7 : .35); stop.children.forEach(m => m.material.color.copy(cl).lerp(c3, .45));
    g.visible = true;
  };
  return g;
}

// ---- obstacle / prop meshes ---------------------------------------------------------------------
export function makeBumperMesh(b, themeKey) {
  const g = new G.Group(), h = b.h || .8, k = b.kind || 'rock';
  const add = (geo, c, y, o = {}) => { const m = new G.Mesh(geo, o.mat || lam(c)); m.position.y = y; m.castShadow = true; g.add(m); return m; };
  if (k === 'stump') { add(new G.CylinderGeometry(b.r, b.r * 1.15, h, 12), '#9a6b3f', h / 2); add(new G.CylinderGeometry(b.r * .95, b.r * .95, .03, 12), '#d9b182', h + .01); for (let i = 0; i < 2; i++) add(new G.TorusGeometry(b.r * (.35 + i * .3), .012, 4, 16), '#8a5d33', h + .03).rotation.x = Math.PI / 2; }
  else if (k === 'fountain') { add(new G.CylinderGeometry(b.r * 1.1, b.r * 1.25, .5, 14), '#d8cfba', .25); add(new G.CylinderGeometry(b.r * .95, b.r * .95, .06, 14), '#6fd0f0', .52); add(new G.CylinderGeometry(.07, .1, .9, 8), '#e8dfca', .9); add(new G.SphereGeometry(.16, 8, 6), '#9be3ff', 1.4); }
  else if (k === 'chimney') { add(new G.BoxGeometry(b.r * 1.7, h * 1.3, b.r * 1.7), '#b4613f', h * .65); add(new G.BoxGeometry(b.r * 2, .12, b.r * 2), '#5e3b2c', h * 1.3); }
  else if (k === 'iceblock') { add(new G.BoxGeometry(b.r * 1.7, h * 1.1, b.r * 1.7), '#a9e6ff', h * .55, { mat: new G.MeshLambertMaterial({ color: '#b8ecff', transparent: true, opacity: .82, flatShading: true }) }); }
  else if (k === 'crystal') { const m = add(new G.OctahedronGeometry(b.r * 1.1), '#c59bff', h * .7, { mat: new G.MeshLambertMaterial({ color: '#b78cff', emissive: '#7e4dff', emissiveIntensity: .7, flatShading: true }) }); m.scale.set(.8, 1.7, .8); g.userData.spin = m; }
  else if (k === 'mushroom') { add(new G.CylinderGeometry(b.r * .55, b.r * .7, h * .7, 10), '#fff3df', h * .35); const cap = add(new G.SphereGeometry(b.r * 1.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ff5a5f', h * .62); cap.scale.y = .8; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, d = add(new G.SphereGeometry(b.r * .2, 6, 5), '#ffffff', h * .62 + b.r * (.62 + .22 * (i % 2))); d.position.x = Math.cos(a) * b.r * (.75 - .25 * (i % 2)); d.position.z = Math.sin(a) * b.r * (.75 - .25 * (i % 2)); d.scale.y = .5; } g.userData.squash = cap; }
  else if (k === 'barrel') { add(new G.CylinderGeometry(b.r * .92, b.r * .92, h, 12), '#a8733f', h / 2); add(new G.CylinderGeometry(b.r, b.r, h * .5, 12), '#b98146', h / 2); for (const y of [.18, .5, .82]) add(new G.TorusGeometry(b.r * .99, .025, 5, 16), '#59606b', h * y).rotation.x = Math.PI / 2; add(new G.CylinderGeometry(b.r * .85, b.r * .85, .03, 12), '#c99458', h + .01); }
  else if (k === 'bell') { add(new G.CylinderGeometry(.045, .06, h * 1.25, 6), '#6b4a2f', h * .62).position.x = -b.r * .8; add(new G.CylinderGeometry(.045, .06, h * 1.25, 6), '#6b4a2f', h * .62).position.x = b.r * .8; add(new G.BoxGeometry(b.r * 2.1, .07, .1), '#6b4a2f', h * 1.25); const bell = new G.Group(); bell.position.y = h * 1.2; g.add(bell); const gold = new G.MeshStandardMaterial({ color: '#ffcf3f', metalness: .7, roughness: .3, emissive: '#7a5200', emissiveIntensity: .35 }); const bd = new G.Mesh(new G.CylinderGeometry(b.r * .3, b.r * .78, h * .62, 12, 1, true), gold); bd.position.y = -h * .36; bd.castShadow = true; bell.add(bd); const top = new G.Mesh(new G.SphereGeometry(b.r * .3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), gold); top.position.y = -h * .05; bell.add(top); const cl = new G.Mesh(new G.SphereGeometry(b.r * .17, 8, 6), lam('#8a5a1c')); cl.position.y = -h * .68; bell.add(cl); g.userData.swing = bell; }
  else if (k === 'snowman') { add(new G.SphereGeometry(b.r * 1.05, 12, 9), '#ffffff', b.r * .85); add(new G.SphereGeometry(b.r * .72, 12, 9), '#ffffff', b.r * 2.05); for (const x of [-1, 1]) { const e = add(new G.SphereGeometry(.035, 6, 5), '#22262e', b.r * 2.2); e.position.set(x * b.r * .26, b.r * 2.2, -b.r * .62); } const nose = add(new G.ConeGeometry(.045, .22, 6), '#ff8a2b', b.r * 2.05); nose.rotation.x = -Math.PI / 2; nose.position.z = -b.r * .8; add(new G.CylinderGeometry(b.r * .76, b.r * .76, .09, 12), '#e9424f', b.r * 1.5); add(new G.CylinderGeometry(b.r * .5, b.r * .5, .26, 10), '#2b3140', b.r * 2.82); add(new G.CylinderGeometry(b.r * .75, b.r * .75, .03, 10), '#2b3140', b.r * 2.7); }
  else if (k === 'balloon') { add(new G.CylinderGeometry(.012, .012, h, 4), '#ffffff', h / 2); const bl = add(new G.SphereGeometry(b.r * 1.15, 14, 10), '#ff5d8f', h + b.r * .9, { mat: new G.MeshStandardMaterial({ color: '#ff5d8f', roughness: .25, metalness: .1 }) }); bl.scale.y = 1.2; add(new G.ConeGeometry(.06, .08, 6), '#ff5d8f', h - .12); const sh = add(new G.SphereGeometry(b.r * .22, 6, 5), '#ffffff', h + b.r * 1.35); sh.position.x = -b.r * .5; sh.position.z = -b.r * .6; g.userData.bob = bl; g.userData.squash = bl; }
  else if (k === 'drum') { add(new G.CylinderGeometry(b.r, b.r, h, 16), '#e9424f', h / 2); add(new G.CylinderGeometry(b.r * 1.04, b.r * 1.04, .05, 16), '#ffd54a', h); add(new G.CylinderGeometry(b.r * 1.04, b.r * 1.04, .05, 16), '#ffd54a', .03); const skin = add(new G.CylinderGeometry(b.r * .95, b.r * .95, .02, 16), '#fff6e6', h + .03); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = add(new G.CylinderGeometry(.012, .012, h * 1.05, 4), '#ffffff', h / 2); l.position.x = Math.cos(a) * b.r * 1.01; l.position.z = Math.sin(a) * b.r * 1.01; l.rotation.z = (i % 2 ? 1 : -1) * .3; } g.userData.squash = skin; }
  else if (k === 'pinball') { add(new G.CylinderGeometry(b.r * 1.05, b.r * 1.15, h * .35, 16), '#2a2f45', h * .18); const cap = add(new G.CylinderGeometry(b.r * .95, b.r * .8, h * .5, 16), '#ff4fd8', h * .6, { mat: new G.MeshLambertMaterial({ color: '#ff4fd8', emissive: '#ff2bd0', emissiveIntensity: .8 }) }); add(new G.CylinderGeometry(b.r * 1.08, b.r * 1.08, .05, 16), '#f4f6ff', h * .87); const ring = add(new G.TorusGeometry(b.r * 1.12, .03, 6, 20), '#7df9ff', h * .38, { mat: new G.MeshBasicMaterial({ color: '#7df9ff' }) }); ring.rotation.x = Math.PI / 2; g.userData.flash = cap; g.userData.squash = cap; }
  else if (k === 'buoy') { const base = add(new G.CylinderGeometry(b.r, b.r * .8, h * .45, 12), '#ff5a3c', h * .22); add(new G.CylinderGeometry(b.r * 1.02, b.r * 1.02, h * .12, 12), '#ffffff', h * .28); add(new G.ConeGeometry(b.r * .62, h * .7, 10), '#ff5a3c', h * .8); add(new G.CylinderGeometry(b.r * .64, b.r * .64, h * .08, 10), '#ffffff', h * .6); add(new G.SphereGeometry(.07, 8, 6), '#ffe14d', h * 1.2, { mat: new G.MeshBasicMaterial({ color: '#ffe14d' }) }); g.userData.rock = g; }
  else if (k === 'plazafountain') { add(new G.CylinderGeometry(b.r, b.r * 1.06, .42, 22), '#cfcac0', .21); add(new G.CylinderGeometry(b.r * .88, b.r * .88, .05, 22), '#58c4ee', .42); add(new G.CylinderGeometry(b.r * .42, b.r * .2, .16, 16), '#e6e1d6', .98); add(new G.CylinderGeometry(b.r * .1, b.r * .16, .7, 10), '#e6e1d6', .7); const jets = add(new G.ConeGeometry(b.r * .3, .9, 12, 1, true), '#d9f4ff', 1.45, { mat: new G.MeshBasicMaterial({ color: '#d9f4ff', transparent: true, opacity: .55, side: G.DoubleSide }) }); jets.castShadow = false; g.userData.jet = jets; }
  else { add(new G.IcosahedronGeometry(b.r * 1.15, 1), '#8f958f', b.r * .8).scale.set(1, .9, 1); add(new G.IcosahedronGeometry(b.r * .6, 0), '#a2a8a0', b.r * .4).position.x = b.r * .8; }
  return g;
}
export function makeSpinnerMesh(sp, themeKey) {
  const g = new G.Group(), arms = new G.Group(); g.add(arms);
  const sail = { village: ['#8c5a3a', '#f3e4c4'], sky: ['#e9a24d', '#fff3d6'], space: ['#8f6dff', '#7cf7ff'], forest: ['#7a5636', '#cdb28a'], water: ['#9a7a4e', '#ead9b3'], snow: ['#7aa6c0', '#eaf8ff'] }[themeKey] || (themeKey.startsWith('cityf_') ? ['#ffc22e', '#fff6e0'] : ['#3d444d', '#6b747e']);
  for (let k = 0; k < sp.arms; k++) {
    const arm = new G.Group(); arm.rotation.y = k * Math.PI * 2 / sp.arms;
    const beam = new G.Mesh(new G.BoxGeometry(sp.thick * 2, sp.h, sp.len), themeKey === 'space' ? new G.MeshBasicMaterial({ color: sail[1] }) : lam(sail[0])); beam.position.set(0, sp.h / 2, sp.len / 2); beam.castShadow = true; arm.add(beam);
    const cloth = new G.Mesh(new G.PlaneGeometry(sp.len * .9, sp.h * .8), themeKey === 'space' ? new G.MeshBasicMaterial({ color: sail[0], transparent: true, opacity: .35, side: G.DoubleSide }) : new G.MeshLambertMaterial({ color: sail[1], side: G.DoubleSide })); cloth.rotation.y = Math.PI / 2; cloth.position.set(0, sp.h * .55, sp.len * .5); arm.add(cloth);
    arms.add(arm);
  }
  const hub = new G.Mesh(new G.CylinderGeometry(sp.hub, sp.hub * 1.2, sp.h + .25, 12), lam(sail[0])); hub.position.y = (sp.h + .25) / 2; g.add(hub); hub.castShadow = true;
  const cap = new G.Mesh(new G.ConeGeometry(sp.hub * 1.35, .35, 12), lam(sail[1])); cap.position.y = sp.h + .4; g.add(cap);
  g.userData.arms = arms; return g;
}

// ---- particle burst (confetti, dust, sparks) ----------------------------------------------------------
export function makeBursts(max = 160) {
  const pos = new Float32Array(max * 3), colr = new Float32Array(max * 3), geo = new G.BufferGeometry(), life = new Float32Array(max), vel = new Float32Array(max * 3), grav = new Float32Array(max);
  geo.setAttribute('position', new G.BufferAttribute(pos, 3)); geo.setAttribute('color', new G.BufferAttribute(colr, 3));
  const pts = new G.Points(geo, new G.PointsMaterial({ size: .22, map: glowTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: G.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false; let head = 0;
  pts.userData.emit = (p, n, o = {}) => {
    const c = new G.Color();
    for (let i = 0; i < n; i++) {
      const k = head++ % max, a = Math.random() * 6.283, e = (o.up ?? .6) + Math.random() * (o.spread ?? .8), sp = (o.speed ?? 4) * (.4 + Math.random() * .8);
      pos.set(p, k * 3); vel[k * 3] = Math.cos(a) * sp * (1 - e * .3); vel[k * 3 + 1] = e * sp; vel[k * 3 + 2] = Math.sin(a) * sp * (1 - e * .3); life[k] = (o.life ?? 1.2) * (.6 + Math.random() * .6); grav[k] = o.gravity ?? 9;
      c.set((o.colors || ['#ffffff'])[Math.floor(Math.random() * (o.colors || ['#fff']).length)]); colr.set([c.r, c.g, c.b], k * 3);
    }
  };
  pts.userData.update = dt => {
    for (let k = 0; k < max; k++) {
      if (life[k] <= 0) { pos[k * 3 + 1] = -9999; continue; }
      life[k] -= dt; vel[k * 3 + 1] -= grav[k] * dt; pos[k * 3] += vel[k * 3] * dt; pos[k * 3 + 1] += vel[k * 3 + 1] * dt; pos[k * 3 + 2] += vel[k * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  for (let k = 0; k < max; k++) pos[k * 3 + 1] = -9999;
  return pts;
}

// Shot charging: while the player pulls back, energy visibly gathers into the ball (rings and sparks
// contract toward it, a glow swells, colour goes green -> yellow -> red). release() fires a shock ring.
export function makeCharge() {
  const g = new G.Group(), mk = (o = {}) => new G.SpriteMaterial({ map: glowTexture(), color: '#ffffff', transparent: true, depthWrite: false, depthTest: false, blending: G.AdditiveBlending, opacity: 0, ...o });
  const glow = new G.Sprite(mk()); glow.renderOrder = 11; g.add(glow);
  const ringMat = () => new G.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, depthWrite: false, opacity: 0, side: G.DoubleSide, blending: G.AdditiveBlending });
  const rings = [0, 1, 2].map(() => { const m = new G.Mesh(new G.RingGeometry(.9, 1, 48), ringMat()); m.rotation.x = -Math.PI / 2; m.renderOrder = 11; g.add(m); return m; });
  const motes = Array.from({ length: 16 }, () => { const s = new G.Sprite(mk()); s.scale.setScalar(.15); s.renderOrder = 11; g.add(s); return s; });
  const shock = new G.Mesh(new G.RingGeometry(.86, 1, 56), ringMat()); shock.rotation.x = -Math.PI / 2; shock.renderOrder = 11; g.add(shock);
  g.visible = false; let t = 0, sh = -1, shP = 0; const up = new G.Vector3(0, 1, 0), uu = new G.Vector3();
  g.userData.update = (power, pos, U, dt, on, color) => {
    t += dt; g.visible = on || sh >= 0; if (!g.visible) return;
    g.position.set(pos[0] - U[0] * BALL * .9, pos[1] - U[1] * BALL * .9, pos[2] - U[2] * BALL * .9); g.quaternion.setFromUnitVectors(up, uu.set(U[0], U[1], U[2]));
    const p = on ? power : 0, spd = .9 + 1.9 * p;
    rings.forEach((m, i) => { const ph = (t * spd + i / 3) % 1, r = 1.8 - 1.55 * ph, fade = Math.min(1, ph / .15) * Math.min(1, (1 - ph) / .2); m.scale.setScalar(r); m.material.color.copy(color); m.material.opacity = p > .04 ? (.15 + .6 * p) * fade : 0; });
    motes.forEach((s, i) => { const ph = (t * (1 + 2.2 * p) + i * .371) % 1, r = 1.55 * (1 - ph) + .12, a = i * 6.2832 / motes.length + t * (3 + 7 * p) + ph * 4; s.position.set(Math.cos(a) * r, .1 + .35 * (1 - ph), Math.sin(a) * r); s.scale.setScalar(.09 + .13 * p); s.material.color.copy(color); s.material.opacity = p > .04 ? Math.min(1, .25 + p) * Math.min(1, ph * 6) : 0; });
    glow.scale.setScalar(.4 + p * 1.3 + .08 * p * Math.sin(t * 24)); glow.material.color.copy(color); glow.material.opacity = p > .03 ? .12 + .38 * p : 0;
    if (sh >= 0) { sh += dt; const k = sh / .5; if (k >= 1) sh = -1; else { shock.scale.setScalar(.4 + k * (2 + 3.5 * shP)); shock.material.color.copy(color); shock.material.opacity = (1 - k) * (.45 + .45 * shP); } }
    if (sh < 0) shock.material.opacity = 0;
  };
  g.userData.release = power => { sh = 0; shP = power; };
  return g;
}
