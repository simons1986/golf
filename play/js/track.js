// Track = ribbon surface sampled every DS metres along a 3D centre line.
// Physics and rendering both read the same samples, so what you see is what the ball rolls on.
export const DS = 0.25;
const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function rotY(v, a) { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; }
function rotAbout(v, axis, a) { // Rodrigues
  const c = Math.cos(a), s = Math.sin(a), k = axis, kd = dot(k, v), kx = cross(k, v);
  return [v[0] * c + kx[0] * s + k[0] * kd * (1 - c), v[1] * c + kx[1] * s + k[1] * kd * (1 - c), v[2] * c + kx[2] * s + k[2] * kd * (1 - c)];
}

export const SURF = {
  // e: bounce restitution, fr: impact friction (landing grip), mu: rolling deceleration (m/s^2)
  grass:   { e: .30, fr: .40, mu: 1.25 },
  wood:    { e: .38, fr: .30, mu: 1.05 },
  stone:   { e: .42, fr: .25, mu: .95 },
  ice:     { e: .35, fr: .04, mu: .34 },
  snow:    { e: .12, fr: .70, mu: 2.1 },
  cloud:   { e: .22, fr: .35, mu: 1.1 },
  metal:   { e: .40, fr: .22, mu: .85 },
  cushion: { e: .05, fr: .95, mu: 2.4 },
  // CITY GOLF (added at the end: the numbers of the older surfaces must not move)
  asphalt: { e: .44, fr: .20, mu: .78 },
  brick:   { e: .42, fr: .26, mu: .98 },
  dirt:    { e: .26, fr: .42, mu: 1.35 },
  deck:    { e: .38, fr: .30, mu: .95 },
};
export const SURF_IDS = Object.keys(SURF);

