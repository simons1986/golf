/* 늦었다! 티오프 - 실제 사람과 실제 차. 파일은 tools/real 로 만든다.
   사람: Microsoft Rocketbox(MIT), 차: 코덱스가 그린 도면을 깎아 만든 모양, 도시 겉면: 코덱스 그림 */
import * as T from '../../vendor/three-lite.js';
import { TILES } from '../../js/city-atlas.js';
const { PI, floor, abs } = Math, at = f => new URL('../img/real/' + f, import.meta.url).href, kept = {};
const nap = ms => new Promise(ok => setTimeout(ok, ms)); let light = false;
/* 한 번 받은 것은 다시 받지 않는다. 휴대폰 통신이 끊겨 실패하면 두 번 더 받아 본다 */
const once = (k, f) => kept[k] ||= f().catch(() => nap(500).then(f)).catch(() => nap(1500).then(f)).catch(e => { delete kept[k]; throw e; });
/* 묶음 파일: [머리글 길이][머리글 JSON][숫자들] */
const pack = n => once('b' + n, async () => { const r = await fetch(at(n + '.bin')); if (!r.ok) throw new Error(n + ' ' + r.status); const b = await r.arrayBuffer(), h = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h))), o = 4 + h, out = {}; for (const k in H) { const d = H[k]; out[k] = { ...d, P: new Int16Array(b, o + d.P, d.v * d.n * 3), N: new Int8Array(b, o + d.N, d.v * d.n * 3), uv: new Uint16Array(b, o + d.uv, d.v * 2), F: new Uint16Array(b, o + d.F, d.f * 3) }; } return out; });
const image = n => once('i' + n, () => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = at(n + '.webp'); }));
/* 느린 기기에서는 그림을 반으로 줄여 그래픽 메모리를 아낀다 */
export const texture = async (n, o = {}) => { let im = await image(n); if (light && im.width > 600) { const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im = c; } delete kept['i' + n]; const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.flipY = false; Object.assign(t, o); t.needsUpdate = true; return t; };
/* k 번째 자세를 도형으로 */
export function shape(d, k = 0) { const g = new T.BufferGeometry(), p = new Float32Array(d.v * 3), n = new Float32Array(d.v * 3), o = k * d.v * 3; for (let i = 0; i < p.length; i++) { p[i] = d.P[o + i] / 32767 * d.s; n[i] = d.N[o + i] / 127; } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('uv', new T.BufferAttribute(d.uv, 2, true)); g.setIndex(new T.BufferAttribute(d.F, 1)); return g; }
/* 여러 도형을 하나로(모두 uv 가 있는 것) */
function join(list) { let v = 0, f = 0; for (const g of list) { v += g.attributes.position.count; f += g.index.count; } const P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2), F = new Uint16Array(f); let a = 0, b = 0; for (const g of list) { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.set([p.getX(i), p.getY(i), p.getZ(i)], (a + i) * 3); N.set([n.getX(i), n.getY(i), n.getZ(i)], (a + i) * 3); U.set([u.getX(i), u.getY(i)], (a + i) * 2); } for (let i = 0; i < g.index.count; i++) F[b + i] = g.index.getX(i) + a; a += p.count; b += g.index.count; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(F, 1)); return g; }
/* 바퀴: 그림 속 휠을 붙인 원판과 검은 타이어. s = 바깥쪽 방향 */
function tyre(r, w, s, n = 20) { const P = [], N = [], U = [], F = [], c = [912 / 1024, 812 / 1024], R = 111 / 1024, D = [.94, .965]; const put = (x, a, k, nx, uv) => { P.push(x, k * r * Math.sin(a), k * r * Math.cos(a)); N.push(nx, nx ? 0 : Math.sin(a), nx ? 0 : Math.cos(a)); U.push(...uv); };
  put(0, 0, 0, s, c); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; put(0, a, 1, s, [c[0] - s * R * Math.cos(a), c[1] - R * Math.sin(a)]); } for (const x of [0, -s * w]) for (let i = 0; i < n; i++) put(x, i / n * 2 * PI, 1, 0, D); for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [0, 1 + i, 1 + j], a = 1 + n + i, b = 1 + n + j, e = a + n, f = b + n; F.push(...(s > 0 ? [q[0], q[2], q[1], a, b, e, b, f, e] : [...q, a, e, b, b, e, f])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(F); return g; }
