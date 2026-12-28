// 18 hand-authored holes in 6 worlds. Each hole is a turtle-drawn ribbon plus gimmicks.
import { TrackBuilder, Track, DS } from './track.js';
import { BALL } from './physics.js';
import { SECRETS } from './secrets.js';
import { GADGETS } from './gadget-data.js';

export const WORLDS = [
  { key: 'forest', name: '너구리의 숲', animal: 'raccoon', music: 'snow-lounge', limit: 50 },
  { key: 'village', name: '고양이 마을', animal: 'cat', music: 'clubhouse-groove', limit: 50 },
  { key: 'water', name: '폭포의 계곡', animal: 'duck', music: 'northern-lights', limit: 45 },
  { key: 'snow', name: '펭귄의 설산', animal: 'penguin', music: 'snow-slide', limit: 45 },
  { key: 'sky', name: '하늘섬', animal: 'rabbit', music: 'sky-drift', limit: 40 },
  { key: 'space', name: '미지의 우주', animal: 'alien', music: 'star-orbit', limit: 40 },
];
export const holeLimit = i => i < 6 ? 50 : i < 12 ? 45 : 40;

// ---- shared pieces -------------------------------------------------------
// a gentle rise-and-fall that returns to level (net height change 0): the ball speeds up / slows down on it
export function swell(b, len, deg = 4, o = {}) { const a = len * .25; b.slopeTo(deg, a, o); b.slopeTo(-deg, len * .5, o); b.slopeTo(0, a, o); return b; }
// three linked arcs whose pitch goes up, down, up again and ends where it started (a rolling S-curve)
export const hillArcs = (b, arcs, deg = 3, o0 = {}) => { b.arc(arcs[0][0], arcs[0][1], { ...o0, pitch: deg }); b.arc(arcs[1][0], arcs[1][1], { pitch: -2 * deg }); b.arc(arcs[2][0], arcs[2][1], { pitch: deg }); };

export function tee(b, len = 8, o = {}) { b.samples[0].cap = 1; return b.straight(len, o); }
// landing cushion + green + cup + end cap. Returns the cup position along the track.
export function finish(b, o = {}) {
  const mat = o.mat ?? 8.5, cupAt = o.cupAt ?? 4.6, tail = o.tail ?? 3.4;
  b.straight(3, { w: 3.3 });
  const s0 = b.s;
  b.straight(mat, { with: { surf: 'cushion', wl: .55, wr: .55 } });
  b.straight(tail, { with: { surf: o.surf || 'grass' } });
  b.capEnd();
  return { s: s0 + cupAt, l: o.cupL ?? 0, cushion: [s0, s0 + mat] };
}
// hidden route entrance: a small disc on the tee straight, only the right speed + line triggers the cannon
export const pad = (s, l, extra = {}) => ({ s, l, rad: .3, vmin: 8.6, vmax: 10.8, ...extra });
export const bumper = (s, l, r = .38, extra = {}) => ({ s, l, r, ...extra });
export const animal = (kind, s, l, amp, speed, extra = {}) => ({ kind, s, l, amp, speed, phase: extra.phase ?? 0, axis: extra.axis || 'l', r: extra.r ?? .46, ...extra });
export const spinner = (s, l, o = {}) => ({ s, l, len: o.len ?? 1.5, arms: o.arms ?? 2, omega: o.omega ?? 1.5, thick: o.thick ?? .13, hub: o.hub ?? .3, h: o.h ?? .8, a0: o.a0 ?? 0 });
export const boostPad = (b, len = 2.8, accel = 24, o = {}) => b.straight(len, { with: { boost: accel, ...o } });
// hazard / trap zone in track coordinates (s along the course, l across it); see ZONES in physics.js
export const hz = (kind, s0, s1, l0, l1, extra = {}) => ({ kind, s0, s1, l0, l1, ...extra });

