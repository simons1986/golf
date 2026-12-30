// Builds the 3D scene for a hole: ribbon track, terrain, decor, sky, particles and prop meshes.
import * as THREE from '../vendor/three-lite.js';
import { DS, SURF_IDS } from './track.js';
import { BALL, CUP_R, VORTEX_R } from './physics.js';
import { FILM, filmMat, filmRails, fairwayTex, filmSign } from './film.js';
import { cityFloor, railStyle } from './film-city.js';

export const THEMES = {
  forest:  { skyTop: '#4c9fe0', skyMid: '#bfe3d0', skyLow: '#f4f0c8', fog: '#cfe6c4', fogNear: 40, fogFar: 190, ground: '#4b8f4f', ground2: '#386f3f', rail: '#92623a', railTop: '#c18a55', slab: '#6a4a31', accent: '#ffd76a', sun: '#fff0c0', sunDir: [.55, .62, .35], hemiSky: '#cfeaff', hemiGround: '#5a7a48', exposure: 1.02 },
  village: { skyTop: '#5a9be6', skyMid: '#cfe1f2', skyLow: '#ffdcb4', fog: '#f1dcc0', fogNear: 42, fogFar: 200, ground: '#cdb58d', ground2: '#a99370', rail: '#e1ceae', railTop: '#fff0d2', slab: '#8d6f57', accent: '#ffb866', sun: '#ffe2b0', sunDir: [.45, .55, .5], hemiSky: '#ffeccd', hemiGround: '#8a7255', exposure: 1.0 },
  water:   { skyTop: '#3fa8c8', skyMid: '#b7e6e4', skyLow: '#effbe8', fog: '#c2e8e4', fogNear: 36, fogFar: 180, ground: '#4d9c7a', ground2: '#2f7d68', rail: '#a58852', railTop: '#d9bd7e', slab: '#5d7a66', accent: '#8deaff', sun: '#fffbe0', sunDir: [.4, .7, .3], hemiSky: '#d6fbff', hemiGround: '#4c7e72', exposure: 1.02 },
  snow:    { skyTop: '#6f9ed4', skyMid: '#cfe3f1', skyLow: '#f5fbff', fog: '#dcecf6', fogNear: 36, fogFar: 170, ground: '#f1f8fd', ground2: '#cfe4f0', rail: '#a9d3e4', railTop: '#eafaff', slab: '#8fb2c6', accent: '#b6f4ff', sun: '#ffffff', sunDir: [.35, .6, .45], hemiSky: '#e8f5ff', hemiGround: '#9ab9cc', exposure: 1.06 },
  sky:     { skyTop: '#3f86e8', skyMid: '#a9d2f6', skyLow: '#f2f9ff', fog: '#dcebfb', fogNear: 45, fogFar: 230, ground: '#ffffff', ground2: '#dbe8f8', rail: '#f8e3ac', railTop: '#fff6d8', slab: '#cfd9e8', accent: '#fff0af', sun: '#fff7da', sunDir: [.5, .75, .3], hemiSky: '#e2f1ff', hemiGround: '#a8c4e6', exposure: 1.04 },
  space:   { skyTop: '#05051a', skyMid: '#1d1648', skyLow: '#51307e', fog: '#1d1745', fogNear: 55, fogFar: 260, ground: '#2a2457', ground2: '#1d1945', rail: '#bfa2ff', railTop: '#e6d4ff', slab: '#352d6d', accent: '#e0a6ff', sun: '#d8c8ff', sunDir: [.5, .5, .4], hemiSky: '#8e80d8', hemiGround: '#2a2250', exposure: 1.1 },
};
// base colour of each surface type per theme (multiplied with a grayscale detail texture)
export const SURF_COL = {
  forest:  { grass: ['#74c25c', '#62ac4e'], wood: ['#b88a58', '#a37548'], stone: ['#b9b3a2', '#a39d8d'], cushion: ['#46b457', '#3da64d'], snow: ['#f4fbff', '#e2f0f7'], ice: ['#bfeaff', '#a9dcf2'], cloud: ['#ffffff', '#eef4ff'], metal: ['#9aa6c4', '#8791b0'] },
  village: { grass: ['#7cc863', '#69b455'], wood: ['#c09263', '#a97d52'], stone: ['#d2c3a8', '#bba98a'], cushion: ['#4cb85a', '#42a950'], snow: ['#f4fbff', '#e2f0f7'], ice: ['#bfeaff', '#a9dcf2'], cloud: ['#ffffff', '#eef4ff'], metal: ['#9aa6c4', '#8791b0'] },
  water:   { grass: ['#6ec36a', '#5aae5c'], wood: ['#c79d68', '#ae8553'], stone: ['#b6bdb0', '#9fa89b'], cushion: ['#40b46e', '#37a563'], snow: ['#f4fbff', '#e2f0f7'], ice: ['#bfeaff', '#a9dcf2'], cloud: ['#ffffff', '#eef4ff'], metal: ['#9aa6c4', '#8791b0'] },
  snow:    { grass: ['#8fd2b4', '#78bfa0'], wood: ['#c4a27a', '#ad8c64'], stone: ['#b4c3cc', '#9fb0bb'], cushion: ['#86d8ae', '#72c89b'], snow: ['#f8fdff', '#e6f3fa'], ice: ['#a8e6ff', '#8cd5f0'], cloud: ['#ffffff', '#eef4ff'], metal: ['#9aa6c4', '#8791b0'] },
  sky:     { grass: ['#88d27a', '#73c066'], wood: ['#d6ae78', '#bf9763'], stone: ['#dcd6cb', '#c7c0b3'], cushion: ['#5fc86e', '#53b963'], snow: ['#f8fdff', '#e6f3fa'], ice: ['#bfeaff', '#a9dcf2'], cloud: ['#ffffff', '#e9f1fd'], metal: ['#b2bbd6', '#9ca6c6'] },
  space:   { grass: ['#8f7fe0', '#7c6ccb'], wood: ['#a58a77', '#8e7565'], stone: ['#8d86bb', '#79729f'], cushion: ['#42d3a4', '#36c093'], snow: ['#f4fbff', '#e2f0f7'], ice: ['#9ad8ff', '#82c4ee'], cloud: ['#e8e0ff', '#d3c8f5'], metal: ['#8d9bd0', '#7684b8'] },
};

export let film = true; export const setFilm = on => { film = on; }; const FOREST = { ...THEMES.forest }, FSURF = { ...SURF_COL.forest };
export function filmTheme(on) { film = on; Object.assign(THEMES.forest, on ? FILM : FOREST); Object.assign(SURF_COL.forest, on ? FILM.surf : FSURF); }
export function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const col = hex => new THREE.Color(hex);
const mixc = (a, b, t) => a.clone().lerp(b, t);

