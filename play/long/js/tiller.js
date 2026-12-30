// The power tiller of 차차: engine, trailer, load, wheels and flywheel each move by themselves, in time with the beat of the engine. A picture only.
import * as T from '../../vendor/three-lite.js';
import { model } from './things.js';
import { sfx } from './sound.js';
const AXLE = [.36, .45], REAR = [.25, -.82], PIPE = [-.27, 1.35, 1.08], N = 18;
function tail() { // what hangs at the back: the triangle of a slow vehicle and a number plate
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'), tri = (r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 3; i++) g.lineTo(104 + Math.sin(i * 2.0944) * r, 116 - Math.cos(i * 2.0944) * r); g.fill(); };
  g.lineJoin = 'round'; tri(106, '#c21f16'); tri(66, '#ff8a1c'); g.fillStyle = '#23262f'; g.beginPath(); g.roundRect(214, 44, 286, 112, 14); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(222, 52, 270, 96, 10); g.fill(); g.fillStyle = '#1f7a45'; g.font = '66px Jua,"Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('차차 1호', 357, 104);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(.58, .2175), new T.MeshLambertMaterial({ map: t, alphaTest: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 })); m.rotation.y = Math.PI; m.position.set(0, .6, -1.336); return m;
}
export function makeTiller(scene) {
  const g = new T.Group(), head = new T.Group(), cart = new T.Group(), load = model('load'), fly = model('flywheel'), W = [model('lug', '#ffffff', 2), model('tyre', '#ffffff', 2)], X = [.4, .585], m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  // engine and trailer turn round their own axle
  const eng = model('engine'), bed = model('trailer'); eng.position.set(0, -AXLE[0], -AXLE[1]); fly.position.set(-.345, .52 - AXLE[0], .95 - AXLE[1]); head.add(eng, fly); head.position.set(0, ...AXLE);
  const back = tail(), box = new T.Group(); box.position.set(0, -REAR[0], -REAR[1]); box.add(bed, load, back); cart.add(box); cart.position.set(0, ...REAR); g.add(head, cart, ...W); scene.add(g);
  const smoke = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .72, depthWrite: false }), N), P = Array.from({ length: N }, () => ({ a: 9 })), C = new T.Color(); smoke.frustumCulled = false; for (let i = 0; i < N; i++) smoke.setColorAt(i, C.set('#fff')); scene.add(smoke);
  let beat = 0, turn = 0, wheel = 0, pi = 0, sway = 0, kick = 0; const zero = new T.Matrix4().makeScale(0, 0, 0);
  return { g, floor: 0, lean: 0,
    // v: speed in units; near: how loud it is; hop: jumping, no road under the wheels
    update(t, dt, v, hop, near, see) {
      const go = Math.min(1, v / 9), was = Math.floor(beat); beat += dt * (3 + 2 * go); const hit = Math.floor(beat) > was, k = Math.exp(-(beat % 1) * 4.5);
      // the single cylinder: one hard knock at every beat, a second softer shiver after it
      kick = k * (.018 + .016 * go); head.position.y = AXLE[0] + kick; head.rotation.x = -.03 * k * (.5 + go) + .012 * Math.sin(beat * 12.57); head.rotation.z = .018 * Math.sin(beat * 6.28); sway += (Math.sin(t * 1.7) * .05 * go - sway) * (1 - Math.exp(-dt * 5)); head.rotation.y = sway;
      const road = hop ? 0 : go * (.5 * Math.abs(Math.sin(t * 7.3)) + .5 * Math.abs(Math.sin(t * 11.9 + 1))), bump = road * .045; cart.position.y = REAR[0] + bump * .6 + kick * .3; cart.rotation.x = .035 * go * Math.sin(t * 8.7) + .006 * k; cart.rotation.z = .03 * go * Math.sin(t * 6.1 + 1); cart.rotation.y = -sway * .6;
      load.position.y = Math.max(0, .05 * go * Math.sin(t * 13.1) * Math.sin(t * 3.7)) + (hop ? .05 : 0); load.rotation.z = .02 * go * Math.sin(t * 9.3); this.floor = cart.position.y - REAR[0]; this.lean = cart.rotation.z;
      wheel += v * dt; turn += dt * (9 + 16 * go); fly.rotation.x = turn; for (const [i, [w, r, y, z]] of [[W[0], .36, ...AXLE], [W[1], .25, ...REAR]].entries()) { for (const e of [0, 1]) { const yaw = i ? 0 : sway; e4.set(Math.min(wheel / r, 1e6) % 6.2832, yaw, 0, 'YXZ'); const x = (e ? -1 : 1) * X[i]; w.setMatrixAt(e, m4.compose(v4.set(x * Math.cos(yaw), y, z - x * Math.sin(yaw)), q4.setFromEuler(e4), one)); } w.instanceMatrix.needsUpdate = true; }
      if (hit && see) { if (near > .02) sfx.chug(near * (.45 + .55 * go)); { const p = P[pi = (pi + 1) % N]; v4.set(...PIPE); head.localToWorld(v4.set(PIPE[0], PIPE[1] - AXLE[0], PIPE[2] - AXLE[1])); Object.assign(p, { a: 0, x: v4.x, y: v4.y, z: v4.z, v: v * .93, s: .085 + Math.random() * .05, c: .3 + .25 * Math.random() }); } }
      P.forEach((p, i) => { p.a += dt / .85; if (p.a > 1) return smoke.setMatrixAt(i, zero); p.v *= Math.exp(-dt * .9); p.y += dt * (2.3 - p.a); p.z += p.v * dt; p.x -= dt * .75; const s = p.s * (.6 + 2 * p.a) * Math.min(1, (1 - p.a) * 3); smoke.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); smoke.setColorAt(i, C.setScalar(p.c + .5 * p.a)); }); smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true;
    } };
}
