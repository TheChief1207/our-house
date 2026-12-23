// The house, built in metres from the approved drawings,
// then matched to the owner's photos and the wrap-around deck in his reference picture.
// x runs plan-east from the outer edge of the west deck, z runs plan-south from
// the north wall face, y is height above the house floor (AHD 53.40).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeMaterials } from './materials.js';

const T10 = Math.tan(Math.PI / 18), T5 = Math.tan(Math.PI / 36);
export const roof1 = z => 3.01 + (z + 0.45) * T5;    // 5 degree roof, falls north
export const roof2 = z => 4.36 - (z - 5.73) * T10;   // 10 degree roof, falls south
const RT = 0.2;                                      // roof build-up / fascia depth
const under1 = z => roof1(z) - RT, under2 = z => roof2(z) - RT;

export const ROOMS = [
  { id: 'front', name: 'Front of house', size: '', at: [0, 0], eye: [26.7, 2.7], look: [11.4, 4.9] },
  { id: 'living', name: 'Living', size: '6.94 x 4.50 m overall', at: [2.9, 8.9], eye: [1.62, 10.25], look: [6.9, 6.9] },
  { id: 'dining', name: 'Dining', size: '', at: [6.1, 9.1], eye: [4.8, 9.3], look: [9.6, 8.7] },
  { id: 'kitchen', name: 'Kitchen', size: '2.70 x 3.21 m', at: [9.5, 9.1], eye: [7.45, 7.9], look: [10.0, 9.7] },
  { id: 'entry', name: 'Entry', size: '1.20 m wide', at: [9.6, 6.9], eye: [10.4, 6.9], look: [3, 7.9] },
  { id: 'hall', name: 'Hall', size: '1.02 m wide', at: [7.06, 4.7], eye: [7.05, 7.4], look: [7.05, 3.0] },
  { id: 'bed1', name: 'Bed 1', size: '3.56 x 3.00 m', at: [2.9, 11.4], eye: [4.42, 11.15], look: [1.7, 13.3] },
  { id: 'wir', name: 'Walk-in robe', size: '2.00 x 3.00 m', at: [5.7, 12.4], eye: [5.65, 11.1], look: [5.75, 13.9] },
  { id: 'ens', name: 'Ensuite', size: '2.70 x 1.50 m', at: [7.8, 11.4], eye: [7.05, 11.15], look: [9.4, 12.0] },
  { id: 'bed2', name: 'Bed 2', size: '3.20 x 3.00 m', at: [5.9, 2.6], eye: [7.3, 2.88], look: [4.6, 0.9] },
  { id: 'bed3', name: 'Study (Bed 3)', size: '2.09 x 3.00 m', at: [5.3, 4.7], eye: [5.95, 5.85], look: [5.0, 3.5] },
  { id: 'bath', name: 'Bath and laundry', size: '3.11 x 3.00 m', at: [9.25, 4.6], eye: [7.95, 4.25], look: [10.6, 5.0] },
  { id: 'garage', name: 'Garage', size: '6.00 x 3.00 m', at: [11.4, 1.6], eye: [8.72, 1.75], look: [14, 1.72], y: 0.2 },
  { id: 'deck', name: 'Deck', size: '4.2 x 3.0 m, plus a 1.0 m wrap', at: [2.1, 4.6], eye: [3.05, 5.85], look: [1.5, 3.6], y: -0.19 },
];

export const LIGHTS = [ // recessed fittings from the electrical plan, [x, z, ceiling height]
  [5.97, 1.63], [5.42, 4.72], [7.06, 4.62], [8.57, 4.54], [10.17, 4.54], [9.43, 6.91],
  [2.30, 7.43], [4.60, 7.43], [6.91, 7.43], [2.30, 9.68], [4.60, 9.68], [6.91, 9.68],
  [9.52, 8.37], [9.52, 9.68], [2.00, 12.40], [3.82, 12.40], [5.68, 12.10], [8.22, 11.38],
  [9.86, 1.63, 2.6], [12.85, 1.63, 2.6], [11.52, 4.91, 3.17], [11.52, 6.91, 3.34],
];

