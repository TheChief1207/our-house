// Surface finishes. "photo" marks colours matched to the owner's photos, "plans" those named in the drawings.
// Texture images live in tex/ and are sized in metres here.
import * as THREE from 'three';

const TEX = { // file: [metres across, metres up]
  floor: [2.7, 1.44], travertine: [1.5, .75], oak: [1.2, .6], decking: [1.2, .6], merbau: [1.2, .6], sofa: [.34, .34], tweed: [.26, .26], linen: [.4, .4], carpet: [.7, .7], plush: [.3, .3],
  gravel: [.95, .95], brick: [.96, .688], brick2: [.96, .688], sandstone: [.7, .7], concrete: [3.2, 3.2], polished: [2.6, 2.6], lawn: [2.6, 2.6], soil: [1.4, 1.4],
  'sofa-n': [.34, .34], 'tweed-n': [.26, .26], 'linen-n': [.4, .4], 'carpet-n': [.7, .7], 'gravel-n': [.95, .95], 'brick-n': [.96, .688], 'sandstone-n': [.7, .7], 'stipple-n': [.55, .55],
};
export async function loadTextures(base = './tex/') {
  const L = new THREE.TextureLoader(), T = {};
  await Promise.all([...Object.keys(TEX), 'gums'].map(async k => {
    const t = T[k] = await L.loadAsync(base + k + (k === 'gums' ? '.webp' : '.jpg')); t.name = k;
    if (!k.endsWith('-n')) t.colorSpace = THREE.SRGBColorSpace;
    if (TEX[k]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / TEX[k][0], 1 / TEX[k][1]); t.anisotropy = 8; }
  }));
  T.gums.wrapS = THREE.MirroredRepeatWrapping; T.gums.anisotropy = 8;
  return T;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function drawn(w, h, mx, my, f, srgb = true) { const c = canvas(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / mx, 1 / my); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

export function makeMaterials(T) {
  const M = {}, D = THREE.DoubleSide;
  const std = (name, color, rough, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o }); m.name = name; return M[name] = m; };
  const tx = (name, map, rough, o = {}) => std(name, o.color ?? 0xffffff, rough, { map: T[map], ...(T[map + '-n'] ? { normalMap: T[map + '-n'] } : {}), ...o });
  const sc = (x, y = x) => new THREE.Vector2(x, y);

  // ---- outside
  const st = { normalMap: T['stipple-n'], normalScale: sc(.45) };
  std('southerly', 0xcacbcc, .85, st); std('deep', 0x2d3d57, .8, st);          // plans: Colorbond Southerly and Deep Ocean, photo
  std('joint', 0x85868a, .9); std('jointDark', 0x18202d, .9);
  std('deepMetal', 0x2b3c58, .38, { metalness: .12 }); std('frame', 0xe9e8e0, .4); std('posts', 0xe6e6e0, .5); std('soffit', 0xefeee8, .85); std('vent', 0xd2d2cc, .7);
  std('accessDoor', 0x33363b, .6);
  { // corrugated steel, 76 mm pitch
    const corr = drawn(256, 4, .304, .304, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const x = i % w, s = -Math.cos(x / w * Math.PI * 8) * .75, l = Math.hypot(s, 1); d.data.set([(s / l + 1) * 127.5, 127.5, (1 / l + 1) * 127.5, 255], i * 4); } g.putImageData(d, 0, 0); }, false);
    std('roofing', 0x2b3c58, .4, { metalness: .15, normalMap: corr }); std('neighbourRoof', 0x43464b, .5, { metalness: .2, normalMap: corr });
  }
  tx('brick', 'brick', .9); tx('brick2', 'brick2', .9); tx('blocks', 'sandstone', .95, { normalScale: sc(1.2), color: 0xfff6e4 }); tx('blocksB', 'sandstone', .95, { normalScale: sc(1.2), color: 0xeee0c6 });   // photo: sand-yellow blocks
  tx('driveway', 'concrete', .85, { color: 0xf2f0ea }); tx('path', 'concrete', .9, { color: 0xe6e2d6 }); tx('paving', 'concrete', .88, { color: 0xd9d8d4 }); tx('asphalt', 'concrete', .95, { color: 0x5c5d60 }); tx('concrete', 'polished', .32, { color: 0xf4f2ee });
  std('cutline', 0x55544f, 1); tx('gravel', 'gravel', .95); tx('grass', 'lawn', 1); tx('far', 'lawn', 1, { color: 0xc9b98c }); tx('soil', 'soil', 1);
  std('fencec', 0x4b4d4c, .42, { metalness: .25 }); tx('slat', 'oak', .8, { color: 0x8a9bc8 }); std('fpost', 0x2a2b2c, .5);                                  // photo: dark Colorbond, charcoal slats
  std('neighbour', 0x2f3338, .8); std('neighbour2', 0xb9b3a8, .85); std('farGlass', 0x2b343c, .1); std('lid', 0x7c8a82, .8);
  tx('pine', 'decking', .75, { color: 0xfff6e6 }); tx('decking', 'decking', .72, { color: 0xf6ead8 }); tx('merbau', 'merbau', .6); std('bark', 0x8d8172, .95); std('mulch', 0x6a5140, 1);

  // ---- inside
  std('plaster', 0xe9e4d9, .93); std('ceiling', 0xf4f2ec, .95); std('trim', 0xf6f5f1, .45); std('door', 0xf4f3ef, .5); std('robeframe', 0x8f9294, .45, { metalness: .4 });
  tx('floor', 'floor', .36); tx('carpet', 'carpet', 1, { color: 0xeceae8 }); tx('oak', 'oak', .5); tx('walnut', 'oak', .5, { color: 0xa9785a }); tx('cabinetWood', 'oak', .5);
  const tile = (name, bg, line, mx, my, bond, rough, gap) => std(name, 0xffffff, rough, { map: drawn(512, Math.round(512 * my / mx), mx, my, (g, w, h) => { g.fillStyle = line; g.fillRect(0, 0, w, h); g.fillStyle = bg; const p = gap / mx * w; if (bond) for (let r = 0; r < 2; r++) for (let k = -1; k < 2; k++) g.fillRect((k + r / 2) * w + p / 2, r * h / 2 + p / 2, w - p, h / 2 - p); else g.fillRect(p / 2, p / 2, w - p, h - p); }) });
  tile('splash', '#f7f7f5', '#8b8d8e', .3, .2, true, .12, .003); tile('wallTile', '#f1f0ec', '#c9c8c3', .3, .6, false, .2, .002);  // photo: white subway, grey grout
  tx('tile', 'polished', .4, { color: 0xe9e7e2 });
  std('cabinet', 0xf3f3f1, .38); std('carcass', 0xefeeeb, .5); tx('stone', 'polished', .34, { color: 0xffffff }); std('sheet', 0xf4f2ed, .95, { normalMap: T['linen-n'], normalScale: sc(.4) });
  std('ceramic', 0xf5f4f0, .15); std('appliance', 0xf0f0ee, .32); std('dark', 0x202225, .55); std('black', 0x17181a, .42, { metalness: .15 }); std('fridge', 0x1c1d20, .36, { metalness: .35 }); std('metal', 0xc9cbcd, .25, { metalness: .9 }); std('steel', 0xaeb1b4, .34, { metalness: .8 }); std('chrome', 0xdfe2e4, .1, { metalness: 1 }); std('alloy', 0xa9acae, .4, { metalness: .75 });
  std('ovenGlass', 0x0b0c0e, .06); std('screen', 0x07080a, .1); std('mirror', 0xf2f5f6, .03, { metalness: 1 }); std('floorBase', 0x6b665e, 1);
  tx('travertine', 'travertine', .42); tx('sofa', 'sofa', .98); tx('tweed', 'tweed', .98); tx('curtain', 'linen', .95, { color: 0xfffaf0 }); tx('linen', 'linen', .95, { color: 0xf2efe8 }); tx('plush', 'plush', 1); tx('headboard', 'tweed', .95, { color: 0xe6dccb });
  tx('duvet', 'linen', .95, { color: 0xfffdf7 }); tx('duvet2', 'linen', .95, { color: 0xb9c4bd }); tx('throw', 'tweed', 1, { color: 0xd8b9a8 }); tx('greythrow', 'tweed', 1, { color: 0xb9bdc2 }); tx('throwp', 'tweed', 1, { color: 0xdfd3c0 }); tx('accent', 'tweed', 1, { color: 0x8290a4 }); tx('charfab', 'tweed', 1, { color: 0x6d7077 }); tx('towel', 'linen', 1);
  tx('sisal', 'plush', 1, { color: 0xc99a5c }); tx('cat', 'plush', 1, { color: 0x5b5753 }); std('white', 0xf4f4f2, .4); std('cream', 0xebe7dc, .45); std('paper', 0xf6f4ec, .9); std('gold', 0xc9a45a, .3, { metalness: .8 }); std('clay', 0xb98d70, .85); std('planter', 0x5a5d60, .9); std('coaster', 0xdad3c6, .8); std('stem', 0x9b8a60, .9); std('dried', 0xd9c39a, 1);
  std('redglass', 0xa8202c, .15); std('giftred', 0xb0262e, .6); std('amber', 0x7a3f12, .2); std('glassy', 0xd5e2e4, .08); std('lemon', 0xe9c435, .5); std('orangef', 0xe08a2c, .55); std('apple', 0x9f2f28, .4);
  const cl = { cloth1: 0x394a63, cloth2: 0xe3ded3, cloth3: 0x8a7358, cloth4: 0x5f6e66, cloth5: 0x2f3135 }; for (const k in cl) std(k, cl[k], .92);
  // ---- garage
  std('enamel', 0xf6f5f0, .2); std('leather', 0x1d1b1a, .5); std('jacket', 0x4b2c1c, .52); std('helmet', 0x1a1b1d, .55); std('rubber', 0x1b1c1d, .9); std('tyre', 0x161617, .92); std('tankorange', 0xb8501a, .16, { metalness: .35 }); std('headlamp', 0xe6ecee, .06, { metalness: .5 }); std('gauge', 0xe9e8e2, .5); std('taill', 0x9c1218, .25); std('amberl', 0xd9771c, .25);
  std('toolred', 0xb3231f, .42); std('orange', 0xd05a1e, .7); std('olive', 0x565b3a, .85); std('navyb', 0x2a3550, .8); std('kraft', 0xb48a5e, .92); std('tape', 0xcaa878, .5); std('caseg', 0x86898c, .6); std('casek', 0x25272a, .55); std('caseb', 0x39424e, .6); std('casegr', 0x4d5a3c, .6); std('slot', 0x55585c, .8);
  std('pegboard', 0xffffff, .7, { map: drawn(64, 64, .0254, .0254, (g, w) => { g.fillStyle = '#232527'; g.fillRect(0, 0, w, w); g.fillStyle = '#08090a'; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.fill(); }) });
  for (const [k, c] of Object.entries({ mag_r: 0xc0392b, mag_b: 0x2f6db0, mag_y: 0xe2b13c, mag_g: 0x4f9a63, mag_o: 0xd9782d })) std(k, c, .5);
  std('binbody', 0x28332b, .55); std('binlime', 0x4fc94f, .5); std('binyellow', 0xe7b91f, .5);
  std('needle', 0x1f4128, .8, { side: D }); std('bauble_r', 0xa81c22, .2, { metalness: .5 }); std('bauble_g', 0x2f3d3a, .25, { metalness: .5 });
  // ---- study, deck and screens
  tx('moss', 'linen', .95, { color: 0x63663f }); tx('timber', 'oak', .5, { color: 0xb09178 }); std('deskblack', 0x1d1c1c, .62); std('mesh', 0x1a1b1d, .8, { side: D, transparent: true, opacity: .82 }); std('bbqblack', 0x1b1c1e, .28, { metalness: .3 });
  const scenery = (w, h, seed) => { const c = canvas(w, h), g = c.getContext('2d'); let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; // evening ranges over a lake, for the screens
    let k = g.createLinearGradient(0, 0, 0, h * .62); k.addColorStop(0, '#5a6fb0'); k.addColorStop(.5, '#c987a8'); k.addColorStop(1, '#ffb26b'); g.fillStyle = k; g.fillRect(0, 0, w, h);
    const range = (y, a, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); const n = 9, p = [0, 1, 2].map(() => r() * 6); for (let x = 0; x <= w; x += 2) { const u = x / w; g.lineTo(x, h * (y - a * (Math.abs(Math.sin(u * 5 + p[0])) * .6 + Math.abs(Math.sin(u * 13 + p[1])) * .28 + Math.abs(Math.sin(u * 37 + p[2])) * .10))); } g.lineTo(w, h); g.fill(); };
    range(.60, .26, '#6d6a9a'); range(.63, .17, '#454a78'); range(.66, .09, '#1f2c3f'); k = g.createLinearGradient(0, h * .66, 0, h); k.addColorStop(0, '#c08394'); k.addColorStop(.35, '#4f5d8c'); k.addColorStop(1, '#141d33'); g.fillStyle = k; g.fillRect(0, h * .66, w, h * .34); g.fillStyle = '#0d1a1a'; for (let x = 0; x < w * .34; x += w * .018) { const t = h * (.10 + r() * .13) * (1 - x / w * 1.6); g.beginPath(); g.moveTo(x, h * .80); g.lineTo(x + w * .013, h * .80 - t); g.lineTo(x + w * .026, h * .80); g.fill(); } g.fillRect(0, h * .795, w * .36, h * .03);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  for (const [k, w, h, s] of [['wall_a', 1024, 576, 11], ['wall_b', 576, 1024, 29]]) { const t = scenery(w, h, s), q = std(k, 0x000000, .35, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .85 }); q.userData.pic = t; }
  std('ledviolet', 0x8a5cff, .5, { emissive: 0x7a3cff, emissiveIntensity: 1.6 });
  // ---- lights (their glow is switched by the time of day)
  std('lamp', 0xffffff, .6, { emissive: 0xffe6c8, emissiveIntensity: 0 }); std('bulb', 0xffffff, .6, { emissive: 0xffd9a8, emissiveIntensity: 0 }); std('shade', 0xf3ead8, .9, { emissive: 0xffc98a, emissiveIntensity: 0, side: D }); std('led', 0xffffff, .5, { emissive: 0xfff3e2, emissiveIntensity: 0 }); std('ledhex', 0xffffff, .5, { emissive: 0xf4f8ff, emissiveIntensity: 0 }); std('fairy', 0xb08a4a, .5, { emissive: 0xffb54a, emissiveIntensity: 0 });
  const glass = (name, color, opacity, rough) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, transparent: true, opacity, depthWrite: false }); m.name = name; M[name] = m; };
  glass('glass', 0x0c1214, .13, .02); glass('glassObscure', 0xdfe6e6, .9, .5); M.glassObscure.emissive.set(0xcfd9d8); glass('showerGlass', 0x8fa6a2, .1, .02);
  // ---- planting
  std('thicket', 0x3c4529, 1, { side: D }); std('leafA', 0x7f9a45, .8, { side: D }); std('leafB', 0x5c6a48, .85, { side: D }); std('leafC', 0x4a6b48, .75, { side: D }); std('leafP', 0x3f6b3d, .6, { side: D }); std('leafG', 0x7d8f52, .8, { side: D }); std('leafGum', 0x7f9444, .7, { side: D });
  const g = new THREE.MeshBasicMaterial({ map: T.gums, transparent: true, alphaTest: .35, side: D, fog: false }); g.name = 'gums'; M.gums = g;
  return M;
}
