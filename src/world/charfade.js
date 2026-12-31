// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHARACTER SEE-THROUGH — a squadmate, a foe, a boss, a co-op partner or the story's voice on set standing between the lens and the hero (or
// right up against the lens) turns see-through, whole and in its own shape, the way props do (world/camblock.js).
// The Jedi does the same in reverse: squared up with one foe hidden behind their own back, the hero thins out (never the
// blade) while that foe winds up and strikes, so the attack can be read, and is solid again after (CHAR_SEE.hero).
// Props bake an id into their vertices; characters are live groups that share materials across a crowd, so a unit
// that starts blocking gets its OWN clone of each material, drawn semi-transparent as ONE smooth body (THE LAY, below), and
// gets its real materials back once it eases solid again. Anything the game changes on the real materials while the
// clone shows (a hit flash, an elite tint, a windup glow) is copied across every frame, so nothing is lost or stale.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { shared, G, enemies, player, isGunner, bossUp } from '../state.js';
import { allies } from '../allies/squad.js';
import { partnerPuppet } from '../net/partner.js';
import { onSetGroups } from '../game/onset.js';
import { liveInWay, liveProps } from './camblock.js';

export const CHAR_SEE = {
  amt: 0.58,      // how much of a fully faded character is gone (0 solid, 1 invisible)
  glare: 1.0,     // the brightest anything behind a see-through body may shine through it (1: white)
  radius: 0.6,    // a body's reach round its centre line, metres (a boss: bossRadius)
  bossRadius: 1.3,
  height: 2.0,    // a body's height (a boss: bossHeight)
  bossHeight: 3.4,
  spare: 0.9,     // a body this close to the hero along the sight line (or past them) never fades: it is beside them, not in the way
  nearLens: 1.4,  // a body this close to the lens fades whatever the line
  easeIn: 9, easeOut: 5,
  // THE HERO over their own duel: amt = how much of them is gone (they stay clearly there); a foe within `reach` m of the hero whose chest sits
  // within `core` m of the line the hero's body blocks shows through in full, easing off by `edge`. over: how high up the hero the look at that chest passes: in full
  // below the first height, not at all above the second (the foe shows over their head)
  hero: { amt: 0.4, reach: 5, core: 0.3, edge: 0.6, over: [2.1, 2.7] },
};

const live = new Map();   // group → { see: uniform {value}, pairs: [[mesh, real, clone, last look, its own renderOrder]], edge: [[mesh, renderOrder]], lay, v }
// A unit's clones are kept once made (not disposed when it eases solid): disposing the last material on a program
// deletes that program, so the next unit to step in the way compiled it again, a hitch every time. Kept per group (a
// WeakMap, so a cleared unit's clones go with it), the next fade reuses them and costs nothing.
const kept = new WeakMap();   // group → Map(real material → clone)

/* THE LAY — a see-through body made of forty overlapping parts would show its own arms, belt and far side through its chest.
   So each one is drawn in two goes, after everything else in the world that is see-through: first all of its parts into the
   depth buffer alone (the lay: one empty mesh whose turn comes just ahead of theirs), then the parts themselves, of which only
   the nearest at each pixel now passes, blended once over what stands behind. Both goes use the very same material, so their
   depths match to the bit. The lay also holds down whatever is glaring behind the body (`glare`): a foe flashing white from a
   hit is many times brighter than white, and a share of that would still drown the hero's head and chest. Several faded bodies go one after the other, the furthest first. `ORDER` is past every effect in the
   world (rings, trails, haze: 6 at most) and under the marks over heads (996 up). What stays solid (a blade) has its glow
   drawn after the body, so it isn't dulled by it */
