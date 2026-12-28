// The opening picture: the club's reference illustration, with the two figures standing in it as living pictures.
import * as THREE from '../vendor/three-lite.js';
import { makeCutout, picture } from './cutout.js';
const S = .00218, IW = 1536, IH = 1024, AT = { chacha: 280, kkae: 800 }, FEET = 990;
export class Opening {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(26, 1, .1, 60); const t = picture('clubhouse'); t.premultiplyAlpha = false; t.wrapS = 1002; // mirrored to the sides
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: t } }, depthWrite: false, vertexShader: `varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4((position.x-.5)*${(IW * S).toFixed(4)},(.5-position.y)*${(IH * S).toFixed(4)},0.,1.);}`,
      fragmentShader: 'uniform sampler2D map;varying vec2 vU;void main(){vec2 u=vU;float top=max(0.,-u.y),bot=max(0.,u.y-1.),sd=max(max(-u.x,u.x-1.),0.);float y=clamp(u.y,.004,.996);if(bot>0.)y=max(.8,1.-bot*.6);vec3 c=texture2D(map,vec2(u.x,1.-y),clamp(sd*18.+bot*9.,0.,5.)).rgb;c=mix(c,vec3(.36,.6,.9),0.);if(top>0.){vec3 s=mix(vec3(.45,.69,.94),vec3(.2,.45,.8),clamp(top*1.1,0.,1.));c=mix(texture2D(map,vec2(u.x,.985),clamp(top*60.,0.,7.)).rgb,s,smoothstep(0.,.16,top));}gl_FragColor=vec4(c,1.);}' });
    const g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) > 0 ? 3 : -2, p.getY(i) > 0 ? -3 : 3); const bg = new THREE.Mesh(g, mat); bg.frustumCulled = false; mat.side = THREE.DoubleSide; bg.renderOrder = -1; this.scene.add(bg);
    this.who = {}; for (const w of ['chacha', 'kkae']) { const m = this.who[w] = makeCutout(w, { flat: true }); this.scene.add(m); const o = m.userData.uniforms.uO.value; m.position.set((AT[w] + o.x - IW / 2) * S, (IH / 2 - o.y) * S, .06); m.userData.place([m.position.x, m.position.y, m.position.z], [0, 1, 0]); }
    this.next = 1.5; this.turn = 0;
  }
  // wide: the pair on the left, the card on the right. tall: the pair fills the width, their feet just above the card
  frame(W, H, t, dt, sfx) {
    const asp = W / H, c = this.camera, tan = Math.tan(13 * Math.PI / 180), wide = asp > 1.1; let vh, cx, cy; // view height and centre in picture pixels
    if (wide) { vh = Math.max(1120, 1010 / (asp * .6)); const vw = vh * asp; cx = 755 + vw * .2 - 0; cy = FEET + 26 - vh / 2; if (cx - vw / 2 > 200) cx = 200 + vw / 2; }
    else { const vw = asp < .8 ? 985 : 1250; vh = Math.max(vw / asp, 1500); cx = 757; cy = FEET - vh * (asp < .8 ? .1 : .12); }
    const k = Math.sin(t * .3); c.aspect = asp; c.position.set((cx - IW / 2) * S + k * .05, (IH / 2 - cy) * S, vh * S / 2 / tan); c.lookAt((cx - IW / 2) * S, (IH / 2 - cy) * S, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (t > this.next) { this.next = t + 3.2; const i = this.turn++; if (i % 2) this.who.chacha.userData.pose(['laugh', 'look', 'smirk', 'shh'][(i >> 1) % 4], 2.4, t); else this.who.kkae.userData.pose(['clap', 'thumb', 'jump', 'surprise'][(i >> 1) % 4], 2.4, t); }
    for (const w in this.who) this.who[w].userData.update(t, dt, c, sfx.voiceLevel(w));
  }
  // which figure is under this point of the screen (0..1)?
  hit(x, y) { let best = null; for (const w in this.who) { const m = this.who[w], v = new THREE.Vector3(m.position.x, m.position.y + 1.05, 0).project(this.camera), top = new THREE.Vector3(m.position.x, m.position.y + 2.1, 0).project(this.camera), hy = Math.abs(top.y - v.y), px = x * 2 - 1, py = 1 - y * 2; if (Math.abs(py - v.y) < hy && Math.abs(px - v.x) < hy * .5 / this.camera.aspect) best = w; } return best; }
}
