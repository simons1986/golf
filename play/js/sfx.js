// WebAudio sound effects. Everything is synthesised (no audio files) and routed through one mixer:
//   effects -> out ----\
//   band    -> musicBus -> compressor -> master -> speakers
// The band (music) lives in band.js and shares this context.
const rnd = (a, b) => a + Math.random() * (b - a);

export class Sfx {
  constructor() { this.vols = { music: 70, fx: 70, chacha: 70, kkae: 70 }; this.ctx = null; this.muted = false; this.last = {}; this.out = null; this.musicBus = null; this.chargeV = null; }
  unlock() {
    try {
      if (!this.ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        const c = this.ctx = new A();
        const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .22;
        this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1; comp.connect(this.master); this.master.connect(c.destination); this.bus = comp;
        this.out = c.createGain(); this.out.gain.value = 1; this.out.connect(comp);
        this.musicBus = c.createGain(); this.musicBus.connect(comp);
        this.voiceBus = {}; for (const w of ['chacha', 'kkae']) { this.voiceBus[w] = c.createGain(); this.voiceBus[w].connect(comp); const an = c.createAnalyser(); an.fftSize = 512; this.voiceBus[w].connect(an); (this.voiceAn ??= {})[w] = an; }
        this.applyVolumes();
        const n = c.sampleRate * 2 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
    } catch { }
  }
  // separate volumes, 0–100 on the sliders; 70 is the level the game was mixed at
  setVolume(kind, v) { this.vols[kind] = Math.max(0, Math.min(100, v)); this.applyVolumes(); }
  gainOf(kind) { return Math.pow((this.vols[kind] ?? 70) / 70, 1.6); }
  applyVolumes() {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (g, v) => g && g.gain.setTargetAtTime(v, t, .02);
    set(this.out, this.gainOf('fx')); set(this.musicBus, this.gainOf('music')); for (const w in this.voiceBus) set(this.voiceBus[w], this.gainOf(w));
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .03); if (m) this.chargeStop(); }
  get ok() { return !this.muted && this.ctx?.state === 'running' && !!this.out; }