const ORDER = 40, STEP = 3;
const lays = [];   // lay meshes standing by
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
const inWorld = (o, top) => { for (; o; o = o.parent){ if (!o.visible) return false; if (o === top) return true; } return false; };
// the same material for the lay's go: a view of it (as engine/renderer.js variantView), so the program is shared, that only holds down what is there already
const layViews = new WeakMap();
let layId = 2e9;   // (clear of three's own ids and of variantView's)
function layOf(clone){
  let v = layViews.get(clone);
  if (!v){
    v = Object.create(clone);
    Object.defineProperty(v, 'id', { value: layId++ });
    v._listeners = {}; v.isLay = true;
    v.blending = THREE.CustomBlending; v.blendEquation = v.blendEquationAlpha = THREE.MinEquation; v.blendSrc = v.blendDst = THREE.OneFactor;
    layViews.set(clone, v);
  }
  return v;
}
function makeLay(){
  const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, colorWrite: false }));
  m.frustumCulled = false; m.userData.noAO = m.userData.noBake = m.userData.passThrough = true; m.raycast = () => {}; m.name = 'see-through lay';
  m.onBeforeRender = (r, sc, cam) => {
    const rec = m.userData.rec;
    if (!rec) return;
    _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const p of rec.pairs){
      const o = p[0], clone = p[2];
      if (!clone.userData.lays || o.material !== clone || !clone.visible || !o.layers.test(cam.layers) || !inWorld(o, rec.group)) continue;
      if (o.frustumCulled && !_fr.intersectsObject(o)) continue;   // (three skips it too, and hasn't readied its buffers)
      o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld);
      o.normalMatrix.getNormalMatrix(o.modelViewMatrix);
      r.renderBufferDirect(cam, sc, o.geometry, layOf(clone), o, null);
    }
  };
  return m;
}
const _far = [];
function orderLive(){
  _far.length = 0;
  for (const rec of live.values()){ rec.far = rec.group.position.distanceToSquared(camera.position); _far.push(rec); }
  _far.sort((a, b) => b.far - a.far);
  for (let i = 0; i < _far.length; i++){
    const rec = _far[i], at = ORDER + Math.min(i, 250) * STEP;
    if (rec.at === at) continue;
    rec.at = at; rec.lay.renderOrder = at;
    for (const p of rec.pairs) p[0].renderOrder = at + (p[2].userData.lays ? 1 : 2);
    for (const e of rec.edge) e[0].renderOrder = at + 2;
  }
}

/* a semi-transparent clone of one material, its fade driven by the unit's own uniform. What was solid still writes depth and
   takes part in the lay; a glow or a thin shadow just gives up its share */
const LAY_ON = { value: 1 }, LAY_OFF = { value: 0 }, GLARE = { value: CHAR_SEE.glare };
function seeClone(src, uni){
  const m = src.clone();
  const solid = !src.transparent && src.depthWrite;
  const prev = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.onBeforeCompile = function(sh, r){   // (`this`: the material itself, or the lay's view of it)
    prev.call(src, sh, r);
    sh.uniforms.uCharSee = uni; sh.uniforms.uLay = this && this.isLay ? LAY_ON : LAY_OFF; sh.uniforms.uGlare = uni.glare || GLARE;
    const f = sh.fragmentShader, end = f.lastIndexOf('}');
    sh.fragmentShader = 'uniform float uCharSee, uLay, uGlare;\n' + f.slice(0, end) + (solid ? '  gl_FragColor.a = 1.0 - uCharSee;\n  if (uLay > 0.5) gl_FragColor = vec4(vec3(uGlare), 1.0);\n' : '  gl_FragColor.a *= 1.0 - uCharSee;\n') + f.slice(end);
  };
  m.customProgramCacheKey = () => key + '|charsee' + (solid ? 's' : '');
  m.transparent = true;
  m.forceSinglePass = true;   // (a two-sided cloth in one go: the lay has already picked the side that shows)
  m.userData = { ...m.userData, lays: solid };
  return m;
}

// every node of a unit, but nothing under the ones in `skip`
function walk(o, skip, f){
  if (skip && skip.includes(o)) return;
  f(o);
  for (const c of o.children) walk(c, skip, f);
}
function swapIn(group, skip){
  let cache = kept.get(group);
  // (glare first, on purpose: the browser shapes every record of two fields that begins with `value` like the step of a loop, { value, done },
  // and the first change to such a value threw away all quick code with a loop over a list in it, some 160 functions in the middle of a fight)
  if (!cache){ cache = { see: { glare: { value: 1e3 }, value: 0 }, clones: new Map() }; kept.set(group, cache); }
  const see = cache.see, pairs = [];
  see.value = 0;
  walk(group, skip, o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || o.userData.ownLight) return;
    if (o.material.depthTest === false) return;   // overlays drawn over everything (health and guard bars) stay crisp
    const real = o.material;
    let clone = cache.clones.get(real);
    if (!clone){ clone = seeClone(real, see); cache.clones.set(real, clone); }
    else copyLook(real, clone);   // the real one may have changed (a tint, a flash) since this clone last showed
    o.material = clone;
    pairs.push([o, real, clone, snap(real), o.renderOrder]);
  });
  const edge = [];   // the glow of what stays solid
  for (const s of skip || []) s.traverse(o => { if (o.isMesh && o.material && o.material.transparent && o.material.depthTest !== false) edge.push([o, o.renderOrder]); });
  const lay = lays.pop() || makeLay(), rec = { group, see, pairs, edge, lay, v: 0, at: -1, far: 0 };
  lay.userData.rec = rec; scene.add(lay);
  live.set(group, rec);
  return rec;
}

