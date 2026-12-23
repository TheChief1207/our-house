// Unpacks the modelled furniture and fit-out (props.bin, gzip) into meshes, one per group and material.
import * as THREE from 'three';
export async function unpack(url) {
  const u = new Uint8Array(await fetch(url).then(r => { if (!r.ok) throw Error(url + ' ' + r.status); return r.arrayBuffer(); }));
  if (u[0] !== 0x1f || u[1] !== 0x8b) return u.buffer; // the host already unzipped it
  if (!('DecompressionStream' in window)) { const o = (await import('three/addons/libs/fflate.module.js')).gunzipSync(u); return o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength); } // older phones
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function loadProps(M, base = './') {
  const [meta, buf] = await Promise.all([fetch(base + 'props.json').then(r => r.json()), unpack(base + 'props.bin')]);
  return meta.map(p => {
    const { n, t, off, lo, sc } = p, q = new Uint16Array(buf, off, n * 4), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = lo[k] + q[i * 4 + k] / 65535 * sc[k];
    const g = new THREE.BufferGeometry(), A = (a, s, z) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), s, 0, z);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', A(new Int8Array(buf, off + n * 8, n * 4), 3, true)); g.setAttribute('uv', new THREE.Float16BufferAttribute(new Uint16Array(buf, off + n * 12, n * 2), 2));
    const o = off + n * 16; g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(buf, o, t * 3) : new Uint32Array(buf, o, t * 3), 1));
    if (!M[p.mat]) throw Error('no finish called ' + p.mat);
    const m = new THREE.Mesh(g, M[p.mat]); m.name = `${p.group}|props|${p.mat}`; m.userData = { group: p.group, set: 'props' }; return m;
  });
}
