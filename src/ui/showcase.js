// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Main menu showcase: while the title screen is up, the canvas draws the picked hero standing outside their home
// (ui/home-view.js), on the right, instead of the live arena. Switching hero spins the figure round and swaps it, and the
// place with it. While customizing, a ring lights up in the ground round them and they turn on it.

import * as THREE from 'three';
import { renderer, composer, renderPass, scene, camera, bloomPass, compileLive, standPost, hemi, parallelCompile, compileAhead, compileLiveAhead } from '../engine/renderer.js';
import { holdBoot } from './boot.js';
import { inkRim, heroRim } from '../player/model/styles.js';
import { G, recordOf } from '../state.js';
import { prewarmJudgeFX } from '../player/jedi/judgement-fx.js';
import { buildHeroModel } from '../player/model/index.js';
import { pathOf } from '../game/jedi-path.js';
import { alignOf } from '../game/profile.js';
import { showLean } from '../player/model/lean-look.js';
import { PATHS } from '../data/jedi-paths.js';
import { dyeThread } from '../player/model/trim.js';
import { buildHomeView, homeNight } from './home-view.js';
import { LENS } from '../data/home-view.js';
import { solveLeg, ANK } from '../player/anim/gait.js';
import { DIM } from '../player/model/rig.js';
import { restLocal } from '../player/anim/footing.js';
import { BLADE, bladeGlowGeo } from '../fx/blade-glow.js';
import { kitSet, kitSets } from './kit-stage.js';
import { applySaberGrip, setSaberStaff, setSaberDual, syncOffSaber, setPistolLook, setLongGun, setRifleMod } from '../player/model/weapons.js';
import { settleCloth, stepCloth } from '../player/model/cloth.js';
import { blink, holdHands } from '../player/model/life.js';
import { wornLook, loadPicks } from '../player/mesh.js';
import { isHere, onItsWay, onceHere } from '../player/model/newman/files.js';
import { STANCES, SWING_PATTERNS, stanceUnlocked } from '../data/stances.js';
import { FORM_OF, FOOTWORK, FOOTWORK_GRIP } from '../data/poses.js';
import { FORMS, formGrip, forkClosed, isStaff, isDual } from '../data/forms.js';
import { guardPose, swingPose, applySaberPose, releaseSaberPose, saberPose } from '../player/anim/saber.js';
import { rexRest, riflePose, mandoRest } from '../player/anim/guns.js';
import { stageOpen, renderStage } from './ceremony-stage.js';
import { wornPicks } from '../data/customize.js';

const HERO_X = 0.72;     // where the figure stands across the screen (0 = left edge, 1 = right)
const TURN = 0.32;       // turntable speed while customizing, rad/s (on the title screen the camera orbits instead)
const BLADE_LIGHT = 2.2;  // the Jedi's blade as a lamp, on the stand
const HEAD_MID = 0.14;    // from the neck's joint up to the middle of the face, m
const SWAY_HEAD = { far: 0.8, rate: 0.45 };   // close on the face the stand rocks this far (rad) from side to side instead, so the face never leaves the picture
const FACE = 0.3;        // on the title screen the gunners stand turned this far to their left: a three-quarter view
const DRIFT = 0.34, DRIFT_RATE = 0.1;   // the camera's slow drift on the title screen: how far to either side (m), and how fast
const SWAP = 0.9;        // seconds the hero swap takes
const STAND_BLOOM = 1.35; // bloom threshold on the stand (the arena's is lower, renderer.js)
const STAND_RIM = 1.0;    // the Ink look's edge light on the stand (the arena's is lower: model/styles.js inkRim)

/* each hero's display: the ring under them, the swap's light, and their edge light in a bench's room or a picture */
const THEMES = {
  jedi: { glow: 0x48c8ff, rim: 0x4a7bff, key: 0xe8f3ff },
  mando: { glow: 0xff8a3a, rim: 0xff5a2a, key: 0xfff0dc },
  trooper: { glow: 0x9fd4d2, rim: 0x5fa0b0, key: 0xf2f6ff },
  six: { glow: 0xff5a38, rim: 0xc8321e, key: 0xffe6d8 },
};

const POSES = {
  // (the Jedi's legs and the start of the arms: the idle below sets the arms through the game's own saber IK)
  jedi: {
    armR: { sh: [-1.05, -0.95, -0.5], el: [-1.2, 0, 0] }, armL: { sh: [-0.45, 0.3, 0.12], el: [-0.85, 0, 0] },
    saber: [0.15, 0, -0.35], torso: [0, 0.05, 0], head: [0.04, -0.1, 0],
    legL: { hip: [0.05, 0, -0.3], knee: [0.25, 0, 0] }, legR: { hip: [-0.05, 0, 0.3], knee: [0.25, 0, 0] }, drop: -0.05,
  },
  // easy stance, blaster held low at the side
  mando: {
    armR: { sh: [-0.3, -0.05, -0.22], el: [-0.55, 0, 0] }, armL: { sh: [0.05, 0.1, 0.22], el: [-0.35, 0, 0] },
    torso: [0, -0.08, 0], head: [0.02, 0.12, 0],
    legL: { hip: [0.06, 0, -0.14], knee: [0.08, 0, 0] }, legR: { hip: [-0.06, 0, 0.16], knee: [0.12, 0, 0] },
  },
  // Rex at ease: a DC-17 in each hand, held low, feet planted wide
  trooper: {
    armR: { sh: [-0.2, -0.05, -0.3], el: [-0.5, 0, 0] }, armL: { sh: [-0.15, 0.05, 0.3], el: [-0.5, 0, 0] },
    torso: [0, 0.06, 0], head: [0.02, -0.08, 0],
    legL: { hip: [0.04, 0, -0.18], knee: [0.06, 0, 0] }, legR: { hip: [-0.04, 0, 0.18], knee: [0.06, 0, 0] },
  },
};

/* THE JEDI AT EASE, between the guards of the title screen's stance cycle: not a fighting guard but a calm, ready stand. The lit saber hangs in the weapon
   hand by the hip, blade angled down and out in front, the off hand loose at the side; the weight settles from foot to
   foot. Set as a target for the game's saber IK (anim/saber.js guardPose, chest space as in data/poses.js) */
const v3 = (a) => new THREE.Vector3(...a);
const JEDI_IDLE = {
  // (the blade out to the weapon side and down past the knee, clear of the legs and the floor, not across in front of them)
  hand: v3([0.33, -0.32, 0.17]), blade: v3([0.52, -0.58, 0.62]).normalize(), pole: v3([0.35, -0.8, -0.5]).normalize(), two: false,
  twist: 0.1, torso: 0, lean: 0, gaze: 0.35,
  off: { hand: v3([-0.32, -0.4, 0.12]), pole: v3([-0.5, -0.85, -0.2]).normalize(), sway: 0 },
};
const IDLE_FEET = { crouch: -0.015, splay: 0.07, lead: 0.08 };


/* ---------- scene ---------- */
const stage = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 2.5, 40);   // the stand is 6+ m away: a tight depth range keeps the figure's ink outlines from z-fighting through its surfaces
cam.position.set(0, 1.9, 9.4);
cam.lookAt(0, 1.3, 0);

const fill = new THREE.HemisphereLight(0x9fb4ff, 0x1a1012, 0.55); stage.add(fill);
const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.5, 5, 6); stage.add(key);
const rimL = new THREE.DirectionalLight(0xffffff, 1.6); rimL.position.set(-4, 3, -4); stage.add(rimL);
const rimR = new THREE.DirectionalLight(0xffffff, 1.2); rimR.position.set(4, 2.5, -3); stage.add(rimR);
const spot = new THREE.SpotLight(0xffffff, 26, 9, 0.42, 0.6, 1.6); spot.position.set(0, 6, 1.4); stage.add(spot, spot.target);
spot.target.position.set(0, 0.6, 0);

/* the turntable: a ring in the ground, lit while customizing; the figure turns on it. The ground is at PED_H (a bench's own pad is that high) */
const table = new THREE.Group();
stage.add(table);
const PED_H = 0.24;
const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true });
const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.012, 8, 96), glowMat);
rimRing.rotation.x = Math.PI / 2; rimRing.position.y = PED_H; table.add(rimRing);
// tick marks round the rim, so the turn reads even when the figure faces the camera
const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.012, 0.14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 24);
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 24; i++){ const a = i / 24 * Math.PI * 2;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a);
    ticks.setMatrixAt(i, m.compose(new THREE.Vector3(Math.cos(a) * 0.92, PED_H + 0.006, Math.sin(a) * 0.92), q, new THREE.Vector3(1, 1, 1))); } }
