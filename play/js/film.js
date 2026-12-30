// Animated-film look for the forest world: painted sky, rolling meadow, leafy trees, swaying grass, timber rails.
// Only pictures are built here. The track, the walls the ball bounces off, strokes and clock are not touched.
import * as T from '../vendor/three-lite.js';
import { DS } from './track.js';
import { mulberry } from './scenery.js';

export const FILM = {
  skyTop: '#2b7fd6', skyMid: '#8fd3ef', skyLow: '#fdf0cc', fog: '#dcf1f5', fogNear: 34, fogFar: 210, ground: '#6cc24c', ground2: '#3f9a58', rail: '#c58447', railTop: '#f6cd8c', slab: '#80573a', accent: '#ffd76a', sun: '#ffe7b0', sunDir: [.42, .62, .55], hemiSky: '#cfe4ff', hemiGround: '#d2bd7c', sunI: 3.35, hemiI: 1.9,
  surf: { grass: ['#93da62', '#7ccb52'], cushion: ['#7fd873', '#6ecb68'], wood: ['#e0a765', '#cf9250'], stone: ['#d8cfb8', '#c6bca3'] },
};
const col = h => new T.Color(h), mixc = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1 + 3) * .3 + vn(x * 4.3 + 1, y * 4.3 + 9) * .15;

// ---- material: soft sunlight with drifting cloud shade, light through leaves, a bright edge against the sun
const U = { fT: { value: 0 }, fSun: { value: new T.Vector3(0, 1, 0) } };
export const filmTick = t => { U.fT.value = t; };
export const filmSun = d => U.fSun.value.set(...d).normalize();
export function filmMat(o = {}, f = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...o }), key = 'film' + (f.sway || 0) + (f.leaf || 0) + (f.rim || 0) + (f.soft || 0) + (f.own ? 'own' : '') + (f.walk ? 'walk' : '') + (f.dark ? 'dark' : '');
  m.userData.film = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = (f.own ? 'attribute float own;' : '') + (f.walk ? 'attribute float limb;' : '') + 'uniform float fT;varying vec3 vFw;\n' + (f.own ? s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=mix(color.xyz,vColor.xyz,own);\n#endif') : s.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 fo=vec3(0.);
#ifdef USE_INSTANCING
fo=instanceMatrix[3].xyz;
#endif
${f.walk ? `{float ph=fT*6.4
#ifdef USE_INSTANCING_COLOR
+instanceColor.r*17.+instanceColor.b*9.
#endif
;float l=abs(limb);if(l>.5){float a=sin(ph)*sign(limb)*(l<1.5?.52:-.46),py=l<1.5?.5:.84,c=cos(a),s=sin(a),y=transformed.y-py,z=transformed.z;transformed.y=py+y*c-z*s;transformed.z=y*s+z*c;}transformed.y+=abs(cos(ph))*.03;}` : ''}
${f.sway ? `{float k=${f.leaf ? 'max(0.,position.y-1.)*.022' : 'position.y*position.y*.34'}*${f.sway.toFixed(2)};float w=sin(fT*1.5+fo.x*.35+fo.z*.28)+.5*sin(fT*3.1+fo.x*1.1${f.leaf ? '+position.x*2.+position.z*2.' : ''});transformed.x+=w*k;transformed.z+=w*k*.6;}` : ''}
vec4 fw=vec4(transformed,1.);
#ifdef USE_INSTANCING
fw=instanceMatrix*fw;
#endif
vFw=(modelMatrix*fw).xyz;`);
    s.fragmentShader = 'uniform float fT;uniform vec3 fSun;varying vec3 vFw;\n' + s.fragmentShader
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec2 q=vFw.xz*.045+vec2(fT*.012,fT*.006);float c=sin(q.x*2.1+sin(q.y*1.7+1.))+sin(q.y*2.6+sin(q.x*1.3));reflectedLight.directDiffuse*=1.-.${f.soft ? '16' : '30'}*smoothstep(.35,1.25,c);
vec3 vd=normalize(cameraPosition-vFw);float back=max(0.,dot(-vd,fSun));
${f.leaf ? 'reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,.95,.35)*(.10+.42*pow(back,2.))*(.4+.6*getShadowMask0());' : ''}
${f.rim ? `vec3 wn=inverseTransformDirection(normal,viewMatrix);float r=pow(1.-max(0.,dot(wn,vd)),3.);reflectedLight.directDiffuse+=vec3(1.,.86,.55)*r*${f.rim.toFixed(2)}*max(0.,dot(wn,fSun)+.35);` : ''}}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (f.dark ? '\nif(vMapUv.x>1.)totalEmissiveRadiance*=.05;' : '')) // windows drawn one sheet further on are the ones where nobody is at home
      .replace(/getShadowMask0\(\)/g, '1.')
      .replace('#include <opaque_fragment>', `outgoingLight=mix(outgoingLight,1.-exp(-outgoingLight*1.55),smoothstep(.35,1.1,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))));
#include <opaque_fragment>`);
  };
  m.onBeforeCompile = m.userData.film; m.customProgramCacheKey = () => key; return m;
}

