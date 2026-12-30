// 차차 on his power tiller (left) and 깨공주 in her open sports car (right) drive along with the ball. They only keep it company: nothing here touches the shot.
import * as T from '../../vendor/three-lite.js';
import { makeCutout, loadPoses } from '../../js/cutout.js';
import { M, HALF } from './places.js';
import { makeGear } from './worlds.js';
import { model } from './things.js';
import { makeTiller } from './tiller.js';
const SIZE = .62, CARS = {
  chacha: { side: 1, seat: [0, .49, -.42], base: 3.7, top: 185, pull: 3, shake: 0, hz: 26 },
  kkae: { side: -1, kind: 'roadster', color: '#ff3f74', seat: [.19, .08, -.3], base: 4.3, top: 190, pull: 3.4, shake: .008, hz: 40 },
};
export function makeEscort(scene, sunDir) {
  const L = Object.entries(CARS).map(([who, c]) => { const till = c.kind ? null : makeTiller(scene), car = till ? till.g : model(c.kind, c.color), man = makeCutout(who); man.userData.film(sunDir, new T.Group()); man.userData.place([0, 0, 0], [0, 1, 0]); man.scale.setScalar(SIZE); scene.add(car, man); return { who, ...c, car, till, man, z: 0, v: 0, x: 2, hop: 0, vy: 0 }; }); loadPoses();
  const by = Object.fromEntries(L.map(q => [q.who, q]));
  const gear = makeGear(scene); let rev = 0; // how loud the engine is: it is heard for a moment when something happens, then fades away
  return { L, by, rev(k = 1) { rev = Math.max(rev, k); }, get loud() { return rev; },
    pose(a, b, t, sec = 2.4) { by.chacha.man.userData.pose(a, sec, t); by.kkae.man.userData.pose(b, sec, t); },
    gear, line(z) { gear.reset(); for (const q of L) { q.z = z + q.base * (innerWidth > innerHeight ? .62 : 1); q.v = 0; q.hop = q.vy = 0; } }, // at the start: side by side with the ball
    jump(v = 1.6) { for (const q of L) if (q.hop < .05) q.vy = v * (q.who === 'chacha' ? 1.25 : .8); },
    // z, v: place and speed of the ball; half: how far to the side the picture reaches there; stop: the ball has come to rest
    update(t, dt, cam, z, v, stop, fast, world = '', falling = false) {
      gear.step(dt, world, falling);
      rev = Math.max(0, rev - dt / 2.4);
      for (const q of L) {
        const goal = z + q.base * (cam.aspect > 1 ? .62 : 1) + (fast && q.who === 'kkae' ? 1.6 : 0), want = stop ? (goal - q.z) * 3 : v + (goal - q.z) * q.pull; q.v += (Math.max(0, Math.min(q.top * M, want)) - q.v) * (1 - Math.exp(-dt * (stop ? 9 : q.who === 'chacha' ? 7 : 10))); q.z += q.v * dt; if (q.z < z - 9) q.z = z - 9; if (stop && q.z < goal - 5) q.z = goal - 5; // never lost for good
        const depth = Math.max(5, q.z - cam.position.z), half = depth * Math.tan(cam.fov * Math.PI / 360) * cam.aspect, x = Math.max(1.5, Math.min(HALF - .75, half - 1.12)); q.x += (x - q.x) * (1 - Math.exp(-dt * 4));
        q.vy -= 13 * dt; q.hop = Math.max(0, q.hop + q.vy * dt); if (!q.hop) q.vy = 0; const go = Math.min(1, q.v / 8), y = q.hop - gear.sink + (gear.lift ? gear.lift * (1 + .35 * Math.sin(t * 1.9 + q.side)) : 0) + Math.abs(Math.sin(t * q.hz)) * q.shake * (.25 + go), roll = Math.sin(t * q.hz * .5) * q.shake * .6 * (.3 + go), X = q.side * q.x;
        q.car.position.set(X, y, q.z); q.car.rotation.set(-q.vy * .045, 0, roll); q.man.position.set(X + q.seat[0] * 1, y + q.seat[1] + q.vy * -.004, q.z + q.seat[2]);
        const see = q.z > cam.position.z + .9; q.car.visible = q.man.visible = see; if (see) { q.man.userData.face([X * .2, 1, z - 2]); q.man.userData.update(t, dt, cam, 0); }
        gear.set(q.who, see, t, X, y, q.z);
        if (q.till) { q.till.update(t, dt, q.v, q.hop > .02, see ? rev * Math.max(0, 1 - Math.abs(q.z - z) / 14) : 0, see); q.man.position.y += q.till.floor; q.man.position.x -= q.till.lean * .5; }
      }
    } };
}
