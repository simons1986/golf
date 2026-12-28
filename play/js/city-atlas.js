// One picture for the whole street: windows, shop fronts, signs, roofs and road marks. Buildings pick their tiles from it,
// so a street of sixty different houses is drawn in a handful of calls. A second picture of the same layout says what glows at night.
import * as THREE from '../vendor/three-lite.js';
const F = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic",Arial,sans-serif', N = 2048;
export const TILES = {}; // name -> [u0,v0,u1,v1]
const put = (name, x, y, w, h, pad = 2) => { TILES[name] = [(x + pad) / N, 1 - (y + h - pad) / N, (x + w - pad) / N, 1 - (y + pad) / N]; return [x, y, w, h]; };
export const WINDOWS = ['brick', 'balcony', 'glass', 'tile', 'apt', 'villa', 'office', 'stucco'];
export const FRONTS = ['door', 'cafe', 'mart', 'pharm', 'food', 'salon', 'bank', 'shutter'];
// invented everyday shops (no real brands); the member shops have their own signs (city-shops.js)
const NAMES = [['행복부동산', '#1d6fd1', '#fff'], ['우리약국', '#ffffff', '#1f9a4a'], ['다정분식', '#ffcf2e', '#7a1f12'], ['별빛미용실', '#f3d7e6', '#8b2b62'], ['동네서점', '#2f4a38', '#f5e9c8'], ['새봄안과', '#ffffff', '#1467a8'], ['한입카페', '#3a2a20', '#ffe2b8'], ['튼튼치과', '#e8f6ff', '#0f77b8'], ['시골국밥', '#7a2a1a', '#ffe7bf'], ['꿈나무학원', '#ffe45e', '#22408f'], ['깔끔세탁', '#2aa3c9', '#ffffff'], ['달빛노래방', '#3b1d66', '#ff8be0'], ['동네슈퍼', '#1f8a4c', '#ffffff'], ['바른정형외과', '#ffffff', '#c03a2b'], ['두부마을', '#f6efdc', '#5a4020'], ['24 편의점', '#5b2fa0', '#ffffff'], ['꽃담꽃집', '#fbe5ec', '#c23a6b'], ['내포문구', '#ff8a3d', '#ffffff'], ['열공독서실', '#24324a', '#ffd76a'], ['손칼국수', '#b8311f', '#ffffff'], ['우리안경', '#101820', '#ffffff'], ['행복은행', '#0d5c4a', '#f3e2a2'], ['힘센헬스', '#111111', '#ff5a3c'], ['고향떡집', '#f0dcc0', '#8a3b2a']];
const VNAMES = ['부동산', '약국', '분식', '미용실', '노래방', '치과', '학원', '당구장', '국밥', '카페', '세탁', '한의원', '헬스', 'PC방', '떡집', '안경'];
let made = null;
export function cityAtlas(size = N) {
  if (made && made.size === size) return made;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(size / N, size / N); return [c, g]; };
  const [cm, g] = mk(), [ce, e] = mk(); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, L = (x, y, w, h, c) => { e.fillStyle = c; e.fillRect(x, y, w, h); };
  const sky = (x, y, w, h, a = '#5d86a8', b = '#a9cbe0') => { const q = g.createLinearGradient(x, y, x + w * .4, y + h); q.addColorStop(0, b); q.addColorStop(.5, a); q.addColorStop(1, '#3d5c78'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  // a window: frame, glass with a slanting reflection, sometimes a blind. lit = glow at night
  const win = (x, y, w, h, o = {}) => { R(x - 5, y - 5, w + 10, h + 10, o.frame || '#e9edf0'); sky(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + w * .15, y + h); g.lineTo(x + w * .55, y); g.lineTo(x + w * .8, y); g.lineTo(x + w * .4, y + h); g.fill(); if (o.blind) { g.fillStyle = 'rgba(250,246,232,.85)'; g.fillRect(x, y, w, h * o.blind); } g.restore(); for (let k = 1; k < (o.bars || 2); k++) R(x + w * k / (o.bars || 2) - 2, y, 4, h, o.frame || '#e9edf0'); R(x - 8, y + h + 4, w + 16, 6, 'rgba(0,0,0,.18)'); if (o.lit) { L(x, y, w, h, o.lit); } };
  const WARM = ['#ffdf9a', '#ffe9b8', '#ffd07a', '#e6f0ff', '#000', '#ffcf88'], lit = p => rnd() < p ? WARM[Math.floor(rnd() * 6)] : '#0b0d14';
  const bricks = (x, y, w, h, base, dark, bw = 32, bh = 14) => { R(x, y, w, h, base); for (let r = 0; r * bh < h; r++) for (let c = -1; c * bw < w; c++) { const bx = x + c * bw + (r % 2) * bw / 2, x0 = Math.max(x, bx + 1), x1 = Math.min(x + w, bx + bw - 1); if (x1 <= x0) continue; const v = rnd() * .12; g.fillStyle = `rgba(${dark},${v + .05})`; g.fillRect(x0, y + r * bh + 1, x1 - x0, bh - 2); } };
  // ---- upper floors: each tile is one storey and one bay; two versions, so lit and dark windows alternate
  WINDOWS.forEach((k, i) => { const [x, y, w, h] = put('w_' + k, i * 256, 0, 256, 256, 0);
    if (k === 'brick') { bricks(x, y, w, h, '#f3ddd0', '120,50,30'); win(x + 48, y + 62, 160, 122, { blind: .3, lit: '#ffdf9a' }); }
    else if (k === 'balcony') { R(x, y, w, h, '#f2efe8'); win(x + 24, y + 40, 208, 130, { bars: 4, lit: '#ffe6b0' }); R(x + 12, y + 172, 232, 54, '#d6dadd'); for (let q = 0; q < 14; q++) R(x + 18 + q * 16, y + 176, 5, 48, '#8f979d'); R(x, y + 244, w, 12, 'rgba(0,0,0,.14)'); }
    else if (k === 'glass') { sky(x, y, w, h, '#6f9ec0', '#cfe6f2'); for (let q = 0; q <= 4; q++) R(x + q * 64 - 3, y, 6, h, '#dfe7ec'); R(x, y, w, 8, '#dfe7ec'); R(x, y + 180, w, 6, '#c4d0d8'); L(x + 4, y + 10, 120, 168, '#dfeaff'); L(x + 132, y + 10, 56, 168, '#ffe9b8'); }
    else if (k === 'tile') { R(x, y, w, h, '#f7f7f4'); g.strokeStyle = 'rgba(80,90,100,.14)'; for (let q = 0; q < 16; q++) { g.strokeRect(x, y + q * 16, w, 16); g.strokeRect(x + q * 16, y, 16, h); } win(x + 30, y + 54, 88, 130, { lit: '#ffe9b8' }); win(x + 140, y + 54, 88, 130, { blind: .5, lit: lit(.6) }); }
    else if (k === 'apt') { R(x, y, w, h, '#f6f3ee'); R(x, y, 26, h, '#e2ddd4'); win(x + 38, y + 44, 130, 128, { bars: 3, frame: '#c9d2d8', lit: '#ffdf9a' }); win(x + 190, y + 60, 48, 84, { frame: '#c9d2d8', bars: 1, lit: lit(.5) }); R(x + 30, y + 178, 146, 10, '#b7c0c6'); R(x, y + 246, w, 10, 'rgba(0,0,0,.16)'); }
    else if (k === 'villa') { bricks(x, y, w, h, '#efd3c2', '140,40,20', 26, 12); win(x + 32, y + 66, 92, 112, { frame: '#fff', lit: '#ffd98a' }); R(x + 150, y + 50, 74, 130, '#f0ebe2'); win(x + 160, y + 60, 54, 100, { frame: '#fff', lit: lit(.5) }); R(x, y, w, 14, '#e9e2d8'); }
    else if (k === 'office') { R(x, y, w, h, '#eceff1'); win(x + 8, y + 58, 240, 112, { bars: 5, frame: '#4b5660', lit: '#e8f0ff' }); R(x, y + 200, w, 12, 'rgba(0,0,0,.1)'); }
    else { R(x, y, w, h, '#fbf6ea'); for (let q = 0; q < 260; q++) { g.fillStyle = `rgba(120,100,70,${rnd() * .08})`; g.fillRect(x + rnd() * w, y + rnd() * h, 3, 3); } win(x + 70, y + 56, 116, 136, { frame: '#8a6b4c', lit: '#ffcf88' }); R(x + 58, y + 200, 140, 14, '#b5563c'); } });
  // ---- ground floors
  FRONTS.forEach((k, i) => { const [x, y, w, h] = put('f_' + k, i * 256, 256, 256, 256, 0), glow = c => L(x + 10, y + 64, 236, 176, c); R(x, y, w, h, '#e6e2da'); R(x, y + 238, w, 18, '#9b958b');
    const glass = (c = '#33465a') => { R(x + 10, y + 62, 236, 178, '#2b333b'); const q = g.createLinearGradient(x, y + 62, x, y + 240); q.addColorStop(0, '#ffe7b5'); q.addColorStop(.35, c); q.addColorStop(1, '#1d2733'); g.fillStyle = q; g.fillRect(x + 16, y + 68, 224, 166); };
    if (k === 'shutter') { R(x + 10, y + 62, 236, 178, '#c3c8cb'); for (let q = 0; q < 14; q++) R(x + 10, y + 66 + q * 12, 236, 3, '#98a0a4'); }
    else { glass({ cafe: '#7a5236', mart: '#5f8f6b', pharm: '#cfe9dc', food: '#8a4a2c', salon: '#b58aa6', bank: '#4c7f74', door: '#4a5f73' }[k]); glow({ cafe: '#ffc878', mart: '#eafff0', pharm: '#e6fff2', food: '#ffb765', salon: '#ffdcee', bank: '#d8fff2', door: '#ffe6b0' }[k]);
      const d = i % 2 ? 160 : 34; R(x + d, y + 92, 62, 148, '#dfe5e8'); R(x + d + 6, y + 98, 50, 130, '#7fa0b4'); R(x + d + 44, y + 160, 5, 30, '#444');
      if (k === 'cafe') { for (let q = 0; q < 8; q++) R(x + q * 32, y + 44, 32, 34, q % 2 ? '#c4452d' : '#fff'); for (let q = 0; q < 3; q++) { R(x + 24 + q * 44, y + 170, 30, 8, '#4a2f1d'); R(x + 36 + q * 44, y + 178, 6, 30, '#4a2f1d'); } }
      if (k === 'mart') for (let r = 0; r < 3; r++) for (let q = 0; q < 8; q++) R(x + 22 + q * 16, y + 100 + r * 38, 12, 26, ['#e8453c', '#f7c32e', '#2f8fd6', '#46a552'][(q + r) % 4]);
      if (k === 'food') { g.fillStyle = '#ffe7bf'; g.font = '700 26px ' + F; g.textAlign = 'left'; ['국수', '덮밥', '전골'].forEach((t, q) => g.fillText(t, x + 120, y + 116 + q * 34)); }
      if (k === 'pharm') { R(x + 110, y + 110, 20, 60, '#1f9a4a'); R(x + 90, y + 130, 60, 20, '#1f9a4a'); }
      if (k === 'salon') { for (let q = 0; q < 5; q++) R(x + 226, y + 100 + q * 24, 14, 12, q % 2 ? '#d5323a' : '#2b62c4'); }
      if (k === 'bank') { R(x + 110, y + 104, 46, 110, '#e8efe9'); R(x + 116, y + 112, 34, 26, '#2a8fd0'); } } });
  // ---- signs
  g.textAlign = 'center'; g.textBaseline = 'middle'; e.textAlign = 'center'; e.textBaseline = 'middle';
  NAMES.forEach(([t, bg, fg], i) => { const [x, y, w, h] = put('s_' + i, (i % 4) * 512, 512 + Math.floor(i / 4) * 96, 512, 96); R(x, y, w, h, bg); R(x, y + h - 8, w, 8, 'rgba(0,0,0,.25)'); g.fillStyle = fg; g.font = '900 62px ' + F; g.fillText(t, x + w / 2 + 14, y + h / 2 + 2, w - 90); g.beginPath(); g.arc(x + 42, y + h / 2, 18, 0, 7); g.fill(); e.globalAlpha = .55; L(x, y, w, h, bg); e.globalAlpha = 1; e.fillStyle = fg; e.font = '900 62px ' + F; e.fillText(t, x + w / 2 + 14, y + h / 2 + 2, w - 90); });
  VNAMES.forEach((t, i) => { const [x, y, w, h] = put('v_' + i, i * 128, 1088, 128, 320), [, bg, fg] = NAMES[(i * 5 + 3) % NAMES.length]; R(x, y, w, h, bg); g.fillStyle = fg; const s = Math.min(96, 290 / t.length); g.font = '900 ' + s + 'px ' + F; e.globalAlpha = .6; L(x, y, w, h, bg); e.globalAlpha = 1; e.fillStyle = fg; e.font = g.font; [...t].forEach((ch, q) => { const yy = y + h / 2 + (q - (t.length - 1) / 2) * s * 1.02; g.fillText(ch, x + w / 2, yy); e.fillText(ch, x + w / 2, yy); }); });
  // ---- surfaces
  const Y = 1408, tile = (name, i, draw) => { const r = put(name, (i % 8) * 256, Y + Math.floor(i / 8) * 256, 256, 256, 4); draw(...r); };
  tile('white', 0, (x, y, w, h) => R(x, y, w, h, '#fff'));
  tile('road', 1, (x, y, w, h) => { R(x, y, w, h, '#fff'); for (let q = 0; q < 2600; q++) { const v = 190 + rnd() * 65 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(x + rnd() * w, y + rnd() * h, 3, 3); } });
  tile('walk', 2, (x, y, w, h) => { R(x, y, w, h, '#f4f0e8'); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const v = 214 + rnd() * 36 | 0; R(x + c * 64 + 2, y + r * 32 + 2, 60, 28, `rgb(${v},${v - 4},${v - 12})`); } });
  tile('roof', 3, (x, y, w, h) => { R(x, y, w, h, '#fff'); for (let r = 0; r < 16; r++) { R(x, y + r * 16 + 12, w, 4, 'rgba(0,0,0,.28)'); for (let c = 0; c < 16; c++) R(x + c * 16 + 12, y + r * 16, 4, 16, 'rgba(0,0,0,.16)'); } });
  tile('stone', 4, (x, y, w, h) => { R(x, y, w, h, '#c9c4b8'); for (let r = 0; r < 6; r++) { let c = -((r * 37) % 60); while (c < w) { const ww = 44 + rnd() * 44, v = 200 + rnd() * 50 | 0, x0 = Math.max(x, x + c + 2), x1 = Math.min(x + w, x + c + ww - 2); if (x1 > x0) R(x0, y + r * 43 + 2, x1 - x0, 39, `rgb(${v},${v - 4},${v - 14})`); c += ww; } } });
  tile('brickwall', 5, (x, y, w, h) => bricks(x, y, w, h, '#e9c2ad', '130,40,20', 32, 16));
  tile('steel', 6, (x, y, w, h) => { R(x, y, w, h, '#fff'); for (let q = 0; q < 16; q++) R(x + q * 16, y, 7, h, 'rgba(60,70,90,.22)'); });
  tile('hedge', 7, (x, y, w, h) => { R(x, y, w, h, '#dff0cf'); for (let q = 0; q < 1500; q++) { g.fillStyle = `rgba(${20 + rnd() * 60 | 0},${70 + rnd() * 90 | 0},20,.4)`; g.beginPath(); g.arc(x + 4 + rnd() * (w - 8), y + 4 + rnd() * (h - 8), 2 + rnd() * 4, 0, 7); g.fill(); } });
  tile('rice', 8, (x, y, w, h) => { R(x, y, w, h, '#fff'); for (let r = 0; r < 16; r++) for (let q = 0; q < 60; q++) { g.fillStyle = `rgba(${90 + rnd() * 60 | 0},${90 + rnd() * 50 | 0},20,.45)`; g.fillRect(x + rnd() * w, y + r * 16 + rnd() * 9, 3, 7); } });
  tile('planks', 9, (x, y, w, h) => { for (let q = 0; q < 8; q++) { const v = 215 + rnd() * 40 | 0; R(x, y + q * 32, w, 30, `rgb(${v},${v - 14},${v - 34})`); R(x, y + q * 32 + 30, w, 2, '#5a4632'); } });
  tile('awning', 10, (x, y, w, h) => { for (let q = 0; q < 8; q++) R(x + q * 32, y, 32, h, q % 2 ? '#fff' : '#ff6f5a'); });
  tile('awning2', 11, (x, y, w, h) => { for (let q = 0; q < 8; q++) R(x + q * 32, y, 32, h, q % 2 ? '#fff' : '#4a9fe0'); });
  tile('goods', 12, (x, y, w, h) => { R(x, y, w, h, '#7a5a3a'); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { R(x + c * 64 + 4, y + r * 64 + 4, 56, 56, '#c9a877'); const k = ['#e8453c', '#ff9a2e', '#5fae3e', '#f4e04a', '#8a4fb0', '#e9e4da'][Math.floor(rnd() * 6)]; for (let q = 0; q < 14; q++) { g.fillStyle = k; g.beginPath(); g.arc(x + c * 64 + 14 + rnd() * 36, y + r * 64 + 14 + rnd() * 36, 9, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x + c * 64 + 12 + rnd() * 36, y + r * 64 + 12 + rnd() * 36, 3, 0, 7); g.fill(); } } });
  tile('fish', 13, (x, y, w, h) => { const q = g.createLinearGradient(x, y, x, y + h); q.addColorStop(0, '#bff0ff'); q.addColorStop(1, '#2b86c8'); g.fillStyle = q; g.fillRect(x, y, w, h); for (let k = 0; k < 12; k++) { g.save(); g.translate(x + 30 + rnd() * 196, y + 40 + rnd() * 180); g.rotate(rnd() * 1.2 - .6); g.fillStyle = k % 3 ? '#e9dfe0' : '#d98a5a'; g.beginPath(); g.ellipse(0, 0, 24, 9, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-20, 0); g.lineTo(-36, -9); g.lineTo(-36, 9); g.fill(); g.restore(); } R(x, y, w, 10, '#dfe8ee'); L(x, y, w, h, '#3d9fd0'); });
  tile('train', 14, (x, y, w, h) => { R(x, y, w, h, '#f4f6f8'); R(x, y + 160, w, 24, '#1c4fa0'); R(x, y + 190, w, 10, '#e2343c'); R(x + 12, y + 50, 100, 74, '#1b2733'); R(x + 144, y + 50, 100, 74, '#1b2733'); L(x + 12, y + 50, 100, 74, '#ffe9b8'); L(x + 144, y + 50, 100, 74, '#ffe9b8'); });
  tile('court', 15, (x, y, w, h) => { bricks(x, y, w, h, '#f2ede4', '120,110,90', 64, 64); });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  if (made) { made.map.dispose(); made.glow.dispose(); }
  return made = { size, map: tex(cm), glow: tex(ce), canvas: cm };
}
export const SIGN_COUNT = NAMES.length, VSIGN_COUNT = VNAMES.length;
