// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE NEW MAN WEARS (man.js): tunic, sleeves, strips and skirt as one skinned mesh whose points are real cloth, worked out while the game runs on a
// thread of its own (worker.js), so the game never waits for them. Each picture shows the newest cloth there is, on his joints as they are now: when the
// cloth is a picture late, it is late in how it swings, not in where he is.
//
// One request at a time: where his joints are and how long it has been. While the thread is at it, time adds up for the next.

import * as THREE from 'three';
import { inkMergedMaterial } from '../styles.js';
import { windAt } from '../../../fx/wind.js';
import { wear, moment, roomFor } from './run.js';
import Thread from './worker.js?worker&inline';

export const CLOTH = {
  slow: 1 / 24, quick: 1 / 240,     // a moment is this long at most and at least (seconds)
  leap: [1.1, 40], round: 1.9,      // he was put somewhere else: further than so many metres (or that fast), or turned by more than that (radians), between two moments
  far: 40,                          // the cloth is counted from a spot no further off than this, in metres: there numbers are fine
  rest: 40,                         // moments to come to rest in when he is dressed
  spare: 8,                         // a thread nobody has asked for so long (seconds) is given back
};

let program = null, first = null;
/* once, as his file is opened: the program made ready, and the clothes as they hang on him in the modelling pose, for the first pictures of any man */
export async function readyClothes(kit){
  program = await WebAssembly.compile(kit.code);
  const W = await wear(kit, program), room = roomFor(W.nv), turns = new Float32Array(W.nj * 4); for (let i = 0; i < W.nj; i++) turns[i * 4] = 1;
  first = moment(W, { turns, places: W.rest.slice(), wind: [0, 0, 0], ground: [0, 0], how: 'fresh', still: CLOTH.rest }, room);
  const vs = kit.at.Lvs, dj = kit.at.Ldj, dw = kit.at.Ldw, nv = W.nv, still = new Float32Array(nv * 3), joint = new Uint8Array(nv * 4), part = new Uint16Array(nv * 4);
  for (let i = 0; i < nv; i++) for (let k = 0, a = vs[i]; k < 4; k++){ if (k < 3) still[i * 3 + k] = kit.still[a * 3 + k]; joint[i * 4 + k] = dj[a * 4 + k]; part[i * 4 + k] = Math.round(dw[a * 4 + k] * 65535); }
  // the corners the ink goes round first, then the stitches, which have none
  const inked = kit.mesh.map(q => q.idx.subarray(0, q.ink)), rest = kit.mesh.map(q => q.idx.subarray(q.ink)), all = [...inked, ...rest], index = new Uint16Array(all.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of all){ index.set(a, o); o += a.length; }
  kit.drawn = { nv, still, joint, part, index, ink: inked.reduce((s, a) => s + a.length, 0) };
}

/* the hero's own merged material, told that the cloth moves: weave, stains and wear are drawn by where a spot lies on the cloth as it was cut, and folds are darker and a little warmer inside */
function folds(m){
  const was = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.vertexShader = 'attribute vec3 still;\nattribute float fold;\n' + sh.vertexShader.replace('vDetP = position;', 'vDetP = still;').replace('vHRest = position;', 'vHRest = still;')
      .replace('vInkCol = inkCol;', 'float foldS = fold * 2.0, foldD = 1.0 - min(foldS, 1.0); vInkCol = inkCol * foldS * vec3(1.0, 1.0 - 0.35 * foldD, 1.0 - 0.9 * foldD);');
  };
  m.customProgramCacheKey = () => key + '-folds';
}

