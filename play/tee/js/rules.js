/* 늦었다! 티오프 - 규칙과 운전. 화면·소리는 여기 없다(테스트가 이 파일만으로 한 판을 돌린다).
   길·약속·90초·완주 점수는 이사님 초안(V4) 그대로이고, 스치기·콤보·점프·부서지는 물건은 크레이지 택시에서 배운 것이다. */
const { sin, cos, abs, min, max, atan2, PI, hypot, sign } = Math;
export const clip = (v, a, b) => max(a, min(v, b)), mix = (a, b, r) => a + (b - a) * r, angle = a => atan2(sin(a), cos(a)), dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const LIMIT = 90, WALK = 3.2, COLS = 6, ROWS = 7, D = 160, START = { x: 0, z: -10 };
export const roads = [], nodes = [];
for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) nodes.push({ id: nodes.length, x: i * D, z: -j * D, i, j, links: [] });
function connect(a, b, cut = false) { const A = nodes[a], B = nodes[b], len = dist(A, B), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, e = { A, B, len, dx, dz, cut, w: cut ? 7 : 13, dir: atan2(dx, -dz), id: roads.length }; roads.push(e); A.links.push([B, e]); B.links.push([A, e]); }
for (let n = 0; n < nodes.length; n++) { const { i, j } = nodes[n]; if (i < COLS - 1 && ![8, 25, 33, 13, 21].includes(n)) connect(n, n + 1); if (j < ROWS - 1 && ![3, 10, 15, 18, 26, 31].includes(n)) connect(n, n + COLS); }
for (const n of [7, 16, 19, 27]) connect(n, n + COLS + 1, true);
export const goal = nodes[41];
/* 고가도로(+)와 지하차도(-): 가운데가 오르내리는 길. lift = 그 자리 길바닥 높이 */
for (const [a, b, h] of [[14, 20, 6.5], [35, 41, 6], [20, 26, -6.5], [8, 14, -6.5]]) roads.find(e => e.A.id === a && e.B.id === b).hill = h;
export const lift = (e, u) => e.hill ? e.hill * clip((min(u, e.len - u) - 20) / 32, 0, 1) : 0, HILLS = roads.filter(e => e.hill), floorAt = p => { for (const e of HILLS) if (near(e, p.x, p.z) < e.w + 3.4) return lift(e, clip((p.x - e.A.x) * e.dx + (p.z - e.A.z) * e.dz, 0, e.len)); return 0; };
/* 미친 점프대: 길이 끊긴 곳마다 있다. 타면 건물 한 구역을 통째로 뛰어넘어 건너편 사거리에 떨어진다 */
export const megas = []; for (const [list, d] of [[[8, 25, 33, 13, 21], 1], [[3, 10, 15, 18, 26, 31], COLS]]) for (const n of list) for (const [a, b] of [[n, n + d], [n + d, n]]) { const A = nodes[a], B = nodes[b]; megas.push({ A, B, dx: (B.x - A.x) / D, dz: (B.z - A.z) / D, a: atan2(B.x - A.x, A.z - B.z), id: megas.length }); }
/* 탈것: top 기본 속도, turn 회전, gain 기 모이는 빠르기, push 부스터 세기, slim 폭(작을수록 틈새로), tough 부딪힐 때 잃는 속도 */
export const GARAGE = [
  { id: 'compact', name: '지각이', tag: '골고루 무난한 연두색 해치백', top: 31, turn: 1, gain: 1, push: 0, slim: 0, tough: 1 },
  { id: 'sport', name: '스포츠카', tag: '제일 빠르지만 살짝 둔한 코너', top: 34, turn: .9, gain: .85, push: 2, slim: 0, tough: 1.1 },
  { id: 'truck', name: '각진트럭', tag: '부딪혀도 끄떡없는 철판', top: 31, turn: .86, gain: .95, push: 0, slim: -.15, tough: .35 },
  { id: 'tiller', name: '경운기', tag: '느린데 부스터는 로켓', top: 28.5, turn: .92, gain: 1.35, push: 7, slim: 0, tough: .8 },
  { id: 'kick', name: '전동킥보드', tag: '틈새로 쏙쏙, 부딪히면 아파요', top: 30, turn: 1.2, gain: 1, push: 0, slim: .65, tough: 1.25 },
  { id: 'yogurt', name: '요구르트카트', tag: '기가 순식간에 모입니다', top: 29, turn: 1.08, gain: 1.45, push: 0, slim: .2, tough: .9 },
  { id: 'golf', name: '골프카트', tag: '우리 동네 에이스', top: 30, turn: 1.12, gain: 1.25, push: 1, slim: .1, tough: 1 },
  { id: 'wheel', name: '전동휠', tag: '빙글빙글, 회전의 달인', top: 30, turn: 1.34, gain: .95, push: 0, slim: .75, tough: 1.25 }];