/* 차 겉면: 하늘이 비치는 도장. 그림의 투명도에 «색을 바꿔도 되는 곳»이 적혀 있다 */
const PAINT = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)||defined(USE_INSTANCING_COLOR)
diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),clamp((diffuseColor.a-.216)/.784,0.,1.));
#endif
float dark0=smoothstep(.006,.05,dot(diffuseColor.rgb,vec3(.33)));diffuseColor.a=1.;`).replace('#include <opaque_fragment>', `{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),vv=normalize(vViewPosition),r=reflect(-vv,normal);float y=dot(r,up),f=pow(1.-max(0.,dot(vv,normal)),3.);vec3 sky=mix(vec3(.95,.97,1.),vec3(.33,.6,.95),smoothstep(.05,.7,y));sky=mix(vec3(.2,.19,.18),sky,smoothstep(-.06,.05,y));outgoingLight=mix(outgoingLight,sky,(.07+.5*f)*dark0);}
#include <opaque_fragment>`); };
export const paint = map => { const m = new T.MeshLambertMaterial({ map, color: '#d2d2d2' }); m.onBeforeCompile = PAINT; m.customProgramCacheKey = () => 'teepaint'; return m; };
const cut = map => new T.MeshLambertMaterial({ map, alphaTest: .45, color: '#d8d8d8' });
/* 여러 부품으로 된 탈것(색만 있는 것)을 한 덩어리로: 거리의 경운기와 킥보드 */
function melt(g) { g.updateMatrixWorld(true); const P = [], N = [], C = [], v = new T.Vector3(); g.traverse(o => { if (!o.isMesh || o.material.transparent) return; const q = o.geometry, p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).transformDirection(o.matrixWorld); N.push(v.x, v.y, v.z); C.push(c.getX(i), c.getY(i), c.getZ(i)); } }); const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return o; }

export async function loadReal(VEHICLES, driver, low) { light = low;
  const [cars, folk, tex, htex, ftex] = await Promise.all([pack('cars'), pack('people'), texture('cars'), texture('hatch'), texture('people'), loadDriver(driver)]), small = paint(tex), lime = paint(htex), skin = cut(ftex);
  /* 거리의 차는 한 장의 그림(2x2)을 나눠 쓴다 */ const slot = { sedan: [0, 0], suv: [.5, 0], lorry: [0, .5], bus: [.5, .5] };
  const street = n => { const d = cars[n], g = join([shape(d), ...d.wheels.flatMap(([z, r, w]) => [1, -1].map(s => tyre(r, .24, s, 12).translate(s * (w + .005), r, z)))]), o = slot[n]; if (o) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, o[0] + u.getX(i) * .5, o[1] + u.getY(i) * .5); } return [g, o ? small : lime]; };
  const body = new T.MeshLambertMaterial({ vertexColors: true, color: '#d8d8d8' }), T2 = VEHICLES.tiller(), K2 = VEHICLES.kick();
  return {
    /* 거리의 차: [도형, 재질] 묶음 */
    traffic: { sedan: [street('sedan')], suv: [street('suv')], compact: [street('hatch')], taxi: [street('sedan')], truck: [street('lorry')], bus: [street('bus')], tiller: [[melt(T2.g), body], [shape(folk.p6).translate(...T2.seat), skin]], rider: [[melt(K2.g), body], [shape(folk.p7).translate(...K2.seat), skin]] },
    skin, walkers: [0, 1, 2, 3, 4, 5].map(k => folk['p' + k]),
    /* 우리 차: 바퀴가 따로 돌고 앞바퀴는 꺾인다 */
    async car(n) { const d = (await pack('cars'))[n], m = n === 'hatch' ? lime : paint(await texture(n)), g = new T.Group(), b = new T.Mesh(shape(d), m), W = []; b.castShadow = true; g.add(b); for (const [z, r, w] of d.wheels) for (const s of [1, -1]) { const p = new T.Group(), q = new T.Mesh(tyre(r, .25, s, 28), m); q.castShadow = true; p.position.set(s * (w + .005), r, z); p.add(q); g.add(p); W.push([p, q, r, z > 0]); } return { g, roll(travel, steer) { for (const [p, q, r, f] of W) { q.rotation.x = travel / r % (2 * PI); if (f) p.rotation.y = steer; } } }; },
  };
}
/* 드라이버: 앉음(0)·손잡이 잡고 서기(1)·두 팔 벌려 균형(2) */
export const loadDriver = who => once('d' + who, async () => { const [d, map] = await Promise.all([pack('d_' + who), texture('d_' + who)]), m = cut(map), geo = []; return pose => { const q = new T.Mesh(geo[pose] ||= shape(d[who], pose), m); q.castShadow = true; return q; }; });
/* 걷는 사람: 여덟 순간 사이를 이어 움직인다 */
export function walker(d) { const g = shape(d), p = g.attributes.position, n = g.attributes.normal; p.setUsage(35048); n.setUsage(35048); let was = -9; return { g, step(t) { /* 1초에 24번만 새로 만든다 */ if (abs(t - was) < .038) return; was = t; const q = t % 1 * d.n, a = floor(q) % d.n, b = (a + 1) % d.n, k = q - floor(q), A = a * d.v * 3, B = b * d.v * 3, s = d.s / 32767; for (let i = 0; i < p.array.length; i++) { p.array[i] = (d.P[A + i] * (1 - k) + d.P[B + i] * k) * s; n.array[i] = (d.N[A + i] * (1 - k) + d.N[B + i] * k) / 127; } p.needsUpdate = n.needsUpdate = true; } }; }

