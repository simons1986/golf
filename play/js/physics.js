// Fixed-step ball physics on a ribbon course. Pure JS (no DOM / WebGL) so Node tests can run it.
import { SURF, SURF_IDS, DS } from './track.js';

export const G = 9.81, BALL = .12, CUP_R = .27, V_SINK = 2.05, V_SINK_VORTEX = 3.4, VORTEX_R = 3.0, MAX_POWER = 15.5, DT = 1 / 240;
// cup rim: a ball whose centre is within LIP_ZONE of the hole is pulled toward it (gravity into the hole), so fast balls curve around the edge
export const LIP_ZONE = CUP_R + BALL * .5, LIP_K = 30;
export const sinkLimit = lat => V_SINK * (1 - .35 * (lat / CUP_R) * (lat / CUP_R)); // balls dropping near the edge must be slower
// Zones painted on the course (track coordinates s0..s1, l0..l1). Golf rules:
//   penalty 'ob'    : +1 stroke, replay from the previous spot (stroke and distance)
//   penalty 'drop'  : +1 stroke, drop just before the point where the ball went in (water / lava / ice hole)
//   no penalty      : sand, mud, deep snow (heavy drag), slick (almost no drag), wind / conveyor (push), trampoline (bounce)
export const ZONES = {
  ob:       { name: 'OB', penalty: 'ob' },
  water:    { name: '워터 해저드', penalty: 'drop' },
  lava:     { name: '용암 해저드', penalty: 'drop' },
  icehole:  { name: '얼음 구멍', penalty: 'drop' },
  sand:     { name: '벙커', muK: 3.2 },
  mud:      { name: '진흙', muK: 4.2 },
  snow:     { name: '눈 더미', muK: 3.0 },
  slick:    { name: '미끄럼 구역', muK: .22 },
  wind:     { name: '바람', push: true },
  conveyor: { name: '컨베이어', push: true },
  tramp:    { name: '트램펄린', kick: 7.2 },
  // CITY GOLF: parts of the road that speed the ball up or throw it into the air. lift = upward speed as a share of the speed along the road
  turbo:    { name: '부스터', push: true, fast: true },
  super:    { name: '슈퍼 부스터', push: true, fast: true },
  sway:     { name: '흔들다리', push: true },
  ramp:     { name: '점프대', lift: .5, min: 3 },
  bump:     { name: '과속방지턱', lift: .17, min: 4.2 },
};
// swaying bridge: sideways push that changes with the hole clock, the same for physics and picture
export const swayAt = (z, t) => (z.amp || 1.6) * Math.sin(t * (z.omega || 1.3) + (z.phase || 0));
// Rolling: a solid ball on a slope accelerates at 5/7 of g·sinθ. Resistance = part of the surface value that is always there (ROLL_LO)
// plus a part that grows with speed, so slow balls keep trickling and feel the slope while long shots still stop where they did before.
// Walls: a square hit bounces (E_WALL); a glancing hit barely bounces (E_GLANCE) and only rubs in proportion to how hard it presses,
// so a ball follows a curved wall instead of rattling against it and losing speed at every touch.
const K_ROLL = 5 / 7, E_WALL = .66, E_GLANCE = .12, WALL_RUB = .1, ROLL_LO = .7, ROLL_V = .085;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hyp3 = (a) => Math.hypot(a[0], a[1], a[2]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeSim(course) {
  const sim = { p: [0, 0, 0], v: [0, 0, 0], hint: 0, grounded: true, U: [0, 1, 0], T: [0, 0, 1], clock: 0, phase: 'ready', since: 0, air: 0,
    usedCannon: false, zone: null, sprung: false, stuck: 0, restP: [0, 0, 0], hold: 0, gad: null, gadUsed: 0, crumbs: [], crumbT: 0, portalCd: 0, outside: 0, lastSurf: 0, mu: 1.25, boostNow: 0, inBoost: false, s: 0, l: 0, safe: { p: [0, 0, 0], hint: 0 }, course, flight: false, rot: 0, lastWall: -9, lastLand: -9 };
  placeBall(sim, course.start.s, course.start.l);
  return sim;
}
export function placeBall(sim, s, l) {
  const tr = sim.course.track, q = tr.frameAt(s);
  for (let k = 0; k < 3; k++) sim.p[k] = q.P[k] + q.R[k] * l + q.U[k] * BALL;
  sim.v = [0, 0, 0]; sim.hint = s / DS; sim.grounded = true; sim.U = q.U.slice(); sim.T = q.T.slice(); sim.phase = 'ready'; sim.flight = false;
  sim.safe = { p: sim.p.slice(), hint: sim.hint }; sim.air = 0; sim.outside = 0;
}
export function restoreSafe(sim, spot) {
  const sp = spot || sim.safe; sim.p = sp.p.slice(); sim.v = [0, 0, 0]; sim.hint = sp.hint; sim.zone = null; sim.stuck = 0; sim.crumbs.length = 0; sim.phase = 'ready'; sim.grounded = true; sim.flight = false; sim.air = 0; sim.outside = 0; sim.hold = 0; sim.gad = null;
  const q = sim.course.track.project(sim.p[0], sim.p[1], sim.p[2], sim.hint, 20);
  if (q) { sim.U = q.U.slice(); sim.T = q.T.slice(); }
}
export function launch(sim, vel) {
  sim.v = vel.slice(); sim.phase = 'rolling'; sim.since = 0; sim.air = 0; sim.usedCannon = false; sim.flight = false; sim.stuck = 0; sim.crumbs.length = 0; sim.sprung = false; sim.hold = 0; sim.gad = null; sim.gadUsed = 0; sim.thrown = false; sim.restP = [1e9, 0, 0];
  sim.safe = { p: sim.p.slice(), hint: sim.hint }; sim.portalCd = 0;
}

// --- moving obstacles (functions of the hole clock, so renderer and physics agree) ---
export function animalState(course, a, t, out = {}) {
  let ph = a.phase + t * a.speed, o = Math.sin(ph) * a.amp, d = Math.cos(ph) * a.amp * a.speed;
  if (a.path === 'cross') { // one way across the course at constant speed (m/s), then a pause out of sight: traffic that waits at the lights
    const run = 2 * a.amp, u = (((t * a.speed + a.phase) % (run + a.wait * a.speed)) + run + a.wait * a.speed) % (run + a.wait * a.speed), sg = a.dir < 0 ? -1 : 1; o = sg * (Math.min(u, run) - a.amp); d = u < run ? sg * a.speed : 0; out.parked = u >= run;
  }
  const s = a.axis === 's' ? a.s + o : a.s, l = a.axis === 's' ? a.l : a.l + o;
  const q = course.track.frameAt(s, out._q || (out._q = {}));
  const lift = a.lift ?? a.r * .9;
  out.pos = [q.P[0] + q.R[0] * l + q.U[0] * lift, q.P[1] + q.R[1] * l + q.U[1] * lift, q.P[2] + q.R[2] * l + q.U[2] * lift];
  const along = a.axis === 's' ? q.T : q.R;
  out.vel = [along[0] * d, along[1] * d, along[2] * d];
  out.dir = d >= 0 ? 1 : -1; out.s = s; out.l = l; out.q = q;
  return out;
}
// Gadgets (pig, frying pan, toilet …): the ball rolls in, is held for a moment, then thrown along a fixed arc.
// Where it entered (left/right of the centre) and how fast bends the throw a little, so the same gadget never gives the same result twice.
export const GAD_HOLD = { pig: .75, pan: .5, toilet: .95, hippo: 1.0, pants: .7, plunger: .65 };
export function gadgetThrow(g, lat, spd) {
  const L = g.launch, sx = clamp(lat / g.rad, -1, 1), sv = clamp((spd - 6) / 7, -1, 1), f = 1 + sv * g.kv, h = Math.hypot(L[0], L[2]), a = sx * g.kl, c = Math.cos(a), s = Math.sin(a);
  return h > 0 ? [(L[0] * c + L[2] * s) * f, L[1] * f, (L[2] * c - L[0] * s) * f] : L.slice();
}
export function spinnerAngle(sp, t) { return sp.a0 + sp.omega * t; }

const _q = {}, _a = {};
export function step(sim, dt = DT) {
  const course = sim.course, tr = course.track, ev = [];
  sim.clock += dt;
  if (sim.phase !== 'rolling') return ev;
  const p = sim.p, v = sim.v;
  sim.since += dt;
  if (sim.hold > 0) { // inside a gadget: nothing else acts on the ball
    sim.hold -= dt; if (sim.hold > 0) return ev;
    const g = sim.gad; sim.hold = 0; v[0] = sim.throwV[0]; v[1] = sim.throwV[1]; v[2] = sim.throwV[2]; for (let k = 0; k < 3; k++) p[k] = g.pos[k] + g.U[k] * (BALL + .25);
    sim.grounded = false; sim.air = 0; sim.flight = true; sim.thrown = true; ev.push('gadgetFire'); return ev;
  }
  const old = p.slice();
  // ---- forces
  if (sim.grounded) {
    const U = sim.U, gn = -G * U[1]; // g . U ; ground reaction removes it, tangential part scaled for a rolling ball
    const gt = [0 - gn * U[0], -G - gn * U[1], 0 - gn * U[2]];
    v[0] += (gt[0] * K_ROLL + gn * U[0]) * dt; v[1] += (gt[1] * K_ROLL + gn * U[1]) * dt; v[2] += (gt[2] * K_ROLL + gn * U[2]) * dt;
    const vn = dot(v, U), vt = [v[0] - vn * U[0], v[1] - vn * U[1], v[2] - vn * U[2]], sp = hyp3(vt);
    const zn = sim.zone, zd = zn ? ZONES[zn.kind] : null, mu = sim.mu * (zd && zd.muK ? zd.muK : 1);
    // boosters, wind, belts, the swaying bridge. The friction below rebuilds the speed from what it was before this push, so the push is lost. On the first 18 holes it stays that way (their records were made like this); in the city it is added after the friction
    const shove = () => { const T = sim.T, Rr = sim.R || [1, 0, 0], a = zn.kind === 'sway' ? [0, swayAt(zn, sim.clock) * clamp((sp - .6) / 1.4, 0, 1)] : zn.push || [0, 0]; /* a ball that has almost stopped lies still on the bridge */ v[0] += (T[0] * a[0] + Rr[0] * a[1]) * dt; v[1] += (T[1] * a[0] + Rr[1] * a[1]) * dt; v[2] += (T[2] * a[0] + Rr[2] * a[1]) * dt; }; if (zd && zd.push && !sim.course.city) shove();
    if (sp > 1e-6) {
      const dec = (mu * ROLL_LO + ROLL_V * sp * Math.min(1.6, .4 + .6 * mu)) * dt;
      const k = Math.max(0, sp - dec) / sp;
      v[0] = vt[0] * k + vn * U[0]; v[1] = vt[1] * k + vn * U[1]; v[2] = vt[2] * k + vn * U[2];
    }
    const pushed = zd && zd.push && !(zn.kind === 'sway' && sp < .6); if (pushed && sim.course.city) shove();
    // at rest = slow on ground too flat to roll by itself, or no real movement for half a second (against a wall, in a dip, held by wind)
    const rp = sim.restP; if (sp > .5 || Math.abs(p[0] - rp[0]) + Math.abs(p[1] - rp[1]) + Math.abs(p[2] - rp[2]) > .035) { rp[0] = p[0]; rp[1] = p[1]; rp[2] = p[2]; sim.stuck = 0; } else sim.stuck += dt;
    if (((sp < .07 && !pushed && hyp3(gt) * K_ROLL < mu * ROLL_LO * 1.05 && sim.boostNow <= 0) || sim.stuck > (sim.touch ? .35 : .9)) && !sim.inLip) { // comes to rest
      v[0] = v[1] = v[2] = 0; sim.phase = 'ready'; sim.grounded = true; sim.flight = false; sim.safe = { p: p.slice(), hint: sim.hint };
      ev.push('stop'); return ev;
    }
    if (sim.boostNow > 0) { const T = sim.T; v[0] += T[0] * sim.boostNow * dt; v[1] += T[1] * sim.boostNow * dt; v[2] += T[2] * sim.boostNow * dt; }
  } else {
    v[1] -= G * dt; sim.air += dt;
  }
  p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;

  // ---- surface contact
  sim.touch = false;
  const q = tr.project(p[0], p[1], p[2], sim.hint, sim.grounded ? 16 : Infinity, _q);
  let contact = false, nearGround = false;
  sim.boostNow = 0;
  if (q) {
    const side = q.l < 0 ? -1 : 1, wallH = side < 0 ? q.wl : q.wr, aL = Math.abs(q.l);
    // end caps (solid wall across the track) and cliff faces (bare slab end of a gap)
    if (q.h > -.5 && aL <= q.w + .1) {
      const T = q.T;
      if (q.isEnd && q.capHi) {
        const dEnd = (1 - q.tt) * q.segL;
        if (dEnd < BALL && q.h < .6 + BALL * .6) {
          const d = BALL - dEnd; sim.touch = true; p[0] -= T[0] * d; p[1] -= T[1] * d; p[2] -= T[2] * d;
          const vn = dot(v, T); if (vn > 0) { const k = (1 + .45) * vn; v[0] -= k * T[0]; v[1] -= k * T[1]; v[2] -= k * T[2]; if (vn > 1.5) ev.push('wall'); }
        }
      } else if (q.isStart && q.capLo) {
        const dS = q.tt * q.segL;
        if (dS < BALL && q.h < .6 + BALL * .6) {
          const d = BALL - dS; p[0] += T[0] * d; p[1] += T[1] * d; p[2] += T[2] * d;
          const vn = -dot(v, T); if (vn > 0) { const k = (1 + .45) * vn; v[0] += k * T[0]; v[1] += k * T[1]; v[2] += k * T[2]; if (vn > 1.5) ev.push('wall'); }
        }
      } else if ((q.isEnd && q.tt > 1) || (q.isStart && q.tt < 0)) {
        const ad = Math.abs(q.al), nrm = q.al > 0 ? 1 : -1;
        if (q.h < BALL * .4 && ad < BALL && ad > 0) {
          p[0] += T[0] * nrm * (BALL - ad); p[1] += T[1] * nrm * (BALL - ad); p[2] += T[2] * nrm * (BALL - ad);
          const vn = (v[0] * T[0] + v[1] * T[1] + v[2] * T[2]) * nrm;
          if (vn < 0) { const k = (1 + .35) * vn; v[0] -= k * T[0] * nrm; v[1] -= k * T[1] * nrm; v[2] -= k * T[2] * nrm; if (-vn > 1.5) ev.push('wall'); }
        }
      }
    }
    // side walls
    const lim = q.w - BALL;
    if (wallH > 0 && aL > lim && q.h < wallH + BALL * .6 && q.h > -.45) {
      const R = q.R, over = aL - lim; sim.touch = true;
      p[0] -= R[0] * side * over; p[1] -= R[1] * side * over; p[2] -= R[2] * side * over;
      const vn = (v[0] * R[0] + v[1] * R[1] + v[2] * R[2]) * side;
      if (vn > 0) {
        const tot = hyp3(v), gl = clamp((vn / (tot || 1) - .12) / .38, 0, 1), k = (1 + E_GLANCE + (E_WALL - E_GLANCE) * gl * gl * (3 - 2 * gl)) * vn;
        v[0] -= k * R[0] * side; v[1] -= k * R[1] * side; v[2] -= k * R[2] * side;
        const tv = hyp3(v); if (tv > .01) { const m = Math.max(0, tv - WALL_RUB * k) / tv; v[0] *= m; v[1] *= m; v[2] *= m; }
        if (vn > 1.2) ev.push('wall');
      }
      q.l = side * lim;
    }
    // support
    const aL2 = Math.abs(q.l), edgeOK = aL2 <= q.w + .02;
    if (edgeOK && q.h > -.45 && q.h <= BALL + .001 && Math.abs(q.al) < .001) {
      if (q.h < BALL) { const d = BALL - q.h; p[0] += q.U[0] * d; p[1] += q.U[1] * d; p[2] += q.U[2] * d; }
      const vn = dot(v, q.U);
      const sf = SURF[SURF_IDS[q.surf]] || SURF.grass;
      if (vn < 0) {
        if (-vn > 1.1) {
          const e = sf.e, k = (1 + e) * vn;
          v[0] -= k * q.U[0]; v[1] -= k * q.U[1]; v[2] -= k * q.U[2];
          const vn2 = dot(v, q.U), vt = [v[0] - vn2 * q.U[0], v[1] - vn2 * q.U[1], v[2] - vn2 * q.U[2]], sp = hyp3(vt);
          if (sp > 1e-6) { const dv = Math.min(sp, sf.fr * (1 + e) * -vn), kk = (sp - dv) / sp; v[0] = vt[0] * kk + vn2 * q.U[0]; v[1] = vt[1] * kk + vn2 * q.U[1]; v[2] = vt[2] * kk + vn2 * q.U[2]; }
          if (-vn > 2.2 && sim.clock - sim.lastLand > .12) { ev.push('land'); sim.lastLand = sim.clock; sim.landSpeed = -vn; }
        } else { v[0] -= vn * q.U[0]; v[1] -= vn * q.U[1]; v[2] -= vn * q.U[2]; }
      }
      contact = true;
    }
    nearGround = edgeOK && q.h <= BALL + .03 && q.h > -.45 && Math.abs(q.al) < .01;
    sim.grounded = nearGround;
    if (nearGround) {
      sim.U = q.U.slice(); sim.T = q.T.slice(); sim.hint = q.i + q.t; sim.air = 0; sim.lastSurf = q.surf;
      sim.mu = q.mu > 0 ? q.mu : (SURF[SURF_IDS[q.surf]] || SURF.grass).mu;
      sim.boostNow = q.boost; if (q.boost > 0.5 && !sim.inBoost) { ev.push('boost'); } sim.inBoost = q.boost > 0.5;
      sim.s = q.s; sim.l = q.l; sim.tag = q.tag; sim.surfName = SURF_IDS[q.surf]; sim.R = q.R.slice();
    } else { sim.inBoost = false; sim.s = q.s; sim.l = q.l; }
    sim.hint = clamp(q.i + q.t, 0, tr.n - 1);
  }
  sim.mu = sim.mu || 1.2;

  // ---- bumpers / animals / spinners
  const clk = sim.clock;
  for (const b of course.bumpers) {
    const f = tr.frameAt(b.s, _a), c = [f.P[0] + f.R[0] * b.l + f.U[0] * 0, f.P[1] + f.R[1] * b.l + f.U[1] * 0, f.P[2] + f.R[2] * b.l + f.U[2] * 0];
    const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], hh = dot(d, f.U), pl = [d[0] - hh * f.U[0], d[1] - hh * f.U[1], d[2] - hh * f.U[2]], dist = hyp3(pl), rr = b.r + BALL;
    if (hh < (b.h || .8) + BALL && hh > -.4 && dist < rr && dist > 1e-6) {
      const n = [pl[0] / dist, pl[1] / dist, pl[2] / dist];
      p[0] += n[0] * (rr - dist); p[1] += n[1] * (rr - dist); p[2] += n[2] * (rr - dist);
      const vn = dot(v, n);
      if (vn < 0) { const e = b.e ?? .9, k = (1 + e) * vn; v[0] -= k * n[0]; v[1] -= k * n[1]; v[2] -= k * n[2]; if (-vn > .8) { ev.push('bumper'); sim.hitBumper = b; } }
    }
  }
  for (const a of course.animals) {
    const st = animalState(course, a, clk, _a), d = [p[0] - st.pos[0], p[1] - st.pos[1], p[2] - st.pos[2]];
    if (a.len) { const ax = a.axis === 's' ? st.q.T : st.q.R, k = clamp(dot(d, ax), -a.len, a.len); d[0] -= ax[0] * k; d[1] -= ax[1] * k; d[2] -= ax[2] * k; } // vehicles are long: a capsule, half length len
    const dist = hyp3(d), rr = a.r + BALL;
    if (dist < rr && dist > 1e-6) {
      const n = [d[0] / dist, d[1] / dist, d[2] / dist];
      p[0] += n[0] * (rr - dist); p[1] += n[1] * (rr - dist); p[2] += n[2] * (rr - dist);
      const vr = [v[0] - st.vel[0], v[1] - st.vel[1], v[2] - st.vel[2]], vn = dot(vr, n);
      if (vn < 0) { const k = (1 + .85) * vn; v[0] -= k * n[0]; v[1] -= k * n[1]; v[2] -= k * n[2]; ev.push('animal'); sim.hitAnimal = a; }
    }
  }
  // walls standing on the course (medians, stalls, gate posts, cushion walls): boxes in track coordinates
  if (course.blocks) for (const b of course.blocks) {
    if (!q || sim.s < b.s0 - 1 || sim.s > b.s1 + 1 || q.h > b.h + BALL || q.h < -.4) continue;
    const s1 = q.s, l1 = q.l, cs = clamp(s1, b.s0, b.s1), cl = clamp(l1, b.l0, b.l1); let ds = s1 - cs, dl = l1 - cl, dist = Math.hypot(ds, dl), push;
    if (dist >= BALL) continue;
    if (!sim.grounded && !b.top && b.h < 6) { // coming down on the roof: bounce there, and slide off along the road so that it never stays up
      const vu = dot(v, q.U), dh = b.h + BALL - q.h; if (vu < .5 && dh < Math.max(.16, -vu * dt * 2.5)) {
        const k = -vu * 1.42, g = (s1 > (b.s0 + b.s1) / 2 ? 1 : -1) * (Math.hypot(...v) < 2.5 ? 4 : 0) * dt; for (let i = 0; i < 3; i++) { p[i] += q.U[i] * Math.max(0, dh); v[i] += q.U[i] * Math.max(0, k) + q.T[i] * g; }
        if (-vu > 1.2) ev.push('wall'); sim.touch = true; continue; } }
    if (dist > 1e-6) { ds /= dist; dl /= dist; push = BALL - dist; }
    else { const room = q.w - BALL * 2, e = [s1 - b.s0, b.s1 - s1, b.l0 > -room ? l1 - b.l0 : 99, b.l1 < room ? b.l1 - l1 : 99], m = Math.min(...e), k = e.indexOf(m); ds = k === 0 ? -1 : k === 1 ? 1 : 0; dl = k === 2 ? -1 : k === 3 ? 1 : 0; push = m + BALL; } // inside: out by the nearest side
    if (b.top && !sim.grounded && q.h > b.h - .12) continue;
    const n = [0, 1, 2].map(k => q.T[k] * ds + q.R[k] * dl); sim.touch = true;
    p[0] += n[0] * push; p[1] += n[1] * push; p[2] += n[2] * push; const vn = dot(v, n);
    if (vn < 0) { const k = (1 + (b.e ?? .66)) * vn; v[0] -= k * n[0]; v[1] -= k * n[1]; v[2] -= k * n[2]; if (-vn > 1.2) { ev.push(b.cushion ? 'bumper' : 'wall'); if (b.cushion) sim.hitBumper = b; } }
  }
  for (const sp of course.spinners) {
    const f = tr.frameAt(sp.s, _a), C = [f.P[0] + f.R[0] * sp.l, f.P[1] + f.R[1] * sp.l, f.P[2] + f.R[2] * sp.l];
    const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], xu = dot(d, f.U);
    if (xu > sp.h + BALL || xu < -.4) continue;
    const xT = dot(d, f.T), xR = dot(d, f.R), th0 = spinnerAngle(sp, clk);
    // hub
    const dh = Math.hypot(xT, xR);
    for (let k = 0; k < sp.arms; k++) {
      const th = th0 + k * Math.PI * 2 / sp.arms, dT = Math.cos(th), dR = Math.sin(th);
      const tpar = clamp(xT * dT + xR * dR, 0, sp.len), cT = dT * tpar, cR = dR * tpar, ex = xT - cT, er = xR - cR, dist = Math.hypot(ex, er), rr = sp.thick + BALL;
      if (dist < rr && dist > 1e-6) {
        const nT = ex / dist, nR = er / dist, push = rr - dist;
        const n = [f.T[0] * nT + f.R[0] * nR, f.T[1] * nT + f.R[1] * nR, f.T[2] * nT + f.R[2] * nR];
        p[0] += n[0] * push; p[1] += n[1] * push; p[2] += n[2] * push;
        const bv = sp.omega * tpar, vb = [(-Math.sin(th) * f.T[0] + Math.cos(th) * f.R[0]) * bv, (-Math.sin(th) * f.T[1] + Math.cos(th) * f.R[1]) * bv, (-Math.sin(th) * f.T[2] + Math.cos(th) * f.R[2]) * bv];
        const vr = [v[0] - vb[0], v[1] - vb[1], v[2] - vb[2]], vn = dot(vr, n);
        if (vn < 0) { const kk = (1 + .6) * vn; v[0] -= kk * n[0]; v[1] -= kk * n[1]; v[2] -= kk * n[2]; ev.push('spinner'); }
      }
    }
    if (dh < sp.hub + BALL && dh > 1e-6) {
      const nT = xT / dh, nR = xR / dh, n = [f.T[0] * nT + f.R[0] * nR, f.T[1] * nT + f.R[1] * nR, f.T[2] * nT + f.R[2] * nR];
      const push = sp.hub + BALL - dh; p[0] += n[0] * push; p[1] += n[1] * push; p[2] += n[2] * push;
      const vn = dot(v, n); if (vn < 0) { v[0] -= 1.6 * vn * n[0]; v[1] -= 1.6 * vn * n[1]; v[2] -= 1.6 * vn * n[2]; }
    }
  }

  // ---- hazard zones
  if (course.hazards && course.hazards.length) {
    let zone = null;
    if (sim.grounded) for (const h of course.hazards) if (sim.s >= h.s0 && sim.s <= h.s1 && sim.l >= h.l0 && sim.l <= h.l1) { zone = h; break; }
    const def = zone ? ZONES[zone.kind] : null;
    if (def && def.penalty) {
      // where to play from. OB: the previous spot (stroke and distance).
      // Water, lava, ice hole: lateral relief — beside the hazard on its open side, level with where the ball went in and never nearer the hole.
      // A hazard that spans the whole course gives a drop straight back, just in front of it.
      let drop = sim.safe;
      if (def.penalty === 'drop') {
        const tr = course.track, f = tr.frameAt(clamp(sim.s, zone.s0, zone.s1), {}), w = f.w - .22, roomL = zone.l0 - (-w), roomR = w - zone.l1;
        let sd, ld;
        if (Math.max(roomL, roomR) >= .55) { const left = roomL >= .55 && (roomR < .55 || sim.l - zone.l0 < zone.l1 - sim.l); ld = left ? Math.max(-w, zone.l0 - .45) : Math.min(w, zone.l1 + .45); sd = Math.max(zone.s0 - .3, sim.s - .2); }
        else { sd = zone.s0 - .9; ld = sim.l; }
        const g = tr.frameAt(sd, {}), lw = Math.max(0, g.w - .22); ld = clamp(ld, -lw, lw);
        drop = { p: [g.P[0] + g.R[0] * ld + g.U[0] * BALL, g.P[1] + g.R[1] * ld + g.U[1] * BALL, g.P[2] + g.R[2] * ld + g.U[2] * BALL], hint: sd / DS };
      }
      sim.penalty = { kind: zone.kind, mode: def.penalty, drop: { p: drop.p.slice(), hint: drop.hint }, at: p.slice() };
      sim.phase = 'penalty'; sim.zone = null; ev.push('hazard'); return ev;
    }
    if (zone !== sim.zone) { sim.zone = zone; if (zone) { sim.zoneEnter = zone; ev.push('zone'); } else sim.sprung = false; }
    if (def && def.kick && !sim.sprung && sim.grounded) { const U = sim.U, k = zone.kick || def.kick; v[0] += U[0] * k; v[1] += U[1] * k; v[2] += U[2] * k; p[0] += U[0] * .04; p[1] += U[1] * .04; p[2] += U[2] * .04; sim.grounded = false; sim.sprung = true; sim.zone = null; ev.push('spring'); }
    if (!zone && sim.grounded) sim.liftZ = null;
    if (def && def.lift && sim.liftZ !== zone && sim.grounded) { // ramp / speed bump: the faster the ball, the higher it goes; a slow ball just rolls over
      const T = sim.T, U = sim.U, vf = v[0] * T[0] + v[1] * T[1] + v[2] * T[2]; sim.liftZ = zone;
      if (Math.abs(vf) > (zone.min ?? def.min)) { const k = Math.abs(vf) * (zone.lift ?? def.lift); v[0] += U[0] * k; v[1] += U[1] * k; v[2] += U[2] * k; p[0] += U[0] * .04; p[1] += U[1] * .04; p[2] += U[2] * .04; sim.grounded = false; sim.zone = null; ev.push(zone.kind === 'ramp' ? 'ramp' : 'bump'); }
    }
    if (sim.grounded) { sim.crumbT += dt; if (sim.crumbT > .03) { sim.crumbT = 0; sim.crumbs.push({ p: p.slice(), hint: sim.hint }); if (sim.crumbs.length > 40) sim.crumbs.shift(); } }
  } else if (sim.grounded) { sim.crumbT += dt; if (sim.crumbT > .03) { sim.crumbT = 0; sim.crumbs.push({ p: p.slice(), hint: sim.hint }); if (sim.crumbs.length > 40) sim.crumbs.shift(); } }

  // ---- gadgets: each one catches the ball at most once per shot
  if (sim.grounded && course.gadgets) for (let i = 0; i < course.gadgets.length; i++) {
    const g = course.gadgets[i]; if (sim.gadUsed & (1 << i)) continue;
    const e0 = p[0] - g.pos[0], e1 = p[1] - g.pos[1], e2 = p[2] - g.pos[2], hh = e0 * g.U[0] + e1 * g.U[1] + e2 * g.U[2]; if (hh > .5 || hh < -.4 || e0 * e0 + e1 * e1 + e2 * e2 - hh * hh > g.rad * g.rad) continue;
    if (sim.since < .02) { sim.gadUsed |= 1 << i; continue; } // the shot was played from on top of it
    const spd = hyp3(v); if (spd < .8) continue;
    // sideways offset of the ball's line from the centre (not of the point where it crossed the edge)
    const t0 = v[0] / spd, t1 = v[1] / spd, t2 = v[2] / spd, U = g.U, lat = e0 * (U[1] * t2 - U[2] * t1) + e1 * (U[2] * t0 - U[0] * t2) + e2 * (U[0] * t1 - U[1] * t0);
    sim.gadUsed |= 1 << i; sim.gad = g; sim.hold = GAD_HOLD[g.kind] || .6; sim.throwV = gadgetThrow(g, lat, spd); sim.zone = null; sim.boostNow = 0; sim.inBoost = false;
    for (let k = 0; k < 3; k++) { p[k] = g.pos[k] + g.U[k] * BALL; v[k] = 0; } ev.push('gadgetIn'); return ev;
  }

  // ---- portals & secret cannon
  if (sim.portalCd > 0) sim.portalCd -= dt;
  for (const pt of course.portals) {
    const c = pt.inPos;
    if (sim.portalCd <= 0 && Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < pt.rad) {
      const f = tr.frameAt(pt.in.s, _a), vt = dot(v, f.T), vr = dot(v, f.R), vu = dot(v, f.U);
      const g = tr.frameAt(pt.out.s, _a), spd = Math.max(hyp3(v), pt.minSpeed || 3.2);
      const nv = [g.T[0] * Math.max(vt, spd * .8) + g.R[0] * vr * .5, g.T[1] * Math.max(vt, spd * .8) + g.R[1] * vr * .5, g.T[2] * Math.max(vt, spd * .8) + g.R[2] * vr * .5];
      for (let k = 0; k < 3; k++) { p[k] = pt.outPos[k]; v[k] = nv[k]; }
      sim.hint = pt.out.s / DS; sim.portalCd = .8; sim.grounded = false; sim.air = 0; ev.push('portal'); sim.lastPortal = pt;
      break;
    }
  }
  const cn = course.cannon;
  if (cn && !sim.usedCannon && sim.grounded) {
    const dd = [p[0] - cn.pos[0], p[1] - cn.pos[1], p[2] - cn.pos[2]], hh = dot(dd, cn.U), pl = hyp3([dd[0] - hh * cn.U[0], dd[1] - hh * cn.U[1], dd[2] - hh * cn.U[2]]);
    const sp = hyp3(v);
    if (pl < cn.rad && sp >= cn.vmin && sp <= cn.vmax && dot(v, cn.T) > .6 * sp) {
      v[0] = cn.launch[0]; v[1] = cn.launch[1]; v[2] = cn.launch[2]; sim.usedCannon = true; sim.grounded = false; sim.flight = true; sim.air = 0; ev.push('secret');
    }
  }

  // ---- hole-in-one target: a ball that arrived through the hidden cannon is drawn gently into the cup
  if (course.cup && sim.usedCannon && sim.air < .6) {
    const c = course.cup, d = [p[0] - c.pos[0], p[1] - c.pos[1], p[2] - c.pos[2]], hv = dot(d, c.U), lat = [d[0] - hv * c.U[0], d[1] - hv * c.U[1], d[2] - hv * c.U[2]], r = hyp3(lat);
    if (r < VORTEX_R && hv < 1) {
      const w2 = 3.6 * 3.6, zw = 2 * 1.05 * 3.6, vt = v[0] * c.U[0] + v[1] * c.U[1] + v[2] * c.U[2];
      for (let k = 0; k < 3; k++) { const vp = v[k] - vt * c.U[k]; v[k] += (-w2 * lat[k] - zw * vp) * dt; }
      sim.vortex = true;
    }
  }

  // ---- cup
  if (course.cup && (sim.grounded || sim.air < .35)) {
    const c = course.cup, ax = old[0] - c.pos[0], ay = old[1] - c.pos[1], az = old[2] - c.pos[2], bx = p[0] - c.pos[0], by = p[1] - c.pos[1], bz = p[2] - c.pos[2];
    const dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz || 1e-12, t = clamp(-(ax * dx + ay * dy + az * dz) / L2, 0, 1);
    const mx = ax + dx * t, my = ay + dy * t, mz = az + dz * t, hv = mx * c.U[0] + my * c.U[1] + mz * c.U[2];
    const px = mx - hv * c.U[0], py = my - hv * c.U[1], pz = mz - hv * c.U[2], lat = Math.hypot(px, py, pz), sp = hyp3(v);
    if (lat < CUP_R && hv < BALL + .18 && sp < (sim.usedCannon ? V_SINK_VORTEX : sinkLimit(lat))) {
      sim.sinkIn = { v: v.slice(), speed: sp, lat }; sim.inLip = false;
      sim.phase = 'sunk'; sim.grounded = true; v[0] = v[1] = v[2] = 0;
      p[0] = c.pos[0] - c.U[0] * .05; p[1] = c.pos[1] - c.U[1] * .05; p[2] = c.pos[2] - c.U[2] * .05; ev.push('sink'); return ev;
    }
  }

  // ---- cup rim: too fast to drop -> the ball is dragged around the edge and thrown out ("lip-out")
  if (course.cup && sim.grounded && !sim.usedCannon && sim.phase === 'rolling') {
    const c = course.cup, d0 = p[0] - c.pos[0], d1 = p[1] - c.pos[1], d2 = p[2] - c.pos[2], hv = d0 * c.U[0] + d1 * c.U[1] + d2 * c.U[2];
    const l0 = d0 - hv * c.U[0], l1 = d1 - hv * c.U[1], l2 = d2 - hv * c.U[2], r = Math.hypot(l0, l1, l2);
    if (r < LIP_ZONE && r > 1e-4 && hv < BALL + .2) {
      if (!sim.inLip) { sim.inLip = true; const sp0 = hyp3(v) || 1; sim.lipIn = [v[0] / sp0, v[1] / sp0, v[2] / sp0]; sim.lipSpeed = sp0; sim.lipMinR = r; }
      sim.lipMinR = Math.min(sim.lipMinR, r);
      const a = LIP_K * (1 - r / LIP_ZONE) * dt / r; v[0] -= l0 * a; v[1] -= l1 * a; v[2] -= l2 * a;
    } else if (sim.inLip) {
      sim.inLip = false; const sp1 = hyp3(v);
      if (sp1 > .3) { const cs = (v[0] * sim.lipIn[0] + v[1] * sim.lipIn[1] + v[2] * sim.lipIn[2]) / sp1, ang = Math.acos(clamp(cs, -1, 1)); sim.lipAngle = ang; if (ang > .14 && sim.lipSpeed > .9) ev.push('rim'); }
    }
  } else if (sim.inLip) sim.inLip = false;

  // ---- out of bounds
  // CITY GOLF: the street lies right beside the course, so a ball that has left it is out as soon as it drops below it
  if ((sim.course.floorAt && !sim.grounded && p[1] < (sim.flight ? tr.minY - 1.6 : sim.course.floorAt[Math.max(0, Math.min(tr.n - 1, Math.round(sim.hint)))])) || p[1] < tr.minY - 14 || sim.air > 7 || sim.outside > 30 || !isFinite(p[0] + p[1] + p[2])) {
    const n = sim.crumbs.length, last = n ? sim.crumbs[n - 1] : null; let rel = null; // last ground point at least .9 m back from where it left the course
    if (last) for (let i = n - 1; i >= 0; i--) { const c = sim.crumbs[i]; rel = c; if (Math.hypot(c.p[0] - last.p[0], c.p[1] - last.p[1], c.p[2] - last.p[2]) >= .9) break; }
    if (rel && sim.course.city) { // over a jump in the city: back to just before the booster, or the ball could never get across
      const at = Math.round(rel.hint); let i = at, gap = false; for (let k = at; k < Math.min(tr.n, at + 40); k++) if (!tr.GROUND[k]) { gap = true; break; }
      while (gap && i > at - 60 && i > 8 && tr.GROUND[i] && !(tr.BOOST[i] > .5)) i--;
      if (gap && tr.GROUND[i] && tr.BOOST[i] > .5) { while (i > 8 && tr.BOOST[i] > .5) i--; const g = tr.frameAt((i - 5) * DS, {}); rel = { p: [0, 1, 2].map(k => g.P[k] + g.U[k] * BALL), hint: i - 5 }; }
    }
    sim.relief = rel ? { p: rel.p.slice(), hint: rel.hint } : null; sim.phase = 'oob'; ev.push('oob'); }
  else if (sim.since > 34) { v[0] = v[1] = v[2] = 0; sim.phase = 'ready'; sim.grounded = true; sim.safe = { p: p.slice(), hint: sim.hint }; ev.push('stop'); }
  return ev;
}

