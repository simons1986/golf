// GOLF ADVENTURE — 3D mini golf. Rules unchanged from the 2D version:
// 18 holes / 6 worlds, per-hole time limit (game ends on timeout), rank = holes cleared then fewest strokes.
import * as THREE from '../vendor/three-lite.js';
import { WORLDS } from './courses.js';
import { ROUNDS, ALL_HOLES, buildHole, limitOf, parOf } from './rounds.js';
import { addHole, noteLine, bookHTML, bookSum, momentOf, bestMoment, nextGoal } from './book.js';
import { bestOf, statsOf, addRound, setRank, better } from './records.js';
import { survey, cityThemeKey, buildCityGround, buildCitySky, buildCityDecor, lampLight } from './city-scenery.js';
import { cityExtras, buildCityZones, CITY_ZONES, makeMover, updateMover, shopsReady } from './city-props.js';
import { Ambience } from './ambience.js';
import { makeSim, launch, step, restoreSafe, animalState, spinnerAngle, BALL, DT, MAX_POWER, LIP_ZONE, ZONES, GAD_HOLD, previewPath, flatRoll, rollSpeed } from './physics.js';
import { SURF_IDS } from './track.js';
import { THEMES, buildRibbon, buildBoostPads, buildGround, buildSky, buildDecor, buildAmbient, buildProps, buildHazards } from './scenery.js';
import { filmStand, filmSky, filmGround, filmDecor, filmTick, filmSun, FILM } from './film.js';
import { startFilmUi, filmHud } from './film-ui.js';
import { film, filmTheme } from './scenery.js';
import { makeAnimal, updateAnimal, hurtAnimal, makeBall, spinBall, makeTrail, makeAim, makeBumperMesh, makeSpinnerMesh, makeBursts, makeCharge } from './actors.js';
import { aimDirection, powerToSpeed } from './aim.js';
import { Sfx } from './sfx.js';
import { BandPlayer } from './band.js';
import { openShare } from './share.js';
import { makeTour } from './tour.js';
import { makeCutout, faceImage, pictureReady, loadPoses } from './cutout.js';
import { Opening } from './opening.js';
import { stickCard, longCard, openStick, stickOpen, stickMine, stickTop } from './stick.js';
import { allClips, clipFor, Cast, overKey, celebration } from './npc.js';
import { Celebration, LEVELS } from './celebrate.js';
import { makeGadget, GADGET_INFO } from './gadgets.js';
import { Xray, blocked } from './xray.js';

const $ = id => document.getElementById(id); if (film) startFilmUi();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const V3 = THREE.Vector3, VIS = 1.5; // visual ball scale (physics radius unchanged)
const canvas = $('course'), stage = $('stage');
const sfx = new Sfx(), band = new BandPlayer(sfx), amb = new Ambience(sfx); window.GolfBand = band;

// ---------------------------------------------------------------- renderer
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); }
catch (e) { renderer = null; }
const coarse = matchMedia('(pointer:coarse)').matches;
let quality = coarse ? 'mid' : 'high';
try { const q = localStorage.getItem('golfAdvQuality'); if (['low', 'mid', 'high'].includes(q)) quality = q; } catch { }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .15, 700);
const hemi = new THREE.HemisphereLight('#ffffff', '#445566', .9), sun = new THREE.DirectionalLight('#ffffff', 1.5);
scene.add(hemi, sun, sun.target);
let W = 400, H = 560;
function applyQuality() {
  if (!renderer) return;
  const dpr = devicePixelRatio || 1;
  renderer.setPixelRatio(quality === 'high' ? Math.min(dpr, 2) : quality === 'mid' ? Math.min(dpr, 1.5) : 1);
  renderer.shadowMap.enabled = quality !== 'low';
  sun.castShadow = quality !== 'low'; const m = quality === 'high' ? 1024 : 512; sun.shadow.mapSize.set(m, m);
  const c = sun.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 80; c.updateProjectionMatrix(); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m2 => m2.needsUpdate = true); });
  if ($('qualitySelect')) $('qualitySelect').value = quality;
  band.setLite(coarse || quality === 'low');
  resize();
}
// The bars of a phone browser slide in and out under the finger and change the window height all the time.
// The course keeps the height it had at the first touch; only turning the phone (a new width) measures again.
let lockW = 0, touched = false, freeTill = 0;
function lockHeight() {
  if (coarse && touched && innerWidth === lockW && performance.now() > freeTill) return;
  if (innerHeight < 120) return; lockW = innerWidth; document.documentElement.style.setProperty('--oh', innerHeight + 'px'); document.documentElement.style.setProperty('--ch', Math.round(innerWidth <= 420 ? clamp(innerHeight * .7, 400, 780) : clamp(innerHeight * .72, 440, 820)) + 'px');
}
lockHeight(); addEventListener('resize', lockHeight);
// full screen on or off (also in the middle of a hole): only the size of the picture changes, never the ball, the strokes or the clock
function onFull() { document.documentElement.classList.toggle('full', coarse && !!window.GolfEntry?.fs.on); freeTill = performance.now() + 1000; lockHeight(); for (const ms of [150, 450, 900]) setTimeout(lockHeight, ms); }
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, onFull);
if (window.GolfEntry?.fs.on) onFull(); window.GolfUnlock = () => sfx.unlock(); addEventListener('pointerdown', () => { touched = true; }, { capture: true, passive: true });
let sizeDirty = false;
function resize() {
  if (!renderer) return; sizeDirty = false;
  const r = canvas.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = W / H < .75 ? 58 : W / H < 1.2 ? 52 : 44; camera.updateProjectionMatrix();
}
// Resizing wipes the picture, so it waits for the next frame, which draws right after it. Doing it here would show an empty canvas.
new ResizeObserver(() => { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > .5 || Math.abs(r.height - H) > .5) sizeDirty = true; }).observe(canvas);

// ---------------------------------------------------------------- game state
let R = ROUNDS.adventure; // the course being played: which holes, in which order. n = position in this round (0 = first hole)
const H_N = () => R.holes.length, holePar = i => parOf(R.holes[i]);
window.GolfPars = Object.fromEntries(Object.values(ROUNDS).map(q => [q.id, q.holes.map(parOf)]));
let n = 0, course = null, sim = null, results = [], remaining = 50, expired = false, modalKind = '', active = false, timing = false;
let tour = null, drag = null, sceneTime = 0, prevTime = 0, acc = 0, lastSec = -1, lastHud = -1, shots = 0, muted = false, localBest = null, introT = -1, sinkT = 0, holeStart = 0;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches; let punch = 0, rush = 0, hitStop = 0; // a full swing, a booster, the short stop of the picture at a hard hit
let shake = 0, sinkFrom = null, charge = null; const bumperPulse = [], animalPulse = [];
let readyRing = null, built = null, ball = null, trail = null, aim = null, bursts = null, ambient = null, props = null, boost = null, hazards = null, sky = null, water = null, themeKey = 'forest';
const gadgetMeshes = [], animalMeshes = [], spinnerMeshes = [], bumperMeshes = [];
try { muted = localStorage.getItem('winterPuttMute') === '1'; localBest = bestOf('adventure'); } catch { }
sfx.muted = muted;
const powerColor = p => new THREE.Color(p < .5 ? '#6dffb0' : '#ffe45e').lerp(new THREE.Color(p < .5 ? '#ffe45e' : '#ff6a4f'), p < .5 ? p * 2 : (p - .5) * 2);
const limit = () => limitOf(R.holes[n]);
const wins = () => results.length;
// score against par (cleared holes only) and the golf name of a hole score
const overPar = () => results.reduce((a, s, i) => a + s - holePar(i), 0);
const fmtPar = d => d === 0 ? 'E' : d > 0 ? '+' + d : String(d);
const scoreName = (s, par) => { const d = s - par; return s === 1 ? '홀인원' : d <= -4 ? '콘도르' : d === -3 ? '알바트로스' : d === -2 ? '이글' : d === -1 ? '버디' : d === 0 ? '파' : d === 1 ? '보기' : d === 2 ? '더블 보기' : d === 3 ? '트리플 보기' : '+' + d; };
const ANIMAL_SAY = { raccoon: '끼끼끼!', cat: '야옹!', duck: '꽥꽥!', penguin: '꾸액!', rabbit: '뿅!', alien: '삐리릭!', dog: '멍멍!', frog: '개굴!', bear: '으르렁!', polar: '크앙!', pig: '꿀꿀!', fox: '캥캥!', sheep: '메에~', chick: '삐약!', seal: '어웅!',
  car: '빵빵!', bus: '빠앙~!', truck: '빠앙!', bike: '삐비빅!', train: '뿌우우!', tiller: '탈탈탈!', cart: '비켜유~!', person: '어이쿠!', pigeon: '구구구!', gull: '끼룩!' }, CITY_WHO = { car: '자동차와', bus: '버스와', truck: '트럭과', bike: '배달 오토바이와', train: '열차와', tiller: '경운기와', cart: '손수레와', person: '지나가던 사람과', pigeon: '비둘기와', gull: '갈매기와' };
const ZONE_SAY = { sand: ['벙커! 모래에 공이 잡힙니다. 세게 쳐서 탈출하세요.', ['#f0dca0', '#e2c987', '#fff3cf']], mud: ['진흙탕! 공이 푹 빠져 느려집니다.', ['#6b4a2f', '#8a6240', '#4e351f']], snow: ['눈밭! 깊은 눈에 공이 느려집니다.', ['#ffffff', '#dcecff', '#f4faff']], slick: ['미끄러운 구간! 공이 잘 멈추지 않습니다.', ['#d8f6ff', '#ffffff']], wind: ['바람 구간! 공이 바람에 밀립니다.', ['#ffffff', '#e6f7ff']], conveyor: ['컨베이어 벨트! 공이 벨트 방향으로 밀립니다.', ['#ffd21f', '#9aa3b5']] };
const HAZ_COL = { water: ['#8fdcff', '#ffffff', '#4fb4f0'], lava: ['#ff7a1a', '#ffd23f', '#ff3b1a'], icehole: ['#e8fbff', '#8fdcff', '#ffffff'], ob: ['#ffffff', '#ff5a5a'] };
const total = () => results.reduce((a, b) => a + b, 0) + (sim && sim.phase === 'sunk' ? 0 : shots);