export function closest(p) { let best, score = Infinity; for (const e of roads) { const u = clip((p.x - e.A.x) * e.dx + (p.z - e.A.z) * e.dz, 0, e.len), x = e.A.x + u * e.dx, z = e.A.z + u * e.dz, d = hypot(p.x - x, p.z - z), val = d - e.w; if (val < score) { best = { x, z, d, e, u }; score = val; } } return best; }
const tables = new Map();
export function route(p, end = goal) {
  if (!tables.has(end)) { const cost = new Map(nodes.map(n => [n, n === end ? 0 : Infinity])), next = new Map(); for (let k = 0; k < nodes.length; k++) for (const a of nodes) for (const [b, e] of a.links) if (cost.get(a) > cost.get(b) + e.len) { cost.set(a, cost.get(b) + e.len); next.set(a, b); } tables.set(end, { cost, next }); }
  const { cost, next } = tables.get(end), q = closest(p), { A, B, len } = q.e; let b = q.u + cost.get(A) < len - q.u + cost.get(B) ? A : B; const path = [q, b]; while (next.has(b)) { b = next.get(b); path.push(b); } return { path, remain: dist(q, path[1]) + cost.get(path[1]) };
}
export const RIDES = [[7, '룰루', '내포 사거리', '출발하셨다고 한 게 몇 분 전이죠?', [1, 1]], [15, '차차', '홍성 장터', '괜찮아유… 나 걸어도 거기쯤이여.', [1, 1]], [26, '깨공주', '예산 갈림길', '트렁크에 제 백 들어가죠?', [1, -1]], [34, '동그레', '클럽 입구', '제 백만 먼저 보낸 건 아니죠?', [1, -1]]];

/* ---- 길 위의 것: 매번 같은 자리에 놓인다(같은 조건으로 겨루려고) */
export const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const zone = z => z > -240 ? 'city' : z > -560 ? 'market' : z > -800 ? 'country' : 'club';
/* 점프대: 지름길 넷과 큰길 몇 곳 */
export const ramps = []; for (const e of roads) { if (e.cut) ramps.push({ e, u: e.len * .5, k: 0, w: 4.2 }); else if ([13, 24, 32, 41, 47, 56].includes(e.id)) ramps.push({ e, u: e.len * .5, k: e.id % 2 ? 4.8 : -4.8, w: 3 }); }
for (const r of ramps) { r.x = r.e.A.x + r.e.dx * r.u - r.e.dz * r.k; r.z = r.e.A.z + r.e.dz * r.u + r.e.dx * r.k; }
const KINDS = { city: ['sign', 'cone', 'sign', 'planter', 'box'], market: ['stall', 'crate', 'crate', 'stall', 'box', 'crate'], country: ['crate', 'straw', 'cone', 'straw'], club: ['cone', 'planter', 'cone'] };
export const SIZE = { stall: 2, crate: 1.15, box: 1, sign: .8, cone: .7, planter: 1.1, straw: 1.5 };
export const props = [], grid = new Map(), cell = (x, z) => Math.round(x / 24) + ',' + Math.round(z / 24);
{ const r = seeded(77); for (const e of roads) { for (const k of [-1, 1]) for (let u = 22 + r() * 6; u < e.len - 22;) { const x0 = e.A.x + e.dx * u, z0 = e.A.z + e.dz * u, zn = zone(z0), list = KINDS[zn], kind = list[r() * list.length | 0], off = e.w + (kind === 'stall' ? 1.7 : .7 + r() * 1.7), x = x0 - e.dz * k * off, z = z0 + e.dx * k * off; u += zn === 'market' ? 6 + r() * 5 : 13 + r() * 16; if (e.hill || e.cut && u % 3 < 1) continue; if (roads.some(q => q !== e && near(q, x, z) < q.w + 1)) continue; props.push({ kind, x, z, ry: atan2(e.dz * k, -e.dx * k), r: SIZE[kind], id: props.length }); } } for (const p of props) { const c = cell(p.x, p.z); (grid.get(c) || grid.set(c, []).get(c)).push(p); } }
export function near(e, x, z) { const u = clip((x - e.A.x) * e.dx + (z - e.A.z) * e.dz, 0, e.len); return hypot(x - e.A.x - e.dx * u, z - e.A.z - e.dz * u); }

