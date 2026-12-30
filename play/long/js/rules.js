// 톡톡 장타왕: 손맛을 정하는 숫자는 모두 여기에 있다 (거리는 m, 시간은 초)
export const FEEL = {
  driveT: 1.7, driveV: 118,           // 첫 드라이버: 떠 있는 시간, 빠르기
  hopT: .98, hopShort: .975, hopMin: .5, // 톡 튄 뒤 떠 있는 시간, 갈수록 짧아지는 비율, 가장 짧은 시간
  hopV: 52, streakV: 4, maxV: 104,    // 튄 뒤 빠르기, «딱!» 연속마다 더 빨라지는 만큼, 최고
  ok: .24, okShrink: .982, okMin: .11, perfect: .3, // 맞았다고 보는 앞뒤 시간과 줄어드는 비율, 그중 «딱!»의 비율
  lag: .02, lagTouch: .04,            // 손가락과 화면이 늦는 만큼 봐주기 (휴대폰은 더 늦다). 처음 값이고, 그 뒤로는 기기마다 배운다
  lagMin: -.03, lagMax: .15, learn: 4,
};
// 첫 티샷: 누르고 있으면 힘이 차올랐다가 다시 내려온다. 가득 찬 순간에 놓으면 «나이스 샷». 짧게 눌러도 공은 나간다
export const TEE = { full: .8, sweet: .09, min: .72, max: 1.05, nice: 1.25, down: .09, swing: .16 }; // 가득 차는 시간, 나이스 샷으로 보는 앞뒤 시간, 힘에 따른 빠르기(driveV 의 몇 배), 채가 내려오는 시간, 놓은 뒤 공이 떠나기까지
export function tee(hold) { const F = TEE.full, u = hold % (2 * F), p = 1 - Math.abs(u - F) / F, q = Math.abs(u - F) <= TEE.sweet ? 'nice' : p > .55 ? 'good' : 'soft'; return { p, q, k: q === 'nice' ? TEE.nice : TEE.min + (TEE.max - TEE.min) * p }; }
// L: 최근에 누른 순간이 착지와 어긋난 시간들(초). 가운데 값 쪽으로 옮겨 가되, 몇 번 안 눌렀을 때는 처음 값을 더 믿는다
export function learnLag(L, base) { if (!L.length) return base; const S = [...L].sort((a, b) => a - b), m = (S[(S.length - 1) >> 1] + S[S.length >> 1]) / 2; return Math.max(FEEL.lagMin, Math.min(FEEL.lagMax, base + (m - base) * L.length / (L.length + FEEL.learn))); }
export const windowAt = n => Math.max(Math.max(.06, FEEL.okMin - .001 * Math.max(0, n - 45)), FEEL.ok * FEEL.okShrink ** n); // 45번이 넘으면 바닥도 아주 천천히 좁아진다
// n번째 땅에 닿을 때 e초 어긋나게 눌렀다(음수면 빨랐다). 못 맞췄으면 null
export function judge(n, e) { const w = windowAt(n), a = Math.abs(e - FEEL.lag); return a > w ? null : a <= w * FEEL.perfect ? 'perfect' : a <= w * .7 ? 'good' : 'poor'; }
export function hop(n, q, streak) { const T = Math.max(FEEL.hopMin, FEEL.hopT * FEEL.hopShort ** n) * (q === 'perfect' ? 1.1 : q === 'good' ? 1 : .88), v = Math.min(FEEL.maxV, FEEL.hopV + FEEL.streakV * streak) * (q === 'poor' ? .75 : 1); return { T, v, h: 1 }; }
// 깜짝 발판과 탈것: 다음에 떨어질 자리에 가끔 나온다. 하는 일은 늘 같다(닿을 때 톡). 놓치면 여느 땅과 같고, 벌은 없다
// p: 나오는 정도, T·v: 튀어 오른 뒤 떠 있는 시간·빠르기, h: 높이 비율, ride: 타고 가는 시간(그동안 빠르기 v), lift: 타는 동안 떠오르는 높이
export const PADS = {
  tramp:  { p: 3.4, T: 1.75, k: 1.3, h: 1.15, say: '슈우웅~!' },   // 높이
  turbo:  { p: 3.2, T: .95, v: 158, h: .42, say: '쌔앵~!' },       // 낮고 아주 빠르게
  pig:    { p: 2, T: 2.3, v: 112, h: 1, say: '뿌우웅~!' },         // 멀리 느긋하게
  cannon: { p: 1.3, T: 2, v: 170, h: 1.25, say: '뻐엉!!' },        // 가장 멀리
  cart:   { p: 1.8, ride: 1.1, v: 60, say: '덜컹덜컹~' },          // 느릿느릿
  bus:    { p: 2, ride: 1.2, v: 92, say: '버스 탔다!' },           // 보통
  bike:   { p: 2, ride: 1, v: 145, say: '배달 갑니다~!' },         // 빠르게
  train:  { p: 1.2, ride: 1.8, v: 122, say: '칙칙폭폭!' },         // 길게
  rocket: { p: .7, ride: 1.8, v: 215, lift: 9, say: '로켓 발사!!' }, // 드물고, 엄청나게
  // 다른 세상으로 가는 문. 정해진 자리(places.js)에 늘 있고, 여기서도 하는 일은 «톡» 하나다
  twister: { p: 0, ride: 2.5, lift: 8, say: '회오리다~!!' }, dive: { p: 0, ride: 2.4, say: '뛰어내려~!!' }, whale: { p: 0, ride: 2.5, lift: 3, say: '고래다~!!' },
};
export const PAD = { base: .1, perfect: .24, sure: 7 }; // sure: 이만큼 안 나왔으면 꼭 나온다
export function nextPad(q, since, last = '', rnd = Math.random) { if (since < 2 || !(since >= PAD.sure || rnd() < (q === 'perfect' ? PAD.perfect : PAD.base))) return ''; const L = Object.keys(PADS).filter(k => k !== last); let r = rnd() * L.reduce((a, k) => a + PADS[k].p, 0); for (const k of L) if ((r -= PADS[k].p) < 0) return k; return 'tramp'; }
export function padHop(k, h, q) { const p = PADS[k], b = q === 'perfect' ? 1.12 : 1; return p.ride ? h : { T: p.T, v: (p.k ? h.v * p.k : Math.max(p.v, h.v)) * b, h: p.h }; }
