// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE NEW MAN WEARS (man.js): tunic, sleeves, skirt and the strips or the plain tunic's strap, and over them the outer robe, its hood up or down, or only a hood. Each is a skinned
// mesh whose points are real cloth, worked out while the game runs on a thread of its own (worker.js), so the game never waits for them. Each picture
// shows the newest cloth there is, on his joints as they are now: when the cloth is a picture late, it is late in how it swings, not in where he is.
//
// One request at a time: where his joints are and how long it has been. While the thread is at it, time adds up for the next.

import * as THREE from 'three';
import { inkMergedMaterial } from '../styles.js';
import { weaveHems } from '../trim.js';
import { windAt, breath } from '../../../fx/wind.js';
import { qualityLevel } from '../../../engine/quality.js';
import { wear, moment } from './run.js';
import { atRest, corners, anew, both, with_, laidOver } from './kits.js';
import Thread from './worker.js?worker&inline';

export const CLOTH = {
  slow: 1 / 24, quick: 1 / 240,     // a moment is this long at most and at least (seconds)
  often: 1 / 75, rare: 1 / 32,      // and there is one so often at most, however quick the screen, and at least, however slow his thread (seconds),
  share: 0.9, few: 4,               // for that takes so much of a processor's time and no more. On a computer with so few of them, or on the LOW setting,
  light: { share: 0.4, steps: 0.6, full: 26 },      // it takes this much, in so many of its small steps, and leaves the rest to the game. (In a robe it takes them all, unless a moment then has the thread for longer than this, in milliseconds: with fewer a boot came through it in one picture in eleven of a run in a curve, and they save little there)
  leap: [1.1, 40, 0.1], round: 1.9,      // he was put somewhere else: further than so many metres (or that fast, over so many seconds at most), or turned by more than that (radians), between two moments
  far: 40,                          // the cloth is counted from a spot no further off than this, in metres: there numbers are fine
  rest: 30,                         // moments to come to rest in when he is dressed
  gale: 28,                         // on a speeder the air comes at him no faster than this (world units a second)
  spare: 8,                         // a thread nobody has asked for so long (seconds) is given back
  wool: { edge: 0.2, rim: 0.1, fill: 0.13, light: 1.15 },      // a robe is heavy wool, which has no shine: how much it takes of the light the game draws along edges (the world's, the hero's and what fills his darks), and how much lighter it is for that
  inside: 0.62,                     // how light the inside of a robe is, beside its outside
  over: 0.021,                      // a robe is drawn as if it were so much nearer (its inside: further off; world units), so that a crease beneath it never shows through
  strapped: 0.032,                  // and what lies on a robe or a hood (the battlemaster's shoulder guard, a scarf's loose ends) so much, or it would sink into that
  pressed: { up: [0.014, 0.014], down: [0.014, 0.014], hood: [0.034, 0.054] },      // the two of them (the robe or hood, and what lies on it) so much nearer still where a strap holds it down on plates, whose corners stand up beside it
  skirt: [0.02, 0.008],             // and so is his tunic's skirt before his legs: so much, or this much beneath a robe; from its waist down (closet)
  strips: [0.012, 0.005],           // and the strips that hang on the skirt before the skirt: so much more than it, or this much beneath a robe
  woven: { tunic: 1, tabard: 0.8, robe: 1 },      // the patterns along his hems (../trim.js), beside the size they were drawn in: smaller on a strip
};

/* the cloth he can put on: what he wears (suits: `tunic` with its strips, `plain`, or `armour`, the shirt beneath plates), what goes over it (robe: one with its hood `up` or `down`, or a `hood` by itself), and for each thing worn beneath one of those what keeps it in (tools/newman).
   plates: for each kind of armour (`parts.plate`), with nothing over it (`open`) and with each of those: how the plates and straps hold the shirt, what of it may still be seen, and how much further out a robe or a hood lies over them
   strapped: the same for each set of clothes (a kind of armour by its own name) with the battlemaster's shoulder guard on, which goes over all of it: it holds what goes over his clothes as well
   skirt: where the waist is that his skirt hangs from: none of it is drawn nearer (CLOTH.skirt) at the first height as it was cut, all of it at the second (his own units) */
export const closet = skirt => ({ suits: {}, robe: {}, beneath: {}, plates: {}, strapped: {}, skirt });
let program = null, code = null;      // (the cloth program: compiled here only for what is worked out here)