// ---------- natural ground, from the survey contours ----------
const P = (px, py) => [(px - 946.3) / 34.12, (py - 531) / 34.12]; // site plan pixels to metres
const contour = (ahd, ...pts) => pts.map(p => [...P(...p), ahd - 53.4]);
const survey = [
  ...contour(51.7, [905, 505]), ...contour(51.8, [932, 535], [980, 527], [1080, 503]),
  ...contour(52.0, [897, 657], [945, 572], [1060, 571], [1180, 530]),
  ...contour(52.2, [897, 760], [940, 728], [1100, 650], [1284, 525]),
  ...contour(52.4, [890, 866], [946, 822], [1325, 522]),
  ...contour(52.6, [867, 1007], [980, 905], [1180, 740], [1360, 520]),
  ...contour(52.8, [872, 1055], [960, 1033], [1388, 522]),
  ...contour(53.0, [872, 1085], [1050, 1030], [1332, 735], [1432, 520]),
  ...contour(53.2, [872, 1108], [1180, 1020], [1478, 518]),
  ...contour(53.4, [880, 1135], [1230, 1030], [1400, 800], [1523, 515]),
  ...contour(53.6, [900, 1150], [1200, 1070], [1340, 960], [1470, 775], [1570, 515]),
  ...contour(53.8, [903, 1170], [1230, 1085], [1400, 950], [1520, 740], [1620, 515]),
  ...contour(54.1, [914, 1210], [1250, 1125], [1420, 1000], [1540, 800], [1610, 650], [1700, 530]),
  ...contour(54.3, [940, 1290], [1230, 1200], [1430, 1080], [1580, 850], [1720, 640]),
];
function solveTPS(pts) {
  const n = pts.length, N = n + 3, A = [], phi = r2 => r2 > 1e-9 ? 0.5 * r2 * Math.log(r2) : 0;
  for (let i = 0; i < n; i++) {
    const row = pts.map((q, j) => phi((pts[i][0] - q[0]) ** 2 + (pts[i][1] - q[1]) ** 2) + (i === j ? 2 : 0));
    A.push([...row, 1, pts[i][0], pts[i][1], pts[i][2]]);
  }
  A.push([...pts.map(() => 1), 0, 0, 0, 0], [...pts.map(p => p[0]), 0, 0, 0, 0], [...pts.map(p => p[1]), 0, 0, 0, 0]);
  for (let c = 0; c < N; c++) {
    let b = c; for (let r = c; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r;
    [A[c], A[b]] = [A[b], A[c]];
    for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k]; }
  }
  const w = A.map((r, i) => r[N] / r[i]);
  return (x, z) => { let s = w[n] + w[n + 1] * x + w[n + 2] * z; for (let i = 0; i < n; i++) s += w[i] * phi((x - pts[i][0]) ** 2 + (z - pts[i][1]) ** 2); return s; };
}
const tps = solveTPS(survey);
const nat = (x, z) => {
  const cx = Math.min(26, Math.max(-5, x)), cz = Math.min(26, Math.max(-5, z));
  return Math.max(-2.3, Math.min(1.1, tps(cx, cz)));
};
const inside = (poly, x, z) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [d, e] = poly[j];
    if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c;
  }
  return c;
};
// street: footpath centre line from the site plan, extended both ways
const pathLine = [[600, 1400], [780, 1360], [964, 1296], [1060, 1232], [1150, 1205], [1275, 1168], [1420, 1085], [1510, 985], [1580, 840], [1640, 730], [1700, 640], [1762, 566], [1880, 420], [2040, 200]].map(p => P(...p));
const curve = new THREE.CatmullRomCurve3(pathLine.map(([x, z]) => new THREE.Vector3(x, 0, z)));
const street = curve.getSpacedPoints(160).map((p, i, a) => {
  const q = a[Math.min(i + 1, 160)], o = a[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz);
  return { x: p.x, z: p.z, nx: -dz / l, nz: dx / l, y: Math.max(0.55, Math.min(1.0, nat(p.x, p.z))) };
}); // (nx, nz) points away from the block, towards the road
for (let k = 0; k < 12; k++) for (let i = 1; i < 160; i++) street[i].y = (street[i - 1].y + street[i].y + street[i + 1].y) / 3;
function streetInfo(x, z) {
  let b = null, bd = 1e9;
  for (const s of street) { const d = (x - s.x) ** 2 + (z - s.z) ** 2; if (d < bd) { bd = d; b = s; } }
  return { off: (x - b.x) * b.nx + (z - b.z) * b.nz, y: b.y, d: Math.sqrt(bd) };
}
const RWC = new THREE.CatmullRomCurve3([[.43, 15.05], [3.8, 15.05], [7.2, 14.95], [10.02, 13.35], [12.1, 11.35], [13.85, 9.45], [15.4, 7.6]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const cut = [[0.5, 14.95], [3.9, 12.9], [10.9, 5.95], [11.2, 7.65], [15.2, 7.65], ...RWC.getSpacedPoints(40).map((p, i) => { const t = RWC.getTangentAt(i / 40); return [p.x - t.z * .11, p.z + t.x * .11]; }).reverse()];
const garden = [[12.1, 3.3], [14.5, 3.3], [14.5, 4.4], [12.9, 6.4], [12.1, 6.4]];
export const driveV = { A: [14.48, 0, .19], A2: [14.48, 3.26, .19], B: [15.38, 0, .16], C: [15.67, 3.25, .14], D: [14.48, 4.33, .10], E0: [20.3, 0, .5], E: [20.75, .31, .58], F: [19.1, 3.48, .73], G: [18.0, 3.86, .52], H: [16.36, 5.72, .1], I: [11.67, 8.33, -.14], J: [13.62, 9.68, -.14] };
export const driveT = ['ABC', 'ACA2', 'A2CD', 'BE0C', 'E0EF', 'E0FC', 'CFG', 'CGH', 'CHD', 'DHJ', 'DJI'].map(s => s.match(/[A-Z]\d?/g));
const crossover = [[20.6, .1], [18.9, 3.4], [19.6, 4.0], [22.9, 5.9], [25, 2.3], [23.05, 1.35]];
const driveEdge = ['A', 'E0', 'E', 'F', 'G', 'H', 'J', 'I', 'D'].map(k => driveV[k]);
// washed gravel areas: x0, x1, z0, z1, and which sides have a timber edge
const GRAVEL = [[-.35, 4.24, 2.75, 6.2, 'nw'], [-.35, 1.02, 6.2, 10.0, 'w'], [-1.36, 1.02, 10.0, 14.05, 'n'], [-1.4, 4.24, -1.02, -.72, ''], [4.24, 20.3, -1.02, .02, 'w'], [-1.36, -1.08, -.72, 10.0, '']];
export function floorAt(x, z) { // walking surface height for the visitor
  if (x > 8.26 && x < 14.48 && z > 0 && z < 3.2) return .2;
  if (x > 1 && x < 10.9 && z > 6.18 && z < 10.94 || x > 4.24 && x < 10.9 && z > 0 && z < 6.3 || x > 1 && x < 9.7 && z > 10.8 && z < 12.53 || x > 1 && x < 6.91 && z > 12 && z < 14.03) return 0;
  if (x >= 0 && x <= 4.26 && z > 3.16 && z < 6.2) return -.19;
  if (x >= 0 && x <= 1.05 && z >= 6.2 && z < 11) return z < 10.2 ? -.19 : -.39 - Math.floor((z - 10.2) / .27) * .2;
  if (x >= 10.9 && x < 12.15 && z > 3.2 && z < 7.62) return z < 4.31 ? .09 : -.1;
  for (const t of driveT) {
    const [a, b, c] = t.map(k => driveV[k]), d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) return u * a[2] + v * b[2] + (1 - u - v) * c[2];
  }
  if (inside(cut, x, z)) return Math.min(nat(x, z), -.5) + .01;
  { const s = streetInfo(x, z); if (s.off > -.8 && s.off < .8) return s.y + .01; if (inside(APRON, x, z)) return Math.max(apronY(s) - .3 * Math.max(0, -.76 - s.off), slabY(s) + .02); if (s.off >= .8) return s.y + (s.off < 2.5 ? 0 : -.17); if (inside(crossover, x, z)) return slabY(s) + .02; }
  return ground(x, z) + (streetInfo(x, z).off > -1 ? .12 : 0);
}
export const offStreet = (x, z) => streetInfo(x, z).off;
const APRON = [[21.75, .82], [25.55, 2.8], [22.95, 6.47], [20.0, 3.97]], apronY = s => s.y + (s.off < 2.52 ? .036 - .054 * Math.max(0, Math.min(1, (s.off + .3) / 2.6)) : -.018 - .15 * Math.min(1, (s.off - 2.52) / .22));
const slabY = s => s.y + Math.max(-.27, Math.min(0, (s.off + .3) * .1)); // concrete between the driveway and the footpath
const verge = (x, z) => .53 + (x - 20.7) * .075 + z * .07; // gravel strip between the driveway and the side fence, at the street end
export function ground(x, z, raw) {
  let h = nat(x, z);
  const s = streetInfo(x, z);
  if (s.off > -2) { const t = Math.min(1, (s.off + 2) / 1.1); h = h * (1 - t) + (s.y - .03) * t; }
  if (raw) return h;
  if (s.off > -1 && s.off < 1) h = s.y - .1;
  if (s.off > 2.3) h = s.y - .3;
  if (inside(cut, x, z)) h = Math.min(h, -.5) - .07;
  if (inside(garden, x, z)) h = -.14;
  if (inside(driveEdge, x, z)) h = Math.min(h, -.35);
  else if (x > 10 && z > -.5 && z < 12) { // batter the ground down to meet the slab edges
    for (let i = 0; i < driveEdge.length; i++) {
      const a = driveEdge[i], b = driveEdge[(i + 1) % driveEdge.length], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
      if (d < 1.6) h = Math.min(h, a[2] + t * (b[2] - a[2]) - .03 + Math.max(0, d - .15) * .55);
    }
  }
  if (s.off < 0 && x > 17 && x < 27 && z > -1.5 && z < 8) {
    if (inside(crossover, x, z)) h = Math.min(h, slabY(s) - .07);
    else for (let i = 0; i < 6; i++) {
      const a = crossover[i], b = crossover[(i + 1) % 6], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
      if (d < .9) h = Math.min(h, slabY(s) - .05 + Math.max(0, d - .2) * .5);
    }
  }
  if (x > 20 && inside([[20.05, -1.3], [21.7, -1.3], [20.95, .5], [20.05, .35]], x, z)) h = Math.min(h, verge(x, z));
  if (x > 1.1 && x < 10.8 && z > 6.3 && z < 13.9 || x > 4.4 && x < 14.4 && z > .1 && z < 6.3) h = Math.min(h, -.45);
  return h;
}

// ---------- builder ----------
export function buildHouse(T) {
  const M = makeMaterials(T), parts = [], solids = [], caps = [], belts = [];
  const cap = (axis, a0, a1, d, t) => caps.push(axis === 'x' ? [a0, a1, d, d + t] : [d, d + t, a0, a1]); // wall tops for the cutaway view
  const V2 = THREE.Vector2; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Every flat face gets texture coordinates in metres and its own light-map chart.
  function add(geo, mat, group, set, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), dir = new Uint8Array(n / 3), planes = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), charts = {};
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(p, t); b.fromBufferAttribute(p, t + 1).sub(a); c.fromBufferAttribute(p, t + 2).sub(a); b.cross(c);
      const ax = Math.abs(b.x), ay = Math.abs(b.y), az = Math.abs(b.z);
      const k = o.flat || ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2, side = k * 2 + ([b.x, b.y, b.z][k] > 0 ? 1 : 0);
      // in a wall panel each parallel face (ends, door jambs, sills) needs a chart of its own
      const id = o.split ? side + ':' + Math.round([a.x, a.y, a.z][k] * 500) : side; let d = planes.indexOf(id); if (d < 0) d = planes.push(id) - 1;
      dir[t / 3] = d;
      const ch = charts[d] ||= [1e9, 1e9, -1e9, -1e9];
      for (let i = t; i < t + 3; i++) {
        const u = k === 0 ? p.getZ(i) : p.getX(i), v = k === 1 ? p.getZ(i) : p.getY(i);
        uv[i * 2] = u; uv[i * 2 + 1] = v;
        ch[0] = Math.min(ch[0], u); ch[1] = Math.min(ch[1], v); ch[2] = Math.max(ch[2], u); ch[3] = Math.max(ch[3], v);
      }
    }
    const tex = uv.slice();
    if (o.spin) for (let i = 0; i < n; i++) { tex[i * 2] = uv[i * 2 + 1]; tex[i * 2 + 1] = uv[i * 2]; }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', p.clone()); out.setAttribute('normal', g.attributes.normal.clone());
    out.setAttribute('uv', new THREE.BufferAttribute(tex, 2));
    if (o.shift) for (let i = 0; i < n * 2; i++) tex[i] += o.shift;
    if (o.m) out.applyMatrix4(o.m);
    parts.push({ g: out, plane: uv, dir, charts, mat, group, set, k: o.k || 1 });
  }
  const box = (x0, x1, y0, y1, z0, z1, mat, group = 'house', set = 'in', o = {}) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(g, mat, group, set, o);
    if (o.solid) solids.push([x0, x1, z0, z1]);
  };
  const soft = (x0, x1, y0, y1, z0, z1, r, mat, group = 'furniture', o = {}) => {
    const g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, r); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(g, mat, group, 'in', o);
    if (o.solid) solids.push([x0, x1, z0, z1]);
  };
  const cyl = (x, y0, y1, z, r0, r1, mat, group = 'furniture', set = 'in', o = {}) => {
    const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, o.seg || 24); g.translate(x, (y0 + y1) / 2, z); add(g, mat, group, set, o);
  };
  const tube = (pts, r, mat, group = 'furniture', set = 'in', o = {}) =>
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', o.t ?? .5), o.n || 24, r, 8), mat, group, set, o);
  const prism = (pts, y0, y1, mat, group, set, o = {}) => { // plan outline [x, z], extruded up
    const s = new THREE.Shape(pts.map(([x, z]) => new V2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); add(g, mat, group, set, o);
  };
  // wall panel: runs along x or z from a0 to a1, thickness t from coordinate d
  const panel = (axis, a0, a1, d, t, y0, top, holes, mat, group, set) => {
    const f = typeof top === 'function' ? top : () => top;
    const s = new THREE.Shape([[a0, y0], [a1, y0], [a1, f(a1)], [a0, f(a0)]].map(p => new V2(...p)));
    for (const h of holes) if (h[0] < a1 && h[1] > a0) {
      const lo = Math.max(h[4] === 'door' || h[2] === 0 ? h[2] - .012 : h[2], y0), e = lo === y0 ? .0005 : 0;
      s.holes.push(new THREE.Path([[h[0], lo + e], [h[0], h[3]], [h[1], h[3]], [h[1], lo + e]].map(p => new V2(...p))));
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    if (axis === 'x') g.translate(0, 0, d); else { g.rotateY(-Math.PI / 2); g.translate(d + t, 0, 0); }
    add(g, mat, group, set, { split: 1 });
  };
  const run = (axis, a0, a1, d, t, y0, y1, mat, group, set, o) => axis === 'x' ? box(a0, a1, y0, y1, d, d + t, mat, group, set, o) : box(d, d + t, y0, y1, a0, a1, mat, group, set, o);
  const block = (axis, a0, a1, d, t, holes) => { // walls you cannot walk through, minus doorways
    let c = a0;
    for (const h of holes.filter(h => h[4] === 'door').sort((p, q) => p[0] - q[0])) { solids.push(axis === 'x' ? [c, h[0], d, d + t] : [d, d + t, c, h[0]]); c = h[1]; }
    solids.push(axis === 'x' ? [c, a1, d, d + t] : [d, d + t, c, a1]);
  };
  const skirt = (axis, a0, a1, d, dirn, y, holes) => {
    let c = a0; const t = .012, z0 = dirn > 0 ? d : d - t;
    for (const h of [...holes.filter(h => h[4] === 'door').sort((p, q) => p[0] - q[0]), [a1, a1]]) { const e = h[0] - (h[4] ? .06 : 0); if (e - c > .03) run(axis, c, e, z0, t, y, y + .09, M.trim, 'house', 'in'); c = h[1] + .06; }
  };

  // ---------- external walls ----------
  const G = .2, F = 0; // garage and house floor levels
  const W = { // openings: [from, to, sill, head, kind]
    W01: [4.03, 4.93, 1.5, 2.1], W02: [8.30, 9.66, 1.175, 2.1], W03: [7.77, 8.67, 1.5, 2.1], W04: [1.87, 3.97, 1.5, 2.1],
    W05: [11.36, 13.46, .9, 2.1], W06: [1.65, 3.75, .9, 2.1], W07: [3.67, 5.77, .9, 2.1], W08: [.57, 2.67, .9, 2.1],
    W09: [4.92, 7.02, 1.7, 2.1], W10: [9.27, 11.37, 1.7, 2.1],
    D01: [.28, 2.98, .2, 2.3, 'door'], D02: [11.0, 11.92, .2, 2.3, 'door'], D03: [6.47, 7.39, 0, 2.1, 'door'], D04: [8.40, 10.20, 0, 2.1, 'door'],
  };
  const C = .04, BOT = -.35;
  // axis, from, to, outer face, side the outside is on, roof underside, openings, joints, colour, inner run, brick
  const ext = [
    ['x', 4.24, 14.48, 0, -1, under1(.02), [W.W09, W.W10], [13.99, 12.78, 11.59, 10.38, 9.17, 7.95, 6.76, 5.55], 0, [4.28, 14.44]],
    ['z', .04, 3.22, 14.48, 1, under1, [W.D01], [1.29], 0, [.13, 3.13]],
    ['x', 10.90, 14.48, 3.26, 1, under1(3.24), [W.D02], [12.1, 13.2], 1, [10.86, 14.44]],
    ['z', 3.26, 6.18, 10.90, 1, under1, [W.W01], [4.3, 5.35, 5.9], 0, [3.22, 6.22]],
    ['z', 6.18, 10.90, 10.90, 1, under2, [W.D03, W.W02], [6.43, 7.66, 8.87, 10.06], 0, [6.22, 10.81]],
    ['x', 9.70, 10.90, 10.94, 1, under2(10.92), [], [], 0, [9.6, 10.86]],
    ['z', 10.94, 12.49, 9.70, 1, under2, [], [12.07], 0, [10.9, 12.4]],
    ['x', 6.91, 9.70, 12.53, 1, under2(12.51), [W.W03], [6.98, 8.2, 9.4], 0, [6.87, 9.66]],
    ['z', 12.53, 13.99, 6.91, 1, under2, [], [13.3], 0, [12.4, 13.9]],
    ['x', 1.0, 6.91, 14.03, 1, under2(14.01), [W.W04], [2.27, 3.48, 4.67, 5.87], 0, [1.04, 6.87]],
    ['z', 6.22, 13.99, 1.0, -1, under2, [W.D04, W.W05], [6.68, 7.9, 9.1, 10.3, 11.5, 12.74], 0, [6.31, 13.9]],
    ['x', 1.0, 4.24, 6.18, -1, under2(6.2), [W.W06], [1.88, 3.1], 0, [1.04, 4.28]],
    ['z', .04, 6.18, 4.24, -1, under1, [W.W07, W.W08], [1.43, 2.62, 3.83, 5.02], 0, [.13, 6.22]],
  ];
  // runs that start or finish in an internal corner carry their brickwork through it
  const inner0 = (x, a, f) => x === 'x' ? [3.26, 10.94, 12.53].includes(f) : [3.26, 10.94, 12.53].includes(a), inner1 = (x, a, f) => x === 'x' ? f === 6.18 : f === 4.24;
  for (const [axis, a0, a1, face, side, top, holes, joints, dark, inner] of ext) {
    const f = typeof top === 'function' ? top : () => top, mat = dark ? M.deep : M.southerly;
    panel(axis, a0, a1, side > 0 ? face - C : face, C, BOT, top, holes, mat, 'house', 'out');
    const gar = axis === 'x' ? (a0 >= 10.9 && face < 4) : face === 14.48;
    const id = side > 0 ? face - .13 : face + C;
    panel(axis, inner[0], inner[1], id, .09, -.02, face === 0 || gar ? 2.62 : 2.42, holes, M.plaster, 'house', 'in');
    block(axis, a0, a1, side > 0 ? face - .13 : face, .13, holes); cap(axis, a0, a1, side > 0 ? face - .13 : face, .13);
    // brick base, set back behind the cladding line
    run(axis, a0 + (inner0(axis, a0, face) ? -.05 : .03), a1 + (inner1(axis, a1, face) ? .05 : -.03), side > 0 ? face - .14 : face + .03, .11, -2.2, BOT + .03, M.brick, 'house', 'out');
    // express joints between the 1200 wide cladding sheets
    const jd = side > 0 ? face : face - .003, jm = dark ? M.jointDark : M.joint;
    for (const j of joints) {
      let y = BOT;
      for (const h of holes.filter(h => j > h[0] - .03 && j < h[1] + .03).sort((p, q) => p[2] - q[2])) { if (h[2] - y > .06) run(axis, j - .005, j + .005, jd, .003, y, h[2] - .05, jm, 'house', null); y = h[3] + .05; }
      run(axis, j - .005, j + .005, jd, .003, y, f(j) - .01, jm, 'house', null);
    }
    let c = a0; const hh = 2.105; // horizontal joint at head height
    for (const h of [...holes.filter(h => h[3] > hh - .06 && h[2] < hh).sort((p, q) => p[0] - q[0]), [a1, a1]]) { if (h[0] - c > .05) run(axis, c, h[0] - (h[0] < a1 ? .05 : 0), jd, .003, hh - .005, hh + .005, jm, 'house', null); c = h[1] + .05; }
  }
  // clerestory wall above the lower roof
  panel('x', 4.245, 10.855, 6.18, .1, 2.6, under2(6.2), [], M.southerly, 'roof', 'out');
  for (const j of [4.9, 6.1, 7.3, 8.5, 9.7]) run('x', j - .005, j + .005, 6.177, .003, 3.6, under2(6.18), M.joint, 'roof', null);
  run('x', 4.81, 5.41, .015, .02, -1.55, -.36, M.accessDoor, 'house', 'out'); // subfloor access

  // ---------- internal walls ----------
  const D = { D05: [6.62, 7.49, 0, 2.1, 'door'], D06: [3.30, 4.17, 0, 2.1, 'door'], D07: [4.15, 5.02, 0, 2.1, 'door'], D08: [1.20, 2.07, 0, 2.1, 'door'], D09: [10.98, 11.85, 0, 2.1, 'door'], D10: [10.98, 11.85, 0, 2.1, 'door'] };
  const iw = (axis, a0, a1, d, holes = [], h = 2.42) => { panel(axis, a0, a1, d, .09, -.02, h, holes, M.plaster, 'house', 'in'); block(axis, a0, a1, d, .09, holes); cap(axis, a0, a1, d, .09); };
  iw('x', 4.33, 8.3, 3.13, [D.D05]); iw('x', 8.26, 10.86, 3.13, [], 2.62);
  iw('x', 4.27, 6.55, 6.22); box(6.55, 7.57, 2.1, 2.42, 6.22, 6.31, M.plaster); iw('x', 7.57, 10.81, 6.22, [[7.75, 9.40, 0, 2.1]]);
  iw('x', 8.07, 10.81, 7.51); iw('x', 1.09, 9.6, 10.81, [D.D08]);
  iw('z', 3.22, 6.22, 6.46, [D.D06]); iw('z', 3.22, 6.22, 7.57, [D.D07]);
  iw('z', .11, 3.13, 8.26, [], 2.62); iw('x', 7.57, 8.26, .94); iw('x', 7.57, 8.26, 2.23);
  iw('z', 10.90, 13.92, 4.69, [D.D09]); iw('z', 10.90, 12.42, 6.78, [D.D10]);
  iw('z', 3.22, 4.01, 9.68); iw('x', 7.66, 9.48, 5.53); iw('z', 5.08, 6.22, 9.48);
  // skirtings
  [['x', 1.13, 6.46, 6.31, 1, []], ['x', 8.07, 10.77, 7.51, -1, []], ['x', 1.13, 8.07, 10.81, -1, [D.D08]], ['z', 6.31, 10.81, 1.13, 1, [W.D04]],
  ['x', 1.13, 4.69, 10.90, 1, [D.D08]], ['x', 1.13, 4.69, 13.9, -1, []], ['z', 10.9, 13.9, 1.13, 1, []], ['z', 10.9, 13.9, 4.69, -1, [D.D09]],
  ['x', 4.37, 7.57, .13, 1, []], ['z', 1.03, 2.23, 8.26, -1, []], ['x', 4.37, 7.57, 3.13, -1, [D.D05]], ['z', .13, 3.13, 4.37, 1, []],
  ['x', 4.37, 6.46, 3.22, 1, []], ['x', 4.37, 6.46, 6.22, -1, []], ['z', 3.22, 6.22, 4.37, 1, []], ['z', 3.22, 6.22, 6.46, -1, [D.D06]],
  ['z', 3.22, 6.22, 6.55, 1, [D.D06]], ['z', 3.22, 6.22, 7.57, -1, [D.D07]]].forEach(a => skirt(a[0], a[1], a[2], a[3], a[4], 0, a[5]));
  // architraves
  const arch = (axis, h, d) => { for (const s of [d - .012, d + .09]) { run(axis, h[0] - .06, h[0], s, .012, 0, 2.16, M.trim, 'house', 'in'); run(axis, h[1], h[1] + .06, s, .012, 0, 2.16, M.trim, 'house', 'in'); run(axis, h[0], h[1], s, .012, 2.1, 2.16, M.trim, 'house', 'in'); } };
  arch('x', D.D05, 3.13); arch('x', D.D08, 10.81); arch('z', D.D06, 6.46); arch('z', D.D07, 7.57); arch('z', D.D09, 4.69); arch('z', D.D10, 6.78);
  // open door leaves: hinge x, z and swing angle
  const leaf = (hx, hz, ang, w = .82) => {
    const m = new THREE.Matrix4().makeRotationY(ang).setPosition(hx, 0, hz);
    box(0, w, .01, 2.08, -.0175, .0175, M.door, 'house', 'in', { m });
    for (const s of [-1, 1]) box(w - .17, w - .05, 1.0, 1.02, s > 0 ? .045 : -.055, s > 0 ? .055 : -.045, M.metal, 'house', null, { m });
    box(w - .06, w - .05, .99, 1.03, -.05, .05, M.metal, 'house', null, { m });
  };
  leaf(7.45, 3.09, Math.PI / 2 - .05); leaf(1.24, 10.95, -Math.PI / 2 + .04); leaf(6.74, 11.02, Math.PI - .08);
  // cavity sliders, mostly inside the wall
  box(6.49, 6.52, .01, 2.09, 3.98, 4.17, M.door); box(7.60, 7.63, .01, 2.09, 4.15, 4.32, M.door); box(4.72, 4.75, .01, 2.09, 11.67, 11.85, M.door);

  // ---------- floors and ceilings ----------
  const fl = (x0, x1, z0, z1, mat, y = 0, o) => box(x0, x1, y - .02, y, z0, z1, mat, 'house', 'in', o);
  fl(1.1, 10.8, 6.26, 10.85, M.floor); fl(6.5, 7.61, 3.18, 6.26, M.floor); fl(7.61, 9.52, 5.58, 6.26, M.floor);
  fl(4.3, 8.3, .1, 3.18, M.carpet); fl(4.3, 6.5, 3.18, 6.26, M.carpet); fl(1.1, 4.735, 10.85, 13.93, M.carpet); fl(4.735, 6.82, 10.85, 13.93, M.carpet);
  fl(6.82, 9.6, 10.85, 12.43, M.tile); fl(7.61, 10.8, 3.18, 5.58, M.tile); fl(9.52, 10.8, 5.58, 6.26, M.tile);
  fl(8.32, 14.48, .1, 3.2, M.concrete, G);
  for (const [x0, x1, z0, z1] of [[6.485, 6.515, 3.30, 4.17], [7.595, 7.625, 4.15, 5.02], [6.62, 7.49, 3.165, 3.195], [1.20, 2.07, 10.835, 10.865], [6.805, 6.835, 10.98, 11.85]]) box(x0, x1, -.004, .005, z0, z1, M.steel, 'house', null); // metal strips where one floor meets the next
  const ce = (x0, x1, z0, z1, y = 2.4) => box(x0, x1, y, y + .03, z0, z1, M.ceiling, 'roof', 'in');
  ce(1.09, 10.81, 6.265, 10.855); ce(1.09, 6.82, 10.855, 13.94); ce(6.82, 9.61, 10.855, 12.44); ce(4.33, 8.3, .09, 6.265); ce(8.3, 10.81, 3.175, 6.265); ce(8.26, 14.39, .09, 3.175, 2.6);
  // floor zone, hidden, stops light and views passing under the house
  box(1.05, 10.85, -.3, -.05, 6.24, 10.9, M.floorBase, 'house', null); box(1.05, 6.85, -.3, -.05, 10.9, 13.95, M.floorBase, 'house', null); box(6.8, 9.65, -.3, -.05, 10.9, 12.45, M.floorBase, 'house', null); box(4.3, 8.3, -.3, -.05, .06, 3.2, M.floorBase, 'house', null); box(8.3, 14.4, -.3, .15, .06, 3.2, M.floorBase, 'house', null); box(4.3, 10.85, -.3, -.05, 3.2, 6.24, M.floorBase, 'house', null);

  // ---------- windows and external doors ----------
  const win = (axis, h, face, side, o = {}) => { // o.split: which half opens
    const [a0, a1, y0, y1] = h, w = .045, d = side > 0 ? face - .085 : face - .012, t = .097, q = 'house', lf = o.leaf || q;
    run(axis, a0, a1, d, t, y1 - w, y1, M.frame, q, 'out'); run(axis, a0, a1, d, t, y0, y0 + w, M.frame, q, 'out');
    run(axis, a0, a0 + w, d, t, y0 + w, y1 - w, M.frame, q, 'out'); run(axis, a1 - w, a1, d, t, y0 + w, y1 - w, M.frame, q, 'out');
    const rd = side > 0 ? face - .142 : face + .085, rt = .057; // painted timber reveal
    if (!o.noReveal) { run(axis, a0 - .001, a1, rd, rt, y1 - .018, y1 + .001, M.trim, q, 'in'); run(axis, a0 - .001, a1, rd, rt, y0 - .001, y0 + .018, M.trim, q, 'in'); run(axis, a0 - .001, a0 + .018, rd, rt, y0 + .018, y1 - .018, M.trim, q, 'in'); run(axis, a1 - .018, a1 + .001, rd, rt, y0 + .018, y1 - .018, M.trim, q, 'in'); }
    const gd = side > 0 ? face - .045 : face + .02, gm = o.obscure ? M.glassObscure : M.glass;
    const m = (a0 + a1) / 2, panes = o.single ? [[a0, a1, 1]] : [[a0, m, o.split !== 1], [m, a1, o.split === 1]];
    if (!o.single) run(axis, m - .025, m + .025, d + .005, t - .01, y0 + w, y1 - w, M.frame, q, 'out');
    for (const [b0, b1, sash] of panes) {
      const s = o.door ? .085 : .035;
      if (sash || o.door) { const c0 = b0 + (b0 === a0 ? w : .025), c1 = b1 - (b1 === a1 ? w : .025), dd = d + .02, tt = .06; run(axis, c0, c1, dd, tt, y0 + w, y0 + w + s, M.frame, lf, 'out'); run(axis, c0, c1, dd, tt, y1 - w - s, y1 - w, M.frame, lf, 'out'); run(axis, c0, c0 + s, dd, tt, y0 + w + s, y1 - w - s, M.frame, lf, 'out'); run(axis, c1 - s, c1, dd, tt, y0 + w + s, y1 - w - s, M.frame, lf, 'out'); }
      run(axis, b0 + .03, b1 - .03, gd, .006, y0 + .03, y1 - .03, gm, lf, null);
    }
    if (o.handle) { const s = o.handle, hd = side > 0 ? face + .012 : face - .06; run(axis, s, s + .13, hd, .02, y0 + 1.0, y0 + 1.02, M.metal, lf, null); run(axis, s, s + .03, hd - .03, .05, y0 + .95, y0 + 1.07, M.metal, lf, null); }
  };
  win('z', W.W01, 10.90, 1, { obscure: 1, single: 1 }); win('z', W.W02, 10.90, 1, { split: 1 }); win('x', W.W03, 12.53, 1, { obscure: 1, single: 1 });
  win('x', W.W04, 14.03, 1, {}); win('z', W.W05, 1.0, -1); win('x', W.W06, 6.18, -1, { split: 1 }); win('z', W.W07, 4.24, -1); win('z', W.W08, 4.24, -1);
  win('x', W.W09, 0, -1, { split: 1 }); win('x', W.W10, 0, -1, { split: 1 });
  win('x', W.D02, 3.26, 1, { single: 1, door: 1, handle: 11.06 }); win('z', W.D03, 10.90, 1, { single: 1, door: 1, handle: 6.53, leaf: 'doorF' }); win('z', W.D04, 1.0, -1, { door: 1, handle: 9.2 });
  // garage panel-lift door
  for (let i = 0; i < 5; i++) {
    box(14.385, 14.40, .2 + i * .42 + .004, .2 + (i + 1) * .42 - .004, .28, 2.98, M.deepMetal, 'shut' + i, 'out');
    for (const u of [.14, .28]) box(14.40, 14.402, .2 + i * .42 + u - .004, .2 + i * .42 + u + .004, .28, 2.98, M.jointDark, 'shut' + i, null);
    { // panel i when open: its foot is nearest the street
      const x1 = 14.12 - i * .42, x0 = x1 - .42, q = 'open' + i; box(x0 + .003, x1 - .003, 2.425, 2.46, .28, 2.98, M.deepMetal, q, 'in');
      for (const z of [.31, .95, 1.63, 2.31, 2.95]) box(x0 + .01, x1 - .014, 2.405, 2.425, z - .025, z + .025, M.deepMetal, q, 'in');
      box(x0 + .005, x0 + .025, 2.41, 2.425, .28, 2.98, M.jointDark, q, 'in');
    }
  }
  for (const [z0, z1, y0, y1] of [[.24, .28, .2, 2.34], [2.98, 3.02, .2, 2.34], [.24, 3.02, 2.3, 2.34]]) box(14.47, 14.495, y0, y1, z0, z1, M.frame, 'house', 'out');

  // ---------- roofs ----------
  const roof = (outline, f, group = 'roof') => {
    const layer = (pts, y0, y1, mat) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new V2(x, -z))), { depth: y1 - y0, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + y0 + f(p.getZ(i)));
      g.computeVertexNormals(); add(g, mat, group, 'out');
    };
    layer(outline, -.02, 0, M.roofing); layer(outline, -.185, -.021, M.deepMetal); layer(outline, -.2, -.186, M.soffit);
  };
  roof([[3.79, -.45], [14.93, -.45], [14.93, 3.71], [12.145, 3.71], [12.145, 7.61], [10.905, 7.61], [10.905, 6.175], [3.79, 6.175]], roof1);
  roof([[.55, 5.73], [11.35, 5.73], [11.35, 11.39], [10.15, 11.39], [10.15, 12.98], [7.36, 12.98], [7.36, 14.48], [.55, 14.48]], roof2);
  const flash = (x0, x1, z0, z1, y0, y1) => box(x0, x1, y0, y1, z0, z1, M.deepMetal, 'roof', 'out');
  flash(4.24, 10.90, 6.10, 6.18, roof1(6.1) - .01, roof1(6.1) + .1);
  // gutters: quad profile on the low edges
  const gutter = (x0, x1, z, s, y) => { const a = z + s * .115; const [lo, hi] = s > 0 ? [z, a] : [a, z]; flash(x0, x1, lo, hi, y - .13, y - .118); flash(x0, x1, s > 0 ? a - .008 : a, s > 0 ? a : a + .008, y - .13, y - .02); flash(x0, x0 + .008, lo, hi, y - .13, y - .02); flash(x1 - .008, x1, lo, hi, y - .13, y - .02); };
  gutter(3.79, 14.93, -.45, -1, roof1(-.45)); gutter(.55, 7.36, 14.48, 1, roof2(14.48)); gutter(7.36, 10.15, 12.98, 1, roof2(12.98)); gutter(10.15, 11.35, 11.39, 1, roof2(11.39));
  const dp = (x, z, gz, y, dz) => { tube([[x, y - .13, gz], [x, y - .25, gz], [x, y - .42, z], [x, y - .6, z], [x, -.9, z]], .045, M.deepMetal, 'house', 'out', { t: .1, n: 40 }); };
  dp(4.31, -.06, -.5, roof1(-.45)); dp(1.08, 14.09, 14.53, roof2(14.48)); dp(9.62, 12.59, 13.03, roof2(12.98)); dp(10.82, 11.0, 11.44, roof2(11.39));

  for (const x of [5.0, 6.2, 7.4, 8.6, 9.8, 11.0, 12.2, 13.4]) box(x - .11, x + .11, roof1(-.24) - .212, roof1(-.24) - .204, -.33, -.13, M.vent, 'roof', 'out');

  // ---------- porch, wrap-around deck ----------
  for (const z of [4.25, 5.35, 6.44, 7.54]) { box(12.045, 12.135, -.12, under1(z), z - .045, z + .045, M.posts, 'house', 'out'); solids.push([12.04, 12.14, z - .05, z + .05]); }
  for (let i = 0; i < 11; i++) box(10.92, 12.145, .068, .09, 3.28 + i * .094, 3.28 + i * .094 + .088, M.merbau, 'house', 'out');
  box(10.92, 12.145, -.11, .066, 4.28, 4.32, M.merbau, 'house', 'out'); box(12.1, 12.145, -.11, .066, 3.28, 4.28, M.merbau, 'house', 'out');
  prism([[10.905, 4.32], [12.145, 4.32], [12.145, 6.4], [13.02, 6.4], [12.2, 7.62], [10.905, 7.62]], -.25, -.1, M.paving, 'site', 'out');
  const DY = -.19;
  // main deck 4.2 x 3.0 m in the corner of the two wings, then a 1 m strip past the living room slider to the stairs
  const DN = 3.16, DS = 6.14, DE = 4.21, DW = 0, RY = .79, dk = (x0, x1, y0, y1, z0, z1, mat = M.pine, o) => box(x0, x1, y0, y1, z0, z1, mat, 'house', 'out', o);
  for (let z = DN + .02; z < DS - .02; z += .0955) { const j = 1.25 + 1.8 * ((Math.round(z * 37)) % 2); dk(DW + .02, j - .002, DY - .022, DY, z, z + .09, M.decking); dk(j + .002, DE, DY - .022, DY, z, z + .09, M.decking); }
  for (let z = DN + .02 + .0955 * 31; z < 10.17; z += .0955) dk(DW + .02, .985, DY - .022, DY, z, Math.min(z + .09, 10.2), M.decking);
  dk(DW, .045, DY - .24, DY - .022, DN - .02, 10.21); dk(.045, DE, DY - .24, DY - .022, DN - .02, DN + .025); dk(.045, 1.0, DY - .24, DY - .022, 10.17, 10.215);
  for (let x = .5; x < 4.2; x += .45) dk(x - .0225, x + .0225, DY - .165, DY - .024, DN + .03, x < 1 ? 10.16 : DS);
  for (const z of [4.6, 5.95]) dk(.045, DE, DY - .345, DY - .167, z - .035, z + .035); for (const z of [7.3, 8.65]) dk(.045, .99, DY - .345, DY - .167, z - .035, z + .035);
  const posts = [[.05, DN + .03], [1.42, DN + .03], [2.79, DN + .03], [4.14, DN + .03], [.05, 4.5], [.05, 5.85], [.05, 7.2], [.05, 8.65], [.05, 10.13]];
  for (const [x, z] of posts) { dk(x - .045, x + .045, ground(x, z, true) - .3, RY, z - .045, z + .045); dk(x - .15, x + .15, ground(x, z, true) - .3, ground(x, z, true) + .06, z - .15, z + .15, M.paving); }
  dk(.95 - .045, .95 + .045, ground(.95, 10.13, true) - .3, RY, 10.085, 10.175);
  for (const [x, z] of [[1.42, 4.6], [2.79, 4.6], [1.42, 5.95], [2.79, 5.95]]) dk(x - .045, x + .045, ground(x, z, true) - .3, DY - .345, z - .045, z + .045);
  dk(-.02, .12, RY, RY + .035, DN - .04, 10.2); dk(.12, DE + .02, RY, RY + .035, DN - .04, DN + .10);            // handrail
  for (let i = 4; i < 9; i++) { const a = (i === 4 ? posts[0] : posts[i - 1])[1] + .045, b = posts[i][1] - .045; dk(.03, .07, DY + .08, DY + .125, a, b); dk(.03, .07, RY - .045, RY, a, b); const n = Math.floor((b - a) / .118); for (let k = 0; k < n; k++) { const z = a + (b - a) * (k + .5) / n; dk(.035, .067, DY + .125, RY - .045, z - .016, z + .016); } }
  for (let i = 0; i < 3; i++) { const a = posts[i][0] + .045, b = posts[i + 1][0] - .045, z = DN + .03; dk(a, b, DY + .08, DY + .125, z - .02, z + .02); dk(a, b, RY - .045, RY, z - .02, z + .02); const n = Math.floor((b - a) / .118); for (let k = 0; k < n; k++) { const x = a + (b - a) * (k + .5) / n; dk(x - .016, x + .016, DY + .125, RY - .045, z - .016, z + .016); } }
  solids.push([-.05, .1, DN - .05, 11.0], [.1, 4.24, DN - .05, DN + .09], [.95, 1.0, 10.2, 11.0]);
  for (let i = 0; i < 3; i++) dk(.04, .97, DY - .2 * (i + 1) - .04, DY - .2 * (i + 1), 10.23 + i * .25, 10.5 + i * .25, M.decking);
  const side2 = (x, pts, t) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new V2(...p))), { depth: t, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(x + t, 0, 0); add(g, M.pine, 'house', 'out'); };
  const SF = 11.02, drop = (SF - 10.13) * .8; // stair strings and their rail, falling with the treads
  for (const x of [0, .97]) side2(x, [[10.21, DY - .02], [SF, DY - .66], [SF, DY - .85], [10.85, DY - .85], [10.21, DY - .33]], .035);
  for (const x of [.05, .95]) {
    dk(x - .045, x + .045, ground(x, SF, true) - .3, RY - drop, SF - .045, SF + .045); side2(x - .07, [[10.1, RY + .0], [SF + .08, RY - drop - .06], [SF + .08, RY - drop - .025], [10.1, RY + .035]], .14);
    side2(x - .02, [[10.17, DY + .02], [SF - .04, DY - drop + .05], [SF - .04, DY - drop + .095], [10.17, DY + .065]], .04);
    for (let z = 10.27; z < SF - .08; z += .118) { const f = (z - 10.13) * .8; dk(x - .016, x + .016, DY + .05 - f, RY - f, z - .016, z + .016); }
  }

  // ---------- services on the outside ----------
  // heat pump: drawn under the living room window, moved along the wall so the longer deck clears it
  box(3.90, 4.2, -.97, -.30, 1.0, 1.82, M.appliance, 'house', 'out'); for (const z of [1.12, 1.70]) box(3.88, 4.24, -1.02, -.97, z - .02, z + .02, M.dark, 'house', null);
  { const g = new THREE.CylinderGeometry(.27, .27, .02, 40); g.rotateZ(Math.PI / 2); g.translate(3.895, -.63, 1.33); add(g, M.dark, 'house', null); for (let r = .05; r < .27; r += .035) { const t = new THREE.TorusGeometry(r, .0035, 4, 36); t.rotateY(Math.PI / 2); t.translate(3.882, -.63, 1.33); add(t, M.cream, 'house', null); } }
  for (const [x, z] of [[.6, .03], [-.42, 1.0], [1.87, 2.78], [3.3, 2.62]]) cyl(x, ground(x, z) - .05, ground(x, z) + .035, z, .16, .155, M.lid, 'site', 'out', { seg: 32 });

  // ---------- kitchen ----------
  const cab = (x0, x1, y0, y1, z0, z1, mat = M.cabinet, o) => box(x0, x1, y0, y1, z0, z1, mat, 'house', 'in', o);
  const fronts = (axis, a0, a1, n, face, side, y0, y1, mat = M.cabinet) => { const w = (a1 - a0) / n; for (let i = 0; i < n; i++) run(axis, a0 + i * w + .0015, a0 + (i + 1) * w - .0015, side > 0 ? face : face - .018, .018, y0, y1, mat, 'house', 'in'); };
  const pull = (axis, a, y0, y1, face, side, len) => { // black bar handle: upright between y0 and y1, or level when len is given
    const o = side * .034, d = face + (side > 0 ? 0 : -.0); const R = (p, q, yy0, yy1, e0, e1) => run(axis, p, q, Math.min(d + e0, d + e1), Math.abs(e1 - e0), yy0, yy1, M.black, 'house', null);
    if (len) { R(a - len / 2, a + len / 2, y0 - .006, y0 + .006, o, o + side * .012); for (const s of [-1, 1]) R(a + s * (len / 2 - .02) - .005, a + s * (len / 2 - .02) + .005, y0 - .005, y0 + .005, 0, o); }
    else { R(a - .006, a + .006, y0, y1, o, o + side * .012); for (const y of [y0 + .03, y1 - .03]) R(a - .005, a + .005, y - .005, y + .005, 0, o); }
  };
  cab(8.35, 10.77, .1, .87, 7.6, 8.16, M.carcass, { solid: 1 }); cab(8.35, 8.93, .1, .87, 8.16, 9.19, M.carcass, { solid: 1 }); cab(10.21, 10.77, .1, .87, 8.16, 9.76, M.carcass, { solid: 1 });
  cab(8.39, 10.7, 0, .1, 7.6, 8.1, M.cabinet); cab(8.39, 8.89, 0, .1, 8.1, 9.15, M.cabinet); cab(10.27, 10.77, 0, .1, 8.1, 9.76, M.cabinet);
  fronts('x', 8.97, 9.55, 1, 8.16, 1, .1, .86); pull('x', 9.26, .79, 0, 8.178, 1, .3); fronts('z', 8.2, 9.19, 2, 8.93, 1, .1, .86); pull('z', 8.45, .79, 0, 8.948, 1, .3); pull('z', 8.94, .79, 0, 8.948, 1, .3); fronts('z', 8.8, 9.76, 2, 10.21, -1, .1, .86); pull('z', 9.24, .56, .82, 10.192, -1); pull('z', 9.32, .56, .82, 10.192, -1);
  cab(8.33, 8.35, 0, .87, 7.6, 9.19, M.cabinet); run('x', 8.33, 8.95, 9.19, .018, 0, .87, M.cabinet, 'house', 'in'); // plain white front to the dining side
  cab(8.07, 8.97, .87, .90, 7.6, 9.21, M.stone, { solid: 1 }); cab(8.97, 10.77, .87, .90, 7.6, 8.2, M.stone); cab(10.17, 10.77, .87, .90, 8.2, 8.9, M.stone); cab(10.17, 10.77, .87, .90, 9.7, 9.76, M.stone); cab(10.17, 10.3, .87, .90, 8.9, 9.7, M.stone); cab(10.67, 10.77, .87, .90, 8.9, 9.7, M.stone);
  for (const z of [8.35]) { box(8.10, 8.33, .855, .868, z - .02, z + .02, M.black, 'house', null); box(8.315, 8.328, .60, .86, z - .02, z + .02, M.black, 'house', null); }
  cab(8.07, 10.77, .9, 1.55, 7.601, 7.612, M.splash); cab(10.758, 10.769, .9, 1.175, 7.6, 9.76, M.splash); cab(10.758, 10.769, 1.175, 1.55, 7.6, 8.25, M.splash);
  cab(8.17, 9.57, 1.55, 2.28, 7.6, 7.93, M.carcass); cab(10.17, 10.77, 1.55, 2.28, 7.6, 7.93, M.carcass); cab(9.57, 10.17, 1.60, 2.28, 7.6, 7.93, M.carcass); cab(8.15, 8.17, 1.55, 2.28, 7.6, 7.948, M.cabinet);
  fronts('x', 8.17, 9.57, 3, 7.93, 1, 1.55, 2.28); fronts('x', 9.57, 10.17, 1, 7.93, 1, 1.60, 2.28); fronts('x', 10.17, 10.77, 1, 7.93, 1, 1.55, 2.28); cab(8.17, 10.77, 2.28, 2.40, 7.6, 7.94, M.cabinet); cab(9.62, 10.12, 1.575, 1.60, 7.64, 7.92, M.steel);
  cab(9.58, 10.16, .9, .906, 7.66, 8.14, M.ovenGlass); for (const [x, z, r] of [[9.74, 7.79, .085], [10.0, 7.79, .07], [9.74, 8.0, .07], [10.0, 8.0, .085]]) { const t = new THREE.TorusGeometry(r, .0012, 3, 40); t.rotateX(Math.PI / 2); t.translate(x, .9065, z); add(t, M.steel, 'house', null); }
  cab(9.57, 10.17, .12, .86, 8.16, 8.18, M.black); cab(9.62, 10.12, .20, .66, 8.18, 8.186, M.ovenGlass); box(9.62, 10.12, .70, .715, 8.205, 8.22, M.steel, 'house', null); for (const x of [9.64, 10.1]) box(x - .006, x + .006, .70, .715, 8.18, 8.21, M.steel, 'house', null); box(9.80, 9.94, .765, .815, 8.18, 8.183, M.screen, 'house', null); for (const x of [9.66, 9.72, 10.02, 10.08]) { const g = new THREE.CylinderGeometry(.018, .018, .02, 20); g.rotateX(Math.PI / 2); g.translate(x, .79, 8.19); add(g, M.steel, 'house', null); }
  cab(10.2, 10.206, .12, .86, 8.2, 8.8, M.black); box(10.17, 10.183, .78, .793, 8.27, 8.73, M.steel, 'house', null); for (const z of [8.29, 8.71]) box(10.18, 10.2, .78, .793, z - .006, z + .006, M.steel, 'house', null);
  for (const [z0, z1] of [[8.9, 9.28], [9.32, 9.7]]) { cab(10.3, 10.67, .70, .71, z0, z1, M.dark); cab(10.3, 10.31, .70, .902, z0, z1, M.dark); cab(10.66, 10.67, .70, .902, z0, z1, M.dark); cab(10.3, 10.67, .70, .902, z0, z0 + .01, M.dark); cab(10.3, 10.67, .70, .902, z1 - .01, z1, M.dark); cyl(10.48, .71, .713, (z0 + z1) / 2, .04, .04, M.steel, 'house', null); }
  tube([[10.72, .9, 9.3], [10.72, 1.2, 9.3], [10.70, 1.32, 9.3], [10.62, 1.37, 9.3], [10.53, 1.33, 9.3], [10.51, 1.2, 9.3], [10.51, 1.12, 9.3]], .013, M.black, 'house', null, { n: 40 }); cyl(10.72, .9, .94, 9.3, .024, .022, M.black, 'house', null); box(10.69, 10.75, .955, .965, 9.325, 9.39, M.black, 'house', null);
  // south wall: fridge bay with doors over, open shelves, corner pantry
  cab(8.06, 8.082, 0, 2.28, 10.10, 10.81, M.cabinet); cab(8.082, 9.14, 1.84, 2.28, 10.16, 10.81, M.carcass); fronts('x', 8.085, 9.138, 2, 10.16, -1, 1.845, 2.275); pull('x', 8.575, 1.88, 2.10, 10.142, -1); pull('x', 8.648, 1.88, 2.10, 10.142, -1); cab(9.12, 9.14, 0, 1.84, 10.16, 10.81, M.cabinet); cab(8.06, 9.80, 2.28, 2.40, 10.15, 10.81, M.cabinet); solids.push([8.06, 9.8, 10.12, 10.81]);
  cab(9.14, 9.158, 0, 2.28, 10.18, 10.81, M.cabinet); cab(9.752, 9.77, 0, 2.28, 10.18, 10.81, M.cabinet); cab(9.158, 9.752, 0, 2.28, 10.79, 10.808, M.cabinet); for (const y of [.09, .545, .915, 1.34, 1.71, 2.05, 2.262]) cab(9.158, 9.752, y - .018, y, 10.19, 10.79, M.cabinet); cab(9.158, 9.752, 0, .072, 10.21, 10.23, M.cabinet);
  { const dx = .4, dz = -.44, L = Math.hypot(dx, dz), m = new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(9.77, 0, 10.2); box(.004, L - .004, .06, 2.275, -.01, .01, M.cabinet, 'house', 'in', { m }); box(0, L, 0, .055, .0, .02, M.cabinet, 'house', 'in', { m }); box(.055, .067, .95, 1.45, -.056, -.044, M.black, 'house', null, { m }); for (const y of [.98, 1.42]) box(.056, .066, y - .005, y + .005, -.046, -.01, M.black, 'house', null, { m }); solids.push([9.95, 10.77, 9.95, 10.81]); }
  prism([[9.77, 10.2], [10.17, 9.76], [10.77, 9.76], [10.77, 10.81], [9.77, 10.81]], 2.28, 2.40, M.cabinet, 'house', 'in');

  // ---------- wet areas ----------
  const wc = (cx, back, s) => { // s: direction the pan faces along z
    const zz = (a, b) => s > 0 ? [back + a, back + b] : [back - b, back - a];
    soft(cx - .18, cx + .18, .38, .82, ...zz(.01, .19), .03, M.ceramic, 'house'); soft(cx - .19, cx + .19, .82, .86, ...zz(.0, .2), .012, M.ceramic, 'house');
    const g = new THREE.CylinderGeometry(.19, .15, .38, 32); g.scale(1, 1, 1.25); g.translate(cx, .19, back + s * .43); add(g, M.ceramic, 'house', null); box(cx - .15, cx + .15, 0, .38, ...zz(.05, .4), M.ceramic, 'house', 'in');
    const l = new THREE.CylinderGeometry(.19, .19, .035, 32); l.scale(1, 1, 1.25); l.translate(cx, .4, back + s * .43); add(l, M.ceramic, 'house', null);
  };
  const basin = (cx, cz, y) => { const pts = [[.0, .02], [.13, .02], [.185, .06], [.2, .13], [.19, .13], [.17, .06], [.12, .035], [0, .035]].map(p => new V2(...p)); const g = new THREE.LatheGeometry(pts, 48); g.translate(cx, y, cz); add(g, M.ceramic, 'house', null); };
  // bathroom: vanity 900 x 450 wall hung, shower 1200 x 1140
  cab(8.12, 9.02, .15, .87, 5.08, 5.53, M.cabinet); for (const x of [8.12, 8.57, 9.02]) box(x - (x > 9 ? .002 : .001), x + (x < 8.2 ? .002 : .001), .16, .86, 5.0785, 5.0805, M.joint, 'house', null); pull('x', 8.35, .80, 0, 5.08, -1, .16); pull('x', 8.80, .80, 0, 5.08, -1, .16); cab(8.11, 9.03, .87, .90, 5.07, 5.53, M.stone); basin(8.57, 5.3, .89); tube([[8.57, .9, 5.49], [8.57, 1.12, 5.49], [8.57, 1.13, 5.36]], .014, M.metal, 'house', null, { t: .1 });
  run('x', 8.12, 9.02, 5.515, .012, 1.05, 1.9, M.mirror, 'house', null); wc(10.27, 3.22, 1);
  const tileW = (axis, a0, a1, d, y1 = 2.1) => run(axis, a0, a1, d, .01, 0, y1, M.wallTile, 'house', 'in');
  tileW('x', 9.57, 10.77, 6.21); tileW('z', 5.08, 6.22, 9.57); tileW('z', 5.0, 6.22, 10.76); fl(9.57, 10.77, 5.08, 6.22, M.tile, .003);
  run('x', 9.57, 10.17, 5.08, .008, .02, 2.0, M.showerGlass, 'house', null); run('x', 10.18, 10.77, 5.08, .008, .02, 2.0, M.showerGlass, 'house', null);
  const shower = (x, z, dx, dz) => { tube([[x, 1.0, z], [x, 1.95, z]], .011, M.metal, 'house', null, { t: 0 }); const g = new THREE.CylinderGeometry(.07, .05, .03, 24); g.rotateX(dz * -.7); g.rotateZ(dx * .7); g.translate(x + dx * .1, 1.92, z + dz * .1); add(g, M.metal, 'house', null); tube([[x + dx * .08, 1.9, z + dz * .08], [x + .1, 1.3, z + dz * .06], [x + .03, .95, z + dz * .04], [x, 1.05, z]], .007, M.metal, 'house', null); };
  shower(10.17, 6.18, 0, -1); box(10.735, 10.755, 1.15, 1.165, 4.08, 4.88, M.metal, 'house', null); 
  // laundry nook
  cab(7.67, 8.95, .1, .87, 3.24, 3.84, M.carcass, { solid: 1 }); fronts('x', 7.67, 8.95, 3, 3.84, 1, .1, .86); cab(7.67, 9.67, .87, .9, 3.22, 3.87, M.stone); cab(7.72, 8.3, .9, .905, 3.32, 3.75, M.steel); cab(7.76, 8.26, .905, .907, 3.36, 3.71, M.dark);
  tube([[8.0, .9, 3.28], [8.0, 1.15, 3.28], [8.0, 1.2, 3.36], [8.0, 1.12, 3.42]], .012, M.metal, 'house', null); soft(9.02, 9.62, .02, .85, 3.24, 3.84, .015, M.appliance, 'house');
  { const g = new THREE.CylinderGeometry(.19, .19, .03, 40); g.rotateX(Math.PI / 2); g.translate(9.32, .45, 3.845); add(g, M.ovenGlass, 'house', null); const r = new THREE.TorusGeometry(.2, .02, 12, 48); r.translate(9.32, .45, 3.85); add(r, M.metal, 'house', null); }
  box(7.68, 8.36, .02, 2.1, 3.955, 3.98, M.door); box(7.72, 8.4, .02, 2.1, 3.985, 4.01, M.door); box(7.66, 9.68, 2.1, 2.42, 3.92, 4.01, M.plaster);
  // linen sliders
  for (const [x0, x1, z] of [[7.75, 8.32, 6.235], [8.29, 8.86, 6.262], [8.83, 9.40, 6.235]]) { box(x0 + .022, x1 - .022, .035, 2.075, z + .004, z + .018, M.door); for (const [a, b, c, d] of [[x0, x0 + .024, .01, 2.095], [x1 - .024, x1, .01, 2.095], [x0 + .024, x1 - .024, .01, .04], [x0 + .024, x1 - .024, 2.07, 2.095]]) box(a, b, c, d, z, z + .024, M.robeframe); }
  box(7.75, 9.40, 2.085, 2.1, 6.225, 6.30, M.robeframe); box(7.75, 9.40, 0, .008, 6.225, 6.30, M.robeframe);
  // ensuite
  cab(6.89, 7.77, .15, .87, 11.95, 12.4, M.cabinet); box(7.329, 7.331, .16, .86, 11.9485, 11.9505, M.joint, 'house', null); pull('x', 7.11, .80, 0, 11.95, -1, .16); pull('x', 7.55, .80, 0, 11.95, -1, .16); cab(6.88, 7.78, .87, .90, 11.94, 12.4, M.stone); basin(7.32, 12.17, .89); tube([[7.32, .9, 12.36], [7.32, 1.12, 12.36], [7.32, 1.13, 12.23]], .014, M.metal, 'house', null, { t: .1 });
  run('x', 6.92, 7.72, 12.385, .012, 1.05, 1.9, M.mirror, 'house', null); wc(8.22, 12.4, -1);
  tileW('z', 10.9, 12.4, 9.56); tileW('x', 8.67, 9.57, 12.39); tileW('x', 8.67, 9.57, 10.90); fl(8.67, 9.57, 10.90, 12.40, M.tile, .003);
  run('z', 10.91, 11.68, 8.665, .008, .02, 2.0, M.showerGlass, 'house', null); run('z', 11.62, 12.39, 8.685, .008, .02, 2.0, M.showerGlass, 'house', null); shower(9.12, 12.37, 0, -1);

  // ---------- robes ----------
  for (const [z0, z1] of [[.13, .94], [2.32, 3.13]]) { // 810 wide wardrobes, a pair of hinged doors each, 1200 clear between them
    const m = (z0 + z1) / 2; box(7.585, 7.605, .012, 2.095, z0 + .004, m - .0015, M.door); box(7.585, 7.605, .012, 2.095, m + .0015, z1 - .004, M.door); box(7.57, 7.66, 2.1, 2.42, z0, z1, M.plaster); box(7.7, 8.25, 1.75, 1.77, z0, z1, M.carcass);
    pull('z', m - .045, .92, 1.24, 7.585, -1); pull('z', m + .045, .92, 1.24, 7.585, -1); solids.push([7.58, 8.26, z0, z1]);
  }
  cab(7.62, 8.26, .72, .75, 1.03, 2.23, M.oak, { solid: 1 }); cab(7.62, 7.64, .64, .72, 1.03, 2.23, M.oak); cab(7.98, 8.26, 1.3, 1.32, 1.03, 2.23, M.oak); cab(7.98, 8.26, 1.65, 1.67, 1.03, 2.23, M.oak);
  for (const [x0, x1, z0, z1] of [[4.78, 5.18, 11.88, 13.29], [6.38, 6.78, 11.88, 13.29], [4.78, 6.78, 13.29, 13.9]]) { for (const y of [.3, 1.0, 2.05]) cab(x0, x1, y, y + .02, z0, z1, M.carcass); solids.push([x0, x1, z0, z1]); }
  for (const [x, z0] of [[4.98, 11.9], [6.58, 11.9]]) tube([[x, 1.92, z0], [x, 1.92, 13.3]], .012, M.metal, 'house', null, { t: 0 });
  tube([[4.8, 1.92, 13.6], [6.76, 1.92, 13.6]], .012, M.metal, 'house', null, { t: 0 });
  cab(4.78, 5.18, 0, 2.05, 11.88, 11.9, M.carcass); cab(6.38, 6.78, 0, 2.05, 11.88, 11.9, M.carcass);
  const cloth = [M.cloth1, M.cloth2, M.cloth3, M.cloth4, M.cloth5];
  // ---------- footprints of the modelled furniture (props.bin), so you walk around it ----------
  const furniture = [[1.2, 5.17, 6.31, 7.36], [1.2, 2.2, 7.36, 8.36], [3.21, 4.33, 7.70, 8.26], [2.74, 3.08, 7.66, 8.24], [5.39, 6.81, 8.45, 9.78], [5.63, 6.57, 8.21, 10.03], [2.05, 4.1, 10.42, 10.81], [4.17, 4.83, 10.16, 10.73], [1.92, 3.91, 11.82, 13.9], [1.13, 1.86, 13.48, 13.9], [3.99, 4.69, 13.48, 13.9],
    [5.12, 6.79, .13, 2.2], [4.37, 5.1, .13, .55], [6.82, 7.3, .13, .55], [7.3, 7.7, 1.38, 1.88], [5.6, 6.1, 6.7, 7.2], [7.98, 8.3, 7.83, 8.93],
    [4.47, 5.90, 3.22, 3.88], [4.92, 5.42, 3.88, 4.24], [6.2, 6.46, 4.46, 6.1], [4.37, 5.36, 5.0, 5.84], [5.05, 5.75, 6.02, 6.22], [4.42, 4.7, 5.92, 6.18],
    [1.36, 3.04, 3.3, 3.92], [.38, 1.05, 4.35, 5.1], [3.3, 3.95, 4.8, 5.5], [1.75, 2.7, 4.6, 5.1],
    [8.38, 9.36, .13, .64], [9.36, 11.58, .13, .82], [11.77, 12.8, .13, .64], [8.38, 9.38, 2.64, 3.13], [9.70, 10.34, 2.46, 3.13], [12.1, 14.05, 2.36, 2.72]];
  solids.push(...furniture);
  // heat pump head, smoke alarms, downlights
  soft(1.13, 1.34, 2.0, 2.30, 6.86, 7.72, .035, M.appliance, 'house'); box(1.18, 1.335, 1.995, 2.002, 6.9, 7.68, M.dark, 'house', null); for (const [x, z] of [[7.06, 4.02], [1.62, 10.4]]) cyl(x, 2.37, 2.4, z, .05, .06, M.trim, 'roof', null);
  for (const [x, z, y = 2.4] of LIGHTS) { if (y > 3) continue; cyl(x, y - .006, y + .001, z, .055, .055, M.trim, 'roof', null); cyl(x, y - .008, y - .005, z, .042, .042, M.lamp, 'roof', null); }
  for (const [x, z] of [[8.97, 4.54], [9.12, 11.4]]) { box(x - .14, x + .14, 2.39, 2.4, z - .14, z + .14, M.trim, 'roof', null); }

  // ---------- driveway, retaining wall, street ----------
  const tri = (list, mat, set, dens, drop) => {
    const pos = []; for (const t of list) pos.push(...t.flatMap(([x, z, y]) => [x, y, z])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); }
    add(g, mat, 'site', set === 'none' ? null : set, { k: dens });
  };
  const up = t => { const [a, b, c] = t; return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 0 ? [a, c, b] : t; };
  tri(driveT.map(t => up(t.map(k => driveV[k]))), M.driveway, 'out', 1);
  for (let i = 0; i < driveEdge.length; i++) { // slab edges and 100 high kerbs
    const a = driveEdge[i], b = driveEdge[(i + 1) % driveEdge.length], kerb = [0, 1, 5, 6].includes(i) ? .1 : 0;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    const s = new THREE.Shape([[0, a[2] - 1.0], [L, b[2] - 1.0], [L, b[2] + kerb - (kerb ? 0 : .004)], [0, a[2] + kerb - (kerb ? 0 : .004)]].map(p => new V2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false });
    if (i === 8) continue; add(g, M.driveway, 'site', 'out', { m: new THREE.Matrix4().makeRotationY(ang).setPosition(a[0], 0, a[1]) });
  }
  for (const [a, b, w] of [[[14.52, 1.63], [20.6, .95], .008], [[17.6, .1], [17.55, 4.2], .008], [[14.5, 4.3], [17.9, 3.95], .008], [[12.9, 7.35], [15.0, 7.95], .008], [[13.75, 6.0], [16.1, 6.0], .008], [[15.42, .06], [15.66, 3.3], .10]]) { // saw cuts, and the strip drain in front of the garage
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .4), nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2, l = [];
    for (let i = 0; i < n; i++) { const p = [i / n, (i + 1) / n].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), v = (q, s) => [q[0] + nx * s, q[1] + nz * s, floorAt(q[0] + nx * s, q[1] + nz * s) + (w > .05 ? .006 : .004)]; l.push([v(p[0], -1), v(p[0], 1), v(p[1], -1)], [v(p[1], -1), v(p[0], 1), v(p[1], 1)]); }
    tri(l.map(up), w > .05 ? M.jointDark : M.cutline, 'none', 1);
  }
  { const S1 = [23.05, 1.5], S2 = [21.25, 4.65], S3 = [24.6, 2.4], S4 = [22.7, 5.6]; const v = p => [...p, streetInfo(...p).y + .03]; const e = driveV.E, f = driveV.F; tri([[e, f, v(S1)], [v(S1), f, v(S2)]].map(up), M.path, 'out', .7); tri([[v(S1), v(S2), [S3[0], S3[1], streetInfo(...S3).y - .2]], [[S3[0], S3[1], streetInfo(...S3).y - .2], v(S2), [S4[0], S4[1], streetInfo(...S4).y - .2]]].map(up), M.path, 'out', .7); }
  { // apron from the footpath to the road, dropping over the kerb
    const T1 = [23.05, 1.5], T2 = [21.25, 4.65], ys = p => streetInfo(...p).y + .03, pl = (a, b, c, x, z) => { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / d; return u * a[2] + v * b[2] + (1 - u - v) * c[2]; };
    const past = (x, z) => ((x - T1[0]) * 3.15 + (z - T1[1]) * 1.8) / 3.628, apronH = (x, z, s) => Math.max(apronY(s) - .3 * Math.max(0, -.76 - s.off), slabAt(x, z) + .009 - .2 * Math.max(0, past(x, z) - .05));
    const P1 = [...T1, ys(T1)], P2 = [...T2, ys(T2)], E = driveV.E, F = driveV.F, slabAt = (x, z) => ((x - F[0]) * (P1[1] - F[1]) - (z - F[1]) * (P1[0] - F[0])) > 0 ? pl(E, F, P1, x, z) : pl(P1, F, P2, x, z);
    const n = 24, k = 34, l = [], at = (i, j) => { const a = i / n, b = Math.min(1, j / (k - 2)), m = q => (APRON[0][q] * (1 - a) + APRON[3][q] * a) * (1 - b) + (APRON[1][q] * (1 - a) + APRON[2][q] * a) * b; let x = m(0), z = m(1), s = streetInfo(x, z); if (j >= k - 2) { const w = 2.52 + (j - k + 2) * .13 - s.off; x += .78 * w; z += .62 * w; s = streetInfo(x, z); } return [x, z, j ? apronH(x, z, s) : slabAt(x, z) - .004]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) l.push([at(i, j), at(i, j + 1), at(i + 1, j)], [at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]);
    tri(l.map(up), M.path, 'none', 1);
  }
  const ribbon = (o0, o1, dy, mat, dens, set = 'out') => { const l = []; for (let i = 0; i < 160; i++) { const a = street[i], b = street[i + 1], p = (s, o) => [s.x + s.nx * o, s.z + s.nz * o, s.y + dy]; l.push([p(a, o0), p(a, o1), p(b, o0)], [p(b, o0), p(a, o1), p(b, o1)]); } tri(l.map(up), mat, set, dens); };
  ribbon(-.75, .75, .01, M.path, .3); ribbon(2.35, 2.5, -.03, M.path, .3); ribbon(2.5, 9.5, -.17, M.asphalt, .2); ribbon(9.5, 9.65, -.03, M.path, .2);
  { const l = []; for (let i = 0; i < 160; i++) { const a = street[i], b = street[i + 1], p = (s, y) => [s.x + s.nx * 2.5, s.z + s.nz * 2.5, y]; l.push([p(a, a.y - .03), p(a, a.y - .2), p(b, b.y - .03)], [p(b, b.y - .03), p(a, a.y - .2), p(b, b.y - .2)]); } const pos = l.flatMap(t => t.flatMap(([x, z, y]) => [x, y, z])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(g, M.path, 'site', null); }
  // block retaining wall on the high side of the cut, maximum 980 above the cut level
  const rwc = RWC, rwL = rwc.getLength(), rwn = Math.round(rwL / .40);
  const topAt = u => { const p = rwc.getPointAt(Math.min(1, Math.max(0, u))), t = rwc.getTangentAt(Math.min(1, Math.max(0, u))); return Math.min(.50, Math.max(-.3, Math.ceil((ground(p.x + t.z * -.5, p.z + t.x * .5, true) + .06 + .5) / .2) * .2 - .5)); };
  for (let c = -2; c < 5; c++) for (let k = 0; k <= rwn; k++) { // courses 200 high in stretcher bond
    const u0 = (k - (c & 1 ? .5 : 0)) / rwn, u = u0 + .5 / rwn; if (u < 0 || u > 1) continue; const y = -.5 + c * .2, cap = y + .2 >= topAt(u) - .01; if (y + .2 > topAt(u) + .01) continue;
    const p = rwc.getPointAt(u), t = rwc.getTangentAt(u), w = rwL / rwn - .006 - rnd() * .006, g = new RoundedBoxGeometry(w, .194, .22 + (cap ? .02 : 0), 1, .018 + rnd() * .012);
    { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const r = Math.sin(q.getX(i) * 91 + k * 7.3 + c) * Math.cos(q.getY(i) * 83 + k * 3.1) * .004; q.setZ(i, q.getZ(i) + r); } g.computeVertexNormals(); }
    add(g, rnd() < .5 ? M.blocks : M.blocksB, 'site', 'out', { k: .7, m: new THREE.Matrix4().makeRotationY(Math.atan2(-t.z, t.x) + (rnd() - .5) * .012).setPosition(p.x + (rnd() - .5) * .008, y + .1, p.z + (rnd() - .5) * .008), shift: rnd() * 3 });
  }
  // ground surface, with gravel laid over it
  const drapeG = (x0, x1, z0, z1, edges) => {
    const s = .25, nx = Math.max(1, Math.round((x1 - x0) / s)), nz = Math.max(1, Math.round((z1 - z0) / s)), l = [], v = (i, j) => { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; return [x, z, ground(x, z) + .03]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) l.push([v(i, j), v(i, j + 1), v(i + 1, j)], [v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)]);
    tri(l.map(up), M.gravel, 'out', .6);
    for (const e of edges || '') { const [a, b] = { n: [[x0, z0], [x1, z0]], s: [[x0, z1], [x1, z1]], w: [[x0, z0], [x0, z1]], e: [[x1, z0], [x1, z1]] }[e], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .9); for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], y0 = ground(...p), y1 = ground(...q), g = new THREE.BoxGeometry(L / n, .15, .04); g.translate(L / n / 2, 0, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + (P.getX(i) > .01 ? y1 : y0) - .01); add(g, M.pine, 'site', 'out', { m: new THREE.Matrix4().makeRotationY(Math.atan2(-(q[1] - p[1]), q[0] - p[0])).setPosition(p[0], 0, p[1]) }); } }
  };
  {
    const line = (lo, hi, a, b, s) => { const r = []; for (let v = a; v <= b + 1e-6; v += s) r.push(+v.toFixed(3)); let g = s; while (r[r.length - 1] < hi) { g *= 1.5; r.push(Math.min(hi, r[r.length - 1] + g)); } g = s; while (r[0] > lo) { g *= 1.5; r.unshift(Math.max(lo, r[0] - g)); } return r; };
    const xs = line(-70, 90, -7, 27, .2), zs = line(-70, 90, -7, 24, .2), H = xs.map(x => zs.map(z => ground(x, z) - (GRAVEL.some(b => x > b[0] - .12 && x < b[1] + .12 && z > b[2] - .12 && z < b[3] + .15) ? .09 : 0))), pos = [], idx = [], nx = xs.length, nz = zs.length;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) pos.push(xs[i], H[i][j], zs[j]);
    const core = (i, j) => xs[i] >= -7.01 && xs[i + 1] <= 27.01 && zs[j] >= -7.01 && zs[j + 1] <= 24.01, far = [];
    for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const a = i * nz + j, q = [a, a + 1, a + nz, a + nz, a + 1, a + nz + 1]; (core(i, j) ? idx : far).push(...q); }
    for (const [ix, set] of [[idx, 'out'], [far, null]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const f = g.toNonIndexed(); add(f, set ? M.grass : M.far, set ? 'ground' : 'context', set, { k: .28, flat: 1 }); }
    prism(garden, -.3, -.115, M.gravel, 'site', 'out');
    { // clip the area to half-metre cells so it can follow the ground
      const side = (poly, k, v, s) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], A = s * (a[k] - v) >= 0, B = s * (b[k] - v) >= 0; if (A) o.push(a); if (A !== B) { const t = (v - a[k]) / (b[k] - a[k]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
      const l = [], y = (x, z) => Math.min(nat(x, z), -.5) + .01;
      for (let x = 0; x < 16; x += .5) for (let z = 5.5; z < 15.5; z += .5) { let q = side(side(side(side(cut, 0, x, 1), 0, x + .5, -1), 1, z, 1), 1, z + .5, -1); if (q.length < 3) continue; const c = q.map(p => new V2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(c, [])) l.push(t.map(i => [q[i][0], q[i][1], y(...q[i])])); }
      tri(l.filter(t => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0])) > 1e-6).map(up), M.gravel, 'out', .6);
    }
    { const a = [21.55, -1.02], b = [20.88, .33], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(L, .14, .04); g.translate(L / 2, 0, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + (P.getX(i) > .1 ? verge(...b) : verge(...a)) - .01); add(g, M.pine, 'site', 'out', { m: new THREE.Matrix4().makeRotationY(Math.atan2(-(b[1] - a[1]), b[0] - a[0])).setPosition(a[0], 0, a[1]) }); } // edging where the front grass starts
    // washed gravel: under and around the deck, down the north side, along the boundary
    for (const [x0, x1, z0, z1, e] of GRAVEL) drapeG(x0, x1, z0, z1, e);
    { const Q = [[20.28, -1.02], [21.55, -1.02], [20.86, .37], [20.31, .08]], n = 6, k = 8, l = [], v = (i, j) => { const a = i / n, b = j / k, m = q => (Q[0][q] * (1 - a) + Q[1][q] * a) * (1 - b) + (Q[3][q] * (1 - a) + Q[2][q] * a) * b; return [m(0), m(1), verge(m(0), m(1)) + .03]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) l.push([v(i, j), v(i, j + 1), v(i + 1, j)], [v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)]); tri(l.map(up), M.gravel, 'out', .6); } // on to the footpath
  }

  // ---------- fences, matched to the photos ----------
  const bay = (ax, az, bx, bz, h = 1.8, last) => { // Colorbond bay between two posts, raked to follow the ground
    const L = Math.hypot(bx - ax, bz - az), y0 = ground(ax, az, true), y1 = ground(bx, bz, true), m = new THREE.Matrix4().makeRotationY(Math.atan2(-(bz - az), bx - ax)).setPosition(ax, 0, az), R = Math.round(L / .197), P = [];
    const rake = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + y0 + (y1 - y0) * p.getX(i) / L); g.computeVertexNormals(); return g; };
    for (let r = 0; r < R; r++) for (const [u, d] of [[0, 0], [.098, 0], [.116, .024], [.168, .024], [.186, 0]]) P.push([r * L / R + u, d]); P.push([L, 0]);
    const s = new THREE.Shape([...P.map(([u, d]) => new V2(u, -d)), ...P.slice().reverse().map(([u, d]) => new V2(u, -d + .004))]), g = new THREE.ExtrudeGeometry(s, { depth: h - .08, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, .06, 0); add(rake(g.toNonIndexed()), M.fencec, 'site', 'out', { m, k: .5 });
    for (const [a, b, w] of [[.03, .09, .042], [h - .05, h, .05]]) { const r = new THREE.BoxGeometry(L, b - a, w); r.translate(L / 2, (a + b) / 2, .01); add(rake(r), M.fencec, 'site', 'out', { m, k: .5 }); }
    const post = (x, z, y) => { box(x - .032, x + .032, y - .3, y + h + .06, z - .032, z + .032, M.fencec, 'site', 'out', { k: .5 }); box(x - .038, x + .038, y + h + .06, y + h + .075, z - .038, z + .038, M.fencec, 'site', null); };
    post(ax, az, y0); if (last) post(bx, bz, y1);
  };
  const fenceLine = pts => { for (let s = 0; s < pts.length - 1; s++) { const [a, b] = [pts[s], pts[s + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.38); for (let i = 0; i < n; i++) bay(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n, 1.8, s === pts.length - 2 && i === n - 1); } };
  fenceLine([[24.3, -1.05], [14.3, -1.05], [-1.45, -1.05], [-1.35, 3], [-1.06, 13.9], [-.97, 19.36]]);
  bay(-1.03, 13.9, -.02, 13.9, 1.55, 1, 'site'); solids.push([-1.1, -.02, 13.86, 13.94], [20.9, 21.55, -1.1, .3]);
  const gate = (hx, hz, dx, dz, L, h, group, y) => { // ribbed gate leaf in a steel frame, hinged at (hx, hz)
    const m = new THREE.Matrix4().makeRotationY(Math.atan2(-dz, dx)).setPosition(hx, y, hz), R = Math.round(L / .197), P = []; for (let r = 0; r < R; r++) for (const [u, d] of [[0, 0], [.098, 0], [.116, .024], [.168, .024], [.186, 0]]) P.push([.02 + (r * (L - .04)) / R + u * (L - .04) / L, d]); P.push([L - .02, 0]);
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([...P.map(([u, d]) => new V2(u, -d)), ...P.slice().reverse().map(([u, d]) => new V2(u, -d + .004))]), { depth: h - .10, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, .08, 0); add(g.index ? g.toNonIndexed() : g, M.fencec, group, 'out', { m, k: .5 });
    for (const [a, b, c, d] of [[0, L, .05, .095], [0, L, h - .05, h], [0, .04, .05, h], [L - .04, L, .05, h]]) box(a, b, c, d, -.015, .032, M.fencec, group, 'out', { m, k: .5 });
    for (const yy of [.22, h - .26]) box(-.03, .06, yy, yy + .09, -.03, -.014, M.black, group, null, { m }); box(L - .10, L + .01, .98, 1.10, -.035, -.014, M.black, group, null, { m }); box(L - .13, L - .03, 1.03, 1.045, -.075, -.06, M.black, group, null, { m }); box(L - .045, L - .03, 1.03, 1.045, -.065, -.03, M.black, group, null, { m });
  };
  { const y = ground(.5, 13.9, true) + .03; gate(.03, 13.9, 1, 0, .90, 1.78, 'gateW', y); const yN = ground(14.3, -.5, true) + .04; gate(14.3, -1.0, 0, 1, .94, 1.72, 'gateN', yN); }
  box(.955, .995, ground(.97, 13.9, true) - .2, ground(.97, 13.9, true) + 1.85, 13.87, 13.93, M.fencec, 'site', 'out'); // latch post on the house corner
  box(.90, .995, -.62, -.30, 13.30, 13.48, M.appliance, 'house', 'out'); cyl(.965, ground(.97, 13.39, true), -.62, 13.39, .014, .014, M.robeframe, 'house', null);

  { // charcoal slat fence along the street, seven rails on steel posts
    for (const run of [[[20.92, .24], [21.50, -1.0]], null]) {
    const c = run ? new THREE.LineCurve3(new THREE.Vector3(run[0][0], 0, run[0][1]), new THREE.Vector3(run[1][0], 0, run[1][1])) : new THREE.CatmullRomCurve3([[18.72, 4.2], [17.0, 7.5], [14.75, 11.95], [12.3, 14.5], [9.5, 16.7], [4.2, 18.4], [-.93, 19.38]].map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.max(1, Math.round(c.getLength() / 1.95));
    for (let i = 0; i <= n; i++) {
      const p = c.getPointAt(i / n), y = ground(p.x, p.z, true); box(p.x - .025, p.x + .025, y - .3, y + 1.12, p.z - .025, p.z + .025, M.fpost, 'site', 'out'); if (i === n) break;
      const q = c.getPointAt((i + 1) / n), y1 = ground(q.x, q.z, true), L = Math.hypot(q.x - p.x, q.z - p.z), m = new THREE.Matrix4().makeRotationY(Math.atan2(-(q.z - p.z), q.x - p.x)).setPosition(p.x, 0, p.z);
      for (let k = 0; k < 7; k++) { const g = new THREE.BoxGeometry(L - .006, .088, .022); g.translate(L / 2, .12 + k * .152 + .044, .037); const P = g.attributes.position; for (let j = 0; j < P.count; j++) P.setY(j, P.getY(j) + y + (y1 - y) * P.getX(j) / L); add(g, M.slat, 'site', 'out', { m, k: .7, shift: rnd() * 2 }); }
    }
    }
  }
  // ---------- setting: approximate, for scale and context ----------
  const nb = (x0, x1, z0, z1, y, rise = 1.7, wall = M.neighbour) => {
    box(x0, x1, y - 1.5, y + 2.5, z0, z1, wall, 'context', 'out', { k: .15 }); const e = .5, w = Math.min(x1 - x0, z1 - z0) / 2 + e, a = [x0 - e, z0 - e], c = [x1 + e, z1 + e], Y = y + 2.5, lx = x1 - x0 > z1 - z0;
    const r0 = lx ? [a[0] + w, Y + rise, (z0 + z1) / 2] : [(x0 + x1) / 2, Y + rise, a[1] + w], r1 = lx ? [c[0] - w, Y + rise, (z0 + z1) / 2] : [(x0 + x1) / 2, Y + rise, c[1] - w];
    const p = [[a[0], Y, a[1]], [c[0], Y, a[1]], [c[0], Y, c[1]], [a[0], Y, c[1]]], f = lx ? [[p[0], r0, r1], [p[0], r1, p[1]], [p[1], r1, p[2]], [p[2], r1, r0], [p[2], r0, p[3]], [p[3], r0, p[0]]] : [[p[0], r0, p[1]], [p[1], r0, r1], [p[1], r1, p[2]], [p[2], r1, p[3]], [p[3], r1, r0], [p[3], r0, p[0]]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(2), 3)); g.computeVertexNormals(); add(g, M.neighbourRoof, 'context', 'out', { k: .15 }); box(a[0], c[0], Y - .15, Y, a[1], c[1], M.neighbour, 'context', 'out', { k: .15 });
    for (let u = x0 + 1.5; u < x1 - 1.5; u += 3) for (const z of [z0 - .02, z1]) box(u, u + 1.6, y + .8, y + 2.0, z, z + .02, M.farGlass, 'context', null);
  };
  nb(-15, -4.5, -17, -5.2, -2.7, 1.8, M.brick2); nb(-1.6, 10.6, -14.5, -2.3, -1.35, 1.8, M.brick2); nb(14.6, 24.5, -16, -5.5, .1);
  nb(20, 33, 18.5, 28, 1.2, 1.7, M.neighbour2); nb(4, 16, 29.5, 39, 1.3, 1.7, M.brick2); nb(34, 45, 3, 15, 1.4, 1.7, M.neighbour2); nb(30, 41, -18, -7, 1.2);
  { // backdrop: the solid mass of foliage behind the nearer crowns
    const pos = [], n = 1300, A0 = 104, A1 = 326, bump = []; for (let i = 0; i <= n; i++) bump.push(rnd()); const smoothed = (i, w) => { let s = 0; for (let k = -w; k <= w; k++) s += bump[(i + k + n + 1) % (n + 1)]; return s / (2 * w + 1); }, top = i => -1.2 + 9 * smoothed(i, 22) + 3.2 * smoothed(i, 5) + 1.0 * bump[i], at = i => { const a = (A0 + (A1 - A0) * i / n) * Math.PI / 180, r = 66 + 3 * Math.sin(i * .04); return [6 + r * Math.cos(a), 7 + r * Math.sin(a)]; };
    for (let i = 0; i < n; i++) { const [x, z] = at(i), [u, w] = at(i + 1); pos.push(x, -6, z, x, top(i), z, u, -6, w, u, -6, w, x, top(i), z, u, top(i + 1), w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).map((v, i) => i % 2 ? pos[(i >> 1) * 3 + 1] * .11 + .55 : (i >> 1) * .021), 2)); g.computeVertexNormals(); add(g, M.thicket, 'context', null);
  }
  { // belt of gums across the open ground to the west and north, cut from the owner's yard photos
    for (const [r, h, a0, a1, y, n, phase] of [[46, 11, 118, 292, -4.6, 60, 0], [58, 14, 110, 300, -4.8, 60, .37], [74, 19, 100, 330, -5, 60, .71]]) {
      const pos = [], uv = [], idx = [], W = h * 4; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, x = 6 + r * Math.cos(a), z = 7 + r * Math.sin(a), k = 1 + .06 * Math.sin(i * .9 + phase * 9); pos.push(x, y, z, x, y + h * k, z); const u = (a1 - a0) * i / n * Math.PI / 180 * r / W + phase; uv.push(u, 0, u, 1); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); belts.push(g.toNonIndexed());
    }
  }
  // foliage: clusters of leaf cards
  const leaves = (x, y, z, r, n, size, mat, squash = .8) => {
    const pos = [], nor = [], v = new THREE.Vector3(), o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize(); const d = r * (.55 + .45 * Math.sqrt(rnd())) * (1 + .22 * Math.sin(v.x * 7 + v.y * 5) * Math.cos(v.z * 6)); o.copy(v).multiplyScalar(d); o.y *= squash; a.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize(); b.set(rnd() - .5, rnd() - .5, rnd() - .5).cross(a).normalize(); const L = size * (.7 + rnd() * .6), w = L * .32; const P0 = o.clone().addScaledVector(a, -L), P1 = o.clone().addScaledVector(b, w), P2 = o.clone().addScaledVector(a, L), P3 = o.clone().addScaledVector(b, -w); for (const p of [P0, P1, P2, P0, P2, P3]) { pos.push(x + p.x, y + p.y, z + p.z); nor.push(v.x, v.y * .7 + .4, v.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); add(g, mat, 'context', null);
  };
  const tree = (x, z, h, r, mat, n = 2200) => { const y = ground(x, z, true); tube([[x, y - .2, z], [x + .05, y + h * .4, z + .03], [x - .03, y + h * .8, z]], .035 + h * .012, M.bark, 'context', null, { n: 8 }); leaves(x, y + h * .78, z, r, n, .07 + r * .03, mat); };
  tree(27, 6.5, 6, 2.2, M.leafB); tree(3, 26.5, 5.5, 2, M.leafB); tree(24.5, -9, 6.5, 2.3, M.leafB); tree(20, 31, 7, 2.4, M.leafB);
  for (const [x, z, s] of [[12.75, 3.75, .26], [13.6, 3.75, .3], [13.2, 5.1, .28]]) leaves(x, -.1 + s * .55, z, s, 380, .07, z < 4.5 ? M.leafA : M.leafC, .75);

  // ---------- light-map packing ----------
  const charts = { in: [], out: [] }, SIZE = 4096, frac = { in: 1, out: 1 };
  for (const set of ['in', 'out']) {
    const list = []; parts.forEach((p, i) => { if (p.set === set) for (const d in p.charts) list.push({ p, d: +d, c: p.charts[d], i }); });
    const pack = dens => { let x = 0, y = 0, row = 0; const pad = 3; for (const e of list) { const k = dens * e.p.k; let w = Math.ceil((e.c[2] - e.c[0]) * k) + 1 + pad * 2, h = Math.ceil((e.c[3] - e.c[1]) * k) + 1 + pad * 2; e.rot = h > w; if (e.rot) [w, h] = [h, w]; e.w = w; e.h = h; } list.sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i || a.d - b.d); for (const e of list) { if (e.w > SIZE) return false; if (x + e.w > SIZE) { x = 0; y += row; row = 0; } e.x = x + pad; e.y = y + pad; x += e.w; row = Math.max(row, e.h); if (y + row > SIZE) return false; } return true; };
    let dens = 140; while (!pack(dens)) dens *= .96; frac[set] = dens;
    charts[set] = list.map(e => [e.x - 3, e.y - 3, e.w, e.h]);
    for (const e of list) { const p = e.p, uv1 = p.uv1 ||= new Float32Array(p.plane.length), k = dens * p.k; for (let t = 0; t < p.dir.length; t++) if (p.dir[t] === e.d) for (let i = t * 3; i < t * 3 + 3; i++) { let u = (p.plane[i * 2] - e.c[0]) * k + .5, v = (p.plane[i * 2 + 1] - e.c[1]) * k + .5; if (e.rot) [u, v] = [v, u]; uv1[i * 2] = (e.x + u) / SIZE; uv1[i * 2 + 1] = (e.y + v) / SIZE; } }
  }
  // ---------- merge by material ----------
  const root = new THREE.Group(), buckets = new Map();
  for (const p of parts) { if (p.uv1) p.g.setAttribute('uv1', new THREE.BufferAttribute(p.uv1, 2)); const key = `${p.group}|${p.set || 'none'}|${p.mat.name}`; (buckets.get(key) || buckets.set(key, []).get(key)).push(p); }
  for (const [key, ps] of buckets) { const [group, set] = key.split('|'), m = new THREE.Mesh(mergeGeometries(ps.map(p => p.g)), ps[0].mat); m.name = key; m.userData = { group, set }; root.add(m); }
  { const m = new THREE.Mesh(mergeGeometries(belts), M.gums); m.name = 'context|sky|gums'; m.userData = { group: 'context', set: 'sky' }; root.add(m); }
  return { root, solids, caps, charts, ground, materials: M, density: frac, lot: [[-1.47, -1], [21.56, -1], [14.8, 12], [9.52, 16.76], [-.95, 19.5]], inside, driveEdge, garden, cut, apron: APRON, gravel: [...GRAVEL, [20.2, 21.25, -1.02, .3]], furniture, garageDoor: [14.3, 14.42, .28, 2.98], doorF: { box: [10.76, 10.92, 6.47, 7.39], at: [10.845, 7.345], turn: -1.5, near: [10.85, 6.93] }, gateW: { box: [0, .96, 13.86, 13.94], at: [.03, 13.9], turn: 1.45, near: [.5, 13.9] }, gateN: { box: [14.26, 14.34, -1.1, 0], at: [14.3, -1.0], turn: -1.45, near: [14.3, -.5] } };
}