// camera rig state
// user-controlled viewpoint offsets (targets + smoothed values); they reset when a shot is taken
let lastShot = null, decor = null, ground = null; const xray = new Xray();
// 차차 and 깨공주: spectators beside the course. playTime = seconds of play this round; the rest is what they react to.
let chacha = null, kkae = null, playTime = 0, idleT = 0, holePens = 0, shotFrom = 0, nearSaid = false, rollSaid = false, time10Said = false, ending = false, recordSaid = false, cine = null;
let shot = { cup0: 0, hits: 0, pen: false, gadget: false, secret: false }; // the shot being played: distance to the hole at the start, things it touched
let openView = null; const TINT = { snow: '#f3f7ff', space: '#d9d2ff', village: '#fff6e8', city_night: '#dcdcff', cityf_night: '#dfe0ff', cityf_autumn: '#fff4e0', city_lakenight: '#dadfff', city_neon: '#e2d8ff', city_dusk: '#ffeade', city_evening: '#ffe6da', city_sunset: '#ffe4cc', city_golden: '#fff1d6' };
let zones2 = null, superT = 0, screenHit = false; // city: boosters and ramps, afterimage of the super booster, the golf screen
const portraits = {}, npcOf = who => who === 'kkae' ? kkae : chacha, NPC_NAME = { chacha: '차차', kkae: '깨공주' };
const cast = new Cast((who, text, pose, snd, key, num, tag) => {
  const g = npcOf(who); if (!g || !g.visible) return; g.userData.pose(pose, cine ? 7 : 3, sceneTime); sfx.npcSay(who, key, num, snd, clipFor(who, key, tag));
  const p = g.position, U = sim.U, h = g.userData.height; speak([p.x + U[0] * h, p.y + U[1] * h, p.z + U[2] * h], text, who === 'kkae' ? 'cha kk' : 'cha', cine ? 4200 : 3000);
}, (who, key, tag, pose) => { const g = npcOf(who); if (!g || !g.visible) return; g.userData.pose(pose || 'idle', 1.5, sceneTime); sfx.clip(who, clipFor(who, key, tag)); });
try { cast.setMode('chacha', localStorage.getItem('golfAdvChacha') || 'normal'); cast.setMode('kkae', localStorage.getItem('golfAdvKkae') || 'normal'); } catch { }
const cel = new Celebration(stage);
const VOL_KEYS = ['music', 'fx', 'chacha', 'kkae'];
try { const v = JSON.parse(localStorage.getItem('golfAdvVols') || '{}'); for (const k of VOL_KEYS) if (Number.isFinite(v[k])) sfx.setVolume(k, v[k]); } catch { }
const view = { yaw: 0, scout: 0, zoom: 1, sYaw: 0, sScout: 0, sZoom: 1, mode: false };
const resetView = (hard = false) => { view.yaw = view.scout = 0; view.zoom = 1; if (hard) { view.sYaw = view.sScout = 0; view.sZoom = 1; } };
const rig = { yaw: 0, pos: new V3(0, 8, -8), look: new V3(0, 0, 4), fov: 52, init: false };
const _a = {}, _b = {};
function chordYaw(s) {
  const tr = course.track, a = tr.frameAt(s, _a).P, b = tr.frameAt(Math.min(course.length - .5, s + 9), _b).P;
  const dx = b[0] - a[0], dz = b[2] - a[2];
  if (dx * dx + dz * dz < .04) { const T = _a.T; return Math.atan2(T[0], T[2]); }
  return Math.atan2(dx, dz);
}
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// Which way to look while aiming: along the course, turning to the cup over the last metres, and back at the cup once the ball has gone past it.
const beyondCup = () => !!sim && (sim.s ?? 0) > course.cup.s + .25;
function aimYaw() {
  const s = clamp(sim.s ?? 0, 0, course.length), path = chordYaw(s), dx = course.cup.pos[0] - sim.p[0], dz = course.cup.pos[2] - sim.p[2]; if (Math.hypot(dx, dz) < .05) return path;
  const k = clamp((8 - (course.cup.s - s)) / 4, 0, 1); return path + angDiff(path, Math.atan2(dx, dz)) * k * k * (3 - 2 * k);
}
function updateCamera(dt, snap = false) {
  if (!course || !renderer) return;
  if (opening) return;
  if (cine && npcOf(cine.who)) { // result scene: a slow move to the character, the hole behind the camera
    const g = npcOf(cine.who), U = course.cup.U, h = g.userData.height, k = 1 - Math.exp(-dt * 5), c = course.cup.pos, dx = c[0] - g.position.x, dz = c[2] - g.position.z, L = Math.hypot(dx, dz) || 1, a = Math.atan2(dx / L, dz / L) + .8 + .1 * Math.sin(sceneTime * .5), r = (W / H < .75 ? 4.3 : 3.9) * (h / 1.9);
    const tx = g.position.x + Math.sin(a) * r, tz = g.position.z + Math.cos(a) * r, ty = g.position.y + h * .78; rig.pos.x = mix(rig.pos.x, tx, k); rig.pos.y = mix(rig.pos.y, ty, k); rig.pos.z = mix(rig.pos.z, tz, k); rig.look.x = mix(rig.look.x, g.position.x, k); rig.look.y = mix(rig.look.y, g.position.y + h * .56, k); rig.look.z = mix(rig.look.z, g.position.z, k);
    camera.up.set(0, 1, 0); camera.position.copy(rig.pos); camera.lookAt(rig.look); if (shake > .002) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; } shake = Math.max(0, shake - dt * .3); camera.updateMatrixWorld(); return;
  }
  const p = sim.p, v = sim.v, sp = Math.hypot(v[0], v[1], v[2]), rolling = sim.phase === 'rolling';
  if (introT >= 0 && !CALM) { // the look around before the first shot (tour.js)
    if (!tour) { const y = aimYaw(), hx = Math.sin(y), hz = Math.cos(y); tour = makeTour(course, { pos: [p[0] - hx * 7.4, p[1] + 6.3, p[2] - hz * 7.4], look: [p[0] + hx * 4.4, p[1] + .3, p[2] + hz * 4.4] }, W / H < .75); }
    const q = tour.at(Math.min(1, introT)); rig.pos.set(...q.pos); rig.look.set(...q.look); rig.yaw = aimYaw(); rig.loopW = 0; rig.init = true; camera.up.set(0, 1, 0); camera.position.copy(rig.pos); camera.lookAt(rig.look);
    const fv = W / H < .75 ? (film ? 63 : 58) : W / H < 1.2 ? 52 : 44; rig.fov = fv; if (Math.abs(camera.fov - fv) > .01) { camera.fov = fv; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); return;
  }
  let focus = p, yawT;
  if (introT >= 0) { // fly-over from the cup back to the tee
    const k = introT, e = k * k * (3 - 2 * k), s = mix(Math.max(6, course.cup.s), 1.3, e), f = course.track.frameAt(s, _a);
    focus = [f.P[0], f.P[1] + .12, f.P[2]]; yawT = chordYaw(Math.max(0, s - 2));
  } else if (!sim.grounded && sp > 3 && rolling) yawT = Math.atan2(v[0], v[2]);
  else if (sim.phase === 'ready') yawT = aimYaw();
  else yawT = shots && shotFrom > course.cup.s - 4 ? rig.aim ?? rig.yaw : chordYaw(clamp(sim.s ?? 0, 0, course.length)); // a shot played near the cup keeps the direction it was aimed in
  const kv = 1 - Math.exp(-dt * 9); view.sYaw += (view.yaw - view.sYaw) * kv; view.sScout += (view.scout - view.sScout) * kv; view.sZoom += (view.zoom - view.sZoom) * kv;
  if (introT < 0 && Math.abs(view.sScout) > .02) { // scouting: look from further along (or behind) the track
    const back = beyondCup(), s0 = clamp((sim.s ?? 0) + (back ? -view.sScout : view.sScout), 0, course.length - .3), f0 = course.track.frameAt(s0, _a);
    focus = [f0.P[0], f0.P[1] + .12, f0.P[2]]; if (!back) yawT = chordYaw(s0);
  }
  if (!rig.init || snap) { rig.yaw = yawT; }
  else rig.yaw += angDiff(rig.yaw, yawT) * (1 - Math.exp(-dt * (introT >= 0 ? 12 : rolling ? 3.2 : 2.6 + 3.4 * clamp(Math.abs(angDiff(rig.yaw, yawT)) / 1.2, 0, 1))));
  rig.turn = Math.abs(angDiff(rig.yaw, yawT));
  const ready = !rolling && introT < 0, fast = clamp((sp - 6) / 14, 0, 1);
  let dist = introT >= 0 ? 9 : ready ? 7.4 : 6.6 + fast * 1.8, height = introT >= 0 ? 6.4 : ready ? 6.3 : 3.5 + (sim.grounded ? 0 : 1.6) + fast * .7, ahead = ready || introT >= 0 ? 4.4 : 4.5 + fast * 3.5;
  if (course.city) { // drone view at the start, a closer look at the green, and more of the ground ahead while the ball is in the air
    if (introT >= 0) { const d = 1 - clamp((introT - .55) / .45, 0, 1); dist += 7 * d; height += 6 * d; ahead += 3 * d; }
    else if (ready) { const k = clamp((6 - toCup()) / 3.5, 0, 1); dist -= 2 * k; height -= 1.9 * k; ahead -= 1.6 * k; }
    else if (!sim.grounded) { height += 1.2; ahead += 2.5; dist += .8; }
  }
  const zm = introT >= 0 ? 1 : view.sZoom, ya = rig.yaw + (introT >= 0 ? 0 : view.sYaw), hx = Math.sin(ya), hz = Math.cos(ya);
  const tx = focus[0] - hx * dist * zm, ty = focus[1] + height * mix(1, zm, .8), tz = focus[2] - hz * dist * zm;
  const lx = focus[0] + hx * ahead, ly = focus[1] + (ready ? .3 : .1) + (rolling && !sim.grounded ? .6 : 0), lz = focus[2] + hz * ahead;
  // loops: when the ball is on a steep/inverted surface, ride the surface (rail camera) instead of chasing in world space
  const sNow = sim.s ?? 0, inZone = course.railZones.some(z => sNow >= z[0] && sNow <= z[1]);
  const wTarget = rolling && introT < 0 && sim.grounded ? (inZone ? 1 : clamp((.72 - sim.U[1]) / .4, 0, 1)) : 0;
  rig.loopW = mix(rig.loopW || 0, wTarget, 1 - Math.exp(-dt * 12)); const lw = rig.loopW;
  let tx2 = tx, ty2 = ty, tz2 = tz, lx2 = lx, ly2 = ly, lz2 = lz, up = [0, 1, 0];
  if (lw > .002) {
    const U = sim.U, T = sim.T;
    tx2 = mix(tx, p[0] - T[0] * 1.7 + U[0] * 2.0, lw); ty2 = mix(ty, p[1] - T[1] * 1.7 + U[1] * 2.0, lw); tz2 = mix(tz, p[2] - T[2] * 1.7 + U[2] * 2.0, lw);
    lx2 = mix(lx, p[0] + T[0] * 1.4 - U[0] * .2, lw); ly2 = mix(ly, p[1] + T[1] * 1.4 - U[1] * .2, lw); lz2 = mix(lz, p[2] + T[2] * 1.4 - U[2] * .2, lw);
    up = [mix(0, U[0], lw), mix(1, U[1], lw), mix(0, U[2], lw)]; const ul = Math.hypot(...up) || 1; up = up.map(x => x / ul);
  }
  const q0 = snap || !rig.init || introT >= 0 ? 1 : 1 - Math.exp(-dt * (rolling ? 6.5 : 3.8)), q = mix(q0, 1, lw);
  rig.pos.x = mix(rig.pos.x, tx2, q); rig.pos.y = mix(rig.pos.y, ty2, q); rig.pos.z = mix(rig.pos.z, tz2, q);
  rig.look.x = mix(rig.look.x, lx2, q); rig.look.y = mix(rig.look.y, ly2, q); rig.look.z = mix(rig.look.z, lz2, q);
  rig.init = true;
  camera.up.set(up[0], up[1], up[2]); camera.position.copy(rig.pos); if (shake > .002) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; camera.position.z += (Math.random() - .5) * shake; } shake = Math.max(0, shake - dt * .3); camera.lookAt(rig.look);
  const baseFov = W / H < .75 ? (film ? 63 : 58) : W / H < 1.2 ? 52 : 44, tf = baseFov + fast * 7 + (course.city ? clamp((sp - 20) / 16, 0, 1) * 9 : 0) + (CALM ? 0 : rush * 6); rig.fov = mix(rig.fov, tf, 1 - Math.exp(-dt * 4)); if (Math.abs(camera.fov - rig.fov) > .01) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
  camera.updateMatrixWorld();
}

// ---------------------------------------------------------------- scene build
function disposeTree(o) {
  o.traverse(c => { if (c.isInstancedMesh) c.dispose(); if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose(); c.customDepthMaterial?.dispose(); if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { if (m.map?.userData?.disposable) m.map.dispose(); m.dispose(); }); });
}
function clearScene() { if (built) { scene.remove(built); disposeTree(built); built = null; } }
// stretches of track where the surface is steep/inverted (loops): the camera rides the surface there and for a few metres after
function computeRailZones(c) {
  if (c.railZones) return;
  const tr = c.track, zones = []; let cur = null;
  for (let i = 0; i < tr.n; i++) {
    const steep = tr.GROUND[i] && tr.U[i * 3 + 1] < .55, s = i * .25;
    if (steep) { if (!cur) { cur = [s - 2.5, s]; zones.push(cur); } cur[1] = s; } else if (cur && s - cur[1] > 3) cur = null;
  }
  for (const z of zones) z[1] += 9;
  c.railZones = zones;
}
function buildScene() {
  clearScene(); computeRailZones(course); const city = !!course.city, sv = city ? survey(course) : null; zones2 = null; superT = 0; screenHit = false;
  themeKey = city ? cityThemeKey(course) : course.world.key; filmTheme(film); const T = THEMES[themeKey], fm = film && themeKey === 'forest', cf = !!T.sky; if (fm || cf) filmSun(T.sunDir);
  built = new THREE.Group(); scene.add(built);
  scene.background = new THREE.Color(T.skyLow); scene.fog = new THREE.Fog(T.fog, T.fogNear, T.fogFar);
  hemi.color.set(T.hemiSky); hemi.groundColor.set(T.hemiGround); hemi.intensity = themeKey === 'space' ? .85 : city ? 1.55 + .75 * Math.min(1, T.lit) : .95;
  sun.color.set(T.sun); sun.intensity = themeKey === 'space' ? 1.1 : city ? (T.lit > .9 ? 1.2 : 2.3) : 1.55; sun.position.set(...T.sunDir.map(x => x * 30)); if (fm || cf) { sun.intensity = T.sunI; hemi.intensity = T.hemiI; }
  sky = city ? buildCitySky(themeKey) : fm ? filmSky() : buildSky(themeKey); built.add(sky);
  const ribbon = buildRibbon(course, themeKey, quality); built.add(ribbon);
  boost = buildBoostPads(course, themeKey); built.add(boost);
  hazards = buildHazards(city ? { ...course, hazards: course.hazards.filter(h => !CITY_ZONES.has(h.kind)) } : course, themeKey); built.add(hazards);
  if (city) { zones2 = buildCityZones(course, themeKey); built.add(zones2); }
  const g = city ? buildCityGround(course, themeKey, quality, sv) : fm ? filmGround(course) : buildGround(course, themeKey, quality); built.add(g.group); water = g.group.userData.water || null;
  decor = city ? buildCityDecor(course, themeKey, g, quality, sv, cityExtras(g, R.holes[n + 1] >= 18 ? buildHole(R.holes[n + 1]).name : '')) : fm ? filmDecor(course, g, quality) : buildDecor(course, themeKey, g, quality); built.add(decor); ground = g.info; if (cf && T.lit > .4) for (const o of [ribbon, decor, g.group]) lampLight(o, decor.userData.lamps, .8 * T.lit);
  gadgetMeshes.length = 0; props = buildProps(course, themeKey, n + 1); built.add(props);
  ambient = buildAmbient(themeKey, quality); built.add(ambient);
  for (const g of course.gadgets) { const m = makeGadget(g); built.add(m); gadgetMeshes.push(m); }
  animalMeshes.length = spinnerMeshes.length = bumperMeshes.length = 0;
  for (const a of course.animals) { const m = a.city ? makeMover(a, decor.userData.mat) : makeAnimal(a.kind, a.r); if (a.city) m.userData.hAt = g.info.height; built.add(m); animalMeshes.push(m); a._st = {}; }
  for (const sp of course.spinners) { const m = makeSpinnerMesh(sp, themeKey), f = course.track.frameAt(sp.s, {}); m.position.set(f.P[0] + f.R[0] * sp.l, f.P[1] + f.R[1] * sp.l, f.P[2] + f.R[2] * sp.l); const bas = new THREE.Matrix4().makeBasis(new V3(...f.R), new V3(...f.U), new V3(...f.T)); m.quaternion.setFromRotationMatrix(bas); built.add(m); spinnerMeshes.push(m); }
  for (const b of course.bumpers) { const m = makeBumperMesh(b, themeKey), f = course.track.frameAt(b.s, {}); m.position.set(f.P[0] + f.R[0] * b.l, f.P[1] + f.R[1] * b.l, f.P[2] + f.R[2] * b.l); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(...f.R), new V3(...f.U), new V3(...f.T))); built.add(m); bumperMeshes.push(m); }
  chacha = makeCutout('chacha'); chacha.visible = cast.on('chacha'); built.add(chacha); kkae = makeCutout('kkae'); kkae.visible = cast.on('kkae'); built.add(kkae); for (const g of [chacha, kkae]) { g.userData.tint(TINT[themeKey] || '#ffffff'); g.userData.sunAt(T.sunDir); if (fm) g.userData.film(T.sunDir, filmStand(g === kkae)); } placeNpcs();
  ball = makeBall(); built.add(ball);
  readyRing = new THREE.Mesh(new THREE.RingGeometry(.3, .38, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide })); readyRing.renderOrder = 4; built.add(readyRing); trail = makeTrail(); built.add(trail); aim = makeAim(); built.add(aim); built.add(aim.userData.path); built.add(aim.userData.stop); charge = makeCharge(); built.add(charge); bursts = makeBursts(); built.add(bursts);
  xray.attach([ribbon, boost, hazards, zones2, g.group, decor, props, ...gadgetMeshes], () => renderer?.compile(scene, camera));
  if (renderer) renderer.compile(scene, camera);
}