table.add(ticks);
/* the place they stand in, and the shadow they throw on its ground */
const view = buildHomeView(stage, PED_H, renderer); holdBoot(view.ready);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ color: 0x05060c, opacity: 0.5 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = PED_H + 0.002; ground.receiveShadow = true; stage.add(ground);
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3; key.shadow.bias = -0.0005;
Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3.2, bottom: -2.6, near: 1, far: 16 });
key.target.position.set(0, PED_H + 0.6, 0); stage.add(key.target);
// the swap beam: a column of light that flares up the stand while the figure changes
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 4.2, 48, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, alphaMap: (() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    x.fillStyle = g; x.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  })() }));
beam.position.y = PED_H + 2.1; stage.add(beam);

/* the figure: its own copy of the hero model (both outfits on one rig, like the player) */
const fig = { group: new THREE.Group() };
fig.group.position.y = PED_H;
table.add(fig.group);
let R, hipsY;
/* The stand skins the hands on the CPU: each skinned mesh (hands and their ink hulls) is swapped for a plain mesh whose
   vertices are skinned here every frame, and the original is kept hidden to drive the bones. On Firefox the GPU-skinned
   hands flashed a black box now and then as the stand turned. */
let cpuSkinned = [];
function cpuSkin(root, man = null, gunners = []){   // (man, gunners: the new man in his place, model/newman/man.js and gunner.js: he is drawn as he is in play, and the hero under him not at all)
  cpuSkinned = [];
  const swap = (sm, into) => {
    const geo = sm.geometry.clone();
    geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight');
    geo.setAttribute('position', geo.attributes.position.clone().setUsage(THREE.DynamicDrawUsage));
    if (geo.attributes.normal) geo.setAttribute('normal', geo.attributes.normal.clone().setUsage(THREE.DynamicDrawUsage));
    const rm = new THREE.Mesh(geo, sm.material);
    rm.matrixAutoUpdate = false; rm.matrix.copy(sm.matrix); rm.matrixWorldNeedsUpdate = true;
    rm.frustumCulled = false; rm.castShadow = true; rm.renderOrder = sm.renderOrder;
    into.add(rm);
    sm.layers.set(1);   // still updated with the tree, never drawn
    cpuSkinned.push({ sm, rm });
    for (const c of sm.children) if (c.isSkinnedMesh) swap(c, rm);
    return rm;
  };
  const tops = [], his = [man, ...gunners].filter(Boolean).map(m => m.root);
  root.traverse(o => { if (o.isSkinnedMesh && !(o.parent && o.parent.isSkinnedMesh) && !(his.length && (his.includes(o.parent) || !(o.layers.mask & 1)))) tops.push(o); });
  for (const sm of tops) swap(sm, sm.parent);
}
/* THE BLADE UP CLOSE: the game's blade is a plain rod, thick enough to read across a fight. Here, large and still, it is slimmer, round at
   its end and burns white, so the bloom gives it its light */
function roundBlades(root){
  root.traverse(o => {
    const m = o.material; if (!m || !(m.isBladeCore || m.isBladeGlow)) return;
    o.castShadow = false;
    if (!m.isBladeCore) return;
    const p = o.geometry.parameters; m.color.setScalar(1.15);
    if (p && p.radiusTop && !o.geometry.userData.round){ o.geometry = bladeGlowGeo(p.radiusTop * 0.72 / BLADE.glow, p.radiusBottom * 0.72 / BLADE.glow, p.height); o.geometry.userData.round = true; }
  });
}
const _bm = [], _bt = new THREE.Matrix4();
function chainVisible(o){ for (; o; o = o.parent) if (!o.visible) return false; return true; }
// the hem in the colour of the Jedi's path, looked up as they are drawn: it may have changed since they were built
function dyeStand(){ const at = pathOf(); dyeThread(fig, at.id && PATHS[at.id].dye, at.deep); }
function updateCpuSkin(){
  dyeStand();
  if (!cpuSkinned.length) return;
  stage.updateMatrixWorld(true);   // the bones' (and the hidden originals') world matrices
  for (const { sm, rm } of cpuSkinned){
    rm.visible = sm.visible;
    if (!chainVisible(rm)) continue;
    const bones = sm.skeleton.bones, inv = sm.skeleton.boneInverses, n = bones.length;
    while (_bm.length < n) _bm.push(new THREE.Matrix4());
    for (let j = 0; j < n; j++){   // vertex → bone → back into the mesh's own space, one matrix per bone
      _bt.multiplyMatrices(bones[j].matrixWorld, inv[j]).multiply(sm.bindMatrix);
      _bm[j].multiplyMatrices(sm.bindMatrixInverse, _bt);
    }
    const src = sm.geometry.attributes.position, idx = sm.geometry.attributes.skinIndex, wt = sm.geometry.attributes.skinWeight, dst = rm.geometry.attributes.position;
    // (the normals turn with the cloth: left as they were modelled, a bent arm's sleeve took its light and its lit edge from where the arm used to be)
    const sn = sm.geometry.attributes.normal, dn = rm.geometry.attributes.normal;
    for (let i = 0; i < src.count; i++){
      const x = src.getX(i), y = src.getY(i), z = src.getZ(i);
      const u = sn ? sn.getX(i) : 0, v = sn ? sn.getY(i) : 0, t = sn ? sn.getZ(i) : 0;
      let ox = 0, oy = 0, oz = 0, nx = 0, ny = 0, nz = 0;
      for (let c = 0; c < 4; c++){
        const w = wt.getComponent(i, c);
        if (w === 0) continue;
        const e = _bm[idx.getComponent(i, c)].elements;
        ox += w * (e[0] * x + e[4] * y + e[8] * z + e[12]);
        oy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]);
        oz += w * (e[2] * x + e[6] * y + e[10] * z + e[14]);
        if (sn){ nx += w * (e[0] * u + e[4] * v + e[8] * t); ny += w * (e[1] * u + e[5] * v + e[9] * t); nz += w * (e[2] * u + e[6] * v + e[10] * t); }
      }
      dst.setXYZ(i, ox, oy, oz);
      if (sn){ const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); dn.setXYZ(i, nx * l, ny * l, nz * l); }
    }
    dst.needsUpdate = true; if (sn) dn.needsUpdate = true;
  }
}
/* THE PICK HITCH: disposing the old figure's materials at once dropped every shader program it used to no users, so
   three.js deleted them, and the new figure (the same materials, rebuilt) compiled and linked them all over again: a
   dozen programs, a second or more of a stalled main thread on every option picked (the title music stuttering with
   it). The old figure's materials are kept until the new one has been drawn and warmed (warmStand), so its programs
   are found in the cache instead; only its geometry goes at once. */
const retired = [];
function retire(vis){
  vis.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) retired.push(o.material); });
}
function flushRetired(keep = 0){   // (keep: the newest few left, while the stand hasn't warmed the figure yet)
  const drop = retired.splice(0, Math.max(0, retired.length - keep));
  for (const m of drop) for (const x of [].concat(m)) x.dispose();
}
function build(picks, look = wornLook(picks), only = null){   // (only: that hero alone, for a picture)
  if (fig.vis){ fig.group.remove(fig.vis); retire(fig.vis); if (retired.length > 4000) flushRetired(2000); }
  fig.group.add(buildHeroModel(fig, look, only, { own: true }));
  cpuSkin(fig.vis, fig.man, fig.gunners);
  fig.vis.traverse(o => { if (!o.isMesh) return; const m = [].concat(o.material)[0]; o.receiveShadow = false; o.castShadow = !!m && !m.transparent && m.side !== THREE.BackSide; });
  roundBlades(fig.vis);
  fig.blade.light.intensity = BLADE_LIGHT;   // the saber's real light floods a close-up; keep it low so the model reads
  const crystal = fig.look.jedi.saber;
  if (crystal != null){ fig.blade.glow.material.color.setHex(crystal); fig.blade.light.color.setHex(crystal); }
  R = fig.rig;
  hipsY = R.hips.position.y;
  standWarm = false; warmAt = performance.now() + 600;   // a new figure: its outfits' buffers are new too (warmStand)
}
/* THE FIRST-SWAP HITCH: every outfit lives on the one rig, hidden until its hero is picked, and three.js only builds a
   material's shader and uploads a mesh's buffers the first time it's drawn. So the first switch to each hero paid for a
   dozen shader programs and ~180 meshes in one frame, a visible stutter as the stand spun. Instead the whole wardrobe
   is drawn off screen, into the composer's spare buffer (the same target, so the same shader variants, as the stand's
   real draw): on the title screen's first frame, behind the loader (ui/boot.js). A moment after the customizer
   rebuilds the figure (new meshes, and a new look can need new programs) it's warmed again, drawn into one pixel. In a fight the hero never changes:
   the arena's own warm-up (engine/prewarm.js) compiles the player as they are. */
