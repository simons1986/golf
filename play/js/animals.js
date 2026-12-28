// Cute chibi animals: big round head, glossy eyes with highlights, pink cheeks, stubby limbs.
// 15 species. Each animal is ~10-14 meshes: torso / head / eyes (blink) / hurt eyes / ears / tail / feet / extras / stars.
// Interface (used by main.js + actors.js):
//   makeAnimal(kind, r) -> Group (root is NOT scaled, so callers may pulse g.scale; the r/.46 size lives on an inner holder)
//   updateAnimal(g, st, t, moving)   st = { pos, vel, q:{T,U,R}, dir }
//   hurtAnimal(g)                    squint eyes + orbiting stars + wobble for ~0.7 s (timed by the t passed to updateAnimal)
import * as THREE from '../vendor/three-lite.js';

const G = THREE;
export const ANIMAL_KINDS = ['raccoon', 'cat', 'duck', 'penguin', 'rabbit', 'alien', 'dog', 'frog', 'bear', 'polar', 'pig', 'fox', 'sheep', 'chick', 'seal'];

const EYE = '#1c1428', WHITE = '#ffffff', BLUSH = '#ff9db3', PINK = '#ff9fb0';
const _e = new G.Euler(), _q = new G.Quaternion(), _p = new G.Vector3(), _s = new G.Vector3(), _m4 = new G.Matrix4(), _v = new G.Vector3(), _n = new G.Vector3(), _c = new G.Color();