/* one of his files is here, opened (files.js): what is in it can be put on from now on. cloth: what is in cloth.bin */
export function addClothes({ suits, robe, beneath, plates, strapped }, name, f, cloth){
  code = cloth.code; if (f.clothes) suits[name === 'jedi' ? 'tunic' : name] = f.clothes; if (f.plates) plates[name] = f.plates;
  if (f.robe){ Object.assign(robe, f.robe); Object.assign(beneath, f.beneath); } else if (f.beneath) beneath[name] = f.beneath; Object.assign(strapped, f.holds);
}
const compiled = () => program ??= WebAssembly.compile(code);

/* what the picks of his look (data/customize.js) put on him: his clothes, and what goes over them, if anything. over: which that is, as robe.bin names it */
export const overOf = parts => parts.head === 'hood' ? parts.robe === 'outer' ? 'up' : 'hood' : parts.robe === 'outer' ? 'down' : null;
const plateOf = (C, parts) => C.plates[parts.torso] && (C.plates[parts.torso][parts.plate] ? parts.plate : 'general');
/* a robe or a hood over plates as it hangs on him in the modelling pose, for the first pictures of the two together: made when they are first worn together (without it he is first seen in the robe as it hangs without plates) */
const overThem = (C, parts) => { const plate = plateOf(C, parts), over = overOf(parts); return plate && over ? C.plates[parts.torso][plate][over] : null; };
export const unmade = (C, parts) => { const q = overThem(C, parts); return !!q && q.first === undefined; };
export async function overPlates(C, parts){
  if (!unmade(C, parts)) return; const q = overThem(C, parts), over = overOf(parts); q.first = null;
  try { q.first = await atRest(laidOver(C.robe[over], C.beneath[parts.torso][over], q), await compiled()); } catch (e){ console.warn('no first drawing of a robe over plates: ' + e.message); }
}

/* C: whose clothes (files.js) */
export function outfitOf(C, parts){
  const { suits, skirt } = C, name = suits[parts.torso] ? parts.torso : 'tunic', over = overOf(parts), robe = C.robe[over], plate = plateOf(C, parts), kind = plate && C.plates[name][plate], strapped = parts.guard === 'battle' && C.strapped[plate || name], plates = strapped ? strapped[over || 'open'] : kind && kind[over || 'open'];
  const suit = plates ? anew(suits[name], plates.held) : suits[name], b = robe && C.beneath[name][over], now = plates || b || suit; now.drawn ??= { ...suit.drawn, ...kind && { first: kind.first }, ...corners(suit, both(b && b.seen, plates && plates.seen)) };
  if (!robe) return { parts, skirt, kits: [suit], draws: [now.drawn], pressed: [0, 0] };
  const first = plates && (plates.first || kind && kind[over].first), robed = plates && plates.robe_seen ? plates.robed ??= { ...robe.drawn, ...corners(robe, plates.robe_seen) } : robe.drawn;
  return { parts, skirt, kits: [with_(suit, b), laidOver(robe, b, plates)], draws: [now.drawn, first ? { ...robed, first } : robed], pressed: strapped && kind ? CLOTH.pressed[over] : [0, 0] };
}

/* a surface drawn as if it were so much nearer than it is (`by`: world units, in the shader's own words) */
const near = by => `#include <project_vertex>\n  { vec4 near4 = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${by}, 0.0)); if (near4.w > 0.0) gl_Position.z = near4.z / near4.w * gl_Position.w; }`;
/* what goes on over a robe: those pieces' merged surface or ink, by itself (the ink is everybody's, so this is a copy of it), and how much nearer than most it is drawn (CLOTH.pressed) */
export function strapped(m, more = 0){
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(), out = m.side === THREE.BackSide ? m.clone() : m;
  out.onBeforeCompile = function(sh, r){ was.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', near((CLOTH.strapped + more).toFixed(4))); };
  out.customProgramCacheKey = () => key + '-strapped' + more; return out;
}

/* the hero's own merged material, told that the cloth moves: weave, stains and wear are drawn by where a spot lies on the cloth as it was cut, and folds are
   darker and a little warmer inside. A robe's outside is drawn a little nearer than it is, its inside a little darker and further off, and both without the shine of an edge (CLOTH.wool) */
function folds(m){
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(), robe = m.userData.robe || 0, light = robe < 0 ? CLOTH.inside.toFixed(2) + ' * ' : '';
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    sh.vertexShader = 'attribute vec3 still;\nattribute float fold;\n' + (robe ? '' : 'attribute float nearer;\n') + sh.vertexShader.replace('vDetP = position;', 'vDetP = still;').replace('vHRest = position;', 'vHRest = still;')
      .replace('vInkCol = inkCol;', `float foldS = fold * 2.0, foldD = 1.0 - min(foldS, 1.0); vInkCol = ${light}inkCol * foldS * vec3(1.0, 1.0 - ${robe ? '0.10' : '0.35'} * foldD, 1.0 - ${robe ? '0.25' : '0.9'} * foldD);`);
    if (robe) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', THREE.ShaderChunk.lights_fragment_end.replace('pow(lkE, 2.6)', CLOTH.wool.edge.toFixed(2) + ' * pow(lkE, 2.6)')).replace('0.3 * rim) * dark', (0.3 * CLOTH.wool.fill).toFixed(3) + ' * rim) * dark');
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', near(robe ? (robe * CLOTH.over).toFixed(4) : 'nearer'));
  };
  m.customProgramCacheKey = () => key + '-folds' + robe;
}