let standWarm = false, warmAt = 0, stageWarmed = false;
function standDraw(full){   // (full: false draws one pixel: the buffers go up, the fill is skipped)
  stage.updateMatrixWorld(true);
  const prev = renderer.getRenderTarget(), rt = composer.readBuffer, sc = rt.scissorTest;
  if (!full){ rt.scissor.set(0, 0, 1, 1); rt.scissorTest = true; }   // (before it's bound: the target's scissor is read then)
  renderer.setRenderTarget(rt);
  try { renderer.compile(stage, cam); renderer.render(stage, cam); } catch(e){}
  finally { if (!full){ rt.scissorTest = sc; rt.scissor.set(0, 0, rt.width, rt.height); } renderer.setRenderTarget(prev); }
}
const _snap = [];
let aheadWarm = 0;   // 0 not begun · 1 linking in parallel · 2 done (renderShowcase)
// warmStand's passes (each hero as the stand shows them, then everything on the rig as the Jedi), compiled ahead instead
// of drawn: their programs link in parallel, and warmStand then draws them linked
function warmStandAhead(){
  const was = shown, rt = composer.readBuffer, all = [];
  stage.updateMatrixWorld(true);
  for (const h of ['mando', 'trooper', 'jedi']){ dress(h, false); all.push(compileAhead(stage, cam, rt)); }
  const lit = [], parts = [];
  fig.vis.traverse(o => { if (o.isLight && o.visible && !chainVisible(o)){ o.visible = false; lit.push(o); } });
  fig.vis.traverse(o => { if (!o.visible && !o.isLight){ o.visible = true; parts.push(o); } });
  all.push(compileAhead(stage, cam, rt));
  for (const o of parts) o.visible = false;
  for (const o of lit) o.visible = true;
  dress(was, false);
  return Promise.all(all);
}
function warmStand(){
  standWarm = true;
  const first = !stageWarmed, was = shown;
  stageWarmed = true;
  // the figure's pose as it stands now (its idle, a stance preview…), put back after, so the warm-up never shows
  _snap.length = 0;
  fig.group.traverse(o => _snap.push(o, o.position.clone(), o.quaternion.clone(), o.scale.clone()));
  // the number of lights is part of every program, and the Jedi's lit blade is one: so each hero, dressed as the stand
  // shows them (the gunners with no blade light), gets its own pass. The first time, behind the loader, each is drawn
  // in full, so the programs are linked and the buffers up; after a rebuild, with the menu showing, into one pixel
  // (drawing it all in full then cost a long frame of its own)
  for (const h of ['mando', 'trooper', 'jedi']){ dress(h, false); standDraw(first); }
  // …then, as the Jedi, everything on the rig at once (the long guns, the Darksaber, the second blades): every hidden
  // part shown, but no light that's off now comes on, so the count (and so the programs) stays the Jedi's
  const lit = [], parts = [];
  fig.vis.traverse(o => { if (o.isLight && o.visible && !chainVisible(o)){ o.visible = false; lit.push(o); } });
  fig.vis.traverse(o => { if (!o.visible && !o.isLight){ o.visible = true; parts.push(o); } });
  if (first) for (const t of view.textures()) renderer.initTexture(t);   // the other heroes' places
  standDraw(first);
  for (const o of parts) o.visible = false;
  for (const o of lit) o.visible = true;
  dress(was, false);
  for (let i = 0; i < _snap.length; i += 4){ const o = _snap[i]; o.position.copy(_snap[i + 1]); o.quaternion.copy(_snap[i + 2]); o.scale.copy(_snap[i + 3]); }
  _snap.length = 0;
  flushRetired();   // the new figure holds its programs now: the old one's materials can go
}
build(loadPicks());
// (picks the figure on the stand is not in yet, for a file of the new man's is still to come. Until then it stays as it is)
let due = null;
export const standWaits = () => !!due;
document.addEventListener('new-man', () => { if (due) restyleShowcase(due); else if (fig.lacks && isHere(wornLook())) restyleShowcase(loadPicks()); });
// the customizer restyles the figure on the stand as each option is picked
export function restyleShowcase(picks){
  due = onItsWay(wornLook(picks)) ? picks : null; if (due) return;
  idle.on = false; saberPose.live = false;   // the new figure settles into its idle afresh
  build(picks);
  if (shown) dress(shown);
}

/* ---------- A RANK REACHED (ui/ability-card.js): the hero on the stand in the middle of a run, close up, in what the rank brings,
   while the lens comes slowly in. `from`: how far turned away they begin (a cape's hem is seen from behind), before they come
   round to face you; a drag turns them too. The fight under it is frozen, as it is for any card ---------- */
const rise = { on: false, t: 0, from: 0, turn: 0, rest: 0, over: 0, other: false, calm: matchMedia('(prefers-reduced-motion:reduce)').matches };
const RISE = { fov: [31, 26], time: 7, hold: 0.9, round: 2.6, look: 1.06, banner: 0.24, up: { x: 0.5, mid: 0.27, tall: 0.5 } };   // up: a phone held upright, the figure over the words
export const standFor = (picks) => onceHere(wornLook(picks));   // (until all he is to be raised in is here: a file of the new man's may still have to come. newman/files.js)
export function raiseStand(picks, from = 0){
  if (onItsWay(wornLook(picks))) picks = loadPicks();   // (a file of the new man's that could not be had in time: he stands in what he wears. standFor)
  idle.on = false; saberPose.live = false; swapT = -1; spin = 0; focus = focusTo = 0;
  build(picks); dress(G.hero); setTheme(G.hero, true);
  Object.assign(rise, { on: true, t: 0, from: rise.calm ? 0 : from, turn: 0, rest: 0, other: true, over: G.hero === 'mando' && wornPicks(picks).mando.banner !== 'none' ? RISE.banner : 0 });   // (a war banner stands over his head: the lens goes up and out to hold it)
  document.body.classList.add('rank-stand');
}
export function lowerStand(){
  if (!rise.on) return;
  rise.on = false; frame(); document.body.classList.remove('rank-stand');
}
export function turnRaised(rad){ rise.turn += rad; rise.rest = 2.5; }
// (the figure keeps what it was raised in until the stand is next wanted: a rebuild as the card closes would hold up the fight)
function ownClothes(){ if (!rise.other || rise.on) return; rise.other = false; build(loadPicks()); if (shown) dress(shown); idle.on = false; }
function riseLens(dt){
  rise.t += dt;
  const k = Math.min(1, rise.t / RISE.time), e = rise.calm ? 1 : 1 - (1 - k) ** 3, w = innerWidth, h = innerHeight, up = w < h, U = RISE.up;
  const over = rise.over;
  const fov = THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad((RISE.fov[0] + (RISE.fov[1] - RISE.fov[0]) * e) / 2)) * (1 + over))) * 2;
  cam.fov = up ? THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) / U.tall)) * 2 : fov;
  cam.setViewOffset(w, h, -((up ? U.x : HERO_X) - 0.5) * w, up ? (0.5 - U.mid) * h : 0, w, h); cam.updateProjectionMatrix();
  cam.position.set(0, PED_H + LENS.eye, LENS.back); cam.lookAt(0, PED_H + RISE.look + over, 0);
  if ((rise.rest -= dt) < 0){ rise.turn = Math.atan2(Math.sin(rise.turn), Math.cos(rise.turn)); rise.turn *= Math.exp(-dt * 1.6); if (Math.abs(rise.turn) < 0.002) rise.turn = 0; }
  const r = Math.max(0, Math.min(1, (rise.t - RISE.hold) / RISE.round));
  return rise.turn + rise.from * (1 - r * r * (3 - 2 * r));
}

