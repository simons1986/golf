// What is met only above the clouds and under the sea, and the three ways between the worlds: the twister, the pool in the clouds and the whale.
// Pictures only: where they stand and how long they take is in places.js and rules.js.
import * as T from '../../vendor/three-lite.js';
import { mulberry } from '../../js/scenery.js';
import { filmMat } from '../../js/film.js';
import { makeAnimal, updateAnimal } from '../../js/animals.js';
import { HALF, SURFACE } from './places.js';
import { model } from './things.js';
const O = new T.Object3D(), C = new T.Color(), smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const put = (m, i, x, y, z, s, ry = 0, rx = 0, rz = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); if (typeof s === 'number') O.scale.setScalar(s); else O.scale.set(...s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
const cloudy = n => { const m = plain(model('cloud', '#ffffff', n)); m.material.emissive.set('#9db4cc'); m.material.emissiveIntensity = .62; return m; }, plain = (m, on = false) => { m.castShadow = on; m.receiveShadow = false; return m; };

// ---- above the clouds
export function skyDecor(g, p, quality) {
  const r = mulberry(77), k = quality === 'low' ? .6 : 1, L = []; // x, y, s, size
  for (const e of [-1, 1]) {
    for (let s = -24; s < p.len + 6; s += 5.2 / k) L.push([e * (HALF + 2.3 + r() * 1.6), -1.25 - r() * .35, s + r() * 2, 1.25 + r() * .5]);
    for (let i = 0; i < 30 * k; i++) L.push([e * (12 + r() * 16), -2.6 - r() * 1.4, -20 + r() * (p.len + 60), 3 + r() * 2.2]);
    for (let i = 0; i < 26 * k; i++) L.push([e * (34 + r() * 70), -6 + r() * 2.5, -20 + r() * (p.len + 130), 7 + r() * 6]);
    for (let i = 0; i < 5; i++) L.push([e * (16 + r() * 34), 13 + r() * 12, 20 + r() * (p.len + 60), 2.5 + r() * 3]);
  }
  for (let i = 0; i < 14; i++) L.push([(r() - .5) * 26, -3 - r() * 1.5, p.len + 5 + r() * 40, 3.4 + r() * 2.5]); for (let i = 0; i < 12; i++) L.push([(r() - .5) * 90, -5 + r() * 4, p.len + 60 + r() * 70, 8 + r() * 6]);
  const m = cloudy(L.length); L.forEach(([x, y, s, q], i) => put(m, i, x, y, s, [q, q * (.8 + r() * .3), q], r() * 6.3)); g.add(m);
  const B = [[8.5, 1.4, 58, 1.1, '#ff5a5f'], [-9.5, 3.2, 84, 1.3, '#ffb52e'], [10.5, 5.5, 112, 1.5, '#4aa8ff'], [-15, 6.5, 66, 1.5, '#8e6bff'], [19, 9, 92, 1.8, '#3fc98a'], [-23, 10, 128, 2, '#ff7ab8'], [28, 7, 150, 2, '#ffd23f'], [-9, 7, 150, 1.6, '#35c5d8'], [-34, 15, 105, 2.3, '#ff7a3c']], b = plain(model('balloon', '#ffffff', B.length)); B.forEach((q, i) => b.setColorAt(i, C.set(q[4]))); g.add(b);
  return { update(t) { B.forEach(([x, y, s, q], i) => put(b, i, x + Math.sin(t * .3 + i) * .5, y + Math.sin(t * .7 + i * 1.7) * .35, s, q, t * .12 + i)); b.instanceMatrix.needsUpdate = true; } };
}

// ---- under the sea
function weedGeo() { const g = new T.ConeGeometry(.17, 2.4, 5, 7); g.translate(0, 1.2, 0); const P = g.attributes.position, K = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = .4 + .6 * y / 2.4; P.setZ(i, P.getZ(i) * .3); P.setX(i, P.getX(i) + Math.sin(y * 3.4) * .13); K.fill(k, i * 3, i * 3 + 3); } g.setAttribute('color', new T.BufferAttribute(K, 3)); g.computeVertexNormals(); return g; }
export function deepDecor(g, p, quality, height) {
  const RAYS = quality === 'high' ? 12 : 7;
  const r = mulberry(31), k = quality === 'low' ? .6 : 1, side = (a, b) => (r() < .5 ? -1 : 1) * (HALF + a + r() * (b - a)), at = () => 4 + r() * (p.len + 26);
  const some = (kind, n, cols, a, b, s0, s1, sink) => { const m = plain(model(kind, '#fff', n)); for (let i = 0; i < n; i++) { const x = side(a, i % 3 ? b : a + 3), s = at(), q = s0 + r() * (s1 - s0); put(m, i, x, height(x, s) - sink * q, s, q, r() * 6.3); m.setColorAt(i, C.set(cols[r() * cols.length | 0])); } g.add(m); return m; };
  some('coral', 60 * k | 0, ['#ff5d73', '#ff8f3f', '#ff6fc0', '#ffc53a', '#b06bff'], 1.3, 17, .9, 2.4, .1); some('tubes', 44 * k | 0, ['#ff9ad0', '#ffd35a', '#9d7bff', '#ff7a5a', '#4fd6c4'], 1.1, 13, .8, 1.9, .06);
  const wn = 150 * k | 0, w = new T.InstancedMesh(weedGeo(), filmMat({ side: T.DoubleSide }, { sway: .55 }), wn); w.frustumCulled = false; for (let i = 0; i < wn;) { const x = side(1.2, i % 2 ? 18 : 6), s = at(); for (let q = 0; q < 5 && i < wn; q++, i++) { const X = x + (r() - .5) * 1.1, Z = s + (r() - .5) * 1.1, h = .7 + r() * .9; put(w, i, X, height(X, Z) - .1, Z, [h, h * (.8 + r() * .7), h], r() * 6.3); w.setColorAt(i, C.setHSL(.36 + r() * .1, .75, .34 + r() * .12)); } } g.add(w);
  // schools of fish: [side, distance, height, place along, size, colour, number]
  const S = [[1, 6, 2.6, 52, 1, '#ffb52e', 9], [-1, 7, 3.6, 70, 1.1, '#ff6a4d', 9], [1, 10, 5.5, 92, 1.4, '#5fd0ff', 10], [-1, 5.6, 2.2, 108, .9, '#ffe14a', 8], [1, 5, 7, 126, 1.3, '#ff8fd0', 9], [-1, 13, 7, 134, 1.8, '#7f9bff', 9]], N = S.reduce((a, q) => a + q[6], 0), f = plain(model('fish', '#fff', N)), F = []; S.forEach((q, j) => { for (let i = 0; i < q[6]; i++) { f.setColorAt(F.length, C.set(q[5])); F.push([j, r() * 2.6 - 1.3, r() * 1.8 - .9, r() * 2.4 - 1.2, .8 + r() * .5]); } }); g.add(f);
  const tu = plain(model('turtle', '#fff', 3)); g.add(tu);
  const bn = 70, B = Array.from({ length: bn }, (_, i) => [side(.8, 14), at(), r() * 16, .05 + r() * .13, .8 + r() * 1.4]), b = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: .55, depthWrite: false }), bn); b.frustumCulled = false; g.add(b);
  // shafts of light from above
  const ray = new T.InstancedMesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;varying float i,d;void main(){u=uv;i=instanceMatrix[3].z;vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float t;varying vec2 u;varying float i,d;void main(){float a=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x)*u.y*(.55+.45*sin(t*.6+i));gl_FragColor=vec4(.55,.9,1.,1.)*a*.26*smoothstep(4.,16.,d)*smoothstep(110.,50.,d);}' }), RAYS); ray.frustumCulled = false; for (let i = 0; i < RAYS; i++) put(ray, i, (i % 2 ? 1 : -1) * (3 + r() * 15), -.5, 40 + i * 132 / RAYS, [2.5 + r() * 3, 17.5, 1], 0, 0, .28); ray.renderOrder = 3; g.add(ray);
  return { update(t) {
    ray.material.uniforms.t.value = t;
    F.forEach(([j, x, y, z, s], i) => { const [e, d, h, c, size] = S[j], a = t * .35 * (j % 2 ? 1 : -1) + j * 2, X = e * (HALF + d) + Math.cos(a) * 3.4, Z = c + Math.sin(a) * 9, da = j % 2 ? 1 : -1; put(f, i, X + x * size, h + y * size + Math.sin(t * 1.3 + i) * .12, Z + z * size, s * size, Math.atan2(-Math.sin(a) * 3.4 * da, Math.cos(a) * 9 * da) + Math.sin(t * 9 + i * 2) * .16); }); f.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 3; i++) { const e = i % 2 ? -1 : 1, z = 50 + i * 32 + (t * 1.1) % 26; put(tu, i, e * (HALF + 2.6 + i), 3.2 + i * .8 + Math.sin(t * .8 + i) * .3, z, 1.25, Math.sin(t * .4 + i) * .25, Math.sin(t * 1.6 + i) * .12, Math.sin(t * 1.6 + i) * .1); } tu.instanceMatrix.needsUpdate = true;
    B.forEach(([x, z, y, s, v], i) => { const h = (y + t * v) % SURFACE; put(b, i, x + Math.sin(t * 2 + i) * .12, h, z, s * (.7 + h * .05)); }); b.instanceMatrix.needsUpdate = true;
  } };
}

