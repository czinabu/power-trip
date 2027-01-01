// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CAST ON SET: the story's people as figures a cutscene can stand on the field (game/cutscene.js), built from
// data/cast.js. A Jedi, a Mandalorian or anyone in plain clothes is a hero-model figure (player/model: a face that blinks
// and talks, robes and capes on the cloth sim); a trooper or a droid is a trooper-model figure (enemies/mesh.js); a
// warlord is the boss's own model. Any of them can stand in as a HOLOGRAM instead (someone on a call): flickering blue,
// scan lines rolling up it, a projector disc at its feet.
//
// A figure idles while it waits: it breathes, shifts its weight, turns to whoever it is listening to, and while its line
// is up it talks with its hands (and its jaw, if it has a face). It knows nothing about shots or lines: the cutscene
// sets `talk` and `look` on it each frame and calls stepFigure.

import { idleFigure } from './cast-idle.js';
import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { CAST } from '../data/cast.js';
// the cast's own base look: a field-worn Mando in the Hunter helmet (the player's starting basics differ: data/customize.js)
const CAST_BASE = { jedi: { wear: 'field' }, mando: { helmet: 'tvisor', wear: 'field' }, trooper: { wear: 'field', legion: 'blue' } };
import { modelSlowly } from '../player/model/index.js';
import { through } from '../engine/slowly.js';
import { MIRROR } from '../player/model/rig.js';
import { ON_BELT } from '../player/model/weapons.js';
import { stepCloth, settleCloth } from '../player/model/cloth.js';
import { blink, express, gripHands } from '../player/model/life.js';
import { stepActing, actOff, actOn } from '../player/anim/acting.js';
import { lookOf, disposeTree } from '../player/mesh.js';
import { mergeLook } from '../player/model/appearance.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { buildBoss } from '../boss/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { groundAt } from '../world/collision.js';
import { allies } from '../allies/squad.js';
import { inKit } from '../allies/kit.js';
import { meetAlly } from './codex.js';
import { wearMask } from './cast-mask.js';
import { bodied } from './cast-bodies.js';
import { HOLO, holoMaterial } from '../fx/holo.js';

export const castOf = (name) => CAST[name] || null;
// how much ground someone on set takes up, from their middle (m), with whatever they hold out (data/cast.js `room`)
export const girthOf = (name) => { const d = castOf(name); return (d && d.room) || 0.6 * Math.max(1, (d && d.scale) || 1); };

const helmeted = (def) => def.as === 'trooper' || def.as === 'mando' && !def.bare;