// ---- painted textures
const cache = {};
// big pictures are kept for the hole on screen and the one before; older ones leave the graphics memory
const turn = []; export const keepTwo = (key, make) => { const t = make(), i = turn.indexOf(key); if (i >= 0) turn.splice(i, 1); turn.push(key); while (turn.length > 2) { const k = turn.shift(); cache[k]?.dispose(); delete cache[k]; } return t; };
function tex(key, w, h, draw, clamp, mips = true) {
  if (cache[key]) return cache[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = mips; t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter; return cache[key] = t;
}
const rnd = mulberry(5), rr = (a, b) => a + (b - a) * rnd();
const wrapDraw = (S, x, y, r, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) f(x + dx, y + dy); };
const meadowTex = () => tex('meadow', 512, 512, (g, S) => {
  g.fillStyle = '#e4ecd4'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 150; i++) { const x = rr(0, S), y = rr(0, S), r = rr(20, 70), v = rnd() < .5 ? '255,255,225' : '150,195,170'; wrapDraw(S, x, y, r, (a, b) => { const q = g.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, `rgba(${v},.28)`); q.addColorStop(1, `rgba(${v},0)`); g.fillStyle = q; g.fillRect(a - r, b - r, r * 2, r * 2); }); }
  g.lineCap = 'round'; for (let i = 0; i < 2600; i++) { const x = rr(0, S), y = rr(0, S), l = rr(9, 22), b = rr(-5, 5), k = i / 2600; g.lineWidth = rr(1.4, 3.4); g.strokeStyle = k < .5 ? `rgba(${rr(120, 160) | 0},${rr(175, 205) | 0},${rr(130, 160) | 0},.42)` : `rgba(255,255,${rr(190, 230) | 0},.5)`; wrapDraw(S, x, y, l, (p, q) => { g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + b * .3, q - l * .6, p + b, q - l); g.stroke(); }); }
});
export const fairwayTex = () => tex('fairway', 512, 512, (g, S) => { // short mown grass: fine strokes, a few clippings
  g.fillStyle = '#eef3e0'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { const x = rr(0, S), y = rr(0, S), l = rr(5, 11), b = rr(-2, 2); g.lineWidth = rr(1, 2.2); g.strokeStyle = rnd() < .5 ? `rgba(168,205,150,${rr(.25, .5)})` : `rgba(255,255,226,${rr(.3, .6)})`; wrapDraw(S, x, y, l, (p, q) => { g.beginPath(); g.moveTo(p, q); g.lineTo(p + b, q - l); g.stroke(); }); }
});
const timberTex = () => tex('timber', 512, 256, (g, W, H) => { // two planks end to end, grain along the rail
  for (let k = 0; k < 2; k++) { const x0 = k * W / 2; g.fillStyle = k ? '#f3e2c8' : '#fdf1dc'; g.fillRect(x0, 0, W / 2, H); g.save(); g.beginPath(); g.rect(x0, 0, W / 2, H); g.clip();
    const kx = x0 + rr(70, 180), ky = rr(70, 190); for (let i = 0; i < 34; i++) { const y = i * H / 33 + rr(-3, 3); g.strokeStyle = `rgba(150,92,48,${rr(.12, .34)})`; g.lineWidth = rr(1, 3.4); g.beginPath(); for (let x = -4; x <= W / 2 + 4; x += 8) { const X = x0 + x, d = Math.hypot((X - kx) * .45, y - ky), p = 26 * Math.exp(-d * d / 900) * Math.sign(y - ky || 1); const Y = y + p + Math.sin(x * .02 + i) * 2.5; x < 0 ? g.moveTo(X, Y) : g.lineTo(X, Y); } g.stroke(); }
    g.fillStyle = 'rgba(128,72,36,.55)'; g.beginPath(); g.ellipse(kx, ky, 13, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(92,48,22,.6)'; g.beginPath(); g.ellipse(kx, ky, 6, 4, 0, 0, 7); g.fill(); g.restore();
    g.fillStyle = 'rgba(74,38,16,.72)'; g.fillRect(x0 - 2, 0, 5, H); g.fillStyle = 'rgba(255,255,240,.5)'; g.fillRect(x0 + 4, 0, 3, H); for (const y of [H * .28, H * .72]) for (const x of [x0 + 18, x0 + W / 2 - 18]) { g.fillStyle = 'rgba(80,46,24,.75)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(74,38,16,.72)'; g.fillRect(W - 3, 0, 3, H);
});
const leafTex = () => tex('leaf', 256, 256, (g, S) => { // a spray of leaves on a clear background
  g.clearRect(0, 0, S, S); const lf = (x, y, a, l, v) => { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, -l * .3, 0, l * .3); q.addColorStop(0, `rgb(${Math.min(255, v + 26)},${Math.min(255, v + 26)},${v})`); q.addColorStop(1, `rgb(${v - 26},${v - 18},${v - 16})`); g.fillStyle = q; g.beginPath(); g.moveTo(-l * .5, 0); g.quadraticCurveTo(0, -l * .42, l * .5, 0); g.quadraticCurveTo(0, l * .42, -l * .5, 0); g.fill(); g.restore(); };
  for (let i = 0; i < 150; i++) { const k = 1 - i / 150, a = rr(0, 6.283), r = S * .40 * Math.sqrt(k) * rr(.75, 1.05); lf(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r, a + rr(-.7, .7), rr(30, 46), 198 + (1 - k) * 34 + rr(-14, 14) | 0); }
}, true);
export const glow = () => tex('fglow', 64, 64, (g, S) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); }, true);

