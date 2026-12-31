// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS FACE, HAIR, BEARD AND MARKS (man.js): today's Jedi's own, whichever are picked. His head is today's head laid on him whole down to the jaw, a little
// larger (tools/newman), so what sits on the one sits on the other: each of today's pieces goes on where it lies on today's hero, on joints that move
// as his do. He blinks, talks, frowns and looks about as the hero under him does, with nothing new to keep in step.
//
// Two things are his own. Below the jaw he has his own neck, so the underside of a beard, a nape's hairline and a tattoo down the throat go where that
// skin went, and move with it. And loose hair hangs from his head over his shoulders and his shirt (hair.js, shell.js), not over the hero's.

import * as THREE from 'three';
import { BODY, refit } from '../body.js';
import { JEDI_PARTS } from '../jedi.js';
import { FACE_BONES } from '../face.js';
import { headScale, headLift } from '../proportion.js';
import { refined } from '../refine.js';
import { HAIR, readStrands, makeStrands } from '../hair.js';
import { makeShell } from '../shell.js';

const ON_FACE = ['hair', 'beard', 'marks'], NEAR = 4;       // the slots that sit on a head; how many points of his skin have a say in where a spot below the jaw goes
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const headAt = () => BODY.data.rest[BODY.data.joints.indexOf('head')];

/* how the file lays today's head on him, and the skin round his jaw and below: where each point of it was on today's hero, how far from there it lies, what carries it */
let HIS = null;
function laid(rig, skin){
  if (HIS) return HIS;
  const m = rig.face.laid, M = new THREE.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1), back = M.clone().invert(), turn = new THREE.Matrix3().getNormalMatrix(M);
  const [under, rise, chin, ease] = rig.face.jaw, over = (x, y, z) => (y - under + rise * (z + chin)) / ease + 1;      // (today's frame: y up, z ahead. 1 and more: over the jaw)
  const at = [], shift = [], of = [], { P, shift: D, i, w } = skin, nj = rig.joints.length, J = BODY.data.joints, joint = k => k < nj ? J.length + k : J.indexOf(rig.face.joints[k - nj]);
  for (let v = 0; v < P.length / 3; v++){
    _v.set(P[v*3] - D[v*3], P[v*3+1] - D[v*3+1], P[v*3+2] - D[v*3+2]).applyMatrix4(back); const k = over(_v.x, _v.y, _v.z); if (k > 1.8 || k < -4) continue;
    at.push(_v.x, _v.y, _v.z); shift.push(D[v*3], D[v*3+1], D[v*3+2]); const ws = []; for (let q = v * 4; q < v * 4 + 4; q++) if (w[q] > 0) ws.push([joint(i[q]), w[q]]); of.push(ws);
  }
  return HIS = { M, turn, over, at, shift, of, pieces: new WeakMap() };
}
/* the four points of his skin nearest to a spot, the nearer the more: [which, share] */
function nearest(at, x, y, z){
  const best = []; for (let k = 0; k < NEAR; k++) best.push([-1, Infinity]);
  for (let i = 0; i < at.length; i += 3){ const d = (at[i] - x) ** 2 + (at[i+1] - y) ** 2 + (at[i+2] - z) ** 2; if (d < best[NEAR - 1][1]){ let k = NEAR - 1; while (k > 0 && best[k - 1][1] > d){ best[k] = best[k - 1]; k--; } best[k] = [i / 3, d]; } }
  let all = 0; for (const b of best) all += b[1] = 1 / (b[1] + 1e-7); for (const b of best) b[1] /= all; return best;
}
/* one of today's pieces on him, once for every man: { geo, weigh } for styles.js addSkinned, in his frame; for loose hair also the strands it hangs on.
   Joints count as BODY.data.joints does, and his own after those */
function onHim(L, g){
  let q = L.pieces.get(g); if (q) return q;
  const loose = HAIR[g.piece] ? readStrands(g.geo, g.piece, headAt()) : null;
  q = refit(g.geo, g.W, (v, ws) => {
    if (loose) ws = loose.weigh(v.x, v.y, v.z);
    else if (L.over(v.x, v.y, v.z) < 0.98){
      _w.set(0, 0, 0); const by = new Map();
      for (const [i, s] of nearest(L.at, v.x, v.y, v.z)){ _w.x += L.shift[i*3] * s; _w.y += L.shift[i*3+1] * s; _w.z += L.shift[i*3+2] * s; for (const [j, k] of L.of[i]) by.set(j, (by.get(j) || 0) + k * s); }
      const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1], 0); v.applyMatrix4(L.M).add(_w); return top.map(([j, k]) => [j, k / all]);
    }
    v.applyMatrix4(L.M); return ws;
  }, L.turn);
  q.loose = loose; L.pieces.set(g, q); return q;
}

/* his picks as they tell on his head: under a raised hood long hair is swept back and tucked in (as index.js dress does it). The hood itself, and a scarf, are not of the head */
const tucked = parts => { const hooded = parts.robe === 'outer' && parts.head === 'hood'; return { ...parts, neck: 'none', head: hooded ? 'hood' : 'bald', hair: hooded && ['long', 'waves', 'locs'].includes(parts.hair) ? 'swept' : parts.hair }; };