// boost -> ramp -> gap -> lower landing: every jump keeps a consistent take-off speed
export function jump(b, o = {}) {
  const { boost = 19, ramp = 9, gap = 7.5, down = 22, land = 3 } = o;
  boostPad(b, 3, boost); b.slopeTo(ramp, 3); b.straight(1.2);
  b.gap(gap, { pitch: -(ramp + down) }); b.slopeTo(0, land);
}

// Par follows course length (전장): up to 75 m = PAR 3, 76–95 m = PAR 4, 96 m or more = PAR 5. Total PAR 72 (4 / 10 / 4).
// Every hole has penalty areas (OB, water / lava / ice hole) and no-penalty traps (bunker, mud, snow, slick, wind, belt, trampoline).
export const HOLES = [
  // ======== WORLD 1 · 너구리의 숲 ========
  { name: '숲속 오솔길', gimmick: 'S자 곡선', par: 5, tip: '벙커를 피해 안쪽 라인으로, 연못은 오른쪽으로 돌아가세요.', build(b) {
    b.set({ w: 2.1 }); tee(b, 10);
    hillArcs(b, [[58, 12], [-116, 12], [58, 12]], 4);
    b.straight(3); const bs = b.s; swell(b, 10, 4);
    b.slopeTo(-5, 6); b.straight(5); b.slopeTo(0, 6);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      bumpers: [bumper(bs + 4, -.9, .4, { kind: 'stump' }), bumper(bs + 9, 1.0, .4, { kind: 'stump' }), bumper(41, -1.0, .42, { kind: 'mushroom', e: 1.25, h: .7 })],
      animals: [animal('raccoon', bs + 6.5, 0, 1.2, 1.6, { phase: 1 })],
      hazards: [hz('sand', 26, 31, .1, 2.1), hz('water', bs - 2.6, bs - .3, -2.1, -.55)] };
  } },
  { name: '너구리 협곡', gimmick: '벽면 반사', par: 4, tip: '벽에 튕겨 꺾으세요. 진흙에서는 세게, 개울은 오른쪽 벽으로.', build(b) {
    b.set({ w: 1.9 }); tee(b, 11);
    b.arc(68, 4.5); const m1 = b.s; swell(b, 8, 5); b.arc(-136, 4.5); const m2 = b.s; swell(b, 9, 5); b.arc(136, 4.5); const m3 = b.s; swell(b, 8, 5); b.arc(-68, 4.5);
    b.straight(4); boostPad(b, 3); b.straight(5);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.6, -.9),
      bumpers: [bumper(26, 0, .42, { kind: 'rock' }), bumper(46, .3, .42, { kind: 'rock' })],
      animals: [animal('bear', m3 + 4.5, 0, .8, 1.3, { r: .5, phase: .6 })],
      hazards: [hz('mud', m1 + 1.2, m1 + 6, -.3, 1.9), hz('water', m2 + 2.5, m2 + 6.5, -1.9, 0)] };
  } },
  { name: '달빛 나선길', gimmick: '나선 내리막', par: 4, tip: '이끼 낀 나선은 미끄럽습니다. 내려와서 연못 반대쪽으로.', build(b) {
    b.set({ w: 2.0 }); tee(b, 10);
    swell(b, 6, 4); const h0 = b.s; b.helix(330, 6.4, 5.4, 14);
    const h1 = b.s; b.straight(3); b.arc(-70, 6); b.straight(2);
    const bs = b.s; b.straight(10); b.slopeTo(-4, 4); b.straight(3); b.slopeTo(0, 4);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.4, .95),
      bumpers: [bumper(bs + 5, .6, .38, { kind: 'stump' }), bumper(bs + 9.4, -1.0, .4, { kind: 'mushroom', e: 1.25, h: .7 })],
      animals: [animal('fox', bs + 7.5, 0, 1.15, 1.9, { phase: 2 })],
      hazards: [hz('slick', h0 + 12, h0 + 22, -2, 2), hz('water', h1 + .4, h1 + 2.8, 0, 2.0), hz('sand', bs + .8, bs + 3.4, -2.0, -.3)] };
  } },
  // ======== WORLD 2 · 고양이 마을 ========
  { name: '지붕 사이 골목', gimmick: '좁은 골목', par: 3, tip: '거꾸로 도는 컨베이어는 힘으로 넘고, 골목의 고양이를 피하세요.', build(b) {
    b.set({ w: 1.9, surf: 'stone' }); tee(b, 10);
    b.straight(4); b.arc(-35, 9); b.straight(2); const alley = b.s; b.straight(14, { w: 1.25, with: { wl: 1.5, wr: 1.5 } });
    b.straight(2, { w: 1.9 }); b.arc(90, 5.5); const m1 = b.s; swell(b, 8, 5); b.arc(-90, 5.5); const m2 = b.s; b.straight(4);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.85),
      animals: [animal('cat', alley + 9, 0, 3.2, 1.0, { axis: 's', r: .5, phase: .5 }), animal('dog', m2 + 1.6, 0, 1.0, 1.8, { phase: 1 })],
      bumpers: [bumper(m1 + 6.6, .9, .4, { kind: 'barrel', h: .9 })],
      hazards: [hz('conveyor', 11, 13.6, -1.9, 1.9, { push: [-6, 0] }), hz('water', m1 + 1.6, m1 + 5, -1.9, -.1)] };
  } },
  { name: '광장의 풍차', gimmick: '회전 풍차', par: 3, tip: '화단은 OB입니다. 풍차 날개 사이로 타이밍을 맞추세요.', build(b) {
    b.set({ w: 2.0, surf: 'stone' }); tee(b, 10);
    b.straight(5, { w: 3.6 }); const plaza = b.s; b.straight(20, { w: 3.7 }); b.straight(5, { w: 2.0 });
    const m1 = b.s; b.arc(-50, 12); const m2 = b.s; swell(b, 5, 4); b.arc(50, 12);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.3, .9),
      spinners: [spinner(plaza + 10, 0, { len: 1.9, arms: 4, omega: 1.45, hub: .38 })],
      bumpers: [bumper(plaza + 4, -2.3, .42, { kind: 'fountain', h: 1 }), bumper(plaza + 16, 2.3, .42, { kind: 'fountain', h: 1 }), bumper(plaza + 1.5, 1.7, .4, { kind: 'bell', h: 1.0, e: 1.0 })],
      animals: [animal('cat', plaza + 17, -1.5, 1.4, 1.5, { phase: 1.2 }), animal('pig', m2 + 2.5, 0, .9, 1.4, { phase: .4 })],
      hazards: [hz('ob', plaza + 7.5, plaza + 12.5, 2.45, 3.7), hz('ob', plaza + 7.5, plaza + 12.5, -3.7, -2.45), hz('slick', m1 + 2, m1 + 8, -2, 2)] };
  } },
  { name: '별빛 지붕길', gimmick: '공중 점프', par: 4, tip: '점프 뒤 옆바람에 밀립니다. 바람 반대쪽을 겨냥하세요.', build(b) {
    b.set({ w: 1.9, surf: 'wood' }); tee(b, 10);
    swell(b, 6, 4); b.arc(25, 10); jump(b, { gap: 7.5, ramp: 9 }); const m1 = b.s; swell(b, 10, 4, { w: 2.2 });
    const lipEnd = b.s; b.arc(-60, 9); const m2 = b.s; b.straight(4); b.arc(60, 9); b.straight(3);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9),
      bumpers: [bumper(lipEnd + 3, .5, .36, { kind: 'chimney', h: 1.1 }), bumper(m2 + 8.5, -.6, .36, { kind: 'bell', h: 1.0, e: 1.0 })],
      animals: [animal('cat', lipEnd + 22, 0, 1.3, 1.7, { phase: 2 })],
      hazards: [hz('wind', m1 + 1, m1 + 9, -2.2, 2.2, { push: [0, 2.6] }), hz('water', m2 + .4, m2 + 3.4, 0, 1.9)] };
  } },
  // ======== WORLD 3 · 폭포의 계곡 (다리에서 떨어지면 워터 해저드) ========
  { name: '폭포 다리', gimmick: '좁은 다리', par: 4, fall: 'water', tip: '난간 없는 다리는 약하게 끊어 가세요. 떨어지면 워터 해저드.', build(b) {
    b.set({ w: 2.0, surf: 'wood' }); tee(b, 10);
    b.straight(3); b.straight(2.5, { w: 1.55 }); b.set({ wl: 0, wr: 0 }); swell(b, 12, 4, { w: 1.55 });
    b.set({ wl: .5, wr: .5 }); b.straight(2, { w: 2.0 }); const isle = b.s; b.straight(6, { w: 2.5 });
    b.straight(2, { w: 1.55 }); b.set({ wl: 0, wr: 0 }); b.arc(40, 11, { w: 1.55 }); b.arc(-80, 11); b.arc(40, 11);
    const m1 = b.s; b.straight(3);
    b.set({ wl: .5, wr: .5 }); b.straight(2, { w: 2.0 });
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      animals: [animal('duck', isle + 3, 0, 1.0, 2.1, { phase: 0 })], bumpers: [bumper(isle + 5, 1.5, .38, { kind: 'buoy', h: .9 })],
      hazards: [hz('mud', isle + 2, isle + 4.6, -2.1, -.3), hz('sand', m1 + .3, m1 + 2, -1.55, 1.55)] };
  } },
  { name: '물살의 계곡', gimmick: '급류 부스터', par: 5, fall: 'water', tip: '부스터로 단숨에 내려가되 바깥쪽 웅덩이를 조심하세요.', build(b) {
    b.set({ w: 2.0, surf: 'stone' }); tee(b, 10);
    b.slopeTo(-5, 5); b.straight(4); boostPad(b, 3.4, 22);
    const m1 = b.s; hillArcs(b, [[58, 10], [-116, 10], [58, 10]], 3);
    b.straight(3); boostPad(b, 3.4, 22); b.slopeTo(0, 5); const m2 = b.s; b.straight(4);
    b.arc(-40, 10); const m3 = b.s; b.straight(4); b.arc(40, 10);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9),
      bumpers: [bumper(38, -.6, .42, { kind: 'rock' }), bumper(m3 + 2, .8, .4, { kind: 'barrel', h: .9 })],
      animals: [animal('frog', 60, 0, 1.2, 2.0, { phase: 1 })],
      hazards: [hz('water', m1 + 21, m1 + 27, -2.0, -.3), hz('sand', m2 + .6, m2 + 3.6, -2.0, 0)] };
  } },
  { name: '용소의 나선', gimmick: '급 나선', par: 4, fall: 'water', tip: '나선 끝 용소(깊은 물)를 피해 오른쪽으로 빠져나오세요.', build(b) {
    b.set({ w: 1.9, surf: 'wood' }); tee(b, 10);
    b.straight(5); boostPad(b, 3, 20); b.helix(420, 5.4, 7.5, 16);
    const h1 = b.s; b.straight(4); const bs = b.s; swell(b, 10, 4); const m1 = b.s; b.slopeTo(-3, 3); b.straight(3); b.slopeTo(0, 3);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      bumpers: [bumper(bs + 4, 0, .36, { kind: 'rock' }), bumper(bs + 9.3, 1.0, .38, { kind: 'buoy', h: .9 })],
      animals: [animal('seal', bs + 7, 0, 1.2, 2.2, { phase: 2.5 })],
      hazards: [hz('water', h1 + .5, h1 + 3.4, .2, 1.9), hz('mud', m1 + .3, m1 + 2.8, -1.9, .4)] };
  } },
  // ======== WORLD 4 · 펭귄의 설산 ========
  { name: '펭귄 미끄럼틀', gimmick: '빙판 활강', par: 4, tip: '빙판에서는 멈추지 않습니다. 곡선 안쪽 얼음 구멍과 눈 더미를 피하세요.', build(b) {
    b.set({ w: 1.9, surf: 'snow' }); tee(b, 10);
    b.straight(3); b.slopeTo(-12, 5); b.set({ surf: 'ice' }); b.straight(9); const sl = b.s;
    b.arc(80, 9, { roll: 16 }); const m1 = b.s; b.straight(4); b.arc(-80, 9, { roll: 0 }); const m2 = b.s; b.straight(5);
    b.slopeTo(0, 5); b.set({ surf: 'snow' }); b.slopeTo(8, 3); const m3 = b.s; b.straight(4); b.slopeTo(0, 3); b.straight(2);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9),
      animals: [animal('penguin', sl - 5, 0, 1.0, 2.3, { phase: 0 })],
      bumpers: [bumper(sl + 3, .5, .36, { kind: 'iceblock', h: .9 }), bumper(m3 + 2, -.8, .42, { kind: 'snowman', h: 1.1, e: .35 })],
      hazards: [hz('icehole', m1 + .6, m1 + 3.4, .2, 1.9), hz('snow', m2 + .9, m2 + 4.4, -1.9, .2)] };
  } },
  { name: '빙하 루프', gimmick: '수직 루프', par: 4, tip: '루프는 부스터 속도로 통과. 크레바스(OB) 쪽으로 밀리지 않게.', build(b) {
    b.set({ w: 1.8, surf: 'ice' }); tee(b, 10);
    b.straight(5); boostPad(b, 3.2, 24); b.straight(2); b.set({ wl: 1.4, wr: 1.4 }); b.loop(2.7, 2.9); b.set({ wl: .5, wr: .5 });
    const m1 = b.s; b.straight(4); const m2 = b.s; hillArcs(b, [[50, 11], [-100, 11], [50, 11]], 3); b.set({ surf: 'snow' }); b.straight(5);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      bumpers: [bumper(m2 + 33.5, .7, .42, { kind: 'snowman', h: 1.1, e: .35 })],
      animals: [animal('penguin', 80, 0, .9, 2.0, { phase: 1 })],
      hazards: [hz('ob', m2 + 11, m2 + 15, .3, 1.8), hz('snow', m2 + 23, m2 + 27, -1.8, 0)] };
  } },
  { name: '눈보라 언덕', gimmick: '언덕과 크레바스', par: 4, tip: '언덕 위 눈보라가 공을 되밀어 냅니다. 넉넉한 힘으로.', build(b) {
    b.set({ w: 2.0, surf: 'snow' }); tee(b, 10);
    b.slopeTo(8, 6); b.straight(2); b.slopeTo(-8, 6); b.slopeTo(0, 4); b.set({ surf: 'ice' }); b.straight(2); b.arc(40, 10);
    jump(b, { gap: 7.5, ramp: 9, boost: 18 }); b.set({ surf: 'snow' });
    const m1 = b.s; swell(b, 6, 4); const m2 = b.s; b.arc(-80, 9); b.arc(40, 9); b.straight(3);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9),
      bumpers: [bumper(76, .3, .38, { kind: 'iceblock', h: .9 }), bumper(m1 + 2.4, -.9, .42, { kind: 'snowman', h: 1.1, e: .35 })],
      animals: [animal('polar', 84, 0, 1.2, 1.6, { phase: 2, r: .5 })],
      hazards: [hz('wind', 16.2, 23.5, -2, 2, { push: [-2.2, 1.2] }), hz('icehole', m2 + 1.3, m2 + 4.3, .1, 2.0)] };
  } },
  // ======== WORLD 5 · 하늘섬 ========
  { name: '구름 다리', gimmick: '좁은 구름 다리', par: 4, tip: '구름 섬의 트램펄린은 공을 튕겨 올립니다. 맞바람 다리는 세게.', build(b) {
    b.set({ w: 2.0, surf: 'cloud' }); tee(b, 10);
    b.straight(2); b.set({ wl: 0, wr: 0 }); b.straight(3, { w: 1.35 }); hillArcs(b, [[40, 10], [-80, 10], [40, 10]], 3, { w: 1.35 });
    b.set({ wl: .5, wr: .5 }); b.straight(2, { w: 2.4 }); const isle = b.s; b.straight(5, { w: 2.6 });
    b.straight(2, { w: 1.35 }); b.set({ wl: 0, wr: 0 }); b.arc(-45, 9, { w: 1.35 }); const m1 = b.s; b.straight(3); b.arc(45, 9);
    b.set({ wl: .5, wr: .5 }); b.straight(2, { w: 2.0 });
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      animals: [animal('rabbit', isle + 3, 0, 1.0, 2.2, { phase: 0 })], bumpers: [],
      hazards: [hz('tramp', isle + .4, isle + 1.8, 1.1, 2.4), hz('water', isle + 3.3, isle + 4.8, -2.5, -1.3), hz('wind', m1 + .2, m1 + 2.8, -1.35, 1.35, { push: [-2.6, 0] })] };
  } },
  { name: '별똥별 점프', gimmick: '연속 점프', par: 4, tip: '첫 섬의 트램펄린을 피하고, 두 번째 착지 뒤 옆바람을 읽으세요.', build(b) {
    b.set({ w: 1.9, surf: 'cloud' }); tee(b, 10);
    b.straight(3); b.arc(-30, 10); jump(b, { gap: 7.2, ramp: 9, boost: 18 }); const m1 = b.s; swell(b, 4, 3, { w: 2.1 });
    b.arc(45, 8); jump(b, { gap: 9, ramp: 10, boost: 21, land: 4 }); const m2 = b.s; swell(b, 5, 3, { w: 2.2 }); const m3 = b.s; b.arc(-35, 8); b.straight(2);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9),
      bumpers: [bumper(m2 + 2.6, 1.3, .44, { kind: 'drum', h: .5, e: 1.15 })],
      animals: [animal('sheep', m3 + 5.6, 0, 1.0, 1.5, { phase: 1.5, r: .48 })],
      hazards: [hz('tramp', m1 + .6, m1 + 2, -2.0, -.6), hz('wind', m2 + .4, m2 + 4.7, -2.2, 2.2, { push: [0, -2.4] }), hz('water', m3 + .9, m3 + 3.9, .2, 1.9)] };
  } },
  { name: '천공 회전문', gimmick: '이중 회전문', par: 3, tip: '회전문 옆 구름 틈은 OB. 이슬 젖은 곡선은 미끄럽습니다.', build(b) {
    b.set({ w: 2.0, surf: 'cloud' }); tee(b, 10);
    b.straight(4, { w: 3.1 }); const f1 = b.s; b.straight(8, { w: 3.1 }); b.straight(3, { w: 2.0 }); const m1 = b.s; b.arc(66, 8, { pitch: 3 }); b.arc(-66, 8, { pitch: -6 }); b.slopeTo(0, 4.5, { w: 3.1 });
    const f2 = b.s; b.straight(10, { w: 3.2 }); const m2 = b.s; b.straight(4, { w: 2.0 });
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      spinners: [spinner(f1 + 4, 0, { len: 1.7, arms: 2, omega: 1.7 }), spinner(f2 + 5, 0, { len: 1.9, arms: 3, omega: -1.55, a0: .8 })],
      bumpers: [bumper(f2 + 1.2, 2.0, .44, { kind: 'balloon', h: 1.2, e: 1.3 }), bumper(f1 + 7, -2.1, .44, { kind: 'drum', h: .5, e: 1.15 })],
      animals: [animal('chick', m2 + 1.8, 0, .8, 2.4, { phase: .3, r: .38 })],
      hazards: [hz('ob', f1 + 2.6, f1 + 5.4, 2.0, 3.1), hz('ob', f2 + 3.6, f2 + 6.4, -3.2, -2.1), hz('slick', m1 + 2, m1 + 8, -2, 2)] };
  } },
  // ======== WORLD 6 · 미지의 우주 ========
  { name: '중력의 문', gimmick: '포털 이동', par: 3, tip: '용암 웅덩이 오른쪽으로 포털에 들어가고, 섬의 벨트에 밀리지 마세요.', build(b) {
    b.set({ w: 2.0, surf: 'metal' }); tee(b, 10);
    b.straight(8); b.arc(52, 9); b.straight(5); const aS = b.s - 1.0; b.straight(3); b.capEnd();
    b.jumpTo([16, 3, 52], 0);
    const bS = b.s + 2.2; b.straight(5); b.arc(-86, 6); const m1 = b.s; swell(b, 5, 4); b.arc(86, 6); const m2 = b.s; swell(b, 4, 3);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9), portals: [{ in: { s: aS, l: 0 }, out: { s: bS, l: 0 }, rad: 1.15, color: 0xb36bff }],
      bumpers: [bumper(bS + 12, 0, .4, { kind: 'crystal', h: 1.2 }), bumper(m2 + 1.6, .9, .42, { kind: 'pinball', h: .6, e: 1.35 })],
      animals: [animal('alien', bS + 15, 0, 1.0, 1.8, { phase: 1 })],
      hazards: [hz('lava', 12.5, 16.5, -2.0, -.6), hz('conveyor', m1 + .5, m1 + 4.5, -2, 2, { push: [0, 4] })] };
  } },
  { name: '은하 나선', gimmick: '루프 + 나선', par: 5, tip: '루프와 나선을 한 번에. 나선 끝 용암과 역방향 벨트가 마지막 관문.', build(b) {
    b.set({ w: 1.8, surf: 'metal' }); tee(b, 10);
    b.straight(4); boostPad(b, 3.4, 24); b.straight(2); b.set({ wl: 1.4, wr: 1.4 }); b.loop(2.8, 3.0); b.set({ wl: .5, wr: .5 });
    swell(b, 4, 2); const h0 = b.s; b.helix(360, 6, 5, 14); const m1 = b.s; swell(b, 4, 2); const m2 = b.s; b.arc(-60, 8); const m3 = b.s; b.straight(2);
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, .9),
      bumpers: [bumper(m2 + 1.8, .7, .42, { kind: 'pinball', h: .6, e: 1.35 })],
      animals: [animal('alien', m2 + 5.4, 0, .9, 2.0, { phase: 2 })],
      hazards: [hz('slick', h0 + 9, h0 + 21, -1.8, 1.8), hz('lava', m1 + .8, m1 + 3.6, .2, 1.8), hz('conveyor', m3 + .2, m3 + 1.9, -1.8, 1.8, { push: [-5, 0] })] };
  } },
  { name: '우주의 결승', gimmick: '모든 기믹 총집합', par: 5, tip: '풍차 양옆은 용암. 포털과 루프를 지나 맞바람 다리를 건너면 결승.', build(b) {
    b.set({ w: 2.0, surf: 'metal' }); tee(b, 10);
    b.straight(2); jump(b, { gap: 7.2, ramp: 9, boost: 18 }); b.straight(2, { w: 3.0 }); const sp = b.s; b.straight(10, { w: 3.1 }); b.straight(3, { w: 2.0 });
    const aS = b.s + 3.2; b.straight(5); b.capEnd();
    b.jumpTo([-9, 4, 78], 0);
    const bS = b.s + 2; b.straight(4); boostPad(b, 3.2, 24); b.straight(2); b.set({ wl: 1.4, wr: 1.4 }); b.loop(2.7, 2.9); b.set({ wl: .5, wr: .5 });
    const m1 = b.s; b.straight(4); b.set({ wl: 0, wr: 0 }); const m2 = b.s; swell(b, 8, 4, { w: 1.35 }); b.set({ wl: .5, wr: .5 }); b.straight(2, { w: 2.0 });
    const cup = finish(b);
    return { start: { s: 1.3, l: 0 }, cup, cannon: pad(8.2, -.9), spinners: [spinner(sp + 5.5, 0, { len: 1.9, arms: 3, omega: 1.5 })],
      portals: [{ in: { s: aS, l: 0 }, out: { s: bS, l: 0 }, rad: 1.15, color: 0xff7bd5 }],
      bumpers: [bumper(sp + 9, -2.0, .42, { kind: 'pinball', h: .6, e: 1.35 }), bumper(sp + 1.2, -2.2, .38, { kind: 'crystal', h: 1.2 })],
      animals: [animal('alien', m1 + 2, 0, .8, 1.9, { phase: 1 })],
      hazards: [hz('lava', sp + 3.5, sp + 7.5, 2.0, 3.1), hz('lava', sp + 3.5, sp + 7.5, -3.1, -2.0), hz('tramp', sp + .3, sp + 1.6, 1.2, 2.6), hz('wind', m2 + 1, m2 + 7, -1.35, 1.35, { push: [-2.4, 0] })] };
  } },
];

