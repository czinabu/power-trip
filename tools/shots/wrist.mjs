// How far each authored saber pose asks the hilt to turn in the fist past what the wrist can do ("slip", degrees), and
// where the elbow ends up (up: chest units above the shoulder line, out: from the spine), without starting the game.
// node tools/character-lab/stances/wrist.mjs [filter] [--fix]   --fix: the smallest turn of the blade (and of the elbow) that brings it under 6
import * as THREE from 'three';
const src = new URL('../../src/', import.meta.url).href;
const { buildRig, DIM } = await import(src + 'player/model/rig.js');
const { gripAt, holdAim, WRIST_LIMITS } = await import(src + 'player/anim/ik.js');
const { SABER_GUARDS, DUAL_GUARDS, SHOTO_GUARDS, SABER_SWINGS } = await import(src + 'data/poses.js');
const { FORM_RUNS } = await import(src + 'data/form-runs.js');
const { BLOCKS } = await import(src + 'data/blocks.js').catch(() => ({}));
const S = +(process.env.HAND_SCALE || 1), fist = [-0.056 * S, -0.147 * S, 0], ALONG = [0.33, 0.24, -0.91];   // (the Blender body's fist and hilt: src/player/model/weapons.js)
const POLE = [0.55, -0.8, -0.25], v = a => new THREE.Vector3(...a);
export function slip(side, hand, blade, pole, grip){
  const R = buildRig(); R.vis.scale.x = -1; R.vis.updateMatrixWorld(true);
  const A = side > 0 ? R.armR : R.armL, node = new THREE.Group(), rest = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v([ALONG[0] * side, ALONG[1], ALONG[2]]).normalize());
  A.wr.add(node); A.wr.userData = {}; A.wr.quaternion.identity(); node.position.set(fist[0] * side, fist[1], fist[2]);
  const ax = v([0, grip === 'reverse' ? 1 : -1, 0]), d = v(blade).normalize(), pl = v(pole).normalize();
  for (let i = 0; i < 4; i++) gripAt(R, A, v(hand), pl, node.position, () => holdAim(R.chest, A.wr, node, ax, d, rest));
  const e = new THREE.Vector3().setFromMatrixPosition(A.el.matrixWorld), m = R.chest.matrixWorld.clone().invert(); e.applyMatrix4(m);
  const a = 2 * Math.acos(Math.min(1, Math.abs(node.quaternion.dot(rest)))) * 180 / Math.PI;
  const w = new THREE.Vector3().setFromMatrixPosition(A.wr.matrixWorld).applyMatrix4(m).sub(e).normalize(); A.wr.remove(node); return { fore: w, ang: w.angleTo(d) * 180 / Math.PI, a, up: e.y - DIM.shY, out: Math.abs(e.x), back: e.z };
}
const rows = [], add = (name, side, p, grip) => p && p.blade && rows.push({ name, side, hand: p.hand, blade: p.blade, pole: p.pole || POLE.map((x, i) => i ? x : x * side), grip });
const both = (n, g, grip, og = grip) => { add(n, 1, g, grip); if (g.offBlade && g.off) add(n + ' off', -1, { hand: g.off.hand, blade: g.offBlade, pole: g.off.pole }, og); };
for (const grip in SABER_GUARDS) for (const f in SABER_GUARDS[grip]) for (const k in SABER_GUARDS[grip][f]) both(`${grip} ${f} ${k}`, SABER_GUARDS[grip][f][k], grip);
for (const k in DUAL_GUARDS['regular/reverse']) both(`mixed jarkai ${k}`, DUAL_GUARDS['regular/reverse'][k], 'regular', 'reverse');
for (const f in FORM_RUNS) for (const g in FORM_RUNS[f].arms) for (const e of ['f', 'b']){ const [m, o] = g.split('/'); both(`run ${f} ${g} ${e}`, FORM_RUNS[f].arms[g][e], m, o || m); }
for (const g in SABER_SWINGS) for (const c in SABER_SWINGS[g]) SABER_SWINGS[g][c].forEach((p, i) => add(`cut ${g} ${c} ${'CSF'[i]}`, 1, p, g));
const [flt, fix] = [process.argv[2] || '', process.argv.includes('--fix')], f1 = a => '[' + a.map(x => +x.toFixed(2)).join(', ') + ']';
for (const r of rows){
  if (!r.name.includes(flt)) continue;
  const s = slip(r.side, r.hand, r.blade, r.pole, r.grip); if (s.a < 6 && !process.argv.includes('--all')) continue;
  let line = `${r.name.padEnd(34)} slip ${s.a.toFixed(0).padStart(3)}  elbow up ${s.up.toFixed(2)} out ${s.out.toFixed(2)}`;
  if (fix){
    // the nearest blade, the elbow left as it is; and the nearest blade with the elbow free to go somewhere no higher
    const find = poles => { let best = null; const d0 = v(r.blade).normalize(); for (const p of poles) for (const deg of [0, 8, 16, 24, 32, 42, 54]) { if (best && deg >= best.deg) break; for (let i = 0; i < (deg ? 16 : 1); i++){ const u = new THREE.Vector3(0, 1, 0).cross(d0); if (u.lengthSq() < 1e-3) u.set(1, 0, 0); u.normalize().applyAxisAngle(d0, i / 16 * Math.PI * 2); const b = d0.clone().applyAxisAngle(u, deg * Math.PI / 180), q = slip(r.side, r.hand, b.toArray(), p, r.grip); if (q.a < 6 && q.up < Math.max(s.up + 0.03, -0.05)){ best = { deg, b, p, q }; break; } } } return best; };
    const ps = [r.pole]; for (let i = 0; i < 12; i++){ const o = i / 12 * Math.PI * 2; ps.push([r.side * (0.5 + 0.45 * Math.cos(o)), -0.55 + 0.4 * Math.sin(o), -0.2]); }
    const A = find([r.pole]), B = find(ps), say = x => x ? `${x.deg}° blade ${f1(x.b.toArray())}${x.p !== r.pole ? ' pole ' + f1(x.p) : ''}` : 'none';
    line += ` | ${say(A)} | ${say(B)}`;
  }
  console.log(line);
}