  // ---------------------------------------------------------------- primitives
  tone(hz, end, d, type = 'sine', vol = .05, delay = 0, o = {}) {
    if (!this.ok) return;
    try {
      const c = this.ctx, a = c.currentTime + delay, osc = c.createOscillator(), g = c.createGain(); osc.type = type;
      osc.frequency.setValueAtTime(hz, a); if (end !== hz) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), a + d);
      let node = osc;
      for (const [kind, f0, f1, q] of [['lowpass', o.lp, o.lpEnd, o.q], ['bandpass', o.bp, o.bpEnd, o.q || 4]]) {
        if (!f0) continue; const f = c.createBiquadFilter(); f.type = kind; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, a); if (f1) f.frequency.exponentialRampToValueAtTime(f1, a + d); node.connect(f); node = f;
      }
      const atk = o.atk ?? .008; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + atk); g.gain.exponentialRampToValueAtTime(.0001, a + d);
      node.connect(g); g.connect(o.dst || this.out); osc.start(a); osc.stop(a + d + .03);
      if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(a); l.stop(a + d + .03); }
    } catch { }
  }
  noise(d, vol, lo = 400, hi = 4000, delay = 0, o = {}) {
    if (!this.ok || !this.noiseBuf) return;
    try {
      const c = this.ctx, a = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = d > 1.9;
      f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(hi, a); f.frequency.exponentialRampToValueAtTime(Math.max(30, lo), a + d);
      const atk = o.atk ?? .004; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + atk); g.gain.exponentialRampToValueAtTime(.0001, a + d);
      s.connect(f); f.connect(g); g.connect(o.dst || this.out); s.start(a, Math.random() * .5); s.stop(a + d + .03);
    } catch { }
  }
  // struck metal / glass / bell: inharmonic partials, each ringing a little shorter than the one below
  metal(f0, ratios, d, vol, delay = 0, o = {}) {
    ratios.forEach((r, i) => this.tone(f0 * r, f0 * r * (o.bend ?? 1), d / (1 + i * .45), 'sine', vol / (1 + i * .55), delay, { atk: .002 }));
  }

  // ---------------------------------------------------------------- charging a shot (pull-back)
  chargeStart() {
    if (!this.ok || this.chargeV) return;
    try {
      const c = this.ctx, o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 90; o2.frequency.value = 135; f.type = 'lowpass'; f.Q.value = 6; f.frequency.value = 300; g.gain.value = 0;
      lfo.frequency.value = 5; lg.gain.value = 0; lfo.connect(lg); lg.connect(g.gain); // tremolo grows with power
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.out); o1.start(); o2.start(); lfo.start();
      this.chargeV = { o1, o2, f, g, lfo, lg, lastTick: 0 };
    } catch { this.chargeV = null; }
  }
  chargeSet(p) { // p = 0..1
    const v = this.chargeV; if (!v) return; const t = this.ctx.currentTime;
    const base = 90 * Math.pow(2, p * 2.6);
    v.o1.frequency.setTargetAtTime(base, t, .04); v.o2.frequency.setTargetAtTime(base * 1.5, t, .04); v.f.frequency.setTargetAtTime(260 + p * p * 4200, t, .05);
    v.g.gain.setTargetAtTime(p < .03 ? 0 : .012 + p * .05, t, .04); v.lfo.frequency.setTargetAtTime(5 + p * 17, t, .05); v.lg.gain.setTargetAtTime(p * .018, t, .05);
    const tk = Math.floor(p * 10); if (tk !== v.lastTick) { if (tk > v.lastTick && tk > 0) this.tone(500 + tk * 110, 480 + tk * 110, .05, 'square', .018 + tk * .003); v.lastTick = tk; }
  }
  chargeStop() {
    const v = this.chargeV; if (!v) return; this.chargeV = null;
    try { const t = this.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .02); v.lg.gain.setTargetAtTime(0, t, .02); setTimeout(() => { try { v.o1.stop(); v.o2.stop(); v.lfo.stop(); } catch { } }, 160); } catch { }
  }

  // ---------------------------------------------------------------- effects
  // e: name; strength 0..1; kind: surface / bumper kind / animal species / etc.
  play(e, strength = 1, kind = '') {
    const now = performance.now(), gap = { wall: 70, land: 90, bumper: 70, animal: 420, spinner: 90, rim: 250, zone: 300, spring: 200, tick: 0 }[e] ?? 0;
    if (gap && now - (this.last[e] || 0) < gap) return; this.last[e] = now;
    const v = Math.min(1, .35 + strength * .65);
    switch (e) {
      case 'putt': this.putt(strength); break;
      case 'wall': this.wall(kind, v); break;
      case 'land': this.land(kind, v); break;
      case 'bumper': this.bumper(kind, v); break;
      case 'spinner': this.tone(520, 180, .1, 'triangle', .06 * v, 0, { lp: 1800 }); this.noise(.06, .06 * v, 600, 3000); this.tone(150, 80, .09, 'sine', .08 * v, .01); this.noise(.22, .03, 500, 2200, .02); break;
      case 'animal': this.animal(kind); break;
      case 'chacha': this.chacha(kind); break;
      case 'hazard': this.hazard(kind); break;
      case 'zone': this.zone(kind); break;
      case 'spring': this.tone(170, 640, .5, 'sine', .11, 0, { vib: [17, 55] }); this.tone(340, 1280, .4, 'triangle', .035, 0, { vib: [17, 90] }); this.noise(.07, .05, 300, 1500); break; // trampoline "boing"
      case 'boost': this.tone(160, 1300, .5, 'sawtooth', .04, 0, { lp: 3000 }); this.noise(.5, .06, 500, 7000, 0, { q: 1.5 }); this.tone(90, 60, .3, 'sine', .08); break;
      case 'secret': this.tone(200, 1400, .7, 'triangle', .08); [660, 880, 1320, 1760].forEach((f, i) => this.metal(f, [1, 2.01], .5, .05, .12 + i * .07)); this.noise(.7, .04, 800, 9000, 0, { q: .8 }); break;
      case 'portal': this.tone(1100, 110, .55, 'sine', .07); this.tone(110, 1100, .55, 'sine', .05, .15); this.noise(.6, .05, 300, 5000, 0, { q: 3 }); this.metal(1400, [1, 1.5, 2.5], .5, .03, .12); break;
      case 'rim': this.rim(strength); break;
      case 'sink': this.sink(strength); break;
      case 'oob': this.tone(1000, 140, .75, 'sine', .05); this.tone(1020, 150, .75, 'sine', .03, .02); this.noise(.12, .09, 120, 600, .74); this.tone(120, 50, .25, 'sine', .12, .74); break;
      case 'tick': this.tone(740, 650, .08, 'sine', .04); this.tone(1480, 1300, .03, 'square', .012); break;
      case 'end': this.timeUp(); break;
      case 'pause': this.tone(660, 440, .12, 'triangle', .06); this.tone(440, 330, .14, 'triangle', .05, .09); break;
      case 'resume': this.tone(440, 660, .1, 'triangle', .05); this.tone(660, 880, .14, 'triangle', .06, .08); break;
      case 'ui': this.tone(900, 700, .05, 'sine', .035); break;
      case 'clear': this.clear(); break;
    }
  }
  putt(p = .5) {
    p = Math.max(0, Math.min(1, p)); const k = (p - .7) / .3, hard = k >= 0 && this.smack; this.hitLog = { p, hard: !!hard, n: (this.hitLog?.n || 0) + 1 };
    if (hard && this.ok) { // a full swing: one recorded crack takes the place of the soft putt; only the rush of air stays
      try { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = hard; s.playbackRate.value = 1.12 - .12 * k; g.gain.value = .42 + .38 * k; s.connect(g); g.connect(this.out); s.start(); } catch { }
      this.noise(.12 + p * .28, .03 + p * .08, 300, 1200 + p * 5500, .015, { q: .9 }); return;
    }
    this.tone(260 + p * 160, 70, .09 + p * .05, 'triangle', .1 + p * .1);           // body of the hit
    this.noise(.045, .06 + p * .06, 1200, 5000);                                      // click of the face
    this.noise(.12 + p * .28, .03 + p * .08, 300, 1200 + p * 5500, .015, { q: .9 }); // air whoosh, longer and brighter when harder
    if (p > .45) { this.tone(78, 38, .28, 'sine', .12 * p); this.metal(2400 + p * 1600, [1, 2.4], .18, .03 * p); } // heavy shots: sub boom + crack
    if (p > .8) this.noise(.35, .06, 200, 2500, .02, { q: .6 });
  }
  wall(surf, v) {
    switch (surf) {
      case 'wood': this.tone(330, 130, .1, 'triangle', .09 * v, 0, { lp: 1500 }); this.noise(.05, .05 * v, 400, 1800); this.tone(180, 100, .12, 'sine', .06 * v, .01); break;
      case 'stone': this.tone(780, 600, .05, 'square', .035 * v, 0, { lp: 2500 }); this.noise(.04, .08 * v, 1500, 5000); this.tone(260, 120, .09, 'sine', .06 * v); break;
      case 'ice': this.metal(2300, [1, 1.52, 2.1], .25, .05 * v); this.noise(.03, .05 * v, 3000, 8000); break;
      case 'snow': this.tone(120, 60, .12, 'sine', .08 * v); this.noise(.1, .05 * v, 200, 1200); break;
      case 'cloud': this.tone(300, 150, .2, 'sine', .05 * v, 0, { lp: 700 }); this.noise(.16, .035 * v, 200, 900, 0, { type: 'lowpass' }); break;
      case 'metal': this.metal(950, [1, 2.3, 3.7], .35, .07 * v); this.noise(.03, .06 * v, 2000, 7000); break;
      default: this.tone(190, 80, .08, 'triangle', .07 * v); this.noise(.05, .04 * v, 500, 2400);
    }
  }
  land(surf, v) {
    switch (surf) {
      case 'wood': this.tone(210, 90, .12, 'triangle', .1 * v); this.noise(.06, .05 * v, 400, 1800); break;
      case 'snow': case 'cloud': this.tone(110, 55, .16, 'sine', .09 * v); this.noise(.14, .05 * v, 150, 900, 0, { type: 'lowpass' }); break;
      case 'metal': this.tone(170, 70, .1, 'sine', .08 * v); this.metal(700, [1, 2.2], .25, .04 * v); break;
      case 'ice': this.tone(180, 90, .08, 'sine', .07 * v); this.metal(2000, [1, 1.6], .18, .03 * v); break;
      default: this.tone(150, 60, .14, 'sine', .09 * v); this.noise(.09, .06 * v, 200, 1500);
    }
  }
  bumper(kind, v) {
    switch (kind) {
      case 'stump': this.tone(210, 90, .14, 'triangle', .12 * v, 0, { lp: 1400 }); this.noise(.06, .05 * v, 300, 1500); this.tone(520, 380, .08, 'sine', .04, .02); break;                       // dull wooden "bonk"
      case 'rock': this.tone(900, 700, .03, 'square', .03 * v); this.noise(.035, .1 * v, 1800, 6000); this.tone(300, 140, .1, 'sine', .08 * v); this.tone(1100, 900, .03, 'square', .02, .05); break; // stone "clack-clack"
      case 'fountain': this.tone(260, 980, .16, 'sine', .08 * v); this.noise(.3, .07 * v, 500, 6000, .03, { q: .7 }); [0, .07, .13].forEach((d, i) => this.tone(700 + i * 260, 1300 + i * 200, .06, 'sine', .035, .06 + d)); break; // splash + bubbles
      case 'chimney': this.tone(150, 70, .16, 'triangle', .11 * v, 0, { lp: 600 }); this.noise(.15, .05 * v, 200, 800, .01, { type: 'lowpass' }); this.tone(95, 60, .2, 'sine', .08, .04); break; // hollow brick "thud"
      case 'iceblock': this.metal(2600, [1, 1.47, 2.09, 2.9], .45, .06 * v); this.noise(.04, .06 * v, 4000, 9000); break;                                                                 // glass tinkle
      case 'crystal': this.metal(1500, [1, 2.0, 3.01, 4.2], .6, .06 * v); this.tone(300, 900, .12, 'sine', .03); this.metal(2250, [1, 2], .5, .04 * v, .09); break;                         // crystal chime
      case 'mushroom': this.tone(190, 520, .28, 'sine', .11 * v, 0, { vib: [22, 45] }); this.tone(380, 900, .2, 'triangle', .03 * v, .01); this.noise(.05, .04 * v, 300, 1200, 0, { type: 'lowpass' }); break;   // springy "boing"
      case 'barrel': this.tone(130, 85, .22, 'triangle', .13 * v, 0, { lp: 700 }); this.tone(262, 190, .12, 'sine', .06 * v); this.noise(.05, .06 * v, 300, 1400); this.tone(98, 70, .3, 'sine', .07 * v, .03); break; // hollow wooden "dung"
      case 'bell': this.metal(880, [1, 2.0, 2.76, 4.07, 5.4], 1.3, .1 * v); this.metal(884, [1, 2.76], 1.1, .04 * v, .01); this.noise(.02, .05 * v, 3000, 8000); break;                                        // "ding~" with beating overtones
      case 'snowman': this.tone(140, 60, .14, 'sine', .1 * v); this.noise(.16, .08 * v, 250, 1600, 0, { type: 'lowpass' }); [.03, .08].forEach(d => this.noise(.04, .04 * v, 1800, 4200, d, { q: 5 })); break;     // packed snow "pok" + squeak
      case 'balloon': this.tone(420, 1250, .09, 'sine', .2 * v, 0, { bp: 1500, q: 3 }); this.tone(900, 300, .2, 'triangle', .12 * v, .07, { vib: [35, 120] }); this.noise(.04, .07 * v, 2500, 6000); break;       // rubbery squeak
      case 'drum': this.tone(240, 95, .22, 'sine', .15 * v); this.tone(360, 170, .12, 'triangle', .05 * v); this.noise(.1, .09 * v, 1200, 6000, 0, { q: .8 }); this.noise(.2, .03 * v, 2500, 7000, .02); break;       // tom + snare rattle
      case 'pinball': this.tone(1300, 2600, .05, 'square', .04 * v, 0, { lp: 5000 }); this.metal(1760, [1, 2.0, 3.0], .35, .07 * v, .02); [0, .05, .1].forEach((d, i) => this.tone(880 * (1 + i * .5), 880 * (1.5 + i * .5), .05, 'square', .025, .06 + d, { lp: 4000 })); this.tone(90, 50, .1, 'sine', .1 * v); break; // arcade pop
      case 'buoy': this.metal(620, [1, 2.4, 3.9], .9, .08 * v); this.metal(626, [1, 2.4], .9, .04 * v, .16); this.noise(.3, .05 * v, 400, 4000, .02, { q: .7 }); break;                                          // sea-bell clang + slosh
      default: this.tone(620, 300, .1, 'square', .035 * v); this.tone(930, 520, .08, 'sine', .04, .02);
    }
  }
  // animal voice: a buzzing source through moving formant filters.
  // f = pitch points in Hz spread evenly over d; fm = [[formant points], q, gain]; o.rough = [Hz, depth] growl; o.vib = [Hz, cents-ish depth]
  voice(f, d, vol, delay = 0, fm = [], o = {}) {
    if (!this.ok) return;
    try {
      const c = this.ctx, a = c.currentTime + delay, osc = c.createOscillator(), g = c.createGain();
      const ramp = (p, pts) => { p.setValueAtTime(pts[0], a); for (let i = 1; i < pts.length; i++) p.exponentialRampToValueAtTime(Math.max(20, pts[i]), a + d * i / (pts.length - 1)); };
      osc.type = o.type || 'sawtooth'; ramp(osc.frequency, f);
      let src = osc; const stop = a + d + .05;
      if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(a); l.stop(stop); }
      if (o.rough) { const am = c.createGain(), l = c.createOscillator(), lg = c.createGain(); am.gain.value = 1 - o.rough[1] / 2; l.type = 'sawtooth'; l.frequency.value = o.rough[0]; lg.gain.value = o.rough[1] / 2; l.connect(lg); lg.connect(am.gain); osc.connect(am); src = am; l.start(a); l.stop(stop); }
      for (const [pts, q, gn] of fm) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.Q.value = q || 5; ramp(b.frequency, pts); bg.gain.value = gn ?? 1; src.connect(b); b.connect(bg); bg.connect(g); }
      if (!fm.length) src.connect(g);
      const atk = o.atk ?? .015, rel = Math.min(o.rel ?? .08, d * .5);
      g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + atk); g.gain.setValueAtTime(vol, a + d - rel); g.gain.exponentialRampToValueAtTime(.0001, a + d);
      g.connect(this.out); osc.start(a); osc.stop(stop);
    } catch { }
  }
  animal(kind) {
    switch (kind) {
      case 'cat': // 야옹 — "ya" opens bright, "ong" closes and falls
        this.voice([560, 780, 800], .17, .34, 0, [[[320, 850, 900], 6, 1], [[2500, 1700, 1500], 7, .8], [[3200, 3000], 8, .3]], { vib: [6, 8], atk: .03, rel: .03 });
        this.voice([800, 690, 470], .36, .34, .16, [[[900, 620, 400], 6, 1], [[1500, 1000, 800], 7, .7], [[3000, 2600], 8, .2]], { vib: [6, 12], atk: .02, rel: .16 }); break;
      case 'duck': // 꽥꽥 — nasal and raspy
        [0, .19].forEach(d => { this.voice([350, 380, 300], .14, .5, d, [[[950, 1150, 900], 7, 1], [[2300, 2500, 2100], 8, .8]], { rough: [72, .9], atk: .008, rel: .05 }); this.noise(.03, .03, 1500, 3500, d); }); break;
      case 'dog': // 멍멍
        [0, .24].forEach(d => { this.voice([210, 340, 190], .15, .55, d, [[[420, 760, 480], 5, 1], [[1000, 1350, 900], 6, .7], [[2400, 2600], 7, .25]], { rough: [55, .45], atk: .008, rel: .07 }); this.noise(.05, .05, 500, 2200, d); }); break;
      case 'frog': // 개굴
        this.voice([150, 195], .15, .55, 0, [[[650, 520], 5, 1], [[1900, 1700], 7, .6]], { rough: [44, 1], atk: .01, rel: .04 });
        this.voice([185, 120], .24, .55, .17, [[[380, 300], 5, 1], [[950, 700], 6, .7]], { rough: [38, 1], atk: .01, rel: .12 }); break;
      case 'pig': // 꿀꿀 + 꾸익
        [0, .2].forEach(d => { this.voice([120, 95], .15, .6, d, [[[360, 300], 4, 1], [[850, 700], 5, .6]], { rough: [36, 1], atk: .01, rel: .06 }); this.noise(.12, .04, 200, 900, d, { type: 'lowpass' }); });
        this.voice([520, 980, 760], .2, .3, .42, [[[1250, 1700, 1400], 6, 1], [[2800, 3200], 8, .5]], { rough: [60, .4], atk: .02, rel: .1 }); break;
      case 'sheep': // 메에~ — a bleat is a fast tremolo
        this.voice([300, 345, 335, 290], .7, .46, 0, [[[420, 640, 660, 600], 5, 1], [[1500, 1900, 1950, 1800], 7, .8], [[2700, 2800], 8, .3]], { rough: [9.5, .8], vib: [9.5, 10], atk: .05, rel: .2 }); break;
      case 'chick': // 삐약 삐약
        [0, .26].forEach(d => { this.tone(3100, 4300, .06, 'sine', .13, d, { atk: .005 }); this.tone(4000, 2400, .12, 'sine', .15, d + .075, { atk: .005 }); this.tone(8000, 4800, .1, 'sine', .025, d + .075); }); break;
      case 'bear': // 으르렁
        this.voice([92, 128, 100, 78], .75, .6, 0, [[[420, 620, 520, 380], 4, 1], [[1050, 1250, 1000], 5, .55]], { rough: [27, 1], atk: .06, rel: .3 }); this.noise(.7, .035, 150, 700, 0, { type: 'lowpass', atk: .08 }); break;
      case 'polar': // 크앙
        this.noise(.07, .06, 800, 3500); this.voice([140, 200, 150, 92], .6, .6, .03, [[[560, 860, 700, 450], 4, 1], [[1250, 1550, 1200, 950], 5, .6]], { rough: [31, 1], atk: .03, rel: .28 }); this.noise(.5, .03, 200, 900, .03, { type: 'lowpass', atk: .05 }); break;
      case 'fox': // 캥! 캥!
        [0, .2].forEach((d, i) => this.voice([720, 1180, 640], .13, .66 - i * .1, d, [[[1150, 1600, 1200], 6, 1], [[2700, 3100, 2500], 8, .6]], { rough: [80, .35], atk: .008, rel: .07 })); break;
      case 'seal': // 어웅 어웅
        [0, .27].forEach(d => this.voice([255, 345, 235], .2, .55, d, [[[520, 720, 450], 5, 1], [[1150, 1250, 850], 6, .7]], { rough: [58, .8], atk: .015, rel: .1 })); break;
      case 'raccoon': // 끼끼끼 — chatter
        [0, .075, .15, .225].forEach((d, i) => this.voice([950 + i * 60, 1400 + i * 40, 1000], .055, .68, d, [[[1800, 2300], 6, 1], [[3300, 3600], 8, .5]], { rough: [95, .6], atk: .005, rel: .03 }));
        this.voice([250, 170], .2, .25, .02, [[[600, 480], 4, 1]], { rough: [40, .9], atk: .02, rel: .1 }); break;
      case 'penguin': // 꾸액
        this.voice([290, 370, 330, 240], .36, .5, 0, [[[560, 720, 650, 500], 5, 1], [[1400, 1650, 1500], 7, .7]], { rough: [52, .9], vib: [13, 9], atk: .02, rel: .14 }); break;
      case 'rabbit': // 뿅 — a squeak and a thump of the hind leg
        this.tone(1500, 2300, .07, 'sine', .12); this.tone(2100, 1300, .1, 'sine', .1, .07); this.tone(110, 55, .12, 'sine', .14, .03); this.noise(.04, .04, 200, 900, .03); break;
      case 'alien': // 삐리릭
        this.tone(900, 500, .35, 'sine', .11, 0, { vib: [32, 220] }); this.tone(1300, 300, .35, 'triangle', .06, .03, { vib: [24, 160] }); [0, .06, .12].forEach((d, i) => this.tone(1800 + i * 500, 2200 + i * 500, .045, 'square', .035, .08 + d, { lp: 5000 })); break;
      default: this.tone(520, 310, .18, 'sine', .07); this.tone(380, 570, .15, 'sine', .06, .13);
    }
  }
  // 차차: a low, unhurried mutter / a chuckle / slow claps (his lines are shown as text; these are only the sound of him)
  // a recorded line (public/voice/chacha/<situation>.mp3) plays when there is one, otherwise the mutter below
  // a character speaks: the recorded file for this line if there is one (public/voice/<who>/<key>_<n>.mp3), otherwise a wordless mutter
  // how loud a character's voice is right now, 0..1: it opens the mouth
  voiceLevel(who) { const an = this.voiceAn?.[who], g = this.vols[who]; if (!an || !g || this.ctx.state !== 'running') return 0; const b = this._lv ??= new Float32Array(512); an.getFloatTimeDomainData(b); let s = 0; for (let i = 0; i < 512; i += 2) s += b[i] * b[i]; return Math.min(1, Math.max(0, Math.sqrt(s / 256) / Math.max(.05, this.gainOf(who)) * 5 - .06)); }
  loadClip(u) { this.clipBuf ??= {}; return this.clipBuf[u] ??= fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => this.ctx.decodeAudioData(b)).then(b => { // bring every recording to the same loudness
    const d = b.getChannelData(0), k = Math.floor(b.sampleRate * .05); let top = 0, pk = 0; for (let i = 0; i + k < d.length; i += k) { let s = 0; for (let j = i; j < i + k; j++) { s += d[j] * d[j]; const a = Math.abs(d[j]); if (a > pk) pk = a; } top = Math.max(top, s / k); } return { b, gain: Math.min(.3 / (Math.sqrt(top) || 1), .98 / (pk || 1), 6) }; }).catch(() => { delete this.clipBuf[u]; return null; }); }
  loadClips(list) { if (this.ok) for (const u of list) this.loadClip(u); }
  loadSmack() { if (this.ok && !this.smack) this.loadClip('./sfx/power.wav').then(c => { if (c) this.smack = c.b; }); }
  clip(who, u) { if (!this.ok || !this.vols[who]) return; const id = this.clipId = (this.clipId || 0) + 1, t0 = this.ctx.currentTime; this.loadClip(u).then(c => { if (!c || id !== this.clipId || this.ctx.currentTime - t0 > .6) return; try { this.voiceSrc?.stop(); } catch { } const s = this.voiceSrc = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = c.b; g.gain.value = c.gain; s.connect(g); g.connect(this.voiceBus[who]); s.start(); this.clipLog = { who, u, at: t0, gain: c.gain, dur: c.b.duration }; }); }
  npcSay(who, key, n, kind, u) {
    if (!this.ok || !this.vols[who]) return; const bus = this.voiceBus[who]; this.voiceFiles ??= {}; this.voiceBuf ??= {};
    if (!this.voiceFiles[who]) { this.voiceFiles[who] = {}; fetch('./voice/' + who + '/list.json').then(r => r.ok ? r.json() : {}).then(l => { this.voiceFiles[who] = l || {}; }).catch(() => { }); }
    const f = this.voiceFiles[who][key + '_' + n] || (n === 1 && this.voiceFiles[who][key]);
    if (f) { const u = './voice/' + who + '/' + f, play = b => { try { this.voiceSrc?.stop(); } catch { } const s = this.voiceSrc = this.ctx.createBufferSource(); s.buffer = b; s.connect(bus); s.start(); };
      if (this.voiceBuf[u]) play(this.voiceBuf[u]); else fetch(u).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).then(b => { this.voiceBuf[u] = b; play(b); }).catch(() => { }); return; }
    if (u) return this.clip(who, u); // the exclamation that goes with this bubble
    const o = this.out; this.out = bus; try { if (who === 'kkae') this.kkae(kind); else this.chacha(kind); } finally { this.out = o; }
  }
  // 깨공주: a bright, confident alto
  kkae(kind) {
    const say = (list, v = .36) => { let d = 0; for (const [p, len, f1, f2] of list) { this.voice(p, len, v, d, [[[f1, f1 * 1.08, f1 * .95], 5, 1], [[f2, f2 * 1.05], 7, .7], [[3100, 3000], 9, .22]], { atk: .02, rel: .07 }); d += len + .035; } };
    if (kind === 'wow') return say([[[300, 420, 360], .34, 480, 900], [[330, 250], .26, 700, 1250]]);
    if (kind === 'cheer') return say([[[310, 390], .16, 760, 1500], [[380, 470, 420], .3, 820, 1650], [[400, 330], .2, 620, 1200]], .4);
    if (kind === 'scream') { this.voice([420, 760, 820, 640], .85, .4, 0, [[[850, 950], 5, 1], [[1700, 1900], 6, .7], [[3300, 3200], 8, .25]], { atk: .03, rel: .2 }); [0, .13, .26].forEach((d, i) => this.voice([430 - i * 20, 360 - i * 20], .1, .34, 1.0 + d, [[[760, 700], 5, 1], [[1500, 1400], 6, .6]], { atk: .012, rel: .05 })); return; }
    if (kind === 'cool') return say([[[235, 250], .17, 560, 1400], [[250, 228], .15, 640, 1100], [[232, 262], .24, 500, 1700]], .32);
    return say([[[262, 300], .17, 620, 1500], [[290, 255], .15, 700, 1200], [[250, 285, 230], .28, 560, 1600]]);
  }
  gadgetIn(k) {
    if (k === 'pig') { this.tone(420, 130, .16, 'sine', .2); this.voice([150, 210, 170], .3, .3, .16, [[[500, 700], 5, 1], [[1100, 1300], 6, .5]], { rough: [30, .6], atk: .03, rel: .1 }); }
    else if (k === 'pan') { this.noise(.5, .16, 5200, 7600, 0, { q: .7 }); this.tone(900, 860, .08, 'triangle', .12); }
    else if (k === 'toilet') { for (let i = 0; i < 9; i++) this.tone(260 + (i * 97) % 240, 150, .09, 'sine', .13, i * .09); this.noise(.9, .16, 900, 300, 0, { q: 1.2 }); }
    else if (k === 'hippo') { this.tone(300, 90, .14, 'sine', .22); this.voice([180, 240, 330], .6, .26, .3, [[[420, 620], 5, 1], [[900, 1200], 6, .4]], { atk: .1, rel: .08 }); }
    else if (k === 'pants') { for (let i = 0; i < 7; i++) this.tone(180 + i * 34, 200 + i * 40, .1, 'sawtooth', .13, i * .09); }
    else { this.noise(.18, .2, 500, 160, 0, { q: 2 }); this.tone(200, 80, .2, 'sine', .2); }
  }
  gadgetOut(k) {
    if (k === 'pig') { for (let i = 0; i < 13; i++) this.tone(108 - i * 3.4 + (i % 3) * 14, 78 - i * 2, .062, 'sawtooth', .42 * (1 - i / 18), i * .047); this.noise(.65, .34, 420, 180, 0, { q: 1.5 }); }
    else if (k === 'pan') { [523, 1318, 2093, 3210].forEach((f, i) => this.tone(f, f * .99, .9 - i * .15, 'triangle', .15 - i * .028)); this.noise(.06, .3, 2400, 1200, 0, { q: .8 }); }
    else if (k === 'toilet') { this.noise(1.1, .34, 700, 3600, 0, { q: .6 }); this.noise(.8, .16, 2600, 900, .35, { q: .8 }); this.tone(90, 320, .4, 'sine', .18); }
    else if (k === 'hippo') { this.voice([330, 300], .16, .34, 0, [[[600, 650], 5, 1], [[1800, 1900], 6, .6]], { atk: .02, rel: .04 }); this.noise(.42, .4, 3800, 1300, .17, { q: .6 }); this.voice([260, 140], .32, .4, .17, [[[700, 480], 5, 1], [[1500, 1000], 6, .6]], { rough: [34, .5], atk: .008, rel: .18 }); }
    else if (k === 'pants') { for (let i = 0; i < 6; i++) this.tone(520 - i * 50, 190 + i * 14, .11, 'triangle', .2 * (1 - i / 7), i * .085); this.noise(.05, .3, 1800, 900, 0, { q: 1 }); }
    else { this.tone(160, 920, .09, 'sine', .34); this.noise(.07, .3, 900, 2600, 0, { q: 1 }); this.tone(700, 300, .3, 'triangle', .08, .09); }
    this.noise(.5, .1, 500, 2400, .12, { q: .7 });
  }
  // celebration fanfares, one step bigger each time
  fanfare(level) {
    const N = { c: 523.25, e: 659.25, g: 784, a: 880, b: 987.77, C: 1046.5, E: 1318.5, G: 1568 }, br = (f, d, len, v = .1) => { this.tone(f, f, len, 'sawtooth', v * .55, d); this.tone(f * 1.004, f, len, 'square', v * .22, d); this.tone(f / 2, f / 2, len, 'triangle', v, d); }, ch = (fs, d, len, v) => fs.forEach(f => br(f, d, len, v)), boom = d => { this.tone(120, 38, .5, 'sine', .3, d); this.noise(.5, .2, 1800, 300, d, { q: .5 }); }, spark = (d, n = 10) => { for (let i = 0; i < n; i++) this.tone(1800 + (i * 577) % 2400, 1500, .16, 'sine', .035, d + i * .07); };
    if (level === 'par') { br(N.g, 0, .12, .09); br(N.C, .13, .3, .09); return; }
    if (level === 'birdie') { [N.c, N.e, N.g].forEach((f, i) => br(f, i * .1, .1)); ch([N.e, N.g, N.C], .32, .5, .075); spark(.35, 7); return; }
    if (level === 'eagle') { [N.g, N.g, N.g].forEach((f, i) => br(f, i * .11, .09)); ch([N.e, N.g, N.C], .36, .3, .08); ch([N.g, N.C, N.E], .7, .7, .08); boom(.36); boom(.75); spark(.7, 12); return; }
    const big = level === 'ace' ? 3 : level === 'condor' ? 2 : 1; [N.c, N.e, N.g, N.C].forEach((f, i) => br(f, i * .09, .09)); ch([N.e, N.g, N.C], .42, .32, .085); ch([N.a / 2, N.c, N.e], .8, .3, .085); ch([N.g / 2, N.b / 2, N.g], 1.15, .3, .085); ch([N.g, N.C, N.E], 1.52, 1.1, .09);
    for (let i = 0; i <= big + 1; i++) { boom(.42 + i * .62); spark(.6 + i * .6, 10); }
    if (big >= 2) { ch([N.C, N.E, N.G], 2.75, 1.2, .08); this.noise(2.4, .07, 2400, 3400, .5, { q: .4 }); } if (big === 3) { for (let i = 0; i < 26; i++) this.noise(.03, .1, 1500 + (i * 331) % 1500, 2800, .9 + i * .085 + (i % 3) * .02, { q: 1.4 }); }
  }
  chacha(kind) {
    if (kind === 'laugh') { [0, .15, .3, .45, .62].forEach((d, i) => this.voice([175 - i * 9, 150 - i * 9], .11, .42, d, [[[650, 560], 5, 1], [[1150, 1000], 6, .6]], { rough: [38, .5], atk: .012, rel: .06 })); return; }
    if (kind === 'clap') { [0, .42, .84].forEach(d => { this.noise(.05, .13, 900, 3200, d, { q: 1.2 }); this.tone(190, 120, .05, 'triangle', .05, d); }); this.voice([125, 112], .3, .3, 1.15, [[[480, 420], 5, 1], [[950, 850], 6, .5]], { rough: [32, .5], atk: .03, rel: .15 }); return; }
    const syl = [[118, 132, 112, .2], [128, 120, 105, .16], [112, 124, 98, .3]]; let d = 0;
    syl.forEach(([a, b, c, len], i) => { this.voice([a, b, c], len, .4, d, [[[520 + i * 60, 680, 520], 5, 1], [[1050, 1250 - i * 80, 980], 6, .6], [[2400, 2500], 8, .15]], { rough: [30, .35], atk: .02, rel: .09 }); d += len + .04; });
  }
  // penalty areas: the ball is lost. A short falling two-note "penalty" tag follows each one.
  hazard(kind) {
    const tag = d => { this.tone(660, 640, .12, 'triangle', .06, d); this.tone(440, 415, .22, 'triangle', .06, d + .13); };
    switch (kind) {
      case 'water': this.tone(420, 110, .14, 'sine', .14); this.noise(.5, .13, 300, 5000, .02, { q: .7 }); [.12, .2, .27, .36, .47].forEach((d, i) => this.tone(520 + i * 170, 1100 + i * 190, .06, 'sine', .04, d)); tag(.55); break;                                  // 퐁당 + bubbles
      case 'lava': this.tone(160, 60, .3, 'sine', .13); this.noise(1.0, .1, 2500, 9000, .03, { q: .6, type: 'highpass' }); [.1, .3, .5].forEach((d, i) => this.tone(130 - i * 20, 220 - i * 30, .12, 'sine', .07, d)); tag(.75); break;                                 // plop + long sizzle
      case 'icehole': this.metal(2700, [1, 1.47, 2.09], .3, .06); this.noise(.03, .07, 4000, 9000); this.tone(380, 100, .14, 'sine', .13, .07); this.noise(.45, .1, 300, 4000, .09, { q: .7 }); [.2, .3].forEach((d, i) => this.tone(700 + i * 200, 1300, .06, 'sine', .035, d)); tag(.58); break; // crack + splash
      default: // OB — referee whistle
        [0, .26].forEach((d, i) => { this.tone(2750, 2700, i ? .5 : .2, 'sine', .08, d, { vib: [38, 90], atk: .01 }); this.tone(2900, 2850, i ? .5 : .2, 'sine', .04, d, { vib: [38, 90], atk: .01 }); this.noise(i ? .5 : .2, .025, 2500, 3500, d, { q: 6 }); });
        this.tone(120, 50, .25, 'sine', .1, .78); tag(.8);
    }
  }
  // traps without a penalty: what the ball rolls into
  zone(kind) {
    switch (kind) {
      case 'sand': this.noise(.3, .11, 500, 3000, 0, { q: .6 }); this.tone(120, 60, .14, 'sine', .09); this.noise(.5, .03, 1500, 5000, .08, { q: 1.2 }); break;                         // 푹 — then grains
      case 'mud': this.tone(150, 70, .2, 'sine', .11, 0, { vib: [14, 30] }); this.noise(.22, .1, 180, 1300, 0, { q: 2.5 }); this.tone(300, 620, .07, 'sine', .05, .17); this.noise(.1, .05, 400, 1500, .16, { q: 3 }); break; // 철퍽
      case 'snow': [0, .05, .11, .18].forEach((d, i) => this.noise(.05, .16 - i * .024, 1400, 4200, d, { q: 4 })); this.tone(110, 60, .12, 'sine', .11); break;                     // 뽀드득
      case 'slick': this.tone(520, 1500, .28, 'sine', .09, 0, { atk: .03 }); this.noise(.3, .06, 3000, 8000, 0, { q: 1.5 }); break;                                                    // 슈웅
      case 'wind': this.noise(.9, .2, 500, 1600, 0, { q: 1.3, atk: .22 }); this.noise(.8, .1, 1500, 3200, .1, { q: 3, atk: .25 }); this.tone(520, 380, .8, 'sine', .03, .05, { atk: .3, vib: [5, 40] }); break; // whoosh
      case 'conveyor': this.tone(82, 78, .5, 'sawtooth', .11, 0, { lp: 420, atk: .04 }); [0, .09, .18, .27, .36].forEach(d => { this.tone(1100, 700, .02, 'square', .04, d, { lp: 3000 }); this.noise(.02, .07, 1800, 4000, d); }); break; // motor + rollers
      default: this.tone(300, 200, .1, 'sine', .05);
    }
  }
  // the ball dropping into the cup: "땡-그랑" (struck cup rim, bell ring, rattle, thud)
  sink(power = 0) {
    this.tone(210, 70, .1, 'sine', .1);                                         // ball hits the cup floor: thud
    this.noise(.05, .08, 500, 2500, .02);
    this.metal(1650, [1, 2.76, 5.4], .75, .1, .02);                              // 땡 — bright rim ring
    this.metal(1110, [1, 2.76, 5.4, 8.9], .9, .08, .1);                          // 그랑 — lower, longer ring
    [.15, .25, .33, .39, .43].forEach((d, i) => { this.metal(2300 + i * 130, [1, 1.7], .09, .05 * (1 - i * .15), d); this.noise(.025, .035, 2500, 6000, d); }); // coin-like rattle settling
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f, .3, 'sine', .05, .5 + i * .08)); // little cheer
    this.tone(262, 262, .5, 'triangle', .035, .5);
  }
  clear() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, .22, 'triangle', .05, i * .09)); }
  // ball grazes the cup edge and spins out: metal "tik", a short whirr around the rim, a small disappointed sigh
  rim(p = .5) {
    this.metal(2000, [1, 2.3], .25, .07);
    [.05, .1, .15].forEach((d, i) => this.tone(2300 - i * 250, 2000 - i * 250, .04, 'square', .02, d, { bp: 3000, q: 4 }));
    this.noise(.22, .04, 1200, 3800, .03, { q: 3 });
    this.tone(520, 330, .35, 'triangle', .04, .22, { lp: 1200, vib: [5, 8] });
  }
  // time over: buzzer, then a sad trombone "wah-wah-wah-waaaah" and a low thud
  timeUp() {
    this.tone(120, 100, .45, 'square', .06, 0, { lp: 600 }); this.tone(124, 104, .45, 'sawtooth', .04, 0, { lp: 500 });
    const n = [[415, .3], [392, .3], [370, .3], [349, 1.0]];
    let t = .45; n.forEach(([f, d], i) => { const last = i === n.length - 1; this.tone(f, last ? f * .88 : f * .985, d, 'sawtooth', .075, t, { lp: 500, lpEnd: last ? 220 : 900, q: 2, atk: .04, vib: last ? [5.5, 7] : undefined }); this.tone(f / 2, f / 2 * (last ? .88 : .985), d, 'triangle', .05, t, { atk: .04 }); t += d + .02; });
    this.tone(70, 35, .9, 'sine', .1, t - .35); this.noise(1.0, .04, 100, 500, t - .3, { type: 'lowpass' });
  }
}