// merge a list of {geo,color,pos,rot,scl} into one vertex-coloured indexed geometry (smooth normals kept)
function merge(list, origin = [0, 0, 0]) {
  const pos = [], nor = [], col = [], idx = []; let base = 0;
  for (const p of list) {
    const geo = p.geo, P = geo.attributes.position, N = geo.attributes.normal, sc = p.scl || [1, 1, 1];
    _q.setFromEuler(_e.set(...(p.rot || [0, 0, 0])));
    _m4.compose(_p.set(p.pos[0] - origin[0], p.pos[1] - origin[1], p.pos[2] - origin[2]), _q, _s.set(...sc));
    _c.set(p.color);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m4); pos.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(N, i); _n.set(_n.x / sc[0], _n.y / sc[1], _n.z / sc[2]).applyQuaternion(_q).normalize(); nor.push(_n.x, _n.y, _n.z);
      col.push(_c.r, _c.g, _c.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(geo.index.getX(i) + base); else for (let i = 0; i < P.count; i++) idx.push(i + base);
    base += P.count; geo.dispose();
  }
  const g = new G.BufferGeometry();
  g.setAttribute('position', new G.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new G.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new G.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

function kit() {
  const k = { T: [], H: [], E: [], EH: [], ears: [], parts: { feet: [], extra: [] }, style: 'walk', headPos: [0, .16, .2], headR: [.3, .28, .28], tailMode: 'wag', tailSpeed: 1, earMode: 'perk', extraMode: 'wing', eyeY: .04, starY: .4 };
  k.body = new G.Group(); k.lam = new G.MeshLambertMaterial({ vertexColors: true }); k.bas = new G.MeshBasicMaterial({ vertexColors: true });
  // primitives -> list
  k.S = (l, c, r, p, s, rot, w = 10, h = 7) => { if (typeof rot === 'number') { h = w; w = rot; rot = null; } return l.push({ geo: new G.SphereGeometry(r, w, h), color: c, pos: p, scl: s, rot }); };
  k.C = (l, c, r, h, p, rot, s, seg = 6) => l.push({ geo: new G.ConeGeometry(r, h, seg, 1), color: c, pos: p, scl: s, rot });
  k.Y = (l, c, rt, rb, h, p, rot, s, seg = 6) => l.push({ geo: new G.CylinderGeometry(rt, rb, h, seg, 1), color: c, pos: p, scl: s, rot });
  k.B = (l, c, w, h, d, p, rot) => l.push({ geo: new G.BoxGeometry(w, h, d), color: c, pos: p, rot });
  k.O = (l, c, r, p, rot, s) => l.push({ geo: new G.OctahedronGeometry(r, 0), color: c, pos: p, rot, scl: s });
  k.R = (l, c, R, tube, arc, p, rot) => l.push({ geo: new G.TorusGeometry(R, tube, 6, 12, arc), color: c, pos: p, rot });
  // z of the head surface at (ex, ey)
  k.onHead = (ex, ey, push = 0) => { const [hx, hy, hz] = k.headR; return hz * Math.sqrt(Math.max(.04, 1 - (ex / hx) ** 2 - (ey / hy) ** 2)) - push; };
  // a pair of big glossy eyes (blink scales them about eyeY) + the matching "hurt" > < eyes
  k.eyes = (ex, ey, er, o = {}) => {
    k.eyeY = ey; const ez = o.z ?? k.onHead(ex, ey, er * .38), er2 = er;
    for (const s of [-1, 1]) {
      k.S(k.E, EYE, er2, [s * ex, 0, ez], [1, 1.14, .62], [0, s * .3, 0], 10, 8);
      k.S(k.E, WHITE, er2 * .34, [s * ex - s * er2 * .08 - er2 * .12, er2 * .4, ez + er2 * .5], [1, 1, .6], null, 7, 5);
      k.S(k.E, WHITE, er2 * .17, [s * ex + er2 * .3, -er2 * .33, ez + er2 * .45], [1, 1, .6], null, 6, 4);
      // hurt eye: a ">" for the left eye, "<" for the right
      const hz = ez + er2 * .35;
      k.B(k.EH, EYE, er2 * 1.3, er2 * .28, er2 * .25, [s * ex + s * er2 * .15, ey + er2 * .38, hz], [0, 0, -s * .62]);
      k.B(k.EH, EYE, er2 * 1.3, er2 * .28, er2 * .25, [s * ex + s * er2 * .15, ey - er2 * .38, hz], [0, 0, s * .62]);
    }
  };
  k.blush = (ex, ey, o = {}) => { for (const s of [-1, 1]) k.S(k.H, BLUSH, o.r ?? .06, [s * ex, ey, o.z ?? k.onHead(ex, ey, .04)], [1.15, .7, .45], [0, s * .5, 0], 8, 5); };
  k.mouth = (y, z, c = EYE) => { for (const s of [-1, 1]) k.S(k.H, c, .017, [s * .03, y, z], [1.7, .55, .55], [0, 0, s * -.35], 6, 4); k.S(k.H, c, .014, [0, y + .03, z + .01], [1, .8, .7], null, 6, 4); };
  k.nose = (c, y, z, r = .028, s = [1.4, 1, .85]) => k.S(k.H, c, r, [0, y, z], s, null, 8, 6);
  k.ear = (side, parts, px, py, pz, rz = 0, o = {}) => { // pivot at the ear base; parts extend upward (or down when dirY<0)
    const grp = new G.Group(); grp.position.set(side * px, py, pz); grp.userData = { side, base: rz, dirY: o.dirY ?? 1, flop: o.flop ?? 0 };
    const list = parts(side); const mesh = new G.Mesh(merge(list), k.lam); mesh.castShadow = true; grp.add(mesh); grp.rotation.z = -side * rz * grp.userData.dirY; k.ears.push(grp); k.earGroup = k.earGroup || []; k.earGroup.push(grp); return grp;
  };
  k.tail = (parts, px, py, pz) => { const grp = new G.Group(); grp.position.set(px, py, pz); const mesh = new G.Mesh(merge(parts), k.lam); mesh.castShadow = true; grp.add(mesh); k.body.add(grp); k.tailG = grp; return grp; };
  k.foot = (x, y, z, c, r = .085, s = [1, .8, 1.25]) => { const mesh = new G.Mesh(merge([{ geo: new G.SphereGeometry(r, 8, 6), color: c, pos: [0, 0, 0], scl: s }]), k.lam); mesh.position.set(x, y, z); mesh.userData = { bx: x, by: y, bz: z }; mesh.castShadow = true; k.body.add(mesh); k.parts.feet.push(mesh); return mesh; };
  k.extra = (parts, side, px, py, pz, rz = 0) => { const grp = new G.Group(); grp.position.set(side * px, py, pz); grp.userData = { side, base: rz }; const mesh = new G.Mesh(merge(parts(side), [0, 0, 0]), k.lam); mesh.castShadow = true; grp.add(mesh); grp.rotation.z = rz * side; k.body.add(grp); k.parts.extra.push(grp); return grp; };
  k.quad = (c, o = {}) => { const z1 = o.zf ?? .16, z2 = o.zb ?? -.26, x = o.x ?? .15, y = o.y ?? -.34; k.foot(-x, y, z1, c, o.r); k.foot(x, y, z1, c, o.r); k.foot(-x, y, z2, c, o.r); k.foot(x, y, z2, c, o.r); };
  return k;
}

const BUILD = {
  cat(k) {
    const o = '#f4a54e', od = '#d9812f', lt = '#ffe2b4';
    k.S(k.T, o, .27, [0, -.14, -.08], [1, .9, 1.15]); k.S(k.T, lt, .2, [0, -.2, .03], [1, .75, .9]);
    for (let i = 0; i < 3; i++) k.S(k.T, od, .045, [0, .075, -.02 - i * .13], [2.4, .35, .75], null, 7, 5);
    k.headR = [.33, .29, .29]; k.headPos = [0, .17, .19]; k.S(k.H, o, 1, [0, 0, 0], [.33, .29, .29], null, 14, 10);
    for (const s of [-1, 1]) { k.S(k.H, o, .11, [s * .23, -.1, .1], [1, .8, .8], null, 8, 6); for (let i = 0; i < 3; i++) k.Y(k.H, '#ffffff', .005, .005, .24, [s * .24, -.09 - (i - 1) * .035, .2], [0, 0, Math.PI / 2 + s * (i - 1) * .22], null, 4); }
    for (const x of [-.07, 0, .07]) k.S(k.H, od, .03, [x, .25, k.onHead(x, .25, .02)], [.7, 1.8, .6], [0, 0, x * 3], 6, 5);
    k.S(k.H, lt, .1, [0, -.1, .25], [1.3, .85, .7]); k.nose(PINK, -.065, .31, .03, [1.4, 1, .8]); k.mouth(-.105, .315);
    k.eyes(.14, .035, .085); k.blush(.23, -.06); k.starY = .38;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.C(l, od, .115, .24, [0, .11, 0], [0, 0, 0], [1, 1, .55], 4); k.C(l, PINK, .07, .15, [0, .09, .035], [0, 0, 0], [1, 1, .4], 4); return l; }, .18, .22, .02, .28);
    const tl = []; for (let i = 0; i < 9; i++) k.S(tl, i > 7 ? od : o, .064 - i * .002, [0, i * .05 + .02, -i * .022 - .02], null, 7, 5); k.tail(tl, 0, -.08, -.36); k.tailG.rotation.x = -.5;
    k.quad(lt);
  },
  dog(k) {
    const o = '#f0a04b', w = '#fff4e4';
    k.S(k.T, o, .27, [0, -.14, -.08], [1.05, .88, 1.15]); k.S(k.T, w, .21, [0, -.2, .02], [1, .75, .95]);
    k.headR = [.34, .29, .3]; k.headPos = [0, .17, .19]; k.S(k.H, o, 1, [0, 0, 0], [.34, .29, .3], null, 14, 10);
    k.S(k.H, w, .13, [0, -.0, .22], [.5, 1.7, .7], null, 8, 6); k.S(k.H, w, .13, [0, -.1, .22], [1.5, .9, .8]);
    for (const s of [-1, 1]) k.S(k.H, w, .11, [s * .13, -.12, .22], [1, .85, .8]);
    k.nose('#2a1e22', -.07, .33, .04, [1.35, 1, .9]); k.mouth(-.13, .32); k.S(k.H, '#ff7f96', .045, [0, -.185, .3], [1, .55, 1.5], [.35, 0, 0], 8, 6);
    k.eyes(.14, .06, .085); k.blush(.24, -.07); k.starY = .38;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.C(l, '#d9812f', .13, .3, [0, .13, 0], [0, 0, 0], [1, 1, .5], 4); k.C(l, PINK, .075, .18, [0, .11, .04], [0, 0, 0], [1, 1, .4], 4); return l; }, .2, .22, .0, .25);
    const tl = []; k.S(tl, o, .075, [0, 0, 0], [1, 1, 1.1], null, 8, 6); k.tail(tl, 0, -.04, -.38); k.tailSpeed = 2.2;
    k.quad(w, { r: .09 });
  },
  fox(k) {
    const o = '#ee7b2d', w = '#fff6ea', d = '#3a2a2a';
    k.S(k.T, o, .25, [0, -.14, -.08], [.95, .9, 1.2]); k.S(k.T, w, .17, [0, -.19, .06], [.9, .8, .9]);
    k.headR = [.35, .27, .28]; k.headPos = [0, .17, .19]; k.S(k.H, o, 1, [0, 0, 0], [.35, .27, .28], null, 14, 10);
    for (const s of [-1, 1]) { k.S(k.H, w, .13, [s * .22, -.1, .12], [1, .75, .9]); k.S(k.H, w, .1, [s * .09, -.1, .24], [1, .8, 1.1]); }
    k.C(k.H, o, .13, .24, [0, -.05, .33], [Math.PI / 2, 0, 0], [1, 1, .8], 7); k.S(k.H, w, .085, [0, -.1, .3], [1.3, .7, 1.1]); k.nose(d, -.045, .45, .033, [1.2, 1, 1]);
    k.mouth(-.1, .38); k.eyes(.145, .06, .082); k.blush(.25, -.05); k.starY = .38;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.C(l, o, .12, .3, [0, .14, 0], [0, 0, 0], [1, 1, .5], 4); k.C(l, d, .062, .13, [0, .27, .0], [0, 0, 0], [1, 1, .5], 4); k.C(l, '#ffd9b0', .07, .17, [0, .11, .035], [0, 0, 0], [1, 1, .4], 4); return l; }, .2, .22, .0, .2);
    const tl = []; k.S(tl, o, .11, [0, .02, -.04], [1, 1, 1.1], null, 9, 6); k.S(tl, o, .13, [0, .04, -.2], [1, 1, 1.1], null, 9, 6); k.S(tl, w, .1, [0, .06, -.36], [1, 1, 1], null, 9, 6); k.tail(tl, 0, -.08, -.34); k.tailG.rotation.x = -.35;
    k.quad(d, { r: .08 });
  },
  raccoon(k) {
    const g = '#9fa1ac', gd = '#7d7f8a', dk = '#2c2c36', w = '#f6f6f8';
    k.S(k.T, g, .27, [0, -.14, -.08], [1.05, .9, 1.15]); k.S(k.T, '#c3c5cd', .2, [0, -.2, .03], [1, .75, .9]);
    k.headR = [.34, .28, .29]; k.headPos = [0, .17, .19]; k.S(k.H, '#b4b6c0', 1, [0, 0, 0], [.34, .28, .29], null, 14, 10);
    for (const s of [-1, 1]) { k.S(k.H, dk, .12, [s * .15, .035, k.onHead(.15, .035, .07)], [1.35, 1, .55], [0, s * .4, s * -.3], 9, 6); k.S(k.H, w, .05, [s * .1, .15, k.onHead(.1, .15, .03)], [1.1, .7, .5], [0, s * .3, 0], 6, 5); }
    k.S(k.H, dk, .06, [0, .02, k.onHead(0, .02, .04)], [1.5, .6, .5], null, 6, 5);
    k.S(k.H, w, .12, [0, -.1, .22], [1.25, .85, .85]); k.nose('#15151b', -.065, .315, .032, [1.4, 1, .9]); k.mouth(-.11, .31);
    k.eyes(.145, .035, .08); k.blush(.26, -.08); k.starY = .38;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.S(l, gd, .1, [0, .06, 0], [1, 1, .55], null, 8, 6); k.S(l, dk, .06, [0, .06, .03], [1, 1, .5], null, 7, 5); return l; }, .21, .22, .0, .3);
    const tl = []; for (let i = 0; i < 5; i++) k.S(tl, i % 2 ? dk : '#b4b6c0', .12 - i * .006, [0, .02 + i * .055, -.05 - i * .075], [1, 1, 1.05], null, 8, 6); k.tail(tl, 0, -.06, -.33); k.tailG.rotation.x = -.45;
    k.quad(dk, { r: .085 });
  },
  bear(k, pal) {
    const o = pal?.o ?? '#a8693a', t = pal?.t ?? '#e8cca2', n = pal?.n ?? '#3a2418', ie = pal?.i ?? '#e8cca2';
    k.S(k.T, o, .29, [0, -.13, -.07], [1.05, .9, 1.1]); k.S(k.T, t, .2, [0, -.19, .04], [1, .75, .9]);
    k.headR = [.34, .3, .3]; k.headPos = [0, .17, .18]; k.S(k.H, o, 1, [0, 0, 0], [.34, .3, .3], null, 14, 10);
    k.S(k.H, t, .14, [0, -.1, .2], [1.2, .9, .9]); k.nose(n, -.06, .33, .045, [1.3, .9, .9]); k.mouth(-.125, .31, n);
    k.eyes(.15, .07, .08); k.blush(.26, -.05); k.starY = .4;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.S(l, o, .105, [0, .03, 0], [1, 1, .6], null, 9, 6); k.S(l, ie, .06, [0, .03, .04], [1, 1, .5], null, 7, 5); return l; }, .23, .25, -.02, .25);
    const tl = []; k.S(tl, o, .07, [0, 0, 0], null, null, 7, 5); k.tail(tl, 0, -.04, -.38);
    k.quad(pal?.f ?? o, { r: .09 });
  },
  pig(k) {
    const p = '#ffb4c6', pd = '#ff94ad', sn = '#ff9fb8';
    k.S(k.T, p, .29, [0, -.13, -.07], [1.05, .9, 1.1]);
    k.headR = [.35, .3, .3]; k.headPos = [0, .17, .18]; k.S(k.H, p, 1, [0, 0, 0], [.35, .3, .3], null, 14, 10);
    k.Y(k.H, sn, .115, .115, .1, [0, -.07, .3], [Math.PI / 2, 0, 0], [1, 1, .85], 12); for (const s of [-1, 1]) k.S(k.H, '#c9566f', .022, [s * .045, -.07, .355], [1, 1.5, .5], null, 6, 4);
    k.mouth(-.16, .27, '#c9566f'); k.eyes(.15, .075, .08); k.blush(.27, -.06); k.starY = .4;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.C(l, pd, .12, .18, [sd * .02, -.07, .02], [.5, 0, sd * .35], [1, 1, .45], 4); return l; }, .19, .26, .05, .7, { dirY: -1 });
    const tl = []; k.R(tl, pd, .05, .014, Math.PI * 1.6, [0, 0, 0], [0, 1.57, 0]); k.tail(tl, 0, 0, -.37);
    k.quad(pd, { r: .085 });
  },
  sheep(k) {
    const wl = '#fffaf0', face = '#f1d8c3', dk = '#5d4b4b';
    for (const [x, y, z, r] of [[0, -.1, -.1, .27], [-.17, -.12, -.02, .2], [.17, -.12, -.02, .2], [0, .0, -.2, .2], [-.15, -.07, -.22, .18], [.15, -.07, -.22, .18], [0, .06, -.02, .2], [0, -.16, .08, .19]]) k.S(k.T, wl, r, [x, y, z], [1, .95, 1], null, 8, 6);
    k.headR = [.27, .26, .26]; k.headPos = [0, .13, .27]; k.S(k.H, face, 1, [0, 0, 0], [.27, .26, .26], null, 12, 9);
    for (const [x, y, z, r] of [[0, .2, -.02, .13], [-.11, .17, 0, .1], [.11, .17, 0, .1], [0, .15, .08, .09]]) k.S(k.H, wl, r, [x, y, z], null, null, 8, 6);
    k.nose(dk, -.06, .26, .03, [1.3, .9, .8]); k.mouth(-.1, .24, dk); k.eyes(.12, .03, .078); k.blush(.2, -.06); k.starY = .38;
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.S(l, '#eab8a0', .08, [sd * .09, 0, 0], [1.8, .8, .5], [0, 0, sd * -.25], 8, 6); return l; }, .2, .1, -.02, .35, { dirY: 1 });
    const tl = []; k.S(tl, wl, .085, [0, 0, 0], null, null, 7, 5); k.tail(tl, 0, -.04, -.38);
    k.quad(dk, { r: .07, y: -.35, zf: .12, zb: -.24 });
  },
  chick(k) {
    const y = '#ffe056', yd = '#f6c93a', og = '#ff9a2e';
    k.S(k.T, y, .3, [0, -.1, -.04], [1, 1, 1.05]); k.S(k.T, '#fff3a8', .2, [0, -.15, .08], [1, .85, .8]);
    k.headR = [.33, .31, .31]; k.headPos = [0, .13, .06]; k.S(k.H, y, 1, [0, 0, 0], [.33, .31, .31], null, 14, 10);
    for (let i = 0; i < 3; i++) k.C(k.H, yd, .035, .12, [(i - 1) * .05, .33, .02], [0, 0, (i - 1) * -.35], null, 5);
    k.C(k.H, og, .06, .13, [0, -.04, .34], [Math.PI / 2, 0, 0], [1.3, 1, .7], 6); k.eyes(.15, .06, .082); k.blush(.25, -.07); k.starY = .46; k.style = 'hop'; k.earMode = 'none';
    for (const s of [-1, 1]) k.extra(sd => { const l = []; k.S(l, yd, .1, [sd * .09, -.04, 0], [1.1, .8, 1.5], [0, 0, sd * -.3], 8, 6); return l; }, s, .28, -.02, -.04, .2);
    const tl = []; for (let i = 0; i < 3; i++) k.C(tl, yd, .04, .12, [0, .03, 0], [-.5 - i * .0, 0, (i - 1) * .4], null, 5); k.tail(tl, 0, -.0, -.33);
    k.foot(-.1, -.37, .06, og, .075, [1.2, .5, 1.5]); k.foot(.1, -.37, .06, og, .075, [1.2, .5, 1.5]);
  },
  duck(k) {
    const y = '#ffd94d', yd = '#f0b92c', og = '#ff9a2e';
    k.S(k.T, y, .3, [0, -.12, -.06], [1.0, .9, 1.15]); k.S(k.T, '#fff0a0', .2, [0, -.18, .03], [1, .75, .9]);
    k.headR = [.31, .29, .29]; k.headPos = [0, .2, .13]; k.S(k.H, y, 1, [0, 0, 0], [.31, .29, .29], null, 14, 10);
    k.S(k.H, og, .11, [0, -.06, .3], [1.45, .42, 1.15], null, 9, 6); k.S(k.H, '#e57d18', .075, [0, -.095, .29], [1.3, .35, 1], null, 8, 5);
    for (let i = 0; i < 2; i++) k.C(k.H, yd, .03, .11, [(i - .5) * .07, .3, .0], [0, 0, (i - .5) * -.5], null, 5);
    k.eyes(.145, .07, .08); k.blush(.26, -.06); k.starY = .43; k.style = 'waddle'; k.earMode = 'none';
    for (const s of [-1, 1]) k.extra(sd => { const l = []; k.S(l, yd, .13, [sd * .07, -.06, -.02], [.4, .85, 1.25], [0, 0, 0], 8, 6); return l; }, s, .27, .02, -.06, .08);
    const tl = []; k.C(tl, yd, .08, .17, [0, .05, -.02], [-1.0, 0, 0], [1, 1, .6], 5); k.tail(tl, 0, -.05, -.34);
    k.foot(-.12, -.37, .06, og, .09, [1.3, .4, 1.6]); k.foot(.12, -.37, .06, og, .09, [1.3, .4, 1.6]);
  },
  penguin(k) {
    const n = '#2b3d5a', w = '#f8fcff', og = '#ff9a2e';
    k.S(k.T, n, .3, [0, -.1, -.03], [1, 1.12, .95]); k.S(k.T, w, .25, [0, -.12, .16], [.85, 1.0, .5]);
    k.headR = [.29, .26, .27]; k.headPos = [0, .26, .03]; k.S(k.H, n, 1, [0, 0, 0], [.29, .26, .27], null, 14, 10);
    k.S(k.H, w, .19, [0, -.05, .15], [1.1, .8, .62], null, 10, 7); k.C(k.H, og, .055, .13, [0, -.04, .3], [Math.PI / 2, 0, 0], [1.3, 1, .6], 6);
    k.eyes(.11, .045, .078, { z: .255 }); k.blush(.19, -.04, { z: .22 }); k.starY = .38; k.style = 'waddle'; k.earMode = 'none';
    for (const s of [-1, 1]) k.extra(sd => { const l = []; k.S(l, '#1f2d45', .12, [sd * .035, -.12, 0], [.35, 1.3, .8], [0, 0, sd * -.12], 8, 6); return l; }, s, .3, .12, 0, .15);
    k.foot(-.12, -.4, .1, og, .085, [1.3, .45, 1.6]); k.foot(.12, -.4, .1, og, .085, [1.3, .45, 1.6]);
  },
  rabbit(k) {
    const w = '#fbf7ff', pk = '#ffb7cf';
    k.S(k.T, w, .27, [0, -.13, -.08], [1, .95, 1.1]); k.S(k.T, '#f0e9fb', .2, [0, -.19, .03], [1, .75, .9]);
    k.headR = [.31, .28, .28]; k.headPos = [0, .17, .17]; k.S(k.H, w, 1, [0, 0, 0], [.31, .28, .28], null, 14, 10);
    k.nose(PINK, -.04, .275, .03, [1.3, 1, .8]); k.mouth(-.095, .265); k.B(k.H, w, .035, .045, .02, [-.02, -.13, .26]); k.B(k.H, w, .035, .045, .02, [.02, -.13, .26]);
    k.eyes(.13, .04, .083); k.blush(.23, -.07); k.starY = .5; k.style = 'hop';
    for (const s of [-1, 1]) k.ear(s, sd => { const l = []; k.S(l, w, .075, [0, .2, 0], [1, 3.4, .55], null, 8, 8); k.S(l, pk, .045, [0, .2, .025], [1, 3.2, .5], null, 7, 7); return l; }, .11, .24, -.02, .16);
    const tl = []; k.S(tl, '#ffffff', .1, [0, 0, 0], null, null, 8, 6); k.tail(tl, 0, -.08, -.36);
    k.foot(-.13, -.35, .18, w, .085, [1, .8, 1.2]); k.foot(.13, -.35, .18, w, .085, [1, .8, 1.2]); k.foot(-.18, -.34, -.2, w, .1, [1, .8, 1.6]); k.foot(.18, -.34, -.2, w, .1, [1, .8, 1.6]);
  },
  frog(k) {
    const g = '#72d86b', gd = '#4dbb55', bl = '#e5fba8';
    k.S(k.T, g, .3, [0, -.17, -.05], [1.15, .8, 1.05]); k.S(k.T, bl, .22, [0, -.23, .05], [1.1, .7, .9]);
    k.headR = [.36, .24, .28]; k.headPos = [0, .1, .17]; k.S(k.H, g, 1, [0, 0, 0], [.36, .24, .28], null, 14, 10);
    for (const s of [-1, 1]) { k.S(k.H, g, .115, [s * .17, .2, .06], [1, 1, 1], null, 9, 7); k.S(k.H, WHITE, .085, [s * .17, .21, .13], [1, 1, .6], null, 8, 6); }
    k.S(k.H, '#3b7a3d', .2, [0, -.07, .15], [1.5, .12, .9], null, 9, 5); k.mouth(-.07, .255, '#2b5a2f');
    k.eyes(.17, .21, .06, { z: .215 }); k.blush(.26, -.06); k.starY = .38; k.style = 'hop'; k.earMode = 'none';
    k.foot(-.18, -.36, .15, gd, .09, [1, .6, 1.5]); k.foot(.18, -.36, .15, gd, .09, [1, .6, 1.5]); k.foot(-.22, -.33, -.2, gd, .12, [1, .75, 1.6]); k.foot(.22, -.33, -.2, gd, .12, [1, .75, 1.6]);
  },
  seal(k) {
    const b = '#92a8c2', bl = '#dbe6f2', d = '#4a5870';
    k.S(k.T, b, .28, [0, -.15, -.12], [.95, .85, 1.55]); k.S(k.T, bl, .2, [0, -.22, -.02], [.95, .65, 1.5]);
    for (const [x, z] of [[-.1, -.15], [.12, -.3], [-.05, -.4], [.08, -.02]]) k.S(k.T, d, .035, [x, -.02 - Math.abs(x) * .3, z], [1, .35, 1], null, 6, 4);
    k.headR = [.3, .27, .27]; k.headPos = [0, .0, .3]; k.S(k.H, b, 1, [0, 0, 0], [.3, .27, .27], null, 14, 10);
    k.S(k.H, bl, .13, [0, -.08, .17], [1.5, .9, .9]); k.nose(d, -.03, .275, .042, [1.3, .9, .9]); k.mouth(-.1, .27, d);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.Y(k.H, WHITE, .004, .004, .2, [s * .15, -.07 - (i - 1) * .03, .25], [0, 0, Math.PI / 2 + s * (i - 1) * .2], null, 4);
    k.eyes(.12, .075, .085); k.blush(.22, -.06); k.starY = .36; k.style = 'slide'; k.earMode = 'none';
    for (const s of [-1, 1]) k.extra(sd => { const l = []; k.S(l, '#7f97b4', .12, [sd * .09, -.02, 0], [1.1, .3, .7], [0, 0, sd * -.4], 8, 5); return l; }, s, .27, -.2, .03, .2);
    const tl = []; for (const s of [-1, 1]) k.S(tl, '#7f97b4', .1, [s * .07, 0, 0], [.9, .3, 1.2], [0, s * .3, 0], 7, 5); k.tail(tl, 0, -.22, -.5);
  },
  alien(k) {
    const p = '#a98bff', pl = '#cdbcff', cy = '#7cf7ff';
    k.S(k.T, p, .26, [0, -.15, -.02], [1.05, .9, 1]); k.S(k.T, pl, .18, [0, -.18, .08], [.9, .8, .7]);
    k.headR = [.32, .29, .29]; k.headPos = [0, .17, .08]; k.S(k.H, p, 1, [0, 0, 0], [.32, .29, .29], null, 14, 10);
    k.mouth(-.11, .27, '#4d2f9c'); k.eyes(.14, .03, .1); k.blush(.25, -.08, { z: k.onHead(.25, -.08, .06) }); k.starY = .45; k.style = 'float'; k.earMode = 'none';
    for (const s of [-1, 1]) {
      k.Y(k.H, '#7a62d9', .014, .014, .22, [s * .12, .33, .05], [0, 0, s * -.3], null, 5);
    }
    for (const s of [-1, 1]) k.extra(sd => { const l = []; k.S(l, '#6fe8ff', .06, [0, 0, 0], null, null, 8, 6); return l; }, s, .165, .62, .13, 0);
    for (const s of [-1, 1]) k.S(k.T, p, .07, [s * .27, -.12, .03], [.8, 1.1, .8], null, 7, 5);
    k.foot(-.12, -.38, .02, '#7a62d9', .08, [1.1, .6, 1.3]); k.foot(.12, -.38, .02, '#7a62d9', .08, [1.1, .6, 1.3]);
  },
};
BUILD.polar = k => BUILD.bear(k, { o: '#f6fbff', t: '#dcebf6', n: '#2b3b4e', i: '#ffc9d6', f: '#e9f3fb' });