/* a robe is one sheet of cloth, so its ink lies right behind it for whoever looks at its inside. That is drawn further off than it is, which left the ink in front of it and every inside black:
   there the ink goes back past it. Along an edge, where it is a line, it stays where it is */
function lined(m){
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(), out = m.clone();
  out.onBeforeCompile = function(sh, r){
    was.call(m, sh, r);
    sh.vertexShader = `float inkBack(vec3 out_, vec3 at){ float far = length(out_); return far < 1e-6 ? 0.0 : -max(0.0, ${(CLOTH.over + 0.004).toFixed(4)} - far / max(dot(out_ / far, normalize(at)), 0.01)); }\n`
      + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  vec3 inkAt = transformed;').replace('#include <project_vertex>', near('inkBack(mat3(modelViewMatrix) * (transformed - inkAt), mvPosition.xyz)'));
  };
  out.customProgramCacheKey = () => key + '-lined'; return out;
}
/* and the depth and normals the game draws once more on HIGH, for the shade in corners and the shine on floors, are of front faces only: seen through a robe's inside was the floor, and its shine lay on the cloth */
export function twoSided(mesh){
  const to = side => (r, scene, lens, g, m) => { if (m.isMeshNormalMaterial){ m.side = side; m.needsUpdate = true; } };
  mesh.onBeforeRender = to(THREE.DoubleSide); mesh.onAfterRender = to(THREE.FrontSide);
}

