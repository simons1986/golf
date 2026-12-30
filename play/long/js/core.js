// The rules of one shot as a small machine: no picture, no sound.
// Distances are game metres, times are seconds of play. `on(name, data)` tells the picture and the sound what happened.
// Everything changes at its exact moment (landing, tap, getting off), never at the moment a picture happens to be drawn: the same taps give the same distance on every device.
import { FEEL, TEE, PADS, tee, windowAt, judge, hop, nextPad, padHop } from './rules.js';
const ROLL = .7;
export function makeCore(save, on, rnd = Math.random, gates = null) {
  const G = { clock: 0, s: null }; let s;
  const reset = () => { s = G.s = { phase: 'ready', x: 0, x0: 0, pad: '', since: 4, last: '', t0: 0, T: 0, v: 0, h: 1, n: 0, streak: 0, top: 0, tap: null, why: '', overAt: 0, was: save.best, fresh: false }; on('ready'); };
  const land = () => s.t0 + s.T, spot = () => s.x0 + s.v * s.T; // when and where the ball comes down
  const fly = (at, T, v, q, h = 1) => { s.pad = q ? nextPad(q, s.since, s.last, rnd) : ''; if (s.pad) s.last = s.pad; s.h = h; s.since = s.pad ? 0 : s.since + 1; s.phase = 'fly'; s.x0 = s.x; s.t0 = at; s.T = T; s.v = v; s.tap = null; s.gate = null; toGate(); on('fly', { pad: s.pad, at: spot(), T }); };
  // the way to another world (places.js) is never jumped over: a ball that would come down near it or behind it comes down on it, in the same time
  function toGate() { const g = gates?.(s.x0); if (!g) return; if (spot() > g.at - 30) { s.v = (g.at - s.x0) / s.T; s.pad = g.pad; s.gate = g; s.since = 0; } else if (PADS[s.pad]?.ride && spot() + PADS[s.pad].v * PADS[s.pad].ride > g.at - 40) s.pad = ''; }
  function bounce(tap) { // tap: the moment of the finger. An early one takes effect at the landing
    const e = tap - land(), at = Math.max(tap, land()), q = judge(s.n, e); if (!q) return fail(at, e); s.x = spot() + s.v * .25 * Math.max(0, e); s.streak = q === 'perfect' ? s.streak + 1 : 0; s.top = Math.max(s.top, s.streak);
    const k = s.pad, h0 = hop(s.n, q, s.streak), h = k ? padHop(k, h0, q) : h0; s.n++; on('hit', { q, pad: k, streak: s.streak, e });
    if (k && PADS[k].ride) { s.phase = 'ride'; s.on = s.gate ? { ...PADS[k], v: (s.gate.end - s.x) / PADS[k].ride } : PADS[k]; s.v = s.on.v; s.x0 = s.x; s.t0 = at; s.next = [h, q]; } else fly(at, h.T, h.v, q, h.h);
  }
  function fail(at, e) { // e: how far off the tap was, null = there was none
    s.x = spot() + s.v * .25 * Math.max(0, at - land()); if (s.gate) s.x = Math.min(s.x, s.gate.at + 15); const off = e === null ? 0 : Math.max(.01, Math.abs(e - FEEL.lag) - windowAt(s.n)).toFixed(2); s.why = e === null ? (s.n ? '이번엔 놓쳤어요!' : '땅에 닿을 때 톡!') : `${off}초 ${e < FEEL.lag ? '빨랐어요' : '늦었어요'}`;
    s.down = land(); s.known = e !== null; s.phase = 'roll'; s.x0 = s.x; s.t0 = at; s.v = Math.min(40, s.v * .5); if (s.gate) s.v = Math.max(0, Math.min(s.v, (s.gate.at + 15 - s.x) * 2 / ROLL)); // missed at a way: the ball stops before the end of this place
    on('miss', { e, stop: s.x0 + s.v * ROLL / 2 });
  }
  function press(at = G.clock) {
    let again = false; if (s.phase === 'over') { if (G.clock - s.overAt > .3) { reset(); again = true; } else return; }
    if (s.phase === 'ready') { save.plays++; s.began = at; s.phase = 'charge'; s.t0 = at; s.again = again; on('charge'); }
    else if (s.phase === 'fly' && s.tap === null) { const e = at - land(); if (e < -.45) return; s.tap = at; if (e < 0 && !judge(s.n, e)) on('early'); } // a tap high in the air is ignored; one near the ground is used up
    else if (s.phase === 'touch') bounce(at);
    else if (s.phase === 'roll' && !s.known) { s.known = true; const e = at - s.down; s.why = `${Math.max(.01, e - FEEL.lag - windowAt(s.n)).toFixed(2)}초 늦었어요`; on('late', { e }); } // the finger came after all: say by how much
    settle();
  }
  // the finger leaves the glass: it only matters on the tee
  // a short touch on the result only brings back the tee: nobody loses a drive to it
  function release(at = G.clock) { if (s.phase !== 'charge') return; if (s.again && at - s.t0 < .2) return cancel(); s.tee = tee(Math.max(0, at - s.t0 - FEEL.lag)); s.phase = 'swing'; s.t0 = at; s.hit = false; on('swing', s.tee); settle(); }
  // the finger was taken away (a call, another window): no shot, not counted
  function cancel() { if (s.phase !== 'charge') return; save.plays--; reset(); }
  // carry on from one moment of change to the next until the clock is reached
  function settle() {
    const c = G.clock;
    for (let i = 0; i < 20; i++) {
      if (s.phase === 'swing') { if (!s.hit && c >= s.t0 + TEE.down) { s.hit = true; on('impact', s.tee); } const end = s.t0 + TEE.swing; if (c < end) return; fly(end, FEEL.driveT, FEEL.driveV * s.tee.k); on('drive', s.tee); }
      else if (s.phase === 'fly') { if (c < land()) { s.x = s.x0 + s.v * Math.max(0, c - s.t0); return; } if (s.tap !== null) bounce(s.tap); else s.phase = 'touch'; }
      else if (s.phase === 'touch') { const end = land() + windowAt(s.n) + FEEL.lag + .03; if (c <= end) { s.x = spot() + s.v * .25 * (c - land()); return; } fail(end, null); }
      else if (s.phase === 'ride') { const end = s.t0 + s.on.ride; if (c < end) { s.x = s.x0 + s.v * Math.max(0, c - s.t0); return; } s.x = s.x0 + s.v * s.on.ride; on('leave'); fly(end, s.next[0].T, s.next[0].v, s.next[1]); }
      else if (s.phase === 'roll') { const end = s.t0 + ROLL, k = Math.min(1, (c - s.t0) / ROLL); s.x = s.x0 + s.v * ROLL * (k - k * k / 2); if (k < 1) return; s.phase = 'over'; s.overAt = end; const m = Math.round(s.x); s.fresh = m > save.best; if (s.fresh) save.best = m; s.ms = Math.round((end - s.began) * 1000); on('over', { m }); return; }
      else return;
    }
  }
  const step = dt => { G.clock += dt; settle(); };
  // height of the ball in metres above the ground, or above what it rides on
  const height = () => { if (s.phase === 'ride') { const a = Math.min(1, (G.clock - s.t0) / s.on.ride); return (s.on.lift || 0) * Math.sin(Math.PI * a) ** .7; } if (s.phase !== 'fly') return 0; const a = (G.clock - s.t0) / s.T; return peak() * 4 * a * (1 - a); }, peak = () => Math.min(15, 5.2 * s.T * s.T) * s.h;
  return Object.assign(G, { reset, press, release, cancel, step, power: () => s.phase === 'charge' ? tee(Math.max(0, G.clock - s.t0 - FEEL.lag)) : s.tee, land, spot, height, peak });
}