/* ---------- the hologram (its skin: fx/holo.js) ---------- */
function holoify(F){
  const time = { value: 0 }, mats = [], old = [], ink = holoMaterial(0, time, THREE.BackSide);
  F.g.traverse(o => {
    if (!o.isMesh) return;
    const was = Array.isArray(o.material) ? o.material[0] : o.material, c = was.color;
    old.push(o.material); o.castShadow = false;
    if (was.side === THREE.BackSide){ o.material = ink; o.renderOrder = 1; return; }   // (the ink round each part: after them all, so it stays a line)
    if (was.transparent){ o.visible = false; return; }   // (a thruster's glow, a light on the visor)
    const k = Math.round(Math.sqrt(c ? 0.21 * c.r + 0.72 * c.g + 0.07 * c.b : 1) * (HOLO.shades - 1));
    o.material = mats[k] || (mats[k] = holoMaterial(k / (HOLO.shades - 1), time));
  });
  F.holo = { mats: [ink, ...mats.filter(Boolean)], time, old, glitch: 0, t: Math.random() * 10 };
  // the projector at its feet: a lit disc, and a faint beam up through the figure that thins out as it climbs
  const base = new THREE.Group(), beam = new THREE.CylinderGeometry(0.5, 0.55, 2.3, 24, 1, true).translate(0, 1.15, 0), P = beam.attributes.position;
  beam.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).map((_, i) => P.getY(Math.floor(i / 3)) > 1 ? 0 : 1), 3));
  base.add(new THREE.Mesh(new THREE.CircleGeometry(0.55, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6cc8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
  base.add(new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: 0x6cc8ff, vertexColors: true, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  base.children[0].position.y = 0.03;
  F.base = base;
  scene.add(base);
}

/* ---------- building one ---------- */
// no figure brings a light of its own (a saber's, a jetpack's, a warlord's aura): a light added to the scene recompiles
// every material in it, a hitch right as the scene opens
function stripLights(root){
  const lights = [];
  root.traverse(o => { if (o.isLight) lights.push(o); });
  for (const l of lights) l.removeFromParent();
}
// the squadmate on the field by that name, if there is one: the story's voice fighting beside you as the chapter's guest
// (Master Vael on the temple steps) is that one squadmate wherever it stands, so there is never a second of them
function onField(name){
  const a = allies.find(a => a.def && a.def.name === name && a.state !== 'down' && !a.net);
  return a ? a.group : null;
}
const UPRIGHT = { pos: [0, -0.04, 0], rot: [0.25, 0, 0.18] };
// a Jedi figure's saber: in the hand and lit, or out and on the belt. A blade is never lit on the belt (it would hang in the air)
export function drawBlade(target, out){
  const hilt = target.saberHand, B = target.blade, h = hilt && hilt.userData.held; if (!h) return;
  if (out){ h.by.add(hilt); hilt.position.copy(h.p); hilt.quaternion.copy(h.q); }
  else { const at = target.man ? ON_BELT : UPRIGHT; target.rig.sockets.belt.add(hilt); hilt.position.set(...at.pos); hilt.rotation.set(...at.rot); }   // (the new man's hangs as the player's own does, under his robe: newman/belt.js)
  hilt.visible = true; if (B) B.blade.visible = B.glow.visible = out;
}
// (heroSlowly, castSlowly: the same as generators that stop between their pieces, for somebody you walk up to: game/soon.js)
// full: on the players' new body, if theirs is one (data/cast.js `body`): in a scene, in a duel and in the codex, never for a crowd or the far figures of the people at home
export const heroFigure = (def, own, full) => through(heroSlowly(def, own, full));
export function* heroSlowly(def, own = {}, full = false){   // (also the temple's people: world/arenas/tython-folk.js · own: fields the model reads as it is built, game/foe-figure.js)
  const target = { group: new THREE.Group(), ...own };
  // (bare: a Mandalorian with the helmet off, the face and hair from look.jedi: a foundling. player/model/index.js)
  const mando = def.as === 'mando', bare = mando && def.bare, clone = def.as === 'trooper', robed = !mando && !clone;   // (clone: one in the trooper hero's own armour, a commando's or an ARC's)
  const look = mergeLook(mergeLook(lookOf(CAST_BASE), full ? bodied(def) : def.look), bare ? { jedi: { headOnly: true }, mando: { bareHead: true } } : {});
  target.group.add(yield* modelSlowly(target, look, bare ? ['jedi', 'mando'] : def.as, { own: !!def.yours || full && !!def.body }));   // (yours: the Jedi you play yourself, met as somebody else)
  for (const m of target.mandoParts) m.visible = mando;
  for (const m of target.trooperParts || []) m.visible = clone;
  for (const m of target.headBare) m.visible = robed || !!bare;
  target.rig.skirt.visible = robed;
  for (const w of [target.pistols && target.pistols.L, target.pistols && target.pistols.R, target.rifleMesh, target.darksaberMesh]) if (w) w.visible = false;
  // a Jedi's hilt hangs at the belt, unlit; nobody else carries one
  const hilt = target.saberHand;
  if (hilt){
    hilt.userData.held = { by: hilt.parent, p: hilt.position.clone(), q: hilt.quaternion.clone() };
    if (def.saber) drawBlade(target, false);
    else hilt.visible = false;
  }
  if (def.mask) wearMask(target, def.mask);
  stripLights(target.group);
  target.group.rotation.order = 'YXZ'; target.group.userData.person = true;   // (tests: who is a person)
  return target;
}
// a figure for the codex's preview (ui/codex-ui.js): built and posed at rest, never put in the scene
export function castPreview(name){
  const def = castOf(name);
  if (!def) return null;
  if (def.kind === 'hero'){
    const target = heroFigure(def, {}, true), F = { name, target, g: target.group, kind: 'hero', t: 0, gest: 0, turn: 0, sort: def.as, seed: 0 };
    target.group.scale.setScalar(def.scale || 1);
    pose(F, 0);
    return target.group;
  }
  if (def.kind === 'boss') return buildBoss(def.boss);
  return buildEnemyMesh({ ...inKit(def.t), scale: def.scale || 1 }, { variant: def.variant ?? 0, wear: 0.15, look: def.look });
}
// the figure by itself, put nowhere yet and nobody met (also the people at home: world/arenas/tython-folk.js)
export const castFigure = (name, def, opts) => through(castSlowly(name, def, opts));
export function* castSlowly(name, def, opts = {}){
  let F;
  if (def.kind === 'hero'){
    const target = yield* heroSlowly(opts.look ? { ...def, look: opts.look } : def, {}, !!(opts.full || opts.scene) && !opts.holo);   // (look: the apprentice as you dressed them, game/tavi-home.js)
    F = { name, g: target.group, target, kind: 'hero', own: true, scale: def.scale || 1, walk: null, talk: false, look: null, t: Math.random() * 10, gest: 0, turn: 0,
      sort: def.as, helmet: helmeted(def), child: (def.scale || 1) < 0.8, film: !!opts.scene };
    target.group.scale.setScalar(F.scale);
  } else if (def.kind === 'boss'){
    const g = buildBoss(def.boss);
    stripLights(g);
    F = { name, g, kind: 'boss', own: true, scale: g.scale.x, walk: null, talk: false, look: null, t: 0 };
  } else {
    const g = buildEnemyMesh({ ...inKit(def.t), ...(opts.empty ? { weapon: 'none' } : {}), ...(opts.unslung ? { unslung: true } : {}), scale: def.scale || 1 }, { variant: def.variant ?? 0, wear: 0.15, look: def.look });
    stripLights(g);
    if (def.arm && !opts.empty && g.userData.weaponArm) g.userData.weaponArm.rotation.set(...def.arm);
    F = { name, g, kind: 'foe', own: true, scale: def.scale || 1, walk: null, talk: false, look: null, atEase: !def.foe };   // (enemies/idle.js)
  }
  F.born = performance.now(); built.add(F);
  return F;
}
// where everybody of this name stands who is in the world right now (game/voice-from.js: is this voice near, or on the comlink)
const built = new Set();
// Evictable temple room figures are not story scene instances.
export const forgetCastFigure=F=>built.delete(F);
// a hero the game plays itself, standing in for one of the cast (game/knighting.js): heard and captioned as one
export const enrolCastFigure = (F) => { F.born = performance.now(); built.add(F); return F; };
const inWorld = (g) => { let shown = true; for (let o = g; o; o = o.parent){ if (o === scene) return shown; if (o.visible === false) shown = false; } return null; };
const _at = new THREE.Vector3();
// everybody of the story's who is on the field and in sight, holograms too
export function castHere(){
  const out = [];
  for (const F of built){ const is = inWorld(F.g); if (is) out.push(F); else if (is === null && performance.now() - F.born > 20000) built.delete(F); }
  return out;
}
export function figuresOf(name){
  const out = [];
  for (const F of built){
    const is = inWorld(F.g);
    if (is === null){ if (performance.now() - F.born > 20000) built.delete(F); continue; }   // (taken off the field: forgotten)
    if (F.name === name && is && !F.holo) out.push({ visible: true, position: F.g.getWorldPosition(_at).clone() });
  }
  return out;
}
// where a scene's own people stand, for whoever else is about to keep clear of them (game/in-hand.js)
export const joinCast = (F) => { F.born = performance.now(); built.add(F); return F; };   // (one built elsewhere: game/bodies.js)
export function castSpots(){ const out = []; for (const F of built) if (F.own && !F.holo && F.g.parent === scene && F.g.visible) out.push(F.g.position); return out; }
// def: a data/cast.js entry · at { x, z } · yaw · opts.holo · opts.scene: one of a scene's cast, so always a figure of its
// own: the squadmate by that name is held still in the fight's stance while it plays (game/cutscene.js hideTwins) · opts.empty: nothing in their hands
export function makeFigure(name, x, z, yaw, opts = {}){
  const def = castOf(name);
  if (!def) return null;
  if (def.stays && !opts.holo && !opts.scene){
    const g = onField(name);
    if (g) return { name, g, own: false, bound: true, kind: 'foe', scale: g.scale.x || 1, walk: null, talk: false, look: null };
  }
  const F = castFigure(name, def, { full: true, ...opts });
  if (!opts.holo) meetAlly(name);   // a friendly face met in person opens its codex entry (game/codex.js: foes there have none)
  F.g.position.set(x, groundAt(x, z, 3.2), z);
  F.g.rotation.y = yaw;
  scene.add(F.g);
  if (opts.holo) holoify(F);
  if (F.kind === 'hero'){ pose(F, 0); F.target.vis.updateWorldMatrix(true, true); settleCloth(F.target, 1); }
  return F;
}
export function dropFigure(F){
  if (!F) return;
  if (F.g) F.g.userData.talk = false;
  if (!F.own) return;
  built.delete(F);
  scene.remove(F.g);
  if (F.base){ scene.remove(F.base); disposeTree(F.base); }
  if (F.holo){ for (const m of new Set(F.holo.old.flat())) if (F.kind === 'hero') m.dispose(); for (const m of F.holo.mats) m.dispose(); }
  if (F.kind === 'hero') disposeTree(F.g);
}

/* ---------- every frame ---------- */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
const HANG = { out: 0.2, in: 0.09 };   // how far an arm at rest stands out from the body, and how far its forearm hangs back in (rad)
// a hero-model figure's body: at ease, breathing, standing its own way (cast-idle.js); while it talks, its right hand works the line
function pose(F, dt){
  const R = F.target.rig, t = (F.t += dt);
  const k = Math.min(1, dt * 5);
  F.gest += ((F.talk ? 1 : 0) - F.gest) * k;
  const breath = Math.sin(t * 1.6);
  const g = F.gest, beat = 0.5 + 0.5 * Math.sin(t * 2.4);
  R.legL.hip.rotation.set(0.04, 0, -0.07); R.legL.knee.rotation.set(0.07, 0, 0);
  R.legR.hip.rotation.set(-0.03, 0, 0.09); R.legR.knee.rotation.set(0.07, 0, 0);
  R.torso.rotation.set(0.02 + breath * 0.012, F.turn * 0.35 * MIRROR, 0);
  R.chest.rotation.set(breath * 0.018 - g * 0.03, 0, 0);
  // arms: hanging loose, the hands clear of the hips and the robe (z above 0 takes the right arm out from the body, below 0 the
  // left; the elbow's turns the hand back in a little); the talking hand comes up and opens toward whoever it speaks to
  R.armL.sh.rotation.set(0.04 - g * 0.1, 0.05, -HANG.out - breath * 0.01); R.armL.el.rotation.set(-0.22 - g * 0.25, 0, HANG.in);
  R.armR.sh.rotation.set(0.02 - g * (0.26 + beat * 0.08), -0.06 + g * 0.06, HANG.out + breath * 0.01);
  R.armR.el.rotation.set(-0.24 - g * (0.7 + beat * 0.16), 0, -HANG.in * (1 - g));
  // the head turns to whoever it is listening to (the body follows part of the way: F.turn), and nods along while it talks
  R.head.rotation.set(-0.04 + g * Math.sin(t * 5.3) * 0.045, F.turn * 0.65 * MIRROR, 0);
  idleFigure(F, dt, F.stride || 0, g, breath);   // (how this one stands, whose weight is where, and any small move: game/cast-idle.js)
  // walking off (a scene without cuts sends them on their way: game/cutscene.js oneExit): a plain stride over the idle
  F.stride = (F.stride || 0) + ((F.walk || F.walking ? 1 : 0) - (F.stride || 0)) * k;   // (F.walking: someone moved along by its owner, the temple's people)
  if (F.stride > 0.01){
    const s = F.stride, ph = (F.ph = (F.ph || 0) + dt * 5.6), sw = Math.sin(ph), up = Math.cos(ph);
    R.legL.hip.rotation.x -= sw * 0.48 * s; R.legR.hip.rotation.x += sw * 0.48 * s;
    R.legL.knee.rotation.x += Math.max(0, up) * 0.7 * s; R.legR.knee.rotation.x += Math.max(0, -up) * 0.7 * s;
    R.armL.sh.rotation.x += sw * 0.28 * s; R.armR.sh.rotation.x -= sw * 0.28 * s;
  }
}
// look: a point { x, y?, z } the figure turns toward (the speaker, or the hero)
export function stepFigure(F, dt){
  if (!F || !F.g) return;
  if (F.bound){ F.g.userData.talk = F.talk; return; }   // (a squadmate on the field keeps its own life: only its jaw is ours)
  const g = F.g;
  if (F.walk){
    const w = F.walk;
    w.k = Math.min(1, w.k + dt / w.t);
    g.position.x = w.x0 + (w.x1 - w.x0) * w.k; g.position.z = w.z0 + (w.z1 - w.z0) * w.k;
    if (w.k < 1) g.rotation.y = yawTo(w.x0, w.z0, w.x1, w.z1); else F.walk = null;
  }
  // the body turns slowly to whoever it addresses (the hero, mostly); the head does the rest
  if (F.look && !F.walk){
    const want = yawTo(g.position.x, g.position.z, F.look.x, F.look.z);
    const off = wrap(want - g.rotation.y);
    if (F.kind === 'hero'){ g.rotation.y += clamp(off, -1, 1) * Math.min(1, dt * 1.8) * (Math.abs(off) > 0.5 ? 1 : 0.3); F.turn += (clamp(wrap(want - g.rotation.y), -0.8, 0.8) - F.turn) * Math.min(1, dt * 4); }
    else if (F.kind !== 'boss') g.rotation.y += off * Math.min(1, dt * 3);
  }
  g.position.y += (groundAt(g.position.x + (F.worldOrigin?.x || 0), g.position.z + (F.worldOrigin?.z || 0), g.position.y + 0.6) - g.position.y) * Math.min(1, dt * 12);
  if (F.kind === 'hero'){
    actOff(F.target.rig);
    pose(F, dt);
    if (F.target.acting){ stepActing(F.target, dt); actOn(F.target.rig, F.target, { helmet: !!F.helmet }); }
    if (F.lay) F.lay(dt);   // (sat down, or with something in their hands: game/quiet.js. Before the cloth, so it falls over that)
    blink(F.target, dt);
    express(F.target, dt, { talk: F.talk });
    gripHands(F.target, dt, F.grip || { L: 0.45, R: F.talk ? 0.12 : 0.45 });   // hands loose at rest; the talking hand opens
    stepCloth(F.target, dt, g.position.y + 0.02, camera);   // (detail by distance: player/model/cloth.js)
  } else if (F.kind === 'foe'){
    g.userData.talk = F.talk;
    updateLegs(F, g, dt, 'ground');
    updateUpper(F, g, dt, F.look ? { x: F.look.x, y: F.look.y ?? g.position.y, z: F.look.z } : null);
  } else {
    F.t += dt;
    if (g.userData.vis) g.userData.vis.position.y = Math.sin(F.t * 1.3) * 0.02;
  }
  if (F.holo){
    const H = F.holo;
    H.t += dt;
    H.time.value = H.t;
    // a weak signal: it flickers, and now and then the picture jumps
    if ((H.glitch -= dt) < -1.5 - Math.random() * 3) H.glitch = 0.08 + Math.random() * 0.1;
    const jump = H.glitch > 0;
    const op = HOLO.opacity * (0.92 + Math.sin(H.t * 31) * 0.05 + Math.sin(H.t * 7.3) * 0.03) * (jump ? 0.55 : 1);
    for (const m of H.mats) m.opacity = op;
    const vis = F.kind === 'hero' ? F.target.vis : g.userData.vis;
    if (vis){ if (vis.userData.holoX0 === undefined) vis.userData.holoX0 = vis.position.x; vis.position.x = vis.userData.holoX0 + (jump ? (Math.random() - 0.5) * 0.12 : 0); }
    if (F.base) F.base.position.set(g.position.x, g.position.y, g.position.z);
  }
}