const CARD = 5, EARLY = 6.5, STOP = .8, CARS = 290, TYPES = ['sedan', 'suv', 'compact', 'taxi', 'truck', 'sedan', 'suv', 'bus', 'rider', 'tiller'];
export const LONG = { sedan: 2, suv: 2, compact: 1.9, taxi: 2, truck: 2.3, bus: 4, rider: 1.2, tiller: 2.4 };
/* 기술 이름과 기본 점수. 태운 사람 수 + 1 과 콤보(다섯까지)를 곱한다 */
export const TIPS = { near: ['스치기', 5], oncoming: ['정면 스치기', 7], drift: ['드리프트', 5], jump: ['점프', 12], smash: ['와장창', 1], mega: ['건물 뛰어넘기', 25] };

/* 기 모으기: 누르고 있으면 모이고 떼면 터진다. 곧게 달려도 모이고, 돌면서 모으면 더 빨리 찬다. [가장 빠른 속도, 이어지는 시간] */
export const BOOST = [[31, 0], [40, .7], [46, 1.2], [53, 1.9]], level = c => c >= .999 ? 3 : c >= .66 ? 2 : c >= .33 ? 1 : 0;
export function makeGame(emit = () => {}) {
  const g = { nav: null, on: false, kit: GARAGE[0], driver: -1 /* 운전하는 친구 번호. 길에서 기다리지 않는다(-1 이면 네 명 모두 태운다: 시험용) */ }, rides = RIDES.map(([id, name, place, line, corner], i) => ({ i, at: nodes[id], name, place, line, corner, taken: false, called: false }));
  let spaced = 0; g.rides = rides; g.onboard = () => rides.filter(r => r.taken); g.fares = () => 350 * g.onboard().length; g.stops = () => [g.target, g.queued].filter(Boolean);
  g.start = (first = null) => {
    Object.assign(g, { x: START.x, z: START.z, y: 0, vy: 0, v: 0, yaw: 0, course: 0, steer: 0, spin: 0, slide: 0, charge: 0, boost: 0, power: 2, turned: 0, t: 0, hits: 0, still: 0, cool: 0, travel: 0, boarding: 0, askAt: 1.8, target: first, queued: null, card: null, tips: 0, combo: 0, best: 0, comboAt: -9, count: {}, broken: 0, on: true, scrape: 0, rampAt: -9, over: null, driftFrom: null, jumped: new Set(), leap: null, floor: 0, slope: 0, fly: null, park: null, braking: false }); spaced = 0;
    for (const r of rides) { r.taken = r.called = false; r.off = r.i === g.driver; } if (first) first.called = true; for (const p of props) p.hit = null;
    const r = seeded(2026); g.cars = []; const main = roads.filter(e => !e.cut); for (let i = 0; i < CARS; i++) { const e = main[(i * 7 + 3) % main.length], way = i % 2 ? 1 : -1, c = { id: i, type: TYPES[r() * TYPES.length | 0], tone: r() * 8 | 0, e, way, u: 14 + r() * (e.len - 28), go: 10 + r() * 3.5, v: 11, r: seeded(i * 31 + 5), out: 0 }; if (e.A.j === 0 && e.A.i === 0 && c.u < 60) c.u += 70; pose(c); g.cars.push(c); }
    g.nav = route(g, first?.at); emit('start');
  };
  /* ---- 다른 차: 오른쪽 차로로 달리고 사거리에서 다음 길을 고른다 */
  const lane = (e, way, u) => { const d = way > 0 ? u : e.len - u, k = way * 5.4; return { x: e.A.x + e.dx * d - e.dz * k, z: e.A.z + e.dz * d + e.dx * k, a: e.dir + (way > 0 ? 0 : PI) }; };
  function pose(c) { if (c.turn) { const { p, q, m, L } = c.turn, f = clip(c.u / L, 0, 1), i = 1 - f; c.x = i * i * p.x + 2 * i * f * m.x + f * f * q.x; c.z = i * i * p.z + 2 * i * f * m.z + f * f * q.z; c.a = p.a + angle(q.a - p.a) * f; } else { Object.assign(c, lane(c.e, c.way, c.u)); } c.y = c.turn ? 0 : lift(c.e, c.u); }
  function drive(c, dt) {
    if (c.out) { c.out -= dt; c.x += c.vx * dt; c.z += c.vz * dt; c.h += c.vh * dt; c.vh -= 17 * dt; if (c.h < 0) { c.h = 0; c.vh = abs(c.vh) * .3; c.vx *= .6; c.vz *= .6; c.roll *= .5; } c.rx += c.roll * dt; c.a += c.roll * .3 * dt; if (c.out <= 0) { c.out = 0; c.h = c.rx = 0; c.turn = null; if (dist(c, g) < 170) { const far = roads.filter(e => !e.cut && dist(e.A, g) > 200); c.e = far[c.r() * far.length | 0]; c.u = 20 + c.r() * 100; } pose(c); } return; }
    c.v += (c.go * (c.wait ? .1 : 1) - c.v) * min(1, dt * 2.5); c.u += c.v * dt; if (c.turn ? c.u >= c.turn.L : c.u >= c.e.len - 13) {
      if (c.turn) { c.u = 13 + c.u - c.turn.L; c.e = c.turn.e; c.way = c.turn.way; c.turn = null; } else { const n = c.way > 0 ? c.e.B : c.e.A, L = n.links.filter(([, e]) => e !== c.e && !e.cut), [b, e] = L.length ? L[c.r() * L.length | 0] : n.links.find(([, e]) => e === c.e), way = e.A === n && e !== c.e ? 1 : e === c.e ? -c.way : -1, p = lane(c.e, c.way, c.e.len - 13), q = lane(e, way, 13); void b; const dx = sin(p.a), dz = -cos(p.a), s = max(0, (q.x - p.x) * dx + (q.z - p.z) * dz) || 8; c.turn = { p, q, e, way, m: { x: p.x + dx * s, z: p.z + dz * s }, L: max(8, dist(p, q) * 1.12) }; c.u = 0; } }
    pose(c);
  }
  function traffic(dt) {
    if ((spaced -= dt) < 0) { spaced = .2; const by = new Map(); for (const c of g.cars) if (!c.out && !c.turn) { const k = c.e.id * 2 + (c.way > 0 ? 1 : 0); (by.get(k) || by.set(k, []).get(k)).push(c); c.wait = false; } for (const L of by.values()) { L.sort((a, b) => a.u - b.u); for (let i = 0; i + 1 < L.length; i++) L[i].wait = L[i + 1].u - L[i].u < 5 + LONG[L[i].type] + LONG[L[i + 1].type]; } }
    const fx = sin(g.course), fz = -cos(g.course); for (const c of g.cars) { drive(c, dt); if (c.out || abs(c.x - g.x) > 14 || abs(c.z - g.z) > 14) { c.ahead = undefined; continue; }
      const dx = c.x - g.x, dz = c.z - g.z, along = dx * fx + dz * fz, side = dx * -fz + dz * fx, tilt = abs(sin(c.a - g.course)), L = 2 + LONG[c.type], reach = L * (1 - tilt) + 3 * tilt, wide = 2.05 * (1 - tilt) + (1 + LONG[c.type]) * tilt - g.kit.slim, was = c.ahead; c.ahead = along;
      if (abs(along) < reach && abs(side) < wide && g.y < 1.25 && !g.park) { const head = cos(c.a - g.course) < -.4, strong = g.boost > 0; if (abs(g.v) < 4) { c.wait = true; continue; } c.out = 3.6; c.h = 0; c.rx = 0; c.vh = 6 + abs(g.v) * .12; c.vx = fx * g.v * .95 - fz * sign(side || 1) * 5; c.vz = fz * g.v * .95 + fx * sign(side || 1) * 5; c.roll = 5 * sign(side || 1); g.v *= 1 - (strong ? .1 : head ? .5 : .32) * g.kit.tough; if (!strong) g.boost = 0; crash('car', head ? 1 : .7); }
      else if (was > 0 && along <= 0 && abs(side) < wide + 1.9 && abs(g.v) > 15 && g.y < 1.25 && !(g.t - c.tipAt < 8)) { c.tipAt = g.t; tip(cos(c.a - g.course) < -.5 ? 'oncoming' : 'near'); } }
  }
  function crash(what, power) { g.charge = g.turned = 0; if (g.combo > 2) emit('comboLost', { combo: g.combo }); g.combo = 0; if (g.cool > 0) return; g.cool = .7; g.hits++; emit('crash', { what, power }); }
  function tip(kind) { const [name, base] = TIPS[kind]; if (kind !== 'smash') { g.combo = g.t - g.comboAt < 3.4 ? g.combo + 1 : 1; g.comboAt = g.t; g.best = max(g.best, g.combo); } else if (g.combo && g.t - g.comboAt < 3.4) g.comboAt = max(g.comboAt, g.t - 1.6); const n = base * (1 + g.onboard().length) * clip(g.combo, 1, 5); g.tips += n; g.count[kind] = (g.count[kind] || 0) + 1; emit('tip', { kind, name, n, combo: g.combo }); }

  /* ---- 약속: 갈림길 조금 전에 전화가 온다 */
  function trip(list) { const f = g.fly; /* 날아가는 중이면 내릴 사거리부터 잰다 */ let at = f ? f.pad.B : g, head = f ? f.pad.a : g.yaw, m = 0, sec = STOP * list.length + (f ? f.T - f.t : 0); const line = []; for (const end of [...list.map(r => r.at), goal]) { const { path, remain } = route(at, end); m += remain; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if (line.at(-1) !== b) line.push(b); if (dist(a, b) < 1) continue; const h = atan2(b.x - a.x, a.z - b.z); if (abs(angle(h - head)) > PI / 3 - .01) sec += .8; head = h; } at = end; } return { line, m, sec: sec + m / 25 }; }
  function offerFor(r) { const now = trip(g.stops()); let order = [...g.stops(), r], via = trip(order); if (g.target) { const o = [r, g.target], v = trip(o); if (v.sec < via.sec) { order = o; via = v; } } let d = 0, prev = g, same = false; for (let i = 0; i < via.line.length; i++) { const n = via.line[i]; if (n !== now.line[i]) break; same = true; d += dist(prev, n); prev = n; if (n === r.at) break; } return { order, extra: max(0, via.sec - now.sec), spare: LIMIT - g.t - via.sec, fork: same ? d / 25 : -1 }; }
  g.trip = trip; g.offerFor = offerFor;
  function ask() {
    const c = g.card; if (c) { if (g.t >= c.next) { c.next = g.t + .5; Object.assign(c, offerFor(c.r)); } if (g.t >= c.until && !c.held) { g.card = null; g.askAt = g.t + .8; } return; }
    if (g.fly || g.t < g.askAt || g.queued || g.t > LIMIT - 4) return; g.askAt = g.t + .2; let best = null; for (const r of rides) { if (r.off || r.taken || r.called || r === g.target) continue; const o = offerFor(r); if (o.fork < 1 || o.fork > EARLY) continue; o.near = o.fork + route(g, r.at).remain / 1e4; if (!best || o.near < best.near) best = { r, ...o }; }
    if (best) { best.r.called = true; g.card = { ...best, until: g.t + CARD, next: g.t + .5, held: false }; emit('call', best); }
  }
  /* 태우고 나서 바라볼 쪽: 다음 길로 30미터쯤 들어간 곳 */
  function aim(r, P) { const p = route(r.at, g.target?.at).path.find(n => dist(n, r.at) > 1) || goal, d = dist(p, r.at) || 1; return atan2(r.at.x + (p.x - r.at.x) / d * 34 - P.x, P.z - r.at.z - (p.z - r.at.z) / d * 34); }
  g.accept = r => { if (!g.on || g.card?.r !== r) return false; const o = offerFor(r).order; g.target = o[0]; g.queued = o[1] || null; g.card = null; g.askAt = g.t + .8; g.nav = route(g, g.target.at); emit('accept', { r }); return true; };
  g.pass = r => { if (!g.on || g.card?.r !== r) return false; g.card = null; g.askAt = g.t + .8; emit('pass', { r }); return true; };
  g.choose = r => { if (r?.taken || r?.off) return; if (r && r === g.queued) g.queued = null; else if (r && r === g.target) { g.target = g.queued; g.queued = null; } else { g.target = r; g.queued = null; } g.card = null; if (r) r.called = true; g.nav = route(g, g.target?.at); emit('choose', { r }); };
  g.left5 = () => g.card ? max(0, (g.card.until - g.t) / CARD) : 0;

  g.step = (dt, k = {}) => {
    if (!g.on) return; g.t += dt; g.cool = max(0, g.cool - dt); g.boost = max(0, g.boost - dt); if (g.t >= LIMIT) return finish(false);
    if (g.combo && g.t - g.comboAt > 3.4) { if (g.combo > 2) emit('comboEnd', { combo: g.combo }); g.combo = 0; }
    traffic(dt); ask(); if (g.boarding > 0) { g.boarding = max(0, g.boarding - dt); /* 친구가 타는 동안에도 모을 수 있다 */ if (k.drift) g.charge = min(1, g.charge + dt * .9 * g.kit.gain);
      /* 모퉁이로 미끄러져 들어가 쿵 하고 멈춘 다음, 다음 길 쪽으로 돌아선다 */
      { const p = g.park, f = 1 - g.boarding / STOP; p.out = aim(p.r, { x: p.X, z: p.Z }); const s = min(1, f / .4), q = s * (2 - s) * .35 + s * s * .65; g.x = mix(p.x, p.X, q); g.z = mix(p.z, p.Z, q); g.yaw = s < 1 ? p.yaw + angle(p.into - p.yaw) * s : p.into + angle(p.out - p.into) * clip((f - .5) / .45, 0, 1); g.course = g.yaw; if (s >= 1 && !p.hit) { p.hit = true; emit('slam', { r: p.r }); } }
      if (!g.boarding) { g.park = null; g.v = 14; g.power = 2; g.boost = max(g.boost, .9); emit('go'); } return; }
    const r = g.target; if (r && !r.taken && dist(g, r.at) < 15 && g.y <= 0) { r.taken = true; r.when = g.t; g.target = g.queued; g.queued = null; g.boost = 0; g.boarding = STOP; { const X = r.at.x + r.corner[0] * 11.4, Z = r.at.z + r.corner[1] * 11.4; g.park = { r, x: g.x, z: g.z, yaw: g.yaw, X, Z, into: dist(g, { x: X, z: Z }) > 1.5 ? atan2(X - g.x, g.z - Z) : g.yaw, out: aim(r, { x: X, z: Z }), hit: false }; } g.v = g.spin = g.slide = 0; g.nav = route(g, g.target?.at); emit('board', { r, n: g.onboard().length }); return; }
    if (g.fly) { const f = g.fly; f.t += dt; const q = min(1, f.t / f.T); if (k.drift) g.charge = min(1, g.charge + dt * .5 * g.kit.gain); g.x = mix(f.x, f.X, q); g.z = mix(f.z, f.Z, q); g.y = 4 * f.H * q * (1 - q); g.vy = 4 * f.H * (1 - 2 * q) / f.T; g.yaw += angle(f.pad.a - g.yaw) * min(1, dt * 8); g.course = f.pad.a; g.travel += g.v * dt; g.floor = 0; g.nav = route(f.pad.B, g.target?.at);
      if (q >= 1) { g.fly = null; g.y = g.vy = 0; g.yaw = f.pad.a; g.power = 3; g.boost = max(g.boost, .7); emit('land', { mega: true }); if (!g.jumped.has(f.pad)) { g.jumped.add(f.pad); tip('mega'); } } return; }
    const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0), brake = !!k.brake, air = g.y > 0, drift = k.drift && g.v > 9 && !brake && !air;
    g.steer = mix(g.steer, dir, min(1, dt * (dir ? 10 : 16))); g.slide = mix(g.slide, drift ? 1 : 0, dt * 8);
    if (k.drift && !brake && !air) { g.charge = min(1, g.charge + (.5 + abs(g.steer) * .75) * dt * g.kit.gain); g.turned += abs(g.steer) * dt; } else if (g.charge && !air && !k.drift) { const n = level(g.charge); if (n && !brake) { g.power = n; g.boost = BOOST[n][1]; g.v = max(g.v, min(g.v + 3 * n, BOOST[n][0] + g.kit.push)); /* 제자리에서 도는 것으로는 점수를 주지 않는다: 지난번 드리프트에서 60미터는 와야 한다 */ if (g.turned > .4 && (!g.driftFrom || dist(g, g.driftFrom) > 60)) { g.driftFrom = { x: g.x, z: g.z }; tip('drift'); } emit('boost', { n }); } g.charge = g.turned = 0; }
    /* 멈춘 뒤 조금 더 누르고 있어야 뒤로 간다 */
    g.still = brake && g.v < .6 && g.v > -.6 ? g.still + dt : brake && g.v < 0 ? 1 : 0; const back = g.still > .35;
    if (brake && !g.braking && g.v > 17 && !air) emit('skid', { v: g.v }); g.braking = brake;
    if (!air) { const accel = brake ? (g.v > 0 ? -40 : back || g.v < -.6 ? -14 : 0) : clip(((g.boost ? BOOST[g.power][0] + g.kit.push : g.kit.top) - g.v) * 1.55, -14, 15) - g.slide * 7 - abs(g.steer) * 5; g.v = brake && !back && g.v >= 0 ? max(0, g.v + accel * dt) : clip(g.v + accel * dt, -8, 60); }
    const turn = g.steer * (1.96 + 1.16 * g.slide) * g.kit.turn * min(1, abs(g.v) / 6) * (1 - .29 * abs(g.v) / 45) * sign(g.v) * (air ? .35 : 1); g.spin = mix(g.spin, turn, min(1, dt * (12 - g.slide * 3))); g.yaw += g.spin * dt; if (!air) g.course += angle(g.yaw - g.course) * min(1, (12 - g.slide * 7) * dt);
    g.x += sin(g.course) * g.v * dt; g.z -= cos(g.course) * g.v * dt; g.travel += abs(g.v) * dt; if (air || g.vy) { g.y += g.vy * dt; g.vy -= 16 * dt; if (g.y <= 0) { g.y = g.vy = 0; emit('land'); if (g.leap && !g.jumped.has(g.leap)) { g.jumped.add(g.leap); tip('jump'); } g.leap = null; } }
    /* 고가 꼭대기에서 빠르게 넘으면 차가 뜬다 */ const q = closest(g), bound = q.e.w + WALK - 1.1;
    if (!dir && abs(g.spin) < .35 && q.u > 12 && q.e.len - q.u > 12 && !air) { let d = angle(q.e.dir - g.yaw); if (abs(d) > PI / 2) d = angle(d + PI); if (abs(d) < .23) g.yaw += d * dt * 5; }
    { const f = lift(q.e, q.u), s = (f - g.floor) / dt; if (!air && g.slope - s > 5 && g.v > 36 && g.slope > 3) { g.vy = min(9, g.slope); g.y = .01; g.leap = q.e; emit('jump'); } else if (air) g.y = max(0, g.y - max(0, f - g.floor)); g.slope = s; g.floor = f; }
    if (!air && g.v > 12) for (const m of megas) { const rx = g.x - m.A.x, rz = g.z - m.A.z, al = rx * m.dx + rz * m.dz; if (al > 8.5 && al < 15.5 && abs(rx * -m.dz + rz * m.dx) < 4.4 && cos(g.course - m.a) > .7) { g.v = 50; g.fly = { pad: m, t: 0, T: 2.7, H: 30, x: g.x, z: g.z, X: m.B.x - m.dx * 7, Z: m.B.z - m.dz * 7 }; g.y = .01; g.spin = g.slide = 0; emit('mega', { pad: m }); return; } }
    g.scrape = 0; if (q.d > bound) { /* 벽: 부딪친 각도만큼만 잃는다. 비스듬하면 긁고 지나가고, 정면이면 크게 선다 */
      const nx = (g.x - q.x) / q.d, nz = (g.z - q.z) / q.d, ox = sin(g.course) * sign(g.v || 1), oz = -cos(g.course) * sign(g.v || 1), into = max(0, ox * nx + oz * nz); g.x = q.x + nx * bound; g.z = q.z + nz * bound;
      if (into > .02) { let tx = ox - nx * into, tz = oz - nz * into; if (hypot(tx, tz) < .25) { const s = sign(sin(g.yaw - atan2(nx, -nz)) || 1); tx = -nz * s; tz = nx * s; } let to = atan2(tx, -tz); if (g.v < 0) to = angle(to + PI); if (abs(g.v) > 9 && into > .42 && !g.cool) { g.v *= 1 - min(.6, .5 * into * g.kit.tough); g.boost = 0; crash('wall', into); } else { g.v *= 1 - min(.5, min(into, .3) * 11 * dt); g.scrape = into; } g.course += angle(to - g.course) * min(1, dt * 22); g.yaw += angle(to - g.yaw) * min(1, dt * (into > .42 ? 11 : 6)); } }
    if (!air) for (const p of ramps) if (dist(g, p) < 5) { const along = abs((g.x - p.x) * p.e.dx + (g.z - p.z) * p.e.dz), side = abs((g.x - p.x) * -p.e.dz + (g.z - p.z) * p.e.dx); if (along < 1.4 && side < p.w * .5 + .9 && g.v > 13 && g.t - g.rampAt > 1.5) { g.rampAt = g.t; g.leap = p; g.vy = 5.2 + g.v * .07; g.y = .01; if (!g.boost) g.power = 2; g.boost = max(g.boost, p.e.cut ? 2 : 1); emit('jump'); } }
    if (g.y < 1) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of grid.get(cell(g.x + i * 24, g.z + j * 24)) || []) if (!p.hit) { const dx = p.x - g.x, dz = p.z - g.z; if (dx * dx + dz * dz > 25) continue; const fx = sin(g.yaw), fz = -cos(g.yaw); if (abs(dx * fx + dz * fz) < 2 + p.r * .8 && abs(dx * -fz + dz * fx) < 1.05 + p.r * .8 && abs(g.v) > 3) { p.hit = { t: g.t, vx: fx * g.v, vz: fz * g.v, v: abs(g.v) }; g.v *= p.kind === 'stall' ? .93 : .98; g.broken++; emit('smash', { p }); tip('smash'); } }
    g.nav = route(g, g.target?.at); if (dist(g, goal) < 15) finish(true);
  };
  function finish(ok) { g.on = false; g.card = g.fly = g.park = null; g.vy = g.boarding = 0; /* 순위 저장소와 똑같이 1000분의 1초 정수로 센다 */ const ms = Math.round(g.t * 1000), time = ok ? max(0, Math.floor((LIMIT * 1000 - ms) / 100)) : 0, n = g.onboard().length; g.over = { ok, ms, time, n, fares: g.fares(), tips: g.tips, score: ok ? 1000 + time + g.fares() + g.tips : 0, t: g.t, remain: ok ? 0 : route(g).remain, names: g.onboard().map(r => r.name), best: g.best, broken: g.broken, hits: g.hits, count: { ...g.count } }; emit('finish', g.over); }
  return g;
}
