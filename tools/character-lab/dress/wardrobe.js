// TAKES A COPY of everything a hero of today's game wears, as the game itself puts it on him (runs in tools/shots/lineup, served by vite.config.mjs).
// All of it in the rig's own frame at rest: +y up, +z ahead, armR at +x, before the 1.18 and the mirroring that model/index.js puts on the whole.
import * as THREE from 'three';
const { BODY, fitBody, bodyBones } = await import('/src/player/model/body.js');
const { buildHeroModel } = await import('/src/player/model/index.js');
const { DIM } = await import('/src/player/model/rig.js');
const { resolveLook } = await import('/src/player/model/appearance.js');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');

const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const f32 = a => ({ t: 'f4', b: b64(a instanceof Float32Array ? a : Float32Array.from(a)) }), u32 = a => ({ t: 'u4', b: b64(a instanceof Uint32Array ? a : Uint32Array.from(a)) });

window.__wardrobe = async (hero = 'jedi', lookIn = {}) => {
  const look = resolveLook(lookIn), build = look[hero].build, top = { jedi: [1.1, 1.07], mando: [1.12, 1.08], trooper: [1.12, 1.08] }[hero], less = (t, v, by) => 1 - Math.max(0, t - (v ?? 1)) * by;
  const fit = { limb: less(top[0], build.bulk, 1.8), wide: less(top[1], build.shoulders, 1.6), deep: less(top[0], build.bulk, 1.1), child: !!build.child };      // index.js k.bodyFit
  const name = g => [g.hero, g.mat, g.piece, g.slot || ''].join('__'), of = new Map();
  for (const g of BODY.data.gear){ const f = fitBody(g.geo, g.W, fit).geo; f.name = name(g); of.set(f.name, { g, f }); }
  const T = {}; buildHeroModel(T, lookIn, hero); const R = T.rig, vis = T.vis; vis.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(vis.matrixWorld).invert(), v = new THREE.Vector3();
  // the joints: a name for every group a skin hangs from
  const label = new Map(); for (const [n, o] of Object.entries({ vis, hips: R.hips, waist: R.waist, torso: R.torso, chest: R.chest, head: R.head, skirt: R.skirt })) label.set(o, n);
  for (const s of ['L', 'R']){ for (const [k, o] of Object.entries(R['arm' + s])) if (o.isObject3D) label.set(o, `arm${s}.${k}`); for (const [k, o] of Object.entries(R['leg' + s])) if (o.isObject3D) label.set(o, `leg${s}.${k}`); for (const [n, o] of Object.entries(R['arm' + s].wr.userData.bodyFingers || {})) label.set(o, n); }
  for (const [n, o] of Object.entries(vis.userData.bodyHelpers || {})) label.set(o, n);
  vis.traverse(o => { for (const [n, g] of Object.entries(o.userData.faceJoints || {})) if (!label.has(g)) label.set(g, n); });
  const nameOf = o => { for (let p = o; p; p = p.parent) if (label.has(p)) return (p === o ? '' : '<') + label.get(p); return '?'; };
  const joints = {}; for (const [o, n] of label) joints[n] = [...v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv).toArray(), ...new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(o.matrixWorld)).toArray()];
  // every mesh drawn, the source shape first (the shape before the crease pass), at the place where it is drawn now
  const parts = T[{ jedi: 'headBare', mando: 'mandoParts', trooper: 'trooperParts' }[hero]], cloth = new Set((T.cloth || []).map(c => c.mesh)), out = [], seen = new Set(), worn = [...of.values()];
  const drawn = m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
  const take = m => {
    if (!m.isMesh || seen.has(m) || cloth.has(m)) return; seen.add(m); for (let p = m; p; p = p.parent) if (p.userData.weapon || cloth.has(p)) return;
    const mat = m.material, K = mat.userData.ink || {}, hull = m.children.some(h => h.isMesh && h.material.side === THREE.BackSide && h.material.isMeshBasicMaterial); if (mat.side === THREE.BackSide && mat.isMeshBasicMaterial) return;
    const geo = m.geometry, n = geo.attributes.position.count, A = geo.attributes, P = new Float32Array(n * 3), N = A.normal ? new Float32Array(n * 3) : null, M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < n; i++){ m.isSkinnedMesh ? m.getVertexPosition(i, v) : v.fromBufferAttribute(A.position, i); v.applyMatrix4(M).toArray(P, i * 3); if (N) v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
    const src = worn.find(({ f }) => { const s = f.userData.styled || f; return s.attributes.position.count === n && [0, 1, 2, n * 3 - 1].every(i => Math.abs(s.attributes.position.array[i] - A.position.array[i]) < 1e-6); });
    const it = { piece: src ? src.f.name : null, mat: K.key || null, over: K.over || {}, basic: mat.isMeshBasicMaterial ? mat.color.getHex() : null, hex: mat.color ? mat.color.getHex() : null, side: mat.side, transparent: mat.transparent, opacity: mat.opacity, hull, shadow: m.castShadow, on: nameOf(m), drawn: drawn(m),
      own: src ? !!src.f.userData.ownNormals : false, ink: src ? src.g.ink : null, count: n };
    it.pos = f32(P); if (N) it.nrm = f32(N); it.idx = u32(geo.index ? geo.index.array : Array.from({ length: n }, (_, i) => i));
    for (const [k, a] of [['color', 'color'], ['inkWide', 'inkWide'], ['inkBias', 'inkBias']]) if (A[a]) it[k] = f32(A[a].array);
    if (m.isSkinnedMesh){ it.joints = m.skeleton.bones.map(nameOf); it.si = u32(A.skinIndex.array); it.sw = f32(A.skinWeight.array); }
    if (src && src.f.userData.styled){      // the crease pass splits every corner: keep the whole shape too, with its own points
      const f = src.f, p = f.attributes; it.whole = { pos: f32(p.position.array), idx: u32(f.index.array), nrm: f32(p.normal.array) }; for (const k of ['color', 'inkWide', 'inkBias']) if (p[k]) it.whole[k] = f32(p[k].array); }
    out.push(it);
  };
  for (const p of parts) p.traverse(take);
  // the simulated cloth: its grid at rest, in its anchor's frame
  const cl = (T.cloth || []).map(C => ({ anchor: nameOf(C.anchor), W: C.W, H: C.Hn, thick: C.thick, pull: C.pull, passes: C.passes, wrap: C.wrap, part: C.part, seam: C.seam, belt: !!C.belt, over: C.over ? T.cloth.indexOf(C.over) : -1, mat: (C.mesh.material.userData.ink || {}).key, over_: (C.mesh.material.userData.ink || {}).over,
    local: C.local.flatMap(p => p.toArray()), color: C.mesh.geometry.attributes.color ? Array.from(C.mesh.geometry.attributes.color.array) : null, capsules: C.capsules.map(([a, b, r, q = r]) => [nameOf(a), nameOf(b), r, q].concat([a, b].map(o => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv).toArray()))) }));
  // his body as the game holds it, hands and all but the feet (body.js), taken in to this build, with its joints
  const B = fitBody(BODY.data.geo, BODY.data.W, fit), p = B.geo.attributes.position, n = p.count, si = new Uint32Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) B.weigh(p.getX(i), p.getY(i), p.getZ(i)).forEach(([j, w], k) => { if (k < 4){ si[i * 4 + k] = j; sw[i * 4 + k] = w; } });
  // (the game drops its bare feet, boots stand in for them: here they stay, to say where a boot belongs)
  let whole = null; (await new GLTFLoader().loadAsync('/src/player/model/hero-body.glb')).scene.traverse(o => { if (o.isSkinnedMesh && (!whole || o.name === 'body')) whole = o.geometry; });
  return { hero, look: look[hero], fit, DIM, joints, parts: out, cloth: cl, body: { pos: f32(p.array), idx: u32(whole.index.array), joints: BODY.data.joints, si: u32(si), sw: f32(sw), rest: BODY.data.rest.map(r => r.toArray()) } };
};
window.__wardrobeReady = true;