let shown = null;   // hero currently on the stand
let rifleOn = false;   // the trooper holds the DC-15, not the DC-17s (showcaseRifle)
let figTop = 0, fitTop = 0;   // the dressed figure's top (world y), and the eased value the close-up frames to
function dress(hero, settle = true){   // (settle: false, for warmStand, leaves the cloth as it hangs)
  if (hero === 'trooper' && !(fig.trooperParts && fig.trooperParts.length)) hero = 'mando';
  shown = hero; sole = null;
  const mando = hero === 'mando', trooper = hero === 'trooper', gunner = mando || trooper, P = POSES[hero];
  for (const m of fig.mandoParts) m.visible = mando;
  for (const m of fig.trooperParts || []) m.visible = trooper;
  for (const m of fig.headBare) m.visible = !gunner;
  R.skirt.visible = !gunner;
  fig.saberHand.visible = !gunner;
  fig.pistols.L.visible = trooper;
  fig.pistols.R.visible = gunner;
  setPistolLook(fig, trooper ? 'pistols' : 'single');
  fig.rifleMesh.visible = false;
  fig.darksaberMesh.visible = false;
  applySaberGrip(fig, G.saberGrip, true);
  setSaberStaff(fig, false, false);   // (the stance preview and the form rotation put the saber staff in hand themselves)
  setSaberDual(fig, false, false);    // (…and Jar'Kai's second saber)
  const set = (o, v) => o.rotation.set(...(v || [0, 0, 0]));
  for (const s of ['armL', 'armR']){ set(R[s].sh, P[s].sh); set(R[s].el, P[s].el); }
  for (const s of ['legL', 'legR']){ set(R[s].hip, P[s].hip); set(R[s].knee, P[s].knee); }
  set(R.torso, P.torso); set(R.head, P.head);
  if (P.saber) set(fig.saberHand, P.saber);
  R.hips.position.y = hipsY + (P.drop || 0);
  if (trooper && rifleOn){
    // THE ARMORY LOCKER (ui/kitbench.js): the DC-15 in hand at the low ready, so its stock and finish are on show
    fig.pistols.L.visible = fig.pistols.R.visible = false;
    setLongGun(fig, 'dc15'); setRifleMod(fig, 'burst');
    fig.rifleMesh.visible = true;
    stage.updateMatrixWorld(true);
    riflePose(1, R, { rifleMesh: fig.rifleMesh, recoil: 0 }, fig.vis.localToWorld(new THREE.Vector3(0.6, 0.2, 6)));
  } else if (trooper) rexRest(R, fig.pistols);   // the DC-17s Rex's way, as he carries them in the fight: one up, one down
  else if (mando){ stage.updateMatrixWorld(true); mandoRest(R, fig.pistols.R); }   // at ease, the blaster down by the thigh
  stage.updateMatrixWorld(true); holdHands(fig, 1);
  if (settle) settleCloth(fig);
  figTop = measureTop();
}

/* how tall the dressed figure stands (helmet crest, antenna, raised pistol and all; the Jedi's blade left out), so the
   customizer's close-up can frame every hero and build head to toe */
const _box = new THREE.Box3(), _ob = new THREE.Box3();
function measureTop(){
  stage.updateMatrixWorld(true);
  _box.makeEmpty();
  fig.vis.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || !(o.layers.mask & 1) || !chainVisible(o)) return;
    for (let p = o; p; p = p.parent) if (p === fig.saberHand) return;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    _box.union(_ob.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
  });
  return _box.isEmpty() ? PED_H + 2.2 : _box.max.y;
}

/* ---------- framing ---------- */
let camZ = LENS.back;
let focus = 0, focusTo = 0;   // 0 = the whole stand, 1 = closer on the figure (while customizing)
export function focusShowcase(on){
  focusTo = on ? 1 : 0; settle = true;   // (it starts from the front)
  if (!on){ nearTo = 0; framed = false; showcaseBlade(true); }
}
/* THE STAND'S OWN CONTROLS (ui/customizer.js, ui/kitbench.js): whether it turns by itself (the player's choice, kept on this
   device; a drag turns it either way), how close the camera is (0 = head to toe, 1 = the head), and the Jedi's blade lit or not */
let turning = (() => { try { const v = localStorage.getItem('sw_turntable'); return v == null ? !matchMedia('(prefers-reduced-motion:reduce)').matches : v !== '0'; } catch(e){ return true; } })();
let settle = false, sway = 0;   // settle: easing round to face the front, until a drag takes over · sway: where the head's rocking is, rad
let near = 0, nearTo = 0, framed = false, ringOn = turning ? 1 : 0;
export const turntableOn = () => turning;
export function setTurntable(on){
  turning = !!on; sway = 0; settle = !turning;
  try { localStorage.setItem('sw_turntable', turning ? '1' : '0'); } catch(e){}
}
export const showcaseNear = () => nearTo;
export function nearShowcase(k, front = false){ nearTo = Math.max(0, Math.min(1, k)); if (front){ settle = true; sway = 0; } }
export function frameShowcase(){ framed = true; }   // the customizer's buttons stand under the figure: leave them room
export function showcaseBlade(lit){
  if (!fig.blade) return;
  fig.blade.blade.visible = fig.blade.glow.visible = lit; fig.blade.light.intensity = lit ? BLADE_LIGHT : 0;   // (the light stays, dark: a light fewer would build every program again)
}
// the trooper holds his DC-15 on the stand instead of the DC-17s (while the armory locker is open: ui/kitbench.js)
export function showcaseRifle(on){ if (rifleOn === !!on) return; rifleOn = !!on; if (shown) dress(shown); }
export function spinShowcase(rad){ spin += rad; settle = false; }   // drag to turn the stand
// THE GUNNERS' BENCH SETS (ui/kit-stage.js): while the armory locker or the beskar forge is open the hero stands in that
// room on its own pad, not on the customizer's ring outside their home. null puts the stand back
let kitOn = null;
const STAND_BITS = [rimRing, ticks, beam, ground, view.group];
export function showcaseKit(hero){
  kitOn = hero || null;
  const want = kitOn && kitSet(kitOn, PED_H);
  if (want && !want.room.parent){ stage.add(want.room); table.add(want.pad); }
  for (const k of kitSets()) k.room.visible = k.pad.visible = k === want;
  for (const o of STAND_BITS) o.visible = !want;
  stage.background = want ? want.bg : null;
}
function frame(){
  const w = innerWidth, h = innerHeight;
  cam.aspect = w / h;
  // shift the view so the stand sits at HERO_X instead of mid-screen; on narrow screens pull it back a little
  cam.setViewOffset(w, h, -(HERO_X - 0.5) * w, 0, w, h);
  camZ = LENS.back * (w / h < 1.3 ? 1.15 : 1);
  cam.updateProjectionMatrix();
}
// a phone held up: while customizing the figure stands in the middle of the top part, over the rows (styles/heroes/home.css)
const UPRIGHT = { mid: 0.235, tall: 0.36 };   // the middle and the height of what is clear up there, as shares of the screen
const upright = () => framed && innerWidth <= 760 && innerHeight >= 521;
let aimed = false;
function aim(f){
  const on = upright() && f > 0.001;
  if (!on && !aimed) return;
  const w = innerWidth, h = innerHeight; aimed = on;
  cam.setViewOffset(w, h, -(HERO_X - 0.5) * w * (on ? 1 - f : 1), on ? (0.5 - UPRIGHT.mid) * h * f : 0, w, h);
}
frame();
addEventListener('resize', () => { frame(); });
/* the close-up while customizing: the band from the stand's foot to the figure's top plus headroom fills the view, so a
   tall helmet or a heavy build pulls the camera back instead of losing its head off the top of the screen */
const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(28 / 2));
const HEAD_BAND = 0.6;   // up close: half the height of what is seen round the head, m
const fitOut = { y: 0, z: 0, look: 0 };
let headY = 0; const _headAt = new THREE.Vector3();
function closeUp(top){
  const lo = PED_H - (framed ? 0.64 : 0.34), hi = top + 0.22 + (top - lo) * 0.06;   // headroom: a fixed margin plus a share of the height
  const mid = (lo + hi) / 2, half = (hi - lo) / 2, n = near * near * (3 - 2 * near), head = headY - 0.02;
  fitOut.look = mid + (head - mid) * n;
  fitOut.y = fitOut.look + 0.45 - 0.37 * n;   // a touch above, looking slightly down onto the stand; level with the eyes up close
  const far = Math.max(5.6, half / HALF_FOV) * (cam.aspect < 1.3 ? 1.12 : 1);
  fitOut.z = (far + (HEAD_BAND / HALF_FOV - far) * n) / (upright() ? UPRIGHT.tall : 1);
  return fitOut;
}

/* ---------- per frame ---------- */
const accent = new THREE.Color(), tmpC = new THREE.Color(), _sky = new THREE.Color();
let spin = 0, swapT = -1, nextHero = null, warm = false;
let placed = null;   // (whose place is behind the stand: Six has the Jedi's figure and a place of their own)
function setTheme(k, now){
  k = placed = recordOf(k);
  const T = THEMES[k];
  if (now) accent.setHex(T.glow);
  view.show(k, now);
}

export function showcaseActive(){
  return !!pv.id || rise.on || stageOpen() || (G.mode === 'menu' && !G.fovPreview && document.getElementById('overlay').style.display !== 'none');
}

/* ---------- the STANCE PREVIEW: the unlock screen (game/meditation.js) shows the hero on the stand, running a form's own
   guard and cuts through the game's own saber animation (anim/saber.js), looping: guard, the three-cut string, the block ---------- */