// ---------------------------------------------------------------- HUD
function setPower(p, m = 0, putt = 0) { const d = m < 10 ? m.toFixed(1) : String(Math.round(m)); $('meter').classList.toggle('putt', !!putt); if (putt) $('cupMark').style.left = clamp(putt * 100, 0, 100) + '%'; $('power').innerHTML = putt ? d + 'm<small> 컵까지 ' + drag.cupD.toFixed(1) + 'm</small>' : p + '%' + (m ? '<small> 평지 약 ' + (m < 10 ? m.toFixed(1) : Math.round(m)) + 'm</small>' : ''); $('fill').style.width = p + '%'; $('meter').setAttribute('aria-valuenow', p); }
function textStatus(t) { $('status').textContent = t; }
function soundUI() { $('sound').textContent = muted ? '🔇' : '🔊'; $('sound').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); }
function hud() {
  if (!course) return;
  const sec = Math.max(0, Math.ceil(remaining));
  const dist = sim.s != null && sim.grounded !== undefined ? Math.max(0, course.cup.s - sim.s) : 0, straight = Math.hypot(course.cup.pos[0] - sim.p[0], course.cup.pos[1] - sim.p[1], course.cup.pos[2] - sim.p[2]);
  $('hole').textContent = (n + 1) + ' / ' + H_N(); $('shots').textContent = shots; $('distance').textContent = (sim.phase === 'sunk' ? 0 : Math.min(dist || straight, straight * 1.9 + 1)).toFixed(1) + 'm';
  $('best').textContent = localBest ? localBest.cleared + 'H' : '—'; $('courseName').textContent = course.name; $('par').textContent = (course.city ? 'CITY ' + (course.index - 17) + ' · ' : '') + course.world.name + ' · PAR ' + course.par + ' · ' + course.yards + 'm'; $('slope').textContent = course.gimmick;
  $('time').textContent = String(sec).padStart(2, '0') + '초'; $('timerBox').classList.toggle('urgent', sec <= 7 && timing); { const held = timing && sim?.phase !== 'ready' && sinkT <= 0; $('timerBox').classList.toggle('held', held); $('timerLabel').textContent = held ? '⏸ 시간 멈춤' : '남은 시간'; } $('timerFill').style.width = remaining / limit() * 100 + '%';
  $('score').textContent = wins() + '홀 통과 · ' + total() + '타 · ' + fmtPar(overPar());
  { const p0 = Math.floor(n / 18) * 18; $('progress').innerHTML = R.holes.slice(p0, p0 + 18).map((_, k) => { const i = p0 + k; return '<div class="dot ' + (i === n ? 'active' : i < wins() ? 'done' : '') + '">' + (i < wins() ? '✓' : i + 1) + '</div>'; }).join(''); }
  filmHud({ no: n + 1, name: course.name, par: course.par, len: course.yards, sec, k: remaining / limit(), held: timing && sim?.phase !== 'ready' && sinkT <= 0, urgent: sec <= 7 && timing, shots, dist: $('distance').textContent });
  $('cancelAim').disabled = !drag; $('stage').classList.toggle('rolling', sim.phase === 'rolling'); $('stage').classList.toggle('aiming', !!drag);
  if (sec !== lastSec) { lastSec = sec; if (timing && sec > 0 && sec <= 5) sfx.play('tick'); }
}
// Settings panel. It lies above everything, so any window the game opens has to close it first. Browsers without the popover feature (iOS 16 and older) get the same panel by hand.
const gameSet = $('gameSettings'), popOk = 'popover' in HTMLElement.prototype;
function closeSettings() { if (!popOk) gameSet.hidden = true; else if (gameSet.matches(':popover-open')) gameSet.hidePopover(); }
if (!popOk) { gameSet.hidden = true; document.addEventListener('click', e => { if (e.target.closest('#settingsBtn')) { if (!drag) gameSet.hidden = !gameSet.hidden; } else if (e.target.closest('.settingsTop button') || !e.target.closest('#gameSettings')) gameSet.hidden = true; }); }
function show(kind, html) { closeSettings(); for (const o of stage.querySelectorAll('.bubble')) o.remove(); modalKind = kind; $('modal').classList.toggle('wide', kind === 'card' || kind === 'hole' || kind === 'end'); $('modal').innerHTML = html; $('overlay').hidden = false; band.setPaused(kind === 'pause'); hud(); }
function close() { modalKind = ''; $('overlay').hidden = true; band.setPaused(false); hud(); }
function banner(html, ms = 2200, kind = '') { const b = $('banner'); b.dataset.kind = kind; b.innerHTML = html; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), ms); }

// ---------------------------------------------------------------- input / aiming
// A sliding browser bar moves the whole page under a resting finger; the position on the glass does not change, so Android touches use that.
const onGlass = /Android/i.test(navigator.userAgent);
const px = e => onGlass && e.pointerType === 'touch' && Math.abs((window.visualViewport?.scale || 1) - 1) < .01 ? { x: e.screenX, y: e.screenY } : { x: e.clientX, y: e.clientY };
const proj = new V3();
function projectFn(x, y, z) { proj.set(x, y, z).project(camera); if (proj.z > 1 || proj.z < -1) return null; return { x: (proj.x * .5 + .5) * W, y: (-proj.y * .5 + .5) * H }; }
function setPull(on, x0, y0, x1, y1) {
  const el = $('pull'); el.hidden = !on; if (!on) return; const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
  el.style.left = x0 + 'px'; el.style.top = y0 + 'px'; el.style.width = l + 'px'; el.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  $('pullKnob').style.left = x1 + 'px'; $('pullKnob').style.top = y1 + 'px'; $('pullKnob').hidden = false; $('pullBase').style.left = x0 + 'px'; $('pullBase').style.top = y0 + 'px'; $('pullBase').hidden = false;
}
function endPull() {
  if ($('status').textContent === '지금 놓으면 취소') textStatus('공을 뒤로 당겼다가 놓으세요.');
  $('pull').hidden = true; $('pullKnob').hidden = true; $('pullBase').hidden = true; stage.classList.remove('charging'); stage.style.setProperty('--pw', '0'); }
function cancelDrag() { sfx.chargeStop(); if (!drag) return; const id = drag.id; drag = null; try { if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id); } catch { } hideAim(); endPull(); setPower(0); hud(); }
function canAim() { return active && sim && sim.phase === 'ready' && !modalKind && !expired && introT < 0 && sinkT <= 0; }
function startDrag(e) {
  if (e.button > 0) return;
  if (introT >= 0 && active && !modalKind) { introT = 1; e.preventDefault(); return; } // tap skips fly-over
  if (!canAim() || drag) return;
  if (rig.turn > .3) updateCamera(.016, true); // still turning round to the cup: finish the turn before the pull is measured
  camera.updateMatrixWorld(); const bp = projectFn(sim.p[0], sim.p[1], sim.p[2]);
  if (!bp || bp.x < -10 || bp.x > W + 10 || bp.y < -10 || bp.y > H + 10) { resetView(); setViewMode(false); textStatus('공이 화면 밖이라 시점을 공으로 돌렸어요. 다시 당겨 보세요.'); e.preventDefault(); return; }
  sfx.unlock(); window.WinterExtras?.startMusic(); sfx.chargeStart(); e.preventDefault(); canvas.setPointerCapture(e.pointerId);
  const r = canvas.getBoundingClientRect(); const g = px(e); drag = { id: e.pointerId, x: g.x, y: g.y, sx: e.clientX - r.left, sy: e.clientY - r.top, dx: 0, dy: 0, power: 0, dir: null, hist: [], putt: puttRange(), cupD: toCup() }; drag.mu = puttMu(drag.putt);
  const title = $('banner');
  if (title.dataset.kind === 'intro') title.classList.remove('show');
  drag.guide = drag.putt ? '동그라미가 멈출 자리예요. 컵을 살짝 지나게!' : '점선이 공이 실제로 굴러갈 길입니다. 당긴 뒤 놓으세요.';
  textStatus(drag.guide);
}
// Close to the hole the pull means distance: a full pull rolls about twice as far as the cup, so every bit of the pull is a few centimetres.
function puttRange() { const d = toCup(), ds = course.cup.s - (sim.s ?? 0); return d < 9.5 && ds < 11 && ds > -8 && Math.abs(course.cup.pos[1] - sim.p[1]) < 1.7 ? clamp(d * 2 + 1.2, 3.4, 20) : 0; }
// how hard the ground between the ball and the cup really brakes (surface and slope together), from a trial roll towards the cup
function puttMu(range) {
  const mu = sim.mu || 1.2; if (!range) return mu; const c = course.cup.pos, D = toCup(); if (D < .5) return mu; const dir = [0, 1, 2].map(k => (c[k] - sim.p[k]) / D); let best = mu;
  for (let k = 0; k < 3; k++) { const v = rollSpeed(D, best), r = previewPath(sim, dir.map(x => x * v), { maxT: 9, maxD: D * 3 + 2, noCup: true, dt: DT * 2 }); if (Math.abs(r.dist - D) < .1) break; let lo = mu * .25, hi = mu * 5; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (flatRoll(v, m) > r.dist) lo = m; else hi = m; } best = hi; if (!r.end) break; }
  return best;
}
const dragSpeed = d => d.putt ? rollSpeed(d.power * d.putt, d.mu) : MAX_POWER * powerToSpeed(d.power);
function calcDrag(e, g = px(e)) {
  const dx = g.x - drag.x, dy = g.y - drag.y, max = Math.min(190, Math.max(120, Math.min(W, H) * .38)), len = Math.hypot(dx, dy), f = Math.min(1, max / (len || 1)), was = drag.power;
  drag.dx = dx * f; drag.dy = dy * f; drag.power = clamp((len - 8) / (max - 8), 0, 1); // the first 8 px do nothing, so a trembling finger does not aim
  if (drag.power >= .03) drag.pulled = true;
  const cancelling = !!drag.pulled && drag.power < .03;
  if (cancelling !== drag.cancelling) {
    drag.cancelling = cancelling;
    textStatus(cancelling ? '지금 놓으면 취소' : drag.guide);
  }
  if (e.timeStamp) { drag.hist.push({ t: e.timeStamp, x: g.x, y: g.y }); if (drag.hist.length > 12) drag.hist.shift(); }
  if (Math.floor(was * 4) !== Math.floor(drag.power * 4) && navigator.vibrate) try { navigator.vibrate(6); } catch { } // a light tick at every quarter
  camera.updateMatrixWorld(); const a = aimDirection(projectFn, sim.p, sim.U, sim.T, dx, dy); drag.dir = a ? a.dir : null;
  setPower(Math.round(drag.power * 100), drag.putt ? drag.power * drag.putt : flatRoll(dragSpeed(drag), sim.mu || 1.2), drag.putt ? drag.cupD / drag.putt : 0); sfx.chargeSet(drag.power);
  { const col = powerColor(drag.power); stage.style.setProperty('--pc', '#' + col.getHexString()); stage.style.setProperty('--pw', drag.power.toFixed(2)); stage.classList.toggle('charging', drag.power > .04); }
  if (a && drag.power > .03) { aim.userData.set(drag.power, sim.p, sim.U, a.dir, !!drag.putt); drag.fresh = true; } else hideAim();
  setPull(true, drag.sx, drag.sy, drag.sx + drag.dx, drag.sy + drag.dy);
}
function hideAim() { if (aim) { aim.visible = false; aim.userData.path.visible = false; aim.userData.stop.visible = false; } }
// the dots show the first stretch of the real path (slopes, banks, the first wall); further on is for the player to read. Once per picture at most.
let previewAt = 0;
function refreshPreview() {
  if (!drag || !drag.fresh || !drag.dir) return; const t0 = performance.now(); if (t0 < previewAt) return; drag.fresh = false; const sp = dragSpeed(drag), soft = drag.putt || sp < 6;
  const pts = previewPath(sim, drag.dir.map(x => x * sp), soft ? { maxT: 7, maxD: 13, noCup: true, dt: DT * 2 } : { maxT: 1.5, maxD: 3 + 5 * drag.power });
  aim.userData.setPath(pts); aim.userData.setStop(pts.end); previewAt = t0 + (performance.now() - t0) * 2; // a slow phone redraws the path less often
}
function moveDrag(e) { if (!drag || drag.id !== e.pointerId) return; e.preventDefault(); calcDrag(e); }
function releaseDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) { // a fingertip slips a few pixels as it lifts: use where it rested 60 ms earlier
    let at = px(e); const up = at; if (e.pointerType === 'touch') { const h = drag.hist.filter(q => e.timeStamp - q.t >= 60).at(-1); if (h && Math.hypot(h.x - up.x, h.y - up.y) < 16) at = h; } calcDrag({}, at); }
  const d = drag; drag = null; sfx.chargeStop(); try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch { } hideAim(); endPull();
  if (d.power < .03 || !d.dir) { setPower(0); hud(); return; }
  shoot(d.dir, d.power, dragSpeed(d));
}
function shoot(dir, power, speed = MAX_POWER * powerToSpeed(power)) {
  if (!canAim()) return;
  shotFrom = sim.s ?? 0; rig.aim = aimYaw(); nearSaid = false; idleT = 0; rollSaid = false; shot = { cup0: toCup(), hits: 0, pen: false, gadget: false, secret: false }; if (power > .92) cast.trigger('chacha', 'strong', sceneTime);
  lastShot = { dir: dir.slice(), power, speed }; resetView(); setViewMode(false); launch(sim, dir.map(x => x * speed)); shots++; trail.userData.clear(); sfx.play('putt', power); window.WinterExtras?.startMusic();
  punch = clamp((power - .7) / .3, 0, 1) * .6 + (power >= .7 ? .4 : 0); rush = 0; hitStop = punch && !CALM ? .025 + .025 * punch : 0;
  charge.userData.release(power); shake += .02 + .07 * power; rig.fov += 2 + 7 * power; if (power > .8) flash = Math.max(flash, .35);
  bursts.userData.emit(sim.p, Math.round(6 + 34 * power), { colors: ['#ffffff', '#fff2b0', '#' + powerColor(power).getHexString()], speed: 2.2 + 4.5 * power, life: .5 + .3 * power, gravity: 5, up: .3, spread: .4 + .4 * power });
  textStatus('공을 따라가며 숨은 루트를 찾아보세요.'); if (navigator.vibrate) try { navigator.vibrate(12 + Math.round(power * 30)); } catch { }
  hud();
}
// ---- camera gestures: view mode (1 finger) / two fingers / right mouse button / wheel / keys
const ptrs = new Map(); let camG = null;
const camAllowed = () => active && sim && sim.phase === 'ready' && !modalKind && introT < 0 && sinkT <= 0 && !window.WinterExtras?.isRankingOpen();
const viewMax = () => Math.max(0, beyondCup() ? sim.s - .5 : course.length - (sim.s ?? 0) - .5);
function camPan(dx, dy) { view.yaw += dx * .008; view.scout = clamp(view.scout - dy * .12, -4, viewMax()); }
function beginCam(n, e) {
  camG = { n, last: n === 1 ? px(e) : null }; try { canvas.setPointerCapture(e.pointerId); } catch { }
  if (n === 2) { const [a, b] = [...ptrs.values()]; camG.d0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; camG.z0 = view.zoom; camG.mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  e.preventDefault(); sfx.unlock(); textStatus('시점 이동 중 · 위로 밀면 홀 방향, 두 손가락 벌리면 확대');
}
function onDown(e) {
  if (introT >= 0 && active && !modalKind) { introT = 1; e.preventDefault(); return; }
  ptrs.set(e.pointerId, px(e));
  if (ptrs.size >= 2 && camAllowed()) { cancelDrag(); beginCam(2, e); return; }
  if (camAllowed() && !drag && (view.mode || e.button === 2)) { beginCam(1, e); return; }
  startDrag(e);
}
function onMove(e) {
  const pt = ptrs.get(e.pointerId); if (pt) Object.assign(pt, px(e));
  if (camG) {
    e.preventDefault();
    if (camG.n === 2 && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      view.zoom = clamp(camG.z0 * camG.d0 / d, .55, 2.2); camPan(mid.x - camG.mid.x, mid.y - camG.mid.y); camG.mid = mid;
    } else if (camG.n === 1 && camG.last) { const g = px(e); camPan(g.x - camG.last.x, g.y - camG.last.y); camG.last = g; }
    return;
  }
  moveDrag(e);
}
function onUp(e) {
  ptrs.delete(e.pointerId);
  if (camG) { if (ptrs.size < camG.n) camG = null; try { canvas.releasePointerCapture(e.pointerId); } catch { } return; }
  releaseDrag(e);
}
function onCancel(e) { ptrs.delete(e.pointerId); camG = null; cancelDrag(); }
canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onCancel); canvas.addEventListener('lostpointercapture', () => { if (drag) cancelDrag(); }); $('cancelAim').onclick = cancelDrag;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { if (!camAllowed()) return; e.preventDefault(); view.zoom = clamp(view.zoom * (e.deltaY > 0 ? 1.1 : .9), .55, 2.2); }, { passive: false });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('gameSettings').getClientRects().length) return;
  if (e.key === 'Escape') { if (drag) cancelDrag(); else if (modalKind === 'pause') resumeGame(); else openPause(); return; }
  if ((e.key === 'p' || e.key === 'P') && !e.target.closest?.('input,select,textarea')) { if (modalKind === 'pause') resumeGame(); else openPause(); return; }
  if (!camAllowed() || drag || e.target.closest?.('input,select,textarea')) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') view.yaw += .15; else if (k === 'arrowright' || k === 'd') view.yaw -= .15;
  else if (k === 'arrowup' || k === 'w') view.scout = clamp(view.scout + 2, -4, viewMax()); else if (k === 'arrowdown' || k === 's') view.scout = clamp(view.scout - 2, -4, viewMax());
  else if (k === '+' || k === '=') view.zoom = clamp(view.zoom * .9, .55, 2.2); else if (k === '-') view.zoom = clamp(view.zoom * 1.1, .55, 2.2);
  else if (k === 'r' || k === 'home') resetView(); else return;
  e.preventDefault();
});
function setViewMode(on) { view.mode = on; $('viewMode').classList.toggle('on', on); $('stage').classList.toggle('camMode', on); textStatus(on ? '시점 이동 모드: 드래그로 돌리고, 위로 밀면 홀 방향으로 이동해요.' : '공을 뒤로 당겼다가 놓으세요.'); }
$('viewMode').onclick = () => { if (camAllowed()) setViewMode(!view.mode); };
$('viewHole').onclick = () => { if (!camAllowed()) return; view.yaw = 0; view.zoom = 1.2; view.scout = clamp(course.cup.s - (sim.s ?? 0) - 5, 0, viewMax()); textStatus('홀 쪽에서 본 모습이에요. 🎯를 누르면 공으로 돌아옵니다.'); };
$('viewBall').onclick = () => { if (camAllowed()) { resetView(); setViewMode(false); } };
$('sound').onclick = () => { muted = !muted; sfx.setMuted(muted); try { localStorage.setItem('winterPuttMute', muted ? '1' : '0'); } catch { } soundUI(); window.WinterExtras?.setMusicMuted(muted); if (!muted) { sfx.unlock(); window.WinterExtras?.startMusic(); } };
soundUI();

// ---------------------------------------------------------------- pause
function openPause() {
  if (!active || modalKind || $('rankDialog').open || introT >= 0 && false) return;
  cancelDrag();
  show('pause', '<div class="medal">⏸</div><h2>일시정지</h2><p>' + (n + 1) + '번 홀 · ' + course.name + '<br>남은 시간 ' + Math.ceil(remaining) + '초 · ' + shots + '타</p><button class="primary" id="resume">▶ 계속하기</button><button class="secondary" id="pauseSound">' + (muted ? '🔇 소리 켜기' : '🔊 소리 끄기') + '</button><button class="secondary" id="pauseMix">🎚 음량 따로 조절</button>' + (coarse && window.GolfEntry?.fs.can ? '<button class="secondary" id="pauseFull">⛶ ' + (window.GolfEntry.fs.on ? '전체화면 끝내기' : '전체화면으로 보기') + '</button>' : '') + '<button class="secondary" id="pauseRestart">처음부터 다시</button><button class="secondary" id="pauseQuit">← 나가기 (다른 게임 고르기)</button>');
  $('pauseQuit').onclick = () => { show('restart', '<h2>게임에서 나갈까요?</h2><p>지금까지 친 이번 판은 순위에 남지 않아요.<br>전에 등록한 기록은 그대로예요.</p><button id="yes" class="primary">나가기</button><button id="no" class="secondary">계속하기</button>'); $('yes').onclick = () => { showOpening(); showPicker(); }; $('no').onclick = close; };
  if ($('pauseFull')) $('pauseFull').onclick = async () => { const f = window.GolfEntry.fs, b = $('pauseFull'); if (f.on) await f.leave(); else if (!await window.GolfEntry.goFull()) { b.textContent = '이 창에서는 전체화면을 열 수 없어요'; b.disabled = true; return; } b.textContent = '⛶ ' + (f.on ? '전체화면 끝내기' : '전체화면으로 보기'); };
  sfx.play('pause'); $('resume').onclick = resumeGame;
  $('pauseSound').onclick = () => { $('sound').onclick(); $('pauseSound').textContent = muted ? '🔇 소리 켜기' : '🔊 소리 끄기'; };
  $('pauseMix').onclick = () => openMixer(true);
  $('pauseRestart').onclick = () => { close(); $('restart').onclick(); };
}
function resumeGame() { if (modalKind !== 'pause') return; close(); sfx.play('resume'); textStatus(introT >= 0 ? '코스를 둘러보는 중… 화면을 누르면 건너뜁니다.' : '다시 시작! 공을 뒤로 당겼다가 놓으세요.'); }
$('pause').onclick = openPause;
document.addEventListener('visibilitychange', () => { if (document.hidden && active && !modalKind) openPause(); });

// ---------------------------------------------------------------- hole flow
function startHole(index) {
  cel.cancel(); stage.classList.remove('cel'); cine = null; ending = false; sfx.npcOff?.(); for (const o of stage.querySelectorAll('.bubble')) o.remove();
  n = index; course = buildHole(R.holes[n]); computeRailZones(course); sim = makeSim(course); stage.classList.remove('fail'); bumperPulse.length = animalPulse.length = 0; shake = 0; sinkT = 0; shots = 0; holePens = 0; idleT = 0; nearSaid = false; time10Said = false; rollSaid = false; remaining = limit(); expired = false; punch = rush = hitStop = 0; active = true; timing = false; lastSec = -1; drag = null; acc = 0; sinkT = 0;
  setPower(0); window.WinterExtras?.selectWorldMusic(course.world.music); band.setWorld(course.world.band || course.world.key); amb.set(course.city ? course.scene.amb : null); close();
  buildScene(); resetView(true); setViewMode(false); rig.init = false; tour = null; introT = 0; holeStart = sceneTime; updateCamera(.016, true);
  banner('<small>' + (course.city ? 'CITY ' : '') + 'HOLE ' + (course.city ? course.index - 17 : n + 1) + ' · ' + course.world.name + '</small><b>' + course.name + '</b><span>PAR ' + course.par + ' · ' + course.yards + 'm · ' + course.gimmick + ' · ' + course.limit + '초</span>' + (course.tip ? '<span class="tip">💡 ' + course.tip + '</span>' : ''), 3400, 'intro');
  textStatus('코스를 둘러보는 중… 화면을 누르면 건너뜁니다.'); hud();
  if (n + 1 < H_N()) { const next = R.holes[n + 1]; setTimeout(() => buildHole(next), 5000); } // the next hole is computed while this one is played
}
let moments = [], freshHoles = new Set(); // of this round: what the last stroke of each cleared hole was like, and the holes that got a new entry in the notebook
function reset() { window.golfStat?.('start_' + R.id); results = []; moments = []; freshHoles = new Set(); playTime = 0; recordSaid = false; localBest = bestOf(R.id); startHole(0); window.WinterExtras?.startMusic(); }
function startRound(id) { R = ROUNDS[id] || ROUNDS.adventure; $('roundNote').textContent = R.name + ' · ' + H_N() + '홀 · PAR ' + R.par + ' · OB·해저드 1벌타 · 비밀 지름길 · 시간 내 홀인하면 다음 홀'; reset(); }
function endGame(reason) {
  if (modalKind === 'end' || ending) return; ending = true; if ($('rankDialog').open) $('rankDialog').close();
  active = false; timing = false; expired = reason === 'timeout'; cancelDrag(); window.golfStat?.((reason === 'complete' ? 'done_' : 'fail_') + R.id); // counted only on the public addresses (tools/online/online.js)
  const bestBefore = localBest, cleared = results.length, failedShots = reason === 'timeout' ? shots : 0, strokes = results.reduce((a, b) => a + b, 0), all = strokes + (R.id === 'adventure' ? failedShots : 0); // ADVENTURE counts the strokes of the failed hole (its rule from the start); the new courses keep them apart
  const isBest = addRound(R.id, { cleared, total: all, over: overPar(), ms: playTime * 1000, done: reason === 'complete', strokes, aces: results.filter(v => v === 1).length, eagles: results.filter((v, i) => v - holePar(i) <= -2).length }); localBest = bestOf(R.id); amb.set(null);
  if (reason === 'timeout') { sfx.chargeStop(); sfx.play('end'); band.failStinger(); stage.classList.add('fail'); shake += .08; }
  const who = reason === 'complete' && cast.on('kkae') ? 'kkae' : 'chacha', card = cast.on(who) ? cast.pick(who, reason === 'timeout' ? 'fail' : who === 'kkae' ? 'finish' : 'closing') : null;
  const moment = bestMoment(moments), goal = nextGoal({ complete: reason === 'complete', holes: H_N(), cleared, total: all, best: localBest, isBest, next: { g: R.holes[n], name: course.name } });
  const showEnd = () => { cine = null; show('end', '<div class="medal">' + (reason === 'timeout' ? '⌛' : '🏆') + '</div><h2>' + (reason === 'timeout' ? '시간 초과 · 도전 종료' : R.name + ' ' + H_N() + '홀 완주!') + '</h2>' + (isBest && cleared ? '<p class="newBest">✨ 내 최고 기록' + (bestBefore ? '을 새로 썼어요!' : '이 생겼어요!') + '</p>' : '') + dareResult(cleared, strokes) + '<p>통과 ' + cleared + ' / ' + H_N() + '홀 · 누적 ' + all + '타' + (cleared ? ' · PAR 대비 ' + fmtPar(overPar()) : '') + (reason === 'timeout' ? '<br>도전 종료: ' + (n + 1) + '번 홀 (' + failedShots + '타째)' : '') + '</p>' + scorecardHTML(reason === 'timeout' ? shots : null) + (moment ? '<div class="endBox"><small>🎬 오늘의 명장면</small><b>' + moment + '</b></div>' : '') + npcSays(who, card) + '<form class="scoreForm" id="scoreForm"><label for="nickname">이 닉네임으로 기록을 남겨요 (바꿀 수도 있어요)</label><input id="nickname" maxlength="20" autocomplete="nickname" placeholder="이름 또는 닉네임" required><button class="primary" id="registerScore" type="submit">🏆 기록 등록</button><div id="formMessage" class="formMessage" aria-live="polite"></div></form><button class="secondary shareBtn" id="share">📤 결과 공유하기</button><button class="secondary" id="viewRanking">전체 순위 보기</button><div class="endBox goal"><small>🎯 다음 목표</small><b>' + goal.goal + '</b><span>' + goal.why + '</span><button class="secondary" id="next">같은 코스 다시 도전</button></div><button class="secondary" id="endBook">📒 나의 36홀 수첩' + (freshHoles.size ? ' · 새 기록 ' + freshHoles.size + '홀' : '') + '</button><button class="secondary" id="toCourses">다른 코스 고르기</button><button class="secondary" id="toOpening">처음 화면으로</button>');
  fillRank(cleared, all, reason === 'complete');
  window.WinterExtras?.attachRoundForm({ course: R.id, holes: results.slice(), failedShots, playMs: Math.round(playTime * 1000), saved: d => { if (d?.rank) setRank(R.id, d.rank); if (d?.rank && d.best?.cleared === cleared && d.best?.total === all) ranked = d.rank; } });
  // the card tells this round only: finished holes and their strokes; a rank only when the board confirmed it for exactly this record
  const round = { id: R.id, course: R.name, done: cleared, total: H_N(), score: strokes, over: overPar(), aces: results.filter(v => v === 1).length, ms: playTime * 1000, who, moment }; let ranked = 0; $('share').onclick = () => openShare({ ...round, rank: ranked, nick: window.WinterExtras?.cleanNickname($('nickname')?.value) || window.WinterExtras?.getNickname() || '' }); $('next').onclick = reset; $('endBook').onclick = () => openBook(R.id === 'city' ? 18 : 0); $('toCourses').onclick = () => { showOpening(); showPicker(); }; $('toOpening').onclick = showOpening; };
  if (reason === 'timeout') playScene('chacha', 'timeout', 'over', { title: '시간 초과', sub: (n + 1) + '번 홀 · ' + shots + '타' }, showEnd); else showEnd();
}
// ---- opening screen: the two characters stand on the first tee, the player picks the nickname used for the leaderboard
let opening = false;
const NICKS = ['버디사냥꾼', '열정골퍼', '벙커탈출왕', '방귀돼지조련사', '홀인원은내일', '해저드단골', '퍼팅의신', '뚫어뻥장인', '한우내기전문', '깨공주팬클럽', '차차제자1호', '공은산으로', '이글먹는독수리', '연습장회원', '나이스샷요정', '18홀생존자'];
function showOpening() {
  $('picker').hidden = true;
  cel.cancel(); stage.classList.remove('cel', 'fail'); cine = null; ending = false; active = timing = false; cancelDrag(); for (const o of stage.querySelectorAll('.bubble')) o.remove(); $('banner').classList.remove('show');
  results = []; n = 0; shots = 0; sinkT = 0; introT = -1; R = ROUNDS.adventure; localBest = bestOf('adventure'); amb.set(null); course = buildHole(0); sim = makeSim(course); remaining = limit(); if (!opening) buildScene(); $('overlay').hidden = true; modalKind = 'opening'; opening = true;
  document.body.classList.add('opening'); $('opening').hidden = false; $('opMsg').textContent = ''; $('opName').value = window.WinterExtras?.getNickname() || ''; $('begin').textContent = $('opName').value ? '⛳ 이 이름으로 시작' : '⛳ 게임 시작'; scrollTo(0, 0); openView ??= new Opening(); resize(); hud(); showDare();
}
// a challenge from a shared link: the sender's record as something to beat. It is never sent to the ranking
const dareOf = () => window.GolfEntry?.dare || null, dareRec = D => { const q = ROUNDS[D.course], par = q.holes.slice(0, D.done).reduce((a, h) => a + parOf(h), 0); return D.done + '홀 · ' + D.score + '타 (' + fmtPar(D.score - par) + ')'; };
function showDare() {
  const D = dareOf(), e = $('opDare'); e.hidden = $('opOther').hidden = !D; $('introRank').hidden = !!D; $('begin').disabled = false; if (!D) return; const q = ROUNDS[D.course];
  e.innerHTML = D.by ? '<b>🔥 ' + D.by + '님의 도전장</b><span>' + q.name + ' · ' + dareRec(D) + '</span>' : '<b>' + q.name + '</b><span>1번 홀부터 바로 시작합니다</span>'; $('begin').textContent = D.by ? '⛳ 도전 받기' : '⛳ 이 코스 시작';
}
function dareResult(cleared, strokes) {
  const D = dareOf(); if (!D?.by || D.course !== R.id) return ''; const dh = cleared - D.done, ds = D.score - strokes, win = dh > 0 || (dh === 0 && ds > 0), even = dh === 0 && ds === 0;
  return '<p class="newBest">' + (win ? '🔥 ' + D.by + '님의 기록을 이겼어요! ' + (dh > 0 ? dh + '홀' : ds + '타') + ' 앞섭니다' : even ? D.by + '님과 똑같은 기록이에요!' : D.by + '님 기록까지 ' + (dh < 0 ? -dh + '홀' : -ds + '타') + ' 남았어요') + '</p>';
}
// ---- course selection: three cards between the nickname and the first tee
const mmss = ms => { const v = Math.round(ms / 1000); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); }, RANK_CACHE = {};
function showPicker() {
  $('opening').hidden = true; $('picker').hidden = false; $('pickList').scrollTop = 0; $('pickName').textContent = (window.WinterExtras?.getNickname() || '골퍼') + '님, 어떤 게임을 할까요?';
  $('pickList').innerHTML = Object.values(ROUNDS).map((q, i) => { const b = bestOf(q.id), top = RANK_CACHE[q.id]; return '<article class="pick ' + q.id + '"><div class="pickImg"><img src="' + q.img + '" alt="" width="960" height="540"><i>0' + (i + 1) + '</i></div><div class="pickBody"><h3>' + q.name + '</h3><p>' + q.sub + '</p><ul><li><b>' + q.holes.length + '</b>홀</li><li>PAR <b>' + q.par + '</b></li></ul><dl><div><dt>내 최고</dt><dd>' + (b ? recText(q, b) : '아직 없음') + '</dd></div><div><dt>현재 1위</dt><dd id="top-' + q.id + '">' + (top ?? '…') + '</dd></div></dl><div class="pickBtns"><button class="primary" data-go="' + q.id + '">시작하기</button><button class="secondary" data-rank="' + q.id + '">🏆 순위</button></div></div></article>'; }).join('') + stickCard() + longCard(); pickCat(pickAt);
  stickTop();
  for (const q of Object.values(ROUNDS)) window.WinterExtras?.board(q.id).then(d => { const t = d.entries[0]; RANK_CACHE[q.id] = t ? '' : '아직 없음'; const el = $('top-' + q.id); if (!el) return; if (t) { el.textContent = ''; const b = document.createElement('b'); b.textContent = t.nickname; el.append(b, ' ' + t.cleared + '홀 ' + t.total + '타'); RANK_CACHE[q.id] = el.innerHTML; } else el.textContent = '첫 1위에 도전!'; }).catch(() => { const el = $('top-' + q.id); if (el) el.textContent = '불러오지 못함'; });
}
// two kinds of game, never side by side: rounds of 18 or 36 holes, and the one-finger game without holes
let pickAt = new URLSearchParams(location.search).has('stick') ? 'stick' : 'round'; function pickCat(c) { pickAt = c; $('picker').dataset.cat = c; for (const b of $('pickCats').children) b.setAttribute('aria-selected', String(b.dataset.cat === c)); }
$('pickCats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { pickCat(b.dataset.cat); $('picker').scrollTop = 0; } };
const recText = (q, b) => b.cleared + '홀 · ' + b.total + '타' + (b.over != null && b.cleared ? ' (' + fmtPar(b.over) + ')' : '');
$('pickList').onclick = e => { const go = e.target.closest('[data-go]'), rk = e.target.closest('[data-rank]'); if (rk) { window.WinterExtras?.openRanking(rk.dataset.rank); return; } if (!go || !opening) return; if (go.dataset.go === 'stick' || go.dataset.go === 'long') { sfx.setMuted(true); window.WinterExtras?.setMusicMuted(true); openStick(muted, failed => { sfx.setMuted(muted); window.WinterExtras?.setMusicMuted(muted); if (!muted) { sfx.unlock(); window.WinterExtras?.startMusic(); } const at = $('picker').scrollTop; showPicker(); $('picker').scrollTop = at; if (failed) { $('pickName').textContent = '지금은 이 게임을 열 수 없어요'; $('picker').scrollTop = 0; } }, go.dataset.go); return; } startCourse(go.dataset.go, go); };
function startCourse(id, go) { sfx.unlock(); go.textContent = '코스 만드는 중…'; go.disabled = true; setTimeout(async () => { await shopsReady(); $('picker').hidden = true; leaveOpening(); sfx.loadClips([...allClips('chacha'), ...allClips('kkae')]); sfx.loadSmack(); startRound(id); textStatus((window.WinterExtras?.getNickname() || '') + '님, 멋진 라운드 되세요! 화면을 누르면 건너뜁니다.'); }, 40); }
// the notebook of 36 holes. It opens only where no hole is being played (course selection, result), so no clock is running
function openBook(from = 0) {
  const s = bookSum(ALL_HOLES), tab = f => { $('bookList').innerHTML = bookHTML(ALL_HOLES, f, freshHoles); $('bookList').scrollTop = 0; for (const b of $('bookTabs').children) b.setAttribute('aria-selected', String(+b.dataset.from === f)); };
  $('bookSum').textContent = s.cleared ? '통과한 홀 ' + s.cleared + ' / ' + s.total + ' · 파 이하 ' + s.par + '홀' : '홀을 통과하면 가장 적게 친 타수가 여기에 남아요.';
  $('bookTabs').onclick = e => { const b = e.target.closest('[data-from]'); if (b) tab(+b.dataset.from); }; tab(from); if (!$('bookDialog').open) $('bookDialog').showModal();
}
$('bookClose').onclick = $('bookDone').onclick = () => $('bookDialog').close(); $('pickBook').onclick = () => openBook(0);
$('pickBack').onclick = () => { $('picker').hidden = true; $('opening').hidden = false; };
// what the ranking window shows about this player (this device only)
window.GolfMine = id => { if (id === 'stick' || id === 'long') return stickMine(id); const q = ROUNDS[id], m = statsOf(id); if (!m.plays && !m.best) return ''; const c = (l, v) => '<div><small>' + l + '</small><b>' + v + '</b></div>'; return '<h3>내 기록 <span>이 기기</span></h3><div class="mineGrid">' + c('최고 기록', m.best ? recText(q, m.best) : '–') + c('최고 순위', m.rank ? m.rank + '위' : '–') + c('플레이', m.plays + '회') + c('완주', m.clears + '회') + c('홀인원', m.aces + '회') + c('이글 이상', m.eagles + '회') + c('홀당 평균', m.holes ? (m.strokes / m.holes).toFixed(1) + '타' : '–') + '</div>' + (m.recent.length ? '<p>최근: ' + m.recent.map(r => r.cleared + '홀 ' + r.total + '타' + (r.ms ? ' ' + mmss(r.ms) : '')).join(' / ') + '</p>' : ''); };
function leaveOpening() { opening = false; $('picker').hidden = true; document.body.classList.remove('opening'); $('opening').hidden = true; }
// tapping a figure on the opening picture makes it say something
$('opening').addEventListener('pointerdown', e => { if (!opening || e.target.closest('.opCard')) return; const w = openView?.hit(e.clientX / innerWidth, e.clientY / (canvas.clientHeight || innerHeight)); if (!w) return; sfx.unlock(); const k = w === 'kkae' ? ['birdie', 'eagle', 'goodShot', 'hello'] : ['start', 'gadget', 'bogey', 'boost'], key = k[Math.floor(Math.random() * k.length)]; openView.who[w].userData.pose(w === 'kkae' ? ['thumb', 'jump', 'clap', 'surprise'][k.indexOf(key)] : ['shh', 'laugh', 'smirk', 'look'][k.indexOf(key)], 2, sceneTime); openView.next = sceneTime + 3; sfx.npcSay(w, key, 0, '', clipFor(w, key)); });
$('opForm').onsubmit = e => {
  e.preventDefault(); if (!opening) return; const nick = window.WinterExtras?.saveNickname($('opName').value); if (!nick) { $('opMsg').textContent = $('opName').value.trim() ? window.WinterExtras?.NICK_BAD : '순위표에 남길 닉네임을 적어 주세요. 🎲를 누르면 하나 골라 드려요.'; $('opName').focus(); return; }
  $('opName').blur(); sfx.unlock(); const D = dareOf(); if (D) { if (!$('begin').disabled) startCourse(D.course, $('begin')); } else showPicker();
};
$('opOther').onclick = () => { window.GolfEntry?.clearDare(); showDare(); $('begin').textContent = $('opName').value ? '⛳ 이 이름으로 시작' : '⛳ 게임 시작'; };
$('opDice').onclick = () => { const v = $('opName').value; let p; do p = NICKS[Math.floor(Math.random() * NICKS.length)]; while (p === v); $('opName').value = p; $('opMsg').textContent = ''; };
$('introRank').onclick = () => $('rankButton').click();
// a short scene: the character steps in by the hole, the camera turns to them, the celebration plays. A tap skips it.
function playScene(who, key, level, o, done) {
  const on = cast.on(who); if (on) { placeNpcs(true); cine = { who }; cast.trigger(who, key, sceneTime, true); }
  stage.classList.add('cel'); cel.play(level, { ...o, light: coarse || quality === 'low', onBoom: () => { shake += .03; }, done: () => { stage.classList.remove('cel'); done(); } });
}
// what 깨공주 adds on the result card: the most special thing about this hole
function kkaeExtra() {
  const d = shots - course.par, streak = results.length > 1 && results.slice(-2).every((s, i) => s < holePar(results.length - 2 + i)), rec = localBest && results.length > localBest.cleared && !recordSaid;
  if (rec) { recordSaid = true; return 'record'; } if (streak) return 'birdieStreak'; if (d <= 0 && (holePens || remaining < 6)) return 'comeback'; if (shots > 1 && shot.cup0 > 7) return 'longPutt'; if (remaining > limit() * .85) return 'fastClear'; if (shots > 1 && shot.cup0 > 3.2) return 'hardPutt'; return null;
}
function clearHole() {
  if (!active || sim.phase !== 'sunk') return; active = false; timing = false; results.push(shots); setPower(0); textStatus('홀인!'); hud();
  const g = R.holes[n], note = addHole(g, shots, course.par); if (note.better) freshHoles.add(g); moments.push(momentOf({ g, name: course.name, par: course.par, shots, left: remaining, pens: holePens, shot }));
  const s = shots, d = s - course.par, lv = celebration(s, course.par), sn = scoreName(s, course.par), who = lv ? 'kkae' : 'chacha', key = lv === 'ace' ? 'holeInOne' : lv || overKey(d), extra = lv ? kkaeExtra() : null;
  // a hole-in-one is also an eagle / albatross / condor depending on the par: say so
  const also = s === 1 ? { 3: '이글', 4: '알바트로스', 5: '콘도르' }[course.par] : '', sub = also ? 'PAR ' + course.par + ' 홀인원 · ' + also + '(' + fmtPar(d) + ')' : s + '타 · ' + fmtPar(d);
  const after = () => {
    const card = cast.on(who) ? (extra && cast.pick('kkae', extra)) || cast.pick(who, key) : null; cine = null;
    if (n === H_N() - 1) return endGame('complete');
    const g0 = R.holes[n], wc = g0 < 17 ? (g0 + 1) % 3 === 0 : g0 === 17 || buildHole(g0 + 1).world.name !== course.world.name, wn = g0 < 17 ? '다음 월드: ' + WORLDS[Math.floor((g0 + 1) / 3)]?.name : g0 === 17 ? '어드벤처 18홀 완주! 이어서 CITY GOLF로 갑니다' : '다음 동네: ' + buildHole(g0 + 1).world.name, medal = { ace: '🎉', condor: '👑', albatross: '🌈', eagle: '🦅', birdie: '🐦', par: '⛳' }[lv] || '🏌️';
    show('hole', '<div class="medal">' + medal + '</div><h2>' + sn + (also ? ' · ' + also : '') + (d <= 0 ? '!' : '') + '</h2><p>' + course.name + ' · PAR ' + course.par + ' · ' + s + '타 (' + fmtPar(d) + ')<br>' + wins() + '홀 통과 · 누적 ' + results.reduce((a, b) => a + b, 0) + '타 · PAR 대비 ' + fmtPar(overPar()) + (wc ? '<br>' + wn : '') + '</p>' + (noteLine(note, course.par) ? '<p class="bookNote">' + noteLine(note, course.par) + '</p>' : '') + npcSays(who, card) + scorecardHTML() + '<button class="primary" id="next">다음 홀</button>'); fillRank(results.length, results.reduce((a, b) => a + b, 0)); $('next').onclick = () => startHole(n + 1);
  };
  const c0 = course; setTimeout(() => { if (course !== c0 || active || modalKind) return; if (lv) { sfx.fanfare(lv); band.duck(LEVELS[lv].sec); } playScene(who, key, lv || 'over', { title: lv ? LEVELS[lv].title : sn, sub, crown: also === '콘도르' }, after); }, 650);
}

function handleEvents(ev) {
  for (const e of ev) {
    switch (e) {
      case 'gadgetIn': {
        const g = sim.gad, gi = course.gadgets.indexOf(g), I = GADGET_INFO[g.kind]; shot.gadget = I.name; gadgetMeshes[gi]?.userData.hit(sceneTime, GAD_HOLD[g.kind]); sfx.gadgetIn(g.kind); band.duck(1.2);
        speak([g.pos[0] + g.U[0] * 1.7, g.pos[1] + g.U[1] * 1.7, g.pos[2] + g.U[2] * 1.7], I.in, 'gad', 800); textStatus(I.name + '에 들어갔어요!'); if (navigator.vibrate) try { navigator.vibrate(30); } catch { } break;
      }
      case 'gadgetFire': {
        const g = sim.gad, gi = course.gadgets.indexOf(g), I = GADGET_INFO[g.kind]; gadgetMeshes[gi]?.userData.fire(sceneTime); sfx.gadgetOut(g.kind); trail.userData.clear();
        bursts.userData.emit(sim.p, 46, { colors: I.colors, speed: 5.4, life: 1.1, gravity: g.kind === 'toilet' ? 9 : 1.5, up: .7, spread: 1 }); shake += .09; flash = Math.max(flash, .35); rig.fov += 7;
        speak([g.pos[0] + g.U[0] * 1.9, g.pos[1] + g.U[1] * 1.9, g.pos[2] + g.U[2] * 1.9], I.out, 'gad', 1300); textStatus(I.name + '! ' + (g.role === 'green' ? '그린으로 날아갑니다!' : '앞으로 쭉 날아갑니다!')); if (navigator.vibrate) try { navigator.vibrate([40, 30, 80]); } catch { } break;
      }
      case 'sink': {
        timing = false; sfx.play('sink', 1); band.duck(1.8); sinkT = .0001; sinkFrom = ball.position.clone(); props.userData.cupHit(); shake += .05; flash = Math.max(flash, .4);
        bursts.userData.emit(course.cup.pos.map((x, i) => x + course.cup.U[i] * .3), 70, { colors: ['#f4d38d', '#e8ffdf', '#ff97a9', '#8defff', '#ffffff'], speed: 6.5, life: 1.6, gravity: 8, up: 1, spread: 1.1 }); if (navigator.vibrate) try { navigator.vibrate([20, 40, 30, 40, 60]); } catch { } textStatus(shots === 1 ? '홀인원!' : '홀인!'); clearHoleSoon(); break;
      }
      case 'rim': {
        sfx.play('rim', 1); props.userData.cupHit(); shake += .025; textStatus('아깝다! 홀 가장자리를 돌아 빗나갔어요.'); flash = Math.max(flash, .15);
        bursts.userData.emit(course.cup.pos.map((x, i) => x + course.cup.U[i] * .25), 16, { colors: ['#ffffff', '#ffe9a0'], speed: 3, life: .6, gravity: 6, up: .6, spread: .8 }); if (navigator.vibrate) try { navigator.vibrate(25); } catch { } break;
      }
      case 'secret': shot.secret = true; sfx.play('secret'); textStatus('비밀 지름길 발견!'); bursts.userData.emit(sim.p, 40, { colors: ['#fff0a0', '#ffffff', '#9fe3ff'], speed: 5, life: 1, gravity: 2, up: .2, spread: 1.2 }); props.userData.padFlash(); flash = 1; shake += .05; break;
      case 'boost': sfx.play('boost'); textStatus('부스터 가속!'); flash = .5; rush = Math.max(rush, .75); shake += .02; break;
      case 'portal': sfx.play('portal'); textStatus('포털 통과!'); bursts.userData.emit(sim.p, 28, { colors: ['#e0b0ff', '#ffffff', '#8ae8ff'], speed: 4, life: .8, gravity: 0, up: .4, spread: 1.4 }); flash = .8; rig.pos.lerp(new V3(sim.p[0] - Math.sin(rig.yaw) * 7, sim.p[1] + 4, sim.p[2] - Math.cos(rig.yaw) * 7), .6); break;
      case 'animal': {
        const a = sim.hitAnimal, ai = a ? course.animals.indexOf(a) : -1; if (a?.city) amb.hit(a.kind); else sfx.play('animal', 1, a?.kind); if (ai >= 0) { animalPulse[ai] = 1; animalHit(animalMeshes[ai]); const m = animalMeshes[ai].position; speak([m.x + sim.U[0] * .9, m.y + sim.U[1] * .9, m.z + sim.U[2] * .9], ANIMAL_SAY[a.kind] || '앗!'); } shake += .02;
        bursts.userData.emit(sim.p, 10, { colors: ['#ffffff', '#ffe9b0'], speed: 2.6, life: .5, gravity: 4, up: .5, spread: 1 }); textStatus((ANIMAL_SAY[a?.kind] || '앗!') + ' ' + (CITY_WHO[a?.kind] || '동물과') + ' 부딪혔어요.'); break;
      }
      case 'wall': sfx.play('wall', clamp(Math.hypot(...sim.v) / 10, 0, 1), sim.surfName); break;
      case 'bumper': {
        const b = sim.hitBumper, bi = b ? course.bumpers.indexOf(b) : -1; sfx.play('bumper', clamp(Math.hypot(...sim.v) / 7, .3, 1), b?.kind); if (bi >= 0) { bumperPulse[bi] = 1; bumperMeshes[bi].userData.hitT = sceneTime; } shake += .015;
        bursts.userData.emit(sim.p, 9, { colors: ['#ffffff', '#fff2b0', '#9fe3ff'], speed: 3, life: .45, gravity: 5, up: .4, spread: .9 }); break;
      }
      case 'spinner': sfx.play('spinner', .8); shake += .012; break;
      case 'land': sfx.play('land', clamp((sim.landSpeed || 3) / 9, 0, 1), sim.surfName); bursts.userData.emit(sim.p.map((x, i) => x - sim.U[i] * BALL * .8), 8, { colors: ['#ffffff', '#e8f0ff'], speed: 2.4, life: .5, gravity: 5, up: .5, spread: .5 }); break;
      case 'stop': setPower(0); textStatus('남은 길을 보고 다시 퍼팅하세요.'); break;
      case 'hazard': { // penalty area: OB = stroke and distance, water / lava / ice hole = drop before the point of entry
        const pn = sim.penalty, zd = ZONES[pn.kind]; shots++; sfx.play('hazard', 1, pn.kind); band.duck(1.1); shake += .04; flash = .5;
        bursts.userData.emit(pn.at, pn.kind === 'ob' ? 14 : 34, { colors: HAZ_COL[pn.kind] || HAZ_COL.ob, speed: pn.kind === 'ob' ? 2.5 : 4.6, life: .9, gravity: pn.kind === 'lava' ? 3 : 9, up: 1.2, spread: .7 });
        speak([pn.at[0] + sim.U[0] * .5, pn.at[1] + sim.U[1] * .5, pn.at[2] + sim.U[2] * .5], (pn.kind === 'ob' ? 'OB ' : '') + '+1타', 'pen');
        textStatus(pn.mode === 'ob' ? 'OB! 1벌타 · 쳤던 자리에서 다시 칩니다.' : zd.name + '! 1벌타 · 들어간 지점 바로 앞에 드롭합니다.');
        lastPenalty = { kind: pn.kind, mode: pn.mode, hole: n, shots };
        restoreSafe(sim, pn.mode === 'drop' ? pn.drop : null); trail.userData.clear(); if (pn.mode === 'ob') rig.init = true; if (navigator.vibrate) try { navigator.vibrate([30, 50, 30]); } catch { } break;
      }
      case 'zone': { // trap without a penalty
        const z = sim.zoneEnter; if (z?.kind === 'turbo' || z?.kind === 'super') { const S = z.kind === 'super'; sfx.play('boost'); textStatus(S ? '슈퍼 부스터! 쭉 갑니다!' : '부스터 가속!'); flash = S ? .7 : .4; rush = Math.max(rush, S ? 1 : .75); shake += S ? .05 : .02; if (S) { superT = 1.4; rig.fov += 5; } either('boost', 'boost'); break; } if (z?.kind === 'sway') { textStatus('출렁다리! 깃발이 기우는 쪽으로 공이 밀립니다.'); break; }
        const say = z && ZONE_SAY[z.kind]; if (!say) break; sfx.play('zone', 1, z.kind); textStatus(say[0]);
        bursts.userData.emit(sim.p.map((x, i) => x - sim.U[i] * BALL * .7), z.kind === 'wind' || z.kind === 'slick' ? 6 : 16, { colors: say[1], speed: 2.6, life: .55, gravity: 6, up: .7, spread: .8 }); break;
      }
      case 'ramp': sfx.play('spring'); textStatus('점프대! 날아갑니다!'); shake += .02; either('jump', 'jump'); break;
      case 'bump': sfx.play('land', .8, 'stone'); textStatus('덜컹! 턱을 넘었어요.'); shake += .02; break;
      case 'spring': sfx.play('spring'); textStatus('트램펄린! 공이 튀어 오릅니다.'); shake += .02; bursts.userData.emit(sim.p, 14, { colors: ['#ffffff', '#ff6f91', '#5aa9ff'], speed: 3.4, life: .6, gravity: 5, up: 1, spread: .9 }); break;
      case 'oob': { // fell off the course: OB (stroke and distance); in the waterfall valley it is a water hazard (drop where it went over)
        shots++; trail.userData.clear(); flash = .6;
        if (course.fall === 'water' && sim.relief) { sfx.play('hazard', 1, 'water'); textStatus('물에 빠졌어요! 워터 해저드 1벌타 · 떨어진 지점 앞에 드롭합니다.'); lastPenalty = { kind: 'water', mode: 'drop', hole: n, shots, fall: true }; restoreSafe(sim, sim.relief); }
        else { sfx.play('oob'); textStatus('OB! 코스 밖으로 떨어졌어요. 1벌타 · 쳤던 자리에서 다시 칩니다.'); lastPenalty = { kind: 'ob', mode: 'ob', hole: n, shots, fall: true }; restoreSafe(sim); }
        rig.init = true; break;
      }
    }
    try { npcEvent(e); } catch (err) { console.error(err); }
  }
}
function clearHoleSoon() { setTimeout(clearHole, 120); }
let lastPenalty = null, dbgHold = false;
// speech bubble over a point in the world (animal cries, penalty marks)
function speak(pos, text, cls = '', ms = 1150) {
  let q = projectFn(pos[0], pos[1], pos[2]);
  const npc = cls.startsWith('cha'); if (npc && cine) q = { x: W * .5, y: H * .24, off: true };
  if (npc && (!q || q.x < 30 || q.x > W - 30 || q.y < 60 || q.y > H - 10)) q = { x: W * .5, y: 150, off: true }; // he is out of view: speak from the top of the screen
  if (!q) return;
  for (const o of stage.querySelectorAll('.bubble.cha')) if (npc) o.remove();
  if (cls === 'gad') for (const o of stage.querySelectorAll('.bubble.gad')) o.remove();
  const el = document.createElement('div'); el.className = 'bubble ' + cls + (q.off ? ' off' : ''); el.textContent = text; el.style.left = clamp(q.x, npc ? 125 : 44, W - (npc ? 125 : 44)) + 'px'; el.style.top = clamp(q.y, npc ? (cine ? H * .24 : 110) : 46, H - 20) + 'px';
  stage.appendChild(el); setTimeout(() => el.remove(), ms);
}
// The two stand beside the course a little ahead of the ball, on opposite sides (beside the green when the ball is close). They never touch the ball.
function findSpot(s0, sides, avoid, any = false) {
  const tr = course.track; let best = null;
  for (const ds of [0, 1.5, -1.5, 3, -3, 5, -5, 8]) { // a stretch that is level ground, not a loop or a gap
    const sx = clamp(s0 + ds, 2, tr.length - 1), i = Math.round(sx / .25); if (!tr.GROUND[i] || tr.U[i * 3 + 1] < .8) continue;
    for (const side of sides) {
      const l = side * (tr.W[i] + 1.25), p = [tr.P[i * 3] + tr.R[i * 3] * l, tr.P[i * 3 + 1] + tr.R[i * 3 + 1] * l + .12, tr.P[i * 3 + 2] + tr.R[i * 3 + 2] * l];
      if (avoid && Math.hypot(p[0] - avoid[0], p[1] - avoid[1], p[2] - avoid[2]) < 2.6) continue;
      if (course.city) { if (!any && decor.userData.inHouse?.(p[0], p[2])) continue; const h = ground.height(p[0], p[2]) + .16; if (Math.abs(h - p[1]) < 1) p[1] = h; }
      let clear = 99; for (let k = 0; k < tr.n; k += 3) { if (Math.abs(k - i) < 22) continue; const d = Math.hypot(tr.P[k * 3] - p[0], (tr.P[k * 3 + 1] - p[1]) * .6, tr.P[k * 3 + 2] - p[2]) - tr.W[k]; if (d < clear) clear = d; }
      if (!best || clear > best.clear) best = { p, side, U: [tr.U[i * 3], tr.U[i * 3 + 1], tr.U[i * 3 + 2]], T: [tr.T[i * 3], tr.T[i * 3 + 1], tr.T[i * 3 + 2]], clear };
      if (clear > 1.2) return best;
    }
  }
  return best;
}
function placeNpcs(atCup = false) {
  if (!chacha) return; const cs = course.cup.s, bs = sim.s ?? 0, near = atCup || cs - bs < 9, s0 = near ? cs + .4 : Math.min(Math.max(bs + 5.5, 8), cs - 2); // past the tee sign
  const a = findSpot(s0, [-1, 1]) || (course.city ? findSpot(s0, [-1, 1], null, true) : null); if (!a) return; const spot = near || shots === 0 ? 'stand' : ['bench', 'cart', 'tree', 'stand'][(n + shots) % 4];
  chacha.userData.place(a.p, a.U, a.clear > 1.6 ? spot : 'stand', a.T); chacha.userData.face(sim.p, 1);
  const b = findSpot(near ? s0 : s0 + 1.5, [-a.side, a.side], a.p); if (b && kkae) { kkae.userData.place(b.p, b.U); kkae.userData.face(sim.p, 1); }
}
const toCup = () => Math.hypot(course.cup.pos[0] - sim.p[0], course.cup.pos[1] - sim.p[1], course.cup.pos[2] - sim.p[2]);
const cha = (key, force, tag) => cast.trigger('chacha', key, sceneTime, force, tag), kk = (key, force, tag) => cast.trigger('kkae', key, sceneTime, force, tag);
// moments that suit both: a coin decides who gets to speak first, the other one speaks only if the first stays quiet
const either = (kKey, cKey, first = .5, force = false) => Math.random() < first ? kk(kKey, force) || cha(cKey, force) : cha(cKey, force) || kk(kKey, force);
// reactions to what the physics reports (they comment; they never change the ball, the strokes or the clock)
function npcEvent(e) {
  const far = toCup();
  switch (e) {
    case 'rim': cha('puttMiss', false, 'HOLE_MISS'); shot.rim = true; break;
    case 'boost': either('boost', 'boost'); break;
    case 'wall': if (Math.hypot(...sim.v) > 4.5) cha('wall'); break;
    case 'bumper': case 'spinner': case 'animal': shot.hits++; cha('obstacle'); break;
    case 'land': if ((sim.landSpeed || 0) > 5 && !shot.gadget) either('jump', 'jump'); break;
    case 'secret': kk('secret', true); break;
    case 'gadgetFire': if (Math.random() < .6) kk('gadget', Math.random() < .6); else cha('gadget', Math.random() < .5); break;
    case 'hazard': case 'oob': { holePens++; shot.pen = true; placeNpcs(); const wet = lastPenalty && (lastPenalty.kind === 'water' || lastPenalty.kind === 'icehole'); if (Math.random() < .14 && cha('lostBall', true)) break; if (holePens >= 2 && Math.random() < .5) cha('repeat', true); else if (Math.random() < .4 && kk('cheerUp', true)) { /* a kind word instead of a tease */ } else cha(wet ? 'water' : 'out', Math.random() < .55); break; }
    case 'stop': {
      placeNpcs(); const gain = (sim.s ?? 0) - shotFrom, onGreen = (sim.s ?? 0) >= course.cup.cushion[0];
      if (onGreen && shots === 1) { banner('<small>GREEN IN ONE</small><b>원온!</b><span>남은 거리 ' + far.toFixed(1) + 'm · 넣으면 ' + scoreName(2, course.par) + '</span>', 2400); sfx.fanfare('par'); bursts.userData.emit(sim.p, 40, { colors: ['#ffd23f', '#ffffff', '#7dff9b'], speed: 4.5, life: 1, gravity: 6, up: 1, spread: .8 }); if (kk('greenInOne', true)) break; }
      const passed = course.spinners.some(q => q.s > shotFrom && q.s < sim.s) || course.animals.some(q => q.axis !== 's' && q.s > shotFrom && q.s < sim.s);
      if (!shot.pen && (far < 2.2 && gain > 6 ? kk('accurate') : passed && !shot.hits && gain > 6 ? kk('passObstacle') : gain > 10 ? kk('goodShot') : null)) break;
      if (shot.cup0 < 3.6) cha('puttMiss', false, far < .7 ? 'NEAR_MISS' : (sim.s ?? 0) > course.cup.s + .3 ? 'ROLL_PAST_HOLE' : 'SHORT_PUTT_MISS'); else if (Math.abs(gain) < 2.5 && far > 3) cha('weak'); else if (far < 2.5) either('putt', 'shortPutt'); else if (far < 7) either('putt', 'prePutt'); break;
    }
  }
}
// things they notice over time: dawdling, long aiming, the clock, a ball creeping up to the hole
function npcWatch(dt) {
  if (canAim() && !drag) { idleT += dt; if (idleT > (shots === 0 ? 5 : 8)) { either('wait', 'delay'); idleT = -8; } } else if (idleT > 0) idleT = 0;
  if (drag) { drag.t0 ??= sceneTime; if (!drag.said && sceneTime - drag.t0 > 1.5) { drag.said = true; either('aim', drag.power < .3 ? 'aimPower' : Math.random() < .5 ? 'aimDir' : 'aimPower', .35); } }
  if (timing && remaining <= 10 && remaining > 0 && !time10Said) { time10Said = true; either('hurry', 'time10', .5, Math.random() < .5); }
  if (sim.phase === 'rolling' && sim.grounded) { const sp = Math.hypot(...sim.v), d = toCup(); if (!nearSaid && sp < 3.2 && d < 1.7) { nearSaid = true; either('nearCup', 'nearCup'); } else if (!rollSaid && d < 7 && d > 2.5 && sp < 7) { rollSaid = true; either('roll', 'roll'); } }
}
// who looks where: at the ball, at the hole he is pointing to, after a lost ball, or at the player (the camera)
function npcLook() {
  const cam = [camera.position.x, camera.position.y, camera.position.z], L = chacha.userData.look;
  chacha.userData.face(cine ? (L === 'cup' ? course.cup.pos : cam) : L === 'far' && sim.penalty ? sim.penalty.at : L === 'player' ? cam : L === 'cup' ? course.cup.pos : sim.p, cine ? .2 : .12); kkae.userData.face(cine ? cam : sim.p, cine ? .2 : .12);
}
// the face of each character for the result card, cut from its picture
function portrait(who, pose = 'idle') { return portraits[who + pose] ??= faceImage(who, pose); }
Promise.all([pictureReady('chacha'), pictureReady('kkae'), pictureReady('clubhouse')]).then(loadPoses);
const npcSays = (who, line) => !line ? '' : '<div class="chaSay ' + who + '">' + (portrait(who, line.pose) ? '<img alt="' + NPC_NAME[who] + '" src="' + portrait(who, line.pose) + '">' : '<span class="chaFace">' + (who === 'kkae' ? '👑' : '🕶️') + '</span>') + '<div><small>' + NPC_NAME[who] + '의 한마디</small><b>"' + line.text + '"</b></div></div>';
// ---------------------------------------------------------------- scorecard
// fail = strokes on the hole that ran out of time (null while playing)
function scorecardHTML(fail = null) {
  const done = results.length, mmss = v => String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(Math.floor(v % 60)).padStart(2, '0');
  const cell = i => {
    if (i < done) { const s = results[i], d = s - holePar(i), c = s === 1 ? 'ho' : d <= -2 ? 'eg' : d === -1 ? 'bd' : d === 0 ? 'pr' : d === 1 ? 'bg' : 'db'; return '<td><i class="sc ' + c + '">' + s + '</i></td>'; }
    if (i === done && fail != null) return '<td><i class="sc x">' + fail + '</i></td>';
    return '<td class="e">' + (i === done && fail == null && active ? '<i class="sc now">' + shots + '</i>' : '–') + '</td>';
  };
  const half = (a, label, sum) => {
    const idx = [...Array(9)].map((_, k) => a + k), played = idx.filter(i => i < done), sc = played.reduce((q, i) => q + results[i], 0) + (fail != null && R.id === 'adventure' && done >= a && done < a + 9 ? fail : 0);
    return '<div class="scHalf"><small>' + label + '</small><table><tr><th>HOLE</th>' + idx.map(i => '<td>' + (i % 18 + 1) + '</td>').join('') + '<td class="t">' + sum + '</td></tr><tr><th>PAR</th>' + idx.map(i => '<td>' + holePar(i) + '</td>').join('') + '<td class="t">' + idx.reduce((q, i) => q + holePar(i), 0) + '</td></tr><tr class="s"><th>SCORE</th>' + idx.map(cell).join('') + '<td class="t">' + (played.length || (fail != null && done >= a && done < a + 9) ? sc : '–') + '</td></tr>' + (R.id === 'adventure' ? '' : '<tr class="cu"><th>누적</th>' + idx.map(i => '<td>' + (i < done ? results.slice(0, i + 1).reduce((q, v) => q + v, 0) : '') + '</td>').join('') + '<td class="t"></td></tr>') + '</table></div>';
  };
  const strokes = results.reduce((q, v) => q + v, 0) + (R.id === 'adventure' ? fail ?? 0 : 0), part = (a, t) => '<div class="scCourse">' + t + '</div>' + half(a, 'FRONT 9 · 전반', 'OUT') + half(a + 9, 'BACK 9 · 후반', 'IN');
  return '<div class="scard"><div class="scTop"><b>⛳ 골프는 열정!</b><span>' + (R.id === 'adventure' ? '' : R.name + ' · ') + 'SCORECARD · PAR ' + R.par + '</span></div>'
    + '<div class="scStats"><div><small>진행 홀</small><b>' + done + ' / ' + H_N() + '</b></div><div><small>총 타수</small><b>' + strokes + '</b></div><div><small>스코어</small><b class="gold">' + (done ? fmtPar(overPar()) : '–') + '</b></div><div><small>홀인원</small><b>' + results.filter(v => v === 1).length + '</b></div></div>'
    + '<div class="scBody">' + (H_N() > 18 ? part(0, 'ADVENTURE GOLF') + part(18, 'CITY GOLF') : half(0, 'FRONT 9 · 전반', 'OUT') + half(9, 'BACK 9 · 후반', 'IN')) + '</div>'
    + '<div class="scLegend"><span><i class="sc ho">1</i>홀인원</span><span><i class="sc eg"></i>이글</span><span><i class="sc bd"></i>버디</span><span><i class="sc bg"></i>보기</span><span><i class="sc db"></i>더블+</span><span><i class="sc x"></i>시간 초과</span></div>'
    + '<div class="scFoot"><span>⏱ 누적 플레이 시간 <b>' + mmss(playTime) + '</b></span><span id="scRank">🏆 현재 순위 <b>–</b></span></div></div>';
}
// where this round would stand on the server-wide board right now (holes cleared first, then fewer strokes)
async function fillRank(cleared, strokes, final = false) {
  try {
    const data = await window.WinterExtras.board(R.id), el = $('scRank'), ms = playTime * 1000; if (!el || !Array.isArray(data.entries)) return;
    const better = data.entries.filter(e => { const c = e.cleared ?? e.holesCleared ?? e.holes_cleared ?? 0, t = e.total ?? e.strokes ?? e.totalStrokes ?? e.total_strokes ?? 0; return c > cleared || (c === cleared && (t < strokes || (R.id !== 'adventure' && t === strokes && (e.play_ms ?? 0) <= ms))); }).length;
    el.innerHTML = '🏆 현재 순위 <b>' + (better >= data.entries.length && (data.count ?? 0) > better ? better + '위 밖' : (better + 1) + '위 / ' + ((data.count ?? data.entries.length) + 1) + '명') + '</b>';
    if (final && cast.on('chacha')) { const key = better === 0 ? 'first' : better >= (data.count ?? data.entries.length) ? 'last' : null, line = key && cast.pick('chacha', key), form = $('scoreForm'); if (line && form) form.insertAdjacentHTML('beforebegin', npcSays('chacha', line)); }
  } catch { }
}
function openCard() {
  if (modalKind || cel.playing || !course || (sim && sim.phase === 'rolling')) return; cancelDrag();
  show('card', scorecardHTML() + '<button class="primary" id="closeCard">계속하기</button>'); $('closeCard').onclick = close; fillRank(results.length, results.reduce((q, v) => q + v, 0));
}
function animalHit(mesh) { hurtAnimal(mesh); }
let flash = 0;

// ---------------------------------------------------------------- visuals per frame
function updateVisuals(dt) {
  const t = sceneTime;
  if (sinkT > 0) { // the ball rolls to the middle of the hole, then drops in
    sinkT += dt; const c = course.cup, U = c.U, t1 = .11, t2 = Math.max(0, sinkT - t1), e = clamp(sinkT / t1, 0, 1), top = [c.pos[0] + U[0] * BALL, c.pos[1] + U[1] * BALL, c.pos[2] + U[2] * BALL];
    if (sinkT < t1 && sinkFrom) ball.position.set(mix(sinkFrom.x, top[0], e), mix(sinkFrom.y, top[1], e), mix(sinkFrom.z, top[2], e));
    else { const d = Math.min(.6, 4.9 * t2 * t2); ball.position.set(top[0] - U[0] * d, top[1] - U[1] * d, top[2] - U[2] * d); }
    ball.scale.setScalar(VIS * clamp(1 - (t2 - .22) * 4, 0, 1));
  } else {
    ball.position.set(sim.p[0], sim.p[1], sim.p[2]); ball.scale.setScalar(sim.hold > 0 ? .001 : VIS); if (sim.phase === 'rolling') spinBall(ball, sim.v, sim.U, dt, sim.grounded);
    if (sim.inLip && sim.phase === 'rolling') { const c = course.cup, d0 = sim.p[0] - c.pos[0], d1 = sim.p[1] - c.pos[1], d2 = sim.p[2] - c.pos[2], hv = d0 * c.U[0] + d1 * c.U[1] + d2 * c.U[2], r = Math.hypot(d0 - hv * c.U[0], d1 - hv * c.U[1], d2 - hv * c.U[2]), dip = clamp(1 - r / LIP_ZONE, 0, 1) * .09; ball.position.x -= c.U[0] * dip; ball.position.y -= c.U[1] * dip; ball.position.z -= c.U[2] * dip; }
    if (drag && drag.power > .05) { const a = .006 + .03 * drag.power * drag.power; ball.position.x += (Math.random() - .5) * a; ball.position.y += (Math.random() - .5) * a; ball.position.z += (Math.random() - .5) * a; } // the ball trembles as power builds
  }
  charge.userData.update(drag ? drag.power : 0, sim.p, sim.U, dt, !!drag && drag.power > .03 && sinkT <= 0, powerColor(drag ? drag.power : 0));
  bumperMeshes.forEach((m, i) => { const q = bumperPulse[i] || 0; if (q > 0) { bumperPulse[i] = Math.max(0, q - dt * 3.5); const w = Math.sin(q * Math.PI) ; m.scale.set(1 + .2 * w, 1 - .14 * w, 1 + .2 * w); } else if (m.scale.x !== 1) m.scale.set(1, 1, 1); });
  animalMeshes.forEach((m, i) => { const q = animalPulse[i] || 0; if (q > 0) { animalPulse[i] = Math.max(0, q - dt * 3); const w = Math.sin(q * Math.PI); m.scale.set(1 + .18 * w, 1 - .16 * w, 1 + .18 * w); } else if (m.scale.x !== 1) m.scale.set(1, 1, 1); });
  const showRing = sim.phase === 'ready' && active && sinkT <= 0 && introT < 0 && !drag;
  readyRing.visible = showRing || (!!drag);
  if (readyRing.visible) { const U = sim.U, pulse = 1 + .12 * Math.sin(t * 4.5); readyRing.scale.setScalar(pulse); readyRing.position.set(sim.p[0] - U[0] * (BALL - .03), sim.p[1] - U[1] * (BALL - .03), sim.p[2] - U[2] * (BALL - .03)); readyRing.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(U[0], U[1], U[2])); }
  { const go = sim.phase === 'rolling', sp = go ? Math.hypot(...sim.v) : 0; punch = go ? Math.max(0, punch - dt * 1.6) : 0; rush = Math.max(0, rush - dt * (sp < 7 ? 3 : .6)); trail.userData.update(sim.p, camera, THEMES[themeKey].accent, sp > 2, dt, Math.max(punch, rush)); }
  course.animals.forEach((a, i) => { animalState(course, a, sim.clock, a._st); if (a.city) updateMover(animalMeshes[i], a, a._st, t); else updateAnimal(animalMeshes[i], a._st, t); });
  if (course.city) {
    decor.userData.update(t, dt, sim.p, sim.phase === 'rolling', sim.clock); decor.userData.extra?.(t); zones2.userData.update(t, sim.clock);
    const sc = decor.userData.screen; if (sc) { const a = sc.side([camera.position.x, 0, camera.position.z]), b = sc.side(introT >= 0 ? [rig.look.x, 0, rig.look.z] : sim.p); sc.front.visible = a * b > 0 || Math.max(Math.abs(a), Math.abs(b)) > 30; sc.mat.uniforms.op.value = sc.end && b > -16 ? .3 : 1; } if (sc && !screenHit && sim.phase === 'rolling' && (sim.s ?? 0) > sc.s && Math.abs((sim.s ?? 0) - sc.s) < 3) { screenHit = true; sc.mat.uniforms.hit.value = t; amb.screen(); flash = .5; bursts.userData.emit(sim.p, 40, { colors: ['#9fe3ff', '#ffffff', '#7fe04a'], speed: 5, life: .8, gravity: 1, up: .4, spread: 1.2 }); }
    if (superT > 0) { superT -= dt; if (sim.phase === 'rolling') bursts.userData.emit(sim.p, 3, { colors: ['#ff8ad0', '#ffe45e', '#ffffff'], speed: .5, life: .55, gravity: 0, up: .1, spread: .35 }); else superT = 0; }
  }
  course.spinners.forEach((sp, i) => { spinnerMeshes[i].userData.arms.rotation.y = spinnerAngle(sp, sim.clock); });
  bumperMeshes.forEach(m => { const u = m.userData, ht = t - (u.hitT ?? -9); if (u.spin) u.spin.rotation.y = t * 1.5; if (u.swing) u.swing.rotation.z = ht < 2.5 ? Math.sin(ht * 11) * .55 * Math.exp(-ht * 1.8) : 0; if (u.bob) { u.bob.position.x = Math.sin(t * 1.3) * .05; u.bob.position.z = Math.cos(t * 1.1) * .04; } if (u.flash) u.flash.material.emissiveIntensity = .8 + 2.4 * Math.exp(-Math.max(0, ht) * 6); });
  props.userData.update(t); boost.userData.update(t); hazards.userData.update(t); gadgetMeshes.forEach(m => m.userData.update(t, camera)); if (chacha && kkae) { npcLook(); if (chacha.visible) chacha.userData.update(t, dt, camera, sfx.voiceLevel('chacha')); if (kkae.visible) kkae.userData.update(t, dt, camera, sfx.voiceLevel('kkae')); } ambient.userData.update(dt, camera, t); bursts.userData.update(dt);
  if (water) water.uniforms.t.value = t; sky.material.uniforms.t.value = t; filmTick(t); sky.position.copy(camera.position);
  // follow-shadow light
  sun.target.position.set(sim.p[0], sim.p[1], sim.p[2]); sun.position.set(sim.p[0] + THEMES[themeKey].sunDir[0] * 30, sim.p[1] + THEMES[themeKey].sunDir[1] * 30, sim.p[2] + THEMES[themeKey].sunDir[2] * 30); sun.target.updateMatrixWorld();
  $('flash').style.opacity = flash; flash = Math.max(0, flash - dt * 2.2);
  stage.style.setProperty('--speed', clamp((Math.hypot(...sim.v) - 8) / 10, 0, 1).toFixed(2));
}

// ---------------------------------------------------------------- main loop
let fpsAcc = 0, fpsN = 0, qualityChecked = 0, warm = 0;
function frame(tms) {
  if (stickOpen()) { prevTime = 0; requestAnimationFrame(frame); return; } // the one-finger game is on the screen: this one rests
  if (window.StudioIntro?.covering && warm++ > 2) { prevTime = tms; requestAnimationFrame(frame); return; } // behind the maker's opening: a few frames to get ready, then no work until it is nearly over
  const raw = prevTime ? Math.max(0, (tms - prevTime) / 1000) : 0, dt = Math.min(raw, .05); prevTime = tms; sceneTime += dt;
  if (course && renderer) {
    if (sizeDirty && drag && Math.abs(canvas.clientWidth - W) > 1) cancelDrag();
    if (sizeDirty && !drag) resize(); // a small change of height waits until the finger lifts
    if (active && !document.hidden) {
      if (introT >= 0 && !modalKind) { const skipped = introT >= 1; introT += dt / (CALM || !tour ? course.city ? 4 : 2.2 : tour.dur); if (introT >= 1) { introT = -1; timing = true; textStatus('공을 뒤로 당겼다가 놓으세요.'); rig.init = !skipped; const h0 = n; setTimeout(() => { if (n !== h0 || !active || modalKind) return; if (n === 0 && results.length === 0) cha('start', true); else if (Math.random() < .5) cha('start'); else kk('hello'); }, 1300); } }
      if (timing && !modalKind && !window.WinterExtras?.isRankingOpen()) { if (sim.phase === 'ready') remaining = Math.max(0, remaining - Math.min(raw, 1)); if (hitStop <= 0) playTime += Math.min(raw, 1); if (remaining <= 0) endGame('timeout'); }
    }
    if (!modalKind && !window.WinterExtras?.isRankingOpen() && !document.hidden) {
      if (hitStop > 0) hitStop -= dt; else acc += dt; let guard = 0; // the ball, the traffic and the clock of the shot wait together
      while (acc >= DT && guard++ < 14) { const ev = step(sim, DT); acc -= DT; if (ev.length) { handleEvents(ev); if (sim.phase !== 'rolling') break; } }
      if (acc > DT * 14) acc = 0;
    } else acc = 0;
    if (opening && openView) { openView.frame(W, H, sceneTime, dt, sfx); renderer.render(openView.scene, openView.camera); requestAnimationFrame(frame); return; }
    amb.update(dt, active && !modalKind && !document.hidden, sfx.voiceLevel('chacha') + sfx.voiceLevel('kkae') > .02);
    if (active && !modalKind) npcWatch(dt);
    if (drag && sim.phase !== 'ready') cancelDrag();
    refreshPreview();
    if (!drag && !dbgHold) updateCamera(dt);
    updateVisuals(dt);
    xray.update(dt, active && introT < 0 && !cine && sinkT <= 0 && (rig.loopW || 0) < .3 && blocked(course, camera.position, sim.p, sim.U, ground?.height, decor?.userData.trees), sim.p, sim.U);
    if (sceneTime - lastHud > .12) { lastHud = sceneTime; hud(); }
    // adaptive quality (before drawing, because it also resizes the canvas): drop a level when the first seconds average below ~38fps
    if (!drag && qualityChecked < 2 && sceneTime > 2 && raw > 0) { fpsAcc += raw; fpsN++; if (fpsN >= 90) { const avg = fpsAcc / fpsN; fpsAcc = fpsN = 0; qualityChecked++; if (avg > .027 && quality !== 'low') { quality = quality === 'high' ? 'mid' : 'low'; applyQuality(); } } }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- menus
$('help').onclick = () => { if (modalKind || cel.playing || (sim && sim.phase === 'rolling')) return; cancelDrag(); show('help', '<h2>게임 방법</h2><ul><li>공 뒤쪽으로 화면을 당겼다가 놓으면 발사합니다. 화살표 방향·색이 방향과 세기입니다.</li><li><b>시점 이동</b>: 👁 버튼을 켜고 드래그하거나, 두 손가락으로 움직이세요(PC는 마우스 오른쪽 드래그·휠·방향키). 위로 밀면 홀 방향으로 나아가고, 🏁는 홀 보기, 🎯는 공으로 돌아가기입니다.</li><li>부스터, 점프대, 루프, 나선, 포털과 움직이는 동물을 이용하세요.</li><li><b>PAR</b>: 전장 75m 이하는 PAR 3, 95m 이하는 PAR 4, 그보다 길면 PAR 5입니다(어드벤처). 두 코스 모두 18홀 합계 PAR 72이고, 홀마다 홀인원·이글·버디·파·보기로 표시됩니다.</li><li><b>OB (흰 말뚝·빨간 빗금, 코스 밖으로 떨어짐)</b>: 1벌타를 받고 쳤던 자리에서 다시 칩니다.</li><li><b>해저드 (물·용암·얼음 구멍)</b>: 1벌타를 받고 공이 들어간 지점 바로 앞에 드롭합니다. 폭포의 계곡에서는 다리에서 떨어져도 워터 해저드로 처리합니다.</li><li><b>벌타 없는 함정</b>: 벙커·진흙·눈밭은 공이 느려지고, 미끄러운 구간은 잘 멈추지 않으며, 바람과 컨베이어는 공을 밀고, 트램펄린은 튕겨 올립니다.</li><li><b>병맛 장치</b>: 방귀 돼지·후라이팬·변기 대포·재채기 하마·빤스 새총·뚫어뻥 로켓에 공을 넣으면 날려 보내 줍니다. 노란 고리(⛳)는 그린 쪽, 파란 고리(⏩)는 앞쪽입니다. 들어간 위치와 속도에 따라 떨어지는 곳이 조금씩 달라집니다.</li><li>모든 홀은 장치를 타면 원온이나 홀인원이 나올 수 있고, 티 근처에는 숨은 지름길도 있습니다.</li><li><b>점선</b>은 공이 처음 굴러갈 길입니다. 경사와 벽까지 계산해 보여 주지만 뒤쪽은 직접 읽어야 합니다.</li><li><b>시티 코스</b>: 노란 화살표는 부스터, 분홍 화살표는 슈퍼 부스터, 줄무늬 판은 점프대나 과속방지턱입니다. 노란 고리가 있는 차와 사람은 공을 튕겨 냅니다. 신호등이 초록일 때 건너세요.</li><li><b>제한시간</b>: 어드벤처 1–6홀 50초, 7–12홀 45초, 13–18홀 40초 / 시티 PAR 3 60초, PAR 4 75초, PAR 5 90초. 시간 안에 홀인하지 못하면 즉시 종료됩니다.</li><li>통과한 홀 수가 우선, 동률이면 누적 타수가 적은 순입니다. 시티와 36홀은 타수까지 같으면 플레이 시간이 짧은 순입니다. 순위표는 코스마다 따로 있습니다.</li></ul><button class="primary" id="closeHelp">계속하기</button>'); $('closeHelp').onclick = close; };
$('restart').onclick = () => { if (modalKind || cel.playing) return; cancelDrag(); show('restart', '<h2>새로운 도전</h2><p>현재 진행 기록이 초기화됩니다.</p><button id="yes" class="primary">새로 시작</button><button id="other" class="secondary">다른 코스 고르기</button><button id="no" class="secondary">계속하기</button>'); $('yes').onclick = reset; $('other').onclick = () => { showOpening(); showPicker(); }; $('no').onclick = close; };
$('cardBtn').onclick = openCard;
// ---- characters on / off and how talkative they are
for (const [who, id, store, hi] of [['chacha', 'chaSelect', 'golfAdvChacha', 'start'], ['kkae', 'kkaeSelect', 'golfAdvKkae', 'hello']]) { const el = $(id); if (!el) continue; el.value = cast.mode[who]; el.onchange = () => { cast.setMode(who, el.value); try { localStorage.setItem(store, cast.mode[who]); } catch { } const g = npcOf(who); if (g) g.visible = cast.on(who); if (cast.on(who) && active) cast.trigger(who, hi, sceneTime, true); }; }
// ---- sound mixer: music, effects and each character have their own volume
function openMixer(fromPause = false) {
  if (!fromPause && (modalKind || cel.playing || (sim && sim.phase === 'rolling'))) return; cancelDrag(); sfx.unlock();
  const rows = [['music', '🎵 배경음악'], ['fx', '⛳ 게임 효과음'], ['chacha', '🕶️ 차차 구찌 음성'], ['kkae', '👑 깨공주 음성']];
  show('mixer', '<h2>🎚 소리 설정</h2><div class="mixer">' + rows.map(([k, l]) => '<label for="vol-' + k + '">' + l + '<output id="out-' + k + '">' + Math.round(sfx.vols[k]) + '</output></label><input type="range" id="vol-' + k + '" min="0" max="100" step="5" value="' + sfx.vols[k] + '">').join('') + '</div><div class="mySongs"><b>📂 내 음악 넣기</b><p>이 기기에 있는 mp3·m4a 파일을 골라 배경음악으로 틉니다. 이 기기에서만 들리고 인터넷에 올라가지 않아요.</p><ul id="mySongs"></ul><input type="file" id="mySongFile" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav,.flac" multiple hidden><button class="secondary" id="mySongAdd">음악 파일 고르기</button><div id="mySongMsg" role="status"></div></div><button class="secondary" id="mixReset">기본값으로</button><button class="primary" id="mixClose">' + (fromPause ? '일시정지로 돌아가기' : '계속하기') + '</button>');
  const apply = (k, v, hear) => { sfx.setVolume(k, v); $('out-' + k).textContent = Math.round(v); $('vol-' + k).value = v; if (k === 'music') window.WinterExtras?.setMusicVolume(sfx.gainOf('music')); try { localStorage.setItem('golfAdvVols', JSON.stringify(sfx.vols)); } catch { } if (!hear) return; if (k === 'fx') sfx.play('sink', 1); else if (k !== 'music') sfx.npcSay(k, k === 'kkae' ? 'birdie' : 'start', 1, k === 'kkae' ? 'cheer' : 'talk', clipFor(k, k === 'kkae' ? 'birdie' : 'start')); };
  for (const [k] of rows) { const el = $('vol-' + k); el.oninput = () => apply(k, +el.value, false); el.onchange = () => apply(k, +el.value, true); }
  songList(); $('mySongAdd').onclick = () => $('mySongFile').click();
  $('mySongFile').onchange = async e => {
    const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; const b = $('mySongAdd'), say = t => { const m = $('mySongMsg'); if (m) m.textContent = t; }; b.disabled = true; say('음악을 확인하는 중…');
    try { const r = await window.WinterExtras.addSongs(files); say([r.added ? r.added + '곡을 넣었어요.' + (r.kept ? '' : ' 이 창에서는 저장이 안 돼서, 창을 닫으면 다시 넣어야 해요.') : '', ...r.bad].filter(Boolean).join(' · ')); } catch { say('음악을 넣지 못했어요. 다시 해 주세요.'); }
    b.disabled = false; songList();
  };
  $('mixReset').onclick = () => rows.forEach(([k]) => apply(k, 70, false)); $('mixClose').onclick = () => { close(); if (fromPause) openPause(); };
}
// the songs of this device, each with a button to take it out again
function songList() { const u = $('mySongs'); if (!u) return; u.replaceChildren(...window.WinterExtras.mySongs().map(s => { const li = document.createElement('li'), t = document.createElement('span'), x = document.createElement('button'); t.textContent = '🎵 ' + s.title; x.textContent = '✕'; x.setAttribute('aria-label', s.title + ' 빼기'); x.onclick = async () => { await window.WinterExtras.removeSong(s); songList(); }; li.append(t, x); return li; })); }
$('mixBtn').onclick = () => openMixer();
window.GolfMyMusic = () => { openMixer(); if (modalKind === 'mixer') $('mySongAdd').scrollIntoView({ block: 'center' }); else textStatus('공이 멈춘 뒤에 다시 눌러 주세요.'); };
$('settingsBtn').addEventListener('click', e => { if (drag) e.preventDefault(); });
const qSel = $('qualitySelect'); if (qSel) { qSel.value = quality; qSel.onchange = () => { quality = qSel.value; try { localStorage.setItem('golfAdvQuality', quality); } catch { } applyQuality(); if (course) { const keepSim = sim; buildScene(); } }; }

// ---------------------------------------------------------------- boot
function boot() {
  cast.load(); window.WinterExtras?.setMusicVolume(sfx.gainOf('music'));
  course = buildHole(0); computeRailZones(course); sim = makeSim(course); remaining = limit();
  if (!renderer) { show('nogl', '<div class="medal">⚠️</div><h2>3D를 실행할 수 없어요</h2><p>이 브라우저는 WebGL을 지원하지 않습니다.<br>최신 Chrome · Safari · Edge에서 열어주세요.</p>'); window.StudioIntro?.ready(); return; }
  applyQuality();
  showOpening();
  requestAnimationFrame(frame);
  window.StudioIntro?.ready(); // the maker's opening may give way to the menu
}
// debugging / automated test hooks (no effect on play)
window.GolfDebug = {
  get state() { return { n, shots, remaining, phase: sim?.phase, results: results.slice(), active, modalKind, quality, introT, s: sim?.s, grounded: sim?.grounded, p: sim?.p?.slice(), vel: sim?.v?.slice() }; },
  startHole: i => { results = []; startHole(i); introT = 1; }, setRound: id => { R = ROUNDS[id]; localBest = bestOf(id); }, startRound, showPicker, get round() { return R.id; }, decor: () => decor, amb, setResults: v => { results = v.slice(); }, setIntro: v => { introT = v; }, clear: k => { shots = k; sim.phase = 'sunk'; active = true; clearHole(); }, end: endGame, setPlayTime: v => { playTime = v; }, skipIntro: () => { introT = 1; },
  shoot: (dir, power) => shoot(dir, power), course: () => course, sim: () => sim, setRemaining: v => { remaining = v; },
  setQuality: q => { quality = q; applyQuality(); buildScene(); }, camera, aimDirection, projectFn,
  get openView() { return openView; }, loseTime: () => { remaining = .01; }, view, band, sfx, openPause, resumeGame, speak, cast, cel, chacha: () => chacha, kkae: () => kkae, get cine() { return cine; }, playScene, openMixer, endPreview: () => aim?.userData.path.count, holdCamera: v => { dbgHold = !!v; }, openCard, get playTime() { return playTime; }, get lastPenalty() { return lastPenalty; }, get lastShot() { return lastShot; }, get info() { return renderer ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, quality } : null; },
};
boot();
