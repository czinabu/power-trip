// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// First-use hitch killer: everything a fight needs is built or compiled before the fight, not on its first use.

import * as THREE from 'three';
import { scene, compileLive } from './renderer.js';
import { arenaBuilt } from '../world/arena.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { SQUAD } from '../data/allies.js';
import { NAMED_LOOKS } from '../data/named-looks.js';
import { buildEnemyMesh, variantsOf, facesOf, sideLooks } from '../enemies/mesh.js';
import { buildCivilian, CIV_PREWARM } from '../enemies/civilian.js';
import { lookPool } from '../data/foe-looks.js';
import { MAGISTRATE, MARSHAL_BOSS } from '../data/bosses.js';
import { CAST_IDS } from '../data/saber-cast.js';
import { inkProbe } from '../fx/ink.js';
import { particleMesh } from '../fx/particles.js';
import { ensureBossLight } from '../boss/light.js';
import { ensureWardFx } from '../player/jedi/ward.js';
import { grandProbes } from '../fx/force-grand.js';
import { billowMesh } from '../fx/billows.js';
import { airMesh, trailMesh } from '../fx/airflow.js';
import { ensureJudgeLines } from '../player/jedi/judgement-fx.js';
import { shared, G } from '../state.js';
import { holdLightCount } from '../fx/lights.js';
import { seeThroughSpecimen, seeSpecimens } from '../world/charfade.js';
import { BladeGlowMaterial } from '../fx/blade-glow.js';
import { glowTrailMat, darkTrailMat } from '../fx/trail.js';
import { makeStyle, MATERIALS } from '../player/model/styles.js';
import { markedSurfaces } from '../enemies/figure-marks.js';
import { withSword, foeLook, dressType, dressedTypes, lookHooks } from '../enemies/look.js';
import { ensureStones } from '../game/routes/forcepath.js';
import { ensurePosts } from '../game/routes/posts.js';
import { findMaterials } from '../world/find-props.js';
import { woundLooks } from '../enemies/scars.js';
import { readyHair } from '../enemies/loosehair.js';
import { softGlow } from '../fx/gather-fx.js';
import { beaconRing, beaconLight } from '../fx/beacon.js';
import { rehearse } from './rehearse.js';
import { through } from './slowly.js';
import { qualityLevel } from './quality.js';
import { readySend, sendSlowly, shapesOf } from './send.js';

/* ---------- 1. SHADERS ----------
   three.js builds a shader program the first time a material variant is drawn, and again for every material when the
   scene's light count changes. renderer.compile only sees VISIBLE objects, so a few hidden "specimens" (one per
   material variant the fight spawns later) are shown for the compile, then hidden again. Runs after every arena
   build, so each mode (campaign, missions, training, sandbox, survival, battle maps) gets it; programs are cached,
   so repeat builds only pay for what's new. */
