// Screen-space drag -> world launch direction. Pure maths so it can be unit-tested in Node.
// project(x,y,z) must return {x,y} in screen pixels (or null when behind the camera).
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Tangent frame of the surface under the ball: T (forward-ish), R (right), both orthogonal to U.
export function tangentFrame(U, T) {
  const d = T[0] * U[0] + T[1] * U[1] + T[2] * U[2];
  const t = norm([T[0] - U[0] * d, T[1] - U[1] * d, T[2] - U[2] * d]);
  return { T: t, R: norm(cross(U, t)) };
}

// Direction (unit, in the tangent plane) whose on-screen image points opposite to the drag.
export function aimDirection(project, p, U, T, dragX, dragY) {
  const len = Math.hypot(dragX, dragY); if (!len) return null;
  const { T: t, R: r } = tangentFrame(U, T), e = .01;
  const at = (v, k) => project(p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k);
  const tp = at(t, e), tm = at(t, -e), rp = at(r, e), rm = at(r, -e);
  if (!tp || !tm || !rp || !rm) return null;
  const ax = (tp.x - tm.x) / (2 * e), ay = (tp.y - tm.y) / (2 * e), bx = (rp.x - rm.x) / (2 * e), by = (rp.y - rm.y) / (2 * e);
  const det = ax * by - ay * bx; if (Math.abs(det) < 1e-6) return null;
  const sx = -dragX, sy = -dragY, ct = (sx * by - sy * bx) / det, cr = (ax * sy - ay * sx) / det, m = Math.hypot(ct, cr) || 1;
  const a = ct / m, b = cr / m;
  return { dir: [t[0] * a + r[0] * b, t[1] * a + r[1] * b, t[2] * a + r[2] * b], T: t, R: r };
}

// Pull length (0..1) -> launch speed as a share of the maximum. Gentle at the short end so putts can be measured out,
// still reaching full power at a full pull.
export const powerToSpeed = p => p <= 0 ? 0 : Math.min(1, .03 + .97 * Math.pow(Math.min(1, p), 1.35));