// ---- sky: painted once on a wide strip (all round, from 8 degrees below to 47 above the horizon)
const E0 = -8, E1 = 47;
const skyTex = () => tex('sky', 2048, 512, (g, W, H) => {
  const Y = e => H * (E1 - e) / (E1 - E0), bg = g.createLinearGradient(0, 0, 0, Y(0)); bg.addColorStop(0, '#2f8be0'); bg.addColorStop(.5, '#4faef0'); bg.addColorStop(.84, '#8fd6f5'); bg.addColorStop(1, '#fdf0cf'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const puff = (x, y, r, c, a) => { for (const dx of [-W, 0, W]) { if (x + dx < -r || x + dx > W + r) continue; const q = g.createRadialGradient(x + dx, y, r * .35, x + dx, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.72, `rgba(${c},${a * .72})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + dx - r, y - r, r * 2, r * 2); } };
  const bank = (cx, base, w, h) => { const b = []; const n = 10 + w / 14 | 0; for (let i = 0; i < n; i++) { const u = rr(-1, 1), top = (1 - Math.pow(Math.abs(u), 1.7)) * h * rr(.55, 1), r = h * rr(.2, .34) * (1.15 - Math.abs(u) * .5); for (let y = 0; y < top; y += r * .7) b.push([cx + u * w + rr(-6, 6), base - y - r * .4, r * (1 - y / h * .25)]); }
    b.sort((p, q) => p[1] - q[1]); for (const [x, y, r] of b) puff(x + r * .2, y + r * .28, r * 1.08, '146,184,222', .55); for (const [x, y, r] of b) puff(x, y, r, '226,240,251', .8); for (const [x, y, r] of b) puff(x - r * .2, y - r * .3, r * .72, '255,253,244', .95); for (let i = 0; i < w / 8; i++) puff(cx + rr(-1, 1) * w, base + rr(-3, 6), h * .2, '196,222,240', .4); };
  for (let i = 0; i < 9; i++) bank((i + rr(.1, .8)) * W / 9, Y(rr(1, 3.5)), rr(80, 150), rr(50, 105)); for (let i = 0; i < 8; i++) bank(rr(0, W), Y(rr(20, 34)), rr(50, 100), rr(20, 38));
  for (let i = 0; i < 26; i++) { const x = rr(0, W), y = Y(rr(12, 42)); for (let k = 0; k < 16; k++) puff(x + k * 9, y + Math.sin(k * .5) * 2, rr(5, 11), '255,255,255', .12); }
  const ridge = (amp, e, seed, top, low, jag) => { const q = g.createLinearGradient(0, Y(e + amp), 0, Y(-3)); q.addColorStop(0, top); q.addColorStop(1, low); g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 3) { const a = x / W * 6.2832, n = .5 + .28 * Math.sin(a * 5 + seed) + .16 * Math.sin(a * 11 + seed * 2.3) + .1 * Math.sin(a * 23 + seed * 5) + jag * (h2(x, seed) - .5); g.lineTo(x, Y(e + amp * n)); } g.lineTo(W, H); g.fill(); };
  ridge(5, 0, 1.7, '#a4d2ea', '#e6f5f0', .02); ridge(3.6, -1.2, 4.1, '#93d2cf', '#dcf3e4', .03); ridge(2.8, -2.6, 2.6, '#8ccb9c', '#cdebca', .16);
}, false, false);
export function filmSky() {
  const m = new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, m: { value: skyTex() }, s: U.fSun },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D m;uniform vec3 s;uniform float t;varying vec3 vD;void main(){vec3 d=normalize(vD);float e=degrees(asin(clamp(d.y,-1.,1.))),u=atan(d.x,d.z)/6.28318+.5+t*.0004;vec4 c=texture2D(m,vec2(u,clamp((e-(${E0}.))/${E1 - E0}.,.004,.996)));vec3 k=c.rgb;k=mix(k,vec3(.013,.21,.62),smoothstep(38.,90.,e)*.6);float q=max(0.,dot(d,s));k+=vec3(1.,.82,.45)*(pow(q,500.)*3.+pow(q,40.)*.35+pow(q,6.)*.10);gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}

// ---- meadow under and around the course
export function filmGround(course) {
  const tr = course.track, group = new T.Group(), xs = [], zs = []; for (let i = 0; i < tr.n; i++) { xs.push(tr.P[i * 3]); zs.push(tr.P[i * 3 + 2]); }
  const pad = 74, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad, cell = 2.7, nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), cols = nx + 1, rows = nz + 1;
  const info = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, floorY: tr.minY - 6 }, pts = [], sd = course.index * 13 + 3; for (let i = 0; i < tr.n; i += 2) pts.push([tr.P[i * 3], tr.P[i * 3 + 1], tr.P[i * 3 + 2], tr.W[i], tr.GROUND[i]]);
  const hts = new Float32Array(rows * cols), dist = new Float32Array(rows * cols), pos = [], colr = [], uv = [], idx = [], sun = col('#8ed653'), mid = col('#5cb850'), cool = col('#3b9563'), dry = col('#d6dc72');
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * cell, z = z0 + r * cell; let dm = 1e9; for (const p of pts) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < dm) dm = d; }
    let lo = 1e9, sw = 0, sy = 0, w = 2; for (const p of pts) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < dm + 2) { if (p[1] < lo) { lo = p[1]; w = p[3]; } } const k = 1 / (1 + (d - dm) * (d - dm) * .25); sw += k; sy += k * p[1]; }
    const base = Math.min(lo, sy / sw + .2), e = Math.max(0, dm - w - 1), n = fbm(x * .035 + sd, z * .035), b = fbm(x * .11 + 5, z * .11 + sd); // follows the course, then gentle waves, then hills that close the view
    const h = Math.max(info.floorY, base - .74 - .13 * Math.min(e, 14) + (b - .5) * 1.5 * ss(1, 7, e) + ss(12, 60, e) * (-3 + 8.5 * n));
    hts[r * cols + c] = h; dist[r * cols + c] = e;
  }
  for (let pass = 0; pass < 6; pass++) { let moved = false; // never above a stretch of the course
    for (let i = 0; i < tr.n; i++) if (tr.segOK[i]) for (let q = -1; q <= 1.01; q += .25) {
      const l = q * (tr.W[i] + .35), x = tr.P[i * 3] + tr.R[i * 3] * l, y = tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * l - .62, z = tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * l, cx = (x - x0) / cell, cz = (z - z0) / cell, ci = Math.floor(cx), ri = Math.floor(cz); if (ci < 0 || ri < 0 || ci >= nx || ri >= nz) continue;
      const fx = cx - ci, fz = cz - ri, A = ri * cols + ci, V = fx + fz <= 1 ? [[A, 1 - fx - fz], [A + 1, fx], [A + cols, fz]] : [[A + 1, 1 - fz], [A + cols, 1 - fx], [A + cols + 1, fx + fz - 1]], hh = V.reduce((s, v) => s + hts[v[0]] * v[1], 0);
      if (hh > y + .001) { const k = (hh - y) / V.reduce((s, v) => s + v[1] * v[1], 0); for (const [v, w] of V) hts[v] -= k * w; moved = true; }
    } if (!moved) break; }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c, x = x0 + c * cell, z = z0 + r * cell, a = fbm(x * .06 + 11, z * .06 + sd), b = vn(x * .2, z * .2 + sd); let k = a < .5 ? mixc(cool, mid, ss(.22, .5, a)) : mixc(mid, sun, ss(.5, .74, a)); if (b > .72) k = mixc(k, dry, (b - .72) * 1.1); k = mixc(k, sun, .35 * (1 - ss(0, 5, dist[i]))); pos.push(x, hts[i], z); colr.push(k.r, k.g, k.b); uv.push(x * .24, z * .24); }
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) { const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, filmMat({ map: meadowTex() })); m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  info.height = (x, z) => { const c = Math.min(cols - 1.001, Math.max(0, (x - x0) / cell)), r = Math.min(rows - 1.001, Math.max(0, (z - z0) / cell)), ci = Math.floor(c), ri = Math.floor(r), fx = c - ci, fz = r - ri, A = ri * cols + ci; return fx + fz <= 1 ? hts[A] * (1 - fx - fz) + hts[A + 1] * fx + hts[A + cols] * fz : hts[A + 1] * (1 - fz) + hts[A + cols] * (1 - fx) + hts[A + cols + 1] * (fx + fz - 1); };
  return { group, info };
}

// ---- mesh helpers: parts with own normals and colours joined into one shape
class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  v(p, n, c, u = [.5, .5]) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.u.push(...u); return this.p.length / 3 - 1; }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
  ring(y0, r0, y1, r1, c0, c1, seg = 7, ox0 = 0, ox1 = 0) { const b = this.p.length / 3, sl = (r0 - r1) / (Math.hypot(y1 - y0, r0 - r1) || 1); for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, x = Math.cos(a), z = Math.sin(a); this.v([x * r0 + ox0, y0, z * r0], [x, sl, z], c0); this.v([x * r1 + ox1, y1, z * r1], [x, sl, z], c1); } for (let k = 0; k < seg; k++) { const q = b + k * 2; this.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } }
  join(o) { const b = this.p.length / 3; this.p.push(...o.p); this.n.push(...o.n); this.c.push(...o.c); this.u.push(...o.u); for (const k of o.i) this.i.push(k + b); return this; }
  ball(cx, cy, cz, sx, sy, sz, detail, colour, wob = 0, rng) { const g = new T.IcosahedronGeometry(1, detail), P = g.attributes.position, b = this.p.length / 3; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), f = 1 + wob * (vn(x * 2 + cx * 7 + 9, y * 2 + z * 2 + 9) - .5) * 2, n = new T.Vector3(x / sx, y / sy, z / sz).normalize(); this.v([cx + x * sx * f, cy + y * sy * f, cz + z * sz * f], [n.x, n.y, n.z], colour(n, y)); this.i.push(b + k); } }
}
const leafy = (dark, mid, lite) => { const a = col(dark), b = col(mid), c = col(lite); return (t) => t < .5 ? mixc(a, b, t * 2) : mixc(b, c, t * 2 - 1); };
// a leafy crown: dark balls inside, sprays of leaves standing out all round, shaded as one soft round form
function crown(s, blobs, pal, rng, per = 15) {
  const y0 = Math.min(...blobs.map(b => b[1] - b[3])), y1 = Math.max(...blobs.map(b => b[1] + b[3]));
  for (const [x, y, z, r] of blobs) {
    s.ball(x, y, z, r * .8, r * .76, r * .8, 0, () => pal(.05));
    for (let k = 0; k < per; k++) { const q = (k + .5) / per, yy = 1 - 1.72 * q, a = k * 2.4 + rng() * .5, h = Math.sqrt(Math.max(0, 1 - yy * yy)), n = new T.Vector3(Math.cos(a) * h, yy, Math.sin(a) * h), c = new T.Vector3(x, y, z).addScaledVector(n, r * .78), f = n.clone().add(new T.Vector3((rng() - .5) * .9, .35 + (rng() - .5) * .6, (rng() - .5) * .9)).normalize();
      const u = new T.Vector3(0, 1, 0).cross(f); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); const v = f.clone().cross(u), w = rng() * 6.28, cu = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w)), cv = u.clone().multiplyScalar(-Math.sin(w)).addScaledVector(v, Math.cos(w)), e = r * (.72 + rng() * .24), b = s.p.length / 3;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(cu, i * e).addScaledVector(cv, j * e), nn = p.clone().sub(new T.Vector3(x, y - r * .25, z)).normalize(), t = (p.y - y0) / (y1 - y0) * .62 + (n.y * .5 + .5) * .38; s.v([p.x, p.y, p.z], [nn.x, nn.y, nn.z], pal(Math.max(0, Math.min(1, t + (rng() - .5) * .1))), [(i + 1) / 2, (j + 1) / 2]); }
      s.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  }
}
const bark = col('#6b4630'), bark2 = col('#a87750'), trunk = (h, r) => { const s = new Shape(); s.ring(-.6, r * 1.9, .25, r * 1.1, bark, bark, 7); s.ring(.25, r * 1.1, h * .6, r * .8, bark, bark2, 7, 0, .08); s.ring(h * .6, r * .8, h, r * .6, bark2, bark, 7, .08, -.02); return s; };
function prefabs(rng) {
  const P = {};
  const add = (n, leaf, solid) => { P[n] = { leaf, solid }; };
  { const s = new Shape(); crown(s, [[0, 2.75, 0, 1.25], [1.05, 2.2, .35, .85], [-.95, 2.3, -.3, .9], [.15, 2.1, -.95, .8], [-.2, 3.55, .15, .8]], leafy('#1d6b48', '#4fb045', '#c3ea5a'), rng, 14); s.join(trunk(2.2, .24)); add('oak', s.geo(), null); }
  { const s = new Shape(); crown(s, [[0, 3.0, 0, .95], [.35, 3.95, .1, .75], [-.45, 2.45, .25, .7], [.5, 2.35, -.3, .65]], leafy('#2b7a55', '#79c456', '#e6f07a'), rng, 13); s.join(trunk(2.6, .15)); add('birch', s.geo(), null); }
  { const s = new Shape(); crown(s, [[0, 2.6, 0, 1.15], [.95, 2.25, -.2, .8], [-.9, 2.2, .3, .8], [.1, 3.3, .1, .75]], leafy('#ee6f9f', '#ffa9c9', '#fff0f4'), rng, 14); s.join(trunk(2.1, .2)); add('blossom', s.geo(), null); }
  { const s = new Shape(); crown(s, [[0, .5, 0, .68], [.62, .38, .15, .5], [-.55, .4, -.1, .52]], leafy('#1f7450', '#58b64a', '#c9ec67'), rng, 11); add('bush', s.geo(), null); }
  { const s = new Shape(), a = col('#14564a'), b = col('#2f8a55'), c = col('#8fd06a'); let y = .75; for (let k = 0; k < 6; k++) { const r = 1.38 * (1 - k * .145), h = 1.35 * (1 - k * .06), n = 14, bi = s.p.length / 3, of = k * .4; for (let i = 0; i <= n; i++) { const an = i / n * 6.2832 + of, o = i % 2, x = Math.cos(an), z = Math.sin(an), rr1 = r * (o ? 1 : .76), yb = y - (o ? .2 : -.04); s.v([x * r * .12, y + h, z * r * .12], [x * .7, .7, z * .7], mixc(a, b, k / 6)); s.v([x * r * .6, y + h * .38, z * r * .6], [x * .8, .6, z * .8], mixc(b, c, .12 + k * .09)); s.v([x * rr1, yb, z * rr1], [x * .9, .45, z * .9], o ? mixc(b, c, .55 + k * .09) : mixc(a, b, .7)); } for (let i = 0; i < n; i++) { const q = bi + i * 3; s.i.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5); } y += h * .52; } s.join(trunk(1.2, .2)); add('pine', null, s.geo()); }
  { const s = new Shape(), g0 = col('#7d8791'), g1 = col('#b9bfba'), ms = col('#84c455'); const c = (n) => n.y > .45 ? mixc(g1, ms, (n.y - .45) * 2.4) : mixc(g0, g1, n.y + .5); s.ball(0, .28, 0, 1.1, .78, .92, 1, c, .16); s.ball(.98, .1, .42, .5, .4, .46, 1, c, .14); s.ball(-.8, .06, .6, .34, .26, .32, 1, c, .1); add('rock', null, s.geo()); }
  { const s = new Shape(), st = col('#fff4dc'), rd = col('#f0523f'), r2 = col('#ff8a5c'), wh = col('#fffaf0'); const one = (x, z, k) => { const b = s.p.length; s.ring(0, .13 * k, .5 * k, .09 * k, st, st, 7); const cap = [[.0, .92], [.3, .84], [.47, .62], [.5, .46], [.3, .44]]; for (let i = 0; i < 4; i++) s.ring(cap[i + 1][1] * k, cap[i + 1][0] * k, cap[i][1] * k, cap[i][0] * k, i > 2 ? st : mixc(rd, r2, 1 - i / 3), i > 2 ? rd : mixc(rd, r2, 1 - i / 4), 10); for (const [a, r, y] of (k < 1 ? [] : [[.4, .3, .8], [2.3, .34, .76], [4.2, .28, .82], [5.4, .43, .62], [3.2, .44, .6]])) s.ball(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, .06 * k, .035 * k, .06 * k, 0, () => wh); for (let i = b; i < s.p.length; i += 3) { s.p[i] += x; s.p[i + 2] += z; } }; one(0, 0, 1); one(.55, .2, .62); one(-.35, .42, .45); add('mushroom', null, s.geo()); }
  return P;
}
// one patch of grass: a few curved blades, dark at the root and bright at the tip
function tuft(n, rng) {
  const s = new Shape(), a = col('#55ac4b'), b = col('#86cf52'), c = col('#d3ee7c');
  for (let k = 0; k < n; k++) { const an = rng() * 6.283, r = .03 + rng() * .24, h = .15 + rng() * .24, w = .015 + rng() * .013, bx = Math.cos(an) * r, bz = Math.sin(an) * r, t = rng() * 6.283, tx = Math.cos(t) * w, tz = Math.sin(t) * w, l = .1 + rng() * .16, dx = Math.cos(an) * l, dz = Math.sin(an) * l, q = s.p.length / 3, N = [dx * .6, 1, dz * .6];
    s.v([bx - tx, -.05, bz - tz], N, a); s.v([bx + tx, -.05, bz + tz], N, a); s.v([bx - tx * .7 + dx * .35, h * .6, bz - tz * .7 + dz * .35], N, b); s.v([bx + tx * .7 + dx * .35, h * .6, bz + tz * .7 + dz * .35], N, b); s.v([bx + dx, h, bz + dz], N, c); k % 2 ? s.i.push(q, q + 1, q + 4) : s.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3, q + 2, q + 3, q + 4); }
  return s.geo();
}
function flower(petals, len, rng) { // white petals take the colour of the instance, the heart stays yellow
  const s = new Shape(), st = col('#3f9a4a'), y = col('#ffc928'), h = .36; let q = s.p.length / 3; s.v([-.012, -.05, 0], [0, 1, 0], st); s.v([.012, -.05, 0], [0, 1, 0], st); s.v([.02, h, 0], [0, 1, 0], st); s.i.push(q, q + 1, q + 2);
  const w = col('#ffffff'), w2 = col('#e9e2ea'), tilt = .45, P = (r, a, up) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return [.02 + x, h + up + z * tilt * -1, z]; };
  for (let k = 0; k < petals; k++) { const a = k / petals * 6.283, d = 3.1416 / petals * .92; q = s.p.length / 3; s.v(P(.02, a, 0), [0, 1, .3], w2); s.v(P(len, a - d, .015), [0, 1, .3], w); s.v(P(len * 1.18, a, .005), [0, 1, .3], w); s.v(P(len, a + d, .015), [0, 1, .3], w); s.i.push(q, q + 2, q + 1, q, q + 3, q + 2); }
  q = s.p.length / 3; s.v(P(0, 0, .035), [0, 1, .3], y); for (let k = 0; k < 5; k++) s.v(P(len * .34, k * 1.2566, .02), [0, 1, .3], y); for (let k = 0; k < 5; k++) s.i.push(q, q + 1 + (k + 1) % 5, q + 1 + k); return s.geo();
}
function inst(geo, mat, items) {
  const m = new T.InstancedMesh(geo, mat, items.length), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); items.forEach((o, i) => { M.compose(new T.Vector3(o.x, o.y, o.z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), new T.Vector3(o.s, o.sy ?? o.s, o.s)); m.setMatrixAt(i, M); m.setColorAt(i, col(o.c || '#ffffff')); }); m.computeBoundingSphere(); return m;
}
const chunks = (items, size) => { const by = new Map(); for (const o of items) { const k = Math.floor(o.x / size) + ',' + Math.floor(o.z / size); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } return [...by.values()]; };

export function filmDecor(course, ground, quality) {
  const tr = course.track, rng = mulberry(course.index * 977 + 21), group = new T.Group(), low = quality === 'low', H = ground.info.height, pts = []; for (let i = 0; i < tr.n; i += 2) pts.push([tr.P[i * 3], tr.P[i * 3 + 2], tr.W[i]]);
  const gap = (x, z) => { let d = 1e9; for (const p of pts) { const q = Math.hypot(p[0] - x, p[1] - z) - p[2]; if (q < d) d = q; } return d; }, near = (r0, r1, pow = 1) => { const p = pts[rng() * pts.length | 0], a = rng() * 6.283, d = p[2] + r0 + Math.pow(rng(), pow) * (r1 - r0); return [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d]; };
  const leaf = filmMat({ map: leafTex(), alphaTest: .5, side: T.DoubleSide }, { sway: 1, leaf: 1 }), solid = filmMat({}, { rim: .5 }), grass = filmMat({ side: T.DoubleSide }, { sway: 1.6, leaf: 0, soft: 1 }), pf = prefabs(rng), trees = [], size = { oak: [1.7, 4.4], birch: [1.1, 4.7], blossom: [1.5, 4], pine: [1.4, 5], bush: [1.05, 1.2], rock: [1.3, 1.1], mushroom: [.6, 1] };
  const kinds = ['oak', 'pine', 'birch', 'oak', 'pine', 'bush', 'bush', 'rock', 'mushroom', 'blossom', 'pine', 'bush'], put = {}, spots = [];
  for (let n = 0, tries = 0; n < (low ? 60 : 118) && tries < 3000; tries++) {
    const [x, z] = near(2.2, 24, 1.25), k = kinds[rng() * kinds.length | 0], big = size[k][0], s = k === 'mushroom' ? .7 + rng() * .8 : k === 'rock' ? .5 + rng() * .8 : .85 + rng() * .65; if (gap(x, z) < big * s + (size[k][1] > 2 ? 1.5 : .7)) continue; if (spots.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + big * s) * .72)) continue;
    spots.push([x, z, big * s]); const y = H(x, z) - .06; (put[k] ||= []).push({ x, y, z, s, ry: rng() * 6.283, c: ['#ffffff', '#f3ffe6', '#ffeeda', '#e2f7ff'][rng() * 4 | 0] }); trees.push([x, y, z, big * s, size[k][1] * s]); n++;
  }
  const cast = !low; for (const k in put) { const f = pf[k]; for (const [g, m] of [[f.leaf, leaf], [f.solid, solid]]) if (g) for (const c of chunks(put[k], 60)) { const o = inst(g, m, c); o.castShadow = cast; o.receiveShadow = k === 'rock' || k === 'mushroom'; group.add(o); } }
  group.userData.trees = trees;
  // the wood on the hills: simple round and pointed trees, many of them
  { const a = new Shape(), pal = leafy('#1f6a52', '#4fa653', '#b7de62'); crown(a, [[0, 1.55, 0, 1.2], [.8, 1.05, .3, .75]], pal, rng, 9); const b = new Shape(), d = col('#1b5e50'), l = col('#6fbb62'); for (let k = 0; k < 3; k++) b.ring(.3 + k * .95, 1.05 - k * .27, 1.75 + k * .95, .05, l, d, 7); const A = [], B = [];
    for (let n = 0, tries = 0; n < (low ? 110 : 300) && tries < 4000; tries++) { const [x, z] = near(22, 62); if (gap(x, z) < 20 || x < ground.info.minX + 3 || x > ground.info.maxX - 3 || z < ground.info.minZ + 3 || z > ground.info.maxZ - 3) continue; const s = 1.25 + rng() * 1.05; (fbm(x * .05, z * .05) > .48 ? A : B).push({ x, y: H(x, z) - .4, z, s, sy: s * (.9 + rng() * .4), ry: rng() * 6.28, c: ['#ffffff', '#fff6d8', '#e4fff0'][rng() * 3 | 0] }); n++; }
    for (const [g, it, m] of [[a.geo(), A, leaf], [b.geo(), B, solid]]) for (const c of chunks(it, 400)) group.add(inst(g, m, c)); }
  // grass and flowers along the course, thinning out with the distance
  { const g = [], fl = [[], []], tint = ['#ffffff', '#e8ffd8', '#fff7cf', '#d3f3df'], fc = ['#ffffff', '#ffffff', '#ffd94a', '#ff9ec4', '#c9a4ff', '#ff8f6b'], N = low ? 800 : 1900;
    for (let n = 0, tries = 0; n < N && tries < N * 3; tries++) { const [x, z] = near(.4, 11, 2.1), d = gap(x, z); if (d < .42) continue; const s = .75 + rng() * .75 + ss(1, 6, d) * .35; g.push({ x, y: H(x, z), z, s, ry: rng() * 6.283, c: tint[rng() * 4 | 0] }); n++; }
    for (let n = 0, tries = 0; n < (low ? 220 : 760) && tries < 9000; tries++) { const [x, z] = near(.5, 13, 1.7), p = fbm(x * .22 + 31, z * .22); if (p < .52 || gap(x, z) < .5) continue; const k = Math.floor(vn(x * .13 + 4, z * .13) * 5.99); fl[k > 3 ? 1 : 0].push({ x, y: H(x, z) + .02, z, s: .8 + rng() * .7, ry: rng() * 6.283, c: rng() < .75 ? fc[k] : fc[rng() * 6 | 0] }); n++; }
    for (const [i, dir] of [[0, -1], [tr.n - 1, 1]]) for (let n = 0; n < (low ? 60 : 150); n++) { const f = dir * (.5 + rng() * 4.5), l = (rng() * 2 - 1) * (tr.W[i] + 2.5), x = tr.P[i * 3] + tr.T[i * 3] * f + tr.R[i * 3] * l, z = tr.P[i * 3 + 2] + tr.T[i * 3 + 2] * f + tr.R[i * 3 + 2] * l, o = { x, y: H(x, z), z, s: .8 + rng() * .7, ry: rng() * 6.283 }; if (n % 3) g.push({ ...o, c: tint[rng() * 4 | 0] }); else fl[n % 2].push({ ...o, c: fc[rng() * 5 | 0] }); }
    for (const [q, N1] of [[pts[0], 130], [pts[pts.length - 1], 110]]) for (let n = 0; n < (low ? N1 * .4 : N1); n++) { const a = rng() * 6.283, d = 1 + rng() * 8, x = q[0] + Math.cos(a) * d, z = q[1] + Math.sin(a) * d; if (gap(x, z) < .4) continue; if (n % 3) g.push({ x, y: H(x, z), z, s: .8 + rng() * .7, ry: rng() * 6.283, c: tint[rng() * 4 | 0] }); else fl[n % 2].push({ x, y: H(x, z) + .02, z, s: .8 + rng() * .6, ry: rng() * 6.283, c: fc[rng() * 5 | 0] }); }
    const tg = tuft(9, rng); for (const c of chunks(g, 40)) { const m = inst(tg, grass, c); m.receiveShadow = true; group.add(m); } const f1 = flower(6, .1, rng), f2 = flower(5, .085, rng); for (const [G, it] of [[f1, fl[0]], [f2, fl[1]]]) for (const c of chunks(it, 70)) { const m = inst(G, grass, c); m.receiveShadow = true; group.add(m); } }
  return group;
}

// ---- timber rails. The inner face stands exactly on the wall the ball meets; only the outside and the rounded top are new
export function filmRails(course, st = null) { // st: other material and colours (film-city.js)
  const tr = course.track, s = new Shape(), A = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], add = (p, d, k, u, h) => [p[0] + d[0] * k + u[0] * h, p[1] + d[1] * k + u[1] * h, p[2] + d[2] * k + u[2] * h], face = st ? st.face : col('#d9954f'), top = st ? st.top : col('#ffdca0'), out = st ? st.out : col('#b9763c'), lit = st?.glow;
  const sweep = fr => { let last = null; for (const f of fr) { const h = f.h, prof = [[0, 0, -1, 0, face, 0], ...(lit ? [[0, h - .15, -1, 0, face, .36], [0, h - .149, -1, 0, lit, .37], [0, h - .1, -1, 0, lit, .39], [0, h - .099, -1, 0, face, .4]] : []), [0, h - .07, -1, 0, face, .42], [.05, h, -.45, .9, top, .5], [.17, h, .45, .9, top, .66], [.23, h - .07, 1, 0, out, .74], [.23, -.62, 1, 0, out, 1.2]], row = [], plank = Math.floor(f.s / 1.5), j = .92 + .16 * h2(plank, 3); for (const [k, y, nd, nu, c, v] of prof) { const n = add([0, 0, 0], f.d, nd, f.u, nu), sh = y === 0 ? .74 : y < 0 ? .6 : 1; row.push(s.v(add(f.p, f.d, k, f.u, y), n, c.clone().multiplyScalar(c === lit ? 1 : j * sh), [f.s / 3, v])); }
      if (last) for (let k = 0; k < row.length - 1; k++) { const a = last[k], b = last[k + 1], c = row[k], d = row[k + 1]; f.flip ? s.i.push(a, c, b, b, c, d) : s.i.push(a, b, c, c, b, d); } last = row; } };
  const posts = [];
  for (const side of [-1, 1]) { const WH = side < 0 ? tr.WL : tr.WR; let run = []; const flush = () => { if (run.length > 1) sweep(run); run = []; };
    for (let i = 0; i < tr.n; i++) { const R = A(tr.R, i), Up = A(tr.U, i), d = R.map(x => x * side); if (!(WH[i] > 0) || (i && !tr.segOK[i - 1])) flush(); if (WH[i] > 0 && (tr.segOK[i] || (i && tr.segOK[i - 1]))) { run.push({ p: add(A(tr.P, i), R, side * tr.W[i], Up, 0), d, u: Up, h: WH[i], s: i * DS, flip: side > 0 }); if (i % 18 === 6 && Up[1] > .8) posts.push({ p: add(A(tr.P, i), R, side * (tr.W[i] + .27), Up, 0), h: WH[i] }); } } flush(); }
  let a = null; const runs = []; for (let i = 0; i < tr.n - 1; i++) { if (tr.segOK[i]) { if (a === null) a = i; if (i === tr.n - 2 || !tr.segOK[i + 1]) { runs.push([a, i + 1]); a = null; } } }
  for (const [r0, r1] of runs) for (const [i, dir] of [[r0, -1], [r1, 1]]) if (tr.CAP[dir < 0 ? r0 : r1]) { const w = tr.W[i] + .22, R = A(tr.R, i), Up = A(tr.U, i), d = A(tr.T, i).map(x => x * dir), fr = []; for (let k = 0; k <= 8; k++) fr.push({ p: add(A(tr.P, i), R, -w + 2 * w * k / 8, Up, 0), d, u: Up, h: .7, s: 40 + k / 8 * 2 * w, flip: dir < 0 }); sweep(fr); for (const k of [-1, 1]) posts.push({ p: add(add(A(tr.P, i), R, k * (w - .02), Up, 0), d, .1, Up, 0), h: .7, big: 1 }); }
  const group = new T.Group(), m = new T.Mesh(s.geo(), filmMat({ map: st ? st.map : timberTex() }, { rim: .25, soft: 1 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  { const p = new Shape(), b0 = col('#8a5730'), b1 = col('#d59a58'), t = col('#ffe3ad'); if (st) st.post(p); else { p.ring(-1.1, .13, .02, .12, b0, b1, 8); p.ring(.02, .15, .1, .15, t, t, 8); p.ring(.1, .15, .15, .11, t, t, 10); p.ring(.15, .11, .17, 0, t, t, 10); } for (let i = 0; i < p.n.length; i += 3) if (p.p[i + 1] > .1) { p.n[i] *= .35; p.n[i + 1] = 1; p.n[i + 2] *= .35; } const o = inst(p.geo(), filmMat({}, { rim: .4 }), posts.map(q => ({ x: q.p[0], y: q.p[1] + q.h, z: q.p[2], s: q.big ? 1.15 : .85, sy: 1 }))); o.castShadow = true; group.add(o); }
  return group;
}

// where the spectators stand: a small mound with a few flowers
export function filmStand(pink) {
  const s = new Shape(), a = col('#a6e45f'), b = col('#6cc24c'), c = col('#3f8f52'), w = col('#fffdf5'), p = col(pink ? '#ff8fb8' : '#ffd23f'); s.ring(-1.3, 1.5, -.55, 1.12, c, b, 16); s.ring(-.55, 1.12, -.12, .84, b, a, 16); s.ring(-.12, .84, -.01, .6, a, a, 16); s.ring(-.01, .6, 0, 0, a, a, 16);
  for (let i = 0; i < s.p.length; i += 3) if (s.p[i + 1] > -.2) { s.n[i] *= .4; s.n[i + 1] = 1; s.n[i + 2] *= .4; }
  const r = mulberry(pink ? 4 : 9); for (let k = 0; k < 11; k++) { const an = k * .571 + r() * .3, d = .8 + r() * .22, y = -.12 - (d - .8) * 1.1; for (let q = 0; q < 5; q++) s.ball(Math.cos(an) * d + Math.cos(q * 1.257) * .045, y + .07, Math.sin(an) * d + Math.sin(q * 1.257) * .045, .036, .02, .036, 0, () => k % 3 ? w : p); s.ball(Math.cos(an) * d, y + .085, Math.sin(an) * d, .028, .024, .028, 0, () => col('#ffb400')); }
  const m = new T.Mesh(s.geo(), filmMat({}, { rim: .2 })); m.receiveShadow = true; return m;
}

// the board at the tee: painted planks
export const filmSign = (no, par, world) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), F = 'Jua,"Malgun Gothic",sans-serif', paint = () => {
  g.clearRect(0, 0, 512, 256); const r = mulberry(no * 7 + 1); for (let k = 0; k < 3; k++) { const y = 6 + k * 82, q = g.createLinearGradient(0, y, 0, y + 78); q.addColorStop(0, '#e9b071'); q.addColorStop(1, '#c07f43'); g.fillStyle = q; g.beginPath(); g.roundRect ? g.roundRect(4 + r() * 8, y, 494 - r() * 10, 80, 14) : g.rect(6, y, 498, 80); g.fill(); g.strokeStyle = 'rgba(110,60,25,.28)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); const yy = y + 8 + i * 10; g.moveTo(14, yy); g.bezierCurveTo(150, yy + r() * 8 - 4, 330, yy + r() * 8 - 4, 498, yy); g.stroke(); } }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const T1 = (t, x, y, s, f, o) => { g.font = s + 'px ' + F; g.lineWidth = s * .2; g.strokeStyle = o; g.strokeText(t, x, y); g.fillStyle = f; g.fillText(t, x, y); }; T1('골프는 열정!', 256, 46, 48, '#fff6d6', '#6b3a18'); T1('HOLE ' + no, 256, 130, 86, '#ffffff', '#3f8f3f'); T1(world + ' · PAR ' + par, 256, 212, 37, '#fff6d6', '#6b3a18'); };
  paint(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData.disposable = true; document.fonts?.load('40px Jua', '골프').then(() => { paint(); t.needsUpdate = true; }); return t; };

export { tex, rnd, rr, wrapDraw, col, mixc, vn, Shape, crown, leafy, tuft, flower, inst, chunks, leafTex, meadowTex, timberTex, trunk };