// ---- textures (grayscale detail, tinted by vertex colours) ------------------
const texCache = new Map();
function canvasTex(key, size, draw, repeat = true) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texCache.set(key, t); return t;
}
function noise(g, S, n, a, size, lo = 210, hi = 255) { for (let i = 0; i < n; i++) { const v = lo + Math.random() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; const r = size * (.4 + Math.random()); g.beginPath(); g.arc(Math.random() * S, Math.random() * S, r, 0, 7); g.fill(); } }
export function surfaceTexture(kind) {
  return canvasTex('surf_' + kind, 256, (g, S) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S);
    if (kind === 'grass') { noise(g, S, 900, .35, 2.2, 200, 255); for (let i = 0; i < 380; i++) { g.strokeStyle = `rgba(${150 + Math.random() * 100 | 0},255,${150 + Math.random() * 60 | 0},.12)`; g.beginPath(); const x = Math.random() * S, y = Math.random() * S; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 5, y - 6 - Math.random() * 8); g.stroke(); } }
    else if (kind === 'wood') { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, S, S); for (let k = 0; k < 4; k++) { const y = k * S / 4; g.fillStyle = k % 2 ? '#fafafa' : '#ececec'; g.fillRect(0, y, S, S / 4); g.fillStyle = 'rgba(40,20,0,.45)'; g.fillRect(0, y, S, 3); for (let j = 0; j < 40; j++) { g.strokeStyle = 'rgba(80,50,20,.10)'; g.beginPath(); g.moveTo(0, y + 8 + Math.random() * (S / 4 - 12)); g.lineTo(S, y + 8 + Math.random() * (S / 4 - 12)); g.stroke(); } } }
    else if (kind === 'stone') { const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 225 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * S / n + (j % 2) * S / n / 2 - S / n / 2, j * S / n, S / n, S / n); } g.fillStyle = 'rgba(40,40,40,.55)'; for (let i = 0; i <= n; i++) { g.fillRect(0, i * S / n - 2, S, 4); g.fillRect(i * S / n - 2 + (0), 0, 3, S); } noise(g, S, 300, .12, 3, 140, 220); }
    else if (kind === 'ice') { g.fillStyle = '#f6fcff'; g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const x = Math.random() * S, y = Math.random() * S; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 120, y + (Math.random() - .5) * 120); g.stroke(); } noise(g, S, 120, .15, 6, 190, 255); }
    else if (kind === 'snow') { noise(g, S, 700, .45, 2.4, 225, 255); noise(g, S, 80, .25, 6, 190, 220); }
    else if (kind === 'cloud') { g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, S, S); noise(g, S, 220, .22, 16, 210, 255); noise(g, S, 400, .12, 6, 240, 255); }
    else if (kind === 'metal') { g.fillStyle = '#e4e4ea'; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(30,30,60,.55)'; g.lineWidth = 3; g.strokeRect(2, 2, S - 4, S - 4); g.strokeRect(S / 2, 2, 0, S - 4); g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke(); g.fillStyle = 'rgba(30,30,60,.5)'; for (const [x, y] of [[16, 16], [S - 16, 16], [16, S - 16], [S - 16, S - 16]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } noise(g, S, 200, .1, 2, 170, 230); }
    else if (kind === 'asphalt') { noise(g, S, 1500, .35, 1.5, 190, 255); noise(g, S, 300, .3, 1.2, 120, 170); }
    else if (kind === 'brick') { g.fillStyle = '#e9e4dc'; g.fillRect(0, 0, S, S); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = 222 + Math.random() * 33 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 10})`; g.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } }
    else if (kind === 'dirt') { noise(g, S, 900, .3, 3, 190, 255); noise(g, S, 260, .35, 1.6, 120, 190); }
    else if (kind === 'deck') { for (let k = 0; k < 8; k++) { const v = 224 + Math.random() * 31 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.fillRect(0, k * S / 8, S, S / 8 - 2); g.fillStyle = 'rgba(50,30,10,.55)'; g.fillRect(0, (k + 1) * S / 8 - 3, S, 3); g.fillStyle = 'rgba(40,30,20,.5)'; for (const x of [18, S - 22]) g.fillRect(x, k * S / 8 + 12, 4, 4); } }
    else if (kind === 'cushion') { noise(g, S, 1400, .3, 1.6, 215, 255); for (let i = 0; i < 520; i++) { g.strokeStyle = `rgba(255,255,255,.07)`; g.beginPath(); const x = Math.random() * S, y = Math.random() * S; g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 3, y - 4 - Math.random() * 4); g.stroke(); } }
  });
}
export function glowTexture() {
  return canvasTex('glow', 64, (g, S) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); }, false);
}
export function chevronTexture() {
  return canvasTex('chevron', 128, (g, S) => { g.clearRect(0, 0, S, S); g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { const y = k * S / 2 + 20; g.beginPath(); g.moveTo(S * .18, y + 36); g.lineTo(S / 2, y); g.lineTo(S * .82, y + 36); g.stroke(); } });
}
// putting green around the cup: mown rings, a lighter centre and a darker collar ("fringe") on the outside
export function greenTexture() {
  return canvasTex('puttgreen', 512, (g, S) => {
    g.clearRect(0, 0, S, S); const c = S / 2;
    const rg = g.createRadialGradient(c, c, 0, c, c, c); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(.78, 'rgba(255,255,255,0)'); rg.addColorStop(.86, 'rgba(18,70,30,.38)'); rg.addColorStop(.93, 'rgba(18,70,30,.38)'); rg.addColorStop(1, 'rgba(18,70,30,0)');
    g.fillStyle = rg; g.fillRect(0, 0, S, S); // collar
    for (let i = 0; i < 9; i++) { const r0 = c * (.1 + i * .082), r1 = r0 + c * .041; g.beginPath(); g.arc(c, c, r1, 0, 7); g.arc(c, c, r0, 0, 7, true); g.fillStyle = i % 2 ? 'rgba(200,255,190,.30)' : 'rgba(230,255,220,.12)'; g.fill(); }
    const fade = g.createRadialGradient(c, c, c * .72, c, c, c); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
  }, false);
}
export function targetTexture(accent) {
  return canvasTex('target_' + accent, 256, (g, S) => { g.clearRect(0, 0, S, S); const rs = [.98, .78, .58, .38]; rs.forEach((r, i) => { g.beginPath(); g.arc(S / 2, S / 2, r * S / 2, 0, 7); g.lineWidth = i === 0 ? 5 : 8; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.55)' : accent; g.globalAlpha = i % 2 ? .6 : .42; g.stroke(); }); g.globalAlpha = 1; }, false);
}
export function labelTexture(lines, w = 512, h = 256, bg = '#0b2a3a', fg = '#ffe9b0') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, '#06141d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.fillStyle = l.color || fg; g.font = `${l.weight || 800} ${l.size}px "Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif`; g.fillText(l.text, w / 2, l.y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.disposable = true; return t;
}

// ---- geometry helpers ------------------------------------------------------------
export function mergeParts(parts) {
  const pos = [], nor = [], colr = [];
  const m = new THREE.Matrix4(), nm = new THREE.Matrix4();
  for (const p of parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    m.compose(new THREE.Vector3(...(p.pos || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot || [0, 0, 0]))), new THREE.Vector3(...(p.scale || [1, 1, 1])));
    g.applyMatrix4(m); g.computeVertexNormals();
    const c = col(p.color || '#ffffff'), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); const j = 1 + (p.jitter ? (Math.random() - .5) * p.jitter : 0); colr.push(c.r * j, c.g * j, c.b * j); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  return geo;
}
export function instanced(geo, mat, items) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  items.forEach((it, i) => {
    q.setFromEuler(e.set(it.rx || 0, it.ry || 0, it.rz || 0)); m.compose(new THREE.Vector3(it.x, it.y, it.z), q, new THREE.Vector3(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1)); mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, col(it.color || '#ffffff'));
  });
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false; return mesh;
}