// helper for tools/tests: run until the ball stops, sinks or leaves the course
export function simulate(sim, maxSeconds = 40, onStep) {
  const n = Math.round(maxSeconds / DT), events = [];
  for (let i = 0; i < n && sim.phase === 'rolling'; i++) { const ev = step(sim, DT); if (ev.length) for (const e of ev) events.push({ e, t: sim.since }); if (onStep) onStep(sim); }
  return events;
}

// where the ball would really go for the first moments after a shot (used for the aiming dots)
export function previewPath(sim, vel, { maxT = 1.3, maxD = 8, gap = .34, noCup = false, dt = DT } = {}) {
  const t = { ...sim, course: noCup ? { ...sim.course, cup: null } : sim.course, restP: [1e9, 0, 0], p: sim.p.slice(), v: [0, 0, 0], U: sim.U.slice(), T: sim.T.slice(), crumbs: [], safe: { p: sim.p.slice(), hint: sim.hint } }, out = []; launch(t, vel); let d = 0, next = .5, last = t.p.slice();
  while (t.phase === 'rolling' && t.since < maxT && d < maxD && !t.usedCannon && !(t.hold > 0)) { step(t, dt); d += Math.hypot(t.p[0] - last[0], t.p[1] - last[1], t.p[2] - last[2]); last = t.p.slice(); if (d >= next) { next += gap; out.push({ p: t.grounded ? t.p.map((x, i) => x - t.U[i] * (BALL - .03)) : t.p.slice(), U: t.U.slice(), air: !t.grounded }); } }
  out.dist = d; if (t.phase === 'ready' && t.since > 0) out.end = { p: t.p.map((x, i) => x - t.U[i] * (BALL - .03)), U: t.U.slice(), s: t.s }; // where it would come to rest, if that is within reach of the preview
  return out;
}
// metres a ball struck at speed v rolls on level ground with surface value mu
export function flatRoll(v, mu) { const a = mu * ROLL_LO, b = ROLL_V * Math.min(1.6, .4 + .6 * mu); return v / b - a / (b * b) * Math.log(1 + b * v / a); }
// the other way round: the speed that rolls d metres on level ground
export function rollSpeed(d, mu) { let lo = 0, hi = MAX_POWER; if (flatRoll(hi, mu) <= d) return hi; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (flatRoll(m, mu) < d) lo = m; else hi = m; } return hi; }