/* one of them to look at: a skinned mesh with its ink, and for a robe its inside. S: the look's style (styles.js); hung(geometry, material, on): on his joints; beneath: something goes over it; and of his outfit (outfitOf) parts: his look's picks; skirt: where that begins; pressed: how much nearer than most a robe is drawn (CLOTH.pressed) */
function drape(kit, drawn, S, hung, root, beneath, { parts, skirt, pressed: [pressed] }){
  const { nv, first, still, joint, part, index, ink } = drawn, vk = kit.at.Lvk, vt = kit.at.Lvt, col = new Float32Array(nv * 3), surf = new Float32Array(nv * 4), sheet = drawn.sheet;
  for (const q of kit.mesh){ const m = S.mat(q.mat), s = m.userData.inkSurf, c = m.color.clone().multiplyScalar(sheet ? CLOTH.wool.light : 1); for (let i = q.first; i < q.first + q.count; i++){ col[i*3] = c.r * vk[i]; col[i*3+1] = c.g * vk[i]; col[i*3+2] = c.b * vk[i]; surf[i*4] = s.metal; surf[i*4+1] = s.rough; surf[i*4+2] = s.rimK * (sheet ? CLOTH.wool.rim : 1); surf[i*4+3] = s.kind; } }
  const at = new THREE.BufferAttribute(new Float32Array(first.slice(0, nv * 12)), 3).setUsage(THREE.DynamicDrawUsage), faces = new THREE.InterleavedBuffer(new Int16Array(first.slice(nv * 12)), 4).setUsage(THREE.DynamicDrawUsage), all = new THREE.BufferAttribute(index, 1);
  const same = { position: at, normal: new THREE.InterleavedBufferAttribute(faces, 3, 0, true), skinIndex: new THREE.BufferAttribute(new Float32Array(joint), 4), skinWeight: new THREE.BufferAttribute(part, 4, true) };
  const cloth = { fold: new THREE.InterleavedBufferAttribute(faces, 1, 3, true), still: new THREE.BufferAttribute(still, 3), inkCol: new THREE.BufferAttribute(col, 3), inkSurf: new THREE.BufferAttribute(surf, 4), inkSel: new THREE.BufferAttribute(new Float32Array(nv), 1), inkBias: new THREE.BufferAttribute(new Float32Array(nv).fill(0.5), 1) };
  if (!sheet){ const [open, robed] = CLOTH.skirt, [y0, y1] = skirt, a = new Float32Array(nv); for (const q of kit.mesh){ const by = (beneath ? robed : open) + (q.mat === 'tabard' ? CLOTH.strips[beneath ? 1 : 0] : 0); for (let i = q.first; i < q.first + q.count; i++) a[i] = Math.min(1, Math.max(0, (y0 - still[i * 3 + 1]) / (y0 - y1))) * (vt[i] > 0 ? 0 : by); } cloth.nearer = new THREE.BufferAttribute(a, 1); }
  const shape = (more, k) => { const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries({ ...same, ...more })) g.setAttribute(n, a); g.setIndex(all); g.setDrawRange(0, k); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.6); return g; };
  const surface = robe => { const m = inkMergedMaterial({ hero: true }); if (robe) m.userData.robe = robe; if (robe < 0) m.side = THREE.BackSide; return m; };
  const mesh = hung(shape(cloth, index.length), surface(sheet ? 1 + pressed / CLOTH.over : 0), root), line = S.outline(), meshes = [mesh]; mesh.castShadow = true;
  if (kit.hems) weaveHems(mesh, mesh.material, kit.hems, kit.mesh, kit.at.Lvs, vt, beneath && parts.robe === 'outer' ? { ...CLOTH.woven, tunic: 0 } : CLOTH.woven, parts, 'robetrim', S.mat('trim').color);      // (under the robe the skirt has none, as the hero's)
  if (sheet){ mesh.material.shadowSide = THREE.DoubleSide; meshes.push(hung(shape(cloth, sheet), surface(-1), root)); twoSided(mesh); }
  if (line) hung(shape({}, ink), sheet ? lined(line) : line, mesh);
  return { mesh, meshes, nv, hang(d, o){ at.array = new Float32Array(d, o, nv * 3); faces.array = new Int16Array(d, o + nv * 12, nv * 4); at.needsUpdate = true; faces.needsUpdate = true; } };
}