// ---- ribbon (track) mesh ------------------------------------------------------------
export function buildRibbon(course, themeKey, quality) {
  const tr = course.track, T = THEMES[themeKey], SC = SURF_COL[themeKey], group = new THREE.Group();
  const runs = []; let cur = null;
  for (let i = 0; i < tr.n - 1; i++) {
    if (tr.segOK[i]) { if (!cur) { cur = { a: i, b: i + 1 }; runs.push(cur); } else cur.b = i + 1; } else cur = null;
  }
  const slabD = themeKey === 'sky' || themeKey === 'space' ? .7 : .5, railC = col(T.rail), railTop = col(T.railTop), slabC = col(T.slab);
  const mats = new Map(), cf = themeKey.startsWith('cityf_'), fm = cf || film && themeKey === 'forest';
  const matFor = kind => { if (!mats.has(kind)) mats.set(kind, cf ? cityFloor(kind) : fm ? filmMat({ map: kind === 'grass' || kind === 'cushion' ? fairwayTex() : surfaceTexture(kind) }, { soft: 1 }) : new THREE.MeshLambertMaterial({ vertexColors: true, map: surfaceTexture(kind) })); return mats.get(kind); };
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true });
  const P = (i, l, h = 0) => [tr.P[i * 3] + tr.R[i * 3] * l + tr.U[i * 3] * h, tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * l + tr.U[i * 3 + 1] * h, tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * l + tr.U[i * 3 + 2] * h];
  const bulk = { pos: [], nor: [], col: [], idx: [] }; // solid parts (walls/slab) share one mesh
  const Rv = i => [tr.R[i * 3], tr.R[i * 3 + 1], tr.R[i * 3 + 2]], Uv = i => [tr.U[i * 3], tr.U[i * 3 + 1], tr.U[i * 3 + 2]], Tv = i => [tr.T[i * 3], tr.T[i * 3 + 1], tr.T[i * 3 + 2]];
  const sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  // quad a,b,c,d (any winding); `hint` = approximate outward normal so the face is oriented correctly
  const quad = (a, b, c, d, color, hint, jit = 0) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    let q = [a, b, c, d];
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { q = [a, d, c, b]; n = n.map(x => -x); }
    const base = bulk.pos.length / 3, j = 1 + jit;
    for (const vtx of q) { bulk.pos.push(...vtx); bulk.nor.push(...n); bulk.col.push(color.r * j, color.g * j, color.b * j); }
    bulk.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const run of runs) {
    let a = run.a;
    for (let i = run.a; i <= run.b; i++) {
      if (i === run.b || tr.SURF[i] !== tr.SURF[a]) {
        const b = Math.min(i, run.b), kind = SURF_IDS[tr.SURF[a]];
        surfacePatch(a, Math.max(a + 1, b), kind);
        a = b;
      }
    }
    for (let i = run.a; i < run.b; i++) {
      const j = i + 1, w0 = tr.W[i], w1 = tr.W[j], stripe = (Math.floor(i * DS / 1.1) % 2) ? 1 : 0, jit = stripe ? .06 : -.03;
      const slabCol = slabC.clone().multiplyScalar(.9 + .1 * Math.sin(i * .5)), Ri = Rv(i), Ui = Uv(i);
      for (const side of [-1, 1]) quad(P(i, side * w0, 0), P(j, side * w1, 0), P(j, side * w1, -slabD), P(i, side * w0, -slabD), slabCol, sc(Ri, side));
      const l0 = P(i, -w0, -slabD), r0 = P(i, w0, -slabD), l1 = P(j, -w1, -slabD), r1 = P(j, w1, -slabD);
      if (themeKey === 'sky' || themeKey === 'space') {
        const k0 = P(i, 0, -slabD - w0 * 1.1 - .25 * Math.sin(i * .37)), k1 = P(j, 0, -slabD - w1 * 1.1 - .25 * Math.sin(j * .37));
        quad(r0, k0, k1, r1, slabCol.clone().multiplyScalar(.85), [Ri[0] * .6 - Ui[0], Ri[1] * .6 - Ui[1], Ri[2] * .6 - Ui[2]]);
        quad(k0, l0, l1, k1, slabCol.clone().multiplyScalar(.8), [-Ri[0] * .6 - Ui[0], -Ri[1] * .6 - Ui[1], -Ri[2] * .6 - Ui[2]]);
      } else quad(l0, r0, r1, l1, slabCol.clone().multiplyScalar(.95), sc(Ui, -1));
      for (const side of [-1, 1]) {
        const h0 = side < 0 ? tr.WL[i] : tr.WR[i], h1 = side < 0 ? tr.WL[j] : tr.WR[j];
        if (fm || h0 <= 0 || h1 <= 0) continue;
        const th = .2, c = railC.clone().multiplyScalar(1 + jit * 1.4), ct = railTop.clone();
        const in0 = P(i, side * w0, 0), in1 = P(j, side * w1, 0), it0 = P(i, side * w0, h0), it1 = P(j, side * w1, h1);
        const ot0 = P(i, side * (w0 + th), h0), ot1 = P(j, side * (w1 + th), h1), ob0 = P(i, side * (w0 + th), -slabD * .6), ob1 = P(j, side * (w1 + th), -slabD * .6);
        quad(in0, in1, it1, it0, c, sc(Ri, -side)); quad(it0, it1, ot1, ot0, ct, Ui); quad(ot0, ot1, ob1, ob0, c.clone().multiplyScalar(.85), sc(Ri, side));
      }
    }
    for (const [i, dir] of [[run.a, -1], [run.b, 1]]) {
      const w = tr.W[i], capH = (dir < 0 ? tr.CAP[run.a] : tr.CAP[run.b]) ? .7 : 0, Ti = Tv(i), Ri = Rv(i), Ui = Uv(i);
      quad(P(i, -w, 0), P(i, w, 0), P(i, w, -slabD), P(i, -w, -slabD), slabC.clone().multiplyScalar(.95), sc(Ti, dir));
      if (capH && !fm) {
        const cc = railC.clone(), bk = -dir * .22, mv = p => [p[0] - Ti[0] * dir * .22, p[1] - Ti[1] * dir * .22, p[2] - Ti[2] * dir * .22];
        const A2 = P(i, -w - .2, capH), B2 = P(i, w + .2, capH), A0 = P(i, -w - .2, 0), B0 = P(i, w + .2, 0);
        // cap wall: front face looks into the course (-dir), back face outward (+dir), thickness .22 behind the end plane
        const bA2 = [A2[0] + Ti[0] * dir * .22, A2[1] + Ti[1] * dir * .22, A2[2] + Ti[2] * dir * .22], bB2 = [B2[0] + Ti[0] * dir * .22, B2[1] + Ti[1] * dir * .22, B2[2] + Ti[2] * dir * .22];
        const bA0 = [A0[0] + Ti[0] * dir * .22, A0[1] + Ti[1] * dir * .22, A0[2] + Ti[2] * dir * .22], bB0 = [B0[0] + Ti[0] * dir * .22, B0[1] + Ti[1] * dir * .22, B0[2] + Ti[2] * dir * .22];
        quad(A0, B0, B2, A2, cc, sc(Ti, -dir)); quad(bA0, bB0, bB2, bA2, cc.clone().multiplyScalar(.8), sc(Ti, dir)); quad(A2, B2, bB2, bA2, railTop, Ui);
        quad(A0, A2, bA2, bA0, cc.clone().multiplyScalar(.9), sc(Ri, -1)); quad(B0, B2, bB2, bB0, cc.clone().multiplyScalar(.9), Ri);
      }
    }
  }
  function surfacePatch(ia, ib, kind) {
    let maxW = 0; for (let i = ia; i <= ib; i++) maxW = Math.max(maxW, tr.W[i]);
    const nC = Math.max(4, Math.min(quality === 'low' ? 10 : 18, Math.ceil(2 * maxW / .42)));
    const pos = [], nor = [], colr = [], uv = [], idx = [];
    const base = SC[kind] || SC.grass, c0 = col(base[0]), c1 = col(base[1]);
    const rows = ib - ia + 1;
    for (let r = 0; r < rows; r++) {
      const i = ia + r, w = tr.W[i], s = i * DS, stripe = Math.floor(s / 1.2) % 2;
      for (let k = 0; k <= nC; k++) {
        const t = k / nC, l = -w + 2 * w * t, p = P(i, l, 0);
        pos.push(...p); nor.push(tr.U[i * 3], tr.U[i * 3 + 1], tr.U[i * 3 + 2]);
        const edge = Math.min(1, Math.max(0, (w - Math.abs(l)) / .5)), shade = .86 + .14 * edge;
        const c = (kind === 'wood' || kind === 'metal' || kind === 'cloud') ? c0.clone().lerp(c1, stripe * .0) : (stripe ? c0 : c1);
        colr.push(c.r * shade, c.g * shade, c.b * shade);
        uv.push(l * .45, s * .45);
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < nC; k++) { const a = r * (nC + 1) + k, b = a + 1, c = a + nC + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, matFor(kind)); mesh.receiveShadow = true; group.add(mesh);
    mesh.frustumCulled = false;
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(bulk.pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(bulk.nor, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bulk.col, 3)); bg.setIndex(bulk.idx);
  const bm = new THREE.Mesh(bg, plain); bm.castShadow = true; bm.receiveShadow = true; bm.frustumCulled = false; group.add(bm);
  if (fm) group.add(filmRails(course, cf ? railStyle(T.kerb, T) : null));
  return group;
}

// boost strips (animated chevrons) and a tee marker
export function buildBoostPads(course, themeKey) {
  const tr = course.track, group = new THREE.Group(), tex = chevronTexture().clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.userData = { disposable: true };
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x66f5ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .95 });
  let a = -1;
  const flush = b => {
    if (a < 0) return; const pos = [], uv = [], idx = []; let r = 0;
    for (let i = a; i <= b; i++) { const w = tr.W[i] * .72; for (const k of [-1, 1]) { pos.push(tr.P[i * 3] + tr.R[i * 3] * w * k + tr.U[i * 3] * .018, tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * w * k + tr.U[i * 3 + 1] * .018, tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * w * k + tr.U[i * 3 + 2] * .018); uv.push(k < 0 ? 0 : 1, i * DS * .5); } if (i > a) { const q = (i - a) * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.renderOrder = 2; m.frustumCulled = false; group.add(m); a = -1;
  };
  for (let i = 0; i < tr.n; i++) { if (tr.BOOST[i] > 0.5 && tr.GROUND[i]) { if (a < 0) a = i; } else if (a >= 0) flush(i - 1); }
  flush(tr.n - 1);
  group.userData.update = t => { tex.offset.y = -t * 1.6; };
  return group;
}

// ---- terrain / ground / water -------------------------------------------------------
export function buildGround(course, themeKey, quality) {
  const tr = course.track, T = THEMES[themeKey], group = new THREE.Group();
  const xs = [], zs = []; for (let i = 0; i < tr.n; i++) { xs.push(tr.P[i * 3]); zs.push(tr.P[i * 3 + 2]); }
  const pad = 70, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - 40, z1 = Math.max(...zs) + pad;
  const info = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, floorY: tr.minY - 14 };
  if (themeKey === 'sky' || themeKey === 'space') { info.floorY = tr.minY - 60; return { group, info }; }
  const cell = quality === 'low' ? 4.5 : 3.2, nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
  const rows = nz + 1, cols = nx + 1, hts = new Float32Array(rows * cols), pos = [], colr = [], idx = [];
  // sample points of ground runs
  const pts = []; for (let i = 0; i < tr.n; i += 2) if (tr.GROUND[i]) pts.push([tr.P[i * 3], tr.P[i * 3 + 1], tr.P[i * 3 + 2], tr.W[i]]);
  const floorY = tr.minY - (themeKey === 'water' ? 9 : 6), waterY = tr.minY - 5.2; info.floorY = floorY; info.waterY = waterY;
  const c0 = col(T.ground), c1 = col(T.ground2), rng = mulberry(course.index * 31 + 7);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * cell, z = z0 + r * cell; let dmin = 1e9, ylow = 1e9, wn = 2;
    for (const p of pts) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < dmin) dmin = d; }
    for (const p of pts) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < dmin + 1.6) { if (p[1] < ylow) { ylow = p[1]; wn = p[3]; } } }
    let h = floorY;
    if (dmin < 1e8) { const k = themeKey === 'water' ? .85 : .42; h = ylow - 1.1 - k * Math.max(0, dmin - (wn + 1.2)); if (themeKey !== 'water' && dmin < wn + 2) h = Math.min(h, ylow - 1.1); }
    h = Math.max(floorY, h) + (rng() - .5) * (themeKey === 'snow' ? .25 : .35) * Math.min(1, dmin / 8);
    hts[r * cols + c] = h; pos.push(x, h, z);
    const t = Math.min(1, Math.max(0, (waterY - h + 2) * .25)); // darker toward bottom
    const cc = mixc(c0, c1, rng() * .6 + t * .25); colr.push(cc.r, cc.g, cc.b);
  }
  // the ground must stay under every stretch of the course: beside a spiral a corner of a cell belongs to the upper level while the cell also lies over the lower one
  for (let pass = 0; pass < 6; pass++) { let moved = false;
    for (let i = 0; i < tr.n; i++) if (tr.segOK[i]) for (let q = -1; q <= 1.01; q += .25) {
      const l = q * (tr.W[i] + .35), x = tr.P[i * 3] + tr.R[i * 3] * l, y = tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * l - .62, z = tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * l;
      const cx = (x - x0) / cell, cz = (z - z0) / cell, ci = Math.floor(cx), ri = Math.floor(cz); if (ci < 0 || ri < 0 || ci >= nx || ri >= nz) continue; const fx = cx - ci, fz = cz - ri, A = ri * cols + ci;
      const V = fx + fz <= 1 ? [[A, 1 - fx - fz], [A + 1, fx], [A + cols, fz]] : [[A + 1, 1 - fz], [A + cols, 1 - fx], [A + cols + 1, fx + fz - 1]], hh = V.reduce((s, v) => s + hts[v[0]] * v[1], 0);
      if (hh > y + .001) { const k = (hh - y) / V.reduce((s, v) => s + v[1] * v[1], 0); for (const [v, w] of V) hts[v] -= k * w; moved = true; }
    } if (!moved) break; }
  for (let i = 0; i < hts.length; i++) pos[i * 3 + 1] = hts[i];
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) { const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: themeKey !== 'snow' })); m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  info.height = (x, z) => { const c = Math.min(cols - 1.001, Math.max(0, (x - x0) / cell)), r = Math.min(rows - 1.001, Math.max(0, (z - z0) / cell)), ci = Math.floor(c), ri = Math.floor(r), fx = c - ci, fz = r - ri; const h00 = hts[ri * cols + ci], h10 = hts[ri * cols + ci + 1], h01 = hts[(ri + 1) * cols + ci], h11 = hts[(ri + 1) * cols + ci + 1]; return h00 * (1 - fx) * (1 - fz) + h10 * fx * (1 - fz) + h01 * (1 - fx) * fz + h11 * fx * fz; };
  if (themeKey === 'water') {
    const wg = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); wg.rotateX(-Math.PI / 2);
    const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, fogColor: { value: col(T.fog) }, fogNear: { value: T.fogNear }, fogFar: { value: T.fogFar } },
      vertexShader: 'varying vec3 vW;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float t;uniform vec3 fogColor;uniform float fogNear,fogFar;varying vec3 vW;varying float vD;void main(){vec2 p=vW.xz*.18;float a=sin(p.x*3.1+t*1.3)+sin(p.y*2.7-t*1.1)+sin((p.x+p.y)*4.3+t*.9);float f=smoothstep(2.15,2.7,a);vec3 deep=vec3(.08,.45,.58),shallow=vec3(.25,.78,.82);vec3 c=mix(deep,shallow,.5+.25*a/3.);c+=f*.45;float fg=clamp((vD-fogNear)/(fogFar-fogNear),0.,1.);c=mix(c,fogColor,fg);gl_FragColor=vec4(c,.93);}' });
    const w = new THREE.Mesh(wg, wm); w.position.set((x0 + x1) / 2, waterY, (z0 + z1) / 2); w.renderOrder = 1; w.frustumCulled = false; group.add(w); group.userData.water = wm;
  }
  return { group, info };
}