export class TrackBuilder {
  constructor(start = {}) {
    this.p = start.p ? start.p.slice() : [0, 0, 0];
    this.f = [0, 0, 1]; this.r = [1, 0, 0]; this.u = [0, 1, 0];
    if (start.yaw) this._yaw(start.yaw * D2R);
    this.roll = 0;
    this.samples = [];
    this.prop = { w: 2.0, wl: .5, wr: .5, surf: 'grass', mu: 0, boost: 0, ground: true, cap: 0, tag: 0 };
    this._emit(false);
  }
  get s() { return (this.samples.length - 1) * DS; }
  get index() { return this.samples.length - 1; }
  pitchDeg() { return Math.asin(clamp(this.f[1], -1, 1)) / D2R; }
  set(o) { Object.assign(this.prop, o); return this; }
  _yaw(a) { this.f = rotY(this.f, a); this.r = rotY(this.r, a); this.u = rotY(this.u, a); }
  _pitch(a) { // rotate about right axis, positive = nose up
    const c = Math.cos(a), s = Math.sin(a), f = this.f, u = this.u;
    this.f = [f[0] * c + u[0] * s, f[1] * c + u[1] * s, f[2] * c + u[2] * s];
    this.u = [u[0] * c - f[0] * s, u[1] * c - f[1] * s, u[2] * c - f[2] * s];
  }
  _lyaw(a) { // rotate about local up (used inside loops)
    this.f = rotAbout(this.f, this.u, a); this.r = rotAbout(this.r, this.u, a);
  }
  _orth() { this.f = norm(this.f); this.r = norm(cross(this.u, this.f)); this.u = norm(cross(this.f, this.r)); }
  _emit(link = true) {
    const cr = Math.cos(this.roll), sr = Math.sin(this.roll), r = this.r, u = this.u;
    const re = [r[0] * cr - u[0] * sr, r[1] * cr - u[1] * sr, r[2] * cr - u[2] * sr];
    const ue = [u[0] * cr + r[0] * sr, u[1] * cr + r[1] * sr, u[2] * cr + r[2] * sr];
    this.samples.push({ P: this.p.slice(), T: this.f.slice(), R: re, U: ue, link, ...this.prop });
  }
  // generic advance: rates are totals over the piece
  advance(len, o = {}) {
    const n = Math.max(1, Math.round(len / DS)), saved = { ...this.prop };
    if (o.with) Object.assign(this.prop, o.with);
    const yaw = (o.yaw || 0) * D2R / n, pitch = (o.pitch || 0) * D2R / n, lyaw = (o.lyaw || 0) * D2R / n;
    const r0 = this.roll, r1 = o.roll === undefined ? r0 : o.roll * D2R, w0 = this.prop.w, w1 = o.w === undefined ? w0 : o.w;
    for (let k = 1; k <= n; k++) {
      this._yaw(yaw / 2); this._pitch(pitch / 2); this._lyaw(lyaw / 2);
      this.p[0] += this.f[0] * DS; this.p[1] += this.f[1] * DS; this.p[2] += this.f[2] * DS;
      this._yaw(yaw / 2); this._pitch(pitch / 2); this._lyaw(lyaw / 2);
      this._orth();
      const t = ease(k / n);
      this.roll = mix(r0, r1, t); if (o.w !== undefined) this.prop.w = mix(w0, w1, t);
      this._emit();
    }
    const keepW = this.prop.w;
    this.prop = { ...saved, w: o.w !== undefined ? keepW : saved.w };
    return this;
  }
  straight(len, o) { return this.advance(len, o); }
  turn(deg, len, o = {}) { return this.advance(len, { ...o, yaw: deg }); }
  // bends lean gently into the turn (up to 6°) and level out again, so a rolling ball is carried round instead of running straight into the wall
  arc(deg, radius, o = {}) {
    const len = Math.abs(deg) * D2R * radius;
    if (o.roll !== undefined || this.roll || len < 5 || !this.prop.wl || !this.prop.wr) /* bridges without rails stay flat */ return this.advance(len, { ...o, yaw: deg });
    const e = Math.min(3, len * .3), m = len - 2 * e, bank = (deg > 0 ? 1 : -1) * 6, part = (l, r) => this.advance(l, { ...o, w: o.w === undefined ? undefined : o.w, yaw: deg * l / len, pitch: (o.pitch || 0) * l / len, roll: r });
    part(e, bank); part(m, bank); return part(e, 0);
  }
  // go to absolute pitch (degrees) over len
  slopeTo(deg, len, o = {}) { return this.advance(len, { ...o, pitch: deg - this.pitchDeg() }); }
  bankTo(deg, len, o = {}) { return this.advance(len, { ...o, roll: deg }); }
  // vertical loop: radius R, sideways drift (m) so the exit clears the entry
  loop(R, drift = 2.6, o = {}) {
    const len = 2 * Math.PI * R, shift = drift / (Math.PI * R);
    return this.advance(len, { ...o, pitch: 360, lyaw: shift / D2R });
  }
  // helix: total turn degrees at radius, falling by drop metres (negative = climb), bank toward inside
  helix(deg, radius, drop, bank = 12, o = {}) {
    const len = Math.abs(deg) * D2R * radius, pitch = Math.asin(clamp(-drop / len, -.9, .9)) / D2R;
    const sign = Math.sign(deg) || 1, p0 = this.pitchDeg();
    this.advance(Math.min(3, len * .12), { ...o, yaw: deg * .06, pitch: pitch - p0, roll: bank * sign });
    this.advance(len * .76, { ...o, yaw: deg * .88 });
    this.advance(Math.min(3, len * .12), { ...o, yaw: deg * .06, pitch: -pitch, roll: 0 });
    return this;
  }
  gap(len, o = {}) { return this.advance(len, { ...o, with: { ...(o.with || {}), ground: false } }); }
  // teleport the cursor (used for floating islands reached by portal)
  jumpTo(p, yawDeg) {
    this.p = p.slice(); this.f = [0, 0, 1]; this.r = [1, 0, 0]; this.u = [0, 1, 0]; this.roll = 0;
    if (yawDeg) this._yaw(yawDeg * D2R);
    this._emit(false); this.samples[this.samples.length - 1].cap = 1;
    return this;
  }
  // end the current run with a solid cap
  capEnd() { this.samples[this.samples.length - 1].cap = 1; return this; }
}