/* R: the hero's rig; jedi: what index.js dress made of him; root, bones: the new man at rest; skin: his file's; worn: the meshes his hair lies on, his clothes and the robe over them.
   Returns { parts, hair, skin: what carries his skin, follow() } */
export function makeHead(rig, R, S, jedi, root, bones, skin, worn){
  const L = laid(rig, skin), parts = [], hair = [], look = jedi.look, J = BODY.data.joints, picks = tucked(look.parts), group = (parent, p = [0, 0, 0], r = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); parent.add(g); return g; };
  const n = N => rig.joints.findIndex(j => j.n === N), b = N => bones[n(N)], place = N => b(N).getWorldPosition(new THREE.Vector3()).applyMatrix4(_inv.copy(root.matrixWorld).invert());

  /* today's head joint on him, and on it what index.js hangs on the hero's: the root his face's joints, his knot and his braid are built on */
  const H = new THREE.Group(), from = place('head'); L.M.decompose(H.position, H.quaternion, H.scale); H.position.copy(headAt()).applyMatrix4(L.M).sub(from); b('head').add(H);
  const headRoot = group(H, [0, headLift('jedi'), 0]); headRoot.scale.setScalar(look.build.head * headScale('jedi'));
  /* what loose hair hangs from and keeps off: his skull, his neck, and the shoulders and back between them (index.js hairOn) */
  const sh = place('upperarm.L').sub(place('chest')), by = 1 / H.scale.y, hangsOn = joint => ({ joint, root, shown: root, group, capsules: [
    [group(H, [0, 0.1, 0.01]), group(H, [0, 0.16, -0.01]), 0.115], [H, group(b('chest'), [0, sh.y + 0.05, sh.z]), 0.085 * by], [group(b('chest'), [-0.05, sh.y + 0.03, sh.z]), group(b('chest'), [0.05, sh.y + 0.03, sh.z]), 0.12 * by],
    [group(b('chest'), [-sh.x * 0.85, sh.y - 0.03, sh.z]), group(b('chest'), [sh.x * 0.85, sh.y - 0.03, sh.z]), 0.115 * by], [group(b('chest'), [0, sh.y - 0.08, sh.z]), group(b('chest'), [0, 0, sh.z]), 0.17 * by]] });
  /* the little kit jedi.js builds with (index.js dress), for the few things of a head that are built in code: the joints of the face, teeth and tongue, a knot, a braid */
  let on = true;
  const kit = { bodyHead: true, headBy: look.build.head, bodyFit: {}, style: S, parts: picks, group, mat: (key, over) => S.mat(key, over),
    add(geo, mat, parent, p, r, o){ if (!on) return new THREE.Group(); const m = S.add(refined(geo, mat), mat, parent, p, r, o); parts.push(m); return m; }, keep(f){ on = true; f(); on = false; },
    strands(kind, lines){ const A = makeStrands({ ...hangsOn(headRoot), kind, strands: lines.map(l => l.map(p => new THREE.Vector3(...p))) }); hair.push(A); return A.bones; } };
  JEDI_PARTS.head.bald({ ...R, head: headRoot }, kit); on = false; (JEDI_PARTS.hair[picks.hair] || JEDI_PARTS.hair.bald)({ ...R, head: headRoot }, kit);
  const U = headRoot.userData, face = U.faceJoints, carry = [...J.map(name => face[name] || H), ...bones];

  /* the pieces from Blender */
  for (const g of jedi.choose(picks)) if (g.slot ? ON_FACE.includes(g.slot) : /^(iris|eye|glint|lid|brow)[LR]$|^maw$/.test(g.piece)){
    const q = onHim(L, g), film = /film$/.test(g.piece);
    if (q.loose){ const A = makeStrands({ ...hangsOn(H), strands: q.loose.strands, kind: g.piece }); A.gap.set(q.loose.gaps); hair.push(A); parts.push(A.mesh = S.addSkinned(q.geo, jedi.matOf(g), root, root, [H, ...A.bones], q.weigh, { outline: g.ink })); }
    else parts.push(S.addSkinned(q.geo, jedi.matOf(g), root, root, carry, q.weigh, { outline: g.ink && !film }));
  }
  if (hair.length){ const shell = makeShell(worn, b('head')); for (const A of hair){ A.shell = shell; A.over = worn; } }

  /* as the hero's face is now. His own root is found by its joints; without one (a head built in code) his face rests */
  const src = R.head.children.map(o => o.userData).find(u => u.faceJoints && u !== U), same = (a, b) => { a.position.copy(b.position); a.quaternion.copy(b.quaternion); a.scale.copy(b.scale); };
  const pairs = src ? [...FACE_BONES.filter(k => face[k] && src.faceJoints[k]).map(k => [face[k], src.faceJoints[k]]), [U.teeth, src.teeth], ...(U.hairs || []).map((g, i) => [g, (src.hairs || [])[i]])].filter(p => p[0] && p[1]) : [];
  return { parts, hair, H, headRoot, skin: [...bones, ...rig.face.joints.map(k => face[k])], follow(){ for (const [a, b] of pairs) same(a, b); } };
}
const _inv = new THREE.Matrix4();