// ---- sky dome -------------------------------------------------------------------------
export function buildSky(themeKey) {
  const T = THEMES[themeKey], sd = new THREE.Vector3(...T.sunDir).normalize();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: col(T.skyTop) }, mid: { value: col(T.skyMid) }, low: { value: col(T.skyLow) }, sunDir: { value: sd }, sunCol: { value: col(T.sun) }, t: { value: 0 }, space: { value: themeKey === 'space' ? 1 : 0 } },
    vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,low,sunCol,sunDir;uniform float t,space;varying vec3 vDir;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){float y=vDir.y;vec3 c=y>0.?mix(mid,top,pow(clamp(y,0.,1.),.55)):mix(mid,low,clamp(-y*3.,0.,1.));float sd=max(dot(normalize(vDir),sunDir),0.);c+=sunCol*(pow(sd,900.)*3.+pow(sd,24.)*.22);if(space>.5){vec2 g=floor(vDir.xz/(abs(vDir.y)+.4)*60.+vDir.y*40.);float s=h(g);c+=step(.992,s)*(.6+.4*sin(t*2.+s*40.));float n=sin(vDir.x*4.+vDir.y*3.)*sin(vDir.z*3.-vDir.y*2.);c+=vec3(.22,.08,.35)*max(n,0.)*.55;}gl_FragColor=vec4(c,1.);}' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 14), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
}

