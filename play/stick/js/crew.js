// 차차와 깨공주가 큰 튜브를 타고 따라다니며 응원한다. 모습과 자세는 원래 게임의 것을 그대로 쓴다(cutout.js).
import * as T from '../../vendor/three-lite.js';
import { makeCutout, loadPoses } from './cutout.js';
const SIZE = .88, R = 1.16, UP = [0, .93, -.37]; // leaning back a little, because the camera looks from high above
const V = (d, l) => l.map(f => '../voice/clips/' + d + '/' + f), CH = V('chacha', ['06_ehei.mp3', '05_hihihi.mp3', '08_hehe.mp3', '03_hohoho.mp3']), KK = V('kkae', ['02_nice.mp3', '03_oh_short.mp3', '01_ku.mp3', '05_iya.mp3']), BIG = V('kkae', ['07_wow.mp3', '08_daebak.mp3', '06_oh_long.mp3']), AIGO = V('kkae', ['10_aigo.wav', '04_oh_high.mp3']);
export function makeCrew(scene) {
  const raft = new T.Group(), cv = document.createElement('canvas'); cv.width = 256; cv.height = 8; const q = cv.getContext('2d'); for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#ffffff' : '#ff5f57'; q.fillRect(i * 32, 0, 32, 8); }
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const mesh = (g, m, y, sh = true) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = sh; o.receiveShadow = true; raft.add(o); return o; };
  const tube = mesh(new T.TorusGeometry(R, .27, 14, 56), new T.MeshLambertMaterial({ map }), .06); tube.rotation.x = Math.PI / 2; const deck = mesh(new T.CylinderGeometry(R * .97, R * .97, .1, 40), new T.MeshLambertMaterial({ color: '#f2cf96' }), .1);
  const foam = new T.Mesh(new T.RingGeometry(R + .2, R + .38, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.y = -.06; raft.add(foam); scene.add(raft);
  const man = {}, off = { chacha: [-.5, .02], kkae: [.52, .12] }; for (const w in off) { const c = man[w] = makeCutout(w); c.userData.film([-.35, .85, .3], new T.Group()); c.userData.place([0, 0, 0], UP); c.scale.setScalar(SIZE); scene.add(c); } loadPoses();
  const at = new T.Vector3(), goal = new T.Vector3(); let t = 0, placed = false, nextVoice = 0, level = 0; const bufs = {}; let ctx = null, dest = null;
  const pick = l => l[Math.floor(Math.random() * l.length)];
  function voice(list, force) { if (!ctx || !force && t < nextVoice) return; nextVoice = t + 2.6; const f = pick(list), play = b => { const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.5; s.buffer = b; s.connect(g).connect(dest); s.start(); level = 1; }; if (bufs[f]) play(bufs[f]); }
  return {
    raft, man, radius: R + .27,
    sound(ac, out) { if (ctx) return; ctx = ac; dest = out; for (const f of [...CH, ...KK, ...BIG, ...AIGO]) fetch(f).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bufs[f] = b; }).catch(() => {}); },
    show(on) { raft.visible = on; for (const w in man) man[w].visible = on; }, // the big pictures take over on the result screen
    goTo(x, z, now) { goal.set(x, -1.02, z); if (now || !placed) { at.copy(goal); placed = true; } },
    react(kind, n = 0) { const c = man.chacha.userData, k = man.kkae.userData;
      if (kind === 'ok') { if (Math.random() < .45) k.pose('nod', .9, t); if (Math.random() < .3) c.pose('look', 1, t); if (Math.random() < .16) voice(KK); }
      if (kind === 'stick') { k.pose(n > 2 ? 'dance' : n > 1 ? 'jump' : Math.random() < .5 ? 'clap' : 'thumb', 1.5, t); c.pose(n > 1 ? 'clap' : 'smirk', 1.4, t); voice(n > 1 ? BIG : KK, n > 1); }
      if (kind === 'best') { k.pose('burst', 2.2, t); c.pose('clap', 2.2, t); voice(BIG, true); }
      if (kind === 'near') { k.pose('surprise', 2.4, t); c.pose('shrug', 2.4, t); voice(Math.random() < .5 ? AIGO : CH, true); }
      if (kind === 'miss') { c.pose('laugh', 2.2, t); k.pose('surprise', 1.6, t); voice(CH, true); }
      if (kind === 'start') { k.pose('cheer', 1, t); c.pose('idle', .1, t); } },
    update(dt, cam, ball) { t += dt; level *= Math.exp(-dt * 5); const was = at.x; at.lerp(goal, 1 - Math.exp(-dt * 2.6)); const bob = Math.sin(t * 1.7) * .05, tip = Math.sin(t * 1.3) * .03 - (at.x - was) / Math.max(dt, .001) * .02; raft.position.set(at.x, at.y + bob, at.z); raft.rotation.z = tip; raft.rotation.y = Math.sin(t * .4) * .3; foam.scale.setScalar(1 + .05 * Math.sin(t * 2.1));
      for (const w in man) { const c = man[w], [x, z] = off[w]; c.position.set(at.x + x, at.y + bob + .16 + x * tip, at.z + z); c.userData.face([ball.x, ball.y, ball.z]); c.userData.update(t, dt, cam, level * .5); } }
  };
}
