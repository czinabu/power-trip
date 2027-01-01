// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CROWD: soldiers too far off to need a whole body. A real one is five meshes and some 24,000 triangles
// (enemies/mesh.js); a line of thirty of them is a frame's work on its own. So a far soldier is the SAME body, taken once,
// thinned to a couple of thousand triangles and posed a few dozen ways, every pose kept in a texture; then every soldier of
// one look is drawn in one call, each reading his own pose out of it. Walk up to one and whoever runs him puts a real body in
// his place (game/front.js).
//
//   crowdOf(t, n, o)   n soldiers wearing look t (an enemy type or a squadmate's look, as buildEnemyMesh takes it), all hidden
//                      o: body, id (a builder of its own in place of t, and a name for it), clips (FOLK_CLIPS)
//                         variant (which marking: enemies/mesh.js MARKED), cell (how coarsely he is thinned: CELL)
//     .set(i, x, y, z, yaw, clip, k, size)   where one stands, and what he's doing: a CLIP by name, k 0..1 along it
//     .step(dt) once a frame before the first set, .flush() after the last · .hide(i) · .dispose()
//   POSES: aim (on one knee) · duck (down behind it) · stand (aiming on his feet) · run (one stride, k wraps) · cheer · fall

import { crowdBodies } from '../world/persons.js';
import * as THREE from 'three';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { hushSteps } from './footdust.js';
import { animateCivilian } from '../enemies/civilian.js';
import { inkMergedMaterial } from '../player/model/styles.js';

const DT = 1 / 60;
/* the thinning: every corner of the real body inside one cell becomes one corner (m, at rest): finer from the chin up,
   where the outline of a helmet tells one side from the other */
export const CELL = { near: [0.062, 0.046], far: [0.082, 0.056] };   // [the body, the head]: for one that is seen from 15 m · from 30 and more
const CHIN = 1.46;
const FADE = 0.2;        // s from one thing he is doing to the next
const RUN_SPEED = 5.2;   // m/s the captured stride is taken at
export const CLIPS = { aim: [0, 1], duck: [1, 1], stand: [2, 1], run: [3, 8], cheer: [11, 3], fall: [14, 6] };   // [first frame, how many]
/* TOWNSFOLK (o.clips: world/folk.js) use the same frames for a day's business instead: stand · look (over a shoulder) · cower · walk
   and hurry (a stride each, k wraps) · talk (an arm up and down, k wraps) */
export const FOLK_CLIPS = { stand: [0, 1], cower: [1, 1], look: [2, 1], walk: [3, 8], talk: [11, 3], hurry: [14, 6], sit: [20, 1], nod: [21, 1] };
const LOOPS = new Set(['run', 'cheer', 'walk', 'talk', 'hurry']);
const FRAMES = 22;

