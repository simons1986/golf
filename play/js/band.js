// A small synthesised "band": drums, bass, electric/clean guitar, keys, pads, synth arps, a lead and extra sessions (strings, brass, organ, choir ...).
// One arrangement per world (6 styles) plus hip-hop and trap, 16 bars that build up in four sections, looped.
// Pure WebAudio, no audio files. Band(ctx, dest) can run on an OfflineAudioContext too (used by the tests).
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const MAJ = [0, 4, 7], MIN = [0, 3, 7], M7 = [0, 3, 7, 10], D7 = [0, 4, 7, 10], MJ7 = [0, 4, 7, 11];
const PENT_MAJ = [0, 2, 4, 7, 9], PENT_MIN = [0, 3, 5, 7, 10];

// mix[section] = [drums, bass, chords, arp, lead, extra]; sections are 4 bars each (16 bars total). 5-number rows still work (extra = 0).
// drums: k s h o g c sh b r tb = patterns (16 steps); '<name>2' is the variation used on odd bars; drums.min = { pattern: first section }.
// extras: [{ v: voice, pat: 16-step pattern, vol, min: first section, when: 'end'|'odd' }] - the extra instruments that join in sections 2-3.
export const STYLES = {
  forest: { name: 'Forest Folk-Rock', bpm: 104, sw8: 0, sw16: .1, root: 55, scale: PENT_MAJ, leadBase: 67, crash: .3, fill: 'tom',
    chords: [{ r: 0, q: MAJ }, { r: 9, q: MIN }, { r: 5, q: MAJ }, { r: 7, q: MAJ }],
    drums: { k: 'x.....x...x.....', k2: 'x.....x...x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', h2: 'x.x.x.x.x.x.xxx.', sh: '.xxx.xxx.xxx.xxx', c: '..............g.', tb: '....x.......x...', min: { tb: 2 } },
    bass: 'r..r..5.r..r.5o.', bassCfg: { cut: 650, len: 2, vol: .5 },
    comp: 'x.....x...x.....', compVoice: 'keys', compVol: .13,
    arp: '0.1.2.1.0.1.2.3.', arpVoice: 'pick', arpVol: .2,
    lead: { v: { type: 'triangle', lp: 3600, vib: [5.5, 14], atk: .03, vol: .17, send: .25, harm: .25 },
      A: ['5-..3.4.5---3.2.', '3-..4.3.2---0.2.', '4-..5.6.5---4.3.', '2-..3.4.3-2-1---'], B: ['5.6.7.6.5.3.5...', '4.3.2.3.4---3.2.', '5.6.5.4.3.4.5...', '3.2.3.4.2---1---'] },
    extras: [{ v: 'marimba', pat: '0...2...1...2.3.', vol: .2 }, { v: 'strings', pat: 'L...............', vol: .12, min: 2 }],
    mix: [[.7, .8, 0, .8, 0, 0], [.9, .9, .6, .9, 0, 0], [1, 1, .7, 1, .9, .8], [1, 1, .8, 1, 1, 1]], verb: .22, dly: .12 },
  village: { name: 'Cat Town Jazz-Funk', bpm: 98, sw8: .62, sw16: .14, root: 60, scale: PENT_MAJ, leadBase: 72, crash: .25, fill: 'snare',
    chords: [{ r: 2, q: M7 }, { r: 7, q: D7 }, { r: 0, q: MJ7 }, { r: 9, q: D7 }],
    drums: { k: 'x.....x...x..x..', k2: 'x....x....x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', g: '..g...g..g..g...', g2: '.g...g..g....g..', c: '................', r: 'x...x.x.x...x.x.', min: { r: 2 } },
    bass: 'r..5..3..5.o.7..', bassCfg: { cut: 520, len: 2, vol: .55 },
    comp: '..x....x....x...', compVoice: 'keys', compVol: .15,
    arp: '..x..x..x..x..x.', arpVoice: 'chop', arpVol: .12,
    lead: { v: { type: 'square', lp: 2300, vib: [5, 10], atk: .02, vol: .075, send: .3, harm: 0 },
      A: ['3..-5.4.3...2.0.', '2...3.2.1.-.1.2.', '3..-5.6.5.-.3...', '4.-.3.2.2...3...'], B: ['5.6.5.3.5...3.2.', '3.2.1.2.3...2.3.', '5.-.6.7.5.-.3.2.', '4.3.2.0.2.0.-...'] },
    extras: [{ v: 'conga', pat: 'l..h.g..l.h.g.h.', vol: .3 }, { v: 'brass', pat: '..x......x......', vol: .12, min: 2 }],
    mix: [[.8, .8, .7, 0, 0, 0], [.95, .9, .8, .8, 0, 0], [1, 1, .8, .8, 1, .9], [1, 1, 1, 1, 1, 1]], verb: .2, dly: .14 },
  water: { name: 'Rapids Rock', trim: .75, bpm: 128, sw8: 0, sw16: 0, root: 52, scale: PENT_MAJ, leadBase: 64, crash: true, fill: 'snare',
    chords: [{ r: 0, q: MAJ }, { r: 9, q: MIN }, { r: 5, q: MAJ }, { r: 7, q: MAJ }],
    drums: { k: 'x.......x.x.....', k2: 'x.x.....x.x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', h2: 'x.x.x.x.x.x.xxxx', o: '..............o.', o2: '......o.......o.', c: '................', r: 'x...x...x...x...', min: { r: 3 } },
    bass: 'r.r.r.r.r.r.o.r5', bassCfg: { cut: 900, len: 1.6, vol: .55 },
    comp: 'X.xxX.xxX.xxX.xx', compVoice: 'power', compVol: .16,
    arp: '................', arpVoice: 'none', arpVol: 0,
    lead: { v: { type: 'sawtooth', lp: 4200, vib: [5.5, 20], atk: .015, vol: .15, send: .2, dist: true, harm: 0 },
      A: ['5...3.5.7---5.3.', '4...3.4.5---3.4.', '5...3.5.4---3.1.', '3...2.3.1---2.3.'], B: ['7.5.3.5.7---5.7.', '5.4.3.4.5---4.3.', '5.7.5.4.3.4.5...', '3.2.1.2.3---1.2.'] },
    extras: [{ v: 'organ', pat: 'L...............', vol: .1 }, { v: 'brass', pat: 'x.....x.....x...', vol: .1, min: 3 }],
    mix: [[.9, .9, .75, 0, 0, 0], [1, 1, .95, 0, 0, 0], [1, 1, 1, 0, .8, .8], [1, 1, 1, 0, 1, 1]], verb: .16, dly: .12 },
  snow: { name: 'Snow Synth-Pop', trim: 1.35, bpm: 118, sw8: 0, sw16: 0, root: 62, scale: PENT_MAJ, leadBase: 74, crash: true, fill: 'snare',
    chords: [{ r: 0, q: MAJ }, { r: 9, q: MIN }, { r: 5, q: MAJ }, { r: 7, q: MAJ }],
    drums: { k: 'x...x...x...x...', s: '....c.......c...', h: '..x...x...x...x.', h2: '..x...x...x..xxx', b: 'x.x.x.x.x.x.x.x.', sh: '.xxx.xxx.xxx.xxx', min: { sh: 2 } },
    bass: '..r...r...r...r.', bassCfg: { cut: 800, len: 1.5, vol: .5 },
    comp: 'x...............', compVoice: 'pad', compVol: .1,
    arp: '0123210301232103', arpVoice: 'synth', arpVol: .1,
    lead: { v: { type: 'sine', lp: 6000, vib: [5, 6], atk: .005, vol: .13, send: .35, partials: [1, 2.76, 5.4], decayLead: .5 },
      A: ['3...2.0.2...3...', '4...3.2.3...4...', '3...0.2.0...3...', '3...4.3.2...1...'], B: ['5.4.3.2.3.4.5...', '4.3.2.3.4.3.2...', '0.3.4.3.0.2.0...', '3.4.3.4.3.2.3...'] },
    extras: [{ v: 'glock', pat: '2...1...0...1...', vol: .16 }, { v: 'choir', pat: 'L...............', vol: .1, min: 2 }],
    mix: [[.9, .8, .6, 0, 0, 0], [1, .9, .7, .8, 0, 0], [1, 1, .8, 1, .9, .8], [1, 1, .9, 1, 1, 1]], verb: .26, dly: .22 },
  sky: { name: 'Sky High Electro-Rock', trim: 1.03, bpm: 132, sw8: 0, sw16: 0, root: 57, scale: PENT_MAJ, leadBase: 69, crash: true, fill: 'tom',
    chords: [{ r: 0, q: MAJ }, { r: 7, q: MAJ }, { r: 9, q: MIN }, { r: 5, q: MAJ }],
    drums: { k: 'x...x...x...x...', k2: 'x...x...x...x..x', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '......o.......o.', sh: '.x.x.x.x.x.x.x.x', min: { sh: 2 } },
    bass: 'r.o.r.o.r.o.r.o.', bassCfg: { cut: 1100, len: 1.5, vol: .5 },
    comp: 'x..x..x...x..x..', compVoice: 'stab', compVol: .12,
    arp: '0.1.2.1.0.1.2.3.', arpVoice: 'synth', arpVol: .075,
    lead: { v: { type: 'sawtooth', lp: 4800, vib: [5.5, 16], atk: .012, vol: .1, send: .38, harm: 0, detune: 9 },
      A: ['5..-3.5.6...5.3.', '3..-2.3.4...3.2.', '4..-2.4.5...4.2.', '3..-1.3.4...1.0.'], B: ['5.6.7.6.5.3.5...', '3.5.6.5.3.2.3...', '4.5.6.5.4.2.4...', '3.2.1.2.3.1.0...'] },
    extras: [{ v: 'strings', pat: 'S...............', vol: .12 }, { v: 'brass', pat: 'x..x..x...x..x..', vol: .1, min: 3 }],
    mix: [[.8, .8, .6, 0, 0, 0], [1, .9, .85, 0, 0, 0], [1, 1, 1, .8, .9, .8], [1, 1, 1, 1, 1, 1]], verb: .24, dly: .24 },
  space: { name: 'Space Synthwave', bpm: 108, sw8: 0, sw16: 0, root: 57, scale: PENT_MIN, leadBase: 69, crash: true, fill: 'tom',
    chords: [{ r: 0, q: MIN }, { r: 8, q: MAJ }, { r: 3, q: MAJ }, { r: 10, q: MAJ }],
    drums: { k: 'x.......x.x.....', k2: 'x.....x.x.x.....', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', o: '..............o.' },
    bass: 'rrrrrrrrrrrrrrrr', bassCfg: { cut: 520, len: .9, vol: .45 },
    comp: 'x...............', compVoice: 'pad', compVol: .12,
    arp: '0123210123210123', arpVoice: 'synth', arpVol: .085,
    lead: { v: { type: 'sawtooth', lp: 3200, vib: [4.5, 18], atk: .04, vol: .09, send: .5, harm: 0, detune: 7 },
      A: ['5-..3.5.3---1.0.', '4-..2.4.1---2.0.', '5-..4.5.3---4.3.', '4-..3.2.3---0.2.'], B: ['7.5.6.5.3.1.3...', '4.3.2.3.4.2.0...', '5.6.5.4.3.4.5...', '4.2.3.4.3.1.2...'] },
    extras: [{ v: 'choir', pat: 'L...............', vol: .1 }, { v: 'riser', pat: 'r...............', vol: .5, when: 'end', min: 1 }],
    mix: [[.8, .8, .8, .5, 0, 0], [.95, .9, .8, .8, 0, .6], [1, 1, 1, .9, .8, .9], [1, 1, 1, 1, 1, 1]], verb: .34, dly: .4 },
  // ---- hip-hop: A minor, Am7 - Dm7 - G7 - Cmaj7
  hiphop: { name: 'Boom-Bap Hip-Hop', bpm: 90, sw8: .35, sw16: .2, root: 57, scale: PENT_MIN, leadBase: 69, crash: .35, fill: 'snare', crackle: .55, compLp: 2400,
    chords: [{ r: 0, q: M7 }, { r: 5, q: M7 }, { r: 10, q: D7 }, { r: 3, q: MJ7 }],
    drums: { k: 'x..x......x.x...', k2: 'x....x....x..x..', s: '....X.......X...', s2: '....X.......X.g.', h: 'x.x.x.x.x.x.x.x.', h2: 'x.x.x.x.x.x.x.xx', o: '..............o.', g: '.......g.....g..', g2: '..g....g.....g.g', c: '..........g.....' },
    bass: 'r..r......r.R...', bassVoice: '808', bassCfg: { cut: 0, len: 3, vol: .62 },
    comp: 'x......x..x.....', compVoice: 'keys', compVol: .17,
    arp: '................', arpVoice: 'none', arpVol: 0,
    lead: { v: { type: 'triangle', lp: 2500, vib: [5, 12], atk: .03, vol: .15, send: .32, harm: .3 },
      A: ['3...1.0.1...3...', '2...0.2.4...2...', '4...2.4.2...0...', '1...3.4.3...1...'], B: ['5.4.3.1.0.1.3...', '4.2.0.2.4.2.0...', '4.2.4.5.4.2.0...', '3.1.0.1.3...1.0.'] },
    extras: [{ v: 'horn', pat: 'x.........x.....', vol: .14 }, { v: 'scratch', pat: '............s...', vol: .3, when: 'end' }],
    mix: [[1, .9, .7, 0, 0, 0], [1, 1, .8, 0, 0, 0], [1, 1, .9, 0, .9, .8], [1, 1, 1, 0, 1, 1]], verb: .2, dly: .18 },
  // ---- trap: C minor, Cm - Ab - Eb - Bb, half-time
  trap: { name: 'Trap Night', trim: .9, clapLayer: true, bpm: 140, sw8: 0, sw16: 0, root: 48, scale: PENT_MIN, leadBase: 72, crash: .45, fill: 'snare',
    chords: [{ r: 0, q: MIN }, { r: 8, q: MAJ }, { r: 3, q: MAJ }, { r: 10, q: MAJ }],
    drums: { k: 'x.....x...x.....', k2: 'x.....x...x...x.', s: '........c.......', s2: '........c......c', h: 'x.xxx.x.x.xxx.xr', h2: 'x.x.xxx.x.x.xrdr', o: '..............o.', c: '........x.......' },
    bass: 'R.........r..5..', bassVoice: '808', bassCfg: { cut: 0, len: 5, vol: .6 },
    comp: 'x...............', compVoice: 'pad', compVol: .12,
    arp: '................', arpVoice: 'none', arpVol: 0,
    lead: { v: { type: 'sine', lp: 7000, vib: [5, 5], atk: .003, vol: .12, send: .4, partials: [1, 2.76, 5.4], decayLead: .6 },
      A: ['3.-.4.3.1.......', '4.-.1.0.1.......', '3.-.4.3.2.......', '2.-.3.2.0.......'], B: ['3.3.4.3.1.0.1...', '4.1.0.1.4.1.0...', '3.4.3.2.1.0.1...', '2.3.2.0.3.2.0...'] },
    extras: [{ v: 'choir', pat: 'L...............', vol: .1, min: 2 }, { v: 'riser', pat: 'r...............', vol: .5, when: 'end', min: 1 }],
    mix: [[1, .9, .8, 0, 0, 0], [1, 1, .9, 0, .8, .5], [1, 1, 1, 0, 1, .9], [1, 1, 1, 0, 1, 1]], verb: .3, dly: .3 },
};
// playback modes of BandPlayer: 'auto' = the style follows the world, otherwise one fixed style for every hole
export const MODES = ['auto', 'hiphop', 'trap'];

function impulse(ctx, secs, decay) {
  const n = ctx.sampleRate * secs | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}

export class Band {
  constructor(ctx, dest) {
    this.ctx = ctx; const c = ctx;
    this.out = c.createGain(); this.lvl = .175; this.out.gain.value = this.lvl;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = .5;
    this.out.connect(this.lp); this.lp.connect(dest);
    this.dry = c.createGain(); this.dry.connect(this.out);
    this.verbIn = c.createGain(); this.verb = c.createConvolver(); this.verb.buffer = impulse(c, 1.7, 2.6); this.verbIn.connect(this.verb); this.verb.connect(this.out);
    this.dlyIn = c.createGain(); this.dly = c.createDelay(1.5); this.dlyFb = c.createGain(); this.dlyFb.gain.value = .36; this.dlyLp = c.createBiquadFilter(); this.dlyLp.type = 'lowpass'; this.dlyLp.frequency.value = 2600;
    this.dlyIn.connect(this.dly); this.dly.connect(this.dlyLp); this.dlyLp.connect(this.dlyFb); this.dlyFb.connect(this.dly); this.dlyLp.connect(this.out); this.dlyLp.connect(this.verbIn);
    // electric guitar amp: gain -> highpass -> tanh clipper -> speaker-ish lowpass
    this.gtrIn = c.createGain(); const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
    const sh = c.createWaveShaper(), cv = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; cv[i] = Math.tanh(x * 22) * .8; } sh.curve = cv; sh.oversample = '4x';
    const cab = c.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 3300; cab.Q.value = .8; const mid = c.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1300; mid.gain.value = 3;
    this.gtrOut = c.createGain(); this.gtrOut.gain.value = .5; this.gtrIn.connect(hp); hp.connect(sh); sh.connect(cab); cab.connect(mid); mid.connect(this.gtrOut); this.gtrOut.connect(this.dry); this.gtrOut.connect(this.verbIn);
    const n = c.sampleRate * 2 | 0, nb = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = nb;
    this.lite = false; this.style = null; this.key = null; this.pending = null; this.step = 0; this.nextT = 0; this.stepDur = .15;
  }

  setLite(on) { if (on === this.lite) return; this.lite = on; try { if (on) this.verb.disconnect(); else this.verb.connect(this.out); } catch { } }
  // ------------------------------------------------------------ transport
  setStyle(key) { this.pending = key; }
  _apply(key) {
    this.key = key; const s = this.style = STYLES[key] || STYLES.forest; this.stepDur = 60 / s.bpm / 4;
    this.lvl = .175 * (s.trim || 1); this.verbIn.gain.value = s.verb; this.dlyIn.gain.value = 1; this.dly.delayTime.value = this.stepDur * 3; // dotted-eighth echo
  }
  start(t0) { this.step = 0; this.nextT = t0; if (this.pending) { this._apply(this.pending); this.pending = null; } else if (!this.style) this._apply('forest'); }
  pump(until) {
    while (this.nextT < until) {
      if (this.step % 16 === 0 && this.pending) { const same = this.pending === this.key; this._apply(this.pending); this.pending = null; if (!same) { this.step = 0; this.crash(this.nextT, .9); } }
      this.play(this.step, this.nextT); this.nextT += this.stepDur; this.step++;
    }
  }
  setMuffled(on, t) { this.lp.frequency.setTargetAtTime(on ? 520 : 20000, t, .08); this.out.gain.setTargetAtTime(on ? this.lvl * .6 : this.lvl, t, .1); }
  fadeOut(t, secs = .35) { this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(.0001, t, secs / 3); }
  fadeIn(t, secs = .4, level = this.lvl) { this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(.0001, t); this.out.gain.linearRampToValueAtTime(level, t + secs); }

  // ------------------------------------------------------------ the arrangement
  play(step, t0) {
    const st = this.style, s16 = step % 16, bar = (step >> 4) % 16, sec = bar >> 2, ch = st.chords[bar & 3], mx = st.mix[sec], sd = this.stepDur, lite = this.lite, odd = bar & 1;
    const t = t0 + (s16 % 4 === 2 ? st.sw8 * sd : 0) + (s16 % 2 === 1 ? st.sw16 * sd : 0), vr = () => .9 + Math.random() * .2;
    const chordMidi = () => { const rt = st.root + ch.r, base = 55 + (((rt - 55) % 12) + 12) % 12; return ch.q.map(x => base + x); };
    // drums: patterns have an odd-bar variant ('<name>2') and can join in later (drums.min)
    const D = st.drums, dv = mx[0];
    if (dv > 0) {
      const P = n => { const m = D.min && D.min[n]; if (m != null && sec < m) return null; return (odd && D[n + '2']) || D[n]; };
      const sym = n => { const pt = P(n), c = pt && pt[s16]; return c && c !== '.' ? c : null; };
      const accent = s16 % 4 === 0 ? 1.12 : s16 % 2 ? .82 : 1;
      const fs = (bar & 3) === 3 && sec >= 1 ? (bar === 15 ? 8 : 12) : 99, fillOn = !!st.fill && s16 >= fs;
      const kc = sym('k'); if (kc) this.kick(t, .95 * dv * (kc === 'g' ? .5 : 1) * vr());
      if (!fillOn) {
        const sc = sym('s');
        if (sc === 'x') this.snare(t, .75 * dv * vr());
        else if (sc === 'X') { this.snare(t, .95 * dv * vr()); this.rim(t, .5 * dv); }
        else if (sc === 'c') { this.clap(t, .8 * dv * vr()); if (st.clapLayer) this.snare(t, .4 * dv * vr()); }
        else if (sc === 'g') this.ghost(t, .8 * dv * vr());
        const rc = sym('c'); if (rc) this.rim(t, .4 * dv * (rc === 'g' ? .5 : 1) * vr());
      } else {
        const n = 16 - fs, k = s16 - fs, fv = (st.fill === 'tom' ? [1, 3, 2, 0] : [0, 2, 3, 1])[(bar >> 2) & 3], cres = .35 + .65 * (k + 1) / n;
        const TOMS = [300, 262, 228, 196, 168, 144, 122, 102], tf = TOMS[8 - n + k];
        if (fv === 0) this.snare(t, cres * dv);
        else if (fv === 1) this.tom(t, tf, .8 * dv);
        else if (fv === 2) { if (k % 2 === 0) { this.tom(t, tf, .75 * dv); if (k === 0) this.kick(t, .8 * dv); } else this.snare(t, (.4 + .5 * cres) * dv); }
        else { if (k % 4 === 0) this.kick(t, .8 * dv); this.snare(t, (k % 4 === 2 ? .75 : cres * .6) * dv); if (k === n - 1) this.tom(t, 110, .8 * dv); }
        if (k === 0 && fv !== 2 && fv !== 3) this.kick(t, .8 * dv);
      }
      const gc = sym('g'); if (gc) this.ghost(t, .35 * dv * vr());
      if (!fillOn) {
        const hc = sym('h');
        if (hc && !(lite && s16 % 2 && D.h === 'xxxxxxxxxxxxxxxx')) {
          const hv = .7 * dv * accent * vr();
          if (hc === 'g') this.hat(t, hv * .55);
          else if (lite || hc === 'x') this.hat(t, hv);
          else if (hc === 'r') { this.hat(t, hv); this.hat(t + sd * .5, hv * .6); }
          else if (hc === 'd') { this.hat(t, hv); this.hat(t + sd / 3, hv * .65); this.hat(t + sd * 2 / 3, hv * .8); }
        }
      }
      if (sym('o')) this.hatOpen(t, .6 * dv * vr()); if (sym('sh')) this.shaker(t, .6 * dv * accent * vr()); if (sym('b')) this.bells(t, .7 * dv * vr());
      if (sym('r')) this.ride(t, .6 * dv * accent * vr()); if (sym('tb')) this.tamb(t, .6 * dv * vr());
      if (st.crash && s16 === 0 && (bar & 3) === 0 && (bar === 0 || sec >= 1)) this.crash(t, (bar % 8 === 0 ? .55 : .38) * (st.crash === true ? 1 : +st.crash + .15) * dv);
    }
    if (st.crackle && !lite && Math.random() < st.crackle) this._noise(t + Math.random() * sd, .01 + Math.random() * .015, 'highpass', 2500 + Math.random() * 3000, .5, .03 + Math.random() * .05);
    // bass
    if (mx[1] > 0) {
      const c = st.bass[s16]; if (c && c !== '.' && !(lite && st.bassCfg.len < 1 && s16 % 2)) {
        const pc = (st.root + ch.r) % 12, r = 36 + pc, n = c === 'r' || c === 'R' ? r : c === '5' ? r + 7 : c === 'o' ? r + 12 : c === '3' ? r + ch.q[1] : c === '7' ? r + (ch.q[3] ?? 10) : r;
        if (st.bassVoice === '808') { let m = n; while (m > 43) m -= 12; this.bass808(t, m, sd * st.bassCfg.len, st.bassCfg.vol * mx[1] * vr(), c === 'R'); }
        else this.bass(t, n, sd * st.bassCfg.len, st.bassCfg.vol * mx[1] * vr(), st.bassCfg.cut);
      }
    }
    // chord comping
    if (mx[2] > 0) {
      const c = st.comp[s16]; if (c && c !== '.') {
        const v = mx[2] * st.compVol * (c === 'X' ? 1.15 : 1) * vr();
        if (st.compVoice === 'power') this.power(t, 40 + ((st.root + ch.r - 4 + 120) % 12), c === 'X' ? sd * 3.4 : sd * .8, v, c === 'x');
        else if (st.compVoice === 'keys') this.keys(t, chordMidi(), sd * 6, v, st.compLp);
        else if (st.compVoice === 'pad') this.pad(t, chordMidi(), sd * 16, v);
        else if (st.compVoice === 'stab') this.stab(t, chordMidi(), sd * 2.4, v);
      }
    }
    // arpeggio / chops
    if (mx[3] > 0 && st.arpVoice !== 'none') {
      const c = st.arp[s16]; if (c && c !== '.' && !(lite && st.arpVoice === 'synth' && s16 % 2)) {
        const v = mx[3] * st.arpVol * vr(), tn = chordMidi();
        if (st.arpVoice === 'chop') this.chop(t, [tn[1], tn[3] ?? tn[2] + 12], v);
        else { const d = +c, n = tn[d % tn.length] + 12 * Math.floor(d / tn.length) + 12; if (st.arpVoice === 'pick') this.pick(t, n, v); else this.pluck(t, n, sd * 1.7, v); }
      }
    }
    // lead melody
    if (mx[4] > 0) {
      const ph = ((sec & 1) ? st.lead.B : st.lead.A)[bar & 3], c = ph[s16];
      if (c && c !== '.' && c !== '-') {
        let len = 1; while (s16 + len < 16 && ph[s16 + len] === '-') len++;
        const i = +c, m = st.leadBase + 12 * Math.floor(i / 5) + st.scale[i % 5];
        this.lead(t, m, sd * len * .96, mx[4], st.lead.v);
      }
    }
    // extra sessions (strings, brass, organ, choir, marimba, congas, risers, scratches ...); skipped in lite mode
    if (mx[5] > 0 && !lite && st.extras) {
      const tn = chordMidi(), end = (bar & 3) === 3;
      for (const ex of st.extras) {
        if (ex.min != null && sec < ex.min) continue;
        if (ex.when === 'end' && !end) continue;
        if (ex.when === 'odd' && !odd) continue;
        const c = ex.pat[s16]; if (!c || c === '.') continue;
        this._extra(ex.v, c, t, tn, ex.vol * mx[5] * vr(), sd);
      }
    }
  }
  _extra(v, c, t, tn, vol, sd) {
    const up = (n, o) => n + 12 * o, i = +c;
    switch (v) {
      case 'marimba': { const n = tn[i % tn.length] + 12 * Math.floor(i / tn.length) + 12; this.marimba(t, n, vol); break; }
      case 'glock': { const n = tn[i % tn.length] + 24; this.glock(t, n, vol); break; }
      case 'strings': this.strings(t, tn, sd * 16, vol, c === 'S'); break;
      case 'organ': this.organ(t, tn, sd * 16, vol); break;
      case 'choir': this.choir(t, tn, sd * 16, vol); break;
      case 'brass': this.brass(t, tn, sd * 2.2, vol); break;
      case 'horn': this.horn(t, tn, sd * 1.6, vol); break;
      case 'conga': this.conga(t, c, vol); break;
      case 'riser': this.riser(t, sd * 16, vol); break;
      case 'scratch': this.scratch(t, vol); break;
    }
  }

  // ------------------------------------------------------------ voices
  _noise(t, dur, type, f, q, vol, dst, f2) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dst || this.dry); s.start(t, Math.random() * 1.4); s.stop(t + dur + .03);
  }
  _osc(type, f, t, dur, dst, detune = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(dst); o.start(t); o.stop(t + dur); return o; }
  _env(t, a, peak, hold, rel) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a); g.gain.setValueAtTime(Math.max(.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + rel); g.end = t + a + hold + rel + .02; return g; }

  kick(t, v = 1) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(46, t + .12);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .34); o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + .36);
    this._noise(t, .02, 'highpass', 2500, .7, .22 * v);
  }
  snare(t, v = 1) { this._noise(t, .2, 'bandpass', 2100, .7, .5 * v); this._noise(t, .09, 'highpass', 5000, .6, .22 * v); const o = this.ctx.createOscillator(), g = this._env(t, .002, .5 * v, 0, .11); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + .1); o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + .15); this.verbSend(g, .35); }
  clap(t, v = 1) { [0, .011, .024].forEach(d => this._noise(t + d, d === .024 ? .16 : .03, 'bandpass', 1500, 1.1, .38 * v)); this._noise(t + .024, .2, 'bandpass', 1500, 1, .1 * v, this.verbIn); }
  rim(t, v = 1) { const g = this._env(t, .001, .1 * v, 0, .025); g.connect(this.dry); this._osc('square', 1700, t, .06, g); this._noise(t, .03, 'bandpass', 3000, 2, .15 * v); }
  ghost(t, v = 1) { this._noise(t, .07, 'bandpass', 2000, .8, .2 * v); }
  hat(t, v = 1) { this._noise(t, .04, 'highpass', 7500, .8, .2 * v); }
  hatOpen(t, v = 1) { this._noise(t, .26, 'highpass', 7000, .8, .17 * v); }
  shaker(t, v = 1) { this._noise(t, .055, 'bandpass', 6500, 1.5, .14 * v); }
  bells(t, v = 1) { this._noise(t, .06, 'highpass', 9000, 1, .06 * v); [5200, 7400].forEach(f => { const g = this._env(t, .001, .03 * v, 0, .22); g.connect(this.dry); this._osc('sine', f, t, .3, g); }); }
  crash(t, v = 1) { this._noise(t, 1.6, 'highpass', 5200, .6, .32 * v, this.dry, 3800); this._noise(t, .5, 'bandpass', 8000, .5, .12 * v); }
  tom(t, f, v = 1) { const o = this.ctx.createOscillator(), g = this._env(t, .003, .7 * v, 0, .26); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .2); o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + .3); this._noise(t, .04, 'bandpass', 1200, 1, .15 * v); }
  verbSend(node, amt) { if (this.lite) return; const s = this.ctx.createGain(); s.gain.value = amt; node.connect(s); s.connect(this.verbIn); }

  bass(t, midi, dur, v, cut) {
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .006, v * .55, Math.max(.02, dur * .55), Math.max(.06, dur * .4));
    f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut * 2.6, t); f.frequency.exponentialRampToValueAtTime(cut * .7, t + .16); f.connect(g); g.connect(this.dry);
    const L = g.end - t; this._osc('sawtooth', hz(midi), t, L, f); this._osc('sine', hz(midi), t, L, f); if (!this.lite) this._osc('square', hz(midi), t, L, f, 4);
  }
  power(t, root, dur, v, mute) { // distorted power chord (root, fifth, octave)
    const g = this._env(t, .004, v * 1.1, mute ? .03 : dur * .8, mute ? .05 : .25); g.connect(this.gtrIn);
    const L = g.end - t; for (const [iv, dt] of (this.lite ? [[0, 0], [7, 0], [12, 0]] : [[0, -5], [0, 6], [7, -4], [7, 5], [12, 0]])) this._osc('sawtooth', hz(root + 12 + iv), t, L, g, dt);
  }
  keys(t, notes, dur, v, lp) { // electric-piano style FM (lp = dusty low-pass for the hip-hop sample feel)
    const fl = lp ? this.ctx.createBiquadFilter() : null; if (fl) { fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = .5; fl.connect(this.dry); }
    notes.forEach((n, i) => {
      const c = this.ctx, f = hz(n), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = this._env(t + i * .008, .004, v * .5, .02, dur + .5);
      car.frequency.value = f; mod.frequency.value = f; mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * .12, t + .5); mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(fl || this.dry); this.verbSend(g, .4);
      const e = g.end; car.start(t); mod.start(t); car.stop(e); mod.stop(e);
    });
  }
  pad(t, notes, dur, v) {
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .5, v * .3, dur * .6, .9); f.type = 'lowpass'; f.Q.value = .6; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + dur * .6); f.connect(g); g.connect(this.dry); this.verbSend(g, .5);
    const L = g.end - t; notes.forEach(n => (this.lite ? [0] : [-9, 9]).forEach(d => this._osc('sawtooth', hz(n), t, L, f, d)));
  }
  stab(t, notes, dur, v) { // bright synth chord stab
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .004, v * .3, dur * .25, dur * .7); f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(900, t + dur); f.connect(g); g.connect(this.dry); this.verbSend(g, .4);
    const L = g.end - t; notes.forEach(n => (this.lite ? [0] : [-12, 0, 12]).forEach(d => this._osc('sawtooth', hz(n), t, L, f, d)));
  }
  pick(t, midi, v) { // clean guitar pluck
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .002, v * .5, 0, .45); f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(900, t + .3); f.connect(g); g.connect(this.dry); this.verbSend(g, .35);
    const L = g.end - t; this._osc('triangle', hz(midi), t, L, f); if (!this.lite) this._osc('sawtooth', hz(midi), t, L, f, 3);
  }
  pluck(t, midi, dur, v) { // synth arp
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .003, v * .5, dur * .3, dur * .8); f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(500, t + dur); f.connect(g); g.connect(this.dry); this.verbSend(g, .35); const s = c.createGain(); s.gain.value = .5; g.connect(s); s.connect(this.dlyIn);
    const L = g.end - t; (this.lite ? [0] : [-7, 7]).forEach(d => this._osc('sawtooth', hz(midi), t, L, f, d));
  }
  chop(t, notes, v) { // muted funk guitar scratch
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .002, v * .6, .015, .05); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 1.4; f.connect(g); g.connect(this.dry);
    notes.forEach(n => this._osc('sawtooth', hz(n + 12), t, .1, f)); this._noise(t, .04, 'bandpass', 3000, 1, v * .2);
  }
  ride(t, v = 1) { this._noise(t, .32, 'highpass', 6500, .8, .09 * v); const g = this._env(t, .001, .05 * v, 0, .3); g.connect(this.dry); this._osc('sine', 4300, t, .35, g); }
  tamb(t, v = 1) { this._noise(t, .05, 'highpass', 8000, 1, .13 * v); this._noise(t + .02, .08, 'highpass', 8500, 1, .1 * v); }
  bass808(t, midi, dur, v, glide) { // long sub bass with a pitch drop at the start; 'glide' slides it down at the end
    const c = this.ctx, f0 = hz(midi), g = this._env(t, .005, v * .75, Math.max(.05, dur * .5), Math.max(.15, dur * .6)), L = g.end - t;
    g.connect(this.dry);
    [['sine', 1, 1], ['triangle', 1, .3], ['sine', 2, .22]].forEach(([ty, m, a]) => {
      const o = c.createOscillator(), ga = c.createGain(); o.type = ty; ga.gain.value = a;
      o.frequency.setValueAtTime(f0 * m * 2.2, t); o.frequency.exponentialRampToValueAtTime(f0 * m, t + .05);
      if (glide) { o.frequency.setValueAtTime(f0 * m, t + dur * .55); o.frequency.exponentialRampToValueAtTime(f0 * m * .7, t + dur * 1.05); }
      o.connect(ga); ga.connect(g); o.start(t); o.stop(t + L);
    });
  }
  marimba(t, midi, v) { const g = this._env(t, .002, v * .5, 0, .4); g.connect(this.dry); this.verbSend(g, .3); const L = g.end - t; this._osc('sine', hz(midi), t, L, g); const g2 = this._env(t, .002, v * .18, 0, .09); g2.connect(this.dry); this._osc('sine', hz(midi) * 4, t, g2.end - t, g2); }
  glock(t, midi, v) { const g = this._env(t, .001, v * .4, 0, .7); g.connect(this.dry); this.verbSend(g, .5); const s = this.ctx.createGain(); s.gain.value = .4; g.connect(s); s.connect(this.dlyIn); const L = g.end - t; this._osc('sine', hz(midi), t, L, g); this._osc('sine', hz(midi) * 3.97, t, L * .6, g, 6); }
  conga(t, c, v) { const f = c === 'l' ? 205 : c === 'h' ? 320 : 380, g = this._env(t, .001, v * (c === 'g' ? .4 : .8), 0, c === 'l' ? .2 : .13); g.connect(this.dry); const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + .04); o.connect(g); o.start(t); o.stop(g.end); this._noise(t, .03, 'bandpass', 1800, 1.2, .25 * v); }
  brass(t, notes, dur, v) { // section brass stab with a quick "bwaaah" filter swell
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, .025, v * .22, dur * .35, dur * .55 + .1); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(3200, t + .09); f.frequency.exponentialRampToValueAtTime(1300, t + dur); f.connect(g); g.connect(this.dry); this.verbSend(g, .35);
    const L = g.end - t; notes.forEach(n => { this._osc('sawtooth', hz(n + 12), t, L, f, -4); this._osc('sawtooth', hz(n + 12), t, L, f, 5); });
  }
  horn(t, notes, dur, v) { // muted trumpet stab (3rd + 7th)
    const c = this.ctx, f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = this._env(t, .012, v * .4, dur * .3, dur * .5 + .08); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.8; f2.type = 'lowpass'; f2.frequency.value = 2600; f.connect(f2); f2.connect(g); g.connect(this.dry); this.verbSend(g, .4);
    const L = g.end - t; [notes[1], notes[3] ?? notes[2]].forEach(n => this._osc('sawtooth', hz(n + 12), t, L, f));
  }
  strings(t, notes, dur, v, swell) { // string section: detuned saws, slow attack
    const c = this.ctx, f = c.createBiquadFilter(), g = this._env(t, swell ? dur * .7 : .5, v * .3, swell ? .01 : dur * .5, swell ? .35 : .8); f.type = 'lowpass'; f.Q.value = .5; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2200, t + dur * .7); f.connect(g); g.connect(this.dry); this.verbSend(g, .55);
    const L = g.end - t; notes.forEach(n => [-8, 8].forEach(d => this._osc('sawtooth', hz(n + 12), t, L, f, d)));
  }
  organ(t, notes, dur, v) { // drawbar organ pad
    const c = this.ctx, g = this._env(t, .03, v * .3, dur * .8, .25); g.connect(this.dry); this.verbSend(g, .3); const L = g.end - t;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 6.2; lg.gain.value = 8; lfo.connect(lg); lfo.start(t); lfo.stop(g.end);
    notes.forEach(n => { const o = this._osc('sine', hz(n), t, L, g), o2 = this._osc('sine', hz(n + 12), t, L, g); lg.connect(o.detune); lg.connect(o2.detune); });
  }
  choir(t, notes, dur, v) { // "ooh/aah" choir: detuned saws through two vowel formants, slow vibrato
    const c = this.ctx, g = this._env(t, .6, v * .5, dur * .5, .9), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), a1 = c.createGain(), a2 = c.createGain(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 650; f1.Q.value = 5; f2.frequency.value = 1150; f2.Q.value = 6; a1.gain.value = 1; a2.gain.value = .6;
    const inp = c.createGain(); inp.connect(f1); inp.connect(f2); f1.connect(a1); f2.connect(a2); a1.connect(g); a2.connect(g); g.connect(this.dry); this.verbSend(g, .6); const L = g.end - t;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.3; lg.gain.value = 14; lfo.connect(lg); lfo.start(t); lfo.stop(g.end);
    notes.forEach(n => { const o = this._osc('sawtooth', hz(n + 12), t, L, inp); lg.connect(o.detune); });
  }
  riser(t, dur, v) { // noise + tone sweep that builds into the next section
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, .28 * v), t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .04); s.connect(f); f.connect(g); g.connect(this.dry); this.verbSend(g, .4); s.start(t); s.stop(t + dur + .06);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(1760, t + dur); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.12 * v, t + dur); og.gain.linearRampToValueAtTime(.0001, t + dur + .04); o.connect(og); og.connect(this.dry); o.start(t); o.stop(t + dur + .06);
  }
  scratch(t, v) { // DJ record scratch: a gated saw sweeping up and down through a band-pass, plus noise
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = 1500;
    const seq = [[0, 180, .07], [.07, 1200, .06], [.13, 260, .07], [.2, 1500, .05], [.25, 300, .09]]; o.frequency.setValueAtTime(180, t);
    seq.forEach(([d, fr, dur], k) => { o.frequency.exponentialRampToValueAtTime(fr, t + d + dur); g.gain.setValueAtTime(k % 2 ? .0001 : 1, t + d); g.gain.linearRampToValueAtTime(k % 2 ? 1 : .0001, t + d + dur * .8); });
    g.gain.setValueAtTime(.0001, t); const gg = c.createGain(); gg.gain.value = .3 * v; o.connect(f); f.connect(g); g.connect(gg); gg.connect(this.dry); o.start(t); o.stop(t + .4); this._noise(t, .3, 'bandpass', 2200, 1.5, .08 * v);
  }
  lead(t, midi, dur, level, o) {
    const c = this.ctx, v = o.vol * level, f = c.createBiquadFilter(), at = o.atk, ps = o.partials;
    f.type = 'lowpass'; f.Q.value = .8; f.frequency.value = o.lp;
    const g = ps ? this._env(t, at, v, 0, Math.max(.35, dur * (o.decayLead || 1) + .25)) : this._env(t, at, v, Math.max(.01, dur - at - .03), .16);
    f.connect(g); const s = c.createGain(); s.gain.value = o.send; g.connect(s); s.connect(this.dlyIn); this.verbSend(g, .3);
    if (o.dist) { const gi = c.createGain(); gi.gain.value = 2.2; g.connect(gi); gi.connect(this.gtrIn); } else g.connect(this.dry);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = o.vib[0]; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib[1], t + Math.min(.25, dur)); lfo.connect(lg);
    const mk = (type, f0, det, amp) => { const os = c.createOscillator(), a = c.createGain(); os.type = type; os.frequency.value = f0; os.detune.value = det; a.gain.value = amp; lg.connect(os.detune); os.connect(a); a.connect(f); os.start(t); os.stop(g.end); };
    if (ps) ps.forEach((r, i) => mk('sine', hz(midi) * r, 0, 1 / (1 + i * 1.2))); else { mk(o.type, hz(midi), -(o.detune || 0), 1); if (o.detune) mk(o.type, hz(midi), o.detune, 1); if (o.harm) mk('sine', hz(midi) * 2, 0, o.harm); }
    lfo.start(t); lfo.stop(g.end);
  }
}

