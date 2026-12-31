// «한 홀만 더!» 가 어려워지는 순서. 10홀마다 한 가지가 더해지고, 앞의 것은 그대로 남는다. 숫자는 모두 여기에 있다(거리 1 = 화면 표시 10m).
//   0~ 편하게 · 10~ 거리가 들쭉날쭉 · 20~ 그린이 좁아짐 · 30~ 배, 물기둥, 고래가 자주 · 40~ 별난 그린(통통 발판, 숨 쉬는 그린)까지 · 50~ 시간제한이 갑자기 · 60~ 모두 한꺼번에
export const STEP = 10, LAND = 5; // 난이도는 10홀마다, 장소는 5홀마다 바뀐다
export const NEWS = { 10: '이제 거리가 들쭉날쭉해요', 20: '이제 그린이 좁아져요', 30: '배와 고래가 자주 나와요', 40: '별난 그린이 늘어나요', 50: '갑자기 시간제한이 생겨요', 60: '이제부터는 전설이에요' };
export const MEET = { 7: 'boat', 12: 'spout', 16: 'whale', 22: 'spring', 27: 'pulse' }; // 처음 만나는 홀. 구경할 기회를 주려고 쉬운 것부터 한 번씩 미리 나온다
const GREEN = [[0, 1.8], [10, 1.7], [20, 1.48], [30, 1.14], [40, .92], [50, .76], [70, .62], [100, .46]]; // 홀에 따른 그린 반지름
export const RULE = { hot: .22, hotRide: .26, bonus: .15, bonusMax: .45, lose: .09, jump: 3.3, floor: .42 };
export function green(n) { for (let i = 1; i < GREEN.length; i++) { const [a, x] = GREEN[i - 1], [b, y] = GREEN[i]; if (n <= b) return x + (y - x) * (n - a) / (b - a); } return GREEN.at(-1)[1]; }
const HARD = ['boat', 'spout', 'whale'], ODD = [...HARD, 'spring', 'pulse'];
export function plan(n, last = '', R = Math.random) {
  const rnd = (a, b) => a + R() * (b - a), of = l => { const q = l.filter(k => k !== last); return q[Math.floor(R() * q.length)]; };
  let kind = MEET[n] || ''; if (n >= 30 && (n < 40 ? n % 3 === 0 : n < 60 ? n % 2 === 0 : n % 3 !== 1)) kind = of(n < 40 ? HARD : ODD);
  /* from the tenth hole short and long ones take turns by chance, further apart the longer it lasts */
  const far = Math.min(1, Math.max(0, (n - 8) / 14)), c = R(); let dist = n === 0 ? 6.5 : rnd(6.6, Math.min(9, 7.6 + n * .15)); if (n >= STEP && c < .36) dist = rnd(6.4 - 1.7 * far, 6.8 - .9 * far); else if (n >= STEP && c > .64) dist = rnd(9 + 1.4 * far, 9.6 + 2.9 * far);
  if (kind) dist = kind === 'spout' ? rnd(9, 11.5) : kind === 'spring' ? rnd(5.8, 8.2) : kind === 'pulse' ? rnd(6.5, 9.5) : rnd(7, 9.5);
  const limit = n >= 50 && (n === 50 || n >= 70 || R() < .4) ? Math.max(kind ? 7 : 4, (kind ? 9 : 6.5) - (n - 50) * .05) : 0;
  return { kind, dist, limit, hoop: !kind && !limit && n > 2 && (n === 4 || R() < .22), /* the first boat and the first spout are gentle: one has to see how they work */ swing: n === 7 ? .72 : Math.min(1.4, .95 + Math.max(0, n - 7) * .012), rest: n === 12 ? 3.6 : Math.max(2.1, 2.8 - n * .012), low: Math.max(.5, .74 - Math.max(0, n - 27) * .006) };
}
// 한 홀의 점수: 그린에 올리면 10점, 핀에 가까울수록 더. 딱 붙이면 50점부터, 퍼펙트는 100점. 연속이면 10점씩 더하고, 무지개 고리와 피버는 각각 두 배
export function points({ miss, hot, bull, combo, hoop, fever }) { const p = bull ? 100 : miss <= hot ? 50 + Math.round(40 * (1 - miss / hot)) : 10 + Math.round(35 * Math.max(0, 1 - (miss - hot) / 1.2)); return (p + 10 * Math.max(0, combo - 1)) * (hoop ? 2 : 1) * (fever ? 2 : 1); }
