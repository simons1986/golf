// 차차 and 깨공주 as living pictures: the figures cut out of the reference illustration, standing in the 3D course.
// Every part of a figure is moved by bending the picture (head, breathing, hair, skirt, blinking eyes, talking mouth), so they keep looking exactly like the drawing.
import * as THREE from '../../vendor/three-lite.js';
import { POSE_PICS } from './pose-data.js';
const G = THREE, S = .00218; // metres per picture pixel
// all positions are pixels in public/char/<name>.webp. eye = [x, y, angle, half width, upper lash, lash thickness, lower lid]; mouth = [x, y, half width, slope, curve, chin]
const FIG = {
  chacha: { w: 520, h: 1024, ox: 236, oy: 974, neck: [286, 206], pivot: [268, 236], belt: 480, cx: 235, skirt: 0, dir: 1, top: [226, 30], face: [118, 14, 232],
    eyes: [[205, 158.5, 0, 16, -4, 2, 4.6], [258, 144, -.464, 19, -4.6, 2, 5]], mouth: [257, 200.5, 29, -13.75, -5.75, 40], open: 13, lip: '#5c1f1c' },
  kkae: { w: 440, h: 1024, ox: 172, oy: 976, neck: [222, 168], pivot: [170, 196], belt: 395, cx: 165, hair: [1, 222, 60, 212, 296, 185, 250, 372, 420], skirt: 1, dir: 1, top: [168, 16], face: [62, 4, 196],
    eyes: [[141, 109.5, -.17, 11.5, -4.4, 3, 3.6], [184, 97, -.377, 16.5, -4.4, 3.4, 2.8]], mouth: [167, 134.3, 15.5, -5, .2, 30], open: 9, lip: '#6b1a1f' },
};
// the other poses, cut from the pose sheets, brought to the size of the main picture (tools/cut-poses.py)
for (const w in FIG) { FIG[w].pics = { idle: FIG[w] }; for (const n in POSE_PICS[w]) FIG[w].pics[n] = { skirt: FIG[w].skirt, open: FIG[w].open, lip: FIG[w].lip, ...POSE_PICS[w][n] }; }
// name tag on the shirt, per picture: [x, y, angle, width]
const TAG = {chacha: {idle: [301, 338, 0.1, 108], shh: [280, 352, -0.22, 104], look: [303, 344, -0.22, 104], shrug: [426, 336, 0.07, 108], giggle: [261, 300, 0.03, 104], laugh: [340, 359, -0.3, 104]}, kkae: {idle: [233, 260, 0.06, 100], clap: [165, 259, 0.03, 78], thumb: [248, 257, 0.1, 100], pump: [259, 270, 0.12, 100], gasp: [197, 285, 0.02, 74], jump: [388, 305, 0.12, 100]}}, NAME = { chacha: ['차차', '#14233f', '#d3a02c'], kkae: ['깨공주', '#c2185b', '#ff8fb8'] }, tags = {};
function tagTex(who) {
  if (tags[who]) return tags[who]; const [name, ink, rim] = NAME[who], c = document.createElement('canvas'); c.width = 320; c.height = 136; const q = c.getContext('2d'), box = (x, y, w, h, r) => { q.beginPath(); q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); q.closePath(); q.fill(); };
  q.shadowColor = '#0008'; q.shadowBlur = 8; q.shadowOffsetY = 4; q.fillStyle = rim; box(8, 6, 304, 118, 26); q.shadowColor = 'transparent'; q.fillStyle = '#fffdf8'; box(17, 15, 286, 100, 19);
  let px = 104; const font = () => { q.font = '900 ' + px + 'px "Pretendard Variable",Pretendard,"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; }; font(); while (q.measureText(name).width > 266 && px > 40) { px -= 2; font(); }
  q.fillStyle = ink; q.textAlign = 'center'; const m = q.measureText(name); q.fillText(name, 160, 65 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const t = new G.CanvasTexture(c); t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = G.LinearMipmapLinearFilter; t.anisotropy = 4; return tags[who] = t;
}
const file = (who, pic) => pic === 'idle' ? who : who + '_' + pic;
export const loadPoses = () => { for (const w in FIG) for (const n in FIG[w].pics) picture(file(w, n)); (async () => { for (const n of SOLID) { solid(n); await coming[n]; } })(); }; // shapes one after another, the two everyday ones first
const tex = {}, loader = {}; // shared for the whole game: loaded once, never disposed with a hole
export function picture(name) {
  if (tex[name]) return tex[name]; const t = tex[name] = new G.Texture(); t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = G.LinearMipmapLinearFilter; t.magFilter = G.LinearFilter; t.anisotropy = 4;
  const im = new Image(); im.decoding = 'async'; loader[name] = new Promise(ok => { im.onload = () => { t.image = im; t.needsUpdate = true; t.userData = { ready: true }; ok(im); }; im.onerror = () => ok(null); }); im.src = '../char/' + name + '.webp'; return t;
}
export const pictureReady = name => (picture(name), loader[name]);
// the face of a character for the speech card
export function faceImage(who, pose) { let pic = POSES[who][pose]?.pic || 'idle', im = picture(file(who, pic)).image; if (!im) { pic = 'idle'; im = picture(who).image; } if (!im) return null; const [x, y, s] = FIG[who].pics[pic].face, c = document.createElement('canvas'); c.width = c.height = 192; const q = c.getContext('2d'); q.fillStyle = who === 'kkae' ? '#f3c9d3' : '#bfe3d2'; q.fillRect(0, 0, 192, 192); q.drawImage(im, x, y, s, s, 0, 0, 192, 192); return c.toDataURL('image/png'); }

const VERT = `
uniform vec2 uSize,uO,uPivot,uNeck,uSc;uniform vec2 uHR,uHX;uniform vec4 uHY;uniform float uT,uHead,uNod,uBr,uLean,uHair,uHairA,uSkirt,uBelt,uCx,uSp;varying vec2 vP;
void main(){vec2 p=position.xy*uSize;vP=p;vec2 q=p;
float hd=1.-smoothstep(uNeck.y,uNeck.x,p.y);float hx=0.;
if(uHair!=0.){float bx=mix(uHX.x,uHX.y,smoothstep(uHY.x,uHY.y,p.y));hx=smoothstep(-14.,34.,(p.x-bx)*uHair)*(1.-smoothstep(uHY.z,uHY.w,p.y));float ds=length(p-uHR);float k=hx*pow(clamp((ds-50.)/270.,0.,1.2),1.25);
q.x+=k*uHairA*(15.*sin(uT*1.9-ds*.011)+7.*sin(uT*3.1-ds*.02));q.y+=k*uHairA*6.*sin(uT*2.3-ds*.014+1.);hd=max(hd,hx*(1.-smoothstep(uHY.z-145.,uHY.z+25.,p.y)));}
float a=uHead*hd,c=cos(a),s=sin(a);vec2 r=q-uPivot;q=uPivot+vec2(c*r.x-s*r.y,s*r.x+c*r.y);q.y+=uNod*hd;q.x+=uNod*.25*hd;
float up=1.-smoothstep(uBelt-150.,uBelt+10.,p.y);float ch=smoothstep(uBelt+20.,uBelt-90.,p.y)*smoothstep(uNeck.y,uNeck.x+40.,p.y);
q.y-=uBr*3.2*up;q.x+=(p.x-uCx)*uBr*.011*ch;
if(uSkirt>0.){float k=smoothstep(uBelt+5.,uBelt+165.,p.y)*(1.-smoothstep(uBelt+177.,uBelt+245.,p.y));q.x+=k*uSkirt*6.*sin(uT*2.4+p.x*.012);q.y-=k*uSkirt*2.*sin(uT*2.4+p.x*.03);}
vec2 w=vec2(q.x-uO.x,uO.y-q.y);w.x+=uLean*w.y;w*=uSc;w.x*=uSp;
gl_Position=projectionMatrix*modelViewMatrix*vec4(w*${S.toFixed(5)},0.,1.);}`;
const FRAG = `
uniform sampler2D map;uniform vec2 uSize;uniform vec4 uE1,uE2,uM;uniform vec3 uF1,uF2,uM2,uTint,uLip;uniform float uBlink,uWink,uWide,uOpen,uFade,uSp;uniform sampler2D uTag;uniform vec4 uTg;uniform vec3 uRim;varying vec2 vP;
vec2 tg(vec2 d){float c=cos(uTg.z),s=sin(uTg.z);vec2 l=vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/uTg.w;return vec2(l.x*(uSp<0.?-1.:1.),-l.y/.425);}
vec2 lid(vec2 p,vec4 e,vec3 f,float o){vec2 d=p-e.xy;float c=cos(e.z),s=sin(e.z);vec2 l=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);float u=l.x/e.w;if(abs(u)>=1.)return p;float k=1.-u*u,L=f.x*k,top=L-9.*sqrt(k),dn=(f.z-f.x-f.y*.4)*k*o,v=l.y;
if(v>top&&v<L+dn+f.y){v=v<L+dn?top+(v-top)*(L-top)/(L+dn-top):v-dn;l.y=v;return e.xy+vec2(c*l.x-s*l.y,s*l.x+c*l.y);}return p;}
void main(){vec2 p=vP;vec3 ink=vec3(0.);float in1=0.;
{float u=(p.x-uM.x)/uM.z;if(abs(u)<1.6){float u1=clamp(u,-1.,1.),y=uM.y+uM.w*u1+uM2.x*u1*u1,o=uOpen*sqrt(max(0.,1.-u*u)),oo=uOpen*exp(-u*u*.9),v=p.y-y;
if(v>0.&&v<uM2.y+20.){if(v<o){float e=min(v,o-v);in1=smoothstep(0.,1.2,e);ink=uLip*(.55+.45*smoothstep(0.,o,v));float th=1.-smoothstep(uOpen*.26,uOpen*.26+1.,v);ink=mix(ink,vec3(.97,.95,.92),th*step(3.,uOpen)*smoothstep(1.,.72,abs(u)));ink=mix(ink,vec3(.82,.36,.36),smoothstep(o*.62,o*.8,v)*step(5.,uOpen));p.y-=v;}
else{float q=mix(o,oo,smoothstep(0.,8.,v-o));p.y-=q*(1.-smoothstep(uM2.y*.35,uM2.y+18.,v));}}}}
p=lid(p,uE1,uF1,max(uBlink,uWink));p=lid(p,uE2,uF2,uBlink);
vec2 iv=vec2(1.,-1.)/uSize;vec4 t=textureGrad(map,vec2(p.x,uSize.y-p.y)/uSize,dFdx(vP)*iv,dFdy(vP)*iv);t.rgb=mix(t.rgb,ink*t.a,in1);
vec2 g=tg(vP-uTg.xy)+.5,gx=tg(dFdx(vP)),gy=tg(dFdy(vP));if(g.x>0.&&g.x<1.&&g.y>0.&&g.y<1.){vec4 b=textureGrad(uTag,g,gx,gy);t=b+t*(1.-b.a);}t*=uFade;if(t.a<.02)discard;
if(uRim.z>0.){vec2 o=uRim.xy/uSize,u=vec2(p.x,uSize.y-p.y)/uSize;vec2 gx2=dFdx(vP)*iv,gy2=dFdy(vP)*iv;float e=1.-.5*(textureGrad(map,u+o*7.,gx2,gy2).a+textureGrad(map,u+o*15.,gx2,gy2).a);float d=1.-.5*(textureGrad(map,u-o*10.,gx2,gy2).a+textureGrad(map,u-o*26.,gx2,gy2).a),y=p.y/uSize.y;vec3 c=t.rgb/max(t.a,.01);c=c*mix(vec3(1.06,1.04,.98),vec3(.86,.93,.90),smoothstep(.35,1.,y));c*=1.-.16*d*vec3(1.,.85,.6);c+=vec3(1.,.86,.52)*e*uRim.z;t.rgb=min(c,vec3(1.))*t.a;}gl_FragColor=vec4(t.rgb*uTint,t.a);}`;

// ---- solid figures: real shapes made from the same pictures (tools/char3d). The side the picture shows is painted with the picture itself, so face, blinking and talking stay as drawn; the rest has its own colours.
const SOLID = new Set([...Object.keys(FIG), ...Object.keys(FIG).flatMap(w => Object.keys(FIG[w].pics).map(n => file(w, n)))]), solids = {}, tries = {}, coming = {}, NAT = { chacha: -.3, kkae: -.25 };
export const setSolids = l => { for (const n of l) SOLID.add(n); };
const again = name => { tries[name] = (tries[name] || 0) + 1; if (tries[name] < 4) setTimeout(() => { delete solids[name]; }, 6000 * tries[name]); }; // a lost connection: the flat picture stays and the shape is asked for again later
function solid(name) {
  if (name in solids || !SOLID.has(name)) return solids[name] || null; solids[name] = null;
  coming[name] = fetch('../char/3d/' + name + '.bin').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (!b) return again(name); const h = new Uint32Array(b, 0, 2), nv = h[0], nt = h[1], g = new G.BufferGeometry(); let o = 8; const p = new Int16Array(b, o, nv * 3), pos = new Float32Array(nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = p[i] / 12000; o += nv * 6; const n8 = new Int8Array(b, o, nv * 3), nor = new Float32Array(nv * 3); for (let i = 0; i < nor.length; i++) nor[i] = n8[i] / 127; o += nv * 3; const c = new Uint8Array(b, o, nv * 4), ci = new Float32Array(nv * 4); for (let i = 0; i < ci.length; i++) ci[i] = c[i] / 255; o += nv * 4; o += o & 1; const idx = new Uint16Array(b, o, nt * 3);
    g.setAttribute('position', new G.BufferAttribute(pos, 3)); g.setAttribute('normal', new G.BufferAttribute(nor, 3)); g.setAttribute('fill', new G.BufferAttribute(ci, 4)); g.setIndex(new G.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.3; g.userData.shared = true; solids[name] = g; }).catch(() => again(name)); return null;
}
const VERT3 = VERT.replace('varying vec2 vP;', 'uniform float uYaw;attribute vec4 fill;varying vec2 vP;varying vec3 vN,vV;varying vec4 vC;').replace('vec2 p=position.xy*uSize;', `vec2 p=vec2(position.x/${S.toFixed(5)}+uO.x,uO.y-position.y/${S.toFixed(5)});float z=position.z/${S.toFixed(5)};vec3 nn=normal;vC=fill;`)
  .replace('float a=uHead*hd', 'float yw=uYaw*hd,yc=cos(yw),ys=sin(yw);{float rx=q.x-uPivot.x;q.x=uPivot.x+rx*yc+z*ys;z=-rx*ys+z*yc;nn.xz=vec2(nn.x*yc+nn.z*ys,-nn.x*ys+nn.z*yc);}float a=uHead*hd')
  .replace(/gl_Position=[^;]*;}$/, `vec4 wp=modelMatrix*vec4(w*${S.toFixed(5)},z*uSc.x*${S.toFixed(5)},1.);vN=normalize(mat3(modelMatrix)*nn);vV=cameraPosition-wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`);