// Real-time driver: lookahead scheduler, world switching, pause (muffle), mute and the "game over" stinger.
export class BandPlayer {
  constructor(sfx) { this.lite = false; this.sfx = sfx; this.band = null; this.world = 'forest'; this.mode = 'auto'; this.wanted = false; this.on = false; this.timer = null; this.paused = false; }
  _ready() { if (!this.sfx.ctx || !this.sfx.musicBus) return false; if (!this.band) { this.band = new Band(this.sfx.ctx, this.sfx.musicBus); this.band.out.gain.value = .0001; this.band.setLite(this.lite); } return true; }
  start() {
    this.wanted = true; if (this.on || document.hidden || !this._ready()) return;
    const c = this.sfx.ctx; this.on = true; this.band.setStyle(this._style()); this.band.start(c.currentTime + .1); this.band.fadeIn(c.currentTime + .05, .5, this.band.lvl * (this.paused ? .6 : 1)); this.band.lp.frequency.value = this.paused ? 520 : 20000;
    this.timer = setInterval(() => this.band.pump(c.currentTime + .22), 30);
  }
  stop(fade = .25) {
    this.wanted = false; if (!this.on) return; this.on = false; clearInterval(this.timer); this.timer = null;
    const c = this.sfx.ctx; if (this.band) this.band.fadeOut(c.currentTime, fade);
  }
  setLite(on) { this.lite = on; this.band?.setLite(on); }
  suspend() { if (!this.on) return; const w = this.wanted; this.stop(.05); this.wanted = w; }
  _style() { return this.mode === 'auto' ? this.world : this.mode; }
  // 'auto' = the style follows the world; 'hiphop' / 'trap' = one fixed style on every hole
  setMode(mode) { if (!MODES.includes(mode)) mode = 'auto'; this.mode = mode; if (this.on) this.band.setStyle(this._style()); }
  setWorld(key) { this.world = key; if (this.on) this.band.setStyle(this._style()); }
  setPaused(p) { this.paused = p; if (this.on && this.band) this.band.setMuffled(p, this.sfx.ctx.currentTime); }
  // time over: the music winds down instead of just continuing
  failStinger() { if (!this.on) return; const c = this.sfx.ctx, t = c.currentTime; this.band.lp.frequency.cancelScheduledValues(t); this.band.lp.frequency.setValueAtTime(8000, t); this.band.lp.frequency.exponentialRampToValueAtTime(180, t + 1.4); this.band.fadeOut(t + .3, 1.2); setTimeout(() => this.stop(.05), 1700); }
  duck(secs = 1.2) { if (!this.on) return; const c = this.sfx.ctx, t = c.currentTime, g = this.band.out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(this.band.lvl * .3, t, .05); g.setTargetAtTime(this.band.lvl * (this.paused ? .6 : 1), t + secs, .4); }
}