const basic = o => new THREE.MeshBasicMaterial(o);
const GEO = new THREE.BoxGeometry(0.01, 0.01, 0.01);
const specimens = [];
function specimen(obj){ obj.visible = false; obj.frustumCulled = false; scene.add(obj); specimens.push(obj); return obj; }
function buildSpecimens(){
  const mats = [
    basic({}),                                                                                       // plain (thrown blade, bolts, markers)
    basic({ toneMapped: false }),                                                                   // bolts, grenades: bloom-hot colours
    basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),   // rings, glows
    basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),   // the Mando's deflector disc
    basic({ transparent: true, depthWrite: false, side: THREE.BackSide, toneMapped: false }),       // bolt ink outlines
    basic({ transparent: true, depthTest: false, toneMapped: false }),                              // squad tags
    basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),            // the mark that warns of a blow, and most flat signs
    basic({ side: THREE.DoubleSide, fog: false }),                                                  // the solid ones
    new THREE.MeshStandardMaterial({ color: 0xb8c2cc, metalness: 0.6, roughness: 0.4 }),            // rockets, birds, thermal detonators
    new BladeGlowMaterial({ opacity: 0.5 }),                                                         // every lightsaber's glow (fx/blade-glow.js)
  ];
  for (const m of mats) specimen(new THREE.Mesh(GEO, m));
  specimen(softGlow());   // (a sprite: the glow of a gathering Force power, names, sparks)
  specimen(beaconRing(1, 0xffffff)); specimen(beaconLight(0xffffff));   // an objective's beacon
  // the saber streaks (fx/trail.js): vertex-coloured, and see-through on both sides, so each draws as two programs (back
  // faces, then front). They used to build on the first fast swing of a session, a hitch mid-fight
  const cgeo = GEO.clone().setAttribute('color', new THREE.BufferAttribute(new Float32Array(GEO.attributes.position.count * 4), 4));   // RGBA, as the ribbon's
  const rgb = GEO.clone().setAttribute('color', new THREE.BufferAttribute(new Float32Array(GEO.attributes.position.count * 3), 3));   // (colours with no alpha: another program)
  for (const m of woundLooks()) for (const o of [new THREE.Mesh(rgb, m), seeThroughSpecimen(new THREE.Mesh(rgb, m))]) specimen(o);   // (the face of a saber's cut: enemies/scars.js)
  for (const m of [glowTrailMat, darkTrailMat]) specimen(new THREE.Mesh(cgeo, m));
  specimen(new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)),
                          new THREE.LineBasicMaterial({ color: 0xbfe8ff })));   // grapple and Darksaber lines
  { const b = buildEnemyMesh({ ...ENEMY_TYPES[MARSHAL_BOSS.type], ...MARSHAL_BOSS.dress }).userData.capes.cloth[0].mesh; specimen(seeThroughSpecimen(b.clone())); specimen(b); }   // a boss's real cape, solid and see-through
  specimen(buildEnemyMesh(ENEMY_TYPES.grunt));   // the skinned, outlined trooper material every foe and squadmate shares
  // the same dithered see-through, as a squadmate or a foe in front of the lens wears it (world/charfade.js): the trooper
  // build, a heavy and a saber wielder (their faces, robes and blades), so none builds its program mid-fight
  for (const t of ['grunt', 'brute', 'acolyte']) if (ENEMY_TYPES[t]) specimen(seeThroughSpecimen(buildEnemyMesh(ENEMY_TYPES[t])));
  // the cast's armour, cloth and skin programs, skinned AND plain: a cut-off limb (enemies/scars.js makePiece) redraws a
  // unit's materials on an unskinned copy of its gear, and a unit type the warm-up's builds above don't include can wear
  // a kind of surface they don't. Those programs used to build mid-fight, on the first dismemberment or the first such
  // foe of a session. One specimen of each surface program (they're shared by kind: styles.js inkSurface), both ways
  for (const m of findMaterials()) specimen(new THREE.Mesh(GEO, m));   // (what stands at a find on the maps, drawn as one)
  const byKey = new Map(), take = m => { if (m && (!m.transparent || m.isMeshToonMaterial) && m.customProgramCacheKey){ const k = m.type + m.transparent + m.customProgramCacheKey(); if (!byKey.has(k)) byKey.set(k, m); } };
  const S = makeStyle('ink');
  for (const key of Object.keys(MATERIALS)){ try { take(S.mat(key)); } catch(e){} }
  take(S.mat('npc:stubble', { c: 0x2a2018, r: 0.9, o: 0.45 }));   // (light stubble is see-through: enemies/kit.js)
  for (const t of ['grunt', 'brute', 'acolyte']) if (ENEMY_TYPES[t]) buildEnemyMesh(ENEMY_TYPES[t]).traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) take(m); });
  const sgeo = GEO.clone();
  const nv = sgeo.attributes.position.count;
  sgeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(nv * 4), 4));
  sgeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(nv * 4).fill(0.25), 4));
  for (const m of markedSurfaces()) take(m);   // (the figures some foes are drawn as, with the fight's marks on them)
  for (const m of byKey.values()){
    specimen(new THREE.Mesh(GEO, m));
    const sk = new THREE.SkinnedMesh(sgeo, m), bone = new THREE.Bone();
    sk.add(bone); sk.bind(new THREE.Skeleton([bone]));
    specimen(sk);
    if (m.transparent){ const see = new THREE.SkinnedMesh(sgeo, m); see.bind(sk.skeleton); specimen(seeThroughSpecimen(see)); }   // (stubble, on a face in front of the lens)
  }
}
const lazy = [];   // objects that other modules build on first use: shown for the compile, then put back
function showLazy(){
  ensureBossLight(); ensureJudgeLines();
  lazy.length = 0;
  for (const o of [inkProbe, particleMesh, shared.bossLight, ensureWardFx().mesh, ...grandProbes(), billowMesh, airMesh, trailMesh, ...ensureStones(), ...ensurePosts()]) if (o) lazy.push([o, o.visible]);
}
let built = false;
export function prewarmShaders(){
  if (!built){ built = true; readySend(); buildSpecimens(); }
  try { seeSpecimens().forEach(specimen); } catch(e){}   // the Jedi's own see-through, as they are dressed for this fight, and a parked ship's
  showLazy();
  for (const [o] of lazy) o.visible = true;
  for (const o of specimens) o.visible = true;
  // the boss's lights, the darksaber's, a partner's saber: while any are in, as many pooled flash lights stand down, so
  // the light count (part of every program) stays the one compiled here (fx/lights.js)
  holdLightCount();
  try { compileLive(); } catch(e){}
  for (const o of specimens) o.visible = false;
  for (const [o, v] of lazy) o.visible = v;
}
arenaBuilt.push(prewarmShaders);

/* ---------- 2. MODELS ----------
   A model is built (lofted, merged, skinned) the first time its type spawns, at 15-40 ms a model. Do them all up
   front instead: one per idle slice while the menus are up, never during play (a slice that overruns its frame is a
   hitch), and whatever is still left when an arena is built gets built right there, under the load, so no spawn mid-
   fight pays for it. */
