// THE NEW MAN AND WHAT HANGS ON HIS JOINTS: built from pack.py's him.json with the game's own materials, ink, wear and saber. stage.js films him, ../cloth/page shows him live.
import * as THREE from 'three';
import { makeStyle } from '/src/player/model/styles.js'; import { resolveLook } from '/src/player/model/appearance.js'; import { MOUTH } from '/src/player/model/jedi.js';
import { mergeHero, namedByTarget } from '/src/player/model/merge.js'; import { heroWear } from '/src/player/model/wear.js'; import { makeCloth } from '/src/player/model/cloth.js'; import { wearTrim } from '/src/player/model/trim.js';
export const raw = q => { if (ArrayBuffer.isView(q)) return q; const s = atob(q.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return q.t === 'f4' ? new Float32Array(u.buffer) : q.t === 'i2' ? new Int16Array(u.buffer) : q.t === 'u1' ? u : new Uint32Array(u.buffer); };
const S8 = [0, 1, 2, 3, 4, 5, 6, 7];

/* the new man: his own joints, all of them unturned at rest, his clothes hung on them with the game's kit (model/index.js dress does the same) */
export function build(him, lookIn, { tune = {}, saber: saberOf, worn } = {}){
  const look = resolveLook(lookIn), S = makeStyle(look.style, { ...look.jedi.palette, ...look.mando.palette }), vis = new THREE.Group(), J = {}, bones = [], parts = [], T = { vis, cloth: [], hair: [], unmirrored: true };
  for (const q of him.joints){ const o = new THREE.Group(); o.position.fromArray(q.t); J[q.n] = o; bones.push(o); (q.p < 0 ? vis : bones[q.p]).add(o); }
  vis.updateMatrixWorld(true);
  for (const p of him.pieces){
    const P = raw(p.P), n = P.length / 3, geo = new THREE.BufferGeometry(), bi = raw(p.i), bw = raw(p.w), at = new Map(), Q = 2e4;
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(raw(p.T), 1));
    if (p.N){ geo.setAttribute('normal', new THREE.BufferAttribute(raw(p.N), 3)); geo.userData.ownNormals = true; } else geo.computeVertexNormals();
    for (const [k, m] of [['color', 3], ['inkWide', 1], ['inkBias', 1]]) if (p[k]) geo.setAttribute(k, new THREE.BufferAttribute(raw(p[k]), m));
    const key = (x, y, z) => x * 73856093 + y * 19349663 * 4096 + z * 83492791 * 65536; for (let i = 0; i < n; i++) for (const c of S8){ const k = key(...[0, 1, 2].map(a => Math.floor(P[i * 3 + a] * Q) + (c >> a & 1))); if (!at.has(k)) at.set(k, i); }
    const weigh = (x, y, z) => { const i = at.get(key(Math.round(x * Q), Math.round(y * Q), Math.round(z * Q))); if (i === undefined){ T.lost = (T.lost || 0) + 1; return [[0, 1]]; } return [0, 1, 2, 3].filter(k => bw[i * 4 + k] > 0).map(k => [bi[i * 4 + k], bw[i * 4 + k]]); };
    const piece = p.name.split('__')[2], mat = piece === 'maw' ? MOUTH : /-matte$/.test(p.name.split('__')[1]) ? S.mat(p.name.split('__')[1].slice(0, -6), { noRim: 1, shade: 1.25 }) : p.mat;
    parts.push(S.addSkinned(geo, mat, vis, vis, bones, weigh, { outline: !/film$/.test(piece) && p.ink }));
  }
  // the loose cloth, the game's own: pinned to a joint under the sash, laid on his legs, hips, arms and hands
  const skirt = new THREE.Group(); skirt.position.fromArray(him.skirt); J.hips.add(skirt); J.skirt = skirt;
  const end = ([n, o]) => { if (!o) return J[n]; const g = new THREE.Group(); g.position.fromArray(o); J[n].add(g); return g; }, off = tune.off ?? 0.012, cap = (n, by = off, by2 = by) => { const [a, b, r, q] = him.solids[n]; return [end(a), end(b), r + by, q + by2]; };
  const core = [J.hips, J.chest, 0.13], legs = ['front thighL', 'back thighL', 'front shinL', 'front thighR', 'back thighR', 'front shinR'], more = Object.keys(him.solids).filter(n => /^hip /.test(n)), limbs = ['footL', 'footR', 'upperL', 'upperR', 'foreL', 'foreR', 'handL', 'handR'], gap = n => /^hip /.test(n) ? [tune.hip ?? 0.008, tune.hip ?? 0.008] : /thigh/.test(n) ? [tune.top ?? 0.024, tune.leg ?? 0.03] : [0.02, 0.02], ground = [...legs, ...more].map(n => cap(n, ...gap(n))), over = [...legs, ...more].map(n => cap(n, ...gap(n).map(x => x + (tune.over ?? 0.018))));
  him.cloth.forEach((q, i) => {
    const P = raw(q.P), W = q.W, H = q.H, col = q.color, front = P[2] > 0, cell = (u, v) => Math.round(v * (H - 1)) * W + Math.round((u + 1) / 2 * (W - 1));
    const C = makeCloth({ anchor: skirt, W, Hn: H, root: vis, thick: q.thick, pull: i ? (front ? tune.tabPull ?? 0.02 : q.pull) : tune.pull ?? q.pull, passes: i ? q.passes : tune.passes ?? 6, part: i ? q.part : tune.part ?? legs.length, over: q.over < 0 ? null : T.cloth[q.over], belt: true, mirrored: false, slack: i ? (front ? tune.tabF ?? 1.2 : tune.tabB ?? 0.45) : tune.slack ?? 0.58, loose: i ? 0 : tune.loose ?? 0,
      rest: (u, v) => Array.from(P.subarray(cell(u, v) * 3, cell(u, v) * 3 + 3)), paint: (u, v) => { const k = cell(u, v); return col[k]; }, material: S.mat(q.mat, { paint: 1 }), outlineMaterial: S.outline(),
      capsules: i ? [...over, ...limbs.filter(n => !front || !/^(upper|fore|hand)/.test(n)).map(n => cap(n)), [...core.slice(0, 2), 0.15]] : [...ground, ...limbs.map(n => cap(n)), core] });
    // (the skirt's front may ride up over a raised thigh, his is fuller than the old one, while the back keeps close: `front` is how far, of its own length)
    if (!i){ const f = tune.front ?? 1.2, b = tune.slack ?? 0.58; for (let k = 0; k < C.n; k++){ const u = Math.abs((k % W) / (W - 1) * 2 - 1), t = Math.max(0, Math.min(1, (u - 0.35) / 0.35)), e = t * t * (3 - 2 * t); C.reach[k] = (C.reach[k] - 0.01) * (1 + (f / b - 1) * e) + 0.01; } }
    wearTrim({ parts: { robetrim: 'plain' }, mat: S.mat }, C, 'robetrim', q.mat, 'trim', i ? { scale: 0.8, sides: false } : { sides: false, under: true });      // (the stitched hem)
    T.cloth.push(C); parts.push(C.mesh);
  });
  T.worn = worn ? worn(S, vis, bones, parts) : []; parts.push(...T.worn.map(w => w.mesh));      // (what else hangs on him; handed the pieces' own meshes too, in their order)
  const saber = saberOf(lookIn), hold = new THREE.Group(); hold.add(saber.bladeRoot); saber.bladeRoot.rotation.set(0, 0, 0); saber.bladeRoot.position.set(0, -0.044, 0); (J.saber || J['hand.R']).add(hold); T.saberHand = hold;
  if (look.jedi.saber != null) for (const o of [saber.glow.material, saber.light]) o.color.setHex(look.jedi.saber);
  vis.scale.setScalar(1.18); vis.updateMatrixWorld(true); const keep = namedByTarget({ ...T, rig: {} }), last = him.pieces.flatMap((p, i) => p.last ? [parts[i]] : []), all = parts.filter(m => !last.includes(m)); mergeHero(T, vis, all, keep); if (last.length){ mergeHero(T, vis, last, keep); all.push(...last); } T.wearU = [heroWear(all, look.jedi.wear ?? 0.4)];      // (`last`: a piece that goes on over a robe, drawn apart from the others)
  const group = new THREE.Group(); group.add(vis); return Object.assign(T, { group, J, parts: all, last, named: him.pieces.map((p, i) => [p.name.split('__')[2], parts[i]]) });
}