const CACHE = new Map();
export function buildCourse(index, opts = {}) {
  const key = index + (opts.noSecret ? 'n' : '') + (opts.noCannon ? 'c' : '') + (opts.noGadgets ? 'g' : '');
  if (CACHE.has(key)) return CACHE.get(key);
  const worldIdx = Math.floor(index / 3), course = assemble(HOLES[index], { index, id: 'h' + String(index + 1).padStart(2, '0'), world: WORLDS[worldIdx], worldIndex: worldIdx, limit: holeLimit(index), secrets: SECRETS, gadgets: GADGETS }, opts);
  CACHE.set(key, course);
  return course;
}
// turns a hole definition into a playable course. at = where it belongs (index, id, world, limit) and its solved secrets and gadgets
export function assemble(def, at, opts = {}) {
  const b = new TrackBuilder({ p: [0, 0, 0], yaw: def.yaw });
  const o = def.build(b), track = new Track(b.samples);
  const frame = (s, l, lift = 0) => { const f = track.frameAt(s, {}); const pos = [0, 1, 2].map(k => f.P[k] + f.R[k] * l + f.U[k] * lift); return { pos, T: f.T, R: f.R, U: f.U }; };
  const cupF = frame(o.cup.s, o.cup.l, 0);
  const course = { index: at.index, id: at.id, name: def.name, gimmick: def.gimmick, par: def.par, world: at.world, worldIndex: at.worldIndex, limit: at.limit,
    track, start: o.start, cup: { s: o.cup.s, l: o.cup.l, pos: cupF.pos, U: cupF.U, T: cupF.T, cushion: o.cup.cushion },
    animals: o.animals || [], spinners: o.spinners || [], bumpers: o.bumpers || [], hazards: o.hazards || [], fall: def.fall || 'ob', gadgets: [], tip: def.tip || '', portals: [], cannon: null, length: track.length };
  if (o.blocks) course.blocks = o.blocks; if (o.scene) course.scene = o.scene;
  course.yards = Math.round(o.cup.s); // course length (전장) in metres, tee to cup
  for (const p of o.portals || []) {
    const inF = frame(p.in.s, p.in.l, .55), outF = frame(p.out.s, p.out.l, BALL + .02);
    course.portals.push({ ...p, inPos: inF.pos, outPos: outF.pos, inFrame: inF, outFrame: outF });
  }
  // gadgets (tools/solve-gadgets.mjs): role 'green' throws the ball onto the green, 'ahead' throws it further down the course
  if (!opts.noGadgets) for (const g of (at.gadgets || {})[course.id] || []) { const f = frame(g.s, g.l); course.gadgets.push({ ...g, pos: f.pos, T: f.T, R: f.R, U: f.U }); }
  if (o.cannon && !opts.noCannon) {
    const cf = frame(o.cannon.s, o.cannon.l, 0), sec = (at.secrets || {})[course.id];
    course.cannon = { ...o.cannon, pos: cf.pos, T: cf.T, U: cf.U, R: cf.R, launch: sec && !opts.noSecret ? sec.launch.slice() : [0, 12, 0], solved: !!sec };
    course.cannonSpec = o.cannon;
  }
  return course;
}
export const allCourses = () => HOLES.map((_, i) => buildCourse(i));
