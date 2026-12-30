// The endless road: the places of places.js, one behind the other on a dead straight course. What has been passed is put in front again after a lap.
// 1 unit of the picture = 1 / M metres of the game.
import * as T from '../../vendor/three-lite.js';
import { THEMES, filmTheme } from '../../js/scenery.js';
import { TrackBuilder, Track } from '../../js/track.js';
import { survey, buildCityDecor, buildCitySky, lampLight } from '../../js/city-scenery.js';
import { cityExtras, shopsReady } from '../../js/city-props.js';
import { loadTown } from '../../js/town.js';
import { filmMat, filmSun, filmTick, fairwayTex, meadowTex } from '../../js/film.js';
import { cityWater } from '../../js/film-city.js';
import { PLACES, LAP, M, HALF, placeAt, land, WATER, LOW, SURFACE, CROSS, altOf, climb, gateAfter } from './places.js';
import { skyDecor, deepDecor, makeWays } from './worlds.js';
export { PLACES, placeAt, M, HALF };
const AHEAD = 235, later = () => new Promise(ok => setTimeout(ok, 0)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function course(p, i) {
  const b = new TrackBuilder({ p: [0, 0, 0], yaw: 0 }); b.set({ w: HALF, wl: .1, wr: .1 }); b.straight(p.len); const track = new Track(b.samples);
  return { index: 60 + i, name: 'long' + i, track, length: track.length, cup: { s: p.len - 5, l: 0 }, animals: [], hazards: [], blocks: [], scene: { roadSide: i % 2 ? -1 : 1, ...p.scene, shops: p.shops.map(([id, s, side, form]) => ({ id, s, side, form })) } };
}
// a net of points: xs across, a row every `step` along; f(x, s) gives height and colour
function net(xs, len, step, rep, f, mat, back = 0) {
  const n = Math.round((len + back) / step), w = xs.length, P = [], C = [], U = [], I = []; for (let r = 0; r <= n; r++) for (const x of xs) { const s = r * step - back, [y, c] = f(x, Math.max(0, s)); P.push(x, y - (s < 0 ? .02 : 0), s); C.push(c.r, c.g, c.b); U.push(x / rep, s / rep); }
  for (let r = 0; r < n; r++) for (let q = 0; q < w - 1; q++) { const a = r * w + q; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}
const NEAR = [4, 5, 6, 7, 8, 9.5, 11, 13, 15, 18, 21, 25, 30, 36, 43, 52, 64, 80, 110, 160, 280], WIDE = [...NEAR.map(v => -v).reverse(), -3.4, 0, 3.4, ...NEAR];
function sign(p, s = 5) { // the place says its name at the side of the road
  const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 512, 192, 26); g.fill(); g.fillStyle = '#17704a'; g.beginPath(); g.roundRect(9, 9, 494, 174, 20); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '34px Jua,"Malgun Gothic",sans-serif'; g.fillStyle = '#ffe14a'; g.fillText('여기부터', 256, 48); g.fillStyle = '#fff'; g.font = '78px Jua,"Malgun Gothic",sans-serif'; g.fillText(p.name, 256, 116);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const o = new T.Group(), b = new T.Mesh(new T.PlaneGeometry(3.6, 1.35), new T.MeshBasicMaterial({ map: t, transparent: true })), l = new T.MeshLambertMaterial({ color: '#e9eef2' }); b.rotation.y = Math.PI; b.position.y = 4.3; o.add(b); for (const e of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(.06, .06, 4.8, 8), l); q.position.set(e * 1.3, 2.2, .06); q.castShadow = true; o.add(q); } o.position.set(HALF + 2.1, LOW, s); return o;
}
export async function makeRoad(scene, quality, step, splash = () => { }) {
  filmTheme(true); await Promise.all([shopsReady(), loadTown(), document.fonts?.load('40px Jua', '가')]);
  const lawn = filmMat({ map: meadowTex() }), bed = filmMat({}), grass = filmMat({ map: fairwayTex() }, { soft: 1 }), sand = new T.Color('#efd9a6'), parts = [], waters = [], edge = new T.MeshLambertMaterial({ color: '#fff6e2' }), mown = new T.MeshBasicMaterial({ color: '#2f8f3c', transparent: true, opacity: .2, depthWrite: false }), mt = new T.Matrix4();
  for (const [i, p] of PLACES.entries()) {
    const th = THEMES[p.key], nx = THEMES[PLACES[(i + 1) % PLACES.length].key], c = course(p, i), ground = { info: { height: (x, z) => land(p, x, clamp(z, 0, p.len + (p.tail || 0)), HALF), waterY: p.wet ? WATER : -1e9 } }, sv = survey(c), ex = cityExtras(ground, ''), g = buildCityDecor(c, p.key, ground, quality, sv, Object.assign(V => { ex(V); c.scene.interior = { end: true }; }, { nextName: '' })); // nothing is built across the end of the road
    // the traffic hides what is out of sight by the place of the camera: give it the place seen from this stretch
    const eye = { cam: null, getWorldPosition(v) { this.cam.getWorldPosition(v); v.z -= g.position.z; return v; }, getWorldDirection(v) { return this.cam.getWorldDirection(v); }, get projectionMatrix() { return this.cam.projectionMatrix; } };
    g.traverse(o => { if (o.isInstancedMesh && Object.hasOwn(o, 'onBeforeRender')) { const f = o.onBeforeRender; o.onBeforeRender = (a, b, cam) => { eye.cam = cam; f(a, b, eye); }; } });
    // meadow and fairway: towards the end their colours turn into those of the next place
    const mixOf = (a, b) => { const A = new T.Color(a), B = new T.Color(b), q = new T.Color(); return s => q.copy(A).lerp(B, p.gate ? 0 : clamp((s - p.len + 64) / 64, 0, 1)); }, green = t => t.surf?.grass?.[0] || '#93da62', L = mixOf(p.lawn || th.lawn, nx.lawn), G = mixOf(p.grass || green(th), green(nx)), from = PLACES[(i + PLACES.length - 1) % PLACES.length].gate, back = i ? 0 : 32;
    if (p.alt > 0) g.userData.more = skyDecor(g, p, quality); else g.add(net(WIDE, p.len + (p.tail || 0), 4, 5, (x, s) => { const h = land(p, x, s, HALF), col = L(s); if (p.alt < 0) col.multiplyScalar(.9 + .1 * Math.sin(s * 1.6 + Math.sin(x * .5) * 2)); return [h - .02, h < LOW - .12 ? col.lerp(sand, clamp((LOW - h) * 3, 0, 1)) : col]; }, p.alt < 0 ? bed : lawn, back)); if (p.alt < 0) g.userData.more = deepDecor(g, p, quality, (x, s) => land(p, x, s, HALF));
    g.add(net([-HALF, -2.4, -1.2, 0, 1.2, 2.4, HALF], p.len, 2, 3.2, (x, s) => [0, G(s)], grass, back));
    // white edges and mown stripes. Where the ball goes on to another world the fairway ends
    const box = (w, d, x, z) => { const m = new T.Mesh(new T.BoxGeometry(w, .46, d), edge); m.position.set(x, -.17, z); m.receiveShadow = true; m.frustumCulled = false; g.add(m); }; for (const e of [-1, 1]) box(.2, p.len + back, e * (HALF + .1), (p.len - back) / 2); if (p.gate) box(HALF * 2 + .4, .2, 0, p.len + .1); if (from) box(HALF * 2 + .4, .2, 0, -.1);
    const nS = Math.round(p.len / (40 * M)), S = p.len / nS, b2 = back ? 2 : 0, dark = new T.InstancedMesh(new T.PlaneGeometry(HALF * 2, S / 2).rotateX(-Math.PI / 2), mown, nS + b2); for (let q = 0; q < nS + b2; q++) dark.setMatrixAt(q, mt.makeTranslation(0, .006, (q - b2 + .75) * S)); dark.frustumCulled = false; g.add(dark);
    if (th.lit > .4) lampLight(g, g.userData.lamps, .8 * th.lit);
    if (p.wet) { const pg = new T.PlaneGeometry(276, p.len, 70, 48).rotateX(-Math.PI / 2); pg.translate(p.wet * (138 + HALF + 1), 0, p.len / 2); const P = pg.attributes.position, sh = new Float32Array(P.count); for (let q = 0; q < P.count; q++) { const u = Math.abs(P.getX(q)) - HALF - 1; P.setX(q, p.wet * (HALF + 1 + 276 * (u / 276) ** 2)); sh[q] = clamp(1 + (land(p, P.getX(q), P.getZ(q), HALF) - WATER) * .5, 0, 1.2); } pg.setAttribute('shore', new T.BufferAttribute(sh, 1)); const w = new T.Mesh(pg, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, ...cityWater({ ...THEMES[p.water], fog: th.fog, fogNear: th.fogNear, fogFar: th.fogFar }) })); w.position.y = WATER; w.renderOrder = 1; w.frustumCulled = false; g.add(w); waters.push(w.material.uniforms); }
    if (i) g.add(sign(p, from ? 150 * M + 15 : 5)); else { const o = sign(p); g.add(o); g.userData.first = o; }
    g.position.z = p.z; scene.add(g); parts.push(g); step?.((i + 1) / PLACES.length); await later();
  }
  // one sky that melts from one painted picture into the next
  const skies = PLACES.map(p => buildCitySky(p.key).material), u0 = skies[0].uniforms, sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: skies[0].vertexShader, uniforms: { t: { value: 0 }, k: { value: 0 }, m: { value: u0.m.value }, m2: { value: u0.m.value }, s: { value: new T.Vector3(...THEMES[PLACES[0].key].sunDir).normalize() }, top: { value: u0.top.value.clone() }, sc: { value: u0.sc.value.clone() }, mo: { value: 0 }, deep: { value: 0 }, up: { value: 0 }, fogC: { value: new T.Color() } },
    fragmentShader: skies[0].fragmentShader.replace('uniform sampler2D m;', 'uniform sampler2D m,m2;uniform float k,deep,up;uniform vec3 fogC;').replace('vec3 k=texture2D(m,', 'vec2 uv=').replace(').rgb;', ';vec3 K=mix(texture2D(m,uv).rgb,texture2D(m2,uv).rgb,k);').replace(/\bk(?=[=+]|,vec3|,top|,1)/g, 'K').replace('gl_FragColor=', 'K=mix(K,fogC,up*smoothstep(9.,-1.,e));K=mix(K,mix(fogC,vec3(.32,.78,.95),smoothstep(6.,60.,e)),deep);gl_FragColor=') })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const A = PLACES.map(p => { const t = THEMES[p.key], a = p.air || {}, C = q => new T.Color(q); return { dir: new T.Vector3(...t.sunDir).normalize(), sun: C(a.sun || t.sun), hs: C(a.hs || t.hemiSky), hg: C(a.hg || t.hemiGround), fog: C(a.fog || t.fog), low: C(a.low || t.skyLow), sunI: a.sunI || t.sunI * (p.sun || 1), hemiI: a.hemiI || t.hemiI * (p.bright || 1), near: a.near || Math.min(60, t.fogNear), far: a.far || 215, deep: a.deep || 0, up: a.up || 0 }; }), dir = A[0].dir.clone(), mix = (a, b, k) => a + (b - a) * k, ways = makeWays(scene, splash);
  // w: where the journey is. A = height of the ball's world; pad, p = the way to another one that it is on, and how far; crossed = through the clouds or the water; surf = height of the sea's face
  const w = { i: 0, next: 1, lap: 0, k: 0, A: 0, pad: '', p: 0, crossed: false, surf: null, lo: 0, hi: 1e9, gate: null }, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const place = z => { const lv = altOf(w.crossed ? w.next : w.i); for (const [i, g] of parts.entries()) { const p = PLACES[i]; let q = p.z; while (q + p.len < z - (p.gate ? 60 : 14)) q += LAP; g.position.set(0, altOf(i) - w.A, q); g.visible = q < z + AHEAD && altOf(i) === lv; } };
  return { parts, sky, dir, w, ways, th: THEMES[PLACES[0].key], skies: skies.map(q => q.uniforms.m.value),
    restart() { this.travel(0, null, 0); place(0); parts[0].userData.first.visible = false; ways.clear(); },
    // x: metres; gate, p: the way that the ball is on (places.js) and the share of it that is done
    travel(x, gate, p) {
      const a = placeAt(x * M), g = gate || gateAfter(x), border = g.at + 16; Object.assign(w, a, { pad: '', p: 0, crossed: false, gate: g }); g.zg = g.at * M;
      if (gate) { const c = CROSS[g.pad], next = (g.i + 1) % PLACES.length, h0 = altOf(g.i), h1 = altOf(next); Object.assign(w, { i: g.i, next, lap: placeAt(g.at * M).lap, pad: g.pad, p, crossed: p >= c, A: h0 + (h1 - h0) * climb(g.pad, p), k: g.pad === 'twister' ? ss(.32, .74, p) : ss(c - .02, c + .03, p) }); w.surf = g.pad === 'dive' ? h1 + SURFACE : g.pad === 'whale' && !w.crossed ? w.A + SURFACE * (1 - p / c) : null; w.lo = w.crossed ? border : border - 1; w.hi = w.crossed ? 1e9 : border; }
      else { w.A = altOf(w.i); w.surf = w.A < 0 ? w.A + SURFACE : null; w.lo = w.A ? (w.lap * LAP + PLACES[w.i].z) / M : 1e-6; w.hi = border; }
      return w;
    },
    get world() { const h = altOf(w.crossed ? w.next : w.i); return h > 0 ? 'sky' : h < 0 ? 'deep' : ''; },
    // the light of the place where the ball is: sun, sky and haze change slowly on the way to the next one
    light({ sun, hemi, fog, back }) {
      const { i, next, k } = w, a = A[i], b = A[next], u = sky.material.uniforms, p = skies[i].uniforms, q = skies[next].uniforms; dir.copy(a.dir).lerp(b.dir, k).normalize(); u.s.value.copy(dir); for (const v of waters) v.sunDir.value.copy(dir); if (dir.y < .36) { dir.y = .36; dir.normalize(); } filmSun([dir.x, dir.y, dir.z]); // a low sun in the picture, but never so low that the grass goes dark
      sun.color.copy(a.sun).lerp(b.sun, k); sun.intensity = mix(a.sunI, b.sunI, k); hemi.color.copy(a.hs).lerp(b.hs, k); hemi.groundColor.copy(a.hg).lerp(b.hg, k); hemi.intensity = mix(a.hemiI, b.hemiI, k); fog.color.copy(a.fog).lerp(b.fog, k); fog.near = mix(a.near, b.near, k); fog.far = mix(a.far, b.far, k); back.copy(a.low).lerp(b.low, k);
      u.m.value = p.m.value; u.m2.value = q.m.value; u.k.value = k; u.top.value.copy(p.top.value).lerp(q.top.value, k); u.sc.value.copy(p.sc.value).lerp(q.sc.value, k); u.mo.value = mix(p.mo.value, q.mo.value, k); u.deep.value = mix(a.deep, b.deep, k); u.up.value = mix(a.up, b.up, k); u.fogC.value.copy(fog.color);
      for (const v of waters) { v.fogColor.value.copy(fog.color); v.fogNear.value = fog.near; v.fogFar.value = fog.far; } ways.fog(fog.color);
    },
    // y: height of the ball in the picture; hit: seconds since it came down on the way
    update(t, dt, z, cam, y = 0, hit = 99, missed = false) {
      place(z); if (z > LAP / 2) parts[0].userData.first.visible = true; ways.update(t, dt, w.gate, altOf(w.gate.i), w, z, y, hit, missed);
      for (const g of parts) if (g.visible) { g.userData.update(t, dt, [0, 0, z - g.position.z], false, t); g.userData.extra?.(t); g.userData.more?.update(t); } filmTick(t); for (const v of waters) v.t.value = t; sky.material.uniforms.t.value = t; sky.position.copy(cam.position);
    } };
}