const jobs = [], made = new Map();   // made: a type, or a side's uniform -> the shapes of all its looks, until they are on the card (3, below)
const keep = (who, make) => () => { const g = make(); if (!made.has(who)) made.set(who, new Set()); shapesOf(g, made.get(who)); return g; };
for (const [name, t] of [...Object.entries(ENEMY_TYPES), ['brute', withSword(ENEMY_TYPES.brute)]]){   // (and the brute's other weapon)
  const pool = lookPool(t.model);
  if (pool) pool.forEach((_, lookIndex) => jobs.push(keep(name, () => buildEnemyMesh(t, { lookIndex }))));   // every look in its pool (data/foe-looks.js)
  else for (const variant of variantsOf(t)) for (const face of facesOf(t, variant)) jobs.push(keep(name, () => buildEnemyMesh(t, { variant, face })));   // every marking and face
}
for (const [foe, name] of [['officer', 'THE MARSHAL'], ['officer', 'CAPTAIN VORN'], ['duelist', 'THE CHALLENGER'], ['lancer', 'THE JET ACE'], ['duelist', 'THE CLAN CHAMPION'], ['duelist', 'THE IRON WARDEN'], ['lancer', 'THE BUYER']])
  jobs.push(() => buildEnemyMesh({ ...ENEMY_TYPES[foe], ...NAMED_LOOKS[name] }));   // the named foes who are somebody (data/named-looks.js)
for (const roster of Object.values(SQUAD.roster)) for (const d of roster) jobs.push(() => buildEnemyMesh({ model: d.model, color: d.color, eye: d.eye, cloth: d.cloth, scale: d.scale || 1, ranged: true, door: d.door }));
for (const look of CAST_IDS) jobs.push(() => buildEnemyMesh(ENEMY_TYPES.acolyte, { look }));   // the saber cast's named faces (data/saber-cast.js)
jobs.push(() => buildEnemyMesh({ ...ENEMY_TYPES[MAGISTRATE.type], ...MAGISTRATE.dress }));
jobs.push(() => buildEnemyMesh({ ...ENEMY_TYPES[MARSHAL_BOSS.type], ...MARSHAL_BOSS.dress }));   // the Marshal as the trooper's final boss   // the Iron Magistrate in his own model (Darth Vexis is a cast look above: data/saber-cast.js)
for (const [kind, i] of CIV_PREWARM) jobs.push(keep('people', () => buildCivilian(kind, i)));   // the people a mission saves (enemies/civilian.js)
const run = job => { try { const g = job(); if (g && g.userData.loose) readyHair(g.userData); } catch(e){} };   // (and the surface its long hair lies on)
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 60);
function next(){
  if (!jobs.length) return;
  if (G.mode === 'play' && !G.paused){ setTimeout(next, 500); return; }   // in a fight: wait for a menu, a pause or the next load
  run(jobs.shift());
  idle(next);
}
idle(next);
// (first in line, ahead of the shader warm-up above). Not for a hub (the temple, a ship, the citadel): nothing there is
// fought, and a player straight off the title screen paid seconds of foe models on a phone to walk into a peaceful hall;
// the first fight's load builds whatever is still left (nor for a place the story only plays a scene in: game/homecoming.js)
arenaBuilt.unshift(() => { if (G.hub || (shared.arenaLevel || {}).story) return; while (jobs.length) run(jobs.shift()); warmSide(); warmSide((shared.arenaLevel || {}).also); sendLooks(); try { rehearse(); } catch(e){} });   // (also: a mission whose foes change sides part-way)

/* THE SIDE THIS LEVEL SENDS (data/factions.js, enemies/look.js): its troops in every look they can wear, built with the
   level instead of the first time each walks in. A side is built once, and only when a level is about to use it */
const warmed = new Set();
lookHooks.warm = () => { warmSide(); sendLooks(); };
function warmSide(look = foeLook()){
  if (!look || warmed.has(look)) return;
  warmed.add(look);
  for (const t of dressedTypes(look).flatMap(n => n === 'brute' ? [dressType(n, look), withSword(dressType(n, look))] : [dressType(n, look)])){
    const pool = lookPool(t.model);
    if (pool) for (let i = 0; i < sideLooks(t, pool.length); i++) run(keep(look, () => buildEnemyMesh(t, { lookIndex: i })));
    else for (const variant of variantsOf(t)) for (const face of facesOf(t, variant)) run(keep(look, () => buildEnemyMesh(t, { variant, face })));
  }
}

/* ---------- 3. ON THE GRAPHICS CARD ----------
   A shape goes to the card the first time it is drawn (engine/send.js). A look is 1 to 2 MB in some 40 lists, and a wave brings
   several new ones in one frame. So those this level can send go over with it, each once a session. Not on Low quality: they are
   some 100 MB of the card's memory. (What stands in a new place goes just before its first picture: engine/send.js) */
function sendLooks(){
  if (qualityLevel() === 'low') return;
  const side = foeLook(), dressed = new Set(dressedTypes(side));
  for (const who of [side, (shared.arenaLevel || {}).also, ...Object.keys(ENEMY_TYPES).filter(n => !dressed.has(n)), G.mission && !G.zone && 'people'])
    if (made.has(who)){ through(sendSlowly(made.get(who))); made.delete(who); }
}
