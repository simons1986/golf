// See-through: when a part of the course, the ground or a tree stands between the camera and the ball, the part around the ball turns
// half transparent (a fine dot pattern, so nothing has to be sorted). Only things above the surface the ball lies on are affected.
import * as THREE from '../vendor/three-lite.js';
const U = { uXb: { value: new THREE.Vector3() }, uXu: { value: new THREE.Vector3(0, 1, 0) }, uXs: { value: 0 } };
const VERT = `#include <project_vertex>
#ifdef XRAY
vec4 xw=vec4(transformed,1.);
#ifdef USE_INSTANCING
xw=instanceMatrix*xw;
#endif
vXw=(modelMatrix*xw).xyz;
#endif`;
const FRAG = `#include <clipping_planes_fragment>
#ifdef XRAY
{vec3 r=uXb-cameraPosition;float L=length(r);r/=L;vec3 q=vXw-cameraPosition;float a=dot(q,r),lat=length(q-r*a)*L/max(a,.2),h=dot(vXw-uXb,uXu);
float f=uXs*(1.-smoothstep(1.7,3.1,lat))*smoothstep(.5,.9,h)*step(a,L-.25);vec2 g=floor(gl_FragCoord.xy),g2=floor(g*.5);
float d=fract(g2.x*.5+g2.y*g2.y*.75)*.25+fract(g.x*.5+g.y*g.y*.75);if(f*.72>d+.03)discard;}
#endif`;
export class Xray {
  constructor() { this.mats = []; this.on = false; this.k = 0; this.hold = 0; }
  // groups whose materials may fade; the shader variant is compiled up front so that switching it on does not stall
  attach(groups, warm) {
    const set = new Set(); for (const g of groups) g?.traverse(o => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!m.isShaderMaterial && !m.isPointsMaterial && !m.isSpriteMaterial) set.add(m); });
    this.mats = [...set]; this.on = false; this.k = 0; this.hold = 0; U.uXs.value = 0;
    for (const m of this.mats) m.onBeforeCompile = s => { m.userData.film?.(s); Object.assign(s.uniforms, U); s.vertexShader = '#ifdef XRAY\nvarying vec3 vXw;\n#endif\n' + s.vertexShader.replace('#include <project_vertex>', VERT); s.fragmentShader = '#ifdef XRAY\nvarying vec3 vXw;uniform vec3 uXb,uXu;uniform float uXs;\n#endif\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', FRAG); };
    this.set(true); warm?.(); this.set(false);
  }
  set(on) { this.on = on; for (const m of this.mats) { m.defines = m.defines || {}; if (on) m.defines.XRAY = 1; else delete m.defines.XRAY; m.needsUpdate = true; } }
  update(dt, blocked, ball, up) {
    this.hold = blocked ? .3 : Math.max(0, this.hold - dt); const to = this.hold > 0 ? 1 : 0; this.k += (to - this.k) * (1 - Math.exp(-dt * 11)); if (this.k < .02 && !to) this.k = 0;
    if (this.k > 0 !== this.on) this.set(this.k > 0); U.uXs.value = this.k; U.uXb.value.set(ball[0], ball[1], ball[2]); U.uXu.value.set(up[0], up[1], up[2]);
  }
}
// is anything of the course, the ground or a tree between the camera c and the ball b?
export function blocked(course, c, b, U, height, trees) {
  const tr = course.track, P = tr.P, N = tr.U, R = tr.R, T = tr.T, d = [b[0] - c.x, b[1] - c.y, b[2] - c.z], L = Math.hypot(...d);
  const free = (x, y, z) => (x - b[0]) * U[0] + (y - b[1]) * U[1] + (z - b[2]) * U[2] < .6; // level with the ball: not something that hides it
  for (let i = 0; i < tr.n; i++) {
    if (!tr.segOK[i]) continue; const k = i * 3, ax = c.x - P[k], ay = c.y - P[k + 1], az = c.z - P[k + 2], w = tr.W[i];
    const try1 = (nx, ny, nz, off, wall) => { const da = ax * nx + ay * ny + az * nz - off, dn = d[0] * nx + d[1] * ny + d[2] * nz; if (Math.abs(dn) < 1e-6) return false; const t = -da / dn; if (t <= 0 || t >= 1) return false; const x = ax + d[0] * t, y = ay + d[1] * t, z = az + d[2] * t;
      if (Math.abs(x * T[k] + y * T[k + 1] + z * T[k + 2]) > .16) return false; if (wall) { const h = x * N[k] + y * N[k + 1] + z * N[k + 2]; if (h > wall || h < -.5) return false; } else if (Math.abs(x * R[k] + y * R[k + 1] + z * R[k + 2]) > w + .2) return false; return !free(x + P[k], y + P[k + 1], z + P[k + 2]); };
    if (try1(N[k], N[k + 1], N[k + 2], 0, 0)) return true; if (tr.WL[i] > 0 && try1(R[k], R[k + 1], R[k + 2], -w, tr.WL[i])) return true; if (tr.WR[i] > 0 && try1(R[k], R[k + 1], R[k + 2], w, tr.WR[i])) return true;
  }
  if (height) for (let s = .06; s < .96; s += .06) { const x = c.x + d[0] * s, y = c.y + d[1] * s, z = c.z + d[2] * s; if (height(x, z) > y && !free(x, y, z)) return true; }
  if (trees) for (const q of trees) { const t = ((q[0] - c.x) * d[0] + (q[2] - c.z) * d[2]) / (d[0] * d[0] + d[2] * d[2] || 1); if (t <= .03 || t >= .97) continue; const x = c.x + d[0] * t, y = c.y + d[1] * t, z = c.z + d[2] * t; if (Math.hypot(x - q[0], z - q[2]) < q[3] && y > q[1] - .3 && y < q[1] + q[4] && !free(x, y, z)) return true; }
  return false;
}