// ---- decor ---------------------------------------------------------------------------
const G = THREE;
function prefabs(themeKey) {
  const cone = (r, h, s = 7) => new G.ConeGeometry(r, h, s), cyl = (a, b, h, s = 8) => new G.CylinderGeometry(a, b, h, s), ico = (r, d = 0) => new G.IcosahedronGeometry(r, d), box = (w, h, d) => new G.BoxGeometry(w, h, d);
  const P = {};
  P.pine = mergeParts([{ geo: cyl(.18, .26, 1.1, 6), pos: [0, .55, 0], color: '#7a5636' }, { geo: cone(1.25, 1.7), pos: [0, 1.7, 0], color: '#2f7a46', jitter: .12 }, { geo: cone(1.0, 1.5), pos: [0, 2.6, 0], color: '#3b8d52', jitter: .12 }, { geo: cone(.7, 1.3), pos: [0, 3.5, 0], color: '#4aa25f', jitter: .12 }]);
  P.pineSnow = mergeParts([{ geo: cyl(.18, .26, 1.1, 6), pos: [0, .55, 0], color: '#6d5238' }, { geo: cone(1.25, 1.7), pos: [0, 1.7, 0], color: '#3f8a73' }, { geo: cone(1.05, .7), pos: [0, 2.05, 0], color: '#f4fbff' }, { geo: cone(1.0, 1.5), pos: [0, 2.6, 0], color: '#4a9a82' }, { geo: cone(.8, .6), pos: [0, 2.95, 0], color: '#f4fbff' }, { geo: cone(.7, 1.3), pos: [0, 3.5, 0], color: '#58ac92' }, { geo: cone(.5, .5), pos: [0, 3.75, 0], color: '#ffffff' }]);
  P.oak = mergeParts([{ geo: cyl(.2, .3, 1.6, 6), pos: [0, .8, 0], color: '#7b5a3a' }, { geo: ico(1.2, 1), pos: [0, 2.3, 0], color: '#58b254', jitter: .15 }, { geo: ico(.85, 1), pos: [.8, 1.9, .3], color: '#4ba24c', jitter: .15 }, { geo: ico(.8, 1), pos: [-.7, 2.0, -.3], color: '#66c15c', jitter: .15 }]);
  P.bush = mergeParts([{ geo: ico(.7, 1), pos: [0, .35, 0], scale: [1.2, .8, 1], color: '#4fa653', jitter: .15 }, { geo: ico(.5, 1), pos: [.6, .3, .2], color: '#5fba5e', jitter: .15 }]);
  P.rock = mergeParts([{ geo: ico(1, 1), pos: [0, .35, 0], scale: [1.2, .8, 1], color: '#8e948f', jitter: .25 }, { geo: ico(.55, 0), pos: [.9, .15, .3], color: '#a1a7a0', jitter: .2 }]);
  P.mushroom = mergeParts([{ geo: cyl(.12, .16, .5, 6), pos: [0, .25, 0], color: '#f4ecd8' }, { geo: new G.SphereGeometry(.45, 8, 5, 0, 7, 0, 1.6), pos: [0, .5, 0], color: '#e0524a' }, { geo: ico(.07), pos: [.15, .88, .1], color: '#fff' }, { geo: ico(.07), pos: [-.18, .78, -.1], color: '#fff' }]);
  P.log = mergeParts([{ geo: cyl(.35, .35, 2.2, 8), rot: [0, 0, 1.5708], pos: [0, .35, 0], color: '#8a5d38' }, { geo: cyl(.28, .28, .04, 8), rot: [0, 0, 1.5708], pos: [1.1, .35, 0], color: '#d9b182' }]);
  const house = (wall, roof) => mergeParts([{ geo: box(2.4, 1.8, 2.4), pos: [0, .9, 0], color: wall, jitter: .05 }, { geo: cone(2.1, 1.3, 4), pos: [0, 2.45, 0], rot: [0, .7854, 0], color: roof }, { geo: box(.45, .9, .08), pos: [0, .45, 1.22], color: '#5a3d2b' }, { geo: box(.5, .5, .08), pos: [.75, 1.1, 1.22], color: '#9ad5ff' }, { geo: box(.5, .5, .08), pos: [-.75, 1.1, 1.22], color: '#9ad5ff' }, { geo: box(.35, .8, .35), pos: [.7, 2.9, -.4], color: '#9b6b52' }]);
  P.houseA = house('#f1d7a8', '#c9674f'); P.houseB = house('#e8c8c0', '#6f8fb8'); P.houseC = house('#d9e4c0', '#b8744f');
  P.lamp = mergeParts([{ geo: cyl(.06, .08, 2.2, 6), pos: [0, 1.1, 0], color: '#3b3b44' }, { geo: ico(.2, 1), pos: [0, 2.3, 0], color: '#ffe9a8' }]);
  P.pillar = mergeParts([{ geo: cyl(.9, 1.3, 5.5, 7), pos: [0, 2.7, 0], color: '#8e8a7d', jitter: .2 }, { geo: cyl(.7, .9, 1.2, 7), pos: [.2, 5.9, 0], color: '#9fb18a', jitter: .12 }]);
  P.lily = mergeParts([{ geo: cyl(.7, .7, .06, 10), pos: [0, .03, 0], color: '#58b46a' }, { geo: cone(.2, .35, 6), pos: [.1, .22, .1], color: '#ff9fc4' }]);
  P.ice = mergeParts([{ geo: cone(.5, 2.4, 5), pos: [0, 1.2, 0], color: '#bfeaff', jitter: .1 }, { geo: cone(.35, 1.6, 5), pos: [.6, .8, .2], color: '#a6dcf5', jitter: .1 }, { geo: cone(.3, 1.2, 5), pos: [-.5, .6, -.2], color: '#d5f4ff', jitter: .1 }]);
  P.igloo = mergeParts([{ geo: new G.SphereGeometry(1.4, 10, 6, 0, 7, 0, 1.58), color: '#f3fbff' }, { geo: cyl(.55, .55, 1, 8), rot: [1.5708, 0, 0], pos: [0, .5, 1.4], color: '#e1f1f9' }]);
  P.snowman = mergeParts([{ geo: ico(.8, 1), pos: [0, .75, 0], color: '#fff' }, { geo: ico(.55, 1), pos: [0, 1.7, 0], color: '#fff' }, { geo: ico(.38, 1), pos: [0, 2.35, 0], color: '#fff' }, { geo: cone(.07, .4, 5), rot: [1.5708, 0, 0], pos: [0, 2.35, .4], color: '#ff8a3d' }, { geo: cyl(.3, .3, .3, 8), pos: [0, 2.8, 0], color: '#2f3a52' }]);
  P.island = mergeParts([{ geo: cyl(3.2, 2.6, .6, 9), pos: [0, 0, 0], color: '#79cf6b', jitter: .1 }, { geo: cone(2.6, 3.6, 9), rot: [3.1416, 0, 0], pos: [0, -2.1, 0], color: '#9a7b5a', jitter: .2 }, { geo: cone(.5, 1.1, 6), pos: [.8, .9, .3], color: '#3f9a52' }]);
  P.cloud = mergeParts([{ geo: ico(1.4, 1), pos: [0, 0, 0], scale: [1.4, .85, 1], color: '#ffffff' }, { geo: ico(1.1, 1), pos: [1.6, -.15, .2], scale: [1.2, .8, 1], color: '#f6faff' }, { geo: ico(1.0, 1), pos: [-1.5, -.2, -.2], scale: [1.2, .8, 1], color: '#f6faff' }, { geo: ico(.9, 1), pos: [.3, .5, .3], color: '#ffffff' }]);
  P.balloon = mergeParts([{ geo: new G.SphereGeometry(1.1, 10, 8), pos: [0, 2.1, 0], scale: [1, 1.2, 1], color: '#ff7aa8' }, { geo: box(.5, .4, .5), pos: [0, .2, 0], color: '#a77b52' }, { geo: cyl(.02, .02, 1.4, 4), pos: [.3, 1.0, .3], color: '#654' }]);
  P.asteroid = mergeParts([{ geo: ico(1, 1), scale: [1.3, .9, 1.1], color: '#6c6590', jitter: .35 }, { geo: ico(.5, 0), pos: [1, .3, .3], color: '#847dae', jitter: .3 }]);
  P.crystal = mergeParts([{ geo: new G.OctahedronGeometry(.8), scale: [.7, 2.2, .7], pos: [0, 1.4, 0], color: '#b58cff' }, { geo: new G.OctahedronGeometry(.6), scale: [.6, 1.8, .6], pos: [.9, 1.0, .2], rot: [0, 0, .25], color: '#ff9bd6' }, { geo: new G.OctahedronGeometry(.5), scale: [.6, 1.6, .6], pos: [-.8, .8, -.1], rot: [0, 0, -.3], color: '#8cd8ff' }]);
  P.dish = mergeParts([{ geo: cyl(.1, .14, 1.6, 6), pos: [0, .8, 0], color: '#cfd3ea' }, { geo: new G.SphereGeometry(.9, 12, 6, 0, 7, 0, 1.2), rot: [2.6, 0, 0], pos: [0, 1.8, 0], color: '#e8eaf8' }]);
  return P;
}
const ROUND = { forest: ['pine', 'oak', 'bush', 'rock', 'mushroom', 'log'], village: ['houseA', 'houseB', 'houseC', 'lamp', 'oak', 'bush'], water: ['pine', 'rock', 'pillar', 'bush', 'rock', 'oak'], snow: ['pineSnow', 'ice', 'igloo', 'snowman', 'pineSnow', 'rock'], sky: ['island', 'cloud', 'cloud', 'balloon', 'island', 'cloud'], space: ['asteroid', 'crystal', 'asteroid', 'dish', 'crystal', 'asteroid'] };
export function buildDecor(course, themeKey, ground, quality) {
  const tr = course.track, T = THEMES[themeKey], rng = mulberry(course.index * 977 + 13), group = new THREE.Group(), pf = prefabs(themeKey), kinds = ROUND[themeKey];
  const floating = themeKey === 'sky' || themeKey === 'space';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const buckets = {}; const target = (quality === 'low' ? 70 : 130) * (floating ? .8 : 1);
  const pts = []; for (let i = 0; i < tr.n; i += 3) pts.push([tr.P[i * 3], tr.P[i * 3 + 1], tr.P[i * 3 + 2], tr.W[i]]);
  const clear = (x, y, z, r) => { for (const p of pts) { const dx = p[0] - x, dz = p[2] - z; if (dx * dx + dz * dz < (p[3] + r) * (p[3] + r) && Math.abs(p[1] - y) < r + 6) return false; if (floating) { const dy = p[1] - y; if (dx * dx + dy * dy + dz * dz < (p[3] + r) * (p[3] + r) * 1.4) return false; } } return true; };
  let tries = 0, placed = 0;
  while (placed < target && tries++ < target * 12) {
    const i = Math.floor(rng() * tr.n), side = rng() < .5 ? -1 : 1, d = (tr.W[i] + 3 + Math.pow(rng(), 1.4) * (floating ? 42 : 24));
    const tx = tr.T[i * 3], tz = tr.T[i * 3 + 2], hl = Math.hypot(tx, tz) || 1, rx = tz / hl, rz = -tx / hl;
    const x = tr.P[i * 3] + rx * side * d + (rng() - .5) * 3, z = tr.P[i * 3 + 2] + rz * side * d + (rng() - .5) * 3;
    let y; const kind = kinds[Math.floor(rng() * kinds.length)];
    if (floating) y = tr.P[i * 3 + 1] - 4 - rng() * (kind === 'cloud' ? 30 : 16) + (kind === 'balloon' ? 6 : 0) - (kind === 'island' ? 3 : 0);
    else { y = ground.info.height ? ground.info.height(x, z) : tr.minY - 2; if (themeKey === 'water' && y < ground.info.waterY + .2 && kind !== 'pillar') continue; }
    const big = kind.startsWith('house') || kind === 'island' || kind === 'pillar' || kind === 'cloud' ? 3 : 1.6;
    if (!clear(x, y, z, big + 1)) continue;
    const s = (kind === 'island' ? 1.2 + rng() : kind === 'cloud' ? 1.4 + rng() * 2 : kind === 'pillar' ? .9 + rng() * .8 : .8 + rng() * .8);
    (buckets[kind] ||= []).push({ x, y, z, s, ry: rng() * 6.28, color: ['#ffffff', '#f4f4f4', '#ececec', '#fafafa'][Math.floor(rng() * 4)] }); placed++;
  }
  for (const [kind, items] of Object.entries(buckets)) { const m = instanced(pf[kind], mat, items); m.castShadow = quality !== 'low' && !floating; group.add(m); }
  { const size = { pine: [1.25, 4.2], pineSnow: [1.25, 4.2], oak: [1.6, 3.6], bush: [1.1, 1], rock: [1.4, 1.1], mushroom: [.5, 1], log: [1.1, .7], houseA: [1.9, 3.1], houseB: [1.9, 3.1], houseC: [1.9, 3.1], lamp: [.25, 2.5], pillar: [1.3, 6.5], ice: [.9, 2.4], igloo: [1.5, 1.4], snowman: [.8, 3], island: [3.2, 2], cloud: [2.4, 1.2], balloon: [1.2, 3.5], asteroid: [1.4, 1], crystal: [1.2, 3], dish: [.9, 2.6] };
    group.userData.trees = Object.entries(buckets).flatMap(([k, it]) => it.map(o => [o.x, o.y, o.z, (size[k] || [1, 2])[0] * o.s, (size[k] || [1, 2])[1] * o.s])); }
  // supports under raised track (stilts) for natural worlds
  if (!floating && ground.info.height) {
    const posts = [], overCourse = (x, y, z) => { for (let q = 0; q < tr.n; q++) if (tr.segOK[q] && tr.P[q * 3 + 1] < y - 1 && Math.hypot(tr.P[q * 3] - x, tr.P[q * 3 + 2] - z) < tr.W[q] + .6) return true; return false; };
    for (let i = 0; i < tr.n; i += 24) if (tr.GROUND[i]) { const x = tr.P[i * 3], z = tr.P[i * 3 + 2], gy = ground.info.height(x, z), top = tr.P[i * 3 + 1] - .5; if (top - gy > 1.6 && Math.abs(tr.U[i * 3 + 1]) > .6) for (const k of [-1, 1]) { const px = x + tr.R[i * 3] * k * (tr.W[i] * .7), pz = z + tr.R[i * 3 + 2] * k * (tr.W[i] * .7); if (overCourse(px, top, pz)) continue; posts.push({ x: px, y: (top + gy) / 2, z: pz, sx: 1, sy: top - ((gy + top) / 2) * 0 - gy, sz: 1, color: '#ffffff' }); } }
    if (posts.length) { const g = mergeParts([{ geo: new G.CylinderGeometry(.22, .3, 1, 6), color: T.slab }]), m = instanced(g, mat, posts.map(p => ({ ...p, y: p.y, sy: p.sy }))); group.add(m); }
  }
  // far backdrop ring
  const back = [], R0 = 250;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rng() * .2, r = R0 + rng() * 80, cx = (ground.info.minX + ground.info.maxX) / 2, cz = (ground.info.minZ + ground.info.maxZ) / 2; back.push({ x: cx + Math.cos(a) * r, y: tr.minY - 25 + (floating ? 0 : 0), z: cz + Math.sin(a) * r, sx: 30 + rng() * 40, sy: 40 + rng() * 70, sz: 30 + rng() * 40, color: themeKey === 'snow' ? '#dbe9f5' : themeKey === 'space' ? '#4a3d86' : themeKey === 'village' ? '#9bb9a8' : '#8fb59f' }); }
  if (!floating) { const m = instanced(mergeParts([{ geo: new G.ConeGeometry(1, 1, 5), pos: [0, .5, 0], color: '#ffffff' }]), new THREE.MeshLambertMaterial({ vertexColors: true, fog: true }), back); group.add(m); }
  if (themeKey === 'space') { // planets
    const pl = [{ x: -160, y: 50, z: 140, r: 38, c: '#7a5cd6' }, { x: 200, y: 90, z: 260, r: 26, c: '#d66a9a' }, { x: 40, y: 140, z: 420, r: 60, c: '#4a79d9' }];
    for (const p of pl) { const m = new THREE.Mesh(new G.SphereGeometry(p.r, 20, 14), new THREE.MeshLambertMaterial({ color: p.c, emissive: p.c, emissiveIntensity: .25, fog: false })); m.position.set(p.x, p.y, p.z); group.add(m); if (p.r > 30) { const ring = new THREE.Mesh(new G.RingGeometry(p.r * 1.3, p.r * 1.8, 40), new THREE.MeshBasicMaterial({ color: '#e3d3ff', transparent: true, opacity: .45, side: THREE.DoubleSide, fog: false })); ring.rotation.x = 1.25; ring.position.copy(m.position); group.add(ring); } }
  }
  return group;
}