export function makeAnimal(kind, r) {
  if (!BUILD[kind]) kind = 'cat';
  const k = kit(); k.body.userData = {}; BUILD[kind](k);
  const g = new G.Group(), holder = new G.Group(); holder.scale.setScalar(r / .46); g.add(holder); holder.add(k.body);
  const body = k.body;
  const tm = new G.Mesh(merge(k.T), k.lam); tm.castShadow = true; body.add(tm);
  const head = new G.Group(); head.position.set(...k.headPos); body.add(head);
  const hm = new G.Mesh(merge(k.H), k.lam); hm.castShadow = true; head.add(hm);
  const eyes = new G.Mesh(merge(k.E), k.bas); eyes.position.y = k.eyeY; head.add(eyes);
  const eyesHurt = new G.Mesh(merge(k.EH), k.bas); eyesHurt.visible = false; head.add(eyesHurt);
  for (const e of k.ears) head.add(e);
  // stars orbiting the head when hit
  const sl = []; for (let i = 0; i < 3; i++) { const a = i * 2.094; k.O(sl, '#ffe45e', .055, [Math.cos(a) * .4, 0, Math.sin(a) * .4], [a, a, 0]); }
  const stars = new G.Mesh(merge(sl), k.bas); const starsG = new G.Group(); starsG.position.set(0, k.starY, 0); starsG.visible = false; starsG.add(stars); head.add(starsG);
  g.userData = { body, head, eyes, eyesHurt, stars: starsG, tail: k.tailG || null, ears: k.ears, parts: k.parts, kind, style: k.style, tailSpeed: k.tailSpeed, earMode: k.earMode, phase: Math.random() * 6, hurtAt: -9, hurtPending: false, bounceBase: 0 };
  return g;
}