export class Track {
  constructor(samples) {
    const n = samples.length; this.n = n; this.samples = samples;
    const F = () => new Float64Array(n);
    this.P = new Float64Array(n * 3); this.T = new Float64Array(n * 3); this.R = new Float64Array(n * 3); this.U = new Float64Array(n * 3);
    this.W = F(); this.WL = F(); this.WR = F(); this.MU = F(); this.BOOST = F(); this.CAP = F();
    this.GROUND = new Uint8Array(n); this.LINK = new Uint8Array(n); this.SURF = new Uint8Array(n); this.TAG = new Uint8Array(n);
    this.segOK = new Uint8Array(n); this.segLen2 = F(); this.runStart = new Uint8Array(n); this.runEnd = new Uint8Array(n);
    samples.forEach((q, i) => {
      for (let k = 0; k < 3; k++) { this.P[i * 3 + k] = q.P[k]; this.T[i * 3 + k] = q.T[k]; this.R[i * 3 + k] = q.R[k]; this.U[i * 3 + k] = q.U[k]; }
      this.W[i] = q.w; this.WL[i] = q.wl; this.WR[i] = q.wr; this.MU[i] = q.mu; this.BOOST[i] = q.boost; this.CAP[i] = q.cap;
      this.GROUND[i] = q.ground ? 1 : 0; this.LINK[i] = q.link ? 1 : 0; this.SURF[i] = Math.max(0, SURF_IDS.indexOf(q.surf)); this.TAG[i] = q.tag;
    });
    for (let i = 0; i < n - 1; i++) {
      const ok = this.GROUND[i] && this.GROUND[i + 1] && this.LINK[i + 1];
      this.segOK[i] = ok ? 1 : 0;
      const dx = this.P[i * 3 + 3] - this.P[i * 3], dy = this.P[i * 3 + 4] - this.P[i * 3 + 1], dz = this.P[i * 3 + 5] - this.P[i * 3 + 2];
      this.segLen2[i] = dx * dx + dy * dy + dz * dz || 1e-9;
    }
    for (let i = 0; i < n - 1; i++) if (this.segOK[i]) {
      this.runStart[i] = (i === 0 || !this.segOK[i - 1]) ? 1 : 0;
      this.runEnd[i] = (i === n - 2 || !this.segOK[i + 1]) ? 1 : 0;
    }
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < n; i++) { minY = Math.min(minY, this.P[i * 3 + 1]); maxY = Math.max(maxY, this.P[i * 3 + 1]); }
    this.minY = minY; this.maxY = maxY; this.length = (n - 1) * DS;
    this._out = {};
  }
  frameAt(s, out = {}) {
    const f = clamp(s / DS, 0, this.n - 1.0001), i = Math.floor(f), t = f - i, a = i * 3, b = a + 3;
    for (const [name, arr] of [['P', this.P], ['T', this.T], ['R', this.R], ['U', this.U]]) {
      const v = out[name] || (out[name] = [0, 0, 0]);
      for (let k = 0; k < 3; k++) v[k] = arr[a + k] + (arr[b + k] - arr[a + k]) * t;
      if (name !== 'P') { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; }
    }
    out.w = mix(this.W[i], this.W[i + 1], t); out.i = i; out.t = t;
    return out;
  }
  // world point on the surface at (s, l)
  surfacePoint(s, l, lift = 0, out = [0, 0, 0]) {
    const q = this.frameAt(s, this._tmp || (this._tmp = {}));
    for (let k = 0; k < 3; k++) out[k] = q.P[k] + q.R[k] * l + q.U[k] * lift;
    return out;
  }
  hasGroundAt(s) { const i = clamp(Math.floor(s / DS), 0, this.n - 2); return !!this.segOK[i]; }
  // Find nearest ground segment. range = segments either side of hint (or Infinity for global search).
  project(px, py, pz, hint, range, out = this._out) {
    const n = this.n, P = this.P, T = this.T, R = this.R, U = this.U;
    let lo = 0, hi = n - 2;
    if (range !== Infinity) { lo = Math.max(0, Math.floor(hint) - range); hi = Math.min(n - 2, Math.floor(hint) + range); }
    let best = Infinity, bi = -1, bt = 0;
    for (let i = lo; i <= hi; i++) {
      if (!this.segOK[i]) continue;
      const a = i * 3, b = a + 3;
      const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
      const tt = ((px - P[a]) * dx + (py - P[a + 1]) * dy + (pz - P[a + 2]) * dz) / this.segLen2[i];
      const t = tt < 0 ? 0 : tt > 1 ? 1 : tt;
      const qx = P[a] + dx * t, qy = P[a + 1] + dy * t, qz = P[a + 2] + dz * t;
      const ex = px - qx, ey = py - qy, ez = pz - qz;
      const ux = U[a] + (U[b] - U[a]) * t, uy = U[a + 1] + (U[b + 1] - U[a + 1]) * t, uz = U[a + 2] + (U[b + 2] - U[a + 2]) * t;
      const rx = R[a] + (R[b] - R[a]) * t, ry = R[a + 1] + (R[b + 1] - R[a + 1]) * t, rz = R[a + 2] + (R[b + 2] - R[a + 2]) * t;
      const h = (ex * ux + ey * uy + ez * uz) / (ux * ux + uy * uy + uz * uz);
      const l = (ex * rx + ey * ry + ez * rz) / (rx * rx + ry * ry + rz * rz);
      const w = this.W[i] + (this.W[i + 1] - this.W[i]) * t;
      const over = Math.max(0, Math.abs(l) - w), segL = Math.sqrt(this.segLen2[i]), al = (tt - t) * segL;
      const cost = al * al + over * over + h * h;
      if (cost < best) { best = cost; bi = i; bt = tt; }
    }
    if (bi < 0) return null;
    const i = bi, a = i * 3, b = a + 3, tt = bt, t = tt < 0 ? 0 : tt > 1 ? 1 : tt;
    const o = out;
    o.i = i; o.t = t; o.s = (i + t) * DS;
    const nrm = (arr, key) => { const v = o[key] || (o[key] = [0, 0, 0]); for (let k = 0; k < 3; k++) v[k] = arr[a + k] + (arr[b + k] - arr[a + k]) * t; const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; };
    nrm(T, 'T'); nrm(R, 'R'); nrm(U, 'U');
    const Pq = o.P || (o.P = [0, 0, 0]);
    for (let k = 0; k < 3; k++) Pq[k] = P[a + k] + (P[b + k] - P[a + k]) * t;
    const d = [px - Pq[0], py - Pq[1], pz - Pq[2]];
    o.l = dot(d, o.R); o.h = dot(d, o.U);
    o.al = (tt - t) * Math.sqrt(this.segLen2[i]);
    o.w = mix(this.W[i], this.W[i + 1], t); o.wl = mix(this.WL[i], this.WL[i + 1], t); o.wr = mix(this.WR[i], this.WR[i + 1], t);
    o.mu = this.MU[i]; o.boost = mix(this.BOOST[i], this.BOOST[i + 1], t); o.surf = this.SURF[i]; o.tag = this.TAG[i];
    o.tt = tt; o.segL = Math.sqrt(this.segLen2[i]);
    o.isStart = !!this.runStart[i]; o.isEnd = !!this.runEnd[i]; o.capLo = this.CAP[i]; o.capHi = this.CAP[i + 1];
    return o;
  }
}