// ---- ambient particles ------------------------------------------------------------------
export const AMBIENT = {}; // more themes (city-scenery.js)
export function buildAmbient(themeKey, quality) {
  const n = quality === 'low' ? 90 : 170, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 60; pos[i * 3 + 1] = Math.random() * 22 - 4; pos[i * 3 + 2] = (Math.random() - .5) * 60; seed[i] = Math.random() * 6.28; }
  const cfg = { forest: ['#fff3b0', film ? .2 : .5, true, 'float'], village: ['#ffc6d8', .45, false, 'fall'], water: ['#ffffff', .5, false, 'rise'], snow: ['#ffffff', .42, false, 'fall'], sky: ['#fffbd0', .4, true, 'float'], space: ['#d8c8ff', .4, true, 'float'] }[themeKey] || AMBIENT[themeKey];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: cfg[0], size: cfg[1], map: glowTexture(), transparent: true, depthWrite: false, blending: cfg[2] ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true, opacity: .9 });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  pts.userData.update = (dt, cam, t) => {
    const a = g.attributes.position.array, mode = cfg[3];
    for (let i = 0; i < n; i++) {
      let x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
      if (mode === 'fall') { y -= dt * (themeKey === 'snow' ? 1.6 : 1.1); x += Math.sin(t + seed[i]) * dt * .6; }
      else if (mode === 'rise') { y += dt * .8; x += Math.sin(t * .6 + seed[i]) * dt * .4; }
      else { x += Math.sin(t * .7 + seed[i]) * dt * .8; y += Math.cos(t * .5 + seed[i] * 2) * dt * .5; z += Math.cos(t * .6 + seed[i]) * dt * .6; }
      const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
      if (x - cx > 30) x -= 60; else if (x - cx < -30) x += 60; if (z - cz > 30) z -= 60; else if (z - cz < -30) z += 60;
      if (y - cy > 18) y -= 26; else if (y - cy < -18) y += 26;
      a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z;
    }
    g.attributes.position.needsUpdate = true;
  };
  // initial placement relative to origin; first update recentres around the camera
  pts.userData.recenter = cam => { const a = g.attributes.position.array; for (let i = 0; i < n; i++) { a[i * 3] += cam.position.x; a[i * 3 + 1] += cam.position.y; a[i * 3 + 2] += cam.position.z; } g.attributes.position.needsUpdate = true; };
  return pts;
}