export function hurtAnimal(g) { if (g?.userData) g.userData.hurtPending = true; }

const _m = new G.Matrix4(), _v1 = new G.Vector3(), _v2 = new G.Vector3(), _v3 = new G.Vector3();
const sstep = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export function updateAnimal(g, st, t, moving = true) {
  const u = g.userData, { body, head, parts, style } = u, T = st.q.T, U = st.q.U;
  const along = Math.abs(st.vel[0]) + Math.abs(st.vel[1]) + Math.abs(st.vel[2]) > 1e-4 ? st.vel : T, d = along[0] * U[0] + along[1] * U[1] + along[2] * U[2];
  let f0 = along[0] - U[0] * d, f1 = along[1] - U[1] * d, f2 = along[2] - U[2] * d; const fl = Math.hypot(f0, f1, f2) || 1; f0 /= fl; f1 /= fl; f2 /= fl;
  _v1.set(U[1] * f2 - U[2] * f1, U[2] * f0 - U[0] * f2, U[0] * f1 - U[1] * f0); _v2.set(U[0], U[1], U[2]); _v3.set(f0, f1, f2);
  _m.makeBasis(_v1, _v2, _v3); g.quaternion.setFromRotationMatrix(_m); g.position.set(st.pos[0], st.pos[1], st.pos[2]);
  const ph = u.phase, w = t * (style === 'hop' ? 5 : 8) + ph, spd = Math.hypot(st.vel[0], st.vel[1], st.vel[2]), sp = Math.min(1, spd * .6);
  if (u.hurtPending) { u.hurtAt = t; u.hurtPending = false; }
  const h = (t - u.hurtAt) / .7, hurt = h >= 0 && h < 1;
  // eyes: blink every ~3.6 s, or > < when hit
  const blink = ((t + ph * 1.7) % 3.6) < .12;
  u.eyes.visible = !hurt; u.eyes.scale.y = blink ? .1 : 1; u.eyesHurt.visible = hurt; u.stars.visible = hurt; if (hurt) u.stars.rotation.y = t * 9;
  // body: squash & stretch while moving
  let by = 0, sy = 1, rx = 0, rz = 0, sz = 1;
  if (style === 'hop') {
    const hh = Math.abs(Math.sin(w * .8)), land = Math.pow(1 - hh, 4);
    by = hh * .3; rx = Math.cos(w * .8) * .22; sy = 1 + .1 * hh - .2 * land;
  } else if (style === 'waddle') {
    const hh = Math.abs(Math.sin(w)); by = hh * .05 * sp; rz = Math.sin(w) * (.04 + .14 * sp); sy = 1 + (.5 - hh) * .1 * sp;
  } else if (style === 'float') {
    by = .12 + .12 * Math.sin(t * 2.2 + ph); rz = Math.sin(t * 1.6) * .08; sy = 1 + Math.sin(t * 4.4 + ph) * .03;
  } else if (style === 'slide') {
    const c = Math.sin(w * .7); sz = 1 + c * .09 * (.3 + sp); sy = 1 - c * .05 * (.3 + sp); by = Math.max(0, -c) * .03 * sp; rx = c * .05; rz = Math.sin(w * .35) * .04 * sp;
  } else {
    const hh = Math.abs(Math.sin(w)); by = hh * .07 * sp; rz = Math.sin(w) * .1 * sp; sy = 1 + (.5 - hh) * .12 * sp;
  }
  sy += Math.sin(t * 2.1 + ph) * .012; const sxz = 1 / Math.sqrt(sy);
  if (hurt) { const k2 = 1 - h; rz += Math.sin((t - u.hurtAt) * 36) * .2 * k2; sy -= .08 * k2; }
  body.position.y = by; body.rotation.x = rx; body.rotation.z = rz; body.scale.set(sxz, sy, sxz * sz);
  // head: nod / tilt / squash when hit
  head.rotation.z = Math.sin(w * .5) * .07 * sp + Math.sin(t * 1.3 + ph) * .035 + (hurt ? Math.sin((t - u.hurtAt) * 30) * .15 * (1 - h) : 0); head.rotation.x = -.04 + Math.sin(w) * .05 * sp + (style === 'hop' ? -rx * .4 : 0);
  // tail wag
  if (u.tail) { const sp2 = u.tailSpeed; u.tail.rotation.y = Math.sin(t * (6 + sp * 6) * sp2 + ph) * (.28 + .3 * sp); }
  // ears: sway with speed + occasional twitch (one ear at a time)
  const tw = Math.pow(Math.max(0, Math.sin(t * 1.1 + ph * 2.3)), 28);
  for (let i = 0; i < u.ears.length; i++) {
    const e = u.ears[i], ud = e.userData, flap = Math.sin(w * .9 + i) * .08 * sp + (hurt ? Math.sin((t - u.hurtAt) * 26) * .12 : 0);
    e.rotation.z = -ud.side * ud.base * ud.dirY + (i === (Math.floor(t * .35 + ph) & 1) ? tw * .45 * ud.side : 0) * ud.dirY + flap * ud.side * ud.dirY;
  }
  // feet: tiny steps
  for (let i = 0; i < parts.feet.length; i++) { const ft = parts.feet[i], ud = ft.userData; if (style === 'hop') { ft.position.y = ud.by + by * .0; ft.position.z = ud.bz; continue; } const c = w + i * 1.6; ft.position.z = ud.bz + Math.sin(c) * .06 * sp; ft.position.y = ud.by + Math.max(0, Math.cos(c)) * .045 * sp; }
  // extras: wings / flippers flap, alien bulbs pulse
  for (let i = 0; i < parts.extra.length; i++) {
    const e = parts.extra[i], s = e.userData.side;
    if (u.kind === 'alien') e.scale.setScalar(1 + .3 * Math.sin(t * 5 + i));
    else e.rotation.z = s * (e.userData.base + .15 + Math.sin(w * 1.5 + (u.kind === 'seal' ? 1 : 0)) * (.12 + .35 * sp)) + (hurt ? s * .7 * (1 - h) : 0);
  }
}
