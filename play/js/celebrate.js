// Staged celebrations drawn over the game: PAR < BIRDIE < EAGLE < ALBATROSS < CONDOR < HOLE IN ONE.
// A 2D canvas above the stage; ends by itself or when the player taps. The hole clock is already stopped while it plays.
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.floor(Math.random() * a.length)];
export const LEVELS = {
  over: { sec: 2.6 },
  par: { sec: 2.6, title: 'PAR', color: '#d9ffe6', confetti: 26, cols: ['#8df0b4', '#ffffff', '#ffe9a0'] },
  birdie: { sec: 3.4, title: 'BIRDIE!', color: '#ff9cc4', confetti: 110, cols: ['#ff6fa8', '#ffb3d1', '#ffffff', '#ff4f8b'], burst: 1 },
  eagle: { sec: 4.4, title: 'EAGLE!!', color: '#ffd54a', confetti: 90, cols: ['#ffd54a', '#fff2b0', '#ffb02e'], fire: .42, gold: 1 },
  albatross: { sec: 5.2, title: 'ALBATROSS!!!', color: '#9fe8ff', confetti: 110, cols: ['#8fe3ff', '#ffffff', '#c9a8ff', '#ffe45e'], fire: .5, rainbow: 1, stars: 1 },
  condor: { sec: 6, title: 'CONDOR', color: '#ffcf3f', confetti: 150, cols: ['#ffcf3f', '#ffffff', '#ff8a3c'], fire: .3, gold: 1, stars: 1, crown: 1, rays: 1 },
  ace: { sec: 7, title: 'HOLE IN ONE', color: '#fff1a8', confetti: 240, cols: ['#ff5d8f', '#ffd23f', '#58e0ff', '#7dff9b', '#ffffff', '#b98cff'], fire: .2, rainbow: 1, stars: 1, rays: 1, big: 1, full: 1 },
};
const REDUCED = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export class Celebration {
  constructor(stage) { this.stage = stage; this.run = null; this.el = document.createElement('div'); this.el.className = 'celebrate'; this.el.hidden = true; this.cv = document.createElement('canvas'); this.txt = document.createElement('div'); this.txt.className = 'celText'; this.el.append(this.cv, this.txt); stage.appendChild(this.el); for (const k of ['resize', 'scroll']) addEventListener(k, () => { if (this.run) this.place(); }, { passive: true }); for (const k of ['pointerdown', 'pointerup']) this.el.addEventListener(k, e => e.stopPropagation());
    // skip on the finished click, not on touch-down: otherwise the same finger would also press the button of the card that appears
    this.el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (performance.now() - this.t0 > 350) this.skip(); }); }
  get playing() { return !!this.run; }
  // level: key of LEVELS; sub = second line (score); done = called once, at the end or on a tap
  play(level, { title, sub = '', crown = false, light = false, onBoom, done } = {}) {
    this.skip(); const L = { ...LEVELS[level] }; if (crown) L.crown = 1; this.L = L; this.light = light || REDUCED(); this.run = { done }; this.onBoom = onBoom; this.t0 = this.prev = performance.now(); this.next = .15; this.P = []; this.F = [];
    // the hole-in-one fills the whole window, the others stay inside the game picture
    this.el.className = 'celebrate ' + level + (L.full ? ' full' : ''); this.el.hidden = false; const r = this.el.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.cv.width = r.width * d; this.cv.height = r.height * d; this.g = this.cv.getContext('2d'); this.d = d;
    this.txt.innerHTML = (L.title || title ? '<b style="--c:' + (L.color || '#fff') + '">' + (title || L.title) + '</b>' : '') + (sub ? '<span>' + sub + '</span>' : '') + '<small>화면을 누르면 건너뜁니다</small>';
    this.place();
    if (L.stars) this.S = Array.from({ length: this.light ? 24 : 60 }, () => [rnd(0, this.W), rnd(0, this.H * .7), rnd(1.5, 4.5), rnd(0, 6)]); else this.S = [];
    const n = (L.confetti || 0) * (this.light ? .45 : 1); if (L.burst || L.full) for (const s of [0, 1]) this.cannon(s, n * .3); for (let i = 0; i < n * (L.burst ? .4 : .7); i++) this.P.push(this.paper(rnd(0, this.W), rnd(-this.H * .9, -10), rnd(-20, 20), rnd(60, 150)));
    this.raf = requestAnimationFrame(() => this.tick());
  }
  // a window-wide celebration still keeps its words inside the visible part of the game picture, clear of the power bar below it
  place() { const t = this.txt.style; if (!this.L.full) { t.left = t.right = t.bottom = ''; return; } const r = this.stage.getBoundingClientRect(), H = innerHeight, foot = Math.min(r.bottom, H); t.left = r.left + 'px'; t.right = innerWidth - r.right + 'px'; t.bottom = H - foot + Math.max(10, (foot - Math.max(0, r.top)) * .05) + 'px'; }
  paper(x, y, vx, vy) { return { x, y, vx, vy, w: rnd(5, 10), h: rnd(8, 15), a: rnd(0, 6), va: rnd(-7, 7), c: pickOf(this.L.cols || ['#fff']) }; }
  cannon(side, n) { for (let i = 0; i < n; i++) { const a = rnd(.9, 1.45), v = rnd(280, 720); this.P.push(this.paper(side ? this.W : 0, this.H * .8, Math.cos(a) * v * (side ? -1 : 1), -Math.sin(a) * v)); } }
  shell(x, y) { const k = this.light ? .5 : 1, big = this.L.big ? 1.35 : 1, c = this.L.gold ? '#ffd54a' : pickOf(this.L.cols), c2 = this.L.gold ? '#fff6c8' : pickOf(this.L.cols), n = 46 * k * big; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = (i % 3 ? 190 : 110) * big * rnd(.85, 1.1); this.F.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, L: rnd(.8, 1.4), c: i % 3 ? c : c2 }); } this.onBoom?.(); }
  tick() {
    if (!this.run) return; const now = performance.now(), dt = Math.min(.05, (now - this.prev) / 1000), t = (now - this.t0) / 1000, L = this.L, g = this.g, W = this.W, H = this.H; this.prev = now;
    if (t > L.sec) return this.skip();
    g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H); const fade = Math.min(1, t * 3, (L.sec - t) * 2);
    if (L.rays) { g.save(); g.globalAlpha = .2 * fade; g.translate(W / 2, H * .3); g.rotate(t * .25); g.fillStyle = L.color; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * .12, -Math.max(W, H)); g.lineTo(W * .12, -Math.max(W, H)); g.fill(); } g.restore(); }
    if (L.rainbow) { g.save(); const k = Math.min(1, t / 1.1); g.globalAlpha = .55 * fade; g.lineWidth = Math.min(W, H) * .022; ['#ff5a5a', '#ff9f3c', '#ffe45e', '#6fe38a', '#58b7ff', '#8a7bff', '#d07bff'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.ellipse(W / 2, H * .72, W * .52 - i * g.lineWidth, H * .52 - i * g.lineWidth, 0, Math.PI, Math.PI + Math.PI * k); g.stroke(); }); g.restore(); }
    for (const [x, y, r, ph] of this.S) { const a = (.5 + .5 * Math.sin(t * 5 + ph)) * fade; g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, R = i % 2 ? r * .35 : r * 1.7; g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } g.fill(); }
    if (L.fire && t > this.next && t < L.sec - 1.1) { this.next = t + L.fire * rnd(.7, 1.3) * (this.light ? 1.8 : 1); this.shell(rnd(W * .12, W * .88), rnd(H * .1, H * .5)); }
    g.globalCompositeOperation = 'lighter'; g.lineWidth = 2.4; g.lineCap = 'round'; this.F = this.F.filter(p => (p.t += dt) < p.L); for (const p of this.F) { p.px = p.x; p.py = p.y; p.vx *= 1 - 1.7 * dt; p.vy = p.vy * (1 - 1.7 * dt) + 95 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = (1 - p.t / p.L) * fade; g.strokeStyle = p.c; g.beginPath(); g.moveTo(p.px - p.vx * .03, p.py - p.vy * .03); g.lineTo(p.x, p.y); g.stroke(); } g.globalCompositeOperation = 'source-over';
    this.P = this.P.filter(p => p.y < H + 20); for (const p of this.P) { p.vy += (150 - p.vy) * 1.6 * dt; p.vx *= 1 - 1.4 * dt; p.x += (p.vx + Math.sin(t * 3 + p.a) * 24) * dt; p.y += p.vy * dt; p.a += p.va * dt; g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    if (L.crown) { const k = Math.min(1, t / .7), y = H * .13 - (1 - k) * H * .3 + Math.sin(t * 2) * 4, s = Math.min(W, H) * .0042; g.save(); g.globalAlpha = fade; g.translate(W / 2, y); g.scale(s, s); const gr = g.createLinearGradient(0, -22, 0, 16); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(.5, '#ffc93c'); gr.addColorStop(1, '#c98a12'); g.fillStyle = gr; g.strokeStyle = '#7a4e00'; g.lineWidth = 1.4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-22, 14); g.lineTo(-27, -10); g.lineTo(-12, 1); g.lineTo(0, -20); g.lineTo(12, 1); g.lineTo(27, -10); g.lineTo(22, 14); g.closePath(); g.fill(); g.stroke(); for (const [x, yy, c] of [[-27, -12, '#ff5d8f'], [0, -22, '#58e0ff'], [27, -12, '#ff5d8f'], [-9, 7, '#7dff9b'], [9, 7, '#7dff9b']]) { g.fillStyle = c; g.beginPath(); g.arc(x, yy, 3, 0, TAU); g.fill(); } g.restore(); }
    this.raf = requestAnimationFrame(() => this.tick());
  }
  cancel() { if (this.run) { this.run.done = null; this.skip(); } }
  skip() { if (!this.run) return; const d = this.run.done; this.run = null; cancelAnimationFrame(this.raf); this.el.hidden = true; this.P = this.F = []; d?.(); }
}
