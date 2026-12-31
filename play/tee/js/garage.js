/* 늦었다! 티오프 - 탈것 여덟 가지. 자동차 셋은 real.js(그림 도면을 깎은 차), 나머지 다섯은 vehicles.js(코덱스). 앞은 +z, 왼쪽이 +x, 단위는 미터 */
import * as T from '../../vendor/three-lite.js';
import { VEHICLES } from './vehicles.js';
export const label = (text, bg, fg, w = 512, h = 160, font = .62) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${h * font}px Jua,"Malgun Gothic",sans-serif`; g.fillText(text, w / 2, h * .54, w * .92); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .3 }); };
/* 운전 자세: 0 앉음, 1 손잡이 잡고 섬, 2 두 팔 벌림. 지붕 덮인 해치백과 트럭은 안이 안 보인다 */
export const POSE = { sport: 0, tiller: 0, golf: 0, kick: 1, yogurt: 1, wheel: 2 };
const K = { compact: 1.14, sport: 1.14, truck: 1.02, tiller: 1.14, kick: 1.2, yogurt: 1.22, golf: 1.18, wheel: 1.22 };
/* 우리나라는 운전석이 왼쪽이다: 코덱스가 오른쪽에 만든 골프카트는 거울처럼 뒤집는다 */
const FLIP = { golf: 1 };
/* 돌려주는 것: g 모습, bag 골프백 자리 [x,y,z,돌림,크기], jet 불꽃 [[x..], y, z], seat 운전자 자리, seats 친구 자리(없으면 지붕으로 솟는다), own 각자 하나씩 타고 따라온다, live 움직임, rear 번호판 */
export async function build(id, real) {
  let o; if (id === 'compact') { const c = await real.car('hatch'); o = { g: c.g, live: (t, k, v, s) => c.roll(v, s), bag: [0, 1.6, -.25, .45, .82], jet: [[-.5, .5], .3, -2.02], rear: null }; }
  else if (id === 'sport') { const c = await real.car('roadster'); o = { g: c.g, live: (t, k, v, s) => c.roll(v, s), seat: [.36, .06, -.42], bag: [0, 1.02, -1.45, .06, .72], jet: [[-.6, .6], .36, -2.2], rear: null, seats: [[-.38, .3, -.42], [.5, .55, -1.15], [-.5, .55, -1.15], [0, .72, -1.3]] }; }
  else if (id === 'truck') { const c = await real.car('pickup'); o = { g: c.g, live: (t, k, v, s) => c.roll(v, s), bag: [0, 1.5, -2.02, 0, .72], jet: [[-.62, .62], .62, -2.5], rear: null, seats: [[-.52, 1.38, -.95], [.52, 1.38, -.95], [-.52, 1.38, -1.5], [.52, 1.38, -1.5]] }; }
  else { o = VEHICLES[id](); o.rear = null; o.g.traverse(m => { if (m.isMesh && !m.material.transparent) { const c = m.material; m.material = new T.MeshLambertMaterial({ vertexColors: true, color: '#d8d8d8', side: c.side }); } }); }
  if (FLIP[id]) { const g = new T.Group(); o.g.scale.x = -1; g.add(o.g); o.g = g; o.seat[0] *= -1; o.bag[0] *= -1; for (const s of o.seats) s[0] *= -1; }
  if (id === 'yogurt') { const m = label('시원한 요구르트', '#fff3d6', '#e2553d', 640, 240, .3); for (const s of [1, -1]) { const q = new T.Mesh(new T.PlaneGeometry(.95, .34), m); q.position.set(s * .452, 1, .22); q.rotation.y = s * Math.PI / 2; o.g.add(q); } }
  const k = K[id], sc = a => a.map(v => v * k); o.g.scale.multiplyScalar(k); o.k = k; o.pose = POSE[id]; o.bag = [...sc(o.bag.slice(0, 3)), o.bag[3], o.bag[4] * k]; o.jet = [sc(o.jet[0]), o.jet[1] * k, o.jet[2] * k]; if (o.seats?.length) o.seats = o.seats.map(sc); else o.seats = null; return o;
}
/* 각자 하나씩 타고 따라오는 작은 탈것 */
export const mini = kind => { const g = VEHICLES[kind]().g; g.scale.setScalar(1.05); return g; };
