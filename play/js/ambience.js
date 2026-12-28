// Quiet background sounds of each district (city, alley, park, station, market, farm, sea, fountain), synthesised like the other effects.
// They run through the effects volume and the mute button, and step back while a character is talking.
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// beds: [filter, frequency, Q, level, swell speed (Hz), swell depth]; calls: things heard now and then, [seconds between, what]
const PLACE = {
  city: { beds: [['lowpass', 210, .4, .16, .07, .4], ['bandpass', 900, .5, .012, .11, .7]], calls: [[7, 'car'], [19, 'horn'], [11, 'steps']] },
  alley: { beds: [['bandpass', 620, .8, .026, .23, .7], ['lowpass', 170, .4, .07, .05, .3]], calls: [[5, 'chat'], [13, 'dish'], [17, 'car']] },
  park: { beds: [['bandpass', 480, .4, .035, .06, .8], ['highpass', 5200, .4, .004, .09, .8]], calls: [[2.6, 'bird'], [15, 'chat']] },
  station: { beds: [['lowpass', 190, .4, .13, .05, .4], ['bandpass', 700, .8, .018, .19, .7]], calls: [[16, 'chime'], [6, 'rail'], [8, 'chat']] },
  market: { beds: [['bandpass', 640, .7, .05, .27, .6], ['bandpass', 1500, .8, .012, .4, .8]], calls: [[2.4, 'chat'], [9, 'dish'], [14, 'bell']] },
  farm: { beds: [['bandpass', 420, .4, .025, .05, .8], ['bandpass', 4700, 9, .012, 11, .9]], calls: [[4, 'cricket'], [7, 'bird'], [21, 'tractor']] },
  sea: { beds: [['lowpass', 620, .4, .12, .11, .85], ['highpass', 2600, .4, .010, .11, .9]], calls: [[5.5, 'gull'], [23, 'ship']] },
  fountain: { beds: [['bandpass', 1900, .4, .022, .16, .5], ['lowpass', 380, .4, .07, .08, .7]], calls: [[4, 'cricket'], [3.2, 'music']] },
};
export class Ambience {
  constructor(sfx) { this.sfx = sfx; this.kind = null; this.nodes = null; this.on = false; }
  set(kind) { if (kind === this.kind) return; this.kill(); this.kind = kind && PLACE[kind] ? kind : null; }
  kill() { const n = this.nodes; this.nodes = null; if (!n) return; try { const t = this.sfx.ctx.currentTime; n.gain.gain.setTargetAtTime(0, t, .25); setTimeout(() => { for (const s of n.src) try { s.stop(); } catch { } n.gain.disconnect(); }, 1500); } catch { } }
  start() {
    const c = this.sfx.ctx, P = PLACE[this.kind], g = c.createGain(), src = []; g.gain.value = 0; g.connect(this.sfx.out);
    for (const [type, f, q, level, hz, depth] of P.beds) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), a = c.createGain(), o = c.createOscillator(), og = c.createGain(); s.buffer = this.sfx.noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; a.gain.value = level * (1 - depth / 2); o.frequency.value = hz; og.gain.value = level * depth / 2; o.connect(og); og.connect(a.gain); s.connect(fl); fl.connect(a); a.connect(g); s.start(0, Math.random() * 1.5); o.start(); src.push(s, o); }
    this.nodes = { gain: g, src }; this.next = P.calls.map(([every]) => rnd(.5, every));
  }
  // live: the course is on screen and not paused. talking: a character speaks right now
  update(dt, live, talking) {
    const x = this.sfx; if (!this.kind || !x.ok || !x.noiseBuf) return; if (!this.nodes) { if (!live) return; this.start(); }
    const lv = live ? (talking ? .3 : .8) : 0; if (lv !== this.lv) { this.lv = lv; this.nodes.gain.gain.setTargetAtTime(lv, x.ctx.currentTime, talking ? .08 : .4); }
    if (!live || talking) return; PLACE[this.kind].calls.forEach(([every, what], i) => { if ((this.next[i] -= dt) < 0) { this.next[i] = every * rnd(.6, 1.6); this.call(what); } });
  }
  call(w) {
    const x = this.sfx, o = { dst: this.nodes.gain };
    if (w === 'car') x.noise(2.6, .05, 160, 420, 0, { ...o, type: 'lowpass', atk: 1.1 });
    else if (w === 'horn') { const f = pick([390, 440, 350]); for (const d of [0, .22]) { x.tone(f, f, .13, 'square', .006, d, { ...o, lp: 900 }); x.tone(f * 1.26, f * 1.26, .13, 'square', .005, d, { ...o, lp: 900 }); } }
    else if (w === 'steps') for (let i = 0; i < 5; i++) x.noise(.05, .016, 300, 900, i * .42 + rnd(0, .03), o);
    else if (w === 'chat') { let t = 0; const f = pick([150, 190, 240]); for (let i = 0; i < 6; i++) { const h = f * rnd(.85, 1.3); x.tone(h, h * rnd(.85, 1.1), rnd(.09, .2), 'sawtooth', .008, t, { ...o, bp: rnd(500, 1300), q: 3, atk: .03 }); t += rnd(.11, .24); } }
    else if (w === 'dish') x.metal(pick([1900, 2400]), [1, 1.6, 2.4], .25, .006, 0, o);
    else if (w === 'bird') { const f = rnd(2500, 4200), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) x.tone(f, f * rnd(1.12, 1.4), .08, 'sine', .011, i * .13, o); }
    else if (w === 'chime') [784, 988, 1175, 1568].forEach((f, i) => x.tone(f, f, .7, 'sine', .014, i * .26, o));
    else if (w === 'rail') for (let i = 0; i < 6; i++) x.noise(.07, .03, 120, 380, i * .32 + (i % 2) * .1 * 0, { ...o, type: 'lowpass' });
    else if (w === 'bell') for (let i = 0; i < 5; i++) x.metal(1300, [1, 2.1], .22, .008, i * .16, o);
    else if (w === 'cricket') for (let i = 0; i < 4; i++) x.tone(4300, 4300, .06, 'sine', .006, i * .1, o);
    else if (w === 'tractor') for (let i = 0; i < 16; i++) x.noise(.06, .022, 70, 240, i * .13, { ...o, type: 'lowpass' });
    else if (w === 'gull') { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) x.tone(1500, 950, .26, 'sawtooth', .011, i * .33, { ...o, bp: 1900, q: 3, atk: .04 }); }
    else if (w === 'ship') { x.tone(118, 116, 1.6, 'sawtooth', .016, 0, { ...o, lp: 420, atk: .25 }); }
    else if (w === 'music') { const s = [523, 587, 659, 784, 880, 1047], a = pick(s); for (let i = 0; i < 4; i++) { const f = i ? pick(s) : a; x.tone(f, f, .9, 'sine', .009, i * .3, o); } }
  }
  // something of the city was hit by the ball
  hit(kind) {
    const x = this.sfx, h = (f, d, t = 0) => { for (const k of [1, 1.26]) x.tone(f * k, f * k, d, 'square', .035, t, { lp: 1500 }); };
    if (kind === 'bike') { h(620, .09); h(620, .16, .14); } else if (kind === 'car') { h(430, .12); h(430, .26, .18); } else if (kind === 'bus' || kind === 'truck') h(270, .5); else if (kind === 'train') { h(330, .9); x.noise(.8, .06, 200, 900); }
    else if (kind === 'tiller') for (let i = 0; i < 6; i++) x.noise(.07, .09, 80, 260, i * .1, { type: 'lowpass' });
    else if (kind === 'pigeon') { for (let i = 0; i < 6; i++) x.noise(.05, .05, 500, 1500, i * .07); x.tone(420, 330, .25, 'sine', .05, .05, { vib: [22, 40] }); }
    else if (kind === 'gull') for (let i = 0; i < 3; i++) x.tone(1600, 950, .2, 'sawtooth', .035, i * .22, { bp: 1900, q: 3 });
    else if (kind === 'person') x.tone(360, 620, .22, 'sawtooth', .04, 0, { bp: 1100, q: 3, atk: .02 }); else x.noise(.14, .1, 200, 900);
    x.noise(.06, .09, 200, 1400);
  }
  screen() { const x = this.sfx; x.noise(.5, .16, 250, 3600); x.tone(180, 720, .4, 'sine', .09); x.metal(1400, [1, 1.5, 2.2], .7, .03, .05); }
}