const pv = { id: null, t: 0, phase: 0, sw: null, vy: 0 };
const PV_PLAN = [{ guard: 1.1 }, { cut: 0 }, { cut: 1 }, { cut: 2 }, { guard: 0.9 }, { block: 1.1 }];
export function previewStance(id){
  if (id) ownClothes();
  if (!id){
    if (!pv.id) return;
    pv.id = null; pv.sw = null;
    if (R){ releaseSaberPose(R, 1); R.chest.rotation.y = 0; fig.vis.rotation.y = 0; fig.vis.position.y = pv.vy; setSaberStaff(fig, false, false); setSaberDual(fig, false, false); if (shown) dress(shown); }
    document.body.classList.remove('stance-preview');
    return;
  }
  idle.on = false;
  if (!pv.id) pv.vy = fig.vis.position.y;
  Object.assign(pv, { id, t: 0, phase: 0, sw: null });
  dress('jedi'); setTheme('jedi', true);
  const st = STANCES[id];
  applySaberGrip(fig, formGrip(id, G.saberGrip), true);
  setSaberStaff(fig, isStaff(id), false);   // the saber staff shows its long hilt and second blade
  setSaberDual(fig, isDual(id), false);     // Jar'Kai shows a saber in each hand
  const crystal = fig.look.jedi.saber != null ? fig.look.jedi.saber : st.blade;
  fig.blade.glow.material.color.setHex(crystal); fig.blade.light.color.setHex(crystal);
  releaseSaberPose(R, 1);   // the next guard seeds the pose from the figure's own arm
  document.body.classList.add('stance-preview');
}
const SWAY = { y: 0, z: 0, off: 0, moving: false }, smooth = (k) => k * k * (3 - 2 * k);
function previewPose(dt){
  const id = pv.id, form = FORM_OF[id], st = STANCES[id], grip = formGrip(id, G.saberGrip), F = FOOTWORK[form];
  const held = { node: fig.saberHand, root: fig.saberBladeRoot, off: isDual(id) ? fig.offSaber : null }, plan = PV_PLAN[pv.phase];
  pv.t += dt;
  if (held.off) syncOffSaber(fig, true);   // (its grip follows the main hilt's)
  let cue = null, sw = null;
  if (plan.cut != null){
    if (!pv.sw){
      const step = plan.cut, dur = (step === 2 ? 0.52 : 0.4) / st.speed * 1.25;   // a touch slower than the fight, so the cut reads
      pv.sw = { t: 0, dur, step, applied: false, dir: step === 2 ? 'neutral' : step ? 'left' : 'right', pat: step === 2 ? SWING_PATTERNS.forward : step ? SWING_PATTERNS.left : SWING_PATTERNS.right, h: 'mid', riposte: false, flowCut: false };
    }
    sw = pv.sw; sw.t += dt;
    cue = swingPose(R, held, grip, form, sw);
    if (sw.t >= sw.dur){ pv.sw = null; pv.phase++; pv.t = 0; }
  } else {
    guardPose(dt, R, held, grip, form, !!plan.block, SWAY);
    if (pv.t >= (plan.guard || plan.block)){ pv.phase = (pv.phase + 1) % PV_PLAN.length; pv.t = 0; }
  }
  applySaberPose(R, held, true, dt);
  if (!cue) R.head.rotation.y -= saberPose.gaze * R.chest.rotation.y;   // a side-on guard (Soresu) keeps its eyes on the foe
  // the body turns with the blade (a finisher spins all the way round) and settles square between cuts
  const vis = fig.vis;
  if (cue){
    const turn = Math.sign(sw.pat.yT - sw.pat.yF);
    vis.rotation.y = cue.spin ? smooth(cue.cut) * Math.PI * 2 * cue.spin * -(cue.side || 1) : cue.env * st.twist * turn * 0.55;
    vis.position.y = pv.vy + (cue.hop ? Math.sin(Math.PI * cue.k) * cue.hop : 0);
    R.hips.position.y -= cue.drop * cue.env * 0.5;
  } else {
    vis.rotation.y *= Math.max(0, 1 - dt * 12); vis.position.y += (pv.vy - vis.position.y) * Math.min(1, dt * 12);
  }
  // the form's own footing
  R.hips.position.y += F.crouch * 0.8;
  stance[0].set(-F.lead * 0.75, 0, -0.05 - F.splay * 0.8); stance[1].set(F.lead * 0.75, 0, 0.05 + F.splay * 0.8);
}

/* ---------- FEET ON THE GROUND: whatever the hips do above them, both soles stay flat on it, where they were put down. The pose says
   where the stance would have the feet (`stance`: hip pitch, knee, hip roll, left then right); a foot that ends up out of place, as the
   stance changes or the figure turns, takes one short step there, the other one standing ---------- */
const stance = [new THREE.Vector3(), new THREE.Vector3()];
const feet = [0, 1].map(() => ({ at: new THREE.Vector3(), yaw: 0, from: new THREE.Vector3(), fromYaw: 0, t: -1 }));
const STEP = { off: 0.09, turn: 0.16, time: 0.34, lift: 0.07 };   // how far out of place (m, rad) a foot is let get · the step: how long, how high
let stood = null;   // the figure whose feet are down (a new one, or one on the turntable, puts them down afresh)
const _want = new THREE.Vector3(), _foot = new THREE.Vector3(), _inv = new THREE.Matrix4(), _ahead = new THREE.Vector3(), _q = new THREE.Quaternion(), _flat = new THREE.Quaternion(), _hipAt = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* how high each boot's lowest point is over the ground. The boots differ in how thick their soles are, so each figure is measured once,
   the first time both its feet are down (`sole`), and stands that much lower from then on */
let sole = null;
function footLows(){
  const p = new THREE.Vector3(), low = [9, 9], ank = [R.legL, R.legR].map(L => L.ank.getWorldPosition(new THREE.Vector3()));
  fig.vis.traverse(o => {
    if (!o.isMesh || !(o.layers.mask & 1) || !chainVisible(o)) return;
    const m = [].concat(o.material)[0]; if (m.side === THREE.BackSide || m.transparent || m.isBladeCore) return;
    const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i++){
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld);
      for (const k of [0, 1]) if (Math.hypot(p.x - ank[k].x, p.z - ank[k].z) < 0.16) low[k] = Math.min(low[k], p.y - PED_H);
    }
  });
  return low;
}
function measureSoles(){
  if (sole || feet[0].t >= 0 || feet[1].t >= 0) return;
  stage.updateMatrixWorld(true);
  const gap = Math.min(...footLows()); sole = { gap: Math.abs(gap) < 0.08 ? gap : 0 };   // (both boots are one pair)
}
// the dark right under each sole, where no light gets in: lighter as the foot lifts
const under = [0, 1].map(() => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.46), new THREE.ShaderMaterial({
    uniforms: { uDark: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uDark; varying vec2 vP; void main(){ float d = 1.0 - smoothstep(0.35, 1.0, length(vP)); gl_FragColor = vec4(0.01, 0.012, 0.02, d * uDark); }' }));
  m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 1; stage.add(m); STAND_BITS.push(m); return m;
});
function shadeFeet(){
  for (let i = 0; i < 2; i++){
    const f = feet[i], m = under[i];
    m.visible = ground.visible;
    m.position.set(f.at.x + Math.sin(f.yaw) * 0.05, PED_H + 0.004, f.at.z + Math.cos(f.yaw) * 0.05); m.rotation.y = f.yaw;
    m.material.uniforms.uDark.value = 0.55 * Math.max(0, 1 - Math.max(0, f.at.y - PED_H) * 9);
  }
}
function standFeet(dt, locked){
  const vis = fig.vis, legs = [R.legL, R.legR];
  R.hips.rotation.x = 0; vis.updateWorldMatrix(true, false);
  const M = vis.matrixWorld, turned = _ahead.set(0, 0, 1).transformDirection(M) && Math.atan2(_ahead.x, _ahead.z);
  _inv.copy(M).invert();
  const fresh = !locked || stood !== vis; stood = locked ? vis : null;
  const off = [0, 0], gap = sole ? sole.gap : 0;
  for (let i = 0; i < 2; i++){
    const f = feet[i], w = restLocal(stance[i].x, stance[i].y, stance[i].z, i ? 1 : -1, _want).applyMatrix4(M);
    if (fresh){ f.at.copy(w); f.yaw = turned; f.t = -1; }
    else if (f.t < 0) off[i] = Math.max(Math.hypot(w.x - f.at.x, w.z - f.at.z) / STEP.off, Math.abs(wrap(turned - f.yaw)) / STEP.turn);
    else {
      f.t = Math.min(1, f.t + dt / STEP.time);
      const e = f.t * f.t * (3 - 2 * f.t);
      f.at.lerpVectors(f.from, w, e); f.at.y = w.y + Math.sin(Math.PI * f.t) * STEP.lift; f.yaw = f.fromYaw + wrap(turned - f.fromYaw) * e;
      if (f.t >= 1) f.t = -1;
    }
  }
  if (feet[0].t < 0 && feet[1].t < 0 && Math.max(...off) > 1){ const f = feet[off[0] >= off[1] ? 0 : 1]; f.t = 0; f.from.copy(f.at); f.fromYaw = f.yaw; }
  // the hips no higher than both legs can reach down from
  const reach = (DIM.thigh + DIM.shin) * 0.985;
  for (let i = 0; i < 2; i++){
    _foot.copy(feet[i].at).applyMatrix4(_inv); _hipAt.set(DIM.hipX * (i ? 1 : -1), -0.06, 0).applyQuaternion(R.hips.quaternion);
    const across = Math.hypot(_foot.x - _hipAt.x - R.hips.position.x, _foot.z - _hipAt.z - R.hips.position.z);
    R.hips.position.y = Math.min(R.hips.position.y, _foot.y - gap + Math.sqrt(Math.max(0.1, reach * reach - across * across)) - _hipAt.y);
  }
  for (let i = 0; i < 2; i++){
    const L = legs[i], f = feet[i];
    _foot.copy(f.at).applyMatrix4(_inv).sub(R.hips.position).applyQuaternion(_q.copy(R.hips.quaternion).invert());   // (into the hips' own frame, which the weight shift tips)
    const [hip, knee, roll] = solveLeg(_foot.z, _foot.y + 0.06 - gap, _foot.x - DIM.hipX * (i ? 1 : -1), 0);
    L.hip.rotation.set(hip, 0, roll); L.knee.rotation.set(knee, 0, 0);
    // the sole level, heading where the foot was put down: turned at the ankle against all that is above it
    _ahead.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)).transformDirection(_inv);
    _flat.setFromAxisAngle(UP, Math.atan2(_ahead.x, _ahead.z));
    L.ank.quaternion.copy(_q.copy(R.hips.quaternion).multiply(L.hip.quaternion).multiply(L.knee.quaternion).invert()).multiply(_flat);
  }
}
/* the Jedi turns until the blade is seen from the side, and never points it down the lens: how far round he stands for the blade
   as he holds it now. He faces the menu's side if he can */
