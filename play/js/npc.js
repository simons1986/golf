// Who says what, and when. Sentences live in public/data/npc-lines.json; this file only decides whether a character speaks and picks a line.
// 차차 teases (bad luck, waiting, over par); 깨공주 praises and cheers on (aiming, rolling, good shots, a kind word after a penalty; results only at par or better). They never talk to each other.
export const MODES = { // chance of speaking per situation, seconds between lines
  chacha: { off: null, normal: [.4, 8, 15], hard: [.65, 6, 10], full: [1, 2.6, 2.6] },
  kkae: { off: null, normal: [.42, 7, 12], full: [.9, 3, 5] },
};
// The recorded exclamations (public/voice/clips). Every speech bubble comes with one of them; `tag` is a more exact description of the moment.
const C = (dir, list) => list.map(f => './voice/clips/' + dir + '/' + f);
const [PUT, YE, HOHO, YAHO, HIHI, EHEI, WOOHOO, HEHE, ASSA] = C('chacha', ['01_put.mp3', '02_ye.mp3', '03_hohoho.mp3', '04_yaho.mp3', '05_hihihi.mp3', '06_ehei.mp3', '07_woohoo.mp3', '08_hehe.mp3', '09_assa.mp3']);
const [KU, NICE, OH, OHIGH, IYA, OLONG, WOW, DAEBAK, MICHYEO, AIGO] = C('kkae', ['01_ku.mp3', '02_nice.mp3', '03_oh_short.mp3', '04_oh_high.mp3', '05_iya.mp3', '06_oh_long.mp3', '07_wow.mp3', '08_daebak.mp3', '09_michyeotta.mp3', '10_aigo.wav']);
export const CLIPS = {
  chacha: { // tags
    SHORT_PUTT_MISS: [EHEI], ROLL_PAST_HOLE: [WOOHOO], NEAR_MISS: [HIHI], HOLE_MISS: [YE, EHEI],
    start: [PUT, HEHE], delay: [HEHE, PUT], aimDir: [PUT, HEHE], aimPower: [PUT], prePutt: [PUT, HEHE], shortPutt: [PUT, HEHE], strong: [WOOHOO], weak: [YE, EHEI], roll: [WOOHOO, HEHE], nearCup: [HIHI, EHEI], puttMiss: [EHEI, YE], obstacle: [EHEI, HIHI, YE], wall: [YE, HEHE], boost: [WOOHOO, YAHO], jump: [WOOHOO, YAHO], gadget: [HIHI, YAHO],
    out: [YAHO], water: [YAHO, HOHO], lostBall: [HOHO, HEHE], repeat: [HIHI, YAHO], time10: [HEHE, ASSA], bogey: [HOHO], double: [HOHO, HEHE], triple: [HOHO, HIHI], plus4: [HIHI, HOHO], plus5: [HIHI], plus7: [HOHO, HIHI], plus10: [HIHI], timeout: [ASSA], fail: [ASSA, HOHO], first: [YE], last: [HOHO], closing: [HOHO, YAHO], '*': [HEHE] },
  kkae: {
    hello: [NICE, OH], goodShot: [OH, IYA], accurate: [NICE, OH], passObstacle: [OHIGH], gadget: [OHIGH, WOW], greenInOne: [IYA, DAEBAK], secret: [OHIGH, WOW], hardPutt: [IYA], longPutt: [IYA], comeback: [IYA, KU], birdieStreak: [OLONG], fastClear: [WOW, DAEBAK], record: [DAEBAK, OLONG], par: [KU], birdie: [NICE], eagle: [WOW], albatross: [DAEBAK], condor: [DAEBAK, MICHYEO], holeInOne: [MICHYEO], finish: [DAEBAK, WOW],
    aim: [OH, NICE], roll: [OH, OLONG], nearCup: [OLONG, OHIGH], putt: [OH, KU], boost: [OHIGH, WOW], jump: [WOW, OHIGH], cheerUp: [AIGO], wait: [OH], hurry: [IYA, AIGO], '*': [OH] },
};
const lastClip = {};
export function clipFor(who, key, tag) { const m = CLIPS[who], all = m[tag] || m[key] || m['*'], l = all.filter(c => c !== lastClip[who]), p = l.length ? l : all; return lastClip[who] = p[Math.floor(Math.random() * p.length)]; }
export const allClips = who => [...new Set(Object.values(CLIPS[who]).flat())];
export class Cast {
  // say(who, text, pose, sound, key, number)
  // chime(who, key, tag): only the exclamation, for moments where chance keeps the character from saying a whole line
  constructor(say, chime) { this.say = say; this.chime = chime; this.nextChime = 0; this.data = null; this.mode = { chacha: 'normal', kkae: 'normal' }; this.next = { chacha: 0, kkae: 0 }; this.recent = { chacha: [], kkae: [] }; this.lastAny = -99; }
  async load() { try { const r = await fetch('./data/npc-lines.json'); if (r.ok) this.data = await r.json(); } catch { } }
  setMode(who, m) { if (m in MODES[who]) this.mode[who] = m; }
  on(who) { return this.mode[who] !== 'off'; }
  // a line for this situation that is not among the character's last five
  pick(who, key) {
    const e = this.data?.[who]?.lines?.[key]; if (!e || !e.lines.length) return null; const rec = this.recent[who];
    let pool = e.lines.map((text, i) => ({ text, i })).filter(l => !rec.includes(l.text)); if (!pool.length) pool = e.lines.map((text, i) => ({ text, i })).filter(l => l.text !== rec.at(-1)); if (!pool.length) return null;
    const l = pool[Math.floor(Math.random() * pool.length)]; rec.push(l.text); if (rec.length > 5) rec.shift(); return { text: l.text, n: l.i + 1, pose: e.pose, sound: e.sound, key };
  }
  // during play: subject to chance and spacing. force = results and other moments that always get a reaction
  trigger(who, key, t, force = false, tag = '') {
    const m = MODES[who][this.mode[who]]; if (!m) return null;
    if (!force) { if (t < this.next[who] || t - this.lastAny < 3 || Math.random() > m[0]) { if (!QUIET.has(key) && t > this.nextChime && t - this.lastAny > 2 && Math.random() < .5) { this.nextChime = t + 4; this.lastAny = t - 1; this.chime?.(who, key, tag, this.data?.[who]?.lines?.[key]?.pose); } return null; } }
    const l = this.pick(who, key); if (!l) return null;
    this.next[who] = t + m[1] + Math.random() * (m[2] - m[1]); this.lastAny = t; this.say(who, l.text, l.pose, l.sound, key, l.n, tag); return l;
  }
}
const QUIET = new Set(['aim', 'aimDir', 'aimPower', 'wait', 'delay', 'hello', 'start', 'hurry', 'time10']); // the player is thinking: no loose exclamations
// 차차's reaction to a score over par
export const overKey = d => d >= 10 ? 'plus10' : d >= 7 ? 'plus7' : d >= 5 ? 'plus5' : d === 4 ? 'plus4' : d === 3 ? 'triple' : d === 2 ? 'double' : 'bogey';
// how big a celebration a score earns. A hole-in-one always wins, whatever the par
export const celebration = (strokes, par) => { const d = strokes - par; return strokes === 1 ? 'ace' : d <= -4 ? 'condor' : d === -3 ? 'albatross' : d === -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : ''; };
