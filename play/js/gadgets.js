// The silly machines of this golf course. Physics (where they stand, how they throw) is in physics.js / gadget-data.js; this file only draws them.
//   pig     방귀 돼지    swallows the ball, puffs up and lets it go out of the back end
//   pan     후라이팬     a fried egg on a pan that flips the ball
//   toilet  변기 대포    flushes, then a water spout
//   hippo   재채기 하마  eats the ball, turns round and sneezes
//   pants   빤스 새총    a giant pair of polka-dot boxers stretched between two posts
//   plunger 뚫어뻥 로켓  squashes down and pops
import * as G from '../vendor/three-lite.js';
import { bake } from './bake.js';

export const GADGET_INFO = {
  pig: { name: '방귀 돼지', in: '꿀꺽!', out: '뿌우웅~!', colors: ['#c8e86a', '#9fd34a', '#eaffb0'] },
  pan: { name: '후라이팬', in: '치이익', out: '탱~!', colors: ['#ffe45e', '#ffffff', '#ffb02e'] },
  toilet: { name: '변기 대포', in: '꾸르륵…', out: '쏴아아~!', colors: ['#7fd4ff', '#ffffff', '#c8f0ff'] },
  hippo: { name: '재채기 하마', in: '냠!', out: '에~ 취!', colors: ['#ffffff', '#cfe6ff', '#ffd9ec'] },
  pants: { name: '빤스 새총', in: '쭈우욱…', out: '뽀잉~!', colors: ['#ff6f91', '#ffffff', '#ffe45e'] },
  plunger: { name: '뚫어뻥 로켓', in: '쭈압', out: '뽁~!', colors: ['#ff5a3c', '#ffd23f', '#ffffff'] },
};
const lam = (c, o = {}) => new G.MeshLambertMaterial({ color: c, ...o });
const add = (g, geo, mat, x = 0, y = 0, z = 0, s) => { const m = new G.Mesh(geo, typeof mat === 'string' ? lam(mat) : mat); m.position.set(x, y, z); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); return m; };
const sph = (r, a = 16, b = 12) => new G.SphereGeometry(r, a, b), cyl = (a, b, h, n = 18, open = false) => new G.CylinderGeometry(a, b, h, n, 1, open), box = (x, y, z) => new G.BoxGeometry(x, y, z);