const _edge = new THREE.Vector3();
let facing = null;
function faceBlade(dt){
  stage.updateMatrixWorld(true);
  _edge.set(0, 1, 0).transformDirection(fig.saberBladeRoot.matrixWorld).applyAxisAngle(UP, -table.rotation.y);
  let best = 1e9, to = 0;
  for (let y = -1; y <= 1.001; y += 0.05){
    const cost = Math.max(0, Math.abs(_edge.z * Math.cos(y) - _edge.x * Math.sin(y)) - 0.6) * 6 + Math.abs(y + 0.35) * 0.5 + (facing == null ? 0 : Math.abs(y - facing) * 0.25);
    if (cost < best){ best = cost; to = y; }
  }
  facing = facing == null ? to : facing + (to - facing) * Math.min(1, dt * 1.6);
  return facing;
}

/* ---------- THE STANCE CYCLE: the Jedi on the title screen cycles through the forms the save has unlocked, each in its
   own ready guard and footing (read from data/poses.js through the game's guardPose, so a retuned guard shows here too).
   Between two forms the Jedi eases out of the guard into the at-ease stand (JEDI_IDLE: saber low at the side) for a
   breath, then into the next form's guard. All the while the weight shifts slowly from foot to foot ---------- */
const FORM_FOR = 4.6, EASE_FOR = 2.2;   // seconds in each form's guard, and at ease between two of them
const idle = { on: false, id: null, ease: false, t: 0, crouch: 0, splay: 0, lead: 0 };
const IDLE_SWAY = { y: 0, z: 0, off: 0, moving: false };
const rotForms = () => Object.keys(FORMS).filter(id => FORMS[id].ready && stanceUnlocked(id) && !forkClosed(id, G.formFork));
function pickForm(id){
  Object.assign(idle, { id, ease: false, t: 0 });
  applySaberGrip(fig, formGrip(id, G.saberGrip), false);   // the hilt turns over in the hand if the grip changes
  setSaberStaff(fig, isStaff(id), false);
  const st = STANCES[id], crystal = fig.look.jedi.saber != null ? fig.look.jedi.saber : st && st.blade;   // the customizer's blade colour wins
  if (crystal != null){ fig.blade.glow.material.color.setHex(crystal); fig.blade.light.color.setHex(crystal); }
}
function toEase(){
  Object.assign(idle, { ease: true, t: 0 });
  applySaberGrip(fig, 'regular', false);   // at rest the blade hangs forward from the fist, whatever grip the form used
  setSaberStaff(fig, false, false);
  setSaberDual(fig, false, false);
}
function idleStart(){
  const list = rotForms(), F = FOOTWORK[FORM_OF[list[0]]] || FOOTWORK.niman;
  idle.on = true; idle.crouch = F.crouch; idle.splay = F.splay; idle.lead = F.lead || 0;
  releaseSaberPose(R, 1);   // the first guard seeds from the figure's own arm
  if (list.length){ applySaberGrip(fig, formGrip(list[0], G.saberGrip), true); pickForm(list[0]); }
  else { applySaberGrip(fig, 'regular', true); toEase(); }
}
function idleStop(){
  if (!idle.on) return;
  idle.on = false;
  releaseSaberPose(R, 1); R.chest.rotation.y = 0;
  applySaberGrip(fig, G.saberGrip, true);
  setSaberStaff(fig, false, false);
}
function idlePose(dt, t, shift){
  const list = rotForms();
  idle.t += dt;
  if (!list.length){ if (!idle.ease) toEase(); }
  else if (idle.ease ? idle.t > EASE_FOR : !list.includes(idle.id)) pickForm(list[(list.indexOf(idle.id) + 1) % list.length]);   // (indexOf −1 → the first)
  else if (!idle.ease && idle.t > FORM_FOR) toEase();
  const held = { node: fig.saberHand, root: fig.saberBladeRoot };
  IDLE_SWAY.y = Math.sin(t * 1.7) * 0.012; IDLE_SWAY.z = Math.sin(t * 0.45) * 0.02;   // the blade rides the breath and the weight shift
  let F;
  if (idle.ease){
    guardPose(dt, R, held, 'regular', 'niman', false, IDLE_SWAY, JEDI_IDLE, 0.5);   // an unhurried settle out of the guard
    F = IDLE_FEET;
  } else {
    const form = FORM_OF[idle.id], grip = formGrip(idle.id, G.saberGrip);
    guardPose(dt, R, held, grip, form, false, IDLE_SWAY, null, 0.7);
    F = FOOTWORK[(FOOTWORK_GRIP[grip] || {})[form] || form] || FOOTWORK.niman;   // (reverse-grip Niman stands on Djem So's feet)
  }
  applySaberPose(R, held, true, dt);
  R.head.rotation.y -= saberPose.gaze * R.chest.rotation.y;   // a side-on guard (Soresu) keeps its eyes on the foe
  // the footing eases from one stance's to the next; the feet take small steps after it (standFeet)
  const k = Math.min(1, dt * 3);
  idle.crouch += (F.crouch - idle.crouch) * k; idle.splay += (F.splay - idle.splay) * k;
  R.hips.position.y += idle.crouch * 0.8;
  idle.lead += ((F.lead || 0) - idle.lead) * k;
  stance[0].set(-idle.lead * 0.75, 0, -0.05 - idle.splay * 0.8); stance[1].set(idle.lead * 0.75, 0, 0.05 + idle.splay * 0.8);
}

