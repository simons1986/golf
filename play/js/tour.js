// A look around the whole hole before the first shot: out from the tee along the course, round the cup, and back to the tee.
// Only the camera moves here; the clock stands still while introT runs (main.js).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, glide = t => { const a = .3; return t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) ** 2 / (2 * a * (1 - a)) : (t - a / 2) / (1 - a); }, soft = t => t * t * (3 - 2 * t);
const FAST = 62, TURN = 1.75; // the quickest the camera may fly (m/s) and turn (rad/s)
const box = (A, r) => A.map((_, i) => { let x = 0, y = 0, z = 0, n = 0; for (let k = Math.max(0, i - r); k <= Math.min(A.length - 1, i + r); k++) { x += A[k][0]; y += A[k][1]; z += A[k][2]; n++; } return [x / n, y / n, z / n]; });
// home = { pos, look }: where the camera stands when the player aims. The tour begins and ends there.
export function makeTour(course, home, narrow) {
  const tr = course.track, end = course.cup.s, STEP = 1, N = Math.max(8, Math.round(end / STEP)), f = {}, raw = [], up = course.city ? 10.5 : 7.6, back = course.city ? 12 : 9.5;
  for (let i = 0; i <= N; i++) { tr.frameAt(end * i / N, f); raw.push([f.P[0], f.P[1], f.P[2], f.U[1] < .6]); }
  const way = box(box(raw, 7), 4), dir = i => { const a = way[clamp(i - 3, 0, N)], b = way[clamp(i + 4, 0, N)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / L, (b[2] - a[2]) / L]; };
  // the camera hangs behind and above; it keeps clear of every other stretch of track near it (bridges, spirals, loops)
  // a loop is passed at its side, where it can be seen whole
  const by = way.map(() => 0); for (let i = 0; i <= N; i++) if (raw[i][3] && !raw[i - 1]?.[3]) { let j = i; while (j < N && raw[j + 1][3]) j++; const d = dir(Math.max(0, i - 8)), c = way[(i + j) >> 1], free = q => { let m = 99; for (let k = 0; k <= N; k++) if (k < i - 14 || k > j + 14) m = Math.min(m, Math.hypot(raw[k][0] - c[0] - d[1] * q * 19, raw[k][2] - c[2] + d[0] * q * 19)); return m; }, q = free(1) >= free(-1) ? 1 : -1; for (let k = Math.max(0, i - 14); k <= Math.min(N, j + 14); k++) by[k] = q * 19; }
  let cam = way.map((p, i) => { const d = dir(i), c = [p[0] - d[0] * back + d[1] * by[i], p[1] + up, p[2] - d[1] * back - d[0] * by[i]]; for (const q of raw) if (Math.abs(q[0] - c[0]) < 4.5 && Math.abs(q[2] - c[2]) < 4.5) c[1] = Math.max(c[1], q[1] + 4.6); return c; }); cam = box(box(cam, 7), 5);
  const pick = (A, x) => { x = clamp(x, 0, N); const i = Math.min(N - 1, Math.floor(x)), t = x - i, a = A[i], b = A[i + 1]; return [0, 1, 2].map(k => mix(a[k], b[k], t)); };
  const cup = course.cup.pos, last = cam[N], a0 = Math.atan2(last[0] - cup[0], last[2] - cup[2]), R0 = Math.hypot(last[0] - cup[0], last[2] - cup[2]), side = course.index % 2 ? 1 : -1, aim = [cup[0], cup[1] + .5, cup[2]];
  // down to the cup, a swing to one side and back: it ends where it began, so the way home starts without a jump
  const round = t => { const b = Math.sin(Math.PI * t) ** 2, a = a0 + 1.05 * side * Math.sin(2 * Math.PI * t) * .8, q = mix(R0, narrow ? 6.6 : 5.8, b); return [cup[0] + Math.sin(a) * q, mix(last[1], cup[1] + (narrow ? 4.4 : 3.6), b), cup[2] + Math.cos(a) * q]; };
  const out = clamp(2.2 + end / 42, 3.4, 5.8), circ = 2.2, ret = clamp(1.7 + end / 75, 2.6, 4.6), dur = out + circ + ret, k1 = out / dur, k2 = (out + circ) / dur, rise = course.city ? 5 : 3.5;
  const pose = k => {
    if (k < k1) { const t = k / k1, x = mix(soft(t), t, .4) * N, w = soft(clamp(t / .22, 0, 1)), z = soft(clamp((t - .7) / .3, 0, 1)), p = pick(cam, x), l = pick(way, x + 7); return { pos: [0, 1, 2].map(i => mix(home.pos[i], p[i], w)), look: [0, 1, 2].map(i => mix(mix(home.look[i], l[i], w), aim[i], z)) }; }
    if (k < k2) return { pos: round((k - k1) / (k2 - k1)), look: aim };
    // backwards over the course to the tee, a little higher, always looking towards the hole
    const t = clamp((k - k2) / (1 - k2), 0, 1), e = glide(t), p = pick(cam, (1 - e) * N), l = pick(way, (1 - e) * N + 7), w = soft(clamp((e - .55) / .45, 0, 1)), z = soft(clamp(1 - e / .3, 0, 1)); p[1] += rise * Math.sin(Math.PI * e);
    return { pos: [0, 1, 2].map(i => mix(p[i], home.pos[i], w)), look: [0, 1, 2].map(i => mix(mix(l[i], aim[i], z), home.look[i], w)) };
  };
  // the whole flight is worked out first: corners rounded off, then more time given to every part that would move or turn too fast
  const M = 480, even = (A, r) => A.map((v, i) => { const q = Math.min(r, i, M - i); let x = 0, y = 0, z = 0; for (let j = i - q; j <= i + q; j++) { x += A[j][0]; y += A[j][1]; z += A[j][2]; } const m = 2 * q + 1; return [x / m, y / m, z / m]; });
  const S = Array.from({ length: M + 1 }, (_, i) => pose(i / M)), P = even(even(S.map(q => q.pos), 9), 6), L = even(even(S.map(q => q.look), 16), 10), ray = i => { const v = [0, 1, 2].map(k => L[i][k] - P[i][k]), l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  let cost = [], a = ray(0); for (let i = 1; i <= M; i++) { const b = ray(i), turn = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); cost.push(Math.max(dur / M * .8, Math.hypot(...[0, 1, 2].map(k => P[i][k] - P[i - 1][k])) / FAST, turn / TURN)); a = b; }
  for (let n = 0; n < 2; n++) cost = cost.map((_, i) => { let m = 0, c = 0; for (let j = Math.max(0, i - 8); j <= Math.min(M - 1, i + 8); j++) { m += cost[j]; c++; } return Math.max(cost[i], m / c); });
  const T = [0]; for (const c of cost) T.push(T[T.length - 1] + c); const total = T[M];
  return { dur: total, at(k) { const t = clamp(k, 0, 1) * total; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; } const u = (t - T[lo]) / (T[hi] - T[lo]); return { pos: [0, 1, 2].map(j => mix(P[lo][j], P[hi][j], u)), look: [0, 1, 2].map(j => mix(L[lo][j], L[hi][j], u)) }; } };
}