// all are built facing +z = the direction they throw
const BUILD = {
  pig(g) { // looks back at the player, its back end toward the green
    const pink = lam('#ffa9bd', { emissive: '#ff8fa8', emissiveIntensity: .22 }), deep = '#f27c98', b = new G.Group(); g.add(b);
    add(b, sph(.5), pink, 0, .62, .04, [1.05, .98, 1.12]);
    for (const x of [-.2, .2]) add(b, sph(.27), pink, x, .6, .4); // round back end
    const tail = add(b, new G.TorusGeometry(.09, .028, 6, 16, 5.2), deep, 0, .84, .6); tail.rotation.y = .6;
    for (const x of [-.27, .27]) for (const z of [-.28, .32]) add(b, cyl(.1, .085, .24, 10), deep, x, .12, z);
    const h = new G.Group(); h.position.set(0, .74, -.5); b.add(h);
    add(h, sph(.31), pink); add(h, cyl(.14, .15, .13), deep, 0, -.05, -.31).rotation.x = Math.PI / 2;
    for (const x of [-.05, .05]) add(h, sph(.026, 6, 5), '#7c2f45', x, -.05, -.385);
    for (const x of [-.13, .13]) { add(h, sph(.058, 8, 6), '#ffffff', x, .09, -.25); add(h, sph(.03, 8, 6), '#2a2024', x, .09, -.3); const e = add(h, new G.ConeGeometry(.1, .2, 4), deep, x * 1.6, .28, -.04); e.rotation.z = -x * 3; e.rotation.x = -.5; }
    for (const x of [-.24, .24]) add(h, sph(.06, 8, 6), '#ff7f9c', x, -.06, -.19, [1, .7, .6]);
    return Object.assign((t, hold, fire) => { const puff = hold > 0 ? .3 * hold + .04 * Math.sin(t * 60) : 0, k = Math.exp(-fire * 4.5); b.scale.set(1 + puff, 1 + puff * .9, 1 + puff * .6); b.position.y = fire < .5 ? Math.abs(Math.sin(fire * 12)) * .22 * k : 0; b.position.z = -Math.min(1, fire * 9) * .5 * k; h.rotation.z = Math.sin(t * 2.1) * .07 + (hold > 0 ? Math.sin(t * 45) * .05 : 0); tail.rotation.z = fire < 1.4 ? t * 22 : t * 1.5; }, { keep: [tail] });
  },
  pan(g) {
    const p = new G.Group(); p.position.set(0, .1, -.62); g.add(p); const iron = lam('#33373f', { emissive: '#1b1e24', emissiveIntensity: .5 });
    add(p, cyl(.68, .6, .05, 28), iron, 0, .0, .62); const rim = add(p, new G.TorusGeometry(.68, .055, 8, 32), iron, 0, .05, .62); rim.rotation.x = Math.PI / 2;
    add(p, box(.15, .07, .8), '#b5442f', 0, .06, -.42); add(p, cyl(.05, .05, .09, 10), '#20232a', 0, .06, -.74);
    add(p, sph(.42, 20, 10), lam('#ffffff', { emissive: '#ffffff', emissiveIntensity: .2 }), .04, .05, .62, [1.08, .1, .92]); add(p, sph(.17, 16, 10), lam('#ffb31f', { emissive: '#ff9500', emissiveIntensity: .35 }), .06, .09, .6, [1, .62, 1]);
    add(g, cyl(.3, .36, .1, 16), '#8b6d4a', 0, .03, 0);
    return Object.assign((t, hold, fire) => { p.rotation.x = hold > 0 ? .1 * hold : fire < 1.2 ? -1.15 * Math.exp(-fire * 5) * Math.cos(fire * 10) : 0; p.position.y = .1 + (hold > 0 ? Math.sin(t * 70) * .012 : 0); }, { keep: [] });
  },
  toilet(g) {
    const w = lam('#ffffff', { emissive: '#ffffff', emissiveIntensity: .24 }), b = new G.Group(); b.rotation.y = Math.PI; g.add(b); // bowl toward the player, tank on the green side
    add(b, cyl(.28, .36, .34, 20), w, 0, .17, 0); add(b, cyl(.46, .3, .26, 24), w, 0, .42, 0, [1, 1, 1.12]);
    const seat = add(b, new G.TorusGeometry(.4, .065, 8, 28), w, 0, .56, 0, [1, 1.12, 1]); seat.rotation.x = Math.PI / 2;
    const water = add(b, new G.CircleGeometry(.37, 24), lam('#58c4ff', { emissive: '#2a9be0', emissiveIntensity: .6 }), 0, .55, 0); water.rotation.x = -Math.PI / 2; const sw = add(b, new G.RingGeometry(.12, .18, 20, 1, 0, 4.4), new G.MeshBasicMaterial({ color: '#ffffff', side: G.DoubleSide }), 0, .556, 0); sw.rotation.x = -Math.PI / 2;
    const lid = new G.Group(); lid.position.set(0, .58, -.42); b.add(lid); add(lid, cyl(.44, .44, .05, 24), '#ffd9e6', 0, .42, -.05).rotation.x = Math.PI / 2;
    add(b, box(.72, .5, .24), w, 0, .82, -.62); add(b, box(.78, .06, .3), w, 0, 1.09, -.62); add(b, cyl(.05, .05, .05, 12), '#ffc93c', 0, 1.14, -.62);
    const spout = add(g, new G.ConeGeometry(.3, 1, 16, 1, true), new G.MeshBasicMaterial({ color: '#9fe2ff', transparent: true, opacity: .7, side: G.DoubleSide, depthWrite: false }), 0, .6, .1); spout.castShadow = false; spout.rotation.x = Math.PI - .45;
    return Object.assign((t, hold, fire) => { sw.rotation.z = -t * (hold > 0 ? 24 : 1.6); b.rotation.z = hold > 0 ? Math.sin(t * 55) * .035 : 0; lid.rotation.x = -.12 + (hold > 0 ? Math.sin(t * 34) * .22 : 0); const k = fire < .7 ? Math.sin(Math.min(1, fire / .7) * Math.PI) : 0; spout.visible = k > .02; spout.scale.set(.6 + k, .2 + 3 * k, .6 + k); spout.position.set(0, .55 + 1.35 * k, .1 + .65 * k); }, { keep: [sw, spout] });
  },
  hippo(g) {
    const b = new G.Group(); g.add(b); const sk = lam('#9d8bc7', { emissive: '#7e6cb0', emissiveIntensity: .25 }), pale = '#cdbfe6';
    add(b, sph(.46), sk, 0, .46, -.2, [1, .95, 1.05]); for (const x of [-.24, .24]) add(b, cyl(.12, .12, .22, 10), '#8474ad', x, .1, .02);
    const up = new G.Group(); up.position.set(0, .66, .1); b.add(up); add(up, sph(.36), sk, 0, .1, .1, [1.05, .72, 1.15]); add(up, sph(.3), pale, 0, .04, .38, [1.15, .62, .8]);
    for (const x of [-.12, .12]) { add(up, sph(.045, 8, 6), '#5c4a86', x, .19, .55); add(up, sph(.1, 10, 8), sk, x * 1.5, .36, .02); add(up, sph(.066, 10, 8), '#ffffff', x * 1.5, .39, .08); add(up, sph(.036, 8, 6), '#241c38', x * 1.5, .4, .135); add(up, sph(.08, 8, 6), '#8474ad', x * 2.5, .3, -.16); }
    const jaw = new G.Group(); jaw.position.set(0, .5, .08); b.add(jaw); add(jaw, sph(.3), pale, 0, -.04, .28, [1.1, .42, 1]); add(jaw, sph(.24, 14, 8), '#ff8fa8', 0, .03, .3, [1, .25, .95]); for (const x of [-.16, .16]) add(jaw, box(.08, .11, .06), '#ffffff', x, .1, .5);
    return Object.assign((t, hold, fire) => { // mouth toward the ball while waiting, turns to the green to sneeze
      const turn = hold > 0 ? Math.min(1, hold * 1.7) : fire < 1.2 ? 1 : Math.max(0, 1 - (fire - 1.2) * 2); b.rotation.y = Math.PI * (1 - turn * turn * (3 - 2 * turn));
      const open = hold > 0 ? (hold < .15 ? .5 : hold > .7 ? .35 : 0) : fire < .5 ? .75 * Math.exp(-fire * 4) + .1 : .32 + .1 * Math.sin(t * 1.8); up.rotation.x = -open; jaw.rotation.x = open * .8; const ch = hold > 0 ? hold * .22 : 0; b.scale.set(1 + ch, 1 + ch * .6, 1 + ch * .4); b.position.z = fire < .6 ? .22 * Math.exp(-fire * 6) : hold > .7 ? -.2 : 0; }, { keep: [] });
  },
  pants(g) {
    for (const x of [-.85, .85]) { add(g, cyl(.06, .08, 1.5, 10), '#b9834f', x, .75, 0); add(g, sph(.1, 10, 8), '#ffc93c', x, 1.53, 0); }
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#fff7fb'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#ff4f7f'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { q.beginPath(); q.arc(14 + i * 26 + (j % 2) * 13, 12 + j * 26, 7, 0, 7); q.fill(); }
    const tx = new G.CanvasTexture(c); tx.colorSpace = G.SRGBColorSpace; tx.userData.disposable = true; tx.wrapS = tx.wrapT = G.RepeatWrapping; tx.repeat.set(4, .75); const cloth = new G.MeshLambertMaterial({ map: tx, side: G.DoubleSide, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .25 });
    const p = new G.Group(); p.position.y = .78; g.add(p); add(p, cyl(.46, .5, .4, 20, true), cloth, 0, .08, 0, [1, 1, .55]); add(p, cyl(.475, .475, .1, 20, true), lam('#ff4f7f', { side: G.DoubleSide }), 0, .3, 0, [1, 1, .56]); for (const x of [-.25, .25]) { const l = add(p, cyl(.25, .3, .32, 16, true), cloth, x, -.22, 0, [1, 1, .85]); l.rotation.z = x * .5; }
    const straps = [-1, 1].map(s => add(g, cyl(.028, .028, 1, 6), '#ff4f7f'));
    return Object.assign((t, hold, fire) => { const z = hold > 0 ? -1.15 * Math.sqrt(hold) : fire < 1.5 ? .85 * Math.exp(-fire * 3.2) * Math.cos(fire * 17) : Math.sin(t * 1.7) * .03; p.position.z = z; p.rotation.x = z * .35; p.scale.z = 1 + Math.abs(z) * .25; straps.forEach((m, i) => { const s = i ? 1 : -1, x0 = s * .85, x1 = s * .46, L = Math.hypot(x1 - x0, z, .35); m.position.set((x0 + x1) / 2, 1.24, z / 2); m.scale.y = L; m.quaternion.setFromUnitVectors(new G.Vector3(0, 1, 0), new G.Vector3((x1 - x0) / L, -.35 / L, z / L).normalize()); }); }, { keep: [...straps] });
  },
  plunger(g) {
    const p = new G.Group(); g.add(p); const red = lam('#e8432e', { emissive: '#b32412', emissiveIntensity: .35, side: G.DoubleSide });
    const cup = new G.Group(); p.add(cup); add(cup, new G.SphereGeometry(.46, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, .08, 0, [1, .85, 1]); const rim = add(cup, new G.TorusGeometry(.47, .06, 8, 28), red, 0, .08, 0); rim.rotation.x = Math.PI / 2;
    const stick = new G.Group(); stick.position.y = .44; p.add(stick); add(stick, cyl(.06, .06, 1.0, 12), '#d8a25e', 0, .5, 0); add(stick, sph(.09, 10, 8), '#d8a25e', 0, 1.0, 0); for (const [i, a] of [0, 2.09, 4.19].entries()) { const f = add(stick, box(.03, .26, .22), i ? '#3f7bff' : '#ffc93c', Math.sin(a) * .12, .16, Math.cos(a) * .12); f.rotation.y = a; }
    return Object.assign((t, hold, fire) => { const sq = hold > 0 ? .5 * Math.sqrt(hold) : fire < 1.3 ? -.55 * Math.exp(-fire * 4) * Math.cos(fire * 15) : .03 * Math.sin(t * 2.4); cup.scale.set(1 + sq * .45, Math.max(.3, 1 - sq), 1 + sq * .45); stick.position.y = .44 * Math.max(.3, 1 - sq) + .02; p.rotation.x = .16 + (hold > 0 ? Math.sin(t * 50) * .02 : 0); }, { keep: [] });
  },
};

function labelSprite(text, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const q = c.getContext('2d'); q.font = '900 30px "Malgun Gothic",sans-serif'; const w = Math.min(248, q.measureText(text).width + 34);
  const F = document.documentElement.classList.contains('film'); q.fillStyle = F ? 'rgba(255,250,236,.96)' : 'rgba(10,26,34,.86)'; q.strokeStyle = col; q.lineWidth = 4; q.beginPath(); q.roundRect((256 - w) / 2, 8, w, 48, 22); q.fill(); q.stroke(); q.fillStyle = F ? '#4a2f1d' : '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 128, 34);
  const t = new G.CanvasTexture(c); t.colorSpace = G.SRGBColorSpace; t.userData.disposable = true; const s = new G.Sprite(new G.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(1.9, .475, 1); return s;
}
// one gadget with its glowing floor ring and name tag. userData.hit(t) = ball went in, userData.fire(t) = ball thrown
export function makeGadget(def) {
  const root = new G.Group(), body = new G.Group(); root.add(body); const anim = BUILD[def.kind](body); bake(body, anim.keep || []); const col = def.role === 'green' ? '#ffd23f' : '#58e0ff';
  const ring = new G.Mesh(new G.RingGeometry(.56, .68, 40), new G.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: G.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .035; root.add(ring);
  const tag = labelSprite((def.role === 'green' ? '⛳ ' : '⏩ ') + GADGET_INFO[def.kind].name, col); tag.position.y = 1.95; tag.renderOrder = 9; root.add(tag);
  // stand it up on the course, front = horizontal direction of the throw
  const U = new G.Vector3(...def.U), F = new G.Vector3(def.launch[0], 0, def.launch[2]); F.addScaledVector(U, -F.dot(U)).normalize(); const R = new G.Vector3().crossVectors(U, F); root.quaternion.setFromRotationMatrix(new G.Matrix4().makeBasis(R, U, F)); root.position.set(...def.pos);
  const st = { t0: -99, t1: -99, hold: .7 };
  root.userData = { hit(t, hold) { st.t0 = t; st.t1 = 1e9; st.hold = hold; }, fire(t) { st.t0 = -99; st.t1 = t; },
    update(t, cam) { if (cam) tag.material.opacity = Math.max(0, Math.min(1, (cam.position.distanceTo(root.position) - 4.5) / 2)); const h = st.t1 > 1e8 ? Math.min(1, Math.max(.001, (t - st.t0) / st.hold)) : 0; anim(t, h, h > 0 ? 99 : t - st.t1); ring.scale.setScalar(1 + .08 * Math.sin(t * 3.4)); ring.material.opacity = .55 + .3 * Math.sin(t * 3.4); tag.position.y = 1.95 + .05 * Math.sin(t * 1.9); } };
  return root;
}