const threads = new Set();
const light = () => qualityLevel() === 'low' || (navigator.hardwareConcurrency || 8) <= CLOTH.few;
/* outfit: outfitOf(his look's parts); S: the look's style (styles.js); bones: his joints, unturned, on `root` */
export function makeClothes(outfit, S, bones, root){
  const skeleton = new THREE.Skeleton(bones), hung = (g, m, on) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.boundingSphere = g.boundingSphere.clone(); on.add(o); o.updateMatrixWorld(true); o.bind(skeleton, o.matrixWorld); return o; };
  const { kits } = outfit, drapes = kits.map((kit, i) => drape(kit, outfit.draws[i], S, hung, root, i < kits.length - 1, outfit)), meshes = drapes.flatMap(d => d.meshes), size = drapes.reduce((s, d) => s + d.nv * 20, 0);
  drapes[0].mesh.geometry.addEventListener('dispose', () => { over = true; giveBack(); });

  /* the thread */
  const nj = kits[0].nums.L.nj, steps = kits[0].steps, base = new THREE.Vector3(), hips = new THREE.Vector3(), turn = new THREE.Quaternion(), wind = [0, 0, 0], _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  let thread = null, ready = false, busy = false, over = false, own = null, shown = null, room = null, owed = 0, asked = -1, began = 0, how = 'fresh', still_ = CLOTH.rest, ms = 0, takes = 0;      // (takes: how long a moment has been taking the thread, evened out, in milliseconds)
  const took = t => { ms = t; if (t < 250) takes += (t - takes) * (takes ? 0.1 : 1); };      // (not the first, in which he is put into his clothes)
  const giveBack = () => { if (thread) thread.terminate(); threads.delete(clothes); thread = own = null; ready = busy = false; how = 'fresh'; still_ = CLOTH.rest; };
  function hang(d){ let o = 0; for (const c of drapes){ c.hang(d, o); o += c.nv * 20; } room = shown; shown = d; }
  const alone = why => { console.warn('the new man\'s clothes have no thread of their own: ' + why); if (thread) thread.terminate(); thread = null; ready = busy = false; compiled().then(p => wear(kits, p)).then(W => { own = W; ready = true; }, e => console.warn('nor any here: ' + e.message)); };
  function start(){
    threads.add(clothes); how = 'fresh'; still_ = CLOTH.rest;
    try { thread = new Thread(); } catch (e){ return alone(e.message); }
    thread.onmessage = ({ data: d }) => { if (over || !thread) return; if (d.failed) return alone(d.failed); if (d.ready){ ready = true; return; } busy = false; took(d.ms); hang(d.room); };
    thread.onerror = e => { if (thread) alone(e.message); };
    thread.postMessage({ code, kits: kits.map(({ at, blank, nums, fields, steps, thick }) => ({ at, blank, nums, fields, steps, thick })) });
  }

  const clothes = { mesh: drapes[0].mesh, meshes, outer: drapes.map(d => d.mesh), first: outfit.draws, drawn: outfit.draws[0], over: outfit.draws[1], robed: kits.length > 1, pressed: outfit.pressed[1], wornOver: () => { for (const m of meshes) folds(m.material); }, giveBack, get used(){ return asked; }, get ms(){ return ms; }, get takes(){ return takes; }, get busy(){ return busy; }, get ready(){ return ready; },
    /* he stands still for a picture, or was put somewhere by hand: dressed anew */
    again(moments = CLOTH.rest){ how = 'fresh'; still_ = moments; },
    /* dt on. where(turns, places, base): fills in his joints in the program's axes, metres from base (man.js); scale: metres to a world unit; floor: a height in the world; hilts: how far one hangs on his belt, left and right (belt.js); rush: how fast the world runs back past him (along -z) while he stays where he is; turned: all of it is seen in a mirror (man.js) */
    tick(dt, floor, scale, where, hilts, rush = 0, turned = false){
      if (over || !(dt > 0)) return; asked = performance.now(); owed += dt;
      for (const c of threads) if (c !== clothes && asked - c.used > CLOTH.spare * 1000) c.giveBack();
      if (!thread && !own && !ready){ if (!threads.has(clothes)) start(); return; }
      if (!ready || busy) return;
      const easy = own || light(), wait = Math.max(CLOTH.often, Math.min(CLOTH.rare, takes / 1000 / (easy ? CLOTH.light.share : CLOTH.share))); if (!how && asked - began < wait * 1000 - 2) return; began = asked;
      const turns = new Float32Array(nj * 4), places = new Float32Array(nj * 3), since = owed, long = Math.min(CLOTH.slow, Math.max(CLOTH.quick, since)); owed = 0; where(turns, places, base);
      _v.fromArray(places); _q.set(turns[1], turns[2], turns[3], turns[0]); if (!how && (_v.distanceTo(hips) > Math.max(CLOTH.leap[0], CLOTH.leap[1] * Math.min(since, CLOTH.leap[2])) || _q.angleTo(turn) > CLOTH.round)){ how = 'carry'; still_ = 4; }
      let shift = null; if (how || Math.hypot(_v.x, _v.y) > CLOTH.far || Math.abs(_v.z) > CLOTH.far){ const x = Math.round(_v.x), y = Math.round(_v.y), z = Math.round(_v.z); base.x += x; base.y += y; base.z += z; for (let i = 0; i < nj; i++){ places[i*3] -= x; places[i*3+1] -= y; places[i*3+2] -= z; } _v.fromArray(places); if (!how) shift = [-x, -y, -z]; }
      hips.copy(_v); turn.copy(_q);
      const mirror = turned ? -1 : 1; windAt(mirror * (base.x + _v.x) / scale, (base.z + _v.z) / scale, -(base.y + _v.y) / scale, wind);
      if (rush) wind[2] -= rush * (0.6 + 0.4 * breath(base.x, base.y));
      const m = { turns, places, dt: long, steps: Math.max(2, Math.round(long * 60 * steps * (own || easy && (kits.length < 2 || takes > CLOTH.light.full) ? CLOTH.light.steps : 1))), wind: [mirror * wind[0] * scale, -wind[2] * scale, wind[1] * scale], ground: floor > -1e4 ? [1, floor * scale - base.z] : [0, 0], hilts: [...hilts], shift, how, since, still: still_, room: room || new ArrayBuffer(size) }; room = null; how = null;
      if (own){ const t = performance.now(); moment(own, m, m.room); took(performance.now() - t); hang(m.room); } else { busy = true; thread.postMessage(m, [m.room, turns.buffer, places.buffer]); }
    },
  };
  return clothes;
}
