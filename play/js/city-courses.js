// CITY GOLF — 18 holes through 홍성·내포·예산. Data only: the ribbon, the things on it and a description of the street around it (scene).
// The first 18 holes (courses.js) are not touched; these are numbered 18..35 inside the game and have their own ids (c01..c18).
// l > 0 is the LEFT side of the screen. A course that heads north on the map starts with yaw 0, east is a negative yaw.
import { assemble, tee, finish, swell, jump, boostPad, bumper, animal, spinner, pad, hz } from './courses.js';
import { CITY_SECRETS } from './city-secrets.js';
import { CITY_GADGETS } from './city-gadget-data.js';

export const LEFT = 1, RIGHT = -1;
// ---- pieces that only the city has
// a wall standing on the course. kind = how it looks (city-scenery.js). cushion = bouncy
const block = (s0, s1, l0, l1, o = {}) => ({ s0, s1, l0, l1, h: .55, kind: 'planter', ...o });
const VEH = { car: [.5, .75], bus: [.62, 1.7], bike: [.32, .4], truck: [.55, 1], cart: [.4, .35], tiller: [.42, .8], person: [.28, 0], train: [.8, 5.5] };
// traffic that crosses the course and waits at the lights (one way, constant speed)
const cross = (kind, s, o = {}) => ({ kind, s, l: 0, axis: 'l', path: 'cross', city: true, amp: o.amp ?? 9, speed: o.speed ?? 4, wait: o.wait ?? 4, phase: o.phase ?? 0, dir: o.dir ?? 1, r: VEH[kind][0], len: VEH[kind][1] });
// things that go to and fro (a hand cart in the market, a cultivator on the farm road)
const along = (kind, s, l, amp, speed, o = {}) => ({ kind, s, l, amp, speed, phase: o.phase ?? 0, axis: o.axis || 's', city: true, r: VEH[kind][0], len: o.axis === 'l' ? 0 : VEH[kind][1] });
const turbo = (s0, s1, l0, l1, a = 22) => hz('turbo', s0, s1, l0, l1, { push: [a, 0] });
const superB = (s0, s1, l0, l1, a = 40) => hz('super', s0, s1, l0, l1, { push: [a, 0] });
const ramp = (s0, l0, l1, lift = .5, len = 1.6) => hz('ramp', s0, s0 + len, l0, l1, { lift });
const bump = (s0, w, lift = .17) => hz('bump', s0, s0 + .55, -w, w, { lift });
// a wide stretch cut in two by a median. Returns where it starts and ends
function lanes(b, len, w, at = 0, th = .22, o = {}) { const w0 = b.prop.w; b.straight(3, { w }); const a = b.s; b.straight(len, { with: o.with }); const z = b.s; b.straight(3, { w: o.out ?? w0 }); return { a, z, wall: block(a + .4, z - .4, at - th, at + th, { kind: 'median', ...o.wall }) }; }
const crossing = (b, len = 4.4) => { const s = b.s; b.straight(len, { with: { surf: 'asphalt', wl: .13, wr: .13 } }); return s + len / 2; }; // zebra crossing: only low kerbs, so traffic can pass

// regions: what world means for the old holes (name, theme, music)
export const REGIONS = {
  naepo:  { name: '내포신도시', music: 'clubhouse-groove', band: 'village' },
  park:   { name: '홍예공원', music: 'northern-lights', band: 'water' },
  hong:   { name: '홍성읍', music: 'clubhouse-groove', band: 'forest' },
  galsan: { name: '갈산', music: 'snow-lounge', band: 'forest' },
  sea:    { name: '남당항', music: 'northern-lights', band: 'water' },
  eung:   { name: '응봉', music: 'snow-slide', band: 'snow' },
  yesan:  { name: '예산', music: 'star-orbit', band: 'space' },
};
const LIMIT = { 3: 60, 4: 75, 5: 90 };
const START = { s: 1.3, l: 0 };