// ---- the face of the sea, seen from above on the way down and from below on the way through
function seaFace() {
  const m = new T.Mesh(new T.PlaneGeometry(1300, 1300).rotateX(-Math.PI / 2), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: { value: 0 }, fog: { value: new T.Color() }, far: { value: 300 } }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform float t,far;uniform vec3 fog;varying vec3 w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=w.xz;float d=length(w-cameraPosition),a=n(p*.11+t*.12),b=n(p*.42+a*2.4-t*.25),c=n(p*vec2(.9,1.5)+b*2.+t*.4);float net=1.-smoothstep(.0,.13,abs(b-.5))*1.;vec3 k;float f;
if(cameraPosition.y>w.y){k=mix(vec3(.01,.18,.42),vec3(.03,.42,.62),a);k=mix(k,vec3(.75,.95,1.),.65*smoothstep(.72,.8,c)*smoothstep(170.,30.,d));f=smoothstep(60.,far,d);}
else{float s=smoothstep(46.,0.,length(p-cameraPosition.xz-vec2(5.,26.)));k=mix(vec3(.10,.50,.74),vec3(.62,.95,1.),.30*a+.55*net*(.4+.6*c)+.75*s*s);f=0.;vec3 q=normalize(w-cameraPosition);k=mix(mix(fog,vec3(.30,.80,.95),smoothstep(.03,.30,q.y)),k,1.-smoothstep(30.,150.,d)*.8);k=mix(fog,k,smoothstep(.02,.16,q.y));}
gl_FragColor=vec4(mix(k,fog,f),1.);
#include <colorspace_fragment>
}` })); m.frustumCulled = false; m.visible = false; return m;
}
// a skin of running stripes: the twister, the water column of the whale
const streaky = (body, extra = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, o: { value: 1 }, ...extra }, vertexShader: `uniform float t;varying vec2 u;varying float y,d;void main(){u=uv;vec3 p=position;y=p.y;${body}vec4 q=modelViewMatrix*vec4(p,1.);d=-q.z;gl_Position=projectionMatrix*q;}`, fragmentShader: '' });
function twister() {
  const H = 62, R = y => .7 + 1.5 * (y / H) + 10 * (y / H) ** 2.6 + .9 * Math.exp(-y * 1.4), skin = k => { const q = new T.CylinderGeometry(1, 1, 1, 28, 40, true), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const y = H * (P.getY(i) + .5) ** 1.5, e = R(y) * k; P.setXYZ(i, P.getX(i) * e, y, P.getZ(i) * e); } return q; }, g = new T.Group();
  const bend = 'p.x+=sin(p.y*.16-t*2.2)*min(1.6,p.y*.07);p.z+=cos(p.y*.13-t*1.9)*min(1.2,p.y*.05);', skins = [1, .72].map((k, j) => { const m = streaky(bend); m.fragmentShader = `uniform float t,o;varying vec2 u;varying float y,d;void main(){float a=u.x*6.28318,s=sin(a*2.+y*1.1-t*${j ? 13 : 9}.)*.5+.5,q=sin(a*5.-y*.6-t*${j ? 9 : 15}.)*.5+.5,l=s*.6+q*.4;vec3 c=mix(vec3(.30,.40,.54),vec3(1.),smoothstep(.35,.8,l));float al=(.26+.52*smoothstep(.4,.85,l))*o*smoothstep(1.,4.5,d);gl_FragColor=vec4(c,al);
#include <colorspace_fragment>
}`; const w = new T.Mesh(skin(k), m); w.frustumCulled = false; w.renderOrder = 8 + j; g.add(w); return m; });
  const n = 34, cols = ['#ffffff', '#ff5a5f', '#ffd23f', '#5fbf4a', '#4aa8ff', '#ff8fd0'], bits = new T.InstancedMesh(new T.BoxGeometry(.3, .05, .2), new T.MeshLambertMaterial(), n), golf = new T.InstancedMesh(new T.SphereGeometry(.12, 10, 8), new T.MeshLambertMaterial({ emissive: '#444' }), 14); for (let i = 0; i < n; i++) bits.setColorAt(i, C.set(cols[i % 6])); for (const m of [bits, golf]) { m.frustumCulled = false; g.add(m); }
  const pig = makeAnimal('pig', .42), st = { pos: [0, 0, 0], vel: [0, 0, 0], q: { T: [0, 0, -1], U: [0, 1, 0], R: [-1, 0, 0] }, dir: 1 }, ph = new T.Group(); ph.add(pig); g.add(ph);
  return { g, update(t, up, o) { for (const m of skins) { m.uniforms.t.value = t; m.uniforms.o.value = o; } // up: how high the ball is in it
    const spot = (i, m, q, s) => { const y = Math.max(.3, up - 3 + ((i * 7.31 + t * 2.2) % 11)), a = t * (3.4 + i % 3 * .5) + i * 2.4, rr = Math.min(2.3, R(y)) + .5 + i % 4 * .2; put(m, i, Math.cos(a) * rr, y, Math.sin(a) * rr, s * Math.min(1, o * 2), a * 2, t * 5 + i, i); }; for (let i = 0; i < n; i++) spot(i, bits, 0, 1); for (let i = 0; i < 14; i++) { const y = Math.max(.3, up - 2 + ((i * 3.7 + t * 1.6) % 8)), a = t * 3 + i * 1.7; put(golf, i, Math.cos(a) * (2 + i % 3 * .4), y, Math.sin(a) * (2 + i % 3 * .4), Math.min(1, o * 2)); } bits.instanceMatrix.needsUpdate = golf.instanceMatrix.needsUpdate = true;
    ph.visible = o > .3; updateAnimal(pig, st, t, false); const a = t * 2.3; ph.position.set(Math.cos(a) * 2.6, up + 1.9 + Math.sin(t * 1.4) * .5, .9 + Math.abs(Math.sin(a)) * 2); ph.rotation.set(t * 1.7, -a, t); } };
}
function pool() { // the hole in the clouds with the rainbow over it
  const g = new T.Group(), w = new T.Mesh(new T.CircleGeometry(2.35, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),s=sin(a*3.+r*9.+t*3.)*.5+.5,q=sin(r*20.-t*6.)*.5+.5;vec3 c=mix(vec3(.01,.16,.42),vec3(.05,.55,.85),r);c=mix(c,vec3(.8,.97,1.),.55*smoothstep(.72,.95,s*.6+q*.4)*smoothstep(.1,.6,r));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); w.position.y = .035; w.renderOrder = 2; g.add(w);
  const c = cloudy(16); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; put(c, i, Math.cos(a) * 2.75, .02, Math.sin(a) * 2.75, [.42, .5 + i % 3 * .07, .42], -a + 1.57); } g.add(c);
  ['#ff4b4b', '#ff9a2e', '#ffe03a', '#4fd06a', '#3fa4ff', '#5a63f0', '#a45af0'].forEach((q, i) => { const m = new T.Mesh(new T.TorusGeometry(5.6 - i * .22, .115, 8, 48, Math.PI), new T.MeshBasicMaterial({ color: q, transparent: true, opacity: .92 })); m.position.set(0, -.5, 2.9); g.add(m); });
  const e = cloudy(4); [[-5, .1], [5, .1], [-4.4, -.3], [4.4, -.3]].forEach(([x, y], i) => put(e, i, x, y - .3, 2.8 + i % 3 * .3, .85, i)); g.add(e);
  return { g, update(t) { w.material.uniforms.t.value = t; } };
}
export const WHALE = 1.4; // size; the ball comes down on its back
function whale() {
  const g = new T.Group(), b = plain(model('whale'), true); b.position.z = -.35 * WHALE; b.scale.setScalar(WHALE); g.add(b); const n = 12, B = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: .6, depthWrite: false }), n); B.frustumCulled = false; g.add(B);
  return { g, b, B, top: 1.86 * WHALE, update(t, hit) { const k = hit < 1 ? Math.exp(-hit * 6) * Math.sin(hit * 20) : 0; b.scale.set(WHALE * (1 + .1 * k), WHALE * (1 - .16 * k), WHALE); b.rotation.z = Math.sin(t * 1.1) * .03; for (let i = 0; i < n; i++) { const h = (i / n + t * .35) % 1; put(B, i, Math.sin(i * 5 + t * 2) * .3 * h, 1.86 * WHALE + h * 6, .1 + Math.cos(i * 3) * .3 * h, (.07 + i % 3 * .04) * (hit < 9 ? 0 : 1)); } B.instanceMatrix.needsUpdate = true; } };
}
export function makeWays(scene, splash) {
  const face = seaFace(), tw = twister(), po = pool(), wh = whale(), W = { twister: tw, dive: po, whale: wh }; for (const k in W) { W[k].g.visible = false; scene.add(W[k].g); } scene.add(face);
  // the water under the ball that the whale blows up
  const cm = streaky('p.xz*=1.+.12*sin(p.y*26.-t*14.);'); cm.fragmentShader = 'uniform float t,o;varying vec2 u;varying float y,d;void main(){float s=sin(u.x*37.7+sin(u.y*14.-t*16.))*.5+.5,q=sin(u.y*46.-t*34.+u.x*12.)*.5+.5;vec3 c=mix(vec3(.45,.82,1.),vec3(1.),s*.6+q*.5);gl_FragColor=vec4(c,o*(.55+.4*s));\n#include <colorspace_fragment>\n}'; const cg = new T.CylinderGeometry(.5, .34, 1, 18, 30, true); cg.translate(0, .5, 0); const col = new T.Mesh(cg, cm); col.frustumCulled = false; col.renderOrder = 8; col.visible = false; scene.add(col); const foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshLambertMaterial({ color: '#fff', emissive: '#7f9aa8' }), 12); foam.frustumCulled = false; foam.visible = false; scene.add(foam);
  // rushing lines that show how fast it goes up or down
  const ln = 46, line = new T.InstancedMesh(new T.BoxGeometry(.022, 1, .022), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6, depthWrite: false }), ln), LP = Array.from({ length: ln }, (_, i) => [(i * 2.399) % 6.283, 2.2 + (i * .618 % 1) * 5, (i * .377 % 1) * 24]); line.frustumCulled = false; line.visible = false; scene.add(line);
  // the whale jumps out of the evening sea once more
  const leap = plain(model('whale'), true); leap.scale.setScalar(1.7); leap.visible = false; scene.add(leap); let lt = -1, lz = 0, wasA = 0, mt = 0;
  return { tops: { twister: .05, dive: .05, whale: wh.top }, all: [...Object.values(W).map(q => q.g), face, col, foam, line, leap],
    clear() { lt = -1; leap.visible = false; },
    jump(z) { lt = 0; lz = z; },
    // gate: the next way (places.js); alt: height of its foot; w: the state of the journey (road.js); y: height of the ball in the picture
    update(t, dt, gate, alt, w, z, y, hit, missed) {
      const ride = w.pad; for (const k in W) { const q = W[k], on = k === gate.pad && Math.abs(gate.zg - z) < 235 && (!w.crossed || k === 'twister'); q.g.visible = on; if (!on) continue; q.g.position.set(0, alt - w.A, ride === k && k !== 'dive' ? z : gate.zg); }
      if (tw.g.visible) tw.update(t, ride ? w.A - alt + y : 0, ride ? 1 - smooth(.62, .82, w.p) : 1); if (po.g.visible) po.update(t); if (wh.g.visible) { wh.update(t, ride ? hit : 99); mt = missed ? mt + dt : 0; wh.g.position.y += mt * 3 + mt * mt * 9; wh.g.position.z += mt * 34; wh.g.rotation.x = -Math.min(.7, mt * 1.6); } // nobody on its back: it swims away
      const blow = ride === 'whale'; col.visible = foam.visible = blow; if (blow) { const foot = w.crossed ? -1.15 - w.A : alt - w.A + wh.top, o = 1 - smooth(.72, .98, w.p); col.position.set(0, foot, z); col.scale.set(1, Math.max(.05, y - foot), 1); cm.uniforms.t.value = t; cm.uniforms.o.value = o; for (let i = 0; i < 12; i++) { const a = i * 2.4 + t * 5, h = (i / 12 + t * 2.4) % 1; put(foam, i, Math.cos(a) * (.3 + h * .75), y - .12 - h * h * 1.5, z + Math.sin(a) * (.3 + h * .75), (.3 - .2 * h) * o); } foam.instanceMatrix.needsUpdate = true; }
      const vy = dt > 0 ? (w.A - wasA) / dt : 0, rush = ride ? Math.min(1, Math.abs(vy) / 40) : 0; wasA = w.A; line.visible = rush > .1; if (line.visible) { line.material.opacity = .6 * rush; LP.forEach((q, i) => { q[2] = ((q[2] - vy * dt) % 24 + 24) % 24; put(line, i, Math.cos(q[0]) * q[1], q[2] - 9, z + 1.5 + Math.sin(q[0]) * q[1], [1, .6 + 3 * rush, 1]); }); line.instanceMatrix.needsUpdate = true; }
      face.visible = w.surf !== null; if (face.visible) { face.position.set(0, w.surf - w.A, z); face.material.uniforms.t.value = t; }
      if (lt < 0) leap.visible = false; else { const v = 14, gr = 12.5, f = q => -1.15 - w.A - 2.6 + v * q - gr * q * q / 2, was = f(lt); lt += dt; const h = f(lt), T1 = 2 * v / gr; leap.visible = lt < T1; leap.position.set(-10.5, h, lz + lt * 4.5); leap.rotation.set(-Math.atan2(v - gr * lt, 6), .35, 0); const sea = -1.15 - w.A; if ((was < sea) !== (h < sea)) splash(-10.5, sea, lz + lt * 4.5); if (lt > T1) lt = -1; }
    }, fog(c) { face.material.uniforms.fog.value.copy(c); } };
}
// what the two friends get on the way: a balloon and wings in the sky, an air bubble each under the sea
export function makeGear(scene) {
  const b = plain(model('balloon', '#ff5a5f')), W = [-1, 1].map(() => { const g = new T.Group(), L = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a5560' }); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.SphereGeometry(1, 14, 10), L); m.scale.set(.42 - i * .05, .05, .13); m.position.set(.36 - i * .03, -.01 * i, -.17 * i + .1); m.rotation.y = .16 * i; g.add(m); } return g; });
  const bub = () => { const m = new T.Mesh(new T.SphereGeometry(1, 32, 22), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v;void main(){float f=pow(1.-abs(dot(n,v)),2.6),s=smoothstep(.975,.99,dot(n,normalize(vec3(-.62,.66,.34))));gl_FragColor=vec4(mix(vec3(.75,.95,1.),vec3(1.),s),min(1.,.05+.8*f+.8*s));\n#include <colorspace_fragment>\n}' })); m.renderOrder = 9; return m; }, B = { chacha: bub(), kkae: bub() }; scene.add(b, ...W, B.chacha, B.kkae); for (const m of [b, ...W, B.chacha, B.kkae]) m.visible = false; let sky = 0, sea = 0, sink = 0;
  return { all: [b, ...W, B.chacha, B.kkae], reset() { sky = sea = sink = 0; }, get lift() { return .3 * sky + .3 * sea; }, get sink() { return sink; }, step(dt, world, falling) { sink += ((falling ? 1.7 : 0) - sink) * (1 - Math.exp(-dt * 5)); const k = 1 - Math.exp(-dt * 7); sky += ((world === 'sky') - sky) * k; sea += ((world === 'deep') - sea) * k; },
    set(who, on, t, x, y, z) { const m = B[who]; m.visible = on && sea > .03; if (m.visible) { m.position.set(x, y + .72, z - .1); m.scale.set(1.18 * sea, 1.12 * sea * (1 + .02 * Math.sin(t * 3)), 1.5 * sea); }
      if (who === 'chacha') { b.visible = on && sky > .03; b.position.set(x, y + 1.3, z + .25); b.scale.setScalar(.52 * sky); b.rotation.set(0, t * .3, Math.sin(t * 1.3) * .05); } else W.forEach((g, i) => { const e = i ? 1 : -1; g.visible = on && sky > .03; g.position.set(x + e * .42, y + .42, z - .15); g.scale.set(e * 1.15 * sky, 1.15 * sky, 1.15 * sky); g.rotation.z = e * (.35 + .4 * Math.sin(t * 9)); }); } };
}