function swapOut(group, rec){
  for (const p of rec.pairs){
    const [o, real, clone, last] = p;
    if (!same(snap(clone), last)) copyLook(clone, real);   // something wrote through the mesh while it was faded: keep it
    if (o.material === clone) o.material = real;
    o.renderOrder = p[4];
  }
  for (const e of rec.edge) e[0].renderOrder = e[1];
  rec.see.value = 0;
  rec.lay.userData.rec = null; scene.remove(rec.lay); lays.push(rec.lay);
  live.delete(group);
}

/* The game writes to these materials two ways: through a reference it kept to the real one (hit flashes, elite tints,
   windup glows) or through mesh.material, which is the clone while it shows (guard arcs, tells, a pulsing core). So
   each frame, whichever side changed since the last look is copied to the other. */
const snap = m => [m.color ? m.color.getHex() : 0, m.emissive ? m.emissive.getHex() : 0, m.emissiveIntensity || 0, m.opacity, m.visible];
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[4] === b[4];
function copyLook(from, to){
  if (from.color && to.color) to.color.copy(from.color);
  if (from.emissive && to.emissive) to.emissive.copy(from.emissive);
  if (from.emissiveIntensity != null) to.emissiveIntensity = from.emissiveIntensity;
  to.opacity = from.opacity; to.visible = from.visible;
}
function mirror(rec){
  for (const p of rec.pairs){
    const real = p[1], clone = p[2], r = snap(real);
    if (!same(r, p[3])){ copyLook(real, clone); p[3] = r; }
    else { const c = snap(clone); if (!same(c, p[3])){ copyLook(clone, real); p[3] = c; } }
  }
}

const _h = new THREE.Vector3();
/* how much this body is in the way: 1 when it cuts the sight line from the lens to the hero's chest, else 0 */
function blocking(cam, hx, hy, hz, len, pos, r, hgt){
  const cx = pos.x, cz = pos.z;
  if (Math.hypot(cx - cam.x, pos.y + hgt * 0.5 - cam.y, cz - cam.z) < CHAR_SEE.nearLens) return 1;
  // along the line (in the ground plane), then how far off it, and whether the line passes at the body's height
  const dx = hx - cam.x, dz = hz - cam.z, flat = Math.hypot(dx, dz) || 1e-4;
  const t = ((cx - cam.x) * dx + (cz - cam.z) * dz) / (flat * flat);
  if (t <= 0 || t * len > len - CHAR_SEE.spare) return 0;
  const px = cam.x + dx * t, pz = cam.z + dz * t;
  if (Math.hypot(cx - px, cz - pz) > r) return 0;
  const ly = cam.y + (hy - cam.y) * t;
  return ly > pos.y - 0.2 && ly < pos.y + hgt ? 1 : 0;
}

const seen = new Set();
function want(group, target, dt, amt = CHAR_SEE.amt, skip){
  if (!group) return;
  seen.add(group);
  let rec = live.get(group);
  if (!rec){ if (target === 0) return; rec = swapIn(group, skip); }
  const k = Math.min(1, dt * (target > rec.v ? CHAR_SEE.easeIn : CHAR_SEE.easeOut));
  rec.v += (target - rec.v) * k;
  if (target === 0 && rec.v < 0.02){ swapOut(group, rec); return; }
  rec.see.value = rec.v * amt; rec.see.glare.value = CHAR_SEE.glare / Math.max(0.01, rec.v * rec.v);   // (comes in with the fade)
  mirror(rec);
}

// what stays solid while the hero thins: the blades (in hand, thrown or on the belt)
const heroSkip = () => [player.saberHand, player.offSaber && player.offSaber.node].filter(Boolean);
// is the foe standing at q (its live position) winding up or striking?
function attacking(q){
  const b = bossUp(), f = b && b.group && b.group.position === q ? b : enemies.find(e => e.group && e.group.position === q);
  return !!f && (f.state === 'windup' || f.state === 'strike');
}
/* how much the Jedi's own body hides the foe they are duelling (q: its feet), 0-1 */
function heroHides(cam, px, py, pz, q){
  const H = CHAR_SEE.hero;
  if (!q || !attacking(q) || isGunner() || Math.hypot(q.x - px, q.z - pz) > H.reach) return 0;
  const dx = q.x - cam.x, dz = q.z - cam.z, fl = dx * dx + dz * dz || 1e-4;
  const t = ((px - cam.x) * dx + (pz - cam.z) * dz) / fl;
  if (t <= 0 || t >= 1) return 0;   // the foe isn't beyond the hero
  const off = Math.hypot(px - cam.x - dx * t, pz - cam.z - dz * t);
  const ly = cam.y + ((q.y || 0) + 1.2 - cam.y) * t - py;   // how high up the hero the look at the foe's chest passes
  if (ly < -0.2) return 0;
  const c = v => Math.max(0, Math.min(1, v));
  return c((H.edge - off) / (H.edge - H.core)) * c((H.over[1] - ly) / (H.over[1] - H.over[0]));
}