const FRAG3 = 'varying vec3 vN,vV;varying vec4 vC;uniform vec3 uSun,uSky,uKey;\n' + FRAG.slice(0, FRAG.indexOf('t*=uFade;')) + `vec3 pc=t.rgb/max(t.a,.02),c=mix(vC.rgb,pc,vC.a*smoothstep(.55,.95,t.a));
vec3 N=normalize(vN),V=normalize(vV);float l=dot(N,uSun),d=smoothstep(-.35,.85,l),up=.5+.5*N.y;c*=mix(uSky*mix(.80,1.04,up),uKey,d);float r=pow(1.-max(0.,dot(N,V)),3.);c+=uKey*vec3(1.,.88,.62)*r*.42*smoothstep(-.2,.7,l);c+=vec3(.55,.72,.95)*r*.10;gl_FragColor=vec4(min(c,vec3(1.))*uTint,1.);}`;

// ---- what each reaction looks like. hop = height (m) / rate, wig = side to side lean, hs = head shake (size, speed), nod, sq = squash, eye = shut | wide | wink, m = mouth, e = emoji beside the head
// pic = which picture; pic2 = the picture between two jumps
const POSES = {
  chacha: {
    idle: {}, back: { lean: -.03, head: -.04 }, talk: { nodA: 2.5, m: .8 }, lean: { lean: .03, head: .05, m: .8 },
    shh: { pic: 'shh', nodA: 3, nodF: 5, wig: .012, wigF: 3 }, look: { pic: 'look', hs: [.05, 3.2], wig: .02, wigF: 3.2 }, shrug: { pic: 'shrug', nodA: 3, nodF: 4.5, sq: .01, sqF: 5, m: .9 },
    point: { pic: 'laugh', sq: .02, sqF: 12 }, pointcup: { pic: 'laugh', sq: .025, sqF: 12, e: '⛳' }, doubt: { pic: 'shh', nodA: 3, nodF: 5 }, ob: { pic: 'look', hs: [.05, 3.2], wig: .02, wigF: 3.2 },
    shake: { pic: 'shrug', hs: [.075, 7], m: .6 }, smirk: { pic: 'giggle', sq: .014, sqF: 16, wig: .008, wigF: 16 }, laugh: { pic: 'laugh', sq: .028, sqF: 13 },
    sitlaugh: { pic: 'laugh', sq: .05, sqF: 13, wig: .05, wigF: 5, low: .06 }, tears: { pic: 'laugh', sq: .03, sqF: 14, wig: .02, wigF: 7, e: '😂' }, pound: { pic: 'laugh', sq: .08, sqF: 9, wig: .05, wigF: 9, low: .08, e: '💥' },
    watch: { pic: 'shrug', nodA: 2, nodF: 4, m: .8, e: '⌚' }, wave: { pic: 'shrug', wig: .045, wigF: 5, m: .8, e: '👋' }, clap: { pic: 'giggle', nodA: 4, nodF: 5, e: '👏' },
  },
  kkae: {
    idle: {}, nod: { nodA: 5, nodF: 7, m: .6 }, clap: { pic: 'clap', sq: .018, sqF: 11, nodA: 2.5, nodF: 11, m: .8 }, thumb: { pic: 'thumb', sq: .014, sqF: 5, wig: .012, wigF: 5 }, surprise: { pic: 'gasp', once: .14, sq: .006, sqF: 14 },
    cheer: { pic: 'pump', hop: .1, wig: .025, wigF: 5.6 }, jump: { pic: 'jump', pic2: 'pump', hop: .34 }, dance: { pic: 'pump', pic2: 'clap', hop: .12, wig: .08, wigF: 7, e: '🎶' }, crown: { pic: 'thumb', nodA: 4, nodF: 2.4, wig: .03, e: '👑', onHead: 1 }, burst: { pic: 'jump', pic2: 'pump', hop: .42, wig: .05, spin1: 1 },
  },
};
const emo = {}; function emoji(ch) { if (emo[ch]) return emo[ch]; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.font = '92px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, 64, 70); const t = new G.CanvasTexture(c); t.colorSpace = G.SRGBColorSpace; return emo[ch] = t; }
let blob = null; function blobTex() { if (blob) return blob; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return blob = new G.CanvasTexture(c); }

// o.flat: shown on the opening picture (no stand, no turning, positions in picture pixels). level() = loudness of the voice 0..1
export function makeCutout(who, o = {}) {
  const f = FIG[who], P = POSES[who], root = new G.Group(), fig = new G.Group(); root.add(fig);
  const u = { map: { value: picture(who) }, uSize: { value: new G.Vector2(f.w, f.h) }, uO: { value: new G.Vector2(f.ox, f.oy) }, uPivot: { value: new G.Vector2(...f.pivot) }, uNeck: { value: new G.Vector2(...f.neck) }, uSc: { value: new G.Vector2(1, 1) }, uT: { value: 0 }, uHead: { value: 0 }, uNod: { value: 0 }, uBr: { value: 0 }, uLean: { value: 0 }, uHair: { value: 0 }, uHR: { value: new G.Vector2() }, uHX: { value: new G.Vector2() }, uHY: { value: vec4([0, 1, 2, 3]) }, uHairA: { value: 1 }, uSkirt: { value: f.skirt }, uBelt: { value: f.belt }, uCx: { value: f.cx }, uSp: { value: 1 },
    uE1: { value: vec4(f.eyes[0]) }, uE2: { value: vec4(f.eyes[1]) }, uF1: { value: new G.Vector3(...f.eyes[0].slice(4)) }, uF2: { value: new G.Vector3(...f.eyes[1].slice(4)) }, uM: { value: vec4(f.mouth) }, uM2: { value: new G.Vector3(f.mouth[4], f.mouth[5], 0) }, uTint: { value: new G.Color(1, 1, 1) }, uLip: { value: rgb(f.lip) }, uBlink: { value: 0 }, uWink: { value: 0 }, uWide: { value: 0 }, uOpen: { value: 0 }, uFade: { value: 1 }, uRim: { value: new G.Vector3() }, uTag: { value: tagTex(who) }, uTg: { value: vec4(TAG[who].idle) } };
  const geo = new G.PlaneGeometry(1, 1, 26, 52), pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setXY(i, pa.getX(i) + .5, .5 - pa.getY(i));
  const mat = new G.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true, side: G.DoubleSide, depthWrite: true }), card = new G.Mesh(geo, mat); card.frustumCulled = false; card.renderOrder = 2; fig.add(card);
  Object.assign(u, { uYaw: { value: 0 }, uSun: { value: new G.Vector3(.5, .7, .4).normalize() }, uSky: { value: new G.Color(.80, .87, 1) }, uKey: { value: new G.Color(1.13, 1.09, 1.0) } }); let body = null; // the solid figure, shown as soon as its shape has arrived
  const useSolid = () => { const g = o.flat ? null : solid(file(who, pic)); if (g && !body) { body = new G.Mesh(g, new G.ShaderMaterial({ uniforms: u, vertexShader: VERT3, fragmentShader: FRAG3, side: G.DoubleSide })); body.castShadow = true; body.customDepthMaterial = new G.ShaderMaterial({ uniforms: u, vertexShader: VERT3, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: G.DoubleSide }); fig.add(body); } if (body) { body.visible = !!g; if (g) body.geometry = g; } card.visible = !g; return !!g; };
  const spr = new G.Sprite(new G.SpriteMaterial({ map: emoji('✨'), transparent: true, depthWrite: false })); spr.visible = false; spr.renderOrder = 3; fig.add(spr);
  const sh = new G.Mesh(new G.PlaneGeometry(1.15, .62), new G.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .012; sh.renderOrder = 1; const shG = new G.Group(); shG.add(sh); root.add(shG); if (o.flat) shG.visible = false;
  const stand = new G.Group(); root.add(stand); if (!o.flat) { stand.add(new G.Mesh(new G.CylinderGeometry(.6, .54, .1, 28), new G.MeshLambertMaterial({ color: '#58a85c' }))); stand.children[0].position.y = -.055; const rim = new G.Mesh(new G.TorusGeometry(.6, .02, 6, 36), new G.MeshLambertMaterial({ color: '#d9a93a', emissive: '#5c4310' })); rim.rotation.x = Math.PI / 2; rim.position.y = -.012; stand.add(rim); stand.traverse(m => { m.receiveShadow = true; }); }
  const st = { pose: 'idle', until: 0, t0: 0, talk: 0, pop: 0, flip: 1, flipT: 1, blinkAt: 1 + Math.random() * 3, U: new G.Vector3(0, 1, 0), look: new G.Vector3(), hop: 0, now: 0 };
  // change to another picture of the same figure
  let pic = 'idle'; const show = n => {
    if (n === pic) return; const q = f.pics[n]; if (!q || !picture(file(who, n)).image) return; pic = n; st.snap = 1; st.flip = Math.sign(st.flip || 1) * Math.max(.5, Math.abs(st.flip));
    u.map.value = picture(file(who, n)); u.uSize.value.set(q.w, q.h); u.uO.value.set(q.ox, q.oy); u.uPivot.value.set(...q.pivot); u.uNeck.value.set(...q.neck); u.uBelt.value = q.belt; u.uCx.value = q.cx; hairOf(q); u.uTg.value.copy(vec4(TAG[who][n]));
    const e = q.eyes || [[-99, -99, 0, 1, 0, 0, 0], [-99, -99, 0, 1, 0, 0, 0]], m = q.mouth || [-999, 0, 1, 0, 0, 1]; u.uE1.value.copy(vec4(e[0])); u.uE2.value.copy(vec4(e[1])); u.uF1.value.set(...e[0].slice(4)); u.uF2.value.set(...e[1].slice(4)); u.uM.value.copy(vec4(m)); u.uM2.value.set(m[4], m[5], 0);
  };
  const hairOf = q => { const h = q.hair; u.uHair.value = h ? h[0] : 0; if (!h) return; u.uHR.value.set(h[1], h[2]); u.uHX.value.set(h[3], h[4]); u.uHY.value.copy(vec4(h.slice(5))); }; hairOf(f);
  const v = { head: 0, nod: 0, lean: 0, zoom: 0, low: 0, open: 0, shut: 0, wink: 0, hairA: 1 }, _c = new G.Vector3(), _r = new G.Vector3(), _f = new G.Vector3(), _u = new G.Vector3(), _m = new G.Matrix4();
  root.userData = {
    height: 2.12, uniforms: u, get pic() { return pic; }, get poseName() { return st.pose; }, get spot() { return 'stand'; },
    get look() { return st.pose === 'pointcup' ? 'cup' : st.pose === 'ob' ? (st.now - st.t0 < .9 ? 'far' : 'player') : ''; },
    pose(name, sec = 2.6, t = st.now) { const n = P[name] ? name : 'idle'; st.pose = n; st.t0 = t; st.until = t + sec; st.talk = t + Math.min(sec, 2); const e = P[n].e; spr.visible = false; if (e) { spr.material.map = emoji(e); spr.material.needsUpdate = true; st.e = e; } else st.e = null; },
    say(sec = 1) { st.talk = Math.max(st.talk, st.now + sec); },
    place(pos, U) { root.position.set(pos[0], pos[1], pos[2]); st.U.set(U[0], U[1], U[2]).normalize(); st.pop = 1; },
    face(p) { st.look.set(p[0], p[1], p[2]); }, sunAt(d) { st.sun = new G.Vector3(...d).normalize(); }, tint(c) { u.uTint.value.set(c); u.uTint.value.convertLinearToSRGB?.(); },
    dispose() { },
    // film look: light from the sun of the scene on the edges, a grassy mound instead of the disc, a real shadow
    film(sun, mound) {
      st.sun = new G.Vector3(...sun).normalize(); for (const c of [...stand.children]) { stand.remove(c); c.geometry.dispose(); c.material.dispose(); } stand.add(mound);
      const g = new G.PlaneGeometry(1, 1); g.translate(.5, .5, 0); const m = new G.Mesh(g, new G.MeshLambertMaterial({ map: u.map.value, alphaTest: .4, side: G.DoubleSide, colorWrite: false, depthWrite: false })); m.castShadow = true; m.frustumCulled = false; m.rotation.y = Math.atan2(st.sun.x, st.sun.z); st.shade = m; const h = new G.Group(); h.add(m); root.add(h); st.shadeG = h;
    },
    update(t, dt, camera, level = 0) {
      st.now = t; if (t > st.until && st.pose !== 'idle') { st.pose = 'idle'; st.e = null; } const p = P[st.pose], a = 1 - Math.exp(-dt * 9), el = t - st.t0, e = (k, x, q = a) => { v[k] += (x - v[k]) * q; return v[k]; };
      if (st.shade) { const q = f.pics[pic], m = st.shade, k = S * (u.uSp.value < 0 ? -1 : 1); if (m.material.map !== u.map.value) m.material.map = u.map.value; m.scale.set(q.w * k, q.h * S, 1); const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y); m.position.set(-q.ox * k * c, (q.oy - q.h) * S + fig.position.y, q.ox * k * s);
        if (camera) { _c.copy(camera.position).sub(root.position); const L = Math.hypot(_c.x, _c.z) || 1, rx = _c.z / L, rz = -_c.x / L; u.uRim.value.set((st.sun.x * rx + st.sun.z * rz) * (u.uSp.value < 0 ? -1 : 1), -.75, .5).x *= 1.1; const l = Math.hypot(u.uRim.value.x, .75); u.uRim.value.x /= l; u.uRim.value.y = -.75 / l; } }
      if (camera && !o.flat) { // stand upright on the local ground and turn like a card towards the camera, leaning back a little when it looks from above
        _c.copy(camera.position).sub(root.position); const D = _c.length() || 1; _c.multiplyScalar(1 / D); const sn = Math.max(-1, Math.min(1, _c.dot(st.U))), pitch = Math.asin(sn) * .55; _f.copy(_c).addScaledVector(st.U, -sn); if (_f.lengthSq() < 1e-5) _f.set(0, 0, 1); _f.normalize();
        _r.crossVectors(st.U, _f).normalize(); _m.makeBasis(_r, st.U, _f); shG.quaternion.setFromRotationMatrix(_m); stand.quaternion.copy(shG.quaternion); _u.copy(st.U).multiplyScalar(Math.cos(pitch)).addScaledVector(_f, -Math.sin(pitch)); _f.multiplyScalar(Math.cos(pitch)).addScaledVector(st.U, Math.sin(pitch)); _m.makeBasis(_r, _u, _f); fig.quaternion.setFromRotationMatrix(_m);
        const side = st.look.clone().sub(root.position).dot(_r); if (side > .8) st.flipT = -1; else if (side < -.8) st.flipT = 1; // both look to the left in the picture: mirror them when the ball is on the other side
      }
      st.flip += (st.flipT - st.flip) * (1 - Math.exp(-dt * 8)); show(p.pic2 && Math.abs(Math.sin(t * 5.6)) < .28 ? p.pic2 : p.pic || 'idle'); let sp = (Math.abs(st.flip) < .06 ? .06 : st.flip) * (o.flat ? 1 : f.pics[pic].dir);
      if (p.spin1) { const q = Math.min(1, el / (.55 * p.spin1)); sp *= Math.cos((1 - Math.pow(1 - q, 2)) * Math.PI * 2 * p.spin1); } if (p.flip) sp *= Math.cos(Math.max(-.0, Math.sin(t * 3.5)) * Math.PI); if (Math.abs(sp) < .04) sp = .04; const is3 = useSolid(); if (st.shade) st.shade.visible = !is3; sh.material.opacity = is3 ? .5 : 1; u.uSp.value = is3 ? 1 : sp;
      if (is3 && camera) { // a solid figure turns its body to what it looks at, never further than its face can be seen
        _c.copy(camera.position).sub(root.position); _f.copy(_c).addScaledVector(st.U, -_c.dot(st.U)); if (_f.lengthSq() < 1e-4) _f.set(1, 0, 0).addScaledVector(st.U, -st.U.x); if (_f.lengthSq() < 1e-4) _f.set(0, 0, 1); _f.normalize(); _r.crossVectors(st.U, _f).normalize(); _u.copy(st.look).sub(root.position); const lookAt = Math.max(-.85, Math.min(.85, Math.atan2(_u.dot(_r), _u.dot(_f)))), nat = NAT[file(who, pic)] || 0, busy = st.pose !== 'idle' || t < st.talk; let a3 = lookAt * (busy ? .35 : .8) - nat * .6 + .1 * Math.sin(t * .55 + (who === 'kkae' ? 2 : 0)); if (p.spin1) { const q = Math.min(1, el / (.55 * p.spin1)); a3 += (1 - Math.pow(1 - q, 2)) * Math.PI * 2 * p.spin1; st.yaw = a3; } else st.yaw = st.yaw === undefined || Math.abs(st.yaw - a3) > 4 ? a3 : st.yaw + (a3 - st.yaw) * (1 - Math.exp(-dt * 5));
        const ca = Math.cos(st.yaw), sa = Math.sin(st.yaw), fx = _f.clone().multiplyScalar(ca).addScaledVector(_r, sa), rx = _r.clone().multiplyScalar(ca).addScaledVector(_f, -sa); _m.makeBasis(rx, st.U, fx); fig.quaternion.setFromRotationMatrix(_m); u.uYaw.value = (lookAt - nat * .4) * .3 + .1 * Math.sin(t * .8); if (st.sun) u.uSun.value.copy(st.sun);
      }
      const idle = st.pose === 'idle' ? 1 : .35, talking = t < st.talk;
      let head = (p.head || 0) + idle * (.028 * Math.sin(t * .8) + .014 * Math.sin(t * 1.9)), nod = (p.nod || 0) + idle * 1.4 * Math.sin(t * 1.25); if (p.hs) head += p.hs[0] * Math.sin(t * p.hs[1]); if (p.nodA) nod += p.nodA * Math.sin(t * (p.nodF || 6)); if (talking) { nod += 1.2 * Math.sin(t * 11); head += .012 * Math.sin(t * 6.3); }
      u.uHead.value = e('head', head, 1 - Math.exp(-dt * 14)); u.uNod.value = e('nod', nod, 1 - Math.exp(-dt * 16)); u.uBr.value = .5 + .5 * Math.sin(t * 1.9 + (who === 'kkae' ? 1 : 0));
      u.uLean.value = e('lean', (p.lean || 0) + (p.wig ? p.wig * Math.sin(t * (p.wigF || 4)) : .008 * Math.sin(t * .9)), 1 - Math.exp(-dt * 14));
      let hop = 0, sq = 1; if (p.hop) { const q = Math.abs(Math.sin(t * 5.6)); hop = q * p.hop; sq += (q - .35) * .07 * Math.min(1, p.hop * 5); } if (p.once && el < .5) { const q = Math.sin(el / .5 * Math.PI); hop = q * p.once; sq += q * .05; } if (p.sq) sq += p.sq * Math.sin(t * p.sqF);
      if (st.pop > 0) { st.pop = Math.max(0, st.pop - dt * 2.4); const q = 1 - st.pop; sq *= q < .5 ? .15 + 1.95 * q : 1 + .125 * Math.sin((q - .5) * 4 * Math.PI) * (1 - q) * 2; }
      if (st.snap > 0) { sq *= 1 - .1 * Math.sin(st.snap * Math.PI); st.snap = Math.max(0, st.snap - dt * 6); }
      const z = 1 + e('zoom', p.zoom || 0) - e('low', p.low || 0); u.uSc.value.set(z * (1 + (1 - sq) * .7), z * sq); fig.position.copy(o.flat ? _u.set(0, 1, 0) : st.U).multiplyScalar(o.flat ? hop * .35 : hop); sh.scale.setScalar(1 - Math.min(.5, hop)); if (!body?.visible) sh.scale.x *= Math.max(.35, Math.abs(sp));
      u.uT.value = t; u.uHairA.value = e('hairA', p.hop || p.wig ? 1.9 : 1, 1 - Math.exp(-dt * 3));
      if (t > st.blinkAt) { if (t > st.blinkAt + .16) st.blinkAt = t + 1.6 + Math.random() * 3.4; } const bl = t > st.blinkAt ? Math.sin(Math.min(1, (t - st.blinkAt) / .16) * Math.PI) : 0;
      u.uBlink.value = Math.min(1, Math.max(bl, e('shut', p.eye === 'shut' ? 1 : 0, 1 - Math.exp(-dt * 18)))); u.uWink.value = e('wink', p.eye === 'wink' && el > .25 && el < 1.5 ? 1 : 0, 1 - Math.exp(-dt * 22));
      const chat = talking ? (p.m ?? .8) * (.25 + .75 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 4.1 + 1))) : 0, yawn = p.yawn && el > 1.2 && el < 2.6 ? Math.sin((el - 1.2) / 1.4 * Math.PI) * 1.3 : 0, held = p.eye === 'shut' || p.hop > .3 ? .45 : 0;
      u.uOpen.value = f.open * e('open', Math.max(level * 1.5, chat, yawn, held), 1 - Math.exp(-dt * 26)); if (u.uOpen.value < .35) u.uOpen.value = 0;
      if (st.e && t < st.until) { const q = Math.min(1, el / .22), k = (q < 1 ? q * (1.6 - .6 * q) : 1) * (st.until - t < .25 ? (st.until - t) / .25 : 1), s = Math.sign(sp) || 1; spr.visible = true; if (p.onHead) spr.position.set((f.pics[pic].top[0] - f.pics[pic].ox) * S * s + v.head * .9, (f.pics[pic].oy - f.pics[pic].top[1]) * S + .12, .03); else spr.position.set(-s * (who === 'kkae' ? .42 : .56), 1.86 + .05 * Math.sin(t * 5), .03); spr.scale.setScalar(.42 * Math.max(.01, k)); spr.material.rotation = p.onHead ? 0 : .16 * Math.sin(t * 7); } else spr.visible = false;
    },
  };
  return root;
}
function vec4(a) { const c = [a[0], a[1], a[2], a[3]]; return new Vec4(c); }
// (Vector4 is not in the trimmed three build: the renderer only needs these members)
class Vec4 { constructor(c) { [this.x, this.y, this.z, this.w] = c; this.isVector4 = true; } clone() { return new Vec4([this.x, this.y, this.z, this.w]); } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; this.w = v.w; return this; } }
function rgb(h) { const n = parseInt(h.slice(1), 16); return new G.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }
