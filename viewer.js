import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { buildHouse, ROOMS, floorAt, offStreet } from './house.js';
import { loadTextures } from './materials.js';
import { loadProps, unpack } from './props.js';

const $ = id => document.getElementById(id), stage = $('stage');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const progress = (p, s) => { $('bar').style.width = p + '%'; $('step').textContent = s; return new Promise(r => setTimeout(r, 30)); };

const MOODS = {
  day: { sun: [.4933, .6947, -.5235], sunColor: 0xfff2de, sunPower: 4.2, sky: 1.25, exposure: 1.0, lamps: 0, hex: 2.2, gums: 0xc9d4b0 },
  dusk: { sun: [-.9482, .225, -.2242], sunColor: 0xffa861, sunPower: 3.0, sky: .75, exposure: 1.25, lamps: 1, hex: 2.2, gums: 0x8f7a68 },
};
// agxPunch: three's AgX is deliberately flat, so add the contrast and colour a camera would
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );', 'color = agxDefaultContrastApprox( color ); { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = max( vec3( 0. ), l + ( pow( color, vec3( 1.22 ) ) * 1.06 - l ) * 1.17 ); }');
const GLOW = { lamp: 5, bulb: 3, shade: 1.3, led: 5, fairy: 2.4 };
const SHOTS = [['street', 'From the street', 'Morning sun on the entry, garage door up'], ['deck', 'Back deck', 'The 4.2 x 3.0 m deck, wrapping around the living room corner'], ['living', 'Living', 'Sofa, fluted tables and dining beyond'], ['dining', 'Dining', 'Travertine table and twin-bar pendant'], ['kitchen', 'Kitchen', 'Peninsula, open shelves and black fridge'], ['garage', 'Garage', 'Workbench, racks and the bike'], ['study', 'Study', 'Black sit-stand desk, timber TV wall and quilted lounge'], ['bed1', 'Bed 1', 'Main bedroom, morning'], ['cutaway', 'Roof off', 'The whole plan, furnished']];
$('shots').innerHTML = SHOTS.map(([f, t, c]) => `<figure><img loading="lazy" src="photo-${f}.jpg" alt="${t}: ${c}"><figcaption><b>${t}.</b> ${c}</figcaption></figure>`).join('');

let renderer, scene, camera, orbit, H, mood = 'day', mode = 'orbit', view = 'street', dirty = true, fly = null, lawn, capMesh, light, mirrors = [], lit = [], grid;
const sun = new THREE.DirectionalLight(), clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100), mats = [], maps = {};
const look = { yaw: 0, pitch: 0, ty: 0, tp: 0 }, vel = { x: 0, z: 0 }, keys = new Set(), stick = { x: 0, y: 0 };
const EYE = 1.52, SPEED = 1.35;

// ---------- light: every surface takes its diffuse light from the bake, and reflects a picture of the room it is in ----------
const BOX = [[[1.13, 0, 6.31], [10.77, 2.4, 10.81], [5.4, 1.25, 8.55]], [[8.35, .2, .13], [14.40, 2.6, 3.13], [11.2, 1.45, 1.75]]];
const pu = { probeA: { value: null }, probeB: { value: null }, probeOn: { value: 0 }, bMin: { value: BOX.map(b => new THREE.Vector3(...b[0])) }, bMax: { value: BOX.map(b => new THREE.Vector3(...b[1])) }, bAt: { value: BOX.map(b => new THREE.Vector3(...b[2])) } };
const PROBE = `
uniform sampler2D probeA, probeB; uniform float probeOn; uniform vec3 bMin[2], bMax[2], bAt[2]; varying vec3 vWP;
bool within(vec3 p, int i) { return all(greaterThan(p, bMin[i] - .12)) && all(lessThan(p, bMax[i] + .12)); }
vec3 boxed(vec3 r, vec3 a, vec3 b, vec3 c) { vec3 p = clamp(vWP, a + .01, b - .01), t = max((b - p) / r, (a - p) / r); return p + r * min(min(t.x, t.y), t.z) - c; }
vec3 roomReflection(vec3 view, vec3 n, float rough, float baked) {
  vec3 r = reflect(-view, n); r = normalize(mix(r, n, rough * rough)); r = inverseTransformDirection(r, viewMatrix); r += vec3(1e-5);
  float shade = smoothstep(.0, .30, baked);
  if (probeOn > .5 && within(vWP, 0)) return textureCubeUV(probeA, boxed(r, bMin[0], bMax[0], bAt[0]), rough).rgb * shade;
  if (probeOn > .5 && within(vWP, 1)) return textureCubeUV(probeB, boxed(r, bMin[1], bMax[1], bAt[1]), rough).rgb * shade;
  vec3 sky = textureCubeUV(envMap, r, rough).rgb * envMapIntensity; bool inside = vWP.y < 2.42 && INSIDE;
  return inside ? vec3(dot(sky, vec3(.333))) * smoothstep(.0, 1.1, baked) * .6 : sky * smoothstep(.0, .5, baked);
}`.replace('INSIDE', '(vWP.x > 1.1 && vWP.x < 10.8 && vWP.z > 6.25 && vWP.z < 10.85 || vWP.x > 4.33 && vWP.x < 10.8 && vWP.z > .1 && vWP.z < 6.4 || vWP.x > 1.1 && vWP.x < 9.6 && vWP.z > 10.8 && vWP.z < 12.44 || vWP.x > 1.1 && vWP.x < 6.8 && vWP.z > 12. && vWP.z < 13.94)');
function patch(m, set) {
  const verts = set === 'none' || set === 'props';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, pu);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + (verts ? ' attribute vec3 vl; varying vec3 vL;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.)).xyz;' + (verts ? ` vL = pow(vl, vec3(2.2)) * ${(light.scale.verts * Math.PI).toFixed(4)};` : ''));
    const c = THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '').replace(/radiance \+= getIBLRadiance\([^;]*;/, '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (verts ? 'varying vec3 vL;' : '')).replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PROBE)
      .replace('#include <lights_fragment_maps>', c + (verts ? '\nirradiance += vL;' : '') + `
        float baked = dot( irradiance, vec3( .333 ) ) * RECIPROCAL_PI;
        #if defined( RE_IndirectSpecular )
          radiance += roomReflection( geometryViewDir, geometryNormal, material.roughness, baked );
        #endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse = vec3( 0. ); reflectedLight.directSpecular *= ${set === 'in' ? '0.' : 'smoothstep( .55, 1.0, baked ) * (vWP.x > 1.05 && vWP.x < 14.4 && vWP.z > .05 && vWP.z < 13.9 && vWP.y > 0. && vWP.y < 2.5 ? 0. : 1.)'};`);
  };
  m.customProgramCacheKey = () => set;
}
const loadTex = (url, srgb = true) => new THREE.TextureLoader().loadAsync(url).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

async function getMood(k) {
  return maps[k] ||= (async () => {
    const [sky, li, lo, vb] = await Promise.all([loadTex(`sky-${k}.jpg`), loadTex(`light-${k}-in.jpg`), loadTex(`light-${k}-out.jpg`), unpack(`light-${k}-verts.bin`)]);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    for (const t of [li, lo]) { t.channel = 1; t.flipY = false; t.anisotropy = 4; }
    const p = new THREE.PMREMGenerator(renderer), env = p.fromEquirectangular(sky).texture; p.dispose();
    return { sky, env, in: li, out: lo, verts: vb, probes: null };
  })();
}
function capture(T) { // photograph the living space and the garage from inside, for their reflections
  const was = { pos: camera.position.clone(), clip: clip.constant, cap: capMesh.visible, vis: H.root.children.map(m => m.visible) };
  clip.constant = 100; capMesh.visible = false; pu.probeOn.value = 0; for (const m of H.root.children) m.visible = shown(m); mirrors.forEach(r => r.visible = false);
  const P = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  T.probes = BOX.map(b => { const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType }), c = new THREE.CubeCamera(.08, 200, rt); c.position.set(...b[2]); scene.add(c); c.update(renderer, scene); scene.remove(c); const t = P.fromCubemap(rt.texture).texture; rt.dispose(); return t; });
  P.dispose(); renderer.toneMapping = tm; clip.constant = was.clip; capMesh.visible = was.cap; H.root.children.forEach((m, i) => m.visible = was.vis[i]);
}
const shown = m => { const g = m.userData.group; return g === 'xmas' ? $('x-tree').getAttribute('aria-pressed') === 'true' : true; };
const setShown = () => { for (const m of H.root.children) m.visible = shown(m) && !(clip.constant < 10 && (m.userData.group === 'roof' || m.userData.group.startsWith('open'))); };
async function setMood(k) {
  mood = k; $('m-day').setAttribute('aria-pressed', k === 'day'); $('m-dusk').setAttribute('aria-pressed', k === 'dusk');
  $('step').textContent = 'Bringing in the light';
  const T = await getMood(k), C = MOODS[k]; if (mood !== k) return;
  scene.background = T.sky; scene.environment = T.env; scene.backgroundIntensity = scene.environmentIntensity = C.sky; renderer.toneMappingExposure = C.exposure;
  sun.position.set(...C.sun).multiplyScalar(50); sun.color.set(C.sunColor); sun.intensity = C.sunPower;
  for (const m of mats) {
    const s = m.userData.set; if (s === 'in' || s === 'out') { const first = !m.lightMap; m.lightMap = T[s]; m.lightMapIntensity = Math.PI * light.scale[s]; if (first) m.needsUpdate = true; }
    if (m.name in GLOW) m.emissiveIntensity = C.lamps * GLOW[m.name]; if (m.name === 'ledhex') m.emissiveIntensity = C.hex; if (m.name === 'glassObscure') m.emissiveIntensity = C.lamps ? .16 : .62; if (m.name === 'gums') m.color.set(C.gums);
  }
  for (const m of lit) { const [o, n] = light.verts[m.name]; m.geometry.setAttribute('vl', new THREE.BufferAttribute(new Uint8Array(T.verts, o * 3, n * 3), 3, true)); }
  setShown(); if (mode !== 'walk') restDoors();
  if (!T.probes) { const t = doors.garage.t; doors.garage.t = k === 'day' ? 1 : 0; hang(); capture(T); doors.garage.t = t; hang(); } pu.probeA.value = T.probes[0]; pu.probeB.value = T.probes[1]; pu.probeOn.value = 1;
  growLawn(T.out.image, light.scale.out); dirty = true;
}

function growLawn(img, gain) { // short grass blades, tinted by the baked light under each one
  const g = H.root.children.find(m => m.userData.group === 'ground'), p = g.geometry.attributes.position, u = g.geometry.attributes.uv1;
  const W = 1024, c = document.createElement('canvas'); c.width = c.height = W; const x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(img, 0, 0, W, W); const D = x2.getImageData(0, 0, W, W).data;
  let i0 = 0, i1 = 0, i2 = 0; for (let i = 0; i < p.count; i++) { if (Math.abs(p.getX(i) - p.getX(0)) > 5) i1 = i; if (Math.abs(p.getZ(i) - p.getZ(0)) > 5) i2 = i; }
  const M = new THREE.Matrix3().set(p.getX(i0), p.getZ(i0), 1, p.getX(i1), p.getZ(i1), 1, p.getX(i2), p.getZ(i2), 1).invert(), sol = f => new THREE.Vector3(f(i0), f(i1), f(i2)).applyMatrix3(M), U = sol(i => u.getX(i)), Vv = sol(i => u.getY(i));
  if (!lawn) {
    const pos = []; for (let k = 0; k < 6; k++) { const a = k * 1.05 + .3, r = .02 + (k % 3) * .012, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .0032, h = .035 + (k % 4) * .009, l = .02; pos.push(x - z / r * w, 0, z + x / r * w, x + z / r * w, 0, z - x / r * w, x + Math.cos(a) * l, h, z + Math.sin(a) * l); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const spots = [], n = touch ? 14000 : 46000; let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n * 3 && spots.length < n; i++) {
      const x = -1.4 + r() * 25, z = -.95 + r() * 22, off = offStreet(x, z); if (off > -.8 && off < .85 || off > 2.3) continue;
      if (H.inside(H.driveEdge, x, z) || H.inside(H.cut, x, z) || H.inside(H.apron, x, z) || H.inside(H.garden, x, z) || H.gravel.some(b => x > b[0] - .05 && x < b[1] + .05 && z > b[2] - .05 && z < b[3] + .05) || z < 14.05 && z > 0 && x > .98 && x < 14.5 && Math.abs(floorAt(x, z)) < .3 || x > 10.9 && x < 13.1 && z > 3.2 && z < 7.7 || off > -.8 && x > 18 && z < 6) continue;
      spots.push([x, H.ground(x, z) - .004, z, r() * 6.28, .7 + r() * .6, r()]);
    }
    lawn = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), spots.length); lawn.spots = spots; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach((o, i) => lawn.setMatrixAt(i, m.compose(new THREE.Vector3(o[0], o[1], o[2]), q.setFromAxisAngle(up, o[3]), new THREE.Vector3(o[4], o[4], o[4])))); scene.add(lawn);
  }
  const col = new THREE.Color(), lin = v => (v / 255) ** 2.2 * gain;
  lawn.spots.forEach((o, i) => { const px = Math.min(W - 1, Math.max(0, Math.floor((U.x * o[0] + U.y * o[2] + U.z) * W))), py = Math.min(W - 1, Math.max(0, Math.floor((Vv.x * o[0] + Vv.y * o[2] + Vv.z) * W))), k = (py * W + px) * 4, t = o[5]; col.setRGB((.12 + .10 * t) * lin(D[k]), (.165 + .10 * t) * lin(D[k + 1]), (.042 + .03 * t) * lin(D[k + 2])); lawn.setColorAt(i, col); });
  lawn.instanceColor.needsUpdate = true;
}

// ---------- views ----------
const VIEWS = { street: [[23.6, 2.7, 1.6], [10.6, .9, 6.6]], rear: [[-6.4, 4.4, -1.7], [4.0, -.1, 6.4]], top: [[7.9, 22.5, 14.4], [7.9, 0, 8.2]] };
const wide = () => camera.aspect < 1 ? 1.0 + (1 - camera.aspect) * 1.1 : 1;
const goTo = (pos, target, then) => { fly = { t: still ? 1 : 0, p0: camera.position.clone(), t0: camTarget(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), then }; dirty = true; };
const camTarget = () => mode === 'walk' ? camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(4)) : orbit.target.clone();
const setCut = on => { clip.constant = on ? 2.40 : 100; capMesh.visible = on; $('tags').hidden = !on; setShown(); };
let hintTimer; const hint = (s, keep) => { $('hint').textContent = s; $('hint').classList.remove('gone'); clearTimeout(hintTimer); if (!keep) hintTimer = setTimeout(() => $('hint').classList.add('gone'), 7000); };
function show(v, room) {
  view = v; for (const k of ['street', 'rear', 'top', 'walk']) $('v-' + k).setAttribute('aria-pressed', k === v);
  const w = v === 'walk'; for (const id of ['hud', 'lens', 'b-rooms']) $(id).hidden = !w; $('b-look').hidden = !w || touch || !stage.requestPointerLock || noLock; $('rooms').hidden = true; $('b-rooms').setAttribute('aria-expanded', false); $('pad').hidden = !(w && touch); keys.clear(); route = null; vel.x = vel.z = 0;
  if (!w && document.pointerLockElement) document.exitPointerLock();
  if (w) {
    if (mode !== 'walk' || room && room.id === 'front') { for (const k in doors) doors[k].t = doors[k].goal = 0; hang(); }
    const r = room || ROOMS[0], front = r.id === 'front'; if (r.id === 'garage') { doors.garage.t = doors.garage.goal = 1; hang(); } here = r; $('where').textContent = r.name; $('size').textContent = r.size;
    hint(touch ? 'Drag to look. Tap the floor to walk there, or use the pad.' : 'Drag to look, click the floor to walk there, or use W A S D. Shift to hurry. Doors and gates open as you walk up.');
    const y = (front ? floorAt(r.eye[0], r.eye[1]) : r.y || 0) + EYE, was = mode; setCut(false); orbit.enabled = false;
    const eye = [r.eye[0], y, r.eye[1]], to = [r.look[0], front ? 1.35 : y - .30, r.look[1]];
    const arrive = () => { mode = 'walk'; bodyY = floorAt(eye[0], eye[2]); const d = new THREE.Vector3(...to).sub(camera.position).normalize(); look.yaw = look.ty = Math.atan2(-d.x, -d.z); look.pitch = look.tp = Math.asin(d.y); };
    if (was === 'walk' || still) { fly = null; camera.position.set(...eye); arrive(); } else goTo(eye, to, arrive);
    stage.focus({ preventScroll: true });
  } else {
    hint(v === 'top' ? 'Tap a room name to step inside' : 'Drag to orbit, scroll or pinch to zoom'); setCut(v === 'top'); restDoors(); if (v === 'top') { doors.garage.t = 0; hang(); }
    const [p, t] = VIEWS[v], k = wide(), P = p.map((c, i) => t[i] + (c - t[i]) * k), from = camTarget(); mode = 'orbit'; orbit.target.copy(from); goTo(P, t, () => { orbit.enabled = true; });
  }
  resize();
}

// ---------- moving doors: the garage door rolls up on its track and the side gates swing as you come near ----------
const doors = { garage: { t: 1, goal: 1, time: 2.1 }, gateW: { t: 0, goal: 0, time: 1.1 }, gateN: { t: 0, goal: 0, time: 1.1 }, doorF: { t: 0, goal: 0, time: 1.0 } };
const track = s => { const top = 1.972, r = .27, arc = r * Math.PI / 2; if (s < top) return [14.38, .2 + s]; if (s < top + arc) { const a = (s - top) / r; return [14.38 - r * (1 - Math.cos(a)), .2 + top + r * Math.sin(a)]; } return [14.38 - r - (s - top - arc), .2 + top + r]; };
const panelAt = (i, t) => { const s = i * .42 + t * 2.386, a = track(s), b = track(s + .42); return new THREE.Matrix4().makeRotationZ(Math.atan2(-(b[0] - a[0]), b[1] - a[1])).setPosition(a[0], a[1], 0); };
const smoothT = t => t * t * (3 - 2 * t);
function hang() { // place every moving part for its current opening
  for (const m of H.root.children) {
    const g = m.userData.group, k = g.slice(0, 4), i = +g[4];
    if (k === 'shut' || k === 'open') { m.matrixAutoUpdate = false; m.matrix.copy(panelAt(i, smoothT(doors.garage.t))).multiply(panelAt(i, k === 'open' ? 1 : 0).invert()); m.matrixWorldNeedsUpdate = true; }
    else if (g === 'gateW' || g === 'gateN' || g === 'doorF') { const q = H[g]; m.matrixAutoUpdate = false; m.matrix.makeTranslation(q.at[0], 0, q.at[1]).multiply(new THREE.Matrix4().makeRotationY(q.turn * smoothT(doors[g].t))).multiply(new THREE.Matrix4().makeTranslation(-q.at[0], 0, -q.at[1])); m.matrixWorldNeedsUpdate = true; }
  }
}
function restDoors() { doors.garage.t = doors.garage.goal = mood === 'day' ? 1 : 0; for (const g of ['gateW', 'gateN', 'doorF']) doors[g].t = doors[g].goal = 0; hang(); }
function moveDoors(dt) {
  const p = camera.position, inside = p.x > 8.3 && p.x < 14.5 && p.z > .05 && p.z < 3.2, d = Math.hypot(p.x - 14.4, Math.max(0, .28 - p.z, p.z - 2.98)); let moved = false;
  doors.garage.goal = inside || d < 3.8 ? 1 : d > 6.5 ? 0 : doors.garage.goal;
  for (const g of ['gateW', 'gateN', 'doorF']) { const q = Math.hypot(p.x - H[g].near[0], p.z - H[g].near[1]); doors[g].goal = q < 1.7 ? 1 : q > 2.6 ? 0 : doors[g].goal; }
  for (const k in doors) { const o = doors[k]; if (o.t !== o.goal) { o.t = still ? o.goal : o.goal > o.t ? Math.min(1, o.t + dt / o.time) : Math.max(0, o.t - dt / o.time); moved = true; } }
  if (moved) { hang(); dirty = true; }
}
const shutNow = () => [[doors.garage, H.garageDoor], [doors.gateW, H.gateW.box], [doors.gateN, H.gateN.box], [doors.doorF, H.doorF.box]].filter(q => q[0].t < .8).map(q => q[1]);
// ---------- first person ----------
let here = ROOMS[1], route = null, bodyY = 0, stride = 0, noLock = false, lens = 1;
const inBox = (b, x, z, r) => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r;
const R = .2, hit = (x, z, r = R) => x < -.88 || z < -.86 || x > 33 || z > 24 || H.solids.some(b => inBox(b, x, z, r)), blocked = (x, z) => hit(x, z) || shutNow().some(b => inBox(b, x, z, R));
const zones = [['front', 17, 34, -3, 25], ['garage', 8.3, 14.45, .05, 3.2], ['bed2', 4.3, 8.3, .05, 3.17], ['bed3', 4.3, 6.5, 3.17, 6.26], ['hall', 6.5, 7.61, 3.17, 6.26], ['bath', 7.61, 10.86, 3.17, 6.26], ['bed1', 1.05, 4.73, 10.86, 14], ['wir', 4.73, 6.82, 10.86, 14], ['ens', 6.82, 9.66, 10.86, 12.5], ['entry', 7.9, 10.86, 6.26, 7.55], ['kitchen', 7.95, 10.86, 7.55, 10.86], ['dining', 5.0, 7.95, 7.6, 10.86], ['living', 1.05, 7.95, 6.26, 10.86], ['deck', -.05, 4.24, 3.1, 6.2], ['deck', -.05, 1.05, 6.2, 10.25]];
const roomAt = (x, z) => { const q = zones.find(q => x > q[1] && x < q[2] && z > q[3] && z < q[4]); return q && ROOMS.find(r => r.id === q[0]); };
const G0 = [-1.2, -.8], GS = .1, GW = 343, GH = 249;
function makeGrid() { grid = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = hit(G0[0] + i * GS, G0[1] + j * GS, .19) ? 1 : 0; }
const cell = (x, z) => [Math.round((x - G0[0]) / GS), Math.round((z - G0[1]) / GS)], open = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !grid[j * GW + i];
const freeNear = (x, z, max = 14) => { const [a, b] = cell(x, z); for (let r = 0; r <= max; r++) { let best = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && open(a + i, b + j)) { const d = i * i + j * j; if (d < bd) { bd = d; best = [a + i, b + j]; } } if (best) return best; } return null; };
function pathTo(x, z) { // shortest clear way around walls and furniture on a 100 mm grid
  if (!grid) makeGrid(); const p = camera.position, s = freeNear(p.x, p.z), e = freeNear(x, z); if (!s || !e) return null;
  const N = GW * GH, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap = [], S = s[1] * GW + s[0], E = e[1] * GW + e[0], hx = k => Math.hypot(k % GW - e[0], (k / GW | 0) - e[1]);
  const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const q = i - 1 >> 1; if (heap[q][0] <= heap[i][0]) break;[heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  cost[S] = 0; push(hx(S), S);
  while (heap.length) { const [, k] = pop(); if (k === E) break; const i = k % GW, j = k / GW | 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) if ((di || dj) && open(i + di, j + dj) && (!di || !dj || open(i + di, j) && open(i, j + dj))) { const q = (j + dj) * GW + i + di, c = cost[k] + Math.hypot(di, dj); if (c < cost[q] - 1e-4) { cost[q] = c; from[q] = k; push(c + hx(q), q); } } }
  if (E !== S && from[E] < 0) return null;
  let pts = []; for (let k = E; k >= 0; k = k === S ? -1 : from[k]) pts.push([G0[0] + k % GW * GS, G0[1] + (k / GW | 0) * GS]); pts.reverse();
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .06); for (let i = 1; i < n; i++) if (!open(...cell(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))) return false; return true; };
  const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clear(pts[a], pts[b])) b--; out.push(pts[b]); a = b; } return out;
}
function walkTo(px, py) { // tapped point on screen to a point on the floor
  const v = new THREE.Vector2(px / stage.clientWidth * 2 - 1, 1 - py / stage.clientHeight * 2), ray = new THREE.Raycaster(); ray.setFromCamera(v, camera); ray.far = 25;
  const h = ray.intersectObjects(H.root.children.filter(m => m.visible && !m.material.transparent && m.userData.set !== 'sky'), false)[0]; let q = h && h.point; if (!q) return;
  const up = h.face && h.face.normal.y > .7 && Math.abs(q.y - floorAt(q.x, q.z)) < .25; if (!up) { const d = ray.ray.direction, l = Math.hypot(d.x, d.z) || 1; q = q.clone().add(new THREE.Vector3(-d.x / l * .3, 0, -d.z / l * .3)); }
  route = pathTo(q.x, q.z); if (route && route.length) { const e = route[route.length - 1]; ring.position.set(e[0], floorAt(e[0], e[1]) + .012, e[1]); ring.visible = true; ring.material.opacity = .85; } dirty = true;
}
const ring = new THREE.Mesh(new THREE.RingGeometry(.13, .17, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false;
function walk(dt) {
  moveDoors(dt); let f = stick.y, s = stick.x; const k = (...a) => a.some(x => keys.has(x)); if (k('w', 'arrowup')) f = 1; if (k('s', 'arrowdown')) f = -1; if (k('d')) s = 1; if (k('a')) s = -1;
  if (k('arrowleft')) look.ty += dt * 1.6; if (k('arrowright')) look.ty -= dt * 1.6;
  const ease = still ? 1 : 1 - Math.exp(-dt * 22); look.yaw += (look.ty - look.yaw) * ease; look.pitch += (look.tp - look.pitch) * ease;
  const p = camera.position, run = keys.has('shift') ? 2 : 1; let wx = 0, wz = 0;
  if (f || s) { route = null; const l = Math.max(1, Math.hypot(f, s)), sn = Math.sin(look.yaw), cs = Math.cos(look.yaw); wx = (-sn * f + cs * s) / l * SPEED * run; wz = (-cs * f - sn * s) / l * SPEED * run; }
  else if (route) { const q = route[0], d = Math.hypot(q[0] - p.x, q[1] - p.z), left = route.length > 1 ? 1 : Math.min(1, d / .45 + .18); if (d < (route.length > 1 ? .14 : .05)) { route.shift(); if (!route.length) route = null; } else { wx = (q[0] - p.x) / d * SPEED * 1.12 * left; wz = (q[1] - p.z) / d * SPEED * 1.12 * left; } }
  const a = 1 - Math.exp(-dt * (wx || wz ? 9 : 12)); vel.x += (wx - vel.x) * a; vel.z += (wz - vel.z) * a; const v = Math.hypot(vel.x, vel.z);
  if (v > .004) { const dx = vel.x * dt, dz = vel.z * dt, stuck = blocked(p.x, p.z), x0 = p.x, z0 = p.z; if (stuck || !blocked(p.x + dx, p.z)) p.x += dx; else vel.x = 0; if (stuck || !blocked(p.x, p.z + dz)) p.z += dz; else vel.z = 0; stride += Math.hypot(p.x - x0, p.z - z0); if (route && Math.hypot(p.x - x0, p.z - z0) < dt * .05) { if ((route.wait = (route.wait || 0) + dt) > 2.6) route = null; } }
  const fy = floorAt(p.x, p.z); bodyY += (fy - bodyY) * Math.min(1, dt * 8);
  p.y = bodyY + EYE + (still ? 0 : Math.sin(stride / .72 * Math.PI) * .011 * Math.min(1, v / SPEED));
  camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
  if (ring.visible && !route) { ring.material.opacity -= dt * 2; if (ring.material.opacity <= 0) ring.visible = false; dirty = true; }
  const r = roomAt(p.x, p.z), nm = r || { name: 'Outside', size: '' }; if (nm.name !== here.name) { here = nm; $('where').textContent = nm.name; $('size').textContent = nm.size; }
  if (v > .004 || keys.size || route || Math.abs(fy - bodyY) > .002 || Math.abs(look.ty - look.yaw) + Math.abs(look.tp - look.pitch) > 1e-4) dirty = true;
}
// ---------- floor plan in the corner ----------
const map = $('map'), MS = 11.4, MX = -1.6, MZ = -1.4; let plan;
function drawMap() {
  const d = Math.min(2, devicePixelRatio || 1), W = 200, Hh = 186, c = map.getContext('2d');
  if (!plan) {
    map.width = W * d; map.height = Hh * d; plan = document.createElement('canvas'); plan.width = map.width; plan.height = map.height; const g = plan.getContext('2d'); g.scale(d, d); const r = (b, col) => { g.fillStyle = col; g.fillRect((b[0] - MX) * MS, (b[2] - MZ) * MS, Math.max(1.4, (b[1] - b[0]) * MS), Math.max(1.4, (b[3] - b[2]) * MS)); };
    r([0, 4.24, 3.16, 6.2], '#8d7046'); r([0, 1, 6.2, 10.2], '#8d7046'); for (const q of [[1, 10.9, 6.18, 10.94], [4.24, 10.9, 0, 6.3], [8.3, 14.48, 0, 3.26], [1, 9.7, 10.8, 12.53], [1, 6.91, 12, 14.03]]) r(q, '#4b586b');
    for (const b of H.furniture) r(b, '#6d7b8f'); for (const [a, b, e, f] of H.caps) r([a, b, e, f], '#f0eee4');
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, map.width, map.height); c.drawImage(plan, 0, 0); c.scale(d, d); const p = camera.position, x = Math.min(192, Math.max(8, (p.x - MX) * MS)), y = Math.min(178, Math.max(8, (p.z - MZ) * MS)), a = Math.atan2(-Math.cos(look.yaw), -Math.sin(look.yaw)), hf = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
  if (route) { c.strokeStyle = '#e0b871'; c.lineWidth = 2; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, y); for (const q of route) c.lineTo((q[0] - MX) * MS, (q[1] - MZ) * MS); c.stroke(); c.setLineDash([]); }
  c.fillStyle = '#e0b87166'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 34, a - hf, a + hf); c.fill(); c.fillStyle = '#e0b871'; c.strokeStyle = '#1f2835'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke();
}
map.onclick = e => { const b = map.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 200 / MS + MX, z = (e.clientY - b.top) / b.height * 186 / MS + MZ; if (!grid) makeGrid(); const q = freeNear(x, z, 10); if (!q || fly) return; route = null; vel.x = vel.z = 0; const p = camera.position; p.x = G0[0] + q[0] * GS; p.z = G0[1] + q[1] * GS; bodyY = floorAt(p.x, p.z); dirty = true; stage.focus({ preventScroll: true }); };

function placeTags() {
  const w = stage.clientWidth, h = stage.clientHeight, v = new THREE.Vector3();
  for (const b of $('tags').children) { const r = b.room; v.set(r.at[0], 2.4, r.at[1]).project(camera); b.style.transform = `translate(-50%,-50%) translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px)`; }
}
const draw = () => { for (const r of mirrors) r.visible = mode !== 'orbit' && camera.position.z < r.position.z && camera.position.distanceTo(r.position) < 4; renderer.render(scene, camera); if (view === 'top') placeTags(); if (view === 'walk') drawMap(); };
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if ($('model').hidden) return;
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.7); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; camera.position.lerpVectors(fly.p0, fly.p1, e); const t = fly.t0.clone().lerp(fly.t1, e); camera.lookAt(t); orbit.target.copy(t); dirty = true; if (fly.t >= 1) { const f = fly; fly = null; f.then?.(); } }
  else if (mode === 'walk') walk(dt); else orbit.update();
  if (dirty) { dirty = false; draw(); }
}
function fov() { // hold a natural width of view: about 95 degrees across on a wide screen, 66 on an upright phone
  if (view !== 'walk') return 42; const a = camera.aspect, across = THREE.MathUtils.lerp(60, 98, THREE.MathUtils.clamp((a - .5) / 1.2, 0, 1)) * Math.PI / 360, v = Math.atan(Math.tan(across) * lens / a) * 360 / Math.PI; return Math.min(96, Math.max(38, v));
}
function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = fov(); camera.updateProjectionMatrix(); dirty = true; }

async function start() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.6 : 2)); renderer.toneMapping = THREE.AgXToneMapping; renderer.localClippingEnabled = true; stage.append(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(42, 1, .05, 400); orbit = new OrbitControls(camera, renderer.domElement); Object.assign(orbit, { enableDamping: !still, maxPolarAngle: 1.52, minDistance: 3, maxDistance: 45, enabled: false }); orbit.addEventListener('change', () => dirty = true); scene.add(sun, ring);
  await progress(12, 'Loading finishes'); getMood('day').catch(() => {});
  const [T, L] = await Promise.all([loadTextures(), fetch('light.json').then(r => r.json())]); light = L;
  await progress(35, 'Setting out walls, roof and rooms'); H = buildHouse(T);
  await progress(55, 'Moving the furniture in'); for (const m of await loadProps(H.materials)) H.root.add(m);
  await progress(80, 'Bringing in the light');
  const cache = {};
  for (const m of H.root.children) {
    const { set, group } = m.userData; if (set === 'sky') { mats.push(m.material); continue; }
    const cutable = ['house', 'furniture', 'xmas'].includes(group) || group.startsWith('shut'), key = m.material.name + set + cutable;
    if (!cache[key]) { const c = cache[key] = m.material.clone(); c.name = m.material.name; c.userData.set = set; if (cutable) c.clippingPlanes = [clip]; patch(c, set); mats.push(c); }
    m.material = cache[key]; if (set === 'none' || set === 'props') lit.push(m);
  }
  scene.add(H.root);
  { // soft shade under the tree, which can be packed away
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(20,14,8,.62)'); r.addColorStop(.55, 'rgba(20,14,8,.34)'); r.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(5.86, .004, 6.98); m.userData = { group: 'xmas', set: 'sky' }; m.name = 'tree shade'; H.root.add(m);
  }
  capMesh = new THREE.Mesh(mergeGeometries(H.caps.map(([a, b, c, d]) => { const g = new THREE.PlaneGeometry(b - a, d - c); g.rotateX(-Math.PI / 2); g.translate((a + b) / 2, 2.401, (c + d) / 2); return g; })), new THREE.MeshBasicMaterial({ color: 0x3a4557 })); capMesh.visible = false; scene.add(capMesh);
  for (const [x0, x1, z] of [[8.12, 9.02, 5.512], [6.92, 7.72, 12.382]]) {
    const r = new Reflector(new THREE.PlaneGeometry(x1 - x0, .85), { textureWidth: 1024, textureHeight: 1024, color: 0x7d8182 });
    r.position.set((x0 + x1) / 2, 1.475, z); r.rotation.y = Math.PI; r.visible = false; mirrors.push(r); scene.add(r);
  }
  for (const r of ROOMS) {
    if (!['front', 'entry', 'hall'].includes(r.id)) { const t = document.createElement('button'); t.className = 'tag'; t.room = r; t.innerHTML = `${r.name}${r.size ? `<small>${r.size}</small>` : ''}`; t.onclick = () => show('walk', r); $('tags').append(t); }
    const b = document.createElement('button'); b.textContent = r.name; b.onclick = () => show('walk', r); $('rooms').append(b);
  }
  resize(); { const [p, t] = VIEWS.street, k = wide() * 1.12; camera.position.set(...p.map((c, i) => t[i] + (c - t[i]) * k)); orbit.target.set(...t); }
  await setMood('day'); await progress(100, 'Ready'); mode = 'walk'; $('load').hidden = true; show('walk', ROOMS[0]);
  new ResizeObserver(resize).observe(stage); requestAnimationFrame(frame);
  if (!touch) setTimeout(() => getMood('dusk').catch(() => {}), 2500);
}
// ---------- input ----------
for (const v of ['street', 'rear', 'top', 'walk']) $('v-' + v).onclick = () => { show(v); resize(); };
$('m-day').onclick = () => setMood('day'); $('m-dusk').onclick = () => setMood('dusk');
$('x-tree').onclick = e => { const b = $('x-tree'); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); setShown(); dirty = true; };
$('b-rooms').onclick = () => { const o = $('rooms').hidden; $('rooms').hidden = !o; $('b-rooms').setAttribute('aria-expanded', o); };
$('lensr').oninput = e => { lens = +e.target.value; resize(); };
if (document.fullscreenEnabled) { $('b-full').hidden = false; $('b-full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('model').requestFullscreen().catch(() => { $('b-full').hidden = true; }); document.addEventListener('fullscreenchange', () => { $('b-full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; resize(); }); }
$('b-look').onclick = async () => { try { await stage.requestPointerLock(); stage.focus({ preventScroll: true }); } catch { noLock = true; $('b-look').hidden = true; hint('Mouse look is blocked here. Drag to look around.'); } };
document.addEventListener('pointerlockerror', () => { noLock = true; $('b-look').hidden = true; hint('Mouse look is blocked here. Drag to look around.'); });
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === stage; $('cross').hidden = !on; if (on) hint('Move the mouse to look, W A S D to walk, Esc to finish'); });
document.addEventListener('mousemove', e => { if (document.pointerLockElement === stage && mode === 'walk') { turn(-e.movementX * .0021, -e.movementY * .0021); } });
const turn = (y, p) => { look.ty += y; look.tp = Math.max(-1.35, Math.min(1.35, look.tp + p)); dirty = true; };
for (const t of ['model', 'photos']) $('t-' + t).onclick = () => { for (const k of ['model', 'photos']) { $(k).hidden = k !== t; $('t-' + k).setAttribute('aria-selected', k === t); } if (t === 'model' && renderer) resize(); };
let drag = null;
stage.addEventListener('pointerdown', e => { if (mode === 'walk' && !document.pointerLockElement && e.button === 0) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; stage.setPointerCapture(e.pointerId); $('rooms').hidden = true; } });
stage.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || mode !== 'walk') return; const k = camera.fov * Math.PI / 180 / stage.clientHeight * 1.15; turn((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; });
stage.addEventListener('pointerup', e => { if (drag && drag.id === e.pointerId) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7 && performance.now() - drag.t < 450) { const b = stage.getBoundingClientRect(); walkTo(e.clientX - b.left, e.clientY - b.top); } drag = null; } });
stage.addEventListener('pointercancel', () => drag = null);
const walkKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
stage.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (mode === 'walk' && walkKeys.includes(k) && !e.ctrlKey && !e.metaKey) { keys.add(k); dirty = true; if (k !== 'shift') e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
const pad = $('pad'), nub = pad.firstElementChild, moveStick = e => { const b = pad.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 42, y = (e.clientY - b.top - b.height / 2) / 42; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; stick.x = x; stick.y = -y; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); moveStick(e); }; pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) moveStick(e); }; pad.onpointerup = pad.onpointercancel = () => { stick.x = stick.y = 0; nub.style.transform = ''; };

