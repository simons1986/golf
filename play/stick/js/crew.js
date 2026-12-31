// 차차와 깨공주가 큰 튜브를 타고 따라다니며 응원한다. 모습과 자세는 원래 게임의 것을 그대로 쓴다(cutout.js).
import * as T from '../../vendor/three-lite.js';
import { makeCutout, loadPoses } from './cutout.js';
const SIZE = .88, R = 1.16, UP = [0, .93, -.37]; // leaning back a little, because the camera looks from high above
// the recorded exclamations, by what is said in them
const V = Object.fromEntries([['chacha', { 예에: '02_ye.mp3', 호호: '03_hohoho.mp3', 야호: '04_yaho.mp3', 히히: '05_hihihi.mp3', 에헤이: '06_ehei.mp3', 우후: '07_woohoo.mp3', 흐흐: '08_hehe.mp3', 앗싸: '09_assa.mp3' }], ['kkae', { 쿠: '01_ku.mp3', 나이스: '02_nice.mp3', 오: '03_oh_short.mp3', 오잉: '04_oh_high.mp3', 이야: '05_iya.mp3', 오오: '06_oh_long.mp3', 와우: '07_wow.mp3', 대박: '08_daebak.mp3', 미쳤다: '09_michyeotta.mp3', 아이고: '10_aigo.wav' }]].flatMap(([d, l]) => Object.entries(l).map(([k, f]) => [k, '../voice/clips/' + d + '/' + f])));
// what the two do: [how often, first voice, second voice (a moment later), pose of 깨공주, pose of 차차, seconds, words of 깨공주, words of 차차]. Only one of them speaks in a bubble at a time
const ACT = {
  start: [1, [], [], ['cheer'], ['wave'], 1.2, ['가 봅시다!', '오늘 신기록 가요!'], ['살살 쳐요, 살살~', '바다에 빠지면 끝이에요!']],
  hot: [1, ['오오', '오잉'], [], ['surprise'], ['look'], 1.1, [], []],
  stick1: [1, ['나이스', '앗싸', '이야'], ['우후', '오'], ['clap', 'thumb', 'cheer'], ['smirk', 'clap'], 1.6, ['나이스 샷!', '딱이에요, 딱!'], ['앗싸~', '오~ 좀 치시네?']],
  stick2: [1, ['와우', '대박'], ['앗싸', '야호'], ['jump', 'dance'], ['clap', 'laugh'], 1.8, ['또 붙였어! 대박!', '불붙었다!'], ['어? 이거 실력인데?', '앗싸, 또!']],
  stick3: [1, ['미쳤다', '대박'], ['야호', '앗싸'], ['burst', 'dance'], ['pound', 'clap'], 2.2, ['미쳤다, 미쳤어!', '손에 자석 달았어요?'], ['말도 안 돼~!', '나도 좀 알려 줘요!']],
  bull: [1, ['미쳤다', '대박', '와우'], ['앗싸', '야호'], ['burst'], ['tears', 'clap'], 2.2, ['퍼펙트!!', '홀컵에 쏙! 퍼펙트!'], ['이건 인정!', '와, 이걸 넣네!']],
  close: [1, ['이야', '오'], ['예에'], ['thumb', 'clap'], ['smirk'], 1.2, ['굿! 조금만 더!', '굿 샷!'], ['오~ 거의 붙었다']],
  ok: [.55, ['오', '쿠', '이야', '예에', '우후'], [], ['nod', 'thumb', 'clap'], ['look', 'smirk', 'back'], 1, ['좋아요!', '굿!', '잘 가고 있어요!'], ['음~ 나쁘지 않아', '다음은 붙여 봐요']],
  edge: [1, ['아이고', '오잉'], ['에헤이'], ['surprise'], ['shrug'], 1.6, ['휴~ 떨어지는 줄!'], ['간 떨어질 뻔했네!']],
  best: [1, ['대박', '미쳤다'], ['야호', '앗싸'], ['burst'], ['clap', 'pound'], 2.4, ['신기록이에요!!'], ['신기록! 한 홀만 더!']],
  near: [1, ['아이고'], ['에헤이'], ['surprise'], ['shrug'], 2.4, ['아이고, 아까워!'], ['에헤이~ 한 뼘인데!']],
  miss: [1, ['에헤이', '히히', '호호', '흐흐'], ['아이고'], ['surprise'], ['laugh', 'shrug'], 2.2, ['괜찮아요, 다시!'], ['풍덩~']],
  soaked: [1, ['오잉'], ['히히', '호호'], ['surprise'], ['tears', 'sitlaugh'], 2.6, ['어머, 물벼락!'], ['공이 샤워를 하네!']],
  late: [1, ['아이고'], ['에헤이'], ['surprise'], ['wave'], 2.4, ['어머, 가 버렸어!'], ['잘 가요~']],
  boat: [1, ['오'], [], ['cheer'], ['look'], 1.8, ['배에 태워 보세요!'], ['어이~ 배 온다!']],
  whale: [1, ['와우', '오잉'], [], ['surprise'], ['look'], 1.8, ['고래 등에 올려요!'], ['고래다, 고래!']],
  soonwhale: [1, ['오잉'], [], ['look'], ['surprise'], 1.9, ['다음 홀에 고래가 와요!'], ['고래가 오고 있어!']],
  soonspout: [1, ['오잉'], [], ['look'], ['surprise'], 1.9, ['다음 고래는 물을 뿜어요!'], ['다음 홀은 물 조심!']],
  spout: [1, ['오잉'], [], ['surprise'], ['shh'], 1.8, ['물기둥 조심해요!'], ['쉿, 멈출 때 쳐요']],
  fever: [1, ['미쳤다', '대박'], ['야호', '앗싸'], ['dance'], ['clap', 'laugh'], 2.6, ['피버! 다 같이 춤춰요!'], ['파티다, 파티!', '거북아, 너도 추냐?']],
  ten: [1, ['와우', '대박'], ['야호'], ['cheer', 'jump'], ['clap'], 2, ['10홀 더 왔어요!', '여기까지 오다니!'], ['슬슬 어려워져요~', '이제부터 진짜예요!']],
  spring: [1, ['오잉'], [], ['cheer'], ['look'], 1.8, ['통통 발판이에요!'], ['발판부터 맞혀요!']],
  pulse: [1, ['오잉'], [], ['surprise'], ['shh'], 1.8, ['그린이 숨을 쉬어요!'], ['커질 때를 노려요!']],
  world: [1, ['와우', '이야'], [], ['dance', 'cheer'], ['wave'], 1.8, ['와, 여기 예쁘다!'], ['새 바다 도착!']],
  wait: [1, ['쿠', '흐흐', '예에'], [], ['cheer', 'nod'], ['watch', 'back', 'shh'], 2, ['할 수 있어요!', '천천히 해도 돼요!'], ['해 지겠어요~', '졸린데요…']],
};
export function makeCrew(scene, splash = () => {}) {
  const raft = new T.Group(), cv = document.createElement('canvas'); cv.width = 256; cv.height = 8; const q = cv.getContext('2d'); for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#ffffff' : '#ff5f57'; q.fillRect(i * 32, 0, 32, 8); }
  const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const mesh = (g, m, y, sh = true) => { const o = new T.Mesh(g, m); o.position.y = y; o.castShadow = sh; o.receiveShadow = true; raft.add(o); return o; };
  const tube = mesh(new T.TorusGeometry(R, .27, 14, 56), new T.MeshLambertMaterial({ map }), .06); tube.rotation.x = Math.PI / 2; const deck = mesh(new T.CylinderGeometry(R * .97, R * .97, .1, 40), new T.MeshLambertMaterial({ color: '#f2cf96' }), .1);
  const foam = new T.Mesh(new T.RingGeometry(R + .2, R + .38, 48), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.y = -.06; raft.add(foam); scene.add(raft);
  const man = {}, off = { chacha: [-.5, .02], kkae: [.52, .12] }; for (const w in off) { const c = man[w] = makeCutout(w); c.userData.film([-.35, .85, .3], new T.Group()); c.userData.place([0, 0, 0], UP); c.scale.setScalar(SIZE); scene.add(c); } loadPoses();
  const at = new T.Vector3(), goal = new T.Vector3(); let t = 0, placed = false, nextVoice = 0, who = '', level = 0, lift = 0, vy = 0, spin = 0, nextWords = 0, lastWords = '', bub = null; const later = [], _v = new T.Vector3(); const bufs = {}; let ctx = null, dest = null;
  const pick = l => l[Math.floor(Math.random() * l.length)];
  let voice = null; /* one voice at a time: a new one cuts the old one short */
  const play = f => { const b = bufs[f]; if (!ctx || !b) return; if (voice) { try { voice.g.gain.setTargetAtTime(0, ctx.currentTime, .03); voice.n.stop(ctx.currentTime + .15); } catch {} } const n = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.5; n.buffer = b; n.connect(g).connect(dest); n.start(); voice = { n, g }; level = 1; who = f.includes('/kkae/') ? 'kkae' : 'chacha'; };
  const hush = () => { bub?.e.remove(); bub = null; };
  function words(w, txt, sec) { hush(); const e = document.createElement('div'); e.className = 'bub'; e.textContent = txt; document.body.append(e); bub = { e, w, end: t + sec, W: e.offsetWidth, H: e.offsetHeight }; }
  return {
    /* is this place under the tube, now or where it is going? */ covers: (x, z, more = 0) => Math.min(Math.hypot(x - at.x, z - at.z), Math.hypot(x - goal.x, z - goal.z)) < R + 1.9 + more,
    raft, man, radius: R + .27,
    sound(ac, out) { if (ctx) return; ctx = ac; dest = out; for (const f of Object.values(V)) fetch(f).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bufs[f] = b; }).catch(() => {}); },
    show(on) { if (!on) hush(); raft.visible = on; for (const w in man) man[w].visible = on; }, // the big pictures take over on the result screen
    goTo(x, z, now) { goal.set(x, -1.02, z); if (now || !placed) { at.copy(goal); placed = true; } },
    /* a new run: nothing of the last one goes on */
    quiet() { later.length = 0; hush(); lift = vy = spin = 0; },
    get says() { return bub?.e.textContent || ''; },
    react(kind, n = 0, bull = false) {
      const a = ACT[kind === 'stick' ? bull ? 'bull' : 'stick' + Math.min(n, 3) : kind]; if (!a || Math.random() > a[0]) return; const [, v1, v2, kp, cp, sec, kw, cw] = a, loud = kind !== 'ok' && kind !== 'wait';
      man.kkae.userData.pose(pick(kp), sec, t); man.chacha.userData.pose(pick(cp), sec, t); later.length = 0;
      if (v1.length && (loud || t > nextVoice)) { play(V[pick(v1)]); nextVoice = t + 1.5; if (v2.length) later.push([t + .62, V[pick(v2)]]); }
      const l = [...kw.map(x => ['kkae', x]), ...cw.map(x => ['chacha', x])].filter(x => x[1] !== lastWords); if (l.length && (loud || t > nextWords)) { const [w, x] = pick(l); lastWords = x; words(w, x, Math.max(1.5, sec)); nextWords = t + 4; }
      if (kind === 'stick' || kind === 'best') { vy = Math.min(5.4, 2.6 + n * .7 + (bull ? 1.2 : 0)); if (n > 1 || bull || kind === 'best') spin = 6.2832; } if (kind === 'soaked' || kind === 'near') vy = 2; },
    update(dt, cam, ball, pin) { t += dt; while (later.length && later[0][0] < t) play(later.shift()[1]); if (vy || lift > 0) { vy -= 15 * dt; lift += vy * dt; if (lift <= 0) { if (vy < -2) { splash(at.x - R, at.z + .4, .5); splash(at.x + R, at.z + .4, .5); } lift = vy = 0; } } spin *= Math.exp(-dt * 3.2); level *= Math.exp(-dt * 5); const was = at.x; at.lerp(goal, 1 - Math.exp(-dt * 2.6)); const bob = Math.sin(t * 1.7) * .05 + lift, tip = Math.sin(t * 1.3) * .03 - (at.x - was) / Math.max(dt, .001) * .02; raft.position.set(at.x, at.y + bob, at.z); raft.rotation.z = tip; raft.rotation.y = Math.sin(t * .4) * .3 + spin; foam.visible = lift < .05; foam.scale.setScalar(1 + .05 * Math.sin(t * 2.1));
      for (const w in man) { const c = man[w], [x, z] = off[w]; c.position.set(at.x + x, at.y + bob + .16 + x * tip, at.z + z); c.userData.face([ball.x, ball.y, ball.z]); c.userData.update(t, dt, cam, w === who ? level * .7 : 0); }
      if (bub) { if (t > bub.end) return hush(); const P = (x, y, z) => { _v.set(x, y, z).project(cam); return [(_v.x + 1) / 2 * innerWidth, (1 - _v.y) / 2 * innerHeight]; }, [x, z] = off[bub.w], h = P(at.x + x * .4, at.y + 3.15, at.z), l = P(at.x + x, at.y - .1, at.z + z + .9), c = P(pin.x, .3, pin.z), hw = bub.W / 2 + 8, X = Math.max(hw, Math.min(innerWidth - hw, h[0])), hit = ([a, b], y0, y1) => Math.abs(a - X) < hw + 26 && b > y0 - 34 && b < y1 + 34, q = P(ball.x, .1, ball.z), low = hit(c, h[1] - bub.H, h[1]) || hit(q, h[1] - bub.H, h[1]), y = low ? l[1] + bub.H + 10 : h[1]; bub.e.classList.toggle('low', low); bub.e.style.left = X + 'px'; bub.e.style.top = y + 'px'; bub.e.style.setProperty('--t', Math.max(-hw + 26, Math.min(hw - 26, (low ? l[0] : h[0]) - X)) + 'px'); } }
  };
}