// ---- props: cup, tee sign, cannon pad, portals, target decal -----------------------------
export function frameMatrix(f, pos) { // basis: x=right, y=up, z=forward
  const m = new THREE.Matrix4(); m.makeBasis(new THREE.Vector3(...f.R), new THREE.Vector3(...f.U), new THREE.Vector3(...f.T)); m.setPosition(...pos); return m;
}
export function buildProps(course, themeKey, holeNumber) {
  const T = THEMES[themeKey], group = new THREE.Group(), tr = course.track, upd = [];
  // cup
  const c = course.cup, cg = new THREE.Group(); cg.matrixAutoUpdate = false; cg.matrix.copy(frameMatrix({ R: tr.frameAt(c.s).R, U: c.U, T: c.T }, c.pos));
  const gt = greenTexture(), green = new THREE.Mesh(new G.CircleGeometry(2.25, 56), new THREE.MeshLambertMaterial({ map: gt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); green.rotation.x = -Math.PI / 2; green.position.y = .012; green.renderOrder = 1; green.receiveShadow = true; cg.add(green);
  const lip = new THREE.Mesh(new G.RingGeometry(CUP_R + .09, CUP_R + .24, 28), new THREE.MeshBasicMaterial({ color: 0x0b2010, transparent: true, opacity: .32, depthWrite: false })); lip.rotation.x = -Math.PI / 2; lip.position.y = .013; lip.renderOrder = 1; cg.add(lip);
  const hole = new THREE.Mesh(new G.CircleGeometry(CUP_R + .02, 28), new THREE.MeshBasicMaterial({ color: 0x050a0a })); hole.rotation.x = -Math.PI / 2; hole.position.y = .014; cg.add(hole);
  const rim = new THREE.Mesh(new G.RingGeometry(CUP_R + .02, CUP_R + .1, 28), new THREE.MeshBasicMaterial({ color: 0xf6f3e6 })); rim.rotation.x = -Math.PI / 2; rim.position.y = .016; cg.add(rim);
  const tgt = new THREE.Mesh(new G.CircleGeometry(VORTEX_R, 40), new THREE.MeshBasicMaterial({ map: targetTexture(T.accent), transparent: true, depthWrite: false, opacity: .8 })); tgt.rotation.x = -Math.PI / 2; tgt.position.y = .02; tgt.renderOrder = 1; cg.add(tgt);
  const pole = new THREE.Mesh(new G.CylinderGeometry(.025, .025, 2.1, 6), new THREE.MeshLambertMaterial({ color: 0xf8f4e6 })); pole.position.set(.0, 1.05, 0); cg.add(pole);
  const flagGeo = new G.PlaneGeometry(.95, .6, 8, 1); flagGeo.translate(.475, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(T.accent).lerp(new THREE.Color('#ff6b4a'), .5), side: THREE.DoubleSide })); flag.position.set(.02, 1.8, 0); cg.add(flag);
  const flagBase = flagGeo.attributes.position.array.slice();
  let kick = 0, ringAge = -1, lastT = 0; const cring = new THREE.Mesh(new G.RingGeometry(.9, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); cring.rotation.x = -Math.PI / 2; cring.position.y = .03; cring.renderOrder = 3; cg.add(cring);
  upd.push(t => { const dt = Math.min(.1, Math.max(0, t - lastT)); lastT = t; kick = Math.max(0, kick - dt * 1.1); const a = flagGeo.attributes.position.array, amp = .07 * (1 + kick * 4.5), fr = 5 + kick * 9; for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(t * fr + a[i] * 5) * amp * (a[i] / .95); flagGeo.attributes.position.needsUpdate = true;
    if (ringAge >= 0) { ringAge += dt; const k = ringAge / .9; if (k >= 1) { ringAge = -1; cring.material.opacity = 0; } else { cring.scale.setScalar(.3 + k * 2.2); cring.material.opacity = (1 - k) * .7; } } });
  group.userData.cupHit = () => { kick = 1; ringAge = 0; };
  const tip = new THREE.Mesh(new G.SphereGeometry(.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); tip.position.y = 2.12; cg.add(tip);
  group.add(cg);
  // tee sign: standing board beside the tee, turned toward the starting camera
  const f0 = tr.frameAt(3.2), side = f0.w + .95;
  const sign = new THREE.Mesh(new G.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: film && (themeKey === 'forest' || themeKey.startsWith('cityf_')) ? filmSign(holeNumber, course.par, course.world.name) : labelTexture([{ text: '골프는 열정!', size: 54, y: 62, color: '#ffe9b0' }, { text: 'HOLE ' + holeNumber, size: 92, y: 140, color: '#ffffff', weight: 900 }, { text: 'PAR ' + course.par + ' · ' + course.world.name, size: 34, y: 212, color: '#9fe3ff' }], 512, 256), alphaTest: film ? .4 : 0, fog: false, side: THREE.DoubleSide }));
  const sg = new THREE.Group(); sg.matrixAutoUpdate = false;
  sg.matrix.copy(frameMatrix({ R: f0.R, U: f0.U, T: f0.T }, [f0.P[0] + f0.R[0] * side + f0.U[0] * 1.5, f0.P[1] + f0.R[1] * side + f0.U[1] * 1.5, f0.P[2] + f0.R[2] * side + f0.U[2] * 1.5]));
  sg.matrix.multiply(new THREE.Matrix4().makeRotationY(Math.PI - .3)); sg.matrix.multiply(new THREE.Matrix4().makeScale(.75, .75, .75)); sg.add(sign);
  for (const k of [-1, 1]) { const post = new THREE.Mesh(new G.CylinderGeometry(.06, .07, 1.5, 6), new THREE.MeshLambertMaterial({ color: T.rail })); post.position.set(k * 1.0, -.75, -.05); sg.add(post); }
  group.add(sg);
  // portals: ring + swirling disc standing across the track (plane spanned by R,U; normal = T)
  const portalMats = [];
  for (const p of course.portals) for (const [kind, F, pos] of [['in', p.inFrame, p.inPos], ['out', p.outFrame, p.outPos]]) {
    const lift = kind === 'in' ? .4 : .9, c3 = [pos[0] + F.U[0] * lift, pos[1] + F.U[1] * lift, pos[2] + F.U[2] * lift], color = new THREE.Color(p.color || 0xb36bff);
    const gg = new THREE.Group(); gg.matrixAutoUpdate = false; gg.matrix.copy(frameMatrix({ R: F.R, U: F.U, T: F.T }, c3));
    gg.add(new THREE.Mesh(new G.TorusGeometry(p.rad * .95, .1, 10, 40), new THREE.MeshBasicMaterial({ color })));
    const swirl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: color }, k: { value: kind === 'in' ? 1 : .6 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t,k;uniform vec3 c;varying vec2 vUv;void main(){float r=length(vUv)*2.;if(r>1.)discard;float a=atan(vUv.y,vUv.x);float w=sin(a*5.+t*3.-r*9.)*.5+.5;float v=smoothstep(1.,.55,r)*(.35+.65*w);gl_FragColor=vec4(mix(c,vec3(1.),w*.5),v*.8*k);}' });
    gg.add(new THREE.Mesh(new G.CircleGeometry(p.rad * .93, 32), swirl)); portalMats.push(swirl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 })); halo.scale.setScalar(p.rad * 4.2); gg.add(halo);
    group.add(gg);
  }
  upd.push(t => { for (const m of portalMats) m.uniforms.t.value = t; });
  // hidden-route entrance: only a faint shimmer, easy to miss unless you look for it
  let padMesh = null;
  if (course.cannon) {
    const cn = course.cannon, g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(frameMatrix({ R: cn.R, U: cn.U, T: cn.T }, cn.pos));
    const mat = new THREE.MeshBasicMaterial({ map: targetTexture(T.accent), transparent: true, depthWrite: false, opacity: .16, blending: THREE.AdditiveBlending });
    const disc = new THREE.Mesh(new G.CircleGeometry(cn.rad * 1.6, 28), mat); disc.rotation.x = -Math.PI / 2; disc.position.y = .022; disc.renderOrder = 2; g.add(disc);
    const motes = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: T.accent, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .45 })); s.scale.setScalar(.12); motes.add(s); }
    g.add(motes); group.add(g); padMesh = g;
    upd.push(t => { if (mat.opacity > .3) mat.opacity = Math.max(.16, mat.opacity - .02); else mat.opacity = .13 + .05 * Math.sin(t * 2.1); motes.children.forEach((s, i) => { const a = t * .8 + i * 2.1; s.position.set(Math.cos(a) * cn.rad * .8, .12 + .22 * (.5 + .5 * Math.sin(t * 1.5 + i)), Math.sin(a) * cn.rad * .8); }); });
  }
  group.userData.update = t => upd.forEach(f => f(t));
  group.userData.padFlash = () => padMesh && (padMesh.children[0].material.opacity = .9);
  return group;
}