window.__house = { MOODS, show, setMood, ROOMS, state: () => ({ mode, view, mood, fly: !!fly, room: here.name, fov: Math.round(camera.fov), route: route && route.length, p: camera.position.toArray().map(v => +v.toFixed(2)) }), draw, walkTo, pathTo, look, cam: (e, t, f) => { mode = 'still'; fly = null; camera.position.set(...e); camera.lookAt(...t); if (f) { camera.fov = f; camera.updateProjectionMatrix(); } draw(); }, free: (x, z) => !hit(x, z), doors, sim: (k, n) => { k.forEach(q => keys.add(q)); for (let i = 0; i < n; i++) walk(1 / 30); keys.clear(); }, place: (x, z, yaw) => { route = null; vel.x = vel.z = 0; camera.position.set(x, floorAt(x, z) + EYE, z); bodyY = floorAt(x, z); look.yaw = look.ty = yaw; look.pitch = look.tp = 0; }, info: () => renderer.info.render, gy: (x, z) => H.ground(x, z, true), pick: () => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(), camera); return r.intersectObjects(H.root.children.filter(m => m.visible), false).slice(0, 3).map(h => [h.object.name, +h.distance.toFixed(3), h.point.toArray()]); } };
start().catch(e => { console.error(e); $('load').hidden = false; $('step').textContent = 'The 3D view could not start in this browser. The Photos tab still works.'; });