/* 도시 겉면을 코덱스 그림으로 바꿔 그린다. 톡톡 장타왕·골프게임이 쓰는 원래 그림 파일은 그대로다 */
export async function dressCity(sheet, atlas) {
  const [a, b, c, d] = await Promise.all([1, 2, 3, 4].map(k => image('city' + k).finally(() => { delete kept['icity' + k]; }))), S = sheet.map.image, g = S.getContext('2d'), e = sheet.glow.image.getContext('2d'), k = S.width / 2048, ke = sheet.glow.image.width / 2048; g.setTransform(1, 0, 0, 1, 0, 0); e.setTransform(1, 0, 0, 1, 0, 0);
  const put = (im, i, x, y, w = 508, h = 476, tint) => { const s = im.width / 3, m = 2; g.drawImage(im, i % 3 * s + m, (i / 3 | 0) * s + m, s - m * 2, s - m * 2, x * k, y * k, w * k, h * k); if (tint) { g.fillStyle = tint; g.fillRect(x * k, y * k, w * k, h * k); } e.fillStyle = '#000'; e.fillRect(x * ke, y * ke, w * ke, h * ke); };
  [[a, 0], [a, 1], [a, 2], [a, 3], [a, 4], [a, 5], [b, 0], [b, 1], [b, 3], [b, 4], [b, 5], [c, 0], [c, 1], [c, 2], [c, 3], [c, 4]].forEach(([im, i], n) => put(im, i, [2, 514, 1026, 1538][n % 4], [2, 482, 962, 1442][n / 4 | 0])); sheet.map.needsUpdate = sheet.glow.needsUpdate = true;
  const A = atlas.map.image, q = A.getContext('2d'), N = A.width; q.setTransform(1, 0, 0, 1, 0, 0); const tile = (name, im, i) => { const [u0, v0, u1, v1] = TILES[name], s = im.width / 3, x = Math.min(u0, u1) * N, y = (1 - Math.max(v0, v1)) * N, w = Math.abs(u1 - u0) * N, h = Math.abs(v1 - v0) * N, p = 4 * N / 2048; q.drawImage(im, i % 3 * s + 2, (i / 3 | 0) * s + 2, s - 4, s - 4, x - p, y - p, w + p * 2, h + p * 2); };
  tile('road', d, 0); tile('walk', d, 1); tile('stone', d, 2); tile('court', d, 3); tile('rice', d, 4); tile('train', d, 5); tile('roof', c, 5); atlas.map.needsUpdate = true;
}