const threads = new Set();
/* kit: the file's `clothes`; S: the look's style (styles.js); bones: his joints, unturned, on `root`; unit: metres to a rig unit */
export function makeClothes(kit, S, bones, root, unit){
  const { nv, still, joint, part, index, ink } = kit.drawn, vk = kit.at.Lvk, col = new Float32Array(nv * 3), surf = new Float32Array(nv * 4);
  for (const q of kit.mesh){ const m = S.mat(q.mat), s = m.userData.inkSurf, c = m.color; for (let i = q.first; i < q.first + q.count; i++){ col[i*3] = c.r * vk[i]; col[i*3+1] = c.g * vk[i]; col[i*3+2] = c.b * vk[i]; surf[i*4] = s.metal; surf[i*4+1] = s.rough; surf[i*4+2] = s.rimK; surf[i*4+3] = s.kind; } }
  const at = new THREE.BufferAttribute(new Float32Array(first.slice(0, nv * 12)), 3).setUsage(THREE.DynamicDrawUsage), faces = new THREE.InterleavedBuffer(new Int16Array(first.slice(nv * 12)), 4).setUsage(THREE.DynamicDrawUsage);
  const shape = (more, k) => { const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries({ ...same, ...more })) g.setAttribute(n, a); g.setIndex(corners); g.setDrawRange(0, k); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.6); return g; };
  const corners = new THREE.BufferAttribute(index, 1), same = { position: at, normal: new THREE.InterleavedBufferAttribute(faces, 3, 0, true), skinIndex: new THREE.BufferAttribute(joint, 4), skinWeight: new THREE.BufferAttribute(part, 4, true) };
  const geo = shape({ fold: new THREE.InterleavedBufferAttribute(faces, 1, 3, true), still: new THREE.BufferAttribute(still, 3), inkCol: new THREE.BufferAttribute(col, 3), inkSurf: new THREE.BufferAttribute(surf, 4), inkSel: new THREE.BufferAttribute(new Float32Array(nv), 1), inkBias: new THREE.BufferAttribute(new Float32Array(nv).fill(0.5), 1) }, index.length);
  const skeleton = new THREE.Skeleton(bones), hung = (g, m, on) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.boundingSphere = g.boundingSphere.clone(); on.add(o); o.updateMatrixWorld(true); o.bind(skeleton, o.matrixWorld); return o; };
  const mesh = hung(geo, inkMergedMaterial({ hero: true }), root), line = S.outline(); mesh.castShadow = true;
  if (line) hung(shape({}, ink), line, mesh);
  geo.addEventListener('dispose', () => { over = true; giveBack(); });

  /* the thread */
  const nj = kit.nums.L.nj, base = new THREE.Vector3(), hips = new THREE.Vector3(), turn = new THREE.Quaternion(), wind = [0, 0, 0], _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  let thread = null, ready = false, busy = false, over = false, own = null, room = null, owed = 0, asked = -1, how = 'fresh', still_ = CLOTH.rest, ms = 0;
  const giveBack = () => { if (thread) thread.terminate(); threads.delete(clothes); thread = own = null; ready = busy = false; how = 'fresh'; still_ = CLOTH.rest; };
  function hang(d){ const was = at.array.buffer; at.array = new Float32Array(d, 0, nv * 3); faces.array = new Int16Array(d, nv * 12, nv * 4); at.needsUpdate = true; faces.needsUpdate = true; room = was.byteLength === nv * 20 ? was : room; }
  const alone = why => { console.warn('the new man\'s clothes have no thread of their own: ' + why); if (thread) thread.terminate(); thread = null; ready = busy = false; wear(kit, program).then(W => { own = W; ready = true; }); };
  function start(){
    threads.add(clothes); how = 'fresh'; still_ = CLOTH.rest;
    try { thread = new Thread(); } catch (e){ return alone(e.message); }
    thread.onmessage = ({ data: d }) => { if (over || !thread) return; if (d.failed) return alone(d.failed); if (d.ready){ ready = true; return; } busy = false; ms = d.ms; hang(d.room); };
    thread.onerror = e => { if (thread) alone(e.message); };
    thread.postMessage({ kit: { at: kit.at, blank: kit.blank, nums: kit.nums, fields: kit.fields, steps: kit.steps, code: kit.code } });
  }

  const clothes = { mesh, material: mesh.material, wornOver: () => folds(mesh.material), giveBack, get used(){ return asked; }, get ms(){ return ms; }, get busy(){ return busy; }, get ready(){ return ready; },
    /* he stands still for a picture, or was put somewhere by hand: dressed anew */
    again(moments = CLOTH.rest){ how = 'fresh'; still_ = moments; },
    /* dt on. where(turns, places, base): fills in his joints in the program's axes, metres from base (man.js); scale: metres to a world unit; floor: a height in the world */
    tick(dt, floor, scale, where){
      if (over || !(dt > 0)) return; asked = performance.now(); owed += dt;
      for (const c of threads) if (c !== clothes && asked - c.used > CLOTH.spare * 1000) c.giveBack();
      if (!thread && !own && !ready){ if (!threads.has(clothes)) start(); return; }
      if (!ready || busy) return;
      const turns = new Float32Array(nj * 4), places = new Float32Array(nj * 3), long = Math.min(CLOTH.slow, Math.max(CLOTH.quick, owed)); owed = 0; where(turns, places, base);
      _v.fromArray(places); _q.set(turns[1], turns[2], turns[3], turns[0]); if (!how && (_v.distanceTo(hips) > Math.max(CLOTH.leap[0], CLOTH.leap[1] * long) || _q.angleTo(turn) > CLOTH.round)){ how = 'carry'; still_ = 8; }
      let shift = null; if (how || Math.hypot(_v.x, _v.y) > CLOTH.far || Math.abs(_v.z) > CLOTH.far){ const x = Math.round(_v.x), y = Math.round(_v.y), z = Math.round(_v.z); base.x += x; base.y += y; base.z += z; for (let i = 0; i < nj; i++){ places[i*3] -= x; places[i*3+1] -= y; places[i*3+2] -= z; } _v.fromArray(places); if (!how) shift = [-x, -y, -z]; }
      hips.copy(_v); turn.copy(_q);
      windAt((base.x + _v.x) / scale, (base.z + _v.z) / scale, -(base.y + _v.y) / scale, wind);
      const m = { turns, places, dt: long, steps: Math.max(2, Math.round(long * 60 * kit.steps)), wind: [wind[0] * scale, -wind[2] * scale, wind[1] * scale], ground: floor > -1e4 ? [1, floor * scale - base.z] : [0, 0], shift, how, still: still_, room: room || roomFor(nv) }; room = null; how = null;
      if (own){ const t = performance.now(); moment(own, m, m.room); ms = performance.now() - t; hang(m.room); } else { busy = true; thread.postMessage(m, [m.room, turns.buffer, places.buffer]); }
    },
  };
  return clothes;
}