// TEMPORARY flicker hunt: ?dbg=noink,noskin,noblade,nolight,nocull hides parts of the figure (not for merging)
const DBG = new Set((new URLSearchParams(location.search).get('dbg') || '').split(','));
let dbgDone = false;
/* the stand's lights: the place's own, by the hour it is there; a bench's room and the pictures (photograph) keep the studio's */
const STUDIO = { key: null, keyI: 1.5, from: [2.5, 5, 6], sky: 0x9fb4ff, ground: 0x1a1012, fill: 0.55, rim: null, rim2: null, rimI: 1.4, shade: 0 };
function lightStand(studio = !!kitOn){
  const who = recordOf(nextHero || shown || G.hero), T = THEMES[who], L = studio ? STUDIO : view.light(who);
  key.color.setHex(L.key ?? T.key); key.intensity = L.keyI; key.position.set(...L.from);
  fill.color.setHex(L.sky); fill.groundColor.setHex(L.ground); fill.intensity = L.fill;
  rimL.color.setHex(L.rim ?? T.rim); rimR.color.setHex(L.rim2 ?? T.glow); rimL.intensity = L.rimI; rimR.intensity = L.rimI * 0.85;
  if (!studio) spot.intensity = 0;
  ground.material.opacity = L.shade;
}
export function renderShowcase(dt){
  if (stageOpen()) return renderStage(dt, STAND_BLOOM);   // the saber builder, on a set of its own (ui/ceremony-stage.js)
  if (!dbgDone && shown){
    dbgDone = true;
    fig.group.traverse(o => {
      if (!o.isMesh) return;
      if (DBG.has('noink') && o.material && o.material.side === THREE.BackSide) o.visible = false;
      if (DBG.has('noskin') && o.isSkinnedMesh) o.visible = false;
      if (DBG.has('nocull')) o.frustumCulled = false;
    });
    if (DBG.has('noblade')){ fig.blade.blade.visible = false; fig.blade.glow.visible = false; }
    if (DBG.has('nolight')) fig.blade.light.visible = false;
  }
  // THE FIRST LAUNCH, IN PARALLEL: where programs can link off the main thread, every one the stand and the fight need is
  // handed over at once behind the loader, and nothing is drawn until they're in (a draw would wait on its own link).
  // Then the warm-ups below find them all linked and only upload buffers (engine/renderer.js compileAhead)
  if (aheadWarm === 0 && parallelCompile && !stageWarmed){
    aheadWarm = 1;
    if (!shown){ dress(G.hero); setTheme(G.hero, true); }
    const p = Promise.all([warmStandAhead(), compileLiveAhead()]).catch(() => {}).finally(() => { aheadWarm = 2; });
    holdBoot(p);
  }
  if (aheadWarm === 1) return;
  if (!warm){ warm = true; compileLive(); prewarmJudgeFX(); }   // keep the arena's shaders ready, so BEGIN doesn't hitch
  if (!shown){ dress(G.hero); setTheme(G.hero, true); }
  if (!pv.id) ownClothes();
  // (after the first dress, so it puts back the picked hero's own outfit; after a rebuild, once the picks settle and
  // with no swap, stance preview or kit on the stand, which a re-dress would undo)
  if (!standWarm && (!stageWarmed || (performance.now() >= warmAt && swapT < 0 && !pv.id && !kitOn && !rise.on))) warmStand();
  // hero picked → spin the stand once, swapping the figure at the brightest point of the beam
  if (G.hero !== shown && swapT < 0){ idleStop(); swapT = 0; nextHero = G.hero; setTheme(nextHero, false); }
  if (swapT < 0 && recordOf(shown) !== placed) setTheme(shown, false);   // (from the Jedi to Six and back: the same figure, another place)
  showLean(fig, shown, alignOf(shown));   // light or dark, on the stand too (game/lean-aura.js)
  let flare = 0, boost = 0;
  if (swapT >= 0){
    swapT += dt / SWAP;
    const s = Math.min(1, swapT);
    flare = Math.sin(s * Math.PI);
    boost = flare * 9;
    if (s >= 0.5 && shown !== nextHero) dress(nextHero);
    if (s >= 1) swapT = -1;
  }
  focus += ((pv.id ? 0.45 : focusTo) - focus) * Math.min(1, dt * 4);
  const f = focus * focus * (3 - 2 * focus);
  fitTop = fitTop ? fitTop + (figTop - fitTop) * Math.min(1, dt * 5) : figTop;
  near += (nearTo - near) * Math.min(1, dt * 5);
  R.head.getWorldPosition(_headAt); headY = headY ? headY + (_headAt.y + HEAD_MID - headY) * Math.min(1, dt * 5) : _headAt.y + HEAD_MID;
  const fit = closeUp(fitTop);
  // on the title screen the camera drifts slowly from side to side, so the place behind the figure has depth; while customizing (f)
  // it comes in close and the figure turns instead, to show every side
  const t = performance.now() / 1000, P = POSES[shown];
  const free = pv.id ? 0 : 1 - f, drift = view.still ? 0 : free;
  const cz = camZ + (fit.z - camZ) * f, eye = PED_H + LENS.eye, look = PED_H + LENS.look;
  cam.fov = LENS.fov + (28 - LENS.fov) * f; cam.near = Math.min(2.5, Math.max(0.6, cz - 1.2));   // (up close the near edge comes in with the camera)
  aim(f); cam.updateProjectionMatrix();
  cam.position.set(Math.sin(t * DRIFT_RATE) * DRIFT * drift, eye + (fit.y - eye) * f + Math.sin(t * DRIFT_RATE * 1.7) * 0.05 * drift, cz);
  cam.lookAt(0, look + (fit.look - look) * f, 0);
  const home = shown === 'jedi' && facing != null ? facing : FACE;
  if (pv.id) table.rotation.y = 0.5;   // three-quarter view, not turning: the cuts are what is on show
  else {
    if (turning && nearTo > 0.6 && !settle && focusTo){ const was = Math.sin(sway); sway += SWAY_HEAD.rate * dt; spin += (Math.sin(sway) - was) * SWAY_HEAD.far; }
    else if (turning && !settle) spin += TURN * f * dt;
    spin += boost * dt;
    if (settle && focusTo && swapT < 0){   // round to the front, then on as it was
      const off = Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin;
      spin += off * Math.min(1, dt * 4); if (Math.abs(off) < 0.03) settle = false;
    }
    // back on the title screen (after customizing, or the swap's spin) the figure settles to face the front again
    if (swapT < 0 && free > 0.5){ const round = Math.round(spin / (Math.PI * 2)) * Math.PI * 2; spin += (round - spin) * Math.min(1, dt * 1.6 * free); }
    table.rotation.y = home * free + spin;
  }
  const risen = rise.on ? riseLens(dt) : 0; table.rotation.y += risen;
  // a slow breath, the head looking about, and the weight shifting from foot to foot, so the figure isn't a statue
  const shift = Math.sin(t * 0.45);
  R.torso.rotation.x = P.torso[0] + Math.sin(t * 1.7) * 0.025;
  R.torso.rotation.z = (P.torso[2] || 0) - shift * 0.025;
  R.head.rotation.y = P.head[1] + Math.sin(t * 0.6) * 0.1;
  R.hips.position.y = hipsY + (P.drop || 0) + Math.sin(t * 1.7) * 0.008 - Math.abs(shift) * 0.012;
  R.hips.rotation.z = shift * 0.035;
  if (pv.id) previewPose(dt);
  else if (shown === 'jedi' && swapT < 0){
    if (!idle.on) idleStart();
    idlePose(dt, t, shift);
  } else if (!pv.id){
    stance[0].set(P.legL.hip[0], P.legL.knee[0], P.legL.hip[2]); stance[1].set(P.legR.hip[0], P.legR.knee[0], P.legR.hip[2]);
  }
  if (!pv.id && shown === 'jedi' && swapT < 0 && free > 0.5) faceBlade(dt); else if (shown !== 'jedi') facing = null;
  standFeet(dt, !risen && !pv.id && swapT < 0 && free > 0.98 && Math.abs(spin % (Math.PI * 2)) < 0.02);
  holdHands(fig, dt);   // the fingers close on what the figure holds
  stepCloth(fig, dt, PED_H);
  blink(fig, dt);   // and a blink now and then (model/life.js)
  updateCpuSkin();
  measureSoles();
  shadeFeet();
  // the stand's lights follow the hero colour
  accent.lerp(tmpC.setHex(THEMES[recordOf(nextHero || shown)].glow), Math.min(1, dt * 5));
  ringOn += ((turning ? 1 : 0) - ringOn) * Math.min(1, dt * 6);   // (no turntable, no ring)
  const ring = Math.max(f * ringOn, flare);
  glowMat.color.copy(accent).multiplyScalar(2.2 + flare * 4); glowMat.opacity = ring;
  ticks.material.color.copy(accent); ticks.material.opacity = ring * 0.7;
  rimRing.visible = ticks.visible = !kitOn && ring > 0.01;
  beam.material.color.copy(accent); beam.material.opacity = flare * 0.4;
  spot.intensity = (17 + flare * 16) * (kitOn ? kitSet(kitOn, PED_H).spot : 1);
  view.step(t, dt, SWAP);
  lightStand();
  if (kitOn) kitSet(kitOn, PED_H).step(dt, t);
  renderPass.scene = stage; renderPass.camera = cam;
  // under the stand's spotlight a pale skin or white tunic lands near full brightness and the bloom set for
  // sabers and bolts would halo it; on the stand only light sources (blade, rings, beam) should glow
  // (and the stand keeps its own bloom strength whatever the arena behind the menu set, see setSceneGlow)
  const th = bloomPass.threshold, st = bloomPass.strength; bloomPass.threshold = STAND_BLOOM; bloomPass.strength = 0.82;
  standPost(true);   // no ambient occlusion or arena colour grade on the stand
  // THE RIM: the Ink surfaces' edge light (model/styles.js) turned up and tinted the hero colour for the stand, so the
  // figure's outline catches the backdrop's light instead of reading as a flat cut-out; the arena's own is put back
  const rimWas = inkRim.value; _sky.copy(hemi.color);
  inkRim.value = STAND_RIM; hemi.color.copy(accent);
  const heroWas = heroRim.value; heroRim.value = 1;   // (the stand's own rim, not the arena's hero boost)
  composer.render();
  heroRim.value = heroWas; inkRim.value = rimWas; hemi.color.copy(_sky);
  standPost(false);
  bloomPass.threshold = th; bloomPass.strength = st;
  renderPass.scene = scene; renderPass.camera = camera;
}
// (for tests: tools/smoke/menus.mjs) each foot's lowest point over the ground and how far its sole is from level, the blade's lean toward the lens, the place shown
export function standInfo(){
  stage.updateMatrixWorld(true);
  const p = new THREE.Vector3(), low = footLows();
  return { low, tilt: [R.legL, R.legR].map(L => Math.acos(Math.min(1, Math.abs(_edge.set(0, 1, 0).transformDirection(L.ank.matrixWorld).y)))), step: feet.map(f => f.t), at: feet.map(f => f.at.toArray()),
    blade: shown === 'jedi' ? Math.abs(p.set(0, 1, 0).transformDirection(fig.saberBladeRoot.matrixWorld).z) : 0, form: idle.ease ? 'ease' : idle.id, hero: shown, night: homeNight(recordOf(shown)), seen: view.seen(),
    turn: table.rotation.y, near, ring: rimRing.visible ? glowMat.opacity : 0, lit: !!fig.blade && fig.blade.blade.visible, pack: !!fig.jetGlow };
}
export function leaveShowcase(){ warm = false; }   // the next visit re-warms (a new run builds a new arena)