/* ---------- one look, taken once ---------- */
const LOOKS = new Map();
const keyOf = (t) => [t.model, t.color, t.eye, t.cloth, t.scale, t.weapon, t.ranged ? 1 : 0, Number(t.door || 0)].join(':');
function lookOf(t, o){
  const id = (o.id || keyOf(t)) + '|' + (o.variant ?? 0) + '|' + (o.cell || CELL.near)[0];
  if (LOOKS.has(id)) return LOOKS.get(id);
  hushSteps(true); const L = take(t, o); hushSteps(false);
  LOOKS.set(id, L);
  return L;
}
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4();
// where corner i of a mesh is in the world, as the body is posed now, with its normal
function corner(m, i, out, nrm){
  const pos = m.geometry.attributes.position, nr = m.geometry.attributes.normal;
  out.fromBufferAttribute(pos, i); nrm.fromBufferAttribute(nr, i).multiplyScalar(0.01).add(out);
  if (m.isSkinnedMesh){ m.applyBoneTransform(i, out); m.applyBoneTransform(i, nrm); }
  out.applyMatrix4(m.matrixWorld); nrm.applyMatrix4(m.matrixWorld).sub(out).normalize();
  return out;
}
function take(t, opts){
  const [CB, CH] = opts.cell || CELL.near;
  const g = opts.body ? opts.body() : buildEnemyMesh(t, { seed: 3, wear: 0.2, variant: opts.variant ?? 0 }), u = g.userData;
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  const meshes = [];
  g.traverse(o => { if (o.isMesh && o.geometry.attributes.inkCol) meshes.push(o); });
  // THIN: cell → its corners; the one nearest their middle stands for them all
  const cells = new Map(), verts = new Map(), tris = [], seen = new Set();
  const armor = u.bodyMat.color, plate = u.plateMat ? u.plateMat.color : armor;
  meshes.forEach((m, mi) => {
    const G = m.geometry, col = G.attributes.inkCol, sel = G.attributes.inkSel, surf = G.attributes.inkSurf, n = G.attributes.position.count, I = G.index ? G.index.array : Array.from({ length: n }, (_, i) => i);
    const cellOf = new Array(n), P = new Float32Array(n * 3);
    for (const i of I){   // (a corner once for every triangle it is in)
      corner(m, i, _v, _n); _v.toArray(P, i * 3);
      // (cloth is two skins, one facing out and one in: kept apart, or a corner shared by both is lit from the wrong side and its outline shows through)
      const c = _v.y > CHIN * g.scale.y ? CH : CB;
      const id = mi + '|' + (_n.x * _v.x + _n.z * _v.z >= 0 ? 'o' : 'i') + (c === CB ? 'b' : 'h') + Math.round(_v.x / c) + ',' + Math.round(_v.y / c) + ',' + Math.round(_v.z / c);
      let C = cells.get(id);
      if (!C) cells.set(id, C = { id, m, x: 0, y: 0, z: 0, k: 0, at: [] });
      C.x += _v.x; C.y += _v.y; C.z += _v.z; C.k++; C.at.push(i); cellOf[i] = C;
    }
    for (const C of cells.values()){
      if (C.m !== m) continue;
      const x = C.x / C.k, y = C.y / C.k, z = C.z / C.k; let bd = 1e9;
      for (const i of C.at){ const d = (P[i*3] - x) ** 2 + (P[i*3+1] - y) ** 2 + (P[i*3+2] - z) ** 2; if (d < bd){ bd = d; C.rep = i; } }
    }
    // the colour is each part's own, so where two parts meet in one cell the cell keeps a corner for each
    const vertOf = (i) => {
      const s = sel.getX(i), k = s < 0.5 ? null : s < 1.5 ? armor : plate, C = cellOf[i];
      const r = col.getX(i) * (k ? k.r : 1), gr = col.getY(i) * (k ? k.g : 1), b = col.getZ(i) * (k ? k.b : 1);
      const id = C.id + '|' + s + ':' + surf.getX(i).toFixed(1) + ':' + Math.round(Math.cbrt(r) * 7) + ',' + Math.round(Math.cbrt(gr) * 7) + ',' + Math.round(Math.cbrt(b) * 7);
      let V = verts.get(id);
      if (!V) verts.set(id, V = { i: verts.size, C, r: 0, g: 0, b: 0, k: 0, s: [surf.getX(i), surf.getY(i), surf.getZ(i), 0], nx: 0, ny: 0, nz: 0 });
      V.r += r; V.g += gr; V.b += b; V.k++;
      return V;
    };
    for (let t = 0; t + 2 < I.length; t += 3){
      const a = cellOf[I[t]], b = cellOf[I[t+1]], c = cellOf[I[t+2]];
      if (a === b || b === c || a === c) continue;
      const A = vertOf(I[t]), B = vertOf(I[t+1]), D = vertOf(I[t+2]);
      const lo = Math.min(A.i, B.i, D.i), id = lo === A.i ? A.i + ',' + B.i + ',' + D.i : lo === B.i ? B.i + ',' + D.i + ',' + A.i : D.i + ',' + A.i + ',' + B.i;
      if (seen.has(id)) continue;
      seen.add(id); tris.push(A.i, B.i, D.i);
    }
  });
  const V = [...verts.values()], n = V.length;
  const data = new Float32Array(n * FRAMES * 4);
  // (`flat`: on a floor of its own, whatever the world has standing at the middle of its map: enemies/gait.js)
  /* POSE: the body is run through the game's own legs and chest (enemies/gait.js, upper.js) and every kept corner read off it */
  const shot = (f) => {
    g.updateMatrixWorld(true);
    for (const v of V){
      corner(v.C.m, v.C.rep, _v, _n);
      const at = (f * n + v.i) * 4;
      data[at] = _v.x - g.position.x; data[at+1] = _v.y - g.position.y; data[at+2] = _v.z - g.position.z;
      // the normal in one number: two angles, 12 bits each
      const a = Math.round((Math.atan2(_n.x, _n.z) / Math.PI * 0.5 + 0.5) * 4094), e = Math.round((_n.y * 0.5 + 0.5) * 4094);
      data[at+3] = a * 4096 + e;
    }
  };
  const o = { flat: true, state: 'chase', idle: false, t: { ranged: !opts.body } }, ahead = new THREE.Vector3();
  const hold = (secs, legs, upper, set) => { for (let i = 0; i < secs * 60; i++){ if (set) set(i * DT); ahead.set(g.position.x, g.position.y, g.position.z + 20); updateLegs(o, g, DT, legs); updateUpper(o, g, DT, upper === 'aim' ? ahead : null, upper === 'off' ? 'off' : 'on'); } };
  // a couple of strides to settle in, then so many shots at even places round one; how far it carries is measured
  function paces(clip, speed){
  const N = clip[1];
  const run = (each) => { g.position.z += speed * DT; updateLegs(o, g, DT, 'ground'); updateUpper(o, g, DT, null, 'on'); return each && each(); };
  for (let i = 0; i < 90; i++) run();
  let at = Math.ceil(o.legs.cyc), z0 = null, len = 3, f = 0;
  for (let i = 0; i < 400 && f <= N; i++) run(() => {
    if (o.legs.cyc < at + f / N) return;
    if (f === 0) z0 = g.position.z;
    if (f === N) len = g.position.z - z0; else shot(clip[0] + f);
    f++;
  });
  return len; }
  // the townsfolk's day, off the same legs and arms (enemies/civilian.js)
  function folk(){
    const F = opts.clips, st = { flat: true, state: 'chase', idle: false, t: {} }, still = (s, c = 0) => { for (let i = 0; i < s * 60; i++) animateCivilian(g, st, DT, false, c); };
    still(1); shot(F.stand[0]); if (u.head) u.head.rotation.y += 0.7; if (u.chest) u.chest.rotation.y += 0.25; shot(F.look[0]); if (u.chest) u.chest.rotation.y -= 0.25;
    still(1); const arm = u.offArmR || u.offArm, ax = arm ? arm.rotation.x : 0;
    [-0.5, -1.05, -0.8].forEach((a, i) => { if (arm) arm.rotation.x = a; shot(F.talk[0] + i); }); if (arm) arm.rotation.x = ax;
    still(1.5, 1); shot(F.cower[0]); still(1);
    if (F.sit && u.thighL && u.vis){   // sat on a log, forearms on the knees: looking up, then down into the fire
      still(1); const was = [u.thighL, u.thighR, u.shinL, u.shinR, u.footL, u.footR, u.offArm, u.weaponArm, u.offArmR, u.head, u.chest].filter(Boolean).map(b => [b, b.rotation.clone()]), y = u.vis.position.y;
      u.vis.position.y -= 0.43; [u.thighL, u.thighR].forEach((b, i) => b.rotation.set(-1.42, 0, i ? 0.2 : -0.2)); for (const b of [u.shinL, u.shinR]) b.rotation.set(1.5, 0, 0); for (const b of [u.footL, u.footR]) b.rotation.x = -0.08;
      for (const b of [u.offArm, u.weaponArm, u.offArmR]) if (b) b.rotation.x = -0.62; if (u.chest) u.chest.rotation.x += 0.24; shot(F.sit[0]); if (u.head) u.head.rotation.x += 0.42; if (u.chest) u.chest.rotation.x += 0.1; shot(F.nod[0]);
      for (const [b, r] of was) b.rotation.copy(r); u.vis.position.y = y;
    }
    strides.walk = paces(F.walk, 1.3); strides.hurry = paces(F.hurry, 4);
  }
  let stride = 3; const strides = {};
  if (opts.clips) folk(); else {
  o.kneelOne = 1; hold(1.2, 'off', 'aim'); shot(CLIPS.aim[0]);
  o.stanceLean = 0.55; hold(0.8, 'off', 'none'); if (u.head) u.head.rotation.x += 0.35; shot(CLIPS.duck[0]); o.stanceLean = 0;
  o.kneelOne = 0; hold(1, 'ground', 'aim'); shot(CLIPS.stand[0]);
  // THE RUN: a couple of strides to settle in, then eight shots at even places round one stride. How far one carries him is measured
  stride = paces(CLIPS.run, RUN_SPEED);
  // CHEER: the gun arm up and pumping
  hold(1, 'ground', 'none');
  const arm = u.weaponArm, ax = arm ? arm.rotation.x : 0;
  [-2.1, -2.75, -2.45].forEach((a, i) => { if (arm) arm.rotation.x = a; shot(CLIPS.cheer[0] + i); });
  if (arm) arm.rotation.x = ax;
  // FALL: shot, he goes over on his back
  for (let i = 0; i < 6; i++){
    const k = i / 5;
    hold(0.1, 'off', 'off', () => { g.rotation.x = -1.45 * k * k; });
    g.position.y = 0.1 * k; shot(CLIPS.fall[0] + i);
  }
  g.position.y = 0;
  }
  const geo = new THREE.BufferGeometry(), rest = new Float32Array(n * 3), col = new Float32Array(n * 3), sf = new Float32Array(n * 4);
  V.forEach((v, i) => { rest.set(data.subarray((2 * n + i) * 4, (2 * n + i) * 4 + 3), i * 3); col[i*3] = v.r / v.k; col[i*3+1] = v.g / v.k; col[i*3+2] = v.b / v.k; sf.set(v.s, i * 4); });
  geo.setAttribute('position', new THREE.BufferAttribute(rest, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('inkCol', new THREE.BufferAttribute(col, 3)); geo.setAttribute('inkSurf', new THREE.BufferAttribute(sf, 4));
  geo.setAttribute('inkSel', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(tris), 1) : new THREE.BufferAttribute(new Uint16Array(tris), 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.5);
  const tex = new THREE.DataTexture(data, n, FRAMES, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return { geo, tex, stride, strides, n, tris: tris.length / 3 };
}

/* ---------- the shader: a corner's place is read from the pose texture, between two frames ---------- */
const POSE_PARS = `uniform highp sampler2D uPose;
attribute vec3 aPose;
vec4 poseAt(float f){ return texelFetch(uPose, ivec2(gl_VertexID, int(f + 0.5)), 0); }
vec3 poseN(float w){ float a = floor(w / 4096.0), e = w - a * 4096.0; a = (a / 4094.0 - 0.5) * 6.2831853; e = e / 4094.0 * 2.0 - 1.0; float c = sqrt(max(0.0, 1.0 - e * e)); return vec3(sin(a) * c, e, cos(a) * c); }
`;
function posed(m, L, key, swell = ''){
  const base = m.onBeforeCompile, was = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.call(m, sh, r);
    sh.uniforms.uPose = { value: L.tex };
    sh.vertexShader = POSE_PARS + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec4 pA = poseAt(aPose.x), pB = poseAt(aPose.y);\nvec3 objectNormal = normalize(mix(poseN(pA.w), poseN(pB.w), aPose.z));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = mix(pA.xyz, pB.xyz, aPose.z);' + swell);
  };
  m.customProgramCacheKey = () => was + '|pose' + key;
  return m;
}
const _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
/* THE INK round them: the same soldiers again, a touch bigger and inside out (as every body's outline is), the line a little wider the
   further off he is, so that it is there at all */
function inkOf(L){
  const m = new THREE.MeshBasicMaterial({ color: 0x07060a, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPose = { value: L.tex };
    sh.vertexShader = POSE_PARS + sh.vertexShader.replace('#include <begin_vertex>', `vec4 pA = poseAt(aPose.x), pB = poseAt(aPose.y);
  vec3 transformed = mix(pA.xyz, pB.xyz, aPose.z);
  { float far = distance((modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz, cameraPosition);
    transformed += normalize(mix(poseN(pA.w), poseN(pB.w), aPose.z)) * clamp(far * 0.0011, 0.012, 0.06); }`);
  };
  m.customProgramCacheKey = () => 'crowd-ink';
  return m;
}
let spotGeo = null, spotMat = null;
export function crowdOf(t, n, o = {}){
  const L = lookOf(t, o), geo = L.geo.clone();
  const pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPose', pose);
  const im = new THREE.InstancedMesh(geo, posed(inkMergedMaterial({ npc: true }), L, 'b'), n);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ink = new THREE.InstancedMesh(geo, inkOf(L), n); ink.instanceMatrix = im.instanceMatrix;
  // what he stands on is darker under him: one soft disc each, in place of a shadow of his own
  spotGeo = spotGeo || new THREE.CircleGeometry(0.46, 12).rotateX(-Math.PI / 2);
  spotMat = spotMat || new THREE.MeshBasicMaterial({ color: 0x07060a, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const spot = new THREE.InstancedMesh(spotGeo, spotMat, n); spot.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.Group(); group.add(im, ink, spot);
  for (const x of [im, ink, spot]){ x.frustumCulled = false; x.castShadow = false; x.receiveShadow = false; x.userData.noAO = true; x.userData.noBake = true; }
  group.userData.noBake = true;
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < n; i++){ im.setMatrixAt(i, _m); spot.setMatrixAt(i, _m); }
  const shown = new Uint8Array(n), last = new Uint8Array(n), spotAt = new Float32Array(n * 4), clipOf = new Array(n).fill(''), was = new Uint8Array(n), fade = new Float32Array(n);
  let dt = 0, top = 0;
  const C = {
    group, n, stride: L.stride, look: L,
    set(i, x, y, z, yaw, clip, k = 0, s = 1){
      const [f0, fn] = (o.clips || CLIPS)[clip];
      let a = f0, b = f0, w = 0;
      if (fn > 1){
        const loop = LOOPS.has(clip), p = loop ? (k - Math.floor(k)) * fn : Math.min(k, 1) * (fn - 1);
        const i0 = Math.floor(p); w = p - i0; a = f0 + (loop ? i0 % fn : Math.min(i0, fn - 1)); b = f0 + (loop ? (i0 + 1) % fn : Math.min(i0 + 1, fn - 1));
      }
      // from one thing he is doing to the next: out of the frame he was last in, over FADE seconds
      const now = w < 0.5 ? a : b;
      if (clipOf[i] !== clip){ was[i] = last[i]; fade[i] = shown[i] && clipOf[i] ? 1 : 0; clipOf[i] = clip; }
      if (fade[i] > 0){ fade[i] = Math.max(0, fade[i] - dt / FADE); const f = 1 - fade[i]; pose.setXYZ(i, was[i], now, f * f * (3 - 2 * f)); }
      else pose.setXYZ(i, a, b, w);
      last[i] = now;
      im.setMatrixAt(i, _m.compose(_v.set(x, y, z), _q.setFromAxisAngle(_up, yaw), _s.setScalar(s)));
      const flat = clip === 'fall' ? 1 + k * 0.7 : 1; spot.setMatrixAt(i, _m.compose(_v.set(x, y + 0.03, z), _q, _s.set(s, 1, s * flat)));
      shown[i] = 1; spotAt[i*4] = x; spotAt[i*4+1] = y; spotAt[i*4+2] = z; spotAt[i*4+3] = s;
    },
    // whoever is on their feet within `far` of (x, z): solid, as anybody is (world/persons.js)
    near(x, z, far, f){ for (let i = 0; i < top; i++){ const j = i * 4; if (shown[i] && clipOf[i] !== 'fall' && Math.abs(spotAt[j] - x) < far && Math.abs(spotAt[j+2] - z) < far) f(spotAt[j], spotAt[j+1], spotAt[j+2], spotAt[j+3]); } },
    step(d){ dt = d; },
    tone(i, hex){ im.setColorAt(i, _c.setHex(hex)); if (im.instanceColor) im.instanceColor.needsUpdate = true; },
    hide(i){ if (!shown[i]) return; shown[i] = 0; clipOf[i] = ''; _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); spot.setMatrixAt(i, _m); },
    flush(){ top = 0; for (let i = n - 1; i >= 0; i--) if (shown[i]){ top = i + 1; break; } im.count = ink.count = spot.count = top; im.instanceMatrix.needsUpdate = spot.instanceMatrix.needsUpdate = pose.needsUpdate = true; },
    dispose(){ geo.dispose(); im.dispose(); ink.dispose(); spot.dispose(); im.material.dispose(); ink.material.dispose(); },
  };
  crowdBodies(C);
  return C;
}
