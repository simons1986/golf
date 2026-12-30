// The journey: places that lie one behind the other along the fairway. After the last one comes the first again.
// Lengths are in units (1 unit = 1 / M metres) and multiples of 16, so that the patterns of the ground go on without a break.
// side 1 = left of the picture, -1 = right. Member shops: every place shows some of them, all eight are seen on a lap
const all = kind => [{ s0: 0, s1: 999, side: 0, kind }], two = (l, r) => [{ s0: 0, s1: 999, side: 1, kind: l }, { s0: 0, s1: 999, side: -1, kind: r }];
export const M = .28, HALF = 3.6;
export const PLACES = [
  { id: 'city', name: '도심 거리', icon: '🏙️', key: 'cityf_day', len: 160, tail: 240, gate: 'twister', scene: { theme: 'day', trees: 'green', sides: all('street') },
    shops: [['hongseong-best', 20, -1, 'building'], ['88jeyuk', 40, 1, 'bigboard'], ['legend-chicken', 66, -1, 'building'], ['gobi', 80, 1, 'led'], ['happy-table', 112, -1, 'building'], ['london-ball', 126, 1, 'bigboard'], ['guseuli', 100, 1, 'busstop'], ['chowon', 146, -1, 'board']] },
  // above the clouds and under the sea: alt = how high the fairway lies there, air = the light that goes with it
  { id: 'sky', name: '구름 위 하늘', icon: '☁️', key: 'cityf_noon', len: 144, alt: 60, gate: 'dive', air: { fog: '#cfe9fb', low: '#e4f4ff', near: 70, far: 240, up: 1 }, scene: { theme: 'noon', sides: all('sea') },
    shops: [['88jeyuk', 34, 1, 'bigboard'], ['happy-table', 66, -1, 'bigboard'], ['legend-chicken', 100, 1, 'bigboard']] },
  { id: 'deep', name: '바닷속', icon: '🐠', key: 'cityf_noon', len: 144, alt: -40, tail: 130, gate: 'whale', lawn: '#f6dfae', grass: '#6fd0a0', air: { fog: '#2a94c9', low: '#2a94c9', near: 14, far: 128, sun: '#c8f4ff', hs: '#a8ecff', hg: '#4f9fb0', sunI: 2.1, hemiI: 2.1, deep: 1 }, scene: { theme: 'noon', sides: all('sea') },
    shops: [['gobi', 30, -1, 'board'], ['guseuli', 58, 1, 'bigboard'], ['chowon', 90, -1, 'bigboard']] },
  { id: 'sea', name: '노을 바다', icon: '🌅', key: 'cityf_sunset', bright: 1.45, sun: 1.15, len: 144, water: 'cityf_sunset', wet: -1, shore: 3.4, scene: { theme: 'sunset', sides: two('port', 'sea'), marks: [{ kind: 'lighthouse', s: 96, side: -1, d: 22 }, { kind: 'boats', s: 38, side: -1, d: 12 }, { kind: 'boats', s: 66, side: -1, d: 24 }] },
    shops: [['guseuli', 22, 1, 'board'], ['88jeyuk', 50, 1, 'bigboard'], ['london-ball', 82, 1, 'building'], ['legend-chicken', 116, 1, 'bigboard']] },
  { id: 'night', name: '밤의 거리', icon: '🌃', key: 'cityf_neon', bright: 1.35, sun: 1.2, len: 144, scene: { theme: 'neon', trees: 'dark', sides: all('street') },
    shops: [['happy-table', 18, 1, 'bigboard'], ['gobi', 34, -1, 'building'], ['hongseong-best', 58, 1, 'led'], ['guseuli', 78, -1, 'building'], ['chowon', 98, 1, 'led'], ['legend-chicken', 124, -1, 'building']] },
  { id: 'lake', name: '호수 공원', icon: '🦆', key: 'cityf_noon', len: 144, water: 'cityf_day', wet: -1, shore: 5, scene: { theme: 'noon', sides: two('park', 'lake'), marks: [{ kind: 'pavilion', s: 58, side: -1, d: 17 }, { kind: 'boats', s: 88, side: -1, d: 19 }] },
    shops: [['chowon', 18, 1, 'board'], ['gobi', 52, 1, 'bigboard'], ['happy-table', 84, 1, 'board'], ['hongseong-best', 116, 1, 'bigboard']] },
  { id: 'field', name: '황금 들판', icon: '🌾', key: 'cityf_autumn2', len: 144, hill: [14, .07, 2.5], scene: { theme: 'autumn2', sides: all('field') },
    shops: [['chowon', 26, 1, 'building'], ['legend-chicken', 44, -1, 'bigboard'], ['guseuli', 74, 1, 'board'], ['88jeyuk', 98, -1, 'building'], ['london-ball', 122, 1, 'bigboard']] },
  { id: 'maple', name: '단풍 산길', icon: '🍁', key: 'cityf_autumn', len: 144, hill: [7, .42, 17], scene: { theme: 'autumn', leaves: 'maple', wood: ['maple', 'maple', 'maple', 'ginkgo', 'pine'], sides: all('country') },
    shops: [['gobi', 20, -1, 'board'], ['guseuli', 48, 1, 'bigboard'], ['happy-table', 78, -1, 'bigboard'], ['hongseong-best', 108, 1, 'board']] },
];
let z0 = 0; for (const p of PLACES) { p.z = z0; z0 += p.len; }
export const LAP = z0;
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// which place lies at z, and how far the light has already turned into that of the next one (over about 250 m)
export function placeAt(z) { const lap = Math.max(0, Math.floor(z / LAP)), r = Math.max(0, z) - lap * LAP; let i = PLACES.length - 1; while (PLACES[i].z > r) i--; const p = PLACES[i]; return { i, next: (i + 1) % PLACES.length, lap, k: p.gate ? 0 : smooth(p.len - 72, p.len - 2, r - p.z) }; }
// the next way to another world after x metres: where it stands, where the ball is set down
const GATES = PLACES.map((p, i) => p.gate && { i, pad: p.gate, z: p.z, at: (p.z + p.len) / M - 16, end: (p.z + p.len) / M + 150 }).filter(Boolean);
export function gateAfter(x) { for (let lap = Math.max(0, Math.floor(x * M / LAP) - 1); ; lap++) for (const g of GATES) { const o = lap * LAP; if (g.end + o / M > x + 1) return { ...g, z: g.z + o, at: g.at + o / M, end: g.end + o / M }; } }
// the share of the ride at which the ball breaks through the clouds or the water
export const CROSS = { twister: .57, dive: .62, whale: .362 };
export const altOf = i => PLACES[i].alt || 0, SURFACE = 16; // height of the water above the sea floor
// how much of the way up or down is done after the share p of the ride. Down: a free fall, braked by the water. Up: a little too high, then down on the fairway
export function climb(pad, p) { if (pad === 'dive') return p < .62 ? .84 * (p / .62) ** 2 : .84 + .16 * (1 - (1 - (p - .62) / .38) ** 2); const o = pad === 'whale' ? 1.26 : 1.1, u = pad === 'whale' ? p : p * p * (1.9 - .9 * p); return u < .7 ? o * (1 - (1 - u / .7) ** 2) : o - (o - 1) * ((u - .7) / .3) ** 2; }
export const LOW = -.34, WATER = -1.15;
// the lie of the land beside the fairway (x across, s along the place); at both ends of a place it is flat, so the places fit together. Behind a gate the land closes with hills
export function land(p, x, s, half) {
  const e = smooth(1, 30, s) * smooth(1, 30, p.len - s), out = Math.abs(x) - half; let h = LOW;
  if (p.alt < 0) return h - .1 + (out > 1 ? .22 * Math.sin(x * .7 + Math.sin(s * .23) * 2) + Math.min(7, Math.max(0, out - 16) * .2) * (.7 + .5 * Math.sin(x * .11 + 2) * Math.cos(s * .07)) : 0) + smooth(10, 90, s - p.len) * 9;
  if (p.tail && s > p.len) return h + smooth(16, 100, s - p.len) * (13 + 5 * Math.sin(x * .05 + 1) + 3 * Math.sin(x * .13));
  if (p.wet && x * p.wet > 0) { const d = out - p.shore - (1 - e) * 70 - 1.1 * Math.sin(s * .11) * e; if (d > 0) h -= Math.min(2.6, d * .42); }
  if (p.hill && out > p.hill[0]) h += Math.min(p.hill[2], (out - p.hill[0]) * p.hill[1]) * (.75 + .5 * Math.sin(x * .09 + 1) * Math.cos(s * .08)) * e;
  return h;
}