/* ---------- PICTURES OF ONE PART (ui/prize-shots.js, for the results screen): close-ups drawn off screen under the stand's
   lights. They are taken here because every program these surfaces need is already linked for the stand: a renderer of
   their own would compile them all over again. The figure is one built for the moment, so the stand's own keeps its look,
   its pose and its cloth, and nothing of the arena's or the composer's is touched ---------- */
const shotCam = new THREE.PerspectiveCamera(22, 1, 0.05, 20), _at = new THREE.Vector3(), _off = new THREE.Vector3();
// hero: whose lights, and whose outfit · look: what the figure wears (player/mesh.js lookOf) · subject: a weapon to stand there instead, once · a view's deep: m in front of the middle it still sees (1.4)
// posed ({ group, keep: it is asked for again and again (ui/keepsake-view.js) } in the world, its middle at the origin) · paper: the backdrop, a texture · size: px, square
// views: [{ on: a joint of the rig (or none: the subject), off: [x, y, z] from it as the camera sees it, turn: how far the
//   figure is turned, high: how far above it the camera stands, tall: how much of it the picture holds }]
// develop: takes the first view its own way, handed { stage, cam, figure, lights }, and gives back what is returned here (ui/portrait-art.js)
// → one <canvas> a view
const EASY = { armR: { sh: [0.04, 0, 0.2], el: [-0.22, 0, -0.09] }, armL: { sh: [0.04, 0, -0.2], el: [-0.22, 0, 0.09] } };   // the Jedi's arms at his sides, no saber
let film = null;   // (the target a kept subject is drawn to, over and over)
export const doneWith = (group) => retire(group);   // (a subject with `keep`, once nobody will ask for it again)
export function photograph({ hero, look, subject = null, paper = null, size = 208, views, saber = false, develop = null }){
  if (fig.aurora) fig.aurora.visible = false;   // (a card's picture is of the outfit alone; the next frame of the stand lights it again)
  const keep = { ...fig }, was = { R, hipsY, cpuSkinned, shown, rifleOn, figTop, standWarm, warmAt, bg: stage.background, turn: table.rotation.y, group: fig.group.visible, spot: spot.intensity };
  const hid = [...STAND_BITS, ...kitSets().flatMap(k => [k.room, k.pad])].filter(o => o.visible);
  const target = renderer.getRenderTarget(), rim = inkRim.value, own = heroRim.value; _sky.copy(hemi.color);
  // (8-bit and sRGB: the picture comes out as the page shows it. The game's tone mapping is its post's own, so the lights are
  // brought down to where a white plate stays short of blown out)
  const kept = subject && subject.keep, rt = kept && film && film.width === size ? film : new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, samples: 4, colorSpace: THREE.SRGBColorSpace });
  const lit = [key, rimL, rimR].map(l => [l, l.intensity]), keyAt = key.position.clone(), out = [];
  try {
    for (const o of hid) o.visible = false;
    lightStand(true); key.color.setHex(THEMES[hero].key); rimL.color.setHex(THEMES[hero].rim); rimR.color.setHex(THEMES[hero].glow);
    for (const [l, n] of [[key, 1.5], [rimL, 1.6], [rimR, 1.2]]) l.intensity = n * 0.72;
    spot.intensity = subject ? 0 : 9;
    stage.background = paper;
    if (subject){ fig.group.visible = false; stage.add(subject.group); }
    else {
      fig.group.visible = true; fig.group.remove(fig.vis); fig.vis = null; rifleOn = false;
      build(null, look, hero); dress(hero, false);
      // at ease with empty hands: no gun, and no saber unless it's asked for, across what the picture is of
      const P = hero === 'jedi' && !saber ? EASY : POSES[hero];
      if (P === EASY) fig.saberHand.visible = false;
      for (const a of ['armL', 'armR']){ R[a].sh.rotation.set(...P[a].sh); R[a].el.rotation.set(...P[a].el); }
      fig.pistols.L.visible = fig.pistols.R.visible = false;
      stage.updateMatrixWorld(true); holdHands(fig, 1); settleCloth(fig); updateCpuSkin();
    }
    inkRim.value = STAND_RIM; heroRim.value = 1; hemi.color.setHex(0xdfe8f2).lerp(tmpC.setHex(THEMES[hero].glow), 0.3);   // (a part shows its own colours: only a touch of the hero's light)
    const px = new Uint8Array(size * size * 4);
    for (const v of views){
      table.rotation.y = v.turn || 0;
      stage.updateMatrixWorld(true);
      if (v.on && !subject) v.on.split('.').reduce((o, k) => o[k], R).getWorldPosition(_at); else _at.set(0, 0, 0);
      _at.add(_off.set(...(v.off || [0, 0, 0])));
      const far = v.tall / 2 / Math.tan(THREE.MathUtils.degToRad(shotCam.fov / 2)), up = v.high || 0;
      shotCam.near = Math.max(0.05, far - (v.deep || 1.4)); shotCam.far = far + 3; shotCam.updateProjectionMatrix();
      shotCam.position.set(_at.x, _at.y + Math.sin(up) * far, _at.z + Math.cos(up) * far);
      shotCam.lookAt(_at);
      if (develop) return develop({ stage, cam: shotCam, figure: fig.vis, lights: { key, rimL, rimR, spot } });
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, shotCam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d'), im = x.createImageData(size, size);
      for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);   // (a target reads bottom up)
      x.putImageData(im, 0, 0);
      out.push(c);
    }
  } finally {
    renderer.setRenderTarget(target);
    if (!kept) rt.dispose(); else if (rt !== film){ if (film) film.dispose(); film = rt; }
    inkRim.value = rim; heroRim.value = own; hemi.color.copy(_sky);
    for (const [l, n] of lit) l.intensity = n;
    key.position.copy(keyAt); stage.overrideMaterial = null; shotCam.clearViewOffset();
    if (subject){ stage.remove(subject.group); if (!kept) retire(subject.group); }
    else if (fig.vis !== keep.vis){
      if (fig.vis){ fig.group.remove(fig.vis); retire(fig.vis); }
      for (const k of Object.keys(fig)) if (!(k in keep)) delete fig[k];
      Object.assign(fig, keep); fig.group.add(fig.vis);
    }
    ({ R, hipsY, cpuSkinned, shown, rifleOn, figTop, standWarm, warmAt } = was);
    stage.background = was.bg; table.rotation.y = was.turn; fig.group.visible = was.group; spot.intensity = was.spot;
    for (const o of hid) o.visible = true;
    if (shown) lightStand();
  }
  return out;
}