/* per frame, after the camera has settled: cam = the lens, (px, py, pz) the hero's feet, foe = the feet of the one
   they are duelling (engine/camera.js duelFoe), if any. Off (a cutscene, a pause, the
   menus) everything eases back to solid */
export function updateCharFade(cam, px, py, pz, dt, on = true, foe = null){
  seen.clear();
  want(player.group, on ? heroHides(cam, px, py, pz, foe) : 0, dt, CHAR_SEE.hero.amt, heroSkip());
  const hx = px, hy = py + 1.1, hz = pz;
  const len = Math.hypot(hx - cam.x, hy - cam.y, hz - cam.z);
  const test = (g, r, h) => on && g && g.visible && g.parent ? blocking(cam, hx, hy, hz, len, g.position, r, h) : 0;
  for (const e of enemies) if (e.group) want(e.group, test(e.group, CHAR_SEE.radius * (e.group.scale.x || 1), CHAR_SEE.height * (e.group.scale.y || 1)), dt);
  for (const a of allies) if (a.group) want(a.group, on && (shared.opening.on || shared.opening.shot) && shared.opening.clears(a.group.position) ? 1 / CHAR_SEE.amt : test(a.group, CHAR_SEE.radius, CHAR_SEE.height), dt);   // (gone altogether from a place's first picture: game/first-picture.js)
  const b = shared.boss;
  if (b && b.group) want(b.group, test(b.group, CHAR_SEE.bossRadius, CHAR_SEE.bossHeight), dt);
  for (let s = 0; s < 4; s++){ const P = partnerPuppet(s); if (P && P.group) want(P.group, test(P.group, CHAR_SEE.radius, CHAR_SEE.height), dt); }
  for (const g of onSetGroups()) want(g, test(g, CHAR_SEE.radius * (g.scale.x || 1), CHAR_SEE.height * (g.scale.y || 1)), dt);   // the story's voice, hanging back (game/onset.js)
  for (const b of liveInWay(cam, hx, hy, hz)) want(b.g, on ? b.way : 0, dt, 1, b.keep);   // a parked ship, a blast door: not a prop, so it goes this way (world/camblock.js)
  // a body that left the fight (killed and cleared, sent back, a new run) gets its real materials back at once
  for (const [g, rec] of live) if (!seen.has(g)) swapOut(g, rec);
  orderLive();
}

/* the shader warm-up (engine/prewarm.js): a specimen wears its see-through clones for good, so their program is built
   with the rest before a fight, not the first time a squadmate or a foe steps in front of the lens */
export function seeThroughSpecimen(group){
  group.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || o.material.depthTest === false) return;
    o.material = seeClone(o.material, { value: 0.5 });
  });
  return group;
}

/* the same warm-up for the hero as they are dressed now, and for this place's parked ships and blast doors: one hidden mesh
   per new surface they'd wear thinned out */
const heroWarm = new Set();
export function seeSpecimens(){
  const out = [];
  if (!isGunner() && player.group) specimensOf(player.group, heroSkip(), out);
  for (const b of liveProps()) specimensOf(b.g, b.keep, out);
  return out;
}
function specimensOf(group, skip, out){
  walk(group, skip, o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || o.material.depthTest === false) return;
    const m = seeClone(o.material, { value: 0.5 });
    const key = [m.type, m.customProgramCacheKey(), !!o.isSkinnedMesh, m.vertexColors, !!m.map, !!m.normalMap, m.side, m.transparent].join('|');
    if (heroWarm.has(key)){ m.dispose(); return; }
    heroWarm.add(key);
    const s = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, m) : new THREE.Mesh(o.geometry, m);
    if (o.isSkinnedMesh) s.bind(o.skeleton, o.bindMatrix);
    out.push(s);
  });
}

export const charFadeState = () => [...live.values()].map(r => +r.v.toFixed(2));