// ---- hazards: penalty areas (OB, water, lava, ice hole) and traps (bunker, mud, snow, slick, wind, belt, trampoline) ----
// Each zone is a decal that follows the ribbon. Stakes follow golf custom: white = OB, yellow = water, red = lava / ice hole.
const HZ_ID = { water: 0, lava: 1, icehole: 2, sand: 3, mud: 4, snow: 5, slick: 6, wind: 7, conveyor: 8, tramp: 9, ob: 10 };
const HZ_LABEL = { ob: ['OB', '+1타 · 제자리에서 다시', '#ffffff'], water: ['워터 해저드', '+1타 · 들어간 곳 앞에 드롭', '#ffe14d'], lava: ['용암 해저드', '+1타 · 들어간 곳 앞에 드롭', '#ff6a4d'], icehole: ['얼음 구멍', '+1타 · 들어간 곳 앞에 드롭', '#9be3ff'] };
const HZ_STAKE = { ob: '#ffffff', water: '#ffd21f', lava: '#ff4d3a', icehole: '#ff4d3a' };
const HZ_FRAG = `
uniform float t,k,lit,fw;uniform vec2 sz,push;uniform vec3 tint,fogColor;uniform float fogNear,fogFar;varying vec2 vP;varying float vD;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
void main(){
  vec2 hf=sz*.5,p=vP;float soft=k<6.5?1.:0.;
  float r=min(min(hf.x,hf.y)*.75,mix(.12,.42,soft));
  float wob=soft*(.05*sin(atan(p.y,p.x)*5.+sz.x*3.)+.035*sin(atan(p.y,p.x)*9.+1.7));
  vec2 q=abs(p)-(hf-r);float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-r+wob;
  float a=smoothstep(.0,-.05,sd),rim=smoothstep(-.14,-.03,sd);vec3 c=vec3(0.);
  if(k<.5&&fw>.5){a=smoothstep(.02,-.03,sd);vec2 w=p*2.1+.35*vec2(sin(p.y*2.3+t*.7),cos(p.x*2.1-t*.6));float n1=vn(w*1.5+t*.25),n2=vn(w*1.5-t*.21+9.),ca=pow(1.-abs(n1-n2),14.);float dp=smoothstep(-.1,-1.1,sd);c=mix(vec3(.36,.86,.84),vec3(.07,.47,.80),dp);c=mix(c,vec3(.62,.90,1.),.55*smoothstep(.52,.8,fbm(p*.7+vec2(t*.05,0.))));c+=ca*vec3(.75,.95,.85)*mix(.55,.24,dp);c+=smoothstep(.965,1.,vn(p*13.+vec2(t*.9,-t*.7)))*.9;float fo=sd+.035*sin(t*1.5+vn(p*3.)*6.);c=mix(c,vec3(1.),smoothstep(-.115,-.085,fo)*.92);c=mix(c,vec3(1.),smoothstep(-.235,-.22,fo)*smoothstep(-.185,-.2,fo)*.6);}
  else if(k<.5){float w=sin(p.x*5.+t*1.6)+sin(p.y*4.3-t*1.3)+sin((p.x+p.y)*7.1+t*1.1);c=mix(vec3(.05,.34,.62),vec3(.22,.7,.9),.5+w*.16);c+=smoothstep(2.1,2.75,w)*.5;c=mix(c,vec3(.03,.2,.42),smoothstep(-.5,-1.3,sd)*.55);c=mix(c,vec3(.78,.9,.95),rim*.85);a*=.95;}
  else if(k<1.5){float f=fbm(p*1.7+vec2(t*.12,-t*.09))+.25*sin(t*1.4+p.x*2.);c=mix(vec3(.28,.03,.01),vec3(1.,.36,.03),smoothstep(.3,.62,f));c=mix(c,vec3(1.,.9,.35),smoothstep(.66,.9,f));c*=1.15;c=mix(c,vec3(.13,.1,.1),rim);}
  else if(k<2.5){float w=sin(p.x*4.+t)+sin(p.y*3.6-t*.8);c=mix(vec3(.02,.1,.22),vec3(.06,.26,.42),.5+w*.2);c+=smoothstep(1.5,1.95,w)*.25;float ice=smoothstep(-.34,-.1,sd);c=mix(c,vec3(.86,.96,1.)*(.86+.14*vn(p*9.)),ice);}
  else if(k<3.5){float g=h21(floor(p*42.))*.1,rk=.05*sin(p.y*16.+sin(p.x*3.)*1.5);c=vec3(.93,.83,.58)+g-.05+rk;c*=mix(1.,.8,smoothstep(-.3,-.02,sd)*.5+smoothstep(-.9,-.2,-sd-1.)*0.);c=mix(c,vec3(.72,.6,.38),rim*.7);}
  else if(k<4.5){float f=fbm(p*2.6);c=mix(vec3(.25,.15,.08),vec3(.45,.3,.17),f);c+=smoothstep(.62,.7,fbm(p*3.3+t*.05))*.16;c=mix(c,vec3(.2,.12,.07),rim*.6);}
  else if(k<5.5){float f=fbm(p*2.2);c=mix(vec3(.8,.88,.98),vec3(1.),f);c+=step(.985,h21(floor(p*26.)+floor(t*2.)))*.35;c=mix(c,vec3(.72,.82,.95),rim*.6);a*=.97;}
  else if(k<6.5){float s1=fbm(vec2(p.x*1.4,p.y*.5)+t*.03);c=tint+.25*smoothstep(.45,.7,s1);a*=.3+.4*smoothstep(.4,.75,s1)+.22*rim;}
  else if(k<7.5){vec2 d=normalize(push+1e-4);float al=dot(p,d),ac=dot(p,vec2(-d.y,d.x));float ln=smoothstep(.82,1.,sin(ac*9.+sin(al*.7)*1.2))*smoothstep(.2,.8,vn(vec2(al*.9-t*3.2,ac*5.)));c=vec3(.95,.99,1.);a*=ln*.75+.06;}
  else if(k<8.5){vec2 d=normalize(push+1e-4);float al=dot(p,d),ac=dot(p,vec2(-d.y,d.x));float ch=fract((al-abs(ac)*.55)*1.1-t*1.5);c=mix(vec3(.13,.14,.17),vec3(.2,.22,.26),step(.5,fract(al*3.-t*4.1)));c=mix(c,vec3(1.,.8,.12),smoothstep(.1,.16,ch)*smoothstep(.34,.28,ch));c=mix(c,vec3(1.,.8,.12),rim*step(.5,fract((p.x+p.y)*2.2)));}
  else if(k<9.5){float d=length(p/hf);c=mix(vec3(.1,.45,.95),vec3(.99,.3,.42),step(.5,fract(d*2.6-t*.6)));c=mix(c,vec3(1.),smoothstep(.9,.97,d)+rim);c=mix(c,vec3(1.,.95,.4),smoothstep(.2,.12,d));}
  else{float st=step(.5,fract((p.x+p.y)*1.5));c=mix(vec3(.93,.1,.1),vec3(1.),st);a*=.5+.42*rim;}
  if(k<5.5||(k>7.5&&k<9.5))c*=lit;
  float fg=clamp((vD-fogNear)/(fogFar-fogNear),0.,1.);c=mix(c,fogColor,fg);gl_FragColor=vec4(c,a);
}`;
export function buildHazards(course, themeKey) {
  const T = THEMES[themeKey], group = new THREE.Group(), tr = course.track, mats = [], stakes = [];
  const lit = themeKey === 'space' ? .8 : themeKey === 'forest' ? .92 : 1;
  const tint = { forest: '#7fd08a', village: '#9fd6ff', water: '#9fe8ff', snow: '#d9f4ff', sky: '#c8f0ff', space: '#b9a4ff' }[themeKey] || '#bfe9ff';
  for (const h of course.hazards || []) {
    const i0 = Math.max(0, Math.round(h.s0 / DS)), i1 = Math.min(tr.n - 1, Math.round(h.s1 / DS)); if (i1 <= i0) continue;
    const pos = [], uv = [], idx = [], len = (i1 - i0) * DS; let wid = 0;
    const lim = i => { const w = tr.W[i] - .02; return [Math.max(h.l0, -w), Math.min(h.l1, w)]; };
    for (let i = i0; i <= i1; i++) wid = Math.max(wid, lim(i)[1] - lim(i)[0]);
    const lc = (h.l0 + h.l1) / 2, at = (i, l, lift) => [tr.P[i * 3] + tr.R[i * 3] * l + tr.U[i * 3] * lift, tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * l + tr.U[i * 3 + 1] * lift, tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * l + tr.U[i * 3 + 2] * lift];
    for (let i = i0; i <= i1; i++) {
      const [a, b] = lim(i), y = (i - i0) * DS - len / 2;
      pos.push(...at(i, a, .024), ...at(i, b, .024)); uv.push(a - lc, y, b - lc, y);
      if (i > i0) { const q = (i - i0) * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const push = h.push || [0, 0];
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { fw: { value: film && themeKey === 'forest' ? 1 : 0 }, t: { value: 0 }, k: { value: HZ_ID[h.kind] ?? 3 }, lit: { value: lit }, sz: { value: new THREE.Vector2(h.l1 - h.l0, len) }, push: { value: new THREE.Vector2(push[1], push[0]) }, tint: { value: col(tint) }, fogColor: { value: col(T.fog) }, fogNear: { value: T.fogNear }, fogFar: { value: T.fogFar } },
      vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}', fragmentShader: HZ_FRAG });
    const m = new THREE.Mesh(g, mat); m.renderOrder = 2; m.frustumCulled = false; group.add(m); mats.push(mat);
    const sc = HZ_STAKE[h.kind];
    if (sc) { // stakes along the zone edges that lie inside the course, plus a sign
      const n = Math.max(2, Math.round(len / 1.6));
      for (let j = 0; j <= n; j++) { const i = Math.round(i0 + (i1 - i0) * j / n), [a, b] = lim(i), w = tr.W[i] - .1; if (a > -w) stakes.push({ p: at(i, a, 0), i, c: sc }); if (b < w) stakes.push({ p: at(i, b, 0), i, c: sc }); }
      const im = Math.round((i0 + i1) / 2), lb = HZ_LABEL[h.kind], [a, b] = lim(im);
      const tex = canvasTex('hz_' + h.kind, 512, (g2, S) => { g2.clearRect(0, 0, S, S); g2.fillStyle = 'rgba(8,20,32,.78)'; g2.beginPath(); if (g2.roundRect) g2.roundRect(16, 150, S - 32, 212, 40); else g2.rect(16, 150, S - 32, 212); g2.fill(); g2.lineWidth = 8; g2.strokeStyle = lb[2]; g2.stroke(); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillStyle = lb[2]; g2.font = '900 84px "Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif'; g2.fillText(lb[0], S / 2, 222); g2.fillStyle = '#fff'; g2.font = '700 36px "Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif'; g2.fillText(lb[1], S / 2, 308); }, false);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.position.set(...at(im, (a + b) / 2, 1.05)); sp.scale.setScalar(1.25); sp.renderOrder = 5; group.add(sp);
    }
    if (h.kind === 'tramp') { const im = Math.round((i0 + i1) / 2), [a, b] = lim(im), ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(b - a, len) * .5, .05, 6, 24), new THREE.MeshLambertMaterial({ color: '#ffffff' })); ring.position.set(...at(im, (a + b) / 2, .04)); ring.quaternion.setFromRotationMatrix(frameMatrix({ R: [tr.R[im * 3], tr.R[im * 3 + 1], tr.R[im * 3 + 2]], U: [tr.T[im * 3], tr.T[im * 3 + 1], tr.T[im * 3 + 2]], T: [tr.U[im * 3], tr.U[im * 3 + 1], tr.U[im * 3 + 2]] }, [0, 0, 0])); group.add(ring); }
  }
  if (stakes.length) {
    const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.028, .028, .36, 6), new THREE.MeshLambertMaterial({ color: '#ffffff' }), stakes.length), m4 = new THREE.Matrix4(), c = new THREE.Color();
    stakes.forEach((s, j) => { const i = s.i, U = [tr.U[i * 3], tr.U[i * 3 + 1], tr.U[i * 3 + 2]]; m4.copy(frameMatrix({ R: [tr.R[i * 3], tr.R[i * 3 + 1], tr.R[i * 3 + 2]], U, T: [tr.T[i * 3], tr.T[i * 3 + 1], tr.T[i * 3 + 2]] }, [s.p[0] + U[0] * .18, s.p[1] + U[1] * .18, s.p[2] + U[2] * .18])); post.setMatrixAt(j, m4); post.setColorAt(j, c.set(s.c)); });
    post.instanceMatrix.needsUpdate = true; if (post.instanceColor) post.instanceColor.needsUpdate = true; post.castShadow = true; post.frustumCulled = false; group.add(post);
  }
  group.userData.update = t => { for (const m of mats) m.uniforms.t.value = t; };
  return group;
}
