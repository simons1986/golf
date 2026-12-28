// SIMONS STUDIO opening, 3.6 s, once per page load: a brush writes the S, a light runs along its tail to the star, the two lines of letters come up, the menu fades in.
// The picture is never redrawn: the original's own pixels are let through in the order given by order.png (made by tools/make-studio.py). Loaded before everything else, so the menu never shows first.
(() => {
  const box = document.getElementById('studio'); if (!box) return;
  const root = document.documentElement, meta = document.querySelector('meta[name=theme-color]'), theme = meta?.content, gate = window.GolfEntry?.gate, now = () => performance.now(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, span = (t, a, b) => clamp((t - a) / (b - a), 0, 1), smooth = x => x * x * (3 - 2 * x);
  const W = 1672, H = 941, RX = 480, RY = 120, RW = 700, RH = 550, BG = 3, SOFT = 5; // the original, and the part of it that order.png covers
  const LINES = [[536, 664, 606, 80, 2.2, 2.52], [712, 756, 256, 44, 2.3, 2.62]]; // SIMONS, STUDIO: x, y, w, h, from, to
  const PATH = [[500, 647], [578, 606], [655, 568]]; // the light: from the end of the S back up to the root of the tail, then along the tail
  const TAIL = [[655, 568.2], [700, 567.5], [745, 565], [790, 560.5], [835, 554.1], [880, 545.7], [925, 535.4], [970, 523], [1015, 508.5], [1060, 492], [1105, 473.4], [1140, 455]]; // tools/make-studio.py prints them;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LIMIT = 5000, FADE = 400;
  let born = now(), begun = false, grace = 0, state = 'load', gameReady = false, skipAsked = false, t0 = 0, raf = 0, timers = [], cv = null, x = null, art = null, sound = null; const log = { born, started: 0, ended: 0, ends: 0, how: '', sound: 'none' };
  root.classList.add('studio'); if (meta) meta.content = '#030303';

  // ---------------------------------------------------------------- sound: the finished track, from 0.00 together with the picture, or not at all
  const muted = (() => { try { return localStorage.getItem('winterPuttMute') === '1'; } catch { return false; } })(), volume = (() => { try { const v = JSON.parse(localStorage.getItem('golfAdvVols') || '{}').fx; return Number.isFinite(v) ? Math.pow(clamp(v, 0, 100) / 70, 1.6) : 1; } catch { return 1; } })();
  const wanted = !muted && !calm && volume > 0, bytes = wanted ? fetch('./studio/intro.wav').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }) : null; bytes?.catch(() => { }); let soundReady = null, allowed = true, decoded = null;
  const decode = () => decoded ??= bytes.then(b => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, q = new O(2, 1, 48000).decodeAudioData(b, ok, no); q?.catch?.(() => { }); }));
  const fresh = () => { const A = window.AudioContext || window.webkitAudioContext, c = new A(), g = c.createGain(); g.gain.value = volume; g.connect(c.destination); return { c, g, buf: null, src: null }; };
  // called inside the tap that starts the game on a phone (entry.js): sound is allowed there, on every browser
  function unlock() { if (!wanted || state !== 'load' || sound) return; try { sound = fresh(); const up = sound.c.resume(); soundReady = Promise.all([up, decode()]).then(([, b]) => { if (sound) sound.buf = b; }).catch(() => { }); } catch { sound = null; } }
  // The first AudioContext of a browser stops the whole page for about a second while the sound device wakes up. A moment of silence played first wakes it in the background, and tells whether sound is allowed at all.
  async function openSound() {
    if (!wanted || sound || state !== 'load' || skipAsked) return;
    try { await new Audio('data:audio/wav;base64,' + btoa('RIFF\xb4\x01\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x90\x01\0\0' + '\x80'.repeat(400))).play(); } catch { allowed = false; return; }
    if (state !== 'load' || skipAsked) return;
    try {
      sound = fresh(); const b = await decode(); if (sound) sound.buf = b;
    } catch { if (sound && state === 'load') closeSound(); }
  }
  function playSound() {
    if (!sound) { log.sound = muted ? 'muted' : !allowed ? 'blocked' : wanted ? 'late' : 'off'; return; }
    if (!sound.buf || sound.c.state !== 'running') { log.sound = sound.buf ? 'blocked' : 'late'; closeSound(); return; } // not allowed yet, or not loaded in time: stay silent, also after the first touch
    sound.src = sound.c.createBufferSource(); sound.src.buffer = sound.buf; sound.src.connect(sound.g); sound.src.start(); log.sound = 'played';
  }
  function closeSound(s1 = .025) {
    const s = sound; if (!s) return; sound = null;
    try { if (s.src) { const a = s.c.currentTime; s.g.gain.cancelScheduledValues(a); s.g.gain.setValueAtTime(s.g.gain.value, a); s.g.gain.linearRampToValueAtTime(0, a + s1); s.src.stop(a + s1 + .005); } } catch { }
    setTimeout(() => { try { s.c.close().catch(() => { }); } catch { } }, s.src ? s1 * 1000 + 60 : 0);
  }

  // ---------------------------------------------------------------- picture
  const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  function prepare(logo, order) { // sort the pixels of the S, the tail and the star by the moment the brush reaches them
    const pick = (img, sx, sy) => { const c = document.createElement('canvas'); c.width = RW; c.height = RH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, -sx, -sy); return g.getImageData(0, 0, RW, RH); };
    const full = pick(logo, RX, RY), ord = pick(order, 0, 0).data, out = new ImageData(new Uint8ClampedArray(full.data), RW, RH), n = RW * RH, key = new Int16Array(n).fill(-1), count = new Uint32Array(3 * 256 + 1);
    for (let i = 0; i < n; i++) { const k = Math.round(ord[i * 4] / 40); if (!k) continue; key[i] = (k - 1) * 256 + (k === 3 ? 0 : ord[i * 4 + 1]); count[key[i] + 1]++; out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = BG; }
    for (let i = 0; i < 768; i++) count[i + 1] += count[i]; const at = count.slice(), list = new Uint32Array(count[768]); for (let i = 0; i < n; i++) if (key[i] >= 0) list[at[key[i]]++] = i;
    // the star alone, for the one flash
    const star = document.createElement('canvas'); star.width = star.height = 60; const sg = star.getContext('2d'), sd = sg.createImageData(60, 60); for (let v = 0; v < 60; v++) for (let u = 0; u < 60; u++) { const i = (v + 305) * RW + u + 630, j = (v * 60 + u) * 4; if (key[i] < 512) continue; for (let c = 0; c < 3; c++) sd.data[j + c] = full.data[i * 4 + c]; sd.data[j + 3] = Math.max(full.data[i * 4], full.data[i * 4 + 1], full.data[i * 4 + 2]) < 14 ? 0 : 255; } sg.putImageData(sd, 0, 0);
    const soft = LINES.map(([a, b, w, h]) => { const c = document.createElement('canvas'); c.width = w / 5 | 0; c.height = h / 5 | 0; c.getContext('2d').drawImage(logo, a, b, w, h, 0, 0, c.width, c.height); return c; });
    const pts = [...PATH, ...TAIL.slice(1)], len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { logo, full, out, count, list, star, soft, pts, len, seen: [-1, -1, -1] };
  }
  function reveal(kind, p) { // let part `kind` through up to p (0..255 + SOFT)
    const { full, out, count, list, seen } = art, from = Math.max(0, Math.floor(seen[kind] - SOFT)), to = Math.min(255, Math.ceil(p)); if (p <= seen[kind]) return false;
    for (let b = from; b <= to; b++) { const a = clamp((p - b) / SOFT, 0, 1), A = BG * (1 - a), k = kind * 256 + b; for (let i = count[k]; i < count[k + 1]; i++) { const j = list[i] * 4; out.data[j] = A + full.data[j] * a; out.data[j + 1] = A + full.data[j + 1] * a; out.data[j + 2] = A + full.data[j + 2] * a; } }
    seen[kind] = p; return true;
  }
  const glow = (px, py, r, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,250,236,${a})`); g.addColorStop(.25, `rgba(255,238,206,${a * .42})`); g.addColorStop(1, 'rgba(255,226,180,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  const along = d => { const { pts, len } = art; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = clamp((d - len[i - 1]) / (len[i] - len[i - 1]), 0, 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
  let whole = false;
  function draw(t) {
    if (whole) return; if (t >= 2.65 || !art.list) { x.drawImage(art.logo, 0, 0); whole = true; return; } // from here on: the original itself
    const s = span(t, .2, 1.35), body = s < 1 ? (s * .55 + smooth(s) * .45) * 255 : 255 + SOFT; if (s > 0) reveal(0, body);
    const total = art.len.at(-1), r = span(t, 1.35, 1.95), d = (r * .45 + smooth(r) * .55) * total, root = art.len[2]; if (d > root) reveal(1, r < 1 ? (d - root) / (total - root) * 255 : 255 + SOFT); if (t >= 1.95) reveal(2, clamp((t - 1.95) / .04, 0, 1) * SOFT);
    if (t < 2.3) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(art.logo, RX + RW, 330, 90, 260, RX + RW, 330, 90, 260); x.putImageData(art.out, RX, RY); }
    x.globalCompositeOperation = 'lighter';
    if (t > 1.33 && t < 2.02) { const a = span(t, 1.33, 1.42) * (1 - span(t, 1.95, 2.02)); for (let i = 6; i >= 0; i--) { const q = along(Math.max(0, d - i * 13)); glow(q[0], q[1], i ? 15 - i : 34, a * (i ? .3 - i * .035 : .95)); } }
    if (t >= 1.95 && t < 2.2) { const w = Math.sin(span(t, 1.95, 2.2) * Math.PI), k = 60 * (1 + 1.25 * w); x.globalAlpha = w; x.drawImage(art.star, 1140 - k / 2, 455 - k / 2, k, k); x.globalAlpha = 1; glow(1140, 455, 24 + 56 * w, .8 * w); }
    x.globalCompositeOperation = 'source-over';
    LINES.forEach(([a, b, w, h, t1, t2], i) => { if (t < t1) return; const q = smooth(span(t, t1, t2)); x.globalAlpha = 1; x.fillStyle = '#030303'; x.fillRect(a, b, w, h); if (q < 1) { x.globalAlpha = (1 - q) * Math.min(1, q * 3) * .85; x.drawImage(art.soft[i], a, b, w, h); } x.globalAlpha = q; x.drawImage(art.logo, a, b, w, h, a, b, w, h); x.globalAlpha = 1; });
  }
  function place() { // one scale for everything; a narrow screen only loses the empty black at the sides
    if (!cv) return; const k = Math.min(box.clientWidth / 780, box.clientHeight / H); r = window.devicePixelRatio || 1, on = v => Math.round(v * r) / r + 'px'; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; cv.style.left = on((box.clientWidth - W * k) / 2); cv.style.top = on((box.clientHeight - H * k) / 2); /* on whole pixels, or the letters blur */
  }

  // ---------------------------------------------------------------- running
  function start() {
    if (state !== 'load') return; state = 'play'; if (document.hidden) return finish('hidden', 0); if (skipAsked) { if (gameReady) finish('skip', 0); return; }
    cv = document.createElement('canvas'); cv.width = W; cv.height = H; x = cv.getContext('2d'); box.append(cv); place(); addEventListener('resize', place);
    x.drawImage(art.logo, 0, 0); if (art.list) { x.putImageData(art.out, RX, RY); x.fillStyle = '#030303'; for (const l of LINES) x.fillRect(l[0], l[1], l[2], l[3]); }
    t0 = log.started = now(); const late = t0 - born > LIMIT - FADE - 2650; /* a slow line: no time left to write the whole S, so only the finished logo */ if (calm || late || !art.list) { whole = true; closeSound(); timers.push(setTimeout(() => finish('calm', 0), 800)); return; }
    playSound(); timers.push(setTimeout(() => leave(), 3200)); raf = requestAnimationFrame(tick);
  }
  function tick() { if (state !== 'play') return; draw((now() - t0) / 1000); raf = requestAnimationFrame(tick); }
  function leave() { if (state !== 'play') return; draw(9); if (gameReady) finish('end', FADE); } // the menu is not there yet: keep the finished logo until it is (or until the time limit)
  // the only way out: the end, a skip, a missing picture, a hidden tab, the time limit
  function finish(how, fade) {
    if (state === 'out' || state === 'gone') return; state = 'out'; log.how = how; log.ends++; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = [];
    if (how === 'limit') closeSound(fade / 1000 || .025); else if (how !== 'end') closeSound(); root.classList.remove('studio'); if (meta) meta.content = theme; until = now() + (how === 'skip' ? 400 : 0);
    if (fade) { box.style.transition = `opacity ${fade}ms linear`; box.style.opacity = '0'; } setTimeout(clean, fade);
  }
  function clean() { if (state === 'gone') return; state = 'gone'; log.ended = now(); closeSound(); removeEventListener('resize', place); document.removeEventListener('visibilitychange', onHide); box.remove(); if (cv) cv.width = cv.height = 0; cv = x = art = null; rest(); }
  const onHide = () => { if (document.hidden && begun) finish('hidden', 0); }; document.addEventListener('visibilitychange', onHide);

  // ---------------------------------------------------------------- skipping. The touch or key that skips must not reach the menu behind: everything is caught here until the finger is up and the taps have stopped
  const TYPES = ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'keydown', 'keypress', 'keyup'], held = new Set(); let until = Infinity, restTimer = 0;
  function guard(e) {
    if (state === 'gone' && !held.size && now() > until) { free(); return; }
    e.stopImmediatePropagation(); const key = e.type.startsWith('key'), go = key ? ['Enter', ' ', 'Spacebar', 'Escape'].includes(e.key) : true; if (go && e.cancelable) e.preventDefault();
    if (e.type === 'pointerdown') held.add(e.pointerId); else if (e.type === 'keydown' && go) held.add(e.key); else if (e.type === 'pointerup' || e.type === 'pointercancel') held.delete(e.pointerId); else if (e.type === 'keyup') held.delete(e.key);
    if (now() < grace) { grace = Math.min(born + 1500, Math.max(grace, now() + 300)); return; } // quick extra taps on the start button are not a wish to skip
    if (state === 'out' || state === 'gone') { if (go) until = Math.max(until, now() + 350); rest(); return; }
    if (go && (e.type === 'pointerdown' || e.type === 'click' || e.type === 'keydown') && !e.repeat) skip();
  }
  function skip() { skipAsked = true; closeSound(); if (gameReady) finish('skip', 120); } // while the menu is still being built the black screen stays; ready() then leaves at once
  function rest() { clearTimeout(restTimer); if (state !== 'gone') return; restTimer = setTimeout(() => { if (held.size || now() < until) rest(); else free(); }, Math.max(60, until - now() + 10)); }
  function free() { clearTimeout(restTimer); for (const t of TYPES) removeEventListener(t, guard, true); removeEventListener('blur', drop); }
  const drop = () => held.clear(), catchAll = () => { for (const t of TYPES) addEventListener(t, guard, { capture: true, passive: false }); addEventListener('blur', drop); };

  // main.js calls ready() when the menu stands; `covering` tells it not to draw what nobody sees
  window.StudioIntro = { log, unlock, get state() { return state; }, get covering() { return state === 'load' || (state === 'play' && !(t0 && now() - t0 > 2850)); }, ready() { if (gameReady) return; gameReady = true; wake(); if (skipAsked) finish('skip', 120); else if (state === 'play' && t0 && now() - t0 >= 3200 && whole) finish('end', FADE); } };
  let wake = () => { }; const wait = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, Math.max(0, ms - (now() - born))))]);
  // on a phone everything below is loaded while the first screen waits for its tap; the five seconds and the skipping count from that tap
  const begin = () => { begun = true; if (gate) { born = log.born = now(); grace = born + 500; if (!sound) soundReady = openSound(); } catchAll(); setTimeout(() => finish('limit', FADE), Math.max(0, LIMIT - FADE - 20 - (now() - born))); }; // whatever happens, the menu is reached within five seconds
  const painted = gate ? gate.then(begin) : new Promise(ok => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 300); }).then(() => { soundReady = openSound(); }); if (!gate) begin();
  Promise.all([load('./studio/logo.webp'), load('./studio/order.png').catch(() => null)]).then(async ([logo, order]) => {
    if (state !== 'load') return; try { art = order && !calm ? prepare(logo, order) : { logo }; } catch { art = { logo }; }
    await painted; await Promise.all([wait(new Promise(ok => { if (gameReady) ok(); else wake = ok; }), 1600), wait(soundReady, 1750)]); start(); // the heavy first moment of the game and the sound come first, but not for long
  }).catch(async () => { await painted; finish('error', 0); });
})();
