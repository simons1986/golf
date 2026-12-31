/* 늦었다! 티오프 - 오프닝 만화: 늦잠 → 쏟아지는 메시지 → 벌떡 → 달리기 → 출발. 그림은 코덱스가 그렸고(드라이버마다 다르다), 규칙·점수와 상관없다 */
const { max, min } = Math, $ = id => document.getElementById(id);
/* 누가 언제 무엇을 보냈나: [사람 번호(0 룰루 1 차차 2 깨공주 3 동그레), 글]. 운전하는 사람 것은 빠진다 */
const CHAT = [[0, '태우러 온다더니 언제 오는 거야!!'], [1, '나 장터 앞에 서 있어유…'], [2, '설마… 아직 자는 거 아니죠?!'], [3, '티오프 늦겠어요! 여보세요??']], LAST = ['전화 좀 받아!!!!', '전화 좀 받아유!!!!', '전화 좀 받아요!!!!', '전화 좀 받으세요!!!!'], CLOCK = ['6:05', '6:11', '6:18', '6:28'], WHO = ['룰루 회장', '차차', '깨공주', '동그레'];
export const SCENE = { wake: 5.9, run: 7.4, go: 8.7, car: 10.2, end: 11.7 };
/* 차차와 깨공주는 실제 회원을 본뜬 캐릭터라 새로 그리지 않는다. 얼굴이 안 나오는 그림을 쓴다 */
const SET = ['lulu', 'any', 'any', 'dong'], src = (d, k) => new URL(`../img/story/${SET[d]}${k}.webp`, import.meta.url).href, kept = {};
/* 네 장이 모두 준비되면 true. 하나라도 못 받으면 false(이야기를 건너뛰고 바로 출발) */
export const preload = d => kept[SET[d]] ||= Promise.all([1, 2, 3, 4].map(k => { const i = new Image(); i.src = src(d, k); return i.decode().then(() => i); })).then(() => true, () => { delete kept[SET[d]]; return false; });

export function makeStory(view, snd, faces) {
  let bad = false, from = 0, t = 0, n = 0, step = 0, done = null, told = 0, buzz = 0, snore = .3, list = [], ready = false, wait = 0; const { sfx } = snd, W = $('story');
  const at = (k, f) => { if (step === k) { step++; f(); } }, hum = ms => navigator.vibrate?.(ms);
  return {
    start(driver, end) { snd.scene(true); told = 0; done = end; t = n = step = buzz = wait = 0; snore = .3; ready = bad = false; from = performance.now(); $('miss').textContent = ''; preload(driver).then(ok => { ready = true; bad = !ok; }); [1, 2, 3, 4].forEach(k => { $('p' + k).querySelector('i').style.backgroundImage = `url(${src(driver, k)})`; });
      const l = CHAT.filter(c => c[0] !== driver); list = [...l, [l[0][0], LAST[l[0][0]]]].map(([i, s], k) => [1.7 + k * .95, i, CLOCK[k], s]); $('chat').innerHTML = ''; $('phone').hidden = true; W.className = 's1'; W.hidden = false; },
    stop() { W.hidden = true; for (const k of [1, 2, 3, 4]) $('p' + k).querySelector('i').style.backgroundImage = ''; for (const k in kept) delete kept[k]; snd.scene(false); hum(0); view.intro = null; const f = done; done = null; f?.(); },
    get t() { return t; }, /* 연 지 얼마나 됐나(그림을 기다리는 동안에도 건너뛸 수 있게) */ get open() { return performance.now() - from; }, /* 0 아직 만화, 1 음악이 시작됨, 2 출발 소리까지 냈음 */ get told() { return told; },
    update(dt, g, clock) {
      if (bad || !ready && (wait += dt) > 6) return this.stop(); if (!ready) return; t += dt; if (t >= SCENE.end) return this.stop();
      if (t < SCENE.wake) { if ((snore -= dt) < 0) { snore = 1.9; if (t < 3) sfx.snore(); } if (t > 1 && (buzz -= dt) < 0) { buzz = .8; sfx.buzz(); } }
      if (t > 1.4 && t < SCENE.wake) at(0, () => { $('phone').hidden = false; hum([60, 60, 60]); });
      while (n < list.length && t > list[n][0]) { const [, i, time, s] = list[n++], d = document.createElement('div'), f = faces[i]; d.innerHTML = `<i ${f ? `style="background-image:url(${f})"` : ''}>${f ? '' : WHO[i][0]}</i><p><b></b><span></span><time></time></p>`; d.querySelector('b').textContent = WHO[i]; d.querySelector('span').textContent = s; d.querySelector('time').textContent = time; if (n === list.length) d.className = 'last'; const c = $('chat'); c.append(d); while (c.scrollHeight > c.clientHeight + 2 && c.children.length > 1) c.firstChild.remove(); $('miss').textContent = `부재중 전화 ${[3, 8, 13, 18][n - 1]}통`; sfx.ding(n); }
      if (t > SCENE.wake) at(1, () => { $('phone').hidden = true; W.className = 's2'; sfx.gasp(); }); if (t > SCENE.run) at(2, () => { W.className = 's3'; sfx.alarm(); hum(120); }); if (t > SCENE.go) at(3, () => { W.className = 's4'; sfx.skid(); sfx.boost(2); hum(60); });
      if (t < SCENE.car) return; /* 만화가 걷히면 집 앞의 차. 카메라가 뒤로 돌아 그대로 게임이 된다 */
      at(4, () => { told = 2; W.className = 's5'; snd.rewind(); snd.music(true); sfx.horn(); sfx.start(); view.jolt(1.1); view.shake(.3); });
      view.intro = min(1, max(0, (t - SCENE.car) / (SCENE.end - SCENE.car))); view.draw(g, clock, dt, null);
    },
  };
}