export const CITY_HOLES = [
  // ---- 01 -------------------------------------------------------------------------------------------------
  { name: '열정의 시작', region: 'naepo', gimmick: '스크린 통과', par: 4, yaw: -4, tip: '스크린을 뚫고 거리로 나갑니다. 왼쪽 차로는 빠르지만 신호등을 조심하세요.', build(b) {
    b.set({ w: 2.2, surf: 'grass', wl: .45, wr: .45 }); tee(b, 14); const scr = 12.4;
    b.set({ surf: 'asphalt' }); b.straight(6); const z1 = crossing(b); b.arc(-18, 30); swell(b, 14, 3);
    const m = lanes(b, 26, 3.5, .5); b.arc(-40, 30); b.straight(10); const z2 = crossing(b); b.straight(5); b.arc(50, 26); b.set({ surf: 'brick' }); const p = b.s; b.straight(16, { w: 2.6 });
    const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, .95), blocks: [m.wall, block(m.a + 13, m.a + 14, -3.5, -2.2, { kind: 'cone', h: .5 }), block(p + 7, p + 9, -.6, .6)],
      animals: [cross('car', z1, { speed: 4.6, wait: 4.5, phase: 6 }), cross('bike', z2, { speed: 5, wait: 3, dir: -1 }), animal('cat', p + 13, 0, 1.6, 1.4)],
      hazards: [turbo(m.a + 3, m.a + 7, .8, 3.5, 24), hz('ob', m.z - 5, m.z - 2, 2.2, 3.5), hz('sand', p + 2, p + 5, .3, 2.6), bump(m.a + 18, 3.5)],
      scene: { theme: 'morning', amb: 'city', interior: { s0: 0, s1: scr, shop: 'hongseong-best', screen: scr },
        sides: [{ s0: 13, s1: 999, side: 0, kind: 'street' }],
        shops: [{ id: 'hongseong-best', s: 14, side: 0, form: 'gate' }, { id: '88jeyuk', s: b.s - 8, side: RIGHT, form: 'building' }, { id: 'gobi', s: m.a + 12, side: LEFT, form: 'busstop' }, { id: 'legend-chicken', s: m.z + 4, side: RIGHT, form: 'board' }, { id: 'happy-table', s: p, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 02 -------------------------------------------------------------------------------------------------
  { name: '의향로의 가을', region: 'naepo', gimmick: '은행나무 곡선', par: 3, yaw: 2, tip: '은행잎이 쌓인 곳은 미끄럽습니다. 안쪽 라인이 짧지만 화단이 붙어 있어요.', build(b) {
    b.set({ w: 2.4, surf: 'brick', wl: .45, wr: .45 }); tee(b, 11); b.straight(4);
    const a1 = b.s; b.arc(46, 26, { pitch: 3 }); const a2 = b.s; b.arc(-62, 26, { pitch: -6 }); b.slopeTo(0, 4); const z = crossing(b); b.arc(54, 24); swell(b, 14, 4); const p = b.s; swell(b, 12, 3);
    const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), blocks: [block(a1 + 9, a1 + 12, 1.1, 2.4, { kind: 'flower' }), block(a2 + 13, a2 + 16, -2.4, -1.1, { kind: 'flower' })],
      animals: [cross('bike', z, { speed: 4.4, wait: 3.5 }), animal('dog', p + 7, 0, 1.5, 1.6)],
      hazards: [hz('slick', a1 + 14, a1 + 20, -2.4, 2.4), hz('ob', a2 + 5, a2 + 9, 1.5, 2.4), hz('sand', p + 1, p + 4.5, -2.4, -.2), turbo(a2 + 20, a2 + 23, -.6, 1.2, 22)],
      scene: { theme: 'autumn', amb: 'city', leaves: 'ginkgo', sides: [{ s0: 0, s1: 999, side: 0, kind: 'street', trees: 'ginkgo' }],
        shops: [{ id: '88jeyuk', s: 5, side: RIGHT, form: 'building' }, { id: 'gobi', s: b.s - 6, side: LEFT, form: 'building' }, { id: 'hongseong-best', s: a2 + 8, side: LEFT, form: 'busstop' }, { id: 'london-ball', s: a1 + 10, side: RIGHT, form: 'truck' }, { id: 'guseuli', s: a2 + 22, side: RIGHT, form: 'banner' }] } };
  } },
  // ---- 03 -------------------------------------------------------------------------------------------------
  { name: '청사로 골목길', region: 'naepo', gimmick: '골목 쿠션', par: 4, yaw: 10, tip: '모퉁이는 벽을 맞혀 꺾으세요. 둘째 골목 오른쪽은 안전하고, 왼쪽 부스터는 한 모퉁이 더 가지만 OB와 물이 기다립니다.', build(b) {
    b.set({ w: 2.0, surf: 'asphalt', wl: .9, wr: .9 }); tee(b, 12); b.straight(14, { w: 1.7 });
    b.arc(-82, 5.2); const m1 = b.s; b.straight(20); b.arc(82, 5.2); const m2 = b.s; b.straight(30, { w: 1.9 }); b.arc(82, 5.2); const m3 = b.s; b.straight(20); b.arc(-82, 5.2); const m4 = b.s; b.straight(14); b.arc(-50, 10); b.straight(6);
    const cup = finish(b);
    return { start: START, cup, cannon: pad(8.4, .9), blocks: [block(m1 + 7, m1 + 9.4, .5, 1.7, { kind: 'crate', h: .8 }), block(m2 + 8, m2 + 14, -.12, .12, { kind: 'cushion', cushion: true, e: 1.05, h: .7 }), block(m3 + 11, m3 + 12.6, -1.8, -.5, { kind: 'vending', h: 1.7 })],
      animals: [animal('cat', m1 + 15, 0, 1.1, 1.3), along('bike', m2 + 19, 0, 3, .7), animal('raccoon', m4 + 6, 0, 1.1, 1.6)],
      hazards: [turbo(m2 + 8.5, m2 + 12, .15, 1.9, 24), hz('water', m3 + 3, m3 + 6.5, -.5, .4), hz('mud', m4 + 1, m4 + 4, -1.9, 0), hz('ob', m2 + 21.5, m2 + 22.6, 1.65, 1.9)],
      scene: { theme: 'noon', amb: 'alley', sides: [{ s0: 0, s1: 999, side: 0, kind: 'alley' }],
        shops: [{ id: 'gobi', s: 6, side: LEFT, form: 'building' }, { id: 'legend-chicken', s: b.s - 7, side: RIGHT, form: 'building' }, { id: 'hongseong-best', s: m2 + 12, side: RIGHT, form: 'wall' }, { id: '88jeyuk', s: m3 + 8, side: LEFT, form: 'wall' }], marks: [{ kind: 'wtower', s: m1 + 10, side: LEFT, d: 13 }] } };
  } },
  // ---- 04 -------------------------------------------------------------------------------------------------
  { name: '에드가 광장', region: 'naepo', gimmick: '갈림길 광장', par: 4, yaw: 6, tip: '분수 왼쪽은 좁고 빠른 길, 오른쪽은 넓고 안전한 길입니다. 배달 오토바이를 조심하세요.', build(b) {
    b.set({ w: 2.2, surf: 'brick', wl: .45, wr: .45 }); tee(b, 12); b.straight(5); b.arc(24, 24); const w1 = b.s;
    b.straight(4, { w: 5 }); const p = b.s; b.straight(30, { w: 5.2 }); b.straight(4, { w: 2.3 }); const z = crossing(b); b.arc(-60, 24); const m = b.s; swell(b, 20, 4);
    b.straight(3, { w: 3.8 }); const q = b.s; b.straight(16, { w: 3.8 }); b.arc(46, 22, { w: 2.4 }); b.straight(8); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), bumpers: [bumper(p + 15, 1.1, .95, { kind: 'plazafountain', h: 1.2, e: .8 })],
      blocks: [block(p + 5, p + 11, 1.9, 2.3), block(p + 18, p + 25, 1.9, 2.3), block(p + 4, p + 5.4, -3.6, -2.2, { kind: 'table', h: .7 }), block(p + 11, p + 12.4, -1.9, -.5, { kind: 'table', h: .7 }), block(p + 20, p + 21.4, -4, -2.6, { kind: 'table', h: .7 }), block(p + 25, p + 26.4, -1.4, 0, { kind: 'table', h: .7 }), block(q + 4, q + 5.4, .6, 2, { kind: 'table', h: .7 }), block(q + 9, q + 10.4, -2.4, -1, { kind: 'table', h: .7 })],
      animals: [cross('bike', z, { speed: 5.5, wait: 2.6 }), along('bike', p + 20, -3.4, 7, .55), animal('cat', q + 13, 0, 2.4, 1.1)],
      hazards: [superB(p + 9, p + 13, 2.4, 5.1, 30), hz('ob', p + 20, p + 23, 4.1, 5.2), hz('water', m + 3, m + 6.5, -2.3, -.4), hz('sand', q + 5.8, q + 8.6, -.8, 1.4)],
      scene: { theme: 'night', amb: 'alley', sides: [{ s0: 0, s1: w1, side: 0, kind: 'street' }, { s0: w1, s1: p + 36, side: 0, kind: 'plaza' }, { s0: p + 36, s1: 999, side: 0, kind: 'street' }],
        shops: [{ id: 'legend-chicken', s: p + 14, side: LEFT, form: 'building' }, { id: 'gobi', s: p + 26, side: RIGHT, form: 'led' }, { id: 'happy-table', s: q + 4, side: LEFT, form: 'banner' }, { id: 'guseuli', s: m + 4, side: RIGHT, form: 'busstop' }] } };
  } },
  // ---- 05 -------------------------------------------------------------------------------------------------
  { name: '충남도청 대로', region: 'naepo', gimmick: '대로 롱 가속', par: 4, yaw: 55, tip: '왼쪽 추월 차로는 부스터가 있지만 버스가 지나갑니다. 회전교차로는 안쪽으로.', build(b) {
    b.set({ w: 2.6, surf: 'asphalt', wl: .4, wr: .4 }); tee(b, 12); boostPad(b, 3, 16);
    const m = lanes(b, 60, 3.9, 0, .3, { wall: { kind: 'hedge', h: .6 } }); const z1 = crossing(b, 5); b.arc(-36, 38); const c = b.s; b.straight(3, { w: 4.4 }); b.straight(12, { w: 4.4 }); b.straight(3, { w: 2.6 }); const z2 = crossing(b, 5);
    b.arc(46, 40); const e = b.s; b.set({ surf: 'brick' }); b.straight(24); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, .95), bumpers: [bumper(c + 9, 0, 1.5, { kind: 'plazafountain', h: 1.4, e: .75 })],
      blocks: [m.wall, block(e + 5, e + 8, .4, 2.6, { kind: 'flower' }), block(e + 11, e + 14, -2.6, -.6, { kind: 'flower' })],
      animals: [cross('bus', z1, { speed: 5, wait: 4.5, amp: 12 }), cross('car', z2, { speed: 6, wait: 3.2, amp: 12, dir: -1 }), along('car', m.a + 30, 2.1, 7, .5), animal('pigeon', e + 9.5, 0, 1.2, 1.7, { city: true, r: .26 })],
      hazards: [turbo(m.a + 6, m.a + 11, .4, 3.9, 30), hz('ob', m.a + 22, m.a + 25, -3.9, -2.8), bump(m.a + 14, 0.01), hz('bump', m.a + 12, m.a + 12.55, -3.9, -.3, { lift: .17 }), hz('sand', c + 13, c + 16, .8, 3.4)],
      scene: { theme: 'day', amb: 'city', sides: [{ s0: 0, s1: 999, side: 0, kind: 'avenue' }], marks: [{ kind: 'provhall', s: c + 14, side: LEFT, d: 30 }, { kind: 'flags', s: c + 6, side: LEFT, d: 7 }],
        shops: [{ id: 'hongseong-best', s: m.a + 10, side: RIGHT, form: 'board' }, { id: 'happy-table', s: m.a + 30, side: RIGHT, form: 'busstop' }, { id: 'chowon', s: m.a + 40, side: LEFT, form: 'board' }, { id: '88jeyuk', s: e + 2, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 06 -------------------------------------------------------------------------------------------------
  { name: '홍예공원 호수길', region: 'park', gimmick: '호수 위 점프', par: 5, yaw: 0, fall: 'water', tip: '나무다리에는 난간이 없습니다. 섬 왼쪽 발판을 밟으면 점프까지 한 번에. 건넌 뒤 안쪽 지름길에는 OB가 있어요.', build(b) {
    b.set({ w: 2.4, surf: 'grass', wl: .45, wr: .45 }); tee(b, 12); b.slopeTo(-5, 5); b.straight(8); b.slopeTo(0, 5); b.set({ surf: 'deck' }); b.arc(58, 22);
    const p1 = b.s; b.straight(3, { w: 1.7 }); b.set({ wl: 0, wr: 0 }); swell(b, 20, 4); b.set({ wl: .45, wr: .45 }); b.straight(2, { w: 3 }); b.set({ surf: 'grass' }); const isl = b.s; b.straight(13, { w: 3.2 }); b.straight(3, { w: 2.2 });
    b.set({ surf: 'deck' }); b.arc(-50, 20); boostPad(b, 3.5, 32); b.slopeTo(10, 3); b.straight(1.2); b.gap(11, { pitch: -30 }); b.slopeTo(0, 4, { w: 2.8 }); const lz = b.s; b.straight(6);
    b.arc(-58, 24); const pr = b.s; b.set({ surf: 'brick' }); b.straight(8); b.slopeTo(-4, 4); b.straight(12); b.slopeTo(0, 4); b.arc(40, 22); b.set({ surf: 'grass' }); const g = b.s; swell(b, 18, 4); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), blocks: [block(pr + 14, pr + 17, -.7, .7, { kind: 'flower' })],
      animals: [animal('duck', p1 + 13, 0, .9, 1.4), animal('raccoon', isl + 8, 0, 2, 1.2), animal('dog', pr + 6, 0, 1.6, 1.7), along('person', g - 6, 0, 1.6, .8, { axis: 'l' })],
      hazards: [hz('sand', isl + 2, isl + 6, -3.2, -.6), hz('slick', p1 + 6, p1 + 11, -1.7, 1.7), hz('water', pr + 21, pr + 25, .7, 2.6), turbo(isl + 9.5, isl + 12, .8, 3, 20), hz('ob', lz + 9, lz + 13, -2.8, -1.7)],
      scene: { theme: 'day', amb: 'park', sides: [{ s0: 0, s1: 18, side: 0, kind: 'park' }, { s0: 18, s1: pr, side: 0, kind: 'lake' }, { s0: pr, s1: 999, side: LEFT, kind: 'park' }, { s0: pr, s1: 999, side: RIGHT, kind: 'lake' }],
        marks: [{ kind: 'aptrow', s: isl, side: LEFT, d: 70 }, { kind: 'pavilion', s: isl + 6, side: RIGHT, d: 9 }],
        shops: [{ id: 'happy-table', s: 8, side: LEFT, form: 'board' }, { id: 'legend-chicken', s: pr + 8, side: LEFT, form: 'banner' }, { id: 'gobi', s: g + 3, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 07 -------------------------------------------------------------------------------------------------
  { name: '충남도서관', region: 'naepo', gimmick: '계단과 경사로', par: 3, yaw: -20, tip: '오른쪽 계단은 공이 튑니다. 왼쪽 경사로는 좁지만 곧장 내려가요.', build(b) {
    b.set({ w: 2.3, surf: 'brick', wl: .45, wr: .45 }); tee(b, 12); b.arc(-36, 28); b.slopeTo(4, 4); b.straight(4); b.slopeTo(0, 4); b.straight(3, { w: 3 }); const t = b.s; b.slopeTo(-10, 3); b.straight(14); b.slopeTo(0, 4); const e = b.s;
    b.straight(12, { w: 3.4 }); b.straight(3, { w: 2.2 }); b.arc(60, 20); b.straight(8); const p = b.s; b.straight(12); const cup = finish(b);
    const steps = [0, 1, 2, 3, 4, 5].map(k => hz('bump', t + 3.4 + k * 2.3, t + 3.8 + k * 2.3, -3, .45, { lift: .13, min: 2.5, stair: true }));
    return { start: START, cup, cannon: pad(8.3, .95), blocks: [block(t + 3, t + 17, .5, .9, { kind: 'flower', h: .45 }), block(e + 4, e + 6.4, -1.6, .4, { kind: 'flower' }), block(e + 9, e + 11, 1.2, 3.2, { kind: 'flower' }), block(p + 3, p + 4.4, -2.2, -.7, { kind: 'bookstack', h: .8 })],
      animals: [along('person', e + 7.8, 0, 2.4, .7, { axis: 'l' }), animal('pigeon', p + 1.5, 0, 1.5, 1.8, { city: true, r: .26 })],
      hazards: [...steps, hz('sand', e + 6.8, e + 8.6, -3.3, -1), hz('water', p - 7, p - 3.6, -2.2, -.9)],
      scene: { theme: 'day', amb: 'park', sides: [{ s0: 0, s1: 999, side: LEFT, kind: 'park' }, { s0: 0, s1: 999, side: RIGHT, kind: 'campus' }], marks: [{ kind: 'library', s: t + 6, side: RIGHT, d: 17 }],
        shops: [{ id: 'gobi', s: 16, side: LEFT, form: 'busstop' }, { id: 'guseuli', s: e + 4, side: LEFT, form: 'banner' }, { id: 'london-ball', s: p, side: LEFT, form: 'truck' }] } };
  } },
  // ---- 08 -------------------------------------------------------------------------------------------------
  { name: '홍예로의 저녁', region: 'naepo', gimmick: '과속방지턱', par: 4, yaw: 0, tip: '방지턱은 빠를수록 높이 뜹니다. 언덕을 넘을 만큼만 세게.', build(b) {
    b.set({ w: 2.4, surf: 'asphalt', wl: .4, wr: .4 }); tee(b, 12); b.straight(6); const s1 = b.s; b.slopeTo(5, 5); b.straight(12); b.slopeTo(0, 5); b.straight(4); b.slopeTo(-5, 5); b.straight(12); b.slopeTo(0, 5);
    const z = crossing(b); b.arc(-40, 26); const m = lanes(b, 32, 3.4, -.4); b.arc(46, 22); const p = b.s; b.set({ surf: 'brick' }); b.straight(20); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, -.95), blocks: [m.wall, block(p + 4, p + 5.6, .4, 2.4, { kind: 'crate', h: .7 }), block(p + 8.5, p + 10, -2.4, -.5, { kind: 'planter' })],
      animals: [cross('car', z, { speed: 5, wait: 3.6 }), cross('bike', m.z + 2.6, { speed: 5.4, wait: 3.4, dir: -1 }), animal('cat', p + 7, 0, 1.6, 1.5)],
      hazards: [bump(s1 + 9, 2.4, .15), bump(s1 + 24.5, 2.4, .2), bump(s1 + 38, 2.4, .2), turbo(m.a + 5, m.a + 9, -3.4, -.7, 26), hz('ob', m.a + 15, m.a + 18, -3.4, -2.3), hz('sand', m.a + 13, m.a + 17, 1, 3.4)],
      scene: { theme: 'dusk', amb: 'city', sides: [{ s0: 0, s1: 999, side: 0, kind: 'street' }],
        shops: [{ id: 'happy-table', s: m.a + 12, side: LEFT, form: 'building' }, { id: '88jeyuk', s: s1 + 12, side: RIGHT, form: 'board' }, { id: 'legend-chicken', s: s1 + 30, side: LEFT, form: 'busstop' }, { id: 'hongseong-best', s: p + 2, side: RIGHT, form: 'led' }] } };
  } },
  // ---- 09 -------------------------------------------------------------------------------------------------
  { name: '홍성역 급행열차', region: 'hong', gimmick: '초장거리 가속', par: 5, yaw: -10, tip: '승강장 부스터를 밟으면 급행입니다. 건널목에서는 열차를 보내고 치세요.', build(b) {
    b.set({ w: 2.6, surf: 'brick', wl: .45, wr: .45 }); tee(b, 12); b.straight(3, { w: 4.2 }); const p = b.s; b.straight(16, { w: 4.2 }); b.straight(4, { w: 2.2 }); b.arc(-40, 24);
    b.set({ surf: 'asphalt' }); const f = b.s; boostPad(b, 4, 30); b.straight(44); boostPad(b, 3, 20); const f2 = b.s; b.arc(-26, 50); b.straight(12); const z = crossing(b, 6);
    b.slopeTo(8, 5); b.straight(6); b.slopeTo(0, 5); b.straight(5); b.slopeTo(-8, 5); b.straight(6); b.slopeTo(0, 5); const ov = b.s; b.arc(60, 22); const t = b.s; b.straight(26); b.arc(-24, 24); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, .95), blocks: [block(p + 5, p + 6.4, -2.8, -1.4, { kind: 'bench', h: .5 }), block(p + 10, p + 11.4, .6, 2.2, { kind: 'planter' }), block(t + 9, t + 10.2, -.8, .8, { kind: 'cushion', cushion: true, e: 1.0 })],
      animals: [animal('pigeon', p + 8, 0, 2.6, 1.3, { city: true, r: .26 }), animal('pigeon', p + 13.5, -.6, 2.4, 1.6, { city: true, r: .26, phase: 2 }), cross('train', z, { speed: 14, wait: 7, amp: 42 }), along('cart', t + 4, 0, 1.4, 1, { axis: 'l' })],
      hazards: [hz('ob', p + 13, p + 16, 2.9, 4.2), hz('conveyor', f + 14, f + 20, -2.2, 0, { push: [-5, 0] }), superB(f + 16, f + 20, .3, 2.2, 34), hz('sand', ov + 8, ov + 12, -2.2, -.2), hz('mud', t + 13, t + 16, 0, 2.2)],
      scene: { theme: 'noon', amb: 'station', sides: [{ s0: 0, s1: f - 6, side: 0, kind: 'plaza' }, { s0: f - 6, s1: z - 6, side: RIGHT, kind: 'rail' }, { s0: f - 6, s1: z - 6, side: LEFT, kind: 'platform' }, { s0: z + 6, s1: 999, side: 0, kind: 'street' }],
        marks: [{ kind: 'station', s: p + 12, side: RIGHT, d: 16 }],
        shops: [{ id: 'chowon', s: p + 4, side: LEFT, form: 'led' }, { id: 'guseuli', s: f + 10, side: LEFT, form: 'platform' }, { id: '88jeyuk', s: f + 24, side: LEFT, form: 'platform' }, { id: 'london-ball', s: ov + 10, side: LEFT, form: 'board' }, { id: 'happy-table', s: t + 12, side: RIGHT, form: 'busstop' }] } };
  } },
  // ---- 10 -------------------------------------------------------------------------------------------------
  { name: '조양문 관통샷', region: 'hong', gimmick: '성문 한가운데', par: 3, yaw: 90, tip: '성문 한가운데를 지나면 바닥이 공을 밀어 줍니다. 옆길은 느린 자갈밭.', build(b) {
    b.set({ w: 2.3, surf: 'asphalt', wl: .45, wr: .45 }); tee(b, 12); b.straight(18); const z = crossing(b); b.set({ surf: 'stone' }); b.straight(5, { w: 4.8 }); const g = b.s; b.straight(20, { w: 4.8 }); b.straight(5, { w: 2.3 });
    const m = b.s; b.arc(-44, 30); swell(b, 14, 4); b.arc(46, 26); b.straight(8); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), blocks: [block(g + 6, g + 13, .8, 3.5, { kind: 'gatepost', h: 1.9 }), block(g + 6, g + 13, -3.5, -.8, { kind: 'gatepost', h: 1.9 })],
      animals: [cross('car', z, { speed: 4.6, wait: 4 }), animal('cat', m + 9, 0, 1.6, 1.4)],
      hazards: [superB(g + 8, g + 12.5, -.78, .78, 34), hz('sand', g + 6.5, g + 12.5, 3.5, 4.8), hz('sand', g + 6.5, g + 12.5, -4.8, -3.5), hz('ob', m + 18, m + 21, -2.3, -1.2), hz('water', m + 26, m + 29.5, -2.3, -.5)],
      scene: { theme: 'noon', amb: 'city', sides: [{ s0: 0, s1: g - 4, side: 0, kind: 'street' }, { s0: g - 4, s1: g + 24, side: 0, kind: 'heritage' }, { s0: g + 24, s1: 999, side: 0, kind: 'street' }], marks: [{ kind: 'joyangmun', s: g + 9.5, side: 0 }],
        shops: [{ id: 'chowon', s: 16, side: LEFT, form: 'board' }, { id: 'legend-chicken', s: m + 10, side: RIGHT, form: 'busstop' }, { id: 'guseuli', s: m + 26, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 11 -------------------------------------------------------------------------------------------------
  { name: '홍성전통시장', region: 'hong', gimmick: '좌판 슬랄롬', par: 4, yaw: -15, tip: '좌판 사이를 지그재그로. 생선가게 앞은 젖어서 미끄럽습니다.', build(b) {
    b.set({ w: 2.5, surf: 'brick', wl: .5, wr: .5 }); tee(b, 12); b.straight(6); const a = b.s; b.straight(40); b.arc(-74, 9); const c = b.s; b.straight(32); b.arc(74, 9); const d = b.s; swell(b, 12, 4); b.straight(22); const cup = finish(b);
    const st = (s, side, o) => side > 0 ? block(s, s + 2.4, .5, 2.5, { kind: 'stall', h: .8, ...o }) : block(s, s + 2.4, -2.5, -.5, { kind: 'stall', h: .8, ...o });
    return { start: START, cup, cannon: pad(8.3, .95), blocks: [st(a + 5, 1), st(a + 12.5, -1), st(a + 21, 1), st(c + 6, -1), st(c + 14, 1), block(c + 20.5, c + 21, -.9, .9, { kind: 'cushion', cushion: true, e: 1.05 }), st(d + 17, -1)],
      animals: [along('cart', a + 30, 0, 1.6, .9, { axis: 'l' }), animal('cat', a + 17, 0, 1.6, 1.2), animal('cat', c + 10.8, .3, 1.4, 1.5, { phase: 2 }), along('person', d + 14, 0, 1.6, .8, { axis: 'l' })],
      hazards: [hz('slick', a + 23.8, a + 28, -2.5, 2.5), hz('water', c + 1.5, c + 4.6, 0, 2.5), turbo(c + 16.8, c + 19.6, -2.5, -1, 22), hz('mud', d + 13.5 + 7, d + 23.5, .4, 2.5), hz('ob', a + 15, a + 15.8, 1.6, 2.5)],
      scene: { theme: 'day', amb: 'market', sides: [{ s0: 0, s1: 999, side: 0, kind: 'market' }], shops: [{ id: 'guseuli', s: a + 8, side: RIGHT, form: 'banner' }, { id: 'chowon', s: a + 24, side: LEFT, form: 'banner' }, { id: 'gobi', s: c + 12, side: LEFT, form: 'banner' }, { id: '88jeyuk', s: d + 10, side: RIGHT, form: 'banner' }] } };
  } },
  // ---- 12 -------------------------------------------------------------------------------------------------
  { name: '홍주읍성', region: 'hong', gimmick: '성벽 위 길', par: 4, yaw: 20, tip: '성벽 위로 올라갈 힘이 필요합니다. 끝에서 뛰어내리면 연못가 잔디밭.', build(b) {
    b.set({ w: 2.3, surf: 'grass', wl: .45, wr: .45 }); tee(b, 12); boostPad(b, 3, 20); b.slopeTo(9, 5); b.straight(14); b.slopeTo(0, 5); b.set({ surf: 'stone', wl: .7, wr: .7 }); const w1 = b.s; b.straight(20, { w: 1.9 }); b.arc(46, 34); const w2 = b.s; b.straight(10);
    boostPad(b, 3, 20); b.slopeTo(4, 2); b.set({ wl: .45, wr: .45, surf: 'grass' }); b.gap(9, { pitch: -26 }); b.slopeTo(-8, 3, { w: 3 }); b.straight(8); b.slopeTo(0, 5); const g = b.s; b.straight(10, { w: 3 }); b.arc(-50, 22, { w: 2.5 }); const p = b.s; b.straight(16); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, -.95), blocks: [block(w1 + 6, w1 + 7.6, .3, 1.9, { kind: 'crate', h: .7 }), block(p + 2.5, p + 4, -2.5, -.6, { kind: 'flower' })],
      animals: [along('person', w2 + 4, 0, 1.2, .8, { axis: 'l' }), animal('raccoon', g + 8, 0, 2, 1.3), animal('dog', p + 6, 0, 1.5, 1.6)],
      hazards: [hz('wind', w1 + 16, w1 + 24, -1.9, 1.9, { push: [0, 1.8] }), hz('water', g + 2, g + 6, -3, -.4), hz('sand', g + 12, g + 16, .3, 2.6), hz('ob', w2 + 6.5, w2 + 9, -1.9, -1.1)],
      scene: { theme: 'day', amb: 'park', sides: [{ s0: 0, s1: 999, side: 0, kind: 'fort' }], marks: [{ kind: 'fortwall', s0: w1 - 6, s1: w2 + 13 }, { kind: 'pond', s: g + 6, side: RIGHT, d: 12 }, { kind: 'pavilion', s: g + 8, side: RIGHT, d: 12 }],
        shops: [{ id: 'hongseong-best', s: 10, side: LEFT, form: 'banner' }, { id: 'chowon', s: g + 12, side: LEFT, form: 'board' }, { id: 'happy-table', s: p + 2, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 13 -------------------------------------------------------------------------------------------------
  { name: '갈산 시골길', region: 'galsan', gimmick: '울퉁불퉁 농로', par: 4, yaw: 40, tip: '논에 빠지면 공이 멈춥니다. 앞서가는 경운기 옆으로 지나가세요.', build(b) {
    b.set({ w: 2.3, surf: 'dirt', wl: .35, wr: .35 }); tee(b, 12); boostPad(b, 3, 16); swell(b, 14, 5); b.arc(34, 26); const a = b.s; b.straight(28); swell(b, 12, 6); const c = b.s; b.arc(-60, 22); b.set({ surf: 'asphalt' }); const d = b.s; boostPad(b, 3, 18); b.straight(28); b.arc(28, 24); b.set({ surf: 'dirt' }); const e = b.s; b.straight(16); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, .95), blocks: [block(c + 9, c + 11, -.7, .7, { kind: 'straw', h: .8, e: .3 }), block(d + 12, d + 13.4, .5, 2.3, { kind: 'straw', h: .8, e: .3 })],
      animals: [along('tiller', a + 9, .9, 5, .5), animal('pig', d + 8, 0, 1.5, 1.3), animal('chick', e + 4, 0, 1.5, 1.9, { r: .32 }), animal('dog', c + 17, 0, 1.4, 1.6)],
      hazards: [hz('mud', a + 3, a + 8, -2.3, -.6), hz('mud', a + 14, a + 19, -.4, 2.3), hz('water', c + 3, c + 6.5, .4, 2.3), hz('ob', d + 16, d + 19, -2.3, -1.3), turbo(a + 15, a + 18, -2.2, -1, 20)],
      scene: { theme: 'autumn2', amb: 'farm', sides: [{ s0: 0, s1: 999, side: 0, kind: 'field' }], shops: [{ id: 'chowon', s: d + 12, side: LEFT, form: 'building' }, { id: 'london-ball', s: a + 6, side: RIGHT, form: 'board' }, { id: 'legend-chicken', s: e, side: RIGHT, form: 'banner' }, { id: 'gobi', s: 14, side: LEFT, form: 'busstop' }] } };
  } },
  // ---- 14 -------------------------------------------------------------------------------------------------
  { name: '남당항 노을', region: 'sea', gimmick: '바다 건너뛰기', par: 5, yaw: 90, fall: 'water', tip: '배 가운데로 뛰어내리면 다음 점프까지 이어집니다. 굽은 방파제는 안쪽에 난간이 없고 바람이 안쪽으로 붑니다.', build(b) {
    b.set({ w: 2.4, surf: 'stone', wl: .45, wr: .45 }); tee(b, 12); b.straight(8); b.arc(-24, 34); b.straight(6); boostPad(b, 3.5, 28); b.slopeTo(9, 3); b.straight(1.2); b.gap(10, { pitch: -28 }); b.set({ surf: 'deck' }); b.slopeTo(0, 3, { w: 2.8 }); const bt = b.s; b.straight(14); b.straight(3, { w: 2.2 });
    boostPad(b, 3.5, 32); b.slopeTo(9, 3); b.straight(1.2); b.gap(10, { pitch: -28 }); b.set({ surf: 'stone' }); b.slopeTo(0, 4, { w: 2.6 }); const br = b.s; b.straight(8); b.set({ wl: .45, wr: 0 }); b.arc(50, 30, { w: 2.2 }); b.set({ wl: .45, wr: .45 }); const q = b.s; b.straight(32); b.arc(-60, 22); const e = b.s; b.straight(26); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, .95), blocks: [block(bt + 7, bt + 8.6, .7, 2.1, { kind: 'crate', h: .7 }), block(q + 8, q + 9.6, .4, 2.2, { kind: 'tetra', h: .9 }), block(q + 17, q + 18.6, -2.2, -.4, { kind: 'tetra', h: .9 }), block(e + 9, e + 10.4, -.8, .8, { kind: 'crate', h: .7 })],
      animals: [animal('gull', bt + 4, 0, 2, 1.4, { city: true, r: .28 }), animal('gull', br + 18, 0, 1.6, 1.3, { city: true, r: .28 }), animal('seal', q + 13, 0, 1.4, 1.2), animal('gull', e + 14, 0, 1.6, 1.7, { city: true, r: .28 })],
      hazards: [hz('slick', q + 3, q + 6.5, -2.2, 2.2), hz('wind', br + 9, br + 19, -2.2, 2.2, { push: [0, 1.5] }), hz('sand', e + 3, e + 7, .2, 2.2), hz('water', e + 12, e + 15, 1.2, 2.2), turbo(q + 19.4, q + 23, -2.2, 0, 22)],
      scene: { theme: 'sunset', amb: 'sea', sides: [{ s0: 0, s1: 14, side: 0, kind: 'port' }, { s0: 14, s1: e, side: 0, kind: 'sea' }, { s0: e, s1: 999, side: LEFT, kind: 'port' }, { s0: e, s1: 999, side: RIGHT, kind: 'sea' }],
        marks: [{ kind: 'boatunder', s: bt + 6 }, { kind: 'lighthouse', s: br + 6, side: RIGHT, d: 7 }, { kind: 'boats', s: q + 12, side: LEFT, d: 9 }, { kind: 'boats', s: bt, side: RIGHT, d: 12 }],
        shops: [{ id: 'guseuli', s: 8, side: LEFT, form: 'banner' }, { id: 'hongseong-best', s: e + 6, side: LEFT, form: 'board' }, { id: '88jeyuk', s: e + 16, side: LEFT, form: 'banner' }] } };
  } },
  // ---- 15 -------------------------------------------------------------------------------------------------
  { name: '응봉 드라이브', region: 'eung', gimmick: '부스터 언덕길', par: 4, yaw: -60, tip: '부스터로 언덕을 연달아 넘으세요. 고갯마루에서 뜨면 착지가 중요합니다.', build(b) {
    b.set({ w: 2.5, surf: 'asphalt', wl: .4, wr: .4 }); tee(b, 12); boostPad(b, 4, 22); b.slopeTo(8, 6); b.straight(6); b.slopeTo(-8, 8); b.straight(6); b.slopeTo(0, 6); b.arc(-42, 32); const a = b.s; boostPad(b, 4, 24); b.straight(11); boostPad(b, 4, 26); b.straight(3);
    b.slopeTo(9, 5); b.straight(2); b.gap(8, { pitch: -26 }); b.slopeTo(0, 5, { w: 3 }); const l = b.s; b.straight(8, { w: 2.6 }); b.arc(54, 28); const m = b.s; swell(b, 22, 6); const p = b.s; b.straight(18); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), blocks: [block(m + 24, m + 26, .3, 2.6, { kind: 'cone', h: .5 }), block(a + 8, a + 9, -2.5, -1.2, { kind: 'cone', h: .5 })],
      animals: [along('tiller', l + 20, -1.1, 6, .45), animal('fox', p + 9, 0, 1.7, 1.6)],
      hazards: [hz('ob', l + 2, l + 6, -3, -1.6), hz('sand', l + 3, l + 6.5, 1, 3), bump(m + 1.5, 2.6, .18), turbo(l + 28, l + 31, .3, 2.6, 24), hz('mud', p + 1, p + 3.6, -2.6, -.6)],
      scene: { theme: 'golden', amb: 'farm', sides: [{ s0: 0, s1: 999, side: 0, kind: 'country' }], shops: [{ id: 'london-ball', s: a + 4, side: LEFT, form: 'bigboard' }, { id: 'london-ball', s: p + 6, side: RIGHT, form: 'building' }, { id: 'guseuli', s: 24, side: RIGHT, form: 'board' }, { id: 'chowon', s: l + 16, side: RIGHT, form: 'busstop' }, { id: 'gobi', s: m + 8, side: LEFT, form: 'board' }] } };
  } },
  // ---- 16 -------------------------------------------------------------------------------------------------
  { name: '예당호 출렁다리', region: 'yesan', gimmick: '흔들리는 다리', par: 4, yaw: 0, fall: 'water', tip: '다리가 좌우로 흔들립니다. 흔들림이 돌아올 때 쳐서 가운데 발판 두 개를 밟으면 다리를 한 번에 건넙니다.', build(b) {
    b.set({ w: 2.3, surf: 'brick', wl: .45, wr: .45 }); tee(b, 12); b.arc(-22, 26); b.slopeTo(4, 4); b.straight(5); b.slopeTo(0, 4); b.set({ surf: 'deck', wl: .22, wr: .22 }); b.straight(3, { w: 1.8 }); const s0 = b.s; b.slopeTo(-4, 12); b.slopeTo(4, 52); b.slopeTo(0, 12); const s1 = b.s;
    b.set({ surf: 'brick', wl: .45, wr: .45 }); b.straight(4, { w: 3.2 }); const p = b.s; b.straight(14); b.arc(56, 20, { w: 2.3 }); const e = b.s; b.slopeTo(-4, 4); b.straight(6); b.slopeTo(0, 4); b.arc(-20, 24); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, .95), bumpers: [bumper(p + 7, 0, .85, { kind: 'plazafountain', h: 1.2, e: .8 })],
      animals: [along('person', s0 + 38, 0, .9, .7, { axis: 'l' }), animal('duck', p + 12, 0, 2.2, 1.4)], blocks: [block(e + 6, e + 8, -2.3, -.5, { kind: 'planter' })],
      hazards: [turbo(s0 + 24, s0 + 27.2, -.5, .5, 22), turbo(s0 + 48, s0 + 51.2, -.5, .5, 22), hz('sway', s0 + 6, s1 - 6, -1.8, 1.8, { amp: 2.2, omega: 1.1 }), turbo(s0 + 1, s0 + 5, -.7, .7, 16), hz('sand', p + 9, p + 12.5, 1, 3.2), hz('water', e + 9.5, e + 13, .5, 2.3)],
      scene: { theme: 'lakenight', amb: 'fountain', sides: [{ s0: 0, s1: s0 - 6, side: 0, kind: 'park' }, { s0: s0 - 6, s1: s1 + 4, side: 0, kind: 'lake' }, { s0: s1 + 4, s1: 999, side: LEFT, kind: 'lake' }, { s0: s1 + 4, s1: 999, side: RIGHT, kind: 'park' }],
        marks: [{ kind: 'susbridge', s0, s1 }, { kind: 'musicfountain', s: s0 + 40, side: LEFT, d: 22 }], shops: [{ id: 'guseuli', s: 12, side: LEFT, form: 'led' }, { id: 'hongseong-best', s: p + 8, side: RIGHT, form: 'led' }, { id: 'london-ball', s: e + 4, side: RIGHT, form: 'truck' }] } };
  } },
  // ---- 17 -------------------------------------------------------------------------------------------------
  { name: '예산의 맛', region: 'yesan', gimmick: '맛집 골목', par: 4, yaw: -30, tip: '돌아가는 솥뚜껑 사이로 타이밍을 맞추고, 수조에서 넘친 물웅덩이를 피하세요.', build(b) {
    b.set({ w: 2.3, surf: 'asphalt', wl: .45, wr: .45 }); tee(b, 12); b.straight(5); b.arc(50, 22); const a = b.s; b.straight(28, { w: 2.6 }); b.arc(-78, 8); b.set({ surf: 'brick' }); const c = b.s; b.straight(4, { w: 3.6 }); const sp = b.s; b.straight(14, { w: 3.6 }); b.straight(4, { w: 2.3 }); b.arc(58, 12); const d = b.s; swell(b, 12, 4); b.straight(24); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.3, -.95), spinners: [spinner(sp + 7, 0, { len: 2.1, arms: 3, omega: 1.25, hub: .5, h: .5 })],
      blocks: [block(a + 6, a + 8.4, -2.6, -.6, { kind: 'stall', h: .8 }), block(a + 15, a + 17.4, .6, 2.6, { kind: 'stall', h: .8 }), block(d + 15, d + 16.4, -.7, .7, { kind: 'table', h: .7 })],
      animals: [along('bike', a + 11.5, 0, 1.7, 1.1, { axis: 'l' }), animal('cat', c + 1.5, 0, 1.6, 1.3), along('person', d + 12.5, 0, 1.5, .8, { axis: 'l' })],
      hazards: [hz('water', a + 2, a + 5, .7, 2.5), hz('slick', a + 9, a + 14, -2.6, 2.6), hz('ob', sp + 5, sp + 9, 2.7, 3.6), turbo(sp + 5.5, sp + 8.5, -3.6, -2.5, 26), hz('sand', d + 17.5, d + 21, .3, 2.3)],
      scene: { theme: 'evening', amb: 'market', sides: [{ s0: 0, s1: a, side: 0, kind: 'street' }, { s0: a, s1: 999, side: 0, kind: 'market' }],
        shops: [{ id: 'guseuli', s: a + 10, side: RIGHT, form: 'building' }, { id: '88jeyuk', s: a + 20, side: LEFT, form: 'banner' }, { id: 'chowon', s: sp + 6, side: LEFT, form: 'led' }, { id: 'legend-chicken', s: d + 8, side: RIGHT, form: 'banner' }] } };
  } },
  // ---- 18 -------------------------------------------------------------------------------------------------
  { name: '다시 열정으로', region: 'naepo', gimmick: '네온 피날레', par: 4, yaw: 160, tip: '네온 고리는 부스터 속도 그대로. 마지막은 다시 스크린 속 컵으로!', build(b) {
    b.set({ w: 2.3, surf: 'asphalt', wl: .45, wr: .45 }); tee(b, 12); b.straight(4); b.arc(34, 26); boostPad(b, 4, 26); b.straight(3, { w: 1.9 }); b.set({ wl: 1.4, wr: 1.4 }); const lp = b.s; b.loop(3, 3); const le = b.s; b.set({ wl: .45, wr: .45 }); b.straight(6, { w: 2.3 }); b.arc(-46, 26); const z = crossing(b);
    const m = lanes(b, 24, 3.5, .3); jump(b, { gap: 8, ramp: 9, boost: 20 }); const l = b.s; b.straight(14); b.arc(36, 24); const p = b.s; b.straight(12); b.set({ surf: 'grass' }); const scr = b.s; b.straight(4); const cup = finish(b);
    return { start: START, cup, cannon: pad(8.2, .95), blocks: [m.wall, block(p + 3, p + 4.4, -2.3, -.5, { kind: 'planter' })],
      animals: [cross('car', z, { speed: 5.4, wait: 3.6 }), along('bike', m.a + 14, -1.7, 6, .6), animal('cat', l + 6, 0, 1.6, 1.4)],
      hazards: [turbo(le + .2, le + 8.5, -2.3, 2.3, 3.5), turbo(m.a + 4, m.a + 8, .6, 3.5, 24), hz('ob', m.a + 14, m.a + 17, 2.3, 3.5), hz('sand', l + 2, l + 5, .2, 2.3), bump(m.a + 11, 3.5), hz('water', p - 6, p - 3, -2.3, -.7)],
      scene: { theme: 'neon', amb: 'city', interior: { s0: scr, s1: 999, shop: 'hongseong-best', screen: scr, end: true }, sides: [{ s0: 0, s1: scr - 1, side: 0, kind: 'street' }], marks: [{ kind: 'neonloop', s: lp }],
        shops: [{ id: 'hongseong-best', s: scr, side: 0, form: 'gate' }, { id: '88jeyuk', s: 18, side: LEFT, form: 'led' }, { id: 'gobi', s: m.a + 6, side: RIGHT, form: 'led' }, { id: 'legend-chicken', s: m.a + 20, side: LEFT, form: 'board' }, { id: 'happy-table', s: l + 5, side: RIGHT, form: 'busstop' }] } };
  } },
];

const CACHE = new Map();
// k = 0..17 within the city course
export function buildCity(k, opts = {}) {
  const key = k + (opts.noSecret ? 'n' : '') + (opts.noCannon ? 'c' : '') + (opts.noGadgets ? 'g' : ''); if (CACHE.has(key)) return CACHE.get(key);
  const d = CITY_HOLES[k], r = REGIONS[d.region], c = assemble(d, { index: 18 + k, id: 'c' + String(k + 1).padStart(2, '0'), world: { key: 'city', region: d.region, animal: 'cat', ...r }, worldIndex: 6, limit: LIMIT[d.par], secrets: CITY_SECRETS, gadgets: CITY_GADGETS }, opts);
  c.city = true; { const tr = c.track, F = c.floorAt = new Float32Array(tr.n), r = 72; for (let i = 0; i < tr.n; i++) { let m = 1e9; for (let k = Math.max(0, i - r); k <= Math.min(tr.n - 1, i + r); k++) if (tr.P[k * 3 + 1] < m) m = tr.P[k * 3 + 1]; F[i] = m - 1.6; } }
  CACHE.set(key, c); return c;
}
export const cityLimit = k => LIMIT[CITY_HOLES[k].par];
