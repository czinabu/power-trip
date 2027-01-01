// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CUTSCENES: short in-engine scenes in the campaign and the missions (their words: data/cutscenes.js). A scene is a run of
// shots: the lens eases from one spot to another around the hero, a spot on the field or an actor (a stand-in figure that
// walks on, or a foe already there), with a line of dialogue or a title under a letterbox. The fight holds still while one
// plays (in co-op, the host's foes hold for both heroes), the hero idles. A tap of Space (or Enter, or a pad's A) moves on
// to the next line; holding it (or a pad's MENU) skips the whole scene. In co-op a skip is a vote: the scene ends once
// everyone watching it has asked to skip (skipping below).
//
// Who calls what: game/campaign.js plays a chapter's opening when its card closes, game/mission.js a duel's entrance
// before its foe steps in, game/flow.js the boss's arrival on Exegol. Anything else plays a SCENES entry by id.

import { logLine } from './story-log.js';
import { farVoice, voiceFrom, markVoice, openComm } from './voice-from.js';
import { splitSay, pieceAt, rowsWide } from '../ui/subtitles.js';
import { sayPlacer, bySpeaker, SAY } from '../ui/scene-say.js';
import { headOf, facesOf, inPicture, comlinkAt, across, whoSays, boxesOf } from './say-place.js';
import * as THREE from 'three';
import { camera, scene, MARKS } from '../engine/renderer.js';
import { G, shared, player, isGunner, isTrooper, bolts, enemies } from '../state.js';
import { VOICE, storyHero } from '../data/campaign.js';
import { MANDO_BOSS, MANDO_CAST } from '../data/campaign-mando.js';
import { JEDI_BOSS, JEDI_DUELS, JEDI_CAST } from '../data/campaign-jedi.js';
import { storyWords } from './choices.js';
import { playerPos, stance, fwd, rightV } from '../player/helpers.js';
import { animatePlayer } from '../player/animation.js';
import { stowForScene, endSceneDraw, sceneStow, sceneRestore, sceneHands, sceneHandsBack, bladeLit, canSceneLight, sceneLight, stepSceneLight, igniteKey } from '../player/holster.js';
import { syncOffSaber } from '../player/model/weapons.js';
import { socketOf } from '../player/model/newman/gunner.js';
import { stowFoe, standFoe, drawFoe, stepFoe, endFoe } from './duel-draw.js';
import { namedForm } from '../enemies/foeform.js';
import { BOSS_FORM } from '../data/foe-forms.js';
import { cameraClearance, sightClear, propsNear, updatePropFade } from '../world/camblock.js';
import { findClearSpawn, groundAt, segBlockedBySolids, spotBlocked } from '../world/collision.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { foeType } from '../enemies/look.js';
import { wear } from '../enemies/wear.js';
import { castId, masterBlade } from '../data/saber-cast.js';
import { namedDress, shownName } from '../data/named-looks.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { resetCameraRig, updateCamera } from '../engine/camera.js';
import { net, on, send, connected, guestSlots } from '../net/session.js';
import { nameOf } from '../net/names.js';
import { coopRun } from '../net/run.js';
import { allies, restSquad } from '../allies/squad.js';
import { takeLine, endLine } from '../player/anim/acting.js';
import { CUT, OPENINGS, DUELS, BOSS, SCENES } from '../data/cutscenes.js';
import { VEXIS, MAGISTRATE, MARSHAL_BOSS } from '../data/bosses.js';
import { missionState } from './mission.js';
import { makeFigure, stepFigure, dropFigure, castOf, girthOf } from './cast.js';
import { keepCast, updateOnSet, onSetGroups } from './onset.js';
import { STAGE } from '../data/cutscene-stage.js';
import { chapterOrder, storyVoice } from '../data/campaign.js';
import { meetNamed } from './codex.js';
import { TAUNTS } from '../data/duel-taunts.js';
import { settleHero, prepScene, blockScene, unblockScene, matesAround, sizeOf, BLOCK, spaceFor, keepApart, heroOff } from './blocking.js';
import { MUSIC } from '../audio/music.js';
import { mood, heroBladeAt, heroBladeHex } from '../fx/mood-light.js';
import { keyMeans } from '../engine/rebind.js';
import { litBlade } from './duel-draw.js';
import { shipShots, dropShip } from './ship-shots.js';
import { openingPicture, giantPicture, pictureAt, openFrom, pictureShot, gliding } from './first-picture.js';
import { OPEN, GIANT } from '../data/first-picture.js';
import { styleOf, KEY_LINES, KEY_FEEL } from '../data/scene-style.js';
import { feelingOf } from '../data/feelings.js';
import { camItself, CAM_SWAY } from '../data/camera-style.js';

const hero = () => isGunner() ? 'mando' : 'jedi';
const pick = (v) => v && typeof v === 'object' && !Array.isArray(v) ? (v[G.hero] !== undefined ? v[G.hero] : v[hero()]) : v;
const ease = (t) => t * t * (3 - 2 * t);
const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

/* ---------- the frame: letterbox, title, subtitle, skip hint ---------- */
const el = document.createElement('div');
el.id = 'cutscene';
el.innerHTML = '<div class="cs-bar top"></div><div class="cs-bar bot"></div>' +
  '<div class="cs-title"><div class="cs-k"></div><div class="cs-h"></div><div class="cs-p"></div><div class="cs-e"></div></div>' +
  '<div class="cs-line"><div class="cs-who"></div><div class="cs-say"></div></div><div class="cs-mark"><i></i></div>' +
  '<div class="cs-where"></div><div class="cs-goal"><div class="cs-gk">OBJECTIVE</div><div class="cs-gh"></div></div>' +
  '<div class="cs-draw"></div>' +
  '<div class="cs-skip"><svg class="cs-ring" viewBox="0 0 20 20"><circle class="bg" cx="10" cy="10" r="8"/>' +
  '<circle class="fg" cx="10" cy="10" r="8"/></svg><span class="cs-sk"></span><div class="cs-vote"></div></div>';
document.body.appendChild(el);
el.style.setProperty('--bars', (CUT.bars * 100) + 'vh');
const $ = (c) => el.querySelector(c);

/* ---------- the scene playing now ---------- */
const C = { on: false, key: '', shots: [], i: 0, t: 0, actors: [], kept: [], twins: [], keepYaw: null, heroYaw: 0, mark: null, onDone: null, fade: 0, ending: false, shown: null };
export const sceneOn = () => C.on;
export const onStage = () => C.actors.map(a => a.g);   // (the cast: game/first-picture.js keeps clear of them)
export const inCast = (name) => C.on && C.actors.some(a => a && a.name === name);   // (somebody the field has too, a boy on a wing, say, isn't there twice: game/finding.js)
// scenes already seen on this visit: a retry after a death doesn't replay them (cleared when a chapter or mission starts afresh)
const seen = new Set();
export function resetScenes(){ seen.clear(); }

// how long a line holds: long enough to read
const lineTime = (line) => line ? Math.max(CUT.minLine, String(line[1]).length / CUT.readRate + 1.0) : 0;

/* ---------- actors: a stand-in figure (built from a foe type), or something already on the field ---------- */
// things already on the field a scene can frame by name: each returns its group (looked up when a scene starts, never at load)
const binders = {
  boss: () => (shared.boss && shared.boss.group) || (shared.finale && shared.finale.group),
  quarry: () => { const M = missionState(); return M.quarry && M.quarry.g; },   // the chase's quarry, where it stands
};
export function bindActor(name, fn){ binders[name] = fn; }
function makeActor(def, x, z, yaw){
  // (in the mission's uniform: enemies/look.js) (a saber wielder in its own face and clothes: data/saber-cast.js)
  const base = foeType(ENEMY_TYPES[def.foe] ? def.foe : 'duelist', !!def.name);
  const dress = def.dress || namedDress(def.name), g = buildEnemyMesh(dress ? { ...base, ...dress } : base, { look: castId(def.name, def.mid) });   // (dress: a named foe's own model)
  const look = g.userData.look;
  g.scale.multiplyScalar(def.scale || 1);
  if (def.tint != null && g.userData.bodyMat && !look && !dress) g.userData.bodyMat.color.lerp(new THREE.Color(def.tint), 0.5);
  if (def.blade != null && g.userData.bladeGlow) g.userData.bladeGlow.material.color.setHex(masterBlade(look, def.blade));   // a form master's blade (game/mission.js)
  wear(def.name, g);   // (what it has hung on itself: enemies/wear.js)
  g.position.set(x, groundAt(x, z, 3.2), z); g.rotation.y = yaw;
  scene.add(g);
  return { g, own: true, scale: def.scale || 1, name: def.name || '', walk: null, atEase: false };
}
function boundActor(name){
  const g = binders[name] && binders[name]();
  return g ? { g, own: false, scale: g.scale.x || 1, name: '', walk: null, bind: name } : null;
}
// the actor walks from where it stands to (x, z) over `t` seconds, then turns to the hero
function walkTo(a, x, z, t){ a.walk = { x0: a.g.position.x, z0: a.g.position.z, x1: x, z1: z, t, k: 0 }; }
// where a walk to the mark (x, z) starts: `dist` off along `yaw`, or whichever way round (else closer in) has nothing solid
// on the line for a body to pass through
function walkFrom(x, z, yaw, dist){
  for (const d of [dist, dist * 0.7, dist * 0.45]) for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3]){
    const sx = Math.sin(yaw + da), cz = Math.cos(yaw + da), [hx, hz] = HALF();
    if (Math.abs(x + sx * d) > hx || Math.abs(z + cz * d) > hz) continue;
    let ok = true;
    for (let s = d; s > 0.9 && ok; s -= 0.3) ok = !spotBlocked(x + sx * s, z + cz * s, 0.55);   // (the mark itself is the scene's own)
    if (ok) return { x: x + sx * d, z: z + cz * d };
  }
  return { x, z };   // (hemmed in: it's standing there already)
}
function updateActor(a, dt){
  if (!a.g) return;   // (gone from the set)
  stepFoe(a, dt);   // a duellist drawing at the scene's end (game/duel-draw.js)
  if (a.kind){ stepFigure(a, dt); return; }   // one of the story's cast (game/cast.js)
  if (!a.own){ const g = a.bind && binders[a.bind] && binders[a.bind](); if (g) a.g = g; }   // (a foe on the field keeps its pose, and only turns to you)
  const g = a.g, pp = playerPos();
  if (!a.own){ const want = yawTo(g.position.x, g.position.z, pp.x, pp.z); g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 4);
    if (a.draw && a.draw.kind === 'saber'){ updateLegs(a, g, dt, 'ground'); updateUpper(a, g, dt, pp); }   // (one that draws a blade stands and moves as a stand-in does)
    return; }
  if (a.walk){
    const w = a.walk;
    w.k = Math.min(1, w.k + dt / w.t);
    const k = w.k < 1 ? w.k : 1;
    g.position.x = w.x0 + (w.x1 - w.x0) * k; g.position.z = w.z0 + (w.z1 - w.z0) * k;
    if (w.k < 1) g.rotation.y = yawTo(w.x0, w.z0, w.x1, w.z1);
    else a.walk = null;
  } else {
    const want = yawTo(g.position.x, g.position.z, pp.x, pp.z);
    g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 4);
  }
  g.position.y += (groundAt(g.position.x, g.position.z, g.position.y + 0.6) - g.position.y) * Math.min(1, dt * 12);   // up and down steps
  updateLegs(a, g, dt, 'ground');
  updateUpper(a, g, dt, pp);
}
function dropActors(){
  player.talking = false; endLine(player);
  for (const a of C.actors) if (a.g){ a.g.userData.talk = false; endLine(a.target || a.g.userData); }
  // whoever stays on set (data/cast.js `stays`: the story's voice, there in person) is handed to game/onset.js, which keeps
  // them on the field behind the hero; the rest go
  // (one who fights beside you, back from a scene without cuts: from where their figure stood, so nobody pops)
  if (C.one) for (const m of C.twins){ const a = !m.net && m.def.aide && C.actors.find(a => a.name === m.def.name && a.g); if (a){ m.group.position.copy(a.g.position); m.group.rotation.y = a.g.rotation.y; } }
  const stay = [...C.kept, ...C.actors.filter(a => a.stays && a.g)];
  for (const a of C.actors){ if (a.stays) continue; if (a.kind) dropFigure(a); else if (a.own) scene.remove(a.g); }
  C.actors = []; C.kept = [];
  if (stay.length) keepCast(stay, C.keepYaw, !!C.one);   // (a scene without cuts leaves them where they stand: no pop)
}
// the cast leaves the set (the objective's look out over the field doesn't want them in it): a cut hides it (anyone who
// stays is only hidden: they are back, behind the hero, when the scene hands back)
function dropCast(){
  C.actors = C.actors.map(a => {
    if (!a.kind) return a;
    if (a.stays){ a.g.visible = false; a.talk = false; C.kept.push(a); } else dropFigure(a);
    return { g: null, gone: true };
  });
}

/* ---------- anchors: what a shot's lens circles. Each gives a spot and the way it faces ---------- */
const P = new THREE.Vector3(), L = new THREE.Vector3();
// eye level (world height) of the hero or an actor: off its head joint, so a close frames the face whatever its size
const EV = new THREE.Vector3();
function eyeOf(a){
  if (a === 'hero'){ if (player.rig && player.rig.head){ player.rig.head.getWorldPosition(EV); return EV.y + 0.18; } return playerPos().y + 2.1; }
  const head = a.kind === 'hero' ? a.target.rig.head : a.g && a.g.userData.head;
  if (head){ head.getWorldPosition(EV); return EV.y + (a.kind === 'hero' ? 0.18 : 0.12) * (a.scale || 1); }
  return a.g.position.y + 1.72 * (a.scale || 1);
}
function anchor(on){
  if (on === 'hero'){ const p = playerPos(); return { x: p.x, y: p.y, z: p.z, yaw: C.heroYaw, eye: eyeOf('hero') }; }
  if (on === 'mark') return { x: C.mark.x, y: 0, z: C.mark.z, yaw: C.mark.yaw };
  if (on === 'pair'){   // the hero and the one they talk to, side by side: the middle of them, facing across the line between them
    const p = playerPos(), b = C.actors[C.pair || 0];
    if (!b || !b.g) return anchor('hero');
    const q = b.g.position;
    return { x: (p.x + q.x) / 2, y: Math.min(p.y, q.y), z: (p.z + q.z) / 2, yaw: yawTo(p.x, p.z, q.x, q.z) + Math.PI / 2, eye: (eyeOf('hero') + eyeOf(b)) / 2 };
  }
  const a = C.actors[on === 'actor' ? 0 : on] || C.actors[0];
  if (!a || !a.g) return anchor('hero');
  const g = a.g.position, p = playerPos();
  return { x: g.x, y: g.y, z: g.z, yaw: yawTo(g.x, g.z, p.x, p.z), scale: a.scale, get eye(){ return eyeOf(a); } };
}
// where a shot looks: { on, h } a height over an anchor, or { on, ahead, h } a point that far along the anchor's facing
function lookPoint(look, out){
  const a = anchor(look.on), s = look.on === 'hero' || look.on === 'mark' || look.on === 'pair' ? 1 : (a.scale || 1);
  const f = look.ahead || 0;
  return out.set(a.x + Math.sin(a.yaw) * f, look.eye ? a.eye + look.h * (look.sized ? s : 1) : a.y + look.h * s, a.z + Math.cos(a.yaw) * f);   // (look.eye: h is over or under eye level)
}

/* ---------- building shots ---------- */
// can a lens stand at (x, y, z) and see the point (ax, ay, az)? 0 (no) to 1 (a clear view): inside the arena's walls,
// out of every prop (lensFits), and nothing solid between (sees)
const HALF = () => [shared.arenaHalf - 0.6, (shared.arenaHalfZ || shared.arenaHalf) - 0.6];
const lensView = (ax, ay, az, x, y, z) => lensFits(ax, ay, az, x, y, z) ? sees(ax, ay, az, x, y, z) : 0;
function lensFits(ax, ay, az, x, y, z){
  const [hx, hz] = HALF();
  return Math.abs(x) <= hx && Math.abs(z) <= hz && cameraClearance(ax, ay, az, x, y, z) >= 0.999;
}
function sees(ax, ay, az, x, y, z){
  const k = sightClear(ax, ay, az, x, y, z, isNear(ax, az, x, z) ? near.props : undefined);
  return k < 0.98 ? k : rayClear(ax, ay, az, x, y, z);
}
// ...and nothing else drawn in the way either: a canyon wall, a building or a ship's hull isn't a prop (a ray through the
// scene; the hero, the cast and anything see-through don't count)
// (every lens tried is a few rays, so the scenery round the hero is gathered once a scene, as plain triangles, sorted into
// squares on the ground: a ray only asks the ones it passes over. Through the whole map's meshes it took a tenth of a
// second on the big maps, and a hitch at every cut)
const NEAR = 18;   // (m round the hero: a longer look than this, the opening's wide, goes through the scene as it is)
const CELL = 1.5, CELLS = Math.ceil(NEAR * 2 / CELL);
let near = null;
export function newPlace(){ near = null; }   // (another map is up)
const solidMat = (m) => m && ![].concat(m).some(mm => mm.transparent || mm.depthWrite === false);
const people = () => new Set([player.group, ...C.actors.map(a => a.g), ...(C.building || []), ...onSetGroups(), ...allies.map(a => a.group), ...enemies.map(e => e.group), shared.boss && shared.boss.group].filter(Boolean));
const within = (o, set) => { for (; o; o = o.parent) if (set.has(o)) return true; return false; };
function gatherNear(){
  const c = playerPos(), skip = people(), all = [], tris = [], M = new THREE.Matrix4(), I = new THREE.Matrix4(), S = new THREE.Sphere(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  scene.updateMatrixWorld();
  scene.traverseVisible(o => {
    if (!o.isMesh || o.isSkinnedMesh || !solidMat(o.material) || within(o, skip)) return;
    const g = o.geometry, pos = g.attributes.position, ix = g.index; if (!pos) return;
    all.push(o);
    if (!g.boundingSphere) g.computeBoundingSphere();
    const side = [].concat(o.material)[0].side, n = Math.min(ix ? ix.count : pos.count, g.drawRange.start + g.drawRange.count);
    for (let k = 0, K = o.isInstancedMesh ? o.count : 1; k < K; k++){
      M.copy(o.matrixWorld); if (o.isInstancedMesh){ o.getMatrixAt(k, I); M.multiply(I); }
      S.copy(g.boundingSphere).applyMatrix4(M);
      if (S.center.distanceTo(c) > S.radius + NEAR) continue;
      const flip = M.determinant() < 0 ? -1 : 1;
      for (let t = g.drawRange.start; t + 2 < n; t += 3){
        a.fromBufferAttribute(pos, ix ? ix.getX(t) : t).applyMatrix4(M); b.fromBufferAttribute(pos, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(M); d.fromBufferAttribute(pos, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(M);
        if (Math.min(a.x, b.x, d.x) > c.x + NEAR || Math.max(a.x, b.x, d.x) < c.x - NEAR || Math.min(a.z, b.z, d.z) > c.z + NEAR || Math.max(a.z, b.z, d.z) < c.z - NEAR || Math.min(a.y, b.y, d.y) > c.y + 9) continue;
        tris.push(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, d.x - a.x, d.y - a.y, d.z - a.z, side === THREE.DoubleSide ? 0 : (side === THREE.BackSide ? -1 : 1) * flip);
      }
    }
  });
  // which of them stand over each square (one that spans several is listed in each)
  const T = new Float32Array(tris), at = new Uint32Array(CELLS * CELLS + 1), cell = (v, o) => Math.max(0, Math.min(CELLS - 1, Math.floor((v - o + NEAR) / CELL)));
  const over = (i, fn) => {
    const x = T[i], z = T[i + 2], x1 = x + T[i + 3], z1 = z + T[i + 5], x2 = x + T[i + 6], z2 = z + T[i + 8];
    const a0 = cell(Math.min(x, x1, x2), c.x), a1 = cell(Math.max(x, x1, x2), c.x), b0 = cell(Math.min(z, z1, z2), c.z), b1 = cell(Math.max(z, z1, z2), c.z);
    for (let p = a0; p <= a1; p++) for (let q = b0; q <= b1; q++) fn(p * CELLS + q);
  };
  for (let i = 0; i < T.length; i += 10) over(i, (k) => at[k + 1]++);
  for (let k = 0; k < CELLS * CELLS; k++) at[k + 1] += at[k];
  const of = new Uint32Array(at[CELLS * CELLS]), lo = new Float32Array(of.length), hi = new Float32Array(of.length), n = at.slice();
  for (let i = 0; i < T.length; i += 10){
    const y = T[i + 1], y1 = y + T[i + 4], y2 = y + T[i + 7], y0 = Math.min(y, y1, y2) - 1e-3, y3 = Math.max(y, y1, y2) + 1e-3;
    over(i, (k) => { const j = n[k]++; of[j] = i; lo[j] = y0; hi[j] = y3; });
  }
  return { t: performance.now(), x: c.x, z: c.z, tris: T, at, of, lo, hi, all, props: propsNear(c.x, c.z, NEAR) };
}
// is a line between these two spots on the ground inside what was gathered? (gathered afresh when the hero has moved on)
function isNear(ax, az, x, z){
  const p = playerPos();
  if (!near || (!C.on && performance.now() - near.t > 1000) || Math.hypot(near.x - p.x, near.z - p.z) > 1) near = gatherNear();
  return Math.max(Math.hypot(x - near.x, z - near.z), Math.hypot(ax - near.x, az - near.z)) < NEAR - 0.5;
}
// everything solid drawn, the people in it aside: what can stand between a lens and something far off (world/giants.js)
export function scenery(){ const p = playerPos(); isNear(p.x, p.z, p.x, p.z); return near.all; }
const ray = new THREE.Raycaster(), RA = new THREE.Vector3(), RD = new THREE.Vector3();
export function rayClear(ax, ay, az, x, y, z){
  RA.set(ax, ay, az); RD.set(x - ax, y - ay, z - az);
  const len = RD.length() + 0.4;   // (a little past the lens: it can't sit inside a wall either)
  if (len < 0.5) return 1;
  RD.normalize();
  if (isNear(ax, az, x, z)){
    const T = near.tris, lo = near.lo, hi = near.hi, dx = RD.x, dy = RD.y, dz = RD.z, gx = (ax - near.x + NEAR) / CELL, gz = (az - near.z + NEAR) / CELL; let hit = len;
    // square by square along the ground under it, till it has hit something nearer than the next one
    let cx = Math.floor(gx), cz = Math.floor(gz), out = 0;
    const kx = CELL / Math.abs(dx || 1e-9), kz = CELL / Math.abs(dz || 1e-9);
    let nx = (dx > 0 ? cx + 1 - gx : gx - cx) * kx, nz = (dz > 0 ? cz + 1 - gz : gz - cz) * kz;
    while (out < hit && cx >= 0 && cz >= 0 && cx < CELLS && cz < CELLS){
      const y0 = ay + dy * out, y1 = ay + dy * Math.min(hit, nx, nz), ylo = Math.min(y0, y1), yhi = Math.max(y0, y1);   // (how high it runs over this square)
      for (let j = near.at[cx * CELLS + cz], J = near.at[cx * CELLS + cz + 1]; j < J; j++){   // (Moller-Trumbore)
        if (lo[j] > yhi || hi[j] < ylo) continue;
        const i = near.of[j], ux = T[i + 3], uy = T[i + 4], uz = T[i + 5], vx = T[i + 6], vy = T[i + 7], vz = T[i + 8];
        const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-9 || det * T[i + 9] < 0) continue;
        const sx = ax - T[i], sy = ay - T[i + 1], sz = az - T[i + 2], u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (vx * qx + vy * qy + vz * qz) / det;
        if (t > 0.3 && t < hit) hit = t;
      }
      if (nx < nz){ out = nx; nx += kx; cx += dx > 0 ? 1 : -1; } else { out = nz; nz += kz; cz += dz > 0 ? 1 : -1; }
    }
    return hit < len ? Math.max(0, (hit - 0.3) / len) : 1;
  }
  ray.set(RA, RD); ray.near = 0.3; ray.far = len;
  const h = ray.intersectObjects(near.all, false)[0];   // (not the scene as it is: every skinned body in it is bent into its pose for a ray, a second's work with a squad about)
  return h ? Math.max(0, (h.distance - 0.3) / len) : 1;
}
// shot(on, from, to, t, look, extra): from/to are [angle off the anchor's facing (0: in front, PI: behind), distance, height]
const shot = (on, from, to, t, look, extra = {}) => ({ on, from, to, t, look, ...extra });
// A CLOSE is framed, not placed: `tall` is how much height (m, at the subject) the frame takes in at each end of the move, and
// the lens stands wherever its angle of view needs to be for that. LENSES are tried long to short: a long lens from further
// off flattens a face the way a film close-up does and drops the background away; a tight room falls back to a wider one,
// closer in (pickSide). (A three.js angle of view is top to bottom: 18 degrees is about a 75 mm lens, 50 a 26 mm.)
const LENSES = [18, 22, 28, 36, 46], PAIR_LENSES = [24, 30, 36, 42];
const reach = (tall, fov) => tall / 2 / Math.tan(fov * Math.PI / 360);
const FACE = { h: -0.36, eye: true, sized: true };   // (the eyes on the upper third, clear of the letterbox)
// the hero speaks or listens: a close three-quarter, always from the same side of whoever they face (the line: placeShot).
// Lines in a row change size instead, a medium then a close, so a cut never looks like a jump
function heroLines(lines, side = 1){
  return lines.map((ln, k) => {
    const s = side, wide = k % 2 ? 1.4 : 1;
    // (framed off the hero's eyes, not a fixed height: a hero standing at ease would put the head under the letterbox)
    return shot('hero', [0.6 * s, 0, -0.12], [0.42 * s, 0, -0.08], lineTime(ln), { on: 'hero', ...FACE }, { line: ln, mirror: true, eye: true, tall: [1.9 * wide, 1.65 * wide], comms: !heroLine(ln) && !!voiceFrom({ who: ln[0] }) });   // (somebody who isn't here is on the comlink)
  });
}
function actorLines(lines, who){
  return lines.map((ln, k) => {
    const s = -1, wide = k % 2 ? 1.4 : 1;
    return shot('actor', [0.5 * s, 0, -0.35], [0.36 * s, 0, -0.2], lineTime(ln), { on: 'actor', ...FACE }, { line: [ln[0] || who, ln[1]], mirror: true, eye: true, tall: [1.9 * wide, 1.6 * wide] });
  });
}
// a look over the hero's shoulder at the actor (the hero turned to face it)
const overShoulder = (t) => shot('hero', [Math.PI + 0.42, 4.4, 2.1], [Math.PI + 0.3, 3.9, 2.0], t, { on: 'actor', h: 1.4 }, { mirror: true });
// the last shot settles behind the hero, close to where the play camera sits, so the hand back is a short cut
const settle = (look) => shot('hero', [Math.PI, 5.6, 2.7], [Math.PI, 4.8, 2.4], 1.1, look || { on: 'hero', ahead: 8, h: 1.2 });
/* THE STANDOFF: a boss's arrival opens and closes on the two of them in one wide frame, the room dimmed. Near each other,
   it is square on to the pair, low, both head to foot; further apart, the lens stands well back behind the hero on a long
   lens, which draws the boss up large past them. Every lens and side is tried for a clear view of both; with none, it is
   the boss on his own, head to foot */
const STAND = { near: 13, dim: 0.6, lenses: [22, 28, 36, 46], far: [13, 18, 26, 36], up: 0.9 };
function standoff(t, extra = {}){
  return { ...overShoulder(t), kind: 'stand', dim: STAND.dim, aim: aimStandoff, ...extra };
}
function aimStandoff(s){
  s.rig = null; s.fov = 0;
  const h = playerPos(), a = C.actors[s.with || 0]; if (!a || !a.g){ s.aim = null; pickSide(s); return; }
  const b = a.g.position, sc = Math.max(1, a.scale || 1), asp = Math.max(0.5, camera.aspect), y0 = Math.min(h.y, b.y);
  const gap = Math.max(1, Math.hypot(b.x - h.x, b.z - h.z)), ux = (b.x - h.x) / gap, uz = (b.z - h.z) / gap;
  const eh = eyeOf('hero'), eb = eyeOf(a), sides = C.axis < 0 ? [-1, 1] : [1, -1];
  const from = new THREE.Vector3(), look = new THREE.Vector3();
  let best = null;
  // (dx: along the line from the hero to the boss · dz: off to its right)
  const tryAt = (along, off, up, lx, ly, off2, fov, side) => {
    from.set(h.x + ux * along - uz * off * side, y0 + up, h.z + uz * along + ux * off * side);
    const k = Math.min(lensView(h.x, eh - 0.2, h.z, from.x, from.y, from.z), lensView(b.x, eb - 0.2, b.z, from.x, from.y, from.z), lensView(h.x, y0 + 0.9, h.z, from.x, from.y, from.z)) - 0.5 * atLens(from) - 0.3 * inWay(from.x, from.z, { x: b.x, z: b.z }, a);
    if (!best || k > best.k + 0.02){ look.set(h.x + ux * lx - uz * off2 * side, y0 + ly, h.z + uz * lx + ux * off2 * side); best = { k, side, fov, p: from.clone(), l: look.clone() }; }
    return k > 0.97;
  };
  search: {
    if (gap <= STAND.near){
      const tall = Math.max(3.6 * sc, (gap + 2.6 * sc) / asp);
      for (const turn of [-0.22, 0.22, -0.5, 0.5]) for (const side of sides) for (const fov of STAND.lenses){
        const d = reach(tall, fov);
        if (tryAt(gap / 2 + Math.sin(turn) * d, Math.cos(turn) * d, STAND.up, gap / 2, Math.max(1.2, tall * 0.34), 0, fov, side)) break search;
      }
    }
    // (a long way off, the frame closes in on the hero from the waist up, on a longer lens still: the boss stays a figure, not a speck)
    const long = gap > 24;
    for (const up of [STAND.up + 0.5, 2.6, 3.8]) for (const side of sides) for (const fov of long ? STAND.far : STAND.lenses) for (const open of [1, 0.7]){
      // (the hero a third of the way in from one edge, the boss from the other)
      const tall = (long ? 2.7 : 3.9) / Math.min(1, asp / 1.4), d = reach(tall, fov), part = tall * asp * 0.17 * open;
      if (tryAt(-d, 2 * part * (d + gap) / gap, up, 0, long ? 1.95 : 1.75, part, fov, side)) break search;
    }
  }
  if (!best || best.k < 0.9){   // (something stands between the two of them wherever the lens goes: the boss on his own, head to foot)
    Object.assign(s, { aim: null, on: s.with || 'actor', from: [0.55, 0, -0.9], to: [0.4, 0, -0.8], look: { on: s.with || 'actor', h: -1.05, eye: true, sized: true }, eye: true, tall: [4.4, 4.0] });
    pickSide(s); return;
  }
  C.axis = best.side;
  s.fov = best.fov;
  const p1 = best.p.clone().lerp(best.l, 0.07);   // (a slow push in)
  s.rig = (k, P, L) => { P.lerpVectors(best.p, p1, k); P.y = Math.max(P.y, y0 + 0.4); L.copy(best.l); };
}
/* A DETAIL: a hand by a hilt, a holster, boots coming on. These faces say little, so a scene cuts to what the body is doing.
   part: 'hilt' (whatever weapon hangs on the hero, or its hand) or 'boots' (the walking actor's) */
function heroGrip(out){
  const R = player.rig, S = R && R.sockets; if (!S) return null;
  const on = (m) => m && m.visible && m.parent && ['belt', 'hipR', 'hipL'].some(n => m.parent === S[n] || m.parent === socketOf(player, n, G.hero)) ? m : null;
  const w = on(player.saberHand) || on(player.darksaberMesh) || (player.pistols && (on(player.pistols.R) || on(player.pistols.L))) || S.handR;
  w.getWorldPosition(out);
  // (between the weapon and the hand hanging by it)
  if (w !== S.handR){ (w.parent === S.hipR || w.parent === socketOf(player, 'hipR', G.hero) ? S.handR : S.handL).getWorldPosition(X1); out.lerp(X1, 0.45); out.y = Math.max(out.y, X1.y + 0.16); }
  return out;
}
function detail(part, t, extra = {}){
  return shot(part === 'boots' ? 'actor' : 'hero', [0.8, 2.6, 0.7], [0.7, 2.4, 0.7], t, part === 'boots' ? { on: 'actor', h: 0.3 } : { on: 'hero', h: 1.2 }, { mirror: true, kind: 'detail', aim: (s) => aimDetail(s, part), ...extra });
}
function aimDetail(s, part){
  s.rig = null; const boots = part === 'boots', a = boots ? C.actors[0] : null, at = new THREE.Vector3();
  if (boots ? !(a && a.g) : !heroGrip(at)){ s.aim = null; pickSide(s); return; }
  const g = boots ? a.g.position : playerPos(), sc = boots ? a.scale || 1 : 1, yaw = boots && a.walk ? yawTo(a.walk.x0, a.walk.z0, a.walk.x1, a.walk.z1) : boots ? a.g.rotation.y : C.heroYaw;
  if (boots) at.set(g.x, g.y + 0.5 * sc, g.z);
  const tall = (boots ? 1.5 * sc : 0.8) * Math.max(1, 1.1 / camera.aspect);
  // (a hip's lens stands out from that hip; boots are met head on, a little to one side)
  const out = boots ? yaw : Math.atan2(at.x - g.x, at.z - g.z), away = new THREE.Vector3(), p = new THREE.Vector3();
  let best = null;
  search: for (const fov of [20, 28, 38]) for (const da of boots ? [0.45, -0.45, 0.8, -0.8] : [0, 0.45, -0.45, 0.9, -0.9]){
    const d = reach(tall, fov), ang = out + da;
    p.set(at.x + Math.sin(ang) * d, boots ? g.y + 0.35 : at.y + 0.25, at.z + Math.cos(ang) * d);
    const k = lensView(at.x + Math.sin(ang) * 0.3, at.y + 0.1, at.z + Math.cos(ang) * 0.3, p.x, p.y, p.z) - 0.5 * atLens(p);
    if (!best || k > best.k + 0.02) best = { k, fov, d: away.subVectors(p, at).clone() };
    if (k > 0.97) break search;
  }
  if (best.k < 0.8){ s.aim = null; pickSide(s); return; }
  s.fov = best.fov;
  const pos = new THREE.Vector3(), x0 = g.x, z0 = g.z;
  s.rig = (k, P, L) => {   // (the grip moves with the breathing body, so the lens rides its own spot, not the body's)
    pos.copy(at); if (boots){ pos.x += (a.g.position.x - x0) * 0.75; pos.z += (a.g.position.z - z0) * 0.75; }
    L.copy(pos); P.copy(pos).addScaledVector(best.d, 1 - 0.06 * k);
  };
}

// a duel's last beat: over the hero's shoulder on a long lens, so the foe stands large past them: its hand goes to the
// belt, the blade comes up out of the hilt and its guard rises (game/duel-draw.js), all of it inside the letterbox
// (`frame`: the height, in m at the foe, the shot takes in; the angle of view follows from how far off it stands)
const drawShot = () => shot('hero', [Math.PI + 0.42, 2.9, 2.1], [Math.PI + 0.36, 2.6, 2.0], DRAW_BEAT, { on: 'actor', h: 1.98 }, { frame: 3.9, mirror: true, kind: 'draw', draw: true });
// ...and for one with no blade to draw: the same look as it takes up its fighting stance
const squareShot = () => ({ ...drawShot(), t: 1.4, draw: false, square: true });
/* ...AND THEN YOURS: the lens turns round to the hero, head to foot, and waits a moment for the ignite key (sceneIgnite). Pressed, the
   form's longest flourish plays out (player/holster.js sceneLight) and the fight starts with the blade lit; pressed while the foe was still
   drawing, it comes straight after. Left alone, the scene goes on and it is yours to light in the fight. Nobody with no blade to light gets it.
   wait: s to press it in · hold: s after it has landed in the guard · span: what the lens's move is timed on, as the shot has no set length */
const YOURS = { wait: 2.4, hold: 0.4, span: 3.2 };
const yourShot = () => canSceneLight() ? [shot('hero', [0.62, 6.3, 1.35], [0.5, 5.8, 1.3], YOURS.wait, { on: 'hero', h: 1.5 }, { fov: 44, mirror: true, kind: 'yours', yours: true, span: YOURS.span })] : [];
const askLight = (on) => { const b = $('.cs-draw'); if (on) b.innerHTML = '<b></b> Ignite', b.firstChild.textContent = igniteKey(); b.classList.toggle('on', !!on); };
function lightYours(){
  const t = sceneLight(); if (!t) return;
  C.mine = 'lit'; askLight(false); MUSIC.sceneDraw(t + YOURS.hold);
  const s = C.shots[C.i]; if (s.yours) s.t = C.t + t + YOURS.hold;
}
// the ignite key, in a scene. true: it was for this
export function sceneIgnite(){
  if (!C.on || !C.draw || G.paused || C.mine === 'lit') return false;
  const s = C.shots[C.i], at = C.shots.findIndex(o => o.yours);
  if (at < 0 || C.i < at && !s.draw) return false;
  if (C.i < at) C.mine = 'asked'; else lightYours();   // (the foe is still at it: yours comes right after)
  return true;
}
const IGNITES = () => isGunner() ? ['5'] : ['5', 'z'];
const ignitePress = (p) => C.on && IGNITES().includes(keyMeans(p)) && sceneIgnite();
window.addEventListener('keydown', (e) => { if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && ignitePress(e.key.toLowerCase())) e.preventDefault(); });
window.addEventListener('mousedown', (e) => { ignitePress('m' + Math.min(3, e.button)); });
const DRAW_BEAT = 2.0;   // (s) the reach, the snap-hiss and the guard coming up, with a moment held in it
// the opening's wide look: high behind the hero, over what they face
// (in a narrow place, like the chase's alleys, it comes in closer and swings round until no wall stands in the way)
function wide(t, title){
  const pp = playerPos(), Y = G.yaw, W0 = Math.max(14, Math.min(30, shared.arenaHalf * 0.55));
  const clear = (a, d, h) => lensView(pp.x, pp.y + 1.4, pp.z, pp.x + Math.sin(Y + a) * d, pp.y + h, pp.z + Math.cos(Y + a) * d);
  let best = null, bestK = -1;
  search: for (const W of [W0, W0 * 0.7, W0 * 0.5, W0 * 0.35]) for (const a of [0.7, -0.7, 0.35, -0.35, 0, 1.1, -1.1]){
    const H = W * 0.5, k = Math.min(clear(Math.PI + a, W, H), clear(Math.PI + a * 0.5, W * 0.85, H * 0.8));
    if (k > bestK){ bestK = k; best = [a, W, H]; }
    if (k > 0.98) break search;
  }
  const [a, W, H] = best;
  return shot('hero', [Math.PI + a, W, H], [Math.PI + a * 0.5, W * 0.85, H * 0.8], t, { on: 'hero', ahead: Math.min(10, W * 0.5), h: 0 }, { title });
}
/* ...or, where something huge stands over the place, a look up at that from the ground: a lens low behind the hero that tips up to
   the top of it and stays (game/first-picture.js giantPicture), or one set down by hand where the giants stand too far off for that
   (`giant` in data/cutscene-stage.js: from the lens, low and at the first and last thing it looks at, fov). The ground gives a
   little under it at each of a marching walker's steps (world/warfront.js) */
let lookedUp = false;   // (the title was over a giant: the last picture is the place's own, not the same thing twice)
function firstLook(title, giant){
  const s = wide(3.4, title); lookedUp = false;
  s.aim = () => {
    s.aim = null;
    const p = giant ? null : giantPicture(G.yaw, true); if (!p && !giant){ pickSide(s); return; }
    const [r0, r1] = GIANT.rise, A = new THREE.Vector3(), B = new THREE.Vector3(); let was = 0;
    if (giant){ A.fromArray(giant.low); B.fromArray(giant.at); }
    lookedUp = true; shared.tread = { k: 0 }; if (p) pictureShot(p);   // (a squadmate right up against the lens stands aside)
    Object.assign(s, { t: GIANT.title, fov: giant ? giant.fov : p.fov, still: true, low: true, rig(k, P, L, t){
      const q = t / s.t, dt = Math.max(0, t - was); was = t;
      if (giant){ P.fromArray(giant.from); L.lerpVectors(A, B, ease(Math.max(0, Math.min(1, (q - r0) / (r1 - r0))))); P.lerp(B, 0.006 * q); } else pictureAt(p, q, P, L);
      const T = shared.tread; if (T && T.k > 0.01 && gliding()){ L.y += Math.sin(t * 46) * T.k * 0.004 * P.distanceTo(L); T.k *= Math.exp(-dt * 7); }
    } });
  };
  return s;
}

/* ---------- one of it, never two ----------
   An entrance's stand-in walks up to the mark and the real foe steps in there once the scene is over (game/mission.js
   holds it back until every screen's copy has ended). If the real one arrives anyway while the stand-in still holds the
   frame (a co-op host's word outrunning this screen's copy of the scene on a slow link), it stays out of sight until the
   scene ends: a foe new since the scene began, standing where the stand-in does */
function hideDouble(){
  if (!C.before || !/^duel:/.test(C.key)) return;
  for (const a of C.actors){
    if (!a.own || !a.g) continue;
    const q = a.g.position;
    for (const e of enemies){
      if (C.before.has(e) || !e.group || !e.group.visible || Math.hypot(e.group.position.x - q.x, e.group.position.z - q.z) > 7) continue;
      e.group.visible = false; if (!C.hid.includes(e)) C.hid.push(e);
    }
  }
}

/* ...and a friend. Someone who fights beside you this chapter (Master Vael on the temple steps, the Mandalorian on Jakku,
   the trooper's band) talks in its opening as one of the cast: a figure of their own, at ease and turned to you
   (game/cast.js). The squadmate by that name stays out of sight while that figure is on set, and is back where they stood
   once it leaves. (Looked at every frame: a co-op guest's screen draws the host's squad a moment late) */
function hideTwins(){
  const on = C.on ? C.actors.filter(a => a.kind && a.own && a.g && !a.holo).map(a => a.name) : [];
  for (const m of allies) if (m.group && m.group.visible && m.def && on.includes(m.def.name)){ m.group.visible = false; C.twins.push(m); }
  C.twins = C.twins.filter(m => on.includes(m.def.name) || ((m.group.visible = true), false));
}
const squadHas = (name) => allies.some(m => m.def && m.def.name === name);

// a guest's copy of an entrance that arrives after the host's real foe has already stepped in on this screen (a slow link,
// a stalled tab): a stand-in walking up to it would be its double, so that copy doesn't play. The real one is a named foe
// (a duellist in its own look, or a final boss) standing on or by the entrance's mark
function realFoeAt(at){
  if (!Array.isArray(at)) return false;
  return enemies.some(e => !e.dead && e.group && e.group.visible && (e.champion || e.look || e.group.userData.look) && Math.hypot(e.group.position.x - at[0], e.group.position.z - at[1]) < 7);
}

/* ---------- starting and ending ---------- */
// opts: key (seen once a visit) · shots · actors · mark {x, z} · face [x, z] (the hero turns to it) · onDone · share (sent to a co-op partner)
// the sim stands still but the gait reads player.moveVel/vel: a hero caught mid-run would keep striding in place, so stop them dead
function stillHero(){
  player.moveVel.set(0, 0, 0); player.vel.set(0, 0, 0);
  player.backRun = false;
}
// ...and whatever they were in the middle of (a swing, a slash, a punch, a push) is let go, so they stand at ease in the
// scene rather than held mid-stroke with the blade's trail hanging off it; blaster fire still in the air (held, like the
// foes who fired it) is kept out of the shots until play resumes
export function calmHero(){
  player.atkT = 0; player.swing = null; player.queuedAtk = false;
  if (player.darkT > 0){ player.darkT = 0; player.darkApplied = false; if (player.darkLight) player.darkLight.intensity = 0; }
  player.meleeT = 0; player.meleeQueued = false;
  player.castT = 0; player.kickT = 0; player.stabT = 0; player.flinchT = 0; player.thrown = null; player.pivotT = 0; player.recoilKick = 0;
  if (player.palmT > 0){ player.palmT = 0; player.palm = null; player.palmQueued = false; }
  player.flaming = false; if (player.flameLight) player.flameLight.intensity = 0;
}
const showBolts = (on) => { for (const b of bolts) if (b.mesh) b.mesh.visible = on; };
// can a scene start now (none up, in play, not seen this visit)? A caller asks before it builds anyone for the set
const canStart = (key) => !C.on && G.mode === 'play' && !(key && seen.has(key));
// a scene that won't play: the figures built for it leave the field (a stand-in left behind would stand there for good,
// beside the real foe: the duel foe's double after a retry, which keeps the duel's intro marked as seen)
function discard(actors){ for (const a of actors || []){ if (a.kind) dropFigure(a); else if (a.own && a.g) scene.remove(a.g); } }
/* ---------- room to talk (game/blocking.js keepApart: the rule for every scene) ----------
   Once as a scene starts, again at every cut, and in the middle of a shot only when somebody ends up right against the hero
   (a boss a guest's screen moves late, a walk that ends too near). A lens placed by hand has nobody on set to move */
const PRESSED = 0.6;   // of that distance: nearer than this isn't left until the next cut
function makeRoom(actors, slack){
  const i = (actors || []).findIndex(a => a && a.g && !a.gone && facing(a.g.position));   // (who the hero is turned to, before anybody moves)
  if (!keepApart(actors, slack)) return false;
  if (C.on && i >= 0){ const p = playerPos(), q = actors[i].g.position; G.yaw = C.heroYaw = yawTo(p.x, p.z, q.x, q.z); }
  return true;
}
const facing = (q) => { const p = playerPos(); return Math.abs(wrapA(yawTo(p.x, p.z, q.x, q.z) - G.yaw)) < 0.3; };
function start(opts){
  if (!canStart(opts.key)){ discard(opts.actors); if (!C.on) unblockScene(); return false; }
  if (opts.key) seen.add(opts.key);
  settleHero();   // (on their feet, out of whatever move the fight left them in: game/blocking.js)
  // (turned to someone on set: still turned to them, wherever they are stood)
  const to = Array.isArray(opts.face) && (opts.actors || []).find(a => a && a.g && Math.hypot(a.g.position.x - opts.face[0], a.g.position.z - opts.face[1]) < 0.05);
  makeRoom(opts.actors);
  if (to) opts.face = [to.g.position.x, to.g.position.z];
  const pp = playerPos();
  if (opts.face === 'actor'){ const g = opts.actors[0].g.position; opts.face = [g.x, g.z]; }   // (where it stands now: makeRoom)
  // everyone else onto their marks round the hero and the speaker (co-op partners, the squad, foes in the way)
  const a0 = opts.actors && opts.actors[0], at = Array.isArray(opts.face) ? { x: opts.face[0], z: opts.face[1] } : a0 && a0.g ? a0.g.position : opts.mark ? { x: opts.mark[0] ?? opts.mark.x, z: opts.mark[1] ?? opts.mark.z } : null;
  const marks = blockScene(at, (opts.actors || []).map(a => a && a.g), opts.stage || null, !!opts.share);
  if (opts.face){ G.yaw = yawTo(pp.x, pp.z, opts.face[0], opts.face[1]); G.pitch = 0.1; }
  C.before = new Set(enemies); C.hid = [];   // (the foes already on the field: hideDouble)
  Object.assign(C, { on: true, key: opts.key || '', shots: opts.shots, i: 0, t: 0, actors: opts.actors || [], kept: [], keepYaw: opts.keepYaw ?? null, heroYaw: G.yaw,
                     mark: opts.mark || null, onDone: opts.onDone || null, fade: 0, ending: false, shown: null, commLine: null, titled: null, pair: 0, axis: 0, one: opts.one || null, at: performance.now() });
  if (C.one) oneBegin();   // (from where the play camera is now, before anything turns the hero)
  if (C.mark && C.mark.yaw == null) C.mark.yaw = yawTo(C.mark.x, C.mark.z, pp.x, pp.z);
  shared.opening.stop();   // (a scene has the lens: a place's first picture, if one is up, gives way to it)
  G.cutscene = true; camera.layers.disable(MARKS);   // (no friends' tags over their heads in a scene)
  MUSIC.sceneStart(C.key, C.shots.map(s => s.line));   // the score drops to its film bed under the letterbox (audio/music.js)
  // THE BLADE IN A SCENE: never lit. Every scene opens with the hero's hilt on the belt and the blade out, and play gets
  // back whatever it had when the scene ends (player/holster.js sceneStow / sceneRestore). A duel's entrance: both
  // duellists wait with their hilts on the belt; the foe draws at its last beat (the shot marked `draw`), the hero starts
  // the fight with it still there, to light with 5 (player/holster.js stowForScene). The one way to keep it lit is a
  // scene that asks (opts.lit), and then the hero holds the fight's stance through it, not the at-ease stand
  C.draw = !!opts.draw; C.blade = null; C.mine = null; G.sceneLit = false; askLight(false);
  if (C.draw){ stowForScene(); for (const a of C.actors) if (a.drawForm !== undefined) stowFoe(a, a.drawForm); }
  else if (opts.lit) G.sceneLit = bladeLit();
  else C.blade = sceneStow();
  C.hands = opts.empty ? sceneHands() : null;   // (a scene that asks for empty hands: the Mando's guns are put away for it)
  player.firing = false; player.trigHeld = false; player.blockHeld = false;
  stillHero(); calmHero(); showBolts(false);
  document.body.classList.add('cutscene');
  barsOff();
  el.classList.add('on'); el.classList.toggle('mando', isGunner()); el.classList.toggle('one', !!C.one);
  el.style.setProperty('--bars', C.one ? '0vh' : (CUT.bars * 100) + 'vh');   // (no letterbox on a scene without cuts)
  skipHint();
  holdSkip(false, true);
  voted = false; lastTally = null; showVote(null);
  if (net.role === 'host' && connected()) tally();   // (a guest may already be asking to skip what they're watching)
  if (opts.share && net.role === 'host' && connected()){ send({ t: 'csp', s: opts.share, st: marks }); askGuests(); }   // (st: where the host stands and the speaker is: each guest's mark beside it)
  if (net.role === 'guest' && connected()) send({ t: 'cso', o: 1 });
  hideTwins();
  showShot();
  return true;
}
function finish(skipped){
  if (!C.on) return;
  const done = C.onDone; near = null;   // (the scenery the rays read is this scene's only)
  const opens = /^open:/.test(C.key) && !C.one && G.mode === 'play', shown = C.shots[C.i];
  MUSIC.sceneEnd(/^(duel|boss):/.test(C.key) && G.mode === 'play');   // a duel's or a boss's entrance lands its fight on a hit
  for (const a of C.actors) endFoe(a);
  askLight(false); if (C.mine === 'asked' && G.mode === 'play'){ G.sceneLit = true; sceneLight(); }   // (pressed, and then skipped: it is on its way as the fight starts)
  if (C.draw){ endSceneDraw(G.mode !== 'play'); C.draw = false; }   // (the hero's hilt stays on the belt for 5)
  dropActors(); dropShip();
  for (const e of C.hid || []) if (e.group) e.group.visible = true;   // (the real one, kept out of the entrance: hideDouble)
  C.hid = []; C.before = null;
  unblockScene();
  if (C.blade){ sceneRestore(C.blade, G.mode !== 'play'); C.blade = null; }   // (lit before with a fight on: drawn and lit again as play resumes)
  sceneHandsBack(C.hands); C.hands = null; player.kneel = null;
  G.sceneLit = false;
  C.on = false; C.onDone = null; C.one = null;
  hideTwins();
  if (C.keepYaw !== null && G.mode === 'play') G.yaw = player.faceYaw = C.keepYaw;   // (an opening: out over the field again, wherever in the talk it was skipped)
  G.cutscene = false; camera.layers.enable(MARKS);
  showBolts(true);
  document.body.classList.remove('cutscene');
  el.classList.remove('on', 'fade');
  setLine(null); setTitle(null); setWhere(null); placeSay({ key: null }, 0);
  C.talker = null; $('.cs-mark').classList.remove('on');
  resetCameraRig();
  // an opening hands back without a cut: the lens comes in from its last shot, the place's first picture, as the letterbox
  // slides away (game/first-picture.js)
  pictureShot(null); shared.tread = null;
  if (opens) openFrom(shown && shown.picture, shown && shown.picture ? shown.at : 1, skipped);
  if (shared.opening.on){ el.classList.add('out'); outT = setTimeout(barsOff, 700); } else setGoal(null);
  if (net.role === 'guest' && connected()) send({ t: 'cso', o: 0 });
  if (skipped && connected() && net.role === 'host') send({ t: 'csk', k: C.key });
  voted = false; lastTally = null; showVote(null);
  if (net.role === 'host'){ votes.delete(0); tally(); }   // (the host's own scene is over: it no longer has a say)
  if (done) done();
}
// the letterbox, sliding away over the play view coming in, and the objective fading with it: gone
let outT = 0;
function barsOff(){ clearTimeout(outT); if (el.classList.contains('out')){ el.classList.remove('out'); setGoal(null); } }
// a skip press: alone it ends the scene; in co-op it is this player's vote (skipping below)
export function skipScene(){
  if (!C.on) return;
  if (!connected()) return void finish(true);
  if (voted) return;
  voted = true;
  if (net.role === 'host'){ votes.add(0); tally(); }
  else send({ t: 'csv' });
  if (C.on) showVote(lastTally);
}
const padUsed = () => document.body.classList.contains('pad');
const skipHint = () => { $('.cs-sk').innerHTML = padUsed() ? '<b>A</b> next · hold <b>A</b> to skip' : '<b>SPACE</b> next · hold to skip'; };

/* ---------- the subtitle and the title ---------- */
// tone: whose colour the name wears: 'hero' (the hero's own accent), 'ally' (a friend's gold) or 'foe' (red)
// a long line shows a piece at a time (ui/subtitles.js), each for its share of the time its shots have
let sub = null, lines = 0;
function showSay(t){ const b = $('.cs-say'); b.textContent = t; b.style.maxWidth = rowsWide(t); }
function stepSub(dt){
  if (!sub || sub.parts.length < 2) return;
  const i = pieceAt(sub.parts, (sub.t += dt) / sub.of);
  if (i !== sub.i){ sub.i = i; showSay(sub.parts[i]); }
}
function setLine(ln, comms = false, tone = 'hero'){
  const box = $('.cs-line');
  if (!ln){ box.classList.remove('on'); return; }
  const via = comms ? farVoice(ln[0]) : '', name = shownName(ln[0]) || '';
  logLine(shownName(ln[0]), ln[1], via);
  markVoice($('.cs-who'), name, via); openComm(via, lineTime(ln));   // a voice on the comlink, not someone on set (game/voice-from.js)
  box.classList.toggle('ally', tone === 'ally'); box.classList.toggle('foe', tone === 'foe');
  $('.cs-who').textContent = name;
  sub = { id: ++lines, parts: splitSay(ln[1], bySpeaker() ? SAY.max : undefined), i: 0, t: 0, of: lineTime(ln) }; showSay(sub.parts[0]);
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
}
function setTitle(t){
  const box = $('.cs-title');
  if (!t){ box.classList.remove('on'); return; }
  $('.cs-k').textContent = t.k || ''; $('.cs-h').textContent = t.h || ''; $('.cs-p').textContent = t.p || ''; $('.cs-e').textContent = t.e || '';   // (e: when it takes place, as a story opens: data/era.js)
 
  box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
}
// the place under a scene, and the objective at its end
function setWhere(t){
  const box = $('.cs-where');
  if (!t){ box.classList.remove('on'); return; }
  box.textContent = t; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
}
function setGoal(t){
  const box = $('.cs-goal');
  if (!t){ box.classList.remove('on'); return; }
  $('.cs-gh').textContent = t; box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
}
// the hero speaks a line of its own (not a voice in its ear, nor one of the story's cast)
const heroLine = (ln) => !!(ln && ln[0] && !Object.values(VOICE).includes(ln[0]) && !JEDI_CAST.includes(ln[0]) && !MANDO_CAST.has(ln[0]) && !castOf(ln[0]) && ln[0] !== storyVoice());
// whose side a speaker is on, by name: one of the story's cast (data/cast.js `foe`), a duel foe or the boss (a stand-in
// built from a foe type, or a foe already on the field), or anyone else who talks (a friend: the voice in the ear too)
const foeNamed = (name) => { const c = castOf(name); return c ? !!c.foe : !!TAUNTS[name]; };
function toneOf(ln, who){
  if (who === 'hero') return 'hero';
  if (who) return who.kind ? (castOf(who.name) && castOf(who.name).foe ? 'foe' : 'ally') : who.bind === 'boss' || who.bind === 'quarry' || who.own ? 'foe' : 'ally';
  if (!ln || !ln[0]) return 'hero';
  return foeNamed(ln[0]) ? 'foe' : heroLine(ln) && !castOf(ln[0]) ? 'hero' : 'ally';
}
/* everyone on set who is built like a hero acts the line out: whoever says it with its feeling and its words, the rest by
   how they take it (player/anim/acting.js, data/feelings.js). A squadmate standing in the scene does it on their own figure */
function actOut(s, heroTalks, speaker){
  const who = s.line && s.line[0], foe = C.talker ? toneOf(s.line, C.talker) === 'foe' : !!who && foeNamed(who);
  const o = s.line ? { who, say: String(s.line[1]), room: sub ? sub.of : lineTime(s.line), foe } : null;
  const act = (t, speaking) => { if (o) takeLine(t, { ...o, speaking }); else endLine(t); };
  // (the first voice on the comlink in a scene: the hero lifts a wrist to it)
  if (o && s.comms && !C.commLine) C.commLine = s.line;
  if (o) takeLine(player, { ...o, speaking: heroTalks, comm: !!s.comms && (bySpeaker() || C.commLine === s.line) && farVoice(who) === 'comm' }); else endLine(player);
  C.actors.forEach((a, i) => { if (a.g) act(a.target || a.g.userData, !!o && !s.comms && i === speaker); });
}
function showShot(){
  const s = C.shots[C.i];
  C.cut = true;
  // who says this shot's line: an actor on set, the hero, or nobody we can see (a voice in the ear)
  const spk = s.speaker != null ? s.speaker : (s.line && s.on === 'actor' ? 0 : -1);
  const heroTalks = !!(s.line && (s.heroSpeaks ?? (s.on === 'hero' && heroLine(s.line))));
  C.talker = !s.line || s.comms ? null : spk >= 0 && C.actors[spk] && C.actors[spk].g ? C.actors[spk] : heroTalks ? 'hero' : null;
  if (s.line !== C.shown){ const tone = toneOf(s.line, C.talker); setLine(s.line || null, !!s.comms, tone); C.shown = s.line;
    if (s.line && sub){ sub.of = 0; for (let j = C.i; j < C.shots.length && C.shots[j].line === s.line; j++) sub.of += C.shots[j].t; }   // (the time every shot of this line has)
    MUSIC.sceneLine(s.line ? tone : null, s.line && s.line[0], s.line && s.line[1]); }   // the score steps back under the words; a foe's line brings its theme
  if (s.title && s.title !== C.titled){ C.titled = s.title; MUSIC.sceneTitle(/^(duel|boss):/.test(C.key), s.title.h); }
  if (s.title) setTitle(s.title); else if (C.i > 0 && C.shots[C.i - 1].title) setTitle(null);
  if (s.where !== undefined) setWhere(s.where);
  if (s.goal){ setGoal(s.goal); setLine(null); C.shown = null; C.talker = null; setWhere(null);
    if (C.hands && !C.one){ sceneHandsBack(C.hands); C.hands = null; } }   // (the cut to the field hides the guns coming back: play goes on from this shot)
  if (s.dropCast) dropCast();
  if (C.i && !s.after && s.kind !== 'ship') dropShip();
  if (!s.low && shared.tread){ shared.tread = null; if (!s.picture) pictureShot(null); }
  if (s.draw && C.draw && !s.drawn){ s.drawn = true; for (const a of C.actors) drawFoe(a); MUSIC.sceneDraw(s.t); }   // the foe reaches for its belt (a riser into the first clash); the hero's is left for the player: 5
  if (s.square && !s.drawn){ s.drawn = true; for (const a of C.actors) drawFoe(a); }   // (nothing to draw: it takes up its stance)
  // your turn: on your own feet, with your hands your own, as in play (anim/ease.js relaxed)
  if (s.yours && C.draw){ G.sceneLit = true; if (C.mine === 'asked') lightYours(); else if (!C.mine) askLight(true); } else askLight(false);
  if (s.pair != null) C.pair = s.pair;
  // the hero turns to someone else on set (the one watching from across the field, after the talk)
  if (s.faceYaw != null) G.yaw = C.heroYaw = s.faceYaw;
  if (s.faceActor != null){ const a = C.actors[s.faceActor], p = playerPos(); if (a && a.g){ G.yaw = C.heroYaw = yawTo(p.x, p.z, a.g.position.x, a.g.position.z); } }
  if (s.walk){ const a = C.actors[0]; if (a && a.own) (a.kind ? Object.assign(a, { walk: { x0: a.g.position.x, z0: a.g.position.z, x1: s.walk[0], z1: s.walk[1], t: s.walk[2], k: 0 } }) : walkTo(a, s.walk[0], s.walk[1], s.walk[2])); }
  // who talks: the speaker works its jaw (or nods under its helmet, or talks with its hands) while its line is up
  // (enemies/upper.js talking, game/cast.js). Everyone else on set turns to the speaker; the speaker turns to the hero.
  const speaker = s.speaker != null ? s.speaker : (s.line && s.on === 'actor' ? 0 : -1);
  const pp = playerPos();
  C.actors.forEach((a, i) => {
    if (!a.g) return;
    const talk = !!(s.line && i === speaker);
    if (a.kind){ a.talk = talk; const b = !talk && speaker >= 0 && C.actors[speaker] && C.actors[speaker].g; a.look = a.eyes || (b ? b.position : pp); }
    else a.g.userData.talk = talk;
  });
  // the hero speaks a line of its own: the Jedi's jaw works (player/model/life.js express)
  player.talking = heroTalks;
  actOut(s, heroTalks, speaker);
  const mk = $('.cs-mark'), tone = C.talker ? toneOf(s.line, C.talker) : '';
  mk.classList.toggle('ally', tone === 'ally'); mk.classList.toggle('foe', tone === 'foe');
  if (C.i && !C.one) makeRoom(C.actors.filter(a => !a.walk), 0.9);   // (a cut hides it: nobody is moved in a scene without them)
  if (C.one){ if (s.kind === 'goal') oneExit(); return; }   // (a scene without cuts frames its own way: oneLens)
  pickSide(s);
}
// the shot up now, for tests: which of how many, what it is of, and how its close-up comes in if it is the one (data/scene-style.js)
// (tests: how far everyone on set stands from this screen's hero, and how far they should: game/blocking.js)
export const gapsNow = () => C.on ? C.actors.filter(a => a.g && !a.gone).map(a => { const p = playerPos(), q = a.g.position; return { who: a.name || a.bind || '', kind: a.kind || '', d: Math.hypot(q.x - p.x, q.z - p.z), size: sizeOf(a), need: spaceFor(a), at: [q.x, q.y, q.z], me: [p.x, p.y, p.z], walk: !!a.walk }; }) : [];
export const shotNow = () => { if (!C.on) return null; const s = C.shots[C.i]; return { i: C.i, of: C.shots.length, kind: s.kind || '', on: s.on, key: s.key || null, styled: !!s.styled, line: s.line ? s.line[1] : '' }; };
// what's on screen now, for the shot tools (tools/shots/cutscene.mjs)
export const shotInfo = () => { if (!C.on) return ''; const s = C.shots[C.i], A = anchor(s.on);
  const f = (v) => v ? v.x.toFixed(1) + ',' + v.y.toFixed(1) + ',' + v.z.toFixed(1) : '-';
  return C.i + ':' + (s.kind || '') + ':' + (s.line ? s.line[0] : '') + ' fov ' + camera.fov.toFixed(0) + ' lens ' + f(camera.position) + ' hero ' + f(playerPos()) + ' cast ' + C.actors.map(a => (a.name || '?') + '@' + f(a.g && a.g.position)).join(' '); };

/* who the shot is about, for the film look's focus (engine/film-look.js): the points to keep sharp, `wide` for a shot of the place
   itself, and whether the lens moves on from the shot before without a cut */
const FOC = { at: [], wide: false, shot: null, flows: false }, FP = [new THREE.Vector3(), new THREE.Vector3()];
export function inFocus(){
  const s = C.shots[C.i]; FOC.at.length = 0; FOC.shot = s; FOC.flows = !!C.one;
  FOC.wide = !C.on || s.kind === 'goal' || s.kind === 'back' || s.kind === 'ship' || !!s.picture || !!s.low;
  if (FOC.wide) return FOC;
  const add = (who) => { const a = who === 'hero' || who && who.g && who.g.visible ? who : null; if (a) FOC.at.push(headOf(a, FP[FOC.at.length])); }, pair = C.actors[s.pair ?? 0];
  if (C.one){
    const sp = s.speaker != null && s.speaker >= 0 ? C.actors[s.speaker] : s.line && s.on === 'actor' ? C.actors[0] : null;
    if (sp) add(sp); else { add('hero'); if (!s.line) add(pair); }
  } else if (s.kind === 'two' || s.kind === 'stand' || s.kind === 'ready'){ add('hero'); add(pair); }
  else if (!s.rig){   // (whoever it is on, and whoever they are looking at; past the hero's shoulder at a hand on a hilt, that one alone)
    const of = (on) => on === 'hero' ? 'hero' : onActor(on) ? C.actors[on === 'actor' ? 0 : on] : null, a = of(s.on), b = of(s.look.on);
    if (!s.eye && a === 'hero' && b === 'hero'){ FOC.wide = true; return FOC; }   // (the hero from behind, looking out over the place)
    if (s.kind !== 'draw') add(a); if (b && b !== a) add(b);
  }
  if (!FOC.at.length) FOC.at.push(FP[0].copy(L));   // (a shot placed by hand: whatever it looks at)
  return FOC;
}
// where shot s puts the lens at ease k, on side `side` (+1, or -1 mirrored across the anchor's facing)
const onActor = (on) => on === 'actor' || typeof on === 'number';
function lensAt(s, k, side, out){
  const A = anchor(s.on), sc = onActor(s.on) ? Math.max(1, A.scale || 1) : 1;
  const ang = s.kind === 'two' ? (s.from[0] + (s.to[0] - s.from[0]) * k) + (side < 0 ? Math.PI : 0)   // (a two-shot's other side is across the pair)
                                : (s.from[0] + (s.to[0] - s.from[0]) * k) * side, d = s.from[1] + (s.to[1] - s.from[1]) * k, h = s.from[2] + (s.to[2] - s.from[2]) * k;
  if (s.eye) return out.set(A.x + Math.sin(A.yaw + ang) * d, A.eye + h, A.z + Math.cos(A.yaw + ang) * d);   // (an eye-level shot: heights from the eyes, not scaled)
  return out.set(A.x + Math.sin(A.yaw + ang) * d * sc, A.y + h * sc, A.z + Math.cos(A.yaw + ang) * d * sc);
}
// a close shot takes whichever side of its subject has the clearer view (a crate between lens and face mirrors it)
const Q = new THREE.Vector3();
/* THE LINE between the hero and whoever they face. Every shot of the two is taken from the same side of it, so the one on
   the left of the screen stays on the left and they keep facing each other across the cuts (film's 180-degree rule). The
   first shot of a pair sets the side; a side with no clear view may still be crossed for one that has, and the scene stays
   on the new side after that. +1: the hero's left as they face the other, -1: their right */
// (one side for a whole group: the hero on one end of the frame, everyone they talk to on the other)
// which side of the line shot s's lens (at `side`) is on: 0 if it's right on it, or the shot isn't of the two of them
function lineSide(s, side){
  const i = s.pair != null ? s.pair : onActor(s.on) ? (s.on === 'actor' ? 0 : s.on) : s.to2 != null ? s.to2 : 0, a = C.actors[i];
  if (!a || !a.g || s.on === 'mark') return 0;
  const p = playerPos(), q = a.g.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
  if (l < 0.3) return 0;
  lensAt(s, 0.5, side, X1);
  const c = ((X1.x - p.x) * -dz + (X1.z - p.z) * dx) / l;
  return Math.abs(c) < 0.25 ? 0 : Math.sign(c);
}
const X1 = new THREE.Vector3(), CROSS = 0.55;   // (how much clearer the view from across the line has to be)
function crosses(s, side){ const c = lineSide(s, side); return c && C.axis && c !== C.axis ? CROSS : 0; }
// how many of the others on set stand between the lens (at shot s, side) and the two it frames (part of one for someone
// who only stands close by the line: 1 right on it, 0 a metre off, or further from someone who takes up more room)
function crowded(s, side){
  lensAt(s, 0.5, side, Q);
  const p = playerPos(), b = C.actors[C.pair || 0], ends = [p, b && b.g && b.g.position].filter(Boolean);
  const talks = s.speaker >= 0 ? 1 : s.heroSpeaks ? 0 : -1;   // (whoever talks counts for more: 1.4 to the listener's 0.6, or 1 for someone the hero talks to: the shot is of them too)
  let n = atLens(Q);   // (a partner or a squadmate where the lens would stand)
  for (const [o, r] of [...C.actors.filter(a => a.g && a !== b).map(a => [a.g.position, girth(a)]), ...[...allies.filter(a => a.group && a.group.visible && !C.actors.some(c => c.g === a.group)).map(a => a.group.position), ...matesAround()].map(q => [q, BODY])]){
    for (const e of ends){
      const dx = e.x - Q.x, dz = e.z - Q.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((o.x - Q.x) * dx + (o.z - Q.z) * dz) / L2));
      if (t > 0.05 && t < 0.95) n += Math.max(0, Math.min(1, (r + 0.4 - Math.hypot(Q.x + dx * t - o.x, Q.z + dz * t - o.z)) / 0.6)) * (talks < 0 ? 1 : e === ends[talks] ? 1.4 : talks ? 0.6 : 1);
    }
  }
  return n;
}
// the longest lens with a clear view of its subject from one side or the other; failing them all, whichever saw the most
function pickSide(s){
  if (s.same){ for (const k of ['from', 'to', 'side', 'fov', 'rig', 'tall0', 'base', 'look', 'aside', 'shy']) s[k] = s.same[k]; if (s.side) return; }   // (the same picture going on under the next words)
  if (s.aim){ s.aim(s); return; }   // (it works out its own rig)
  if (s.tall && !s.tall0){
    s.tall0 = s.tall; const A = anchor(s.on), size = onActor(s.on) ? A.scale || 1 : 1, sc = s.key ? size : Math.max(1, size), two = s.kind === 'two', asp = camera.aspect;
    // (a narrow screen shows less to the sides: it takes in more height, so a face or the pair still fits across)
    let need = 0; if (two){ const p = playerPos(), b = C.actors[C.pair || 0]; need = (b && b.g ? Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z) + 1.5 : 0) / asp; }
    const tall = s.tall0.map(v => two ? Math.max(v, need) : v * sc * Math.max(1, 1.15 / asp)), list = s.lenses || (two ? PAIR_LENSES : LENSES);
    const from = s.from, to = s.to; let best = null;
    // (a foe on the field's own body wears its helmet higher over the joint than the story's people do: a little more head room)
    if (s.styled && onActor(s.on) && !C.actors[s.on === 'actor' ? 0 : s.on].kind){ s.look = { ...s.look, h: s.look.h + 0.1 }; tall[0] *= 1.08; tall[1] *= 1.08; }
    for (const fov of list){
      s.from = [from[0], reach(tall[0], fov), from[2] * size]; s.to = [to[0], reach(tall[1], fov), to[2] * size]; s.base = null;
      const k = placeShot(s, fov !== list[list.length - 1]);
      if (!best || k > best.k + 0.02) best = { k, from: s.from, to: s.to, side: s.side, fov };
      if (k > 0.97) break;
    }
    // (no room for the style's own angle, or the close-up's: half as low, then the plain one, level with the eyes)
    if (best.k < 0.9 && s.plain){ Object.assign(s, { plain: null, tall0: null, base: null, shy: true }, s.plain); pickSide(s); return; }
    s.from = best.from; s.to = best.to; s.side = best.side; s.fov = best.fov;
    if (two) headroom(s);
    keepLine(s);
    return;
  }
  placeShot(s, false); keepLine(s);
  if (s.frame){   // (framed on what it looks at, from where it stands)
    const A = anchor(s.look.on); lookPoint(s.look, L); lensAt(s, 0.5, s.side, Q);
    s.fov = Math.max(12, Math.min(52, 2 * Math.atan(s.frame * Math.max(1, A.scale || 1) * Math.max(1, 1 / camera.aspect) / 2 / Q.distanceTo(L)) * 180 / Math.PI));
  }
}
// a shot of two tips up till both heads are in the picture the letterbox leaves: a wide lens close in makes the nearer one tall
// in it, and the push in went on to take the top off their helmet (someone a head taller than the hero is as bad)
function headroom(s){
  const b = C.actors[C.pair || 0], edge = Math.atan(Math.tan(s.fov * Math.PI / 360) * (0.96 - 2 * CUT.bars)), heads = [[playerPos(), eyeOf('hero') + 0.3]];
  if (b && b.g) heads.push([b.g.position, eyeOf(b) + 0.35 * Math.max(1, b.scale || 1)]);
  lookPoint(s.look, L);
  let up = 0;
  for (const k of [0, 1]){
    lensAt(s, k, s.side, Q);
    const dx = L.x - Q.x, dz = L.z - Q.z, d = Math.hypot(dx, dz) || 1;
    for (const [p, top] of heads) up = Math.max(up, Q.y + Math.tan(Math.atan2(top - Q.y, ((p.x - Q.x) * dx + (p.z - Q.z) * dz) / d) - edge) * d - L.y);
  }
  if (up > 0) s.look = { ...s.look, h: s.look.h + up };
}
function keepLine(s){ if (s.kind === 'goal' || s.title && s.on === 'hero') return; const c = lineSide(s, s.side || 1); if (c) C.axis = c; }
// how clear the points in `at` ([x, y, z, how far either side of it counts too]) are from the lens all along shot s's
// move, not just where it starts and ends: a post can stand between the two. The worst of them counts, and it stops
// looking once that is no better than `floor`
const ALONG = [0, 1, 0.5, 0.25, 0.75], HEAD = 0.26;
function seenAll(s, side, at, floor){
  let v = 1;
  for (const k of ALONG){
    lensAt(s, k, side, Q);
    if (!lensFits(at[0][0], at[0][1], at[0][2], Q.x, Q.y, Q.z)) return 0;
    for (const [x, y, z, w] of at) for (const o of w ? [0, w, -w] : [0]){
      const l = Math.hypot(Q.x - x, Q.z - z) || 1;
      v = Math.min(v, sees(x + (Q.z - z) / l * o, y, z - (Q.x - x) / l * o, Q.x, Q.y, Q.z));
      if (v <= floor) return v;
    }
  }
  return v;
}
// choose the side (and, `exact` or not, a closer or wider stand) with the best view for this lens; how good it is (1: clear)
function placeShot(s, exact){
  s.side = 1;
  if (s.kind === 'two'){
    // a two-shot from whichever side of the pair nobody else on set stands in front of, with a clear view of both faces
    // (a wall or a hull behind swings it round, or in closer: round to the listener's end first, so whoever talks is seen
    // from the front, and it drifts that way too)
    const b = C.actors[C.pair || 0], p = playerPos();
    if (!s.base) s.base = [s.from.slice(), s.to.slice()];
    const [f0, t0] = s.base, at = [];
    // (each one's face, the top of the head, where a lamp hangs, and down to the belt: a long lens has more between it and them)
    for (const [q, e] of [[p, eyeOf('hero')], ...(b && b.g ? [[b.g.position, eyeOf(b)]] : [])]) for (const dy of s.tall ? [0.1, 1.0, -0.3] : [0.1]) at.push([q.x, e - dy, q.z, dy === 0.1 ? HEAD : 0]);
    const talks = s.speaker >= 0 ? 1 : s.heroSpeaks ? -1 : 0;
    let best = null, bestK = -9;
    search: for (const m of exact ? [1] : [1, 0.78, 0.6]) for (const da of [0, 0.35, -0.35, 0.6, -0.6]) for (const side of [1, -1]){
      const g = talks ? talks * side : 1;
      s.from = [(f0[0] + da) * g, f0[1] * m, f0[2]]; s.to = [(t0[0] + da) * g, t0[1] * m, t0[2]];
      const cost = crowded(s, side) * 0.5 + crosses(s, side) + (talks ? Math.max(0, -da) * 0.7 : 0);
      if (1 - cost <= bestK) continue;
      const k = seenAll(s, side, at, bestK + cost) - cost;
      if (k > bestK){ bestK = k; best = [s.from, s.to, side]; }
      if (k > 0.98) break search;
    }
    [s.from, s.to, s.side] = best;
    return bestK;
  }
  if (s.single){
    // a single on someone in a scene on set: from beside the one listening, wherever round them has a clear view of the
    // face (a crate or a wall there swings it wider, or in closer)
    lookPoint(s.look, L);
    const sd = Math.sign(s.from[0]) || 1, h0 = s.from[2], h1 = s.to[2], d0 = s.from[1], near = s.to[1] / d0;
    const eye = L.y - s.look.h * Math.max(1, anchor(s.on).scale || 1), at = [[L.x, eye - 0.1, L.z, HEAD], [L.x, eye + 0.3, L.z, 0], [L.x, L.y, L.z, 0]], people = (k) => { lensAt(s, k, 1, Q); return atLens(Q) + inWay(Q.x, Q.z, L, null); };
    let best = null, bestK = -9;
    search: for (const d of exact ? [d0] : [d0, d0 * 0.86, d0 * 0.72]) for (const a of [0.58, 0.8, 0.4, 1.05]) for (const side of [sd, -sd]){
      s.from = [a * side, d, h0]; s.to = [a * 0.82 * side, d * near, h1];
      const cost = 0.5 * Math.max(people(0), people(1)) + crosses(s, 1);
      if (1 - cost <= bestK) continue;
      const k = seenAll(s, 1, at, bestK + cost) - cost;
      if (k > bestK){ bestK = k; best = [s.from, s.to]; }
      if (k > 0.98) break search;
    }
    [s.from, s.to] = best;
    return bestK;
  }
  if (!s.mirror) return 1;
  lookPoint(s.look, L);
  if (s.tall){   // (a long lens stands well off: walls and scenery count as well as props)
    const see = (side) => { let v = 1; for (const k of [0, 1]){ lensAt(s, k, side, Q); v = Math.min(v, lensView(L.x, L.y, L.z, Q.x, Q.y, Q.z) - 0.5 * (inWay(Q.x, Q.z, L, onActor(s.on) ? C.actors[s.on === 'actor' ? 0 : s.on] : null) + atLens(Q))); } return v - crosses(s, side); };
    const a = see(1), b = a > 0.97 ? -9 : see(-1);
    if (b > a + 0.02) s.side = -1;
    return Math.max(a, b);
  }
  const A = anchor(s.look.on);   // (the face, and the body under it)
  // (a partner on their mark or a squadmate between the lens and the face counts against that side too: people aren't props)
  const view = (side) => { let v = 0; for (const k of [0, 1]){ lensAt(s, k, side, Q); v += sightClear(L.x, L.y, L.z, Q.x, Q.y, Q.z) + sightClear(A.x, A.y + 0.6, A.z, Q.x, Q.y, Q.z) - 0.8 * (inWay(Q.x, Q.z, L, null) + atLens(Q)); } return v; };
  // (someone walking in is seen past the hero, not hidden behind them)
  const hid = (side) => { const a = s.walk && C.actors[0]; if (!a || !a.g || s.on !== 'hero') return 0;
    const h = playerPos(); lensAt(s, 0.3, side, Q); let n = 0;
    for (const k of [0, 0.25, 0.5]){ const x = a.g.position.x + (s.walk[0] - a.g.position.x) * k - Q.x, z = a.g.position.z + (s.walk[1] - a.g.position.z) * k - Q.z, t = ((h.x - Q.x) * x + (h.z - Q.z) * z) / (x * x + z * z || 1);
      if (t > 0 && t < 1 && Math.hypot(Q.x + x * t - h.x, Q.z + z * t - h.z) < 0.75) n++; }
    return n; };
  // (a look over the hero's shoulder swings a little wider or tighter before it goes to the other shoulder)
  if (s.on === 'hero' && s.from[0] > 3 && C.axis){
    const f0 = s.from, t0 = s.to, keep = crosses(s, 1) ? -1 : 1; let best = null;
    for (const da of [0, 0.2, -0.16, 0.4, 0.62]){ s.from = [f0[0] + da, f0[1], f0[2]]; s.to = [t0[0] + da, t0[1], t0[2]]; const v = view(keep) - hid(keep) * 0.7; if (!best || v > best.v + 0.05) best = { v, f: s.from, t: s.to }; if (v > 3.9) break; }
    s.from = best.f; s.to = best.t;
  }
  if (view(-1) - hid(-1) * 0.7 - crosses(s, -1) * 2 > view(1) - hid(1) * 0.7 - crosses(s, 1) * 2 + 0.05) s.side = -1;
  return 1;
}

/* ---------- every frame (real time: the sim is frozen) ---------- */
let lastAt = 0;
export function updateCutscene(){
  // on the wall clock (a slow machine's capped frame time would stretch the scene out)
  const now = performance.now(), dt = Math.min(0.25, Math.max(0, (now - lastAt) / 1000));
  lastAt = now;
  if (!C.on) return;
  if (G.mode !== 'play'){ finish(false); return; }
  if (G.paused){ holdSkip(false, true); return; }   // the pause screen's own cuts take the lens until it closes
  stepHold(dt);
  if (!C.on) return;
  const s = C.shots[C.i];
  C.t += dt; stepSub(dt);
  if (C.t >= s.t){
    if (C.i + 1 >= C.shots.length){ finish(false); return; }
    C.i++; C.t = 0; showShot();
    return void updateCutscene();
  }
  for (const a of C.actors) updateActor(a, dt);
  makeRoom(C.actors, PRESSED);
  hideDouble(); hideTwins();
  restSquad(dt);
  if (s.picture) updateOnSet(dt);   // (whoever stays on is back on the field for it: asPicture)
  // the foe's blade lights the scene as it draws: the room goes down as the hand reaches for the hilt, and comes back as it cuts away
  if (s.draw && C.draw && C.t > 0.15 && s.t - C.t > 0.3){ const c = litBlade(C.actors[0], MK); mood(1, c === null ? null : MK, c || 0, c === null ? 0 : 1); }
  // the hero idles (and turns to whatever the scene faced them toward) while the sim stands still
  const pp = playerPos();
  stillHero();   // (nothing else may push the hero's velocity back up while the scene plays)
  if (C.draw && G.sceneLit && dt > 0) stepSceneLight(dt);
  if (s.yours && C.t > 0.1 && s.t - C.t > 0.3){   // (the room stays down for yours: you stand in the red of the foe's blade until your own lights you)
    if (heroBladeAt(MK)) mood(1, MK, heroBladeHex(), 1);
    else { const c = litBlade(C.actors[0], MK), at = player.group.position; if (c === null) mood(0.45, null, 0, 0); else { MK.sub(at).setY(0).setLength(1.3).add(at).y += 1.7; mood(0.7, MK, MKC.setHex(c).lerp(WHITE, 0.45).getHex(), 1); } }
  }
  if (dt > 0) animatePlayer(dt, pp, stance(), fwd(), rightV(), false);
  if (C.draw || C.blade) syncOffSaber(player, !isGunner());   // (Jar'Kai's second hilt off the belt with the first: the sim that keeps it in step stands still)
  if (C.one){ oneLens(s, dt, now); placeMark(); placeWords(dt); return; }
  // the lens: eased from `from` to `to` around the shot's anchor, kept out of props like the play camera
  const k0 = s.k0 || 0, k = ease(k0 + ((s.k1 ?? 1) - k0) * Math.min(1, C.t / (s.span || s.t))), A = anchor(s.on), sc = onActor(s.on) ? Math.max(1, A.scale || 1) : 1;
  if (s.rig) s.rig(k, P, L, C.t);   // (a shot that places its own lens: the standoff, a detail)
  else { lensAt(s, k, s.side || 1, P); lookPoint(s.look, L); }
  if (s.after) s.after(C.t, L);   // (the ship pulling away over a wide look: game/ship-shots.js)
  if (s.dim) mood(s.dim, null, 0, 0);   // (the room goes down, nothing lit: the two of them against what's bright behind)
  const oy = s.eye ? A.eye - 0.3 : A.y + 1.3 * sc, cl = s.rig ? 1 : cameraClearance(A.x, oy, A.z, P.x, P.y, P.z);
  if (cl < 1) P.set(A.x + (P.x - A.x) * cl, oy + (P.y - oy) * cl, A.z + (P.z - A.z) * cl);
  if (P.y < 0.35 && !s.rig) P.y = 0.35;
  // a camera operator's hands: the lens breathes a little (more on a close-up, none on a locked-off shot)
  // (or stands stock still, or is carried: data/scene-style.js)
  const T = now / 1000, S = s.styled ? styleOf(G.hero) : null, hand = s.still || S ? 0 : (s.fov && s.fov < 45 ? 0.022 : 0.012);
  P.x += Math.sin(T * 0.83) * hand; P.y += Math.sin(T * 1.13 + 1) * hand * 0.7; P.z += Math.sin(T * 0.71 + 2) * hand;
  L.x += Math.sin(T * 0.57 + 3) * hand * 0.6; L.y += Math.sin(T * 0.91 + 4) * hand * 0.5;
  const roll = S ? carry(s, S, k, T) : 0;
  camera.position.copy(P);
  camera.lookAt(L);
  if (roll) camera.rotateZ(roll);
  if (s.roll) camera.rotateZ(s.roll(C.t));   // (banking with a ship)
  // a prop still between the lens and the subject turns see-through (world/camblock.js): from the cut on, not a moment into the shot
  // (s.whole: framed by hand round what stands there, so all of it stays)
  if (s.picture || s.low) updatePropFade(P, pp.x, pp.y, pp.z, C.cut ? 1 : dt); else updatePropFade(P, L.x, L.y - 1, L.z, C.cut ? 1 : dt, s.whole ? Infinity : undefined);
  const cut = C.cut; C.cut = false;
  const fov = s.key === 'snap' ? snapFov(s) : s.fov || 50;
  if (Math.abs(camera.fov - fov) > 0.02){ camera.fov = fov; camera.updateProjectionMatrix(); }
  // fade in from black at the start, out at the very end
  // (not when the last shot is the picture play comes in from)
  const total = C.shots.length - 1, last = C.i === total && s.t - C.t < CUT.fadeOut && !(s.picture && gliding());
  el.classList.toggle('fade', last);
  placeMark(); placeWords(dt, cut);
}
/* what a style does to a frame once the lens is on its mark: the subject off to the side (the open part of the frame on the side
   they face), and the hands holding it. Both only turn the lens, by a share of the frame, so they read the same on any lens */
const CD = new THREE.Vector3();
function carry(s, S, k, T){
  const d = CD.subVectors(L, P).length(), tall = 2 * d * Math.tan((s.fov || 50) * Math.PI / 360), l = Math.hypot(CD.x, CD.z) || 1, rx = -CD.z / l, rz = CD.x / l;   // (rx, rz: to the right of the frame)
  let x = 0, y = 0, roll = 0;
  if (s.aside){ const A = anchor(s.on), f = Math.sin(A.yaw) * rx + Math.cos(A.yaw) * rz; x = (s.aside[0] + (s.aside[1] - s.aside[0]) * k) * camera.aspect * Math.max(-1, Math.min(1, f * 3)); }
  const h = S.hand && handheld();
  if (h){
    const t = T * S.hand.rate, m = S.hand.move * h * (s.key ? 0.6 : 1);
    // (a slow drift, a step's bob and a small correction, none of them in time with another; and it finds its frame just after a cut)
    x += m * (Math.sin(t * 0.9) * 0.6 + Math.sin(t * 2.3 + 1.3) * 0.3 + Math.sin(t * 4.1 + 0.4) * 0.12);
    y += m * (Math.sin(t * 1.15 + 2) * 0.5 + Math.sin(t * 2.9 + 0.6) * 0.32 + Math.sin(t * 5.3) * 0.1) + m * 1.6 * Math.exp(-C.t * 5) * (C.i % 2 ? 1 : -1);
    roll = S.hand.roll * h * (Math.sin(t * 0.7 + 1) * 0.7 + Math.sin(t * 1.9) * 0.3);
  }
  L.x += rx * x * tall; L.z += rz * x * tall; L.y += y * tall;
  return roll;
}
// the zoom in on the key line: from the frame before it to the close-up, quick, and then it stays
function snapFov(s){
  const q = Math.min(1, C.t / KEY.snap), m = 1 + 0.8 * (1 - q) * (1 - q);
  return 2 * Math.atan(Math.tan((s.fov || 50) * Math.PI / 360) * m) * 180 / Math.PI;
}
// who speaks, in the shot: a small mark over their head (hidden when they are out of the frame, or their head is up
// against its top edge: a close-up already says who it is)
const MK = new THREE.Vector3(), MKC = new THREE.Color(), WHITE = new THREE.Color(0xffffff);
function placeMark(){
  const mk = $('.cs-mark'), who = C.talker;
  if (!who || (who !== 'hero' && (!who.g || !who.g.parent || !who.g.visible))){ mk.classList.remove('on'); return; }
  camera.updateMatrixWorld();
  headOf(who, MK).project(camera);
  const W = innerWidth, H = innerHeight, x = (MK.x * 0.5 + 0.5) * W, y = (-MK.y * 0.5 + 0.5) * H;
  const top = H * (C.one ? 0 : CUT.bars) + 26;
  const inFrame = !bySpeaker() && MK.z < 1 && x > W * 0.04 && x < W * 0.96 && y > top && y < H * 0.8;
  mk.classList.toggle('on', inFrame);
  if (inFrame) mk.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
}

// the words beside whoever says them, if that is where the player wants them (ui/scene-say.js, game/say-place.js). A voice on the
// comlink belongs to the wrist it comes out of
const placeSay = sayPlacer($('.cs-line'), '.cs-say');
function placeWords(dt, cut = false){
  if (!bySpeaker() || !sub || !C.shown) return void placeSay({ key: null, rows: sub && C.shown ? rows : null }, dt);
  camera.updateMatrixWorld();
  const s = C.shots[C.i], H = innerHeight, bar = C.one ? 0 : H * CUT.bars, top = bar, bottom = H - bar;
  // (a scene filmed by hand doesn't say who is talking: whoever goes by that name on the field)
  if (s.line !== C.saidFor){ C.saidFor = s.line; C.said = C.talker || s.comms && farVoice(s.line && s.line[0]) ? null : s.line && C.actors.find(a => a.g && a.name === s.line[0]) || s.line && whoSays(s.line[0]) || null; }
  const talker = C.talker || C.said, comm = s.comms && farVoice(s.line && s.line[0]) === 'comm';
  const people = ['hero', ...C.actors, ...allies.filter(a => a.group && !C.actors.some(c => c.g === a.group)).map(a => ({ g: a.group, scale: 1 }))];
  if (talker && !people.includes(talker)) people.push(talker);
  const faces = facesOf(people, talker), own = faces.find(f => f.own), at = comm ? comlinkAt(top, bottom, true) : inPicture(own, top, bottom) ? own : null;
  // (who they say it to: the hero, or the one the hero talks to. Out of the picture: which side of it they stand on)
  const other = talker === 'hero' ? C.actors[s.pair ?? (C.pair || 0)] : talker ? 'hero' : null;
  placeSay({ at, faces, frame: [top, bottom], cut, rows, key: C.key + sub.id + ':' + sub.i, wait: !!C.one && !!(talker || comm),
    from: !at && talker ? Math.sign(across(talker)) : 0, to: at && other && (other === 'hero' || other.g) ? Math.sign(across(other) - across(talker)) : 0,
    avoid: () => boxesOf(['.cs-title.on', '.cs-where.on'].map($)) }, dt);
}
const rows = () => { $('.cs-say').style.maxWidth = rowsWide(sub.parts[sub.i]); };

/* ---------- a scene without cuts (data/cutscene-stage.js `oneshot`) ---------- */
// God of War's way: the scene never cuts away. The lens leaves the play camera from wherever it is, drifts round to whoever
// speaks, rises behind the hero for the objective, and settles back exactly where the play camera wants to be, with no
// letterbox, so the fight picks up in the same shot. The lens rides an orbit round the pair (the hero and the one they
// talk to), so a swing from one face to the other arcs round them instead of through them; every move is critically
// damped (it eases off and eases in, never snaps).
// castOff: how far round from the way the hero faced the cast stands (radians: off to one side, out of the play camera's
// view once the hero turns back to the field). drift/back: seconds for the opening drift and the settle back.
// lag: how long the lens takes to catch up with each new framing (seconds; more is lazier)
// talk: the most talk (seconds) a scene holds without cutting. People standing still for longer want cuts from face to face
// alone: ...and nobody else of the squad this near (m): they'd keep stepping in front of the faces of an unbroken shot
const ONE = { castOff: 1.25, drift: 3.0, back: 2.0, lag: 0.85, backLag: 0.5, walk: 1.5, talk: 12, alone: 10, near: 0.25 };
const DIR = new THREE.Vector3(), TP = new THREE.Vector3(), TL = new THREE.Vector3();
function smooth(o, k, to, st, dt){   // Unity's SmoothDamp on o[k] (its velocity in o[k + 'v'])
  const w = 2 / st, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const c = o[k] - to, tmp = ((o[k + 'v'] || 0) + w * c) * dt;
  o[k + 'v'] = ((o[k + 'v'] || 0) - w * tmp) * e;
  o[k] = to + (c + tmp) * e;
}
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function oneBegin(){
  const O = C.one, pp = playerPos(), b = C.actors[0], q = b && b.g ? b.g.position : null;
  O.px = q ? (pp.x + q.x) / 2 : pp.x; O.pz = q ? (pp.z + q.z) / 2 : pp.z; O.py = q ? Math.min(pp.y, q.y) : pp.y;
  O.Y = q ? yawTo(pp.x, pp.z, q.x, q.z) : G.yaw;
  const cp = camera.position;
  O.a = Math.atan2(cp.x - O.px, cp.z - O.pz); O.d = Math.max(1, Math.hypot(cp.x - O.px, cp.z - O.pz)); O.h = cp.y - O.py;
  camera.getWorldDirection(DIR);
  const r = Math.hypot(cp.x - O.px, cp.y - O.py - 1.5, cp.z - O.pz);
  O.lx = cp.x + DIR.x * r; O.ly = cp.y + DIR.y * r; O.lz = cp.z + DIR.z * r; O.fov = camera.fov;
}
// where the play camera will sit once the scene hands back: run its rig for a moment, read it, put the lens back
const probe = { P: new THREE.Vector3(), L: new THREE.Vector3(), fov: 60 };
function playCamera(){
  const pos = camera.position.clone(), quat = camera.quaternion.clone(), fov = camera.fov;
  G.cutscene = false; resetCameraRig();
  updateCamera(1 / 60);   // (straight after a reset it runs on to its resting spot by itself)
  G.cutscene = true;
  probe.P.copy(camera.position); camera.getWorldDirection(DIR); probe.L.copy(camera.position).addScaledVector(DIR, 10); probe.fov = camera.fov;
  camera.position.copy(pos); camera.quaternion.copy(quat); camera.fov = fov; camera.updateProjectionMatrix();
  resetCameraRig();
  return probe;
}
// what a beat frames: the lens as [angle round the pair, distance, height] and the point it looks at
function oneTarget(s, out){
  const O = C.one, pp = playerPos(), b = C.actors[0], sd = O.sd;
  const eh = eyeOf('hero'), eb = b && b.g ? eyeOf(b) : eh, mid = (eh + eb) / 2;
  // a point k of the way from the pair's middle to someone's face (0: between them; 1: on the face)
  // (who: 'hero', or one of the cast on set)
  const at = (who, k) => { const f = who === 'hero' ? null : who && who.g ? who : b, q = f ? f.g.position : pp, y = f ? eyeOf(f) : eh;
    return TL.set(O.px + (q.x - O.px) * k, mid + (y - mid) * k, O.pz + (q.z - O.pz) * k); };
  const orbit = (a, d, h, L, fov, face = null) => { out.a = a; out.d = d; out.h = h; out.L = L; out.fov = fov; out.face = face; return out; };
  const fromWorld = (P, L, fov) => orbit(Math.atan2(P.x - O.px, P.z - O.pz), Math.hypot(P.x - O.px, P.z - O.pz), P.y - O.py, L, fov);
  if (s.kind === 'back'){ const pc = playCamera(); out.P = pc.P; return fromWorld(pc.P, pc.L, pc.fov); }
  out.P = null;
  if (s.kind === 'goal'){   // up behind the hero (on the side away from the cast), over what they face
    const a = O.goalYaw + Math.PI - 0.45 * sd;
    TP.set(pp.x + Math.sin(a) * 6.2, pp.y + 3.2, pp.z + Math.cos(a) * 6.2);
    TL.set(pp.x + Math.sin(O.goalYaw) * 12, pp.y + 1.0, pp.z + Math.cos(O.goalYaw) * 12);
    return fromWorld(TP, TL, 50);
  }
  if (!b || !b.g) return orbit(O.goalYaw + Math.PI + 0.5 * sd, 4.2, eh - O.py + 0.4, at('hero', 1), 46);   // (nobody on set)
  if (s.kind === 'drift') return orbit(O.Y + sd * 2.1, 5.6, mid - O.py + 1.0, at('hero', 0.15), 48);
  const speaker = s.speaker != null ? s.speaker : (s.line && s.on === 'actor' ? 0 : -1);
  // a line holds while the lens creeps in a little (a still lens reads as a cut you didn't notice)
  const creep = 1 - 0.08 * Math.min(1, C.t / s.t);
  const sp = speaker >= 0 && C.actors[speaker];
  // the key line (data/scene-style.js): in to the face of whoever says it, or of the hero hearing it, once the line is under way
  if (s.key && C.t > s.t * ONE.near){
    const f = sp && sp.g ? sp : null, q = f ? f.g.position : pp, o = f ? pp : b.g.position, k = f ? f.scale || 1 : 1, up = styleOf(G.hero).key.up;
    const y = yawTo(q.x, q.z, o.x, o.z) + 0.5 * sd * (f ? -1 : 1), d = reach(1.05 * k, 30);
    TP.set(q.x + Math.sin(y) * d, (f ? eyeOf(f) : eh) + up, q.z + Math.cos(y) * d); TL.set(q.x, f ? eyeOf(f) : eh, q.z);
    return fromWorld(TP, TL, 30);
  }
  if (sp && sp.g){   // over the hero's shoulder, on whoever speaks (in a group, turned toward that one)
    const Ys = yawTo(pp.x, pp.z, sp.g.position.x, sp.g.position.z);
    return orbit(Ys + sd * 2.3, 4.9 * creep, eh - O.py + 0.15, at(sp, 0.6), 44, sp);   // (aimed between them: the hero's head stays in frame)
  }
  if (s.line) return orbit(O.Y + sd * 0.9, 4.4 * creep, eh - O.py + 0.08, at('hero', 0.65), 44);   // round past them to the hero's face
  return orbit(O.Y + sd * 1.75, 4.8, mid - O.py + 0.3, at('hero', 0), 46);   // the pair
}
// which way round from a beat's angle has nothing standing between the lens and the face it frames (a squadmate, or
// another of the cast): tried once a beat, so the lens commits to it instead of hunting frame to frame
function oneClear(s, tg, face){
  if (s.oneDa != null) return s.oneDa;
  const O = C.one, sd = O.sd;
  let best = 0, bestK = -1;
  s.oneFar = 1;
  far: for (const m of [1.6, 1.3]) for (const da of [0, 0.3, -0.3].map(v => v * sd)){   // (a longer lens from further off, the same framing, where there's room)
    const a = tg.a + da, d = tg.d * m;
    if (lensView(tg.L.x, tg.L.y, tg.L.z, O.px + Math.sin(a) * d, O.py + tg.h, O.pz + Math.cos(a) * d) - 0.5 * inWay(O.px + Math.sin(a) * d, O.pz + Math.cos(a) * d, tg.L, face) > 0.97){ s.oneFar = m; s.oneDa = da; break far; }
  }
  if (s.oneFar > 1)return s.oneDa;
  for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.9].map(v => v * sd)){
    const a = tg.a + da, x = O.px + Math.sin(a) * tg.d, y = O.py + tg.h, z = O.pz + Math.cos(a) * tg.d;
    const k = lensView(tg.L.x, tg.L.y, tg.L.z, x, y, z) - 0.5 * inWay(x, z, tg.L, face);
    if (k > bestK + 0.02){ bestK = k; best = da; }
    if (k > 0.97) break;
  }
  return (s.oneDa = best);
}
// how many figures (squadmates, the rest of the cast) stand on the line from the lens at (x, z) to the point L it looks at
// (people aren't props: the see-through fade and the ray miss them)
const BODY = 0.6, girth = (a) => a.kind ? girthOf(a.name) : BODY;   // (m from the middle of someone: more for a big one, or a shield held out)
function inWay(x, z, L, face){
  const dx = L.x - x, dz = L.z - z, L2 = dx * dx + dz * dz || 1;
  let n = 0;
  const test = (g, r = BODY) => { if (!g || !g.visible) return; const o = g.position, t = ((o.x - x) * dx + (o.z - z) * dz) / L2;
    if (t > 0.04 && t < 0.92 && Math.hypot(x + dx * t - o.x, z + dz * t - o.z) < r) n++; };
  for (const a of allies) test(a.group);
  for (const e of enemies) if (!C.actors.some(a => a.g === e.group)) test(e.group);
  for (const a of C.actors) if (a !== face) test(a.g, girth(a));
  for (const q of matesAround()) test({ position: q, visible: true });   // (a co-op partner on their mark)
  return n;
}
// how many partners or squadmates stand right where a lens would be (it would sit inside them, or their blade)
function atLens(Q){
  let n = 0;
  for (const q of matesAround()) if (Math.hypot(q.x - Q.x, q.z - Q.z) < 1.3) n++;
  for (const a of allies) if (a.group && a.group.visible && !C.actors.some(b => b.g === a.group) && Math.hypot(a.group.position.x - Q.x, a.group.position.z - Q.z) < 1.0) n++;
  return n;
}
const OT = {};
function oneLens(s, dt, now){
  const O = C.one, tg = oneTarget(s, OT), back = s.kind === 'back', st = back ? ONE.backLag : ONE.lag;
  if (!back && s.kind !== 'goal') { tg.a += oneClear(s, tg, tg.face); tg.d *= s.oneFar; tg.fov = 2 * Math.atan(Math.tan(tg.fov * Math.PI / 360) / s.oneFar) * 180 / Math.PI; }
  smooth(O, 'a', O.a + wrapA(tg.a - O.a), st, dt); smooth(O, 'd', tg.d, st, dt); smooth(O, 'h', tg.h, st, dt);
  smooth(O, 'lx', tg.L.x, st, dt); smooth(O, 'ly', tg.L.y, st, dt); smooth(O, 'lz', tg.L.z, st, dt); smooth(O, 'fov', tg.fov, st, dt);
  P.set(O.px + Math.sin(O.a) * O.d, O.py + O.h, O.pz + Math.cos(O.a) * O.d);
  L.set(O.lx, O.ly, O.lz);
  // kept out of props, like the play camera (pulled in toward the hero's head)
  const pp = playerPos(), oy = eyeOf('hero') - 0.2, cl = cameraClearance(pp.x, oy, pp.z, P.x, P.y, P.z);
  if (cl < 1) P.set(pp.x + (P.x - pp.x) * cl, oy + (P.y - oy) * cl, pp.z + (P.z - pp.z) * cl);
  if (P.y < 0.35) P.y = 0.35;
  // the last stretch of the settle lands exactly on the play camera, so the hand back has no seam at all
  let w = 0, fov = O.fov;
  if (back && tg.P){
    w = Math.min(1, Math.max(0, (C.t - (s.t - 1.1)) / 1.0)); w = w * w * (3 - 2 * w);
    P.lerp(tg.P, w); L.lerp(tg.L, w); fov += (tg.fov - fov) * w;
  }
  const hand = 0.014 * (1 - w), T = now / 1000;   // (an operator's hands: none by the time it is the play camera again)
  P.x += Math.sin(T * 0.83) * hand; P.y += Math.sin(T * 1.13 + 1) * hand * 0.7; P.z += Math.sin(T * 0.71 + 2) * hand;
  camera.position.copy(P);
  camera.lookAt(L);
  updatePropFade(P, L.x, L.y - 1, L.z, dt);
  if (Math.abs(camera.fov - fov) > 0.02){ camera.fov = fov; camera.updateProjectionMatrix(); }
  el.classList.remove('fade');
}
// the objective: whoever is on set heads off to their own side (and a little back), out of the shot before it hands back
function oneExit(){
  const O = C.one;
  for (const a of C.actors){
    if (!a.g || !a.own || a.holo || a.walk || a.stays) continue;   // (whoever stays on set stays at the hero's side: game/onset.js)
    const p = a.g.position;
    for (const da of [0, 0.4, -0.4, 0.8, -0.8]){
      const yaw = O.goalYaw + O.sd * 1.95 + da * O.sd, c = findClearSpawn(p.x + Math.sin(yaw) * 12, p.z + Math.cos(yaw) * 12, 0.6);
      if (segBlockedBySolids(p.x, p.z, c.x, c.z) && da !== -0.8) continue;
      const dist = Math.hypot(c.x - p.x, c.z - p.z);
      if (dist > 1) a.walk = { x0: p.x, z0: p.z, x1: c.x, z1: c.z, t: dist / ONE.walk, k: 0 };
      break;
    }
  }
}

/* ============================================================
   THE SCENES
   ============================================================ */
// where a watcher stands: ahead of the hero, in plain sight of them (nearer, or off to a side, until nothing is between)
function watchSpot(pp){
  const far = Math.min(16, shared.arenaHalf * 0.6);
  for (const d of [far, far * 0.75, far * 0.55]) for (const a of [0, 0.35, -0.35, 0.7, -0.7]){
    const yaw = G.yaw + a, c = findClearSpawn(pp.x + Math.sin(yaw) * d, pp.z + Math.cos(yaw) * d, 1.2);
    if (!segBlockedBySolids(pp.x, pp.z, c.x, c.z) && groundAt(c.x, c.z, 3.2) < 0.3 && sightClear(pp.x, pp.y + 1.5, pp.z, c.x, 1.0, c.z) > 0.97) return { ...c, yaw };
  }
  const c = findClearSpawn(pp.x + Math.sin(G.yaw) * far, pp.z + Math.cos(G.yaw) * far, 1.2);
  return { ...c, yaw: G.yaw };
}

/* ---------- a scene on set: the story's people standing there with the hero (data/cast.js, data/cutscene-stage.js) ---------- */
// where the cast stands: in front of the hero, spread across their view, on open ground in plain sight (big: how much room
// each takes up. A big one stands further off, and nobody stands inside another's)
function castSpots(big, pp, off = 0, names = []){
  const n = big.length, fan = n === 1 ? [0] : n === 2 ? [-0.42, 0.42] : [-0.62, 0, 0.62], spots = [];
  // (co-op partners and the squad stand where they are: the cast takes the ground round them, not a spot on top of one.
  // A squadmate who is one of the cast is out of sight: hideTwins)
  const others = [...matesAround(), ...allies.filter(a => a.group && a.state !== 'down' && !names.includes(a.def.name)).map(a => a.group.position)];
  for (const [i, a0] of fan.entries()){
    const more = big[i] - BODY, d0 = (n === 1 ? 2.7 : 2.9) + more;
    let pick = null;
    for (const d of [d0, d0 * 1.2, d0 * 0.85, d0 * 1.45]) for (const da of [0, 0.22, -0.22, 0.45, -0.45]){
      if (pick) break;
      const yaw = G.yaw + off + a0 + da, c = findClearSpawn(pp.x + Math.sin(yaw) * d, pp.z + Math.cos(yaw) * d, 0.6);
      if (Math.hypot(c.x - pp.x, c.z - pp.z) < BLOCK.cast + more || spots.some((q, k) => Math.hypot(q.x - c.x, q.z - c.z) < big[k] + big[i] - 0.1)) continue;
      if (others.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 1.3 + more)) continue;   // (not on a partner, nor a squadmate)
      if (segBlockedBySolids(pp.x, pp.z, c.x, c.z) || Math.abs(groundAt(c.x, c.z, pp.y + 1.5) - pp.y) > 0.45) continue;
      if (sightClear(pp.x, pp.y + 1.5, pp.z, c.x, pp.y + 1.5, c.z) < 0.95) continue;
      pick = c;
    }
    if (!pick){ const yaw = G.yaw + off + a0; pick = findClearSpawn(pp.x + Math.sin(yaw) * d0, pp.z + Math.cos(yaw) * d0, 0.6); spots.miss = (spots.miss || 0) + 1; }
    spots.push(pick);
  }
  return spots;
}
// how each speaker in the lines is staged: 'hero' (the hero's own line), a figure on set ('on' / 'holo'), 'off' (on the comlink), or
// 'far': heard, and on the field, but not one of the figures stood round the hero
function castPlan(lines, stage, inTalk, skip){
  const voice = storyVoice(), plan = new Map();
  for (const [who] of lines){
    if (!who || plan.has(who)) continue;
    if (who === 'YOU' || heroLine([who])) plan.set(who, 'hero');
    else if (who === skip || (stage.far || []).includes(who)) plan.set(who, 'far');
    else if (!castOf(who) || (stage.off || []).includes(who)) plan.set(who, 'off');
    else if ((stage.holo || []).includes(who)) plan.set(who, 'holo');
    // the story's voice is in the hero's ear, unless the scene before the fight has them there in person
    else if (who === voice && !inTalk.has(who) && !(stage.on || []).includes(who)) plan.set(who, 'off');
    else plan.set(who, 'on');
  }
  let n = 0;
  for (const [who, how] of plan) if ((how === 'on' || how === 'holo') && ++n > 3) plan.set(who, 'far');   // three on set at most
  return plan;
}
// a close on a figure, from beside the hero (side: which side), and its reverse, on the hero from beside the figure. (Not
// over the shoulder: the hero's guard puts an arm in the frame, and a wall behind them pushes the lens into their back.)
const overHero = (i, ln, side, t) => shot(i, [0.58 * side, 0, 0.04], [0.47 * side, 0, 0.02], t, { on: i, ...FACE }, { line: ln, speaker: i, tall: [1.8, 1.6], kind: 'close', single: true, eye: true });
const onHero = (ln, side, t, speaks) => shot('hero', [-0.6 * side, 0, -0.04], [-0.5 * side, 0, -0.06], t, { on: 'hero', ...FACE }, { line: ln, heroSpeaks: speaks, tall: [1.8, 1.6], kind: 'reverse', single: true, eye: true });
// the two of them side by side, from across the line between them
const twoShot = (i, ln, t, extra = {}) => shot('pair', [-0.15, 0, -0.1], [0.12, 0, -0.2], t, { on: 'pair', h: -0.45, eye: true }, { eye: true, mirror: true, line: ln, speaker: ln ? i : -1, pair: i, tall: [4.6, 4.1], kind: 'two', ...extra });
// the lines, shot by shot: on set, each speaker gets its close (now and then the pair, for air); the hero's lines play on
// the hero; anyone off set is a voice in the hero's ear, on the hero listening
// open: they start on the pair (not when the shot before them is the pair already: the same picture twice over)
// (a child's line is on the child, down where they stand: beside a grown-up in one frame they are a head at the foot of it)
const little = (who) => ((castOf(who) || {}).scale || 1) < 0.8;
function setShots(lines, plan, who2i, sideOf, where, open = true){
  const shots = [], main = who2i.size ? who2i.values().next().value : 0;
  lines.forEach((ln, k) => {
    const how = plan.get(ln[0]) || 'off', t = lineTime(ln), first = k === 0 && where !== undefined;
    let sh;
    if (how === 'on' || how === 'holo'){
      const i = who2i.get(ln[0]);
      sh = (k === 0 ? open : k % 4 === 3 && !little(ln[0])) ? twoShot(i, ln, t + (k === 0 ? 0.6 : 0)) : overHero(i, ln, sideOf(i), t);
    } else if (k === 0 && open && who2i.size){ sh = twoShot(main, ln, t + 0.6, { speaker: -1, heroSpeaks: how === 'hero', comms: how === 'off' }); }
    else if (how === 'hero') sh = who2i.size ? onHero(ln, sideOf(main), t, true) : heroLines([ln])[0];
    else { sh = who2i.size ? onHero(ln, sideOf(main), t, false) : heroLines([ln])[0]; sh.comms = how === 'off'; sh.kind = 'comms'; }
    if (first) sh.where = where;
    shots.push(sh);
  });
  return shots;
}
// whose face shot s is a single of: an actor's place on set, 'hero', or null (the pair, or no words)
const faceOn = (s) => s && s.line && s.tall && s.kind !== 'two' ? (onActor(s.on) ? (s.on === 'actor' ? 0 : s.on) : s.on === 'hero' ? 'hero' : null) : null;
// who says shot s's line: an actor's place on set, 'hero', or null (a voice in the ear)
const talker = (s) => s.comms ? null : s.speaker != null && s.speaker >= 0 ? s.speaker : s.line && onActor(s.on) ? (s.on === 'actor' ? 0 : s.on) : s.heroSpeaks || heroLine(s.line) ? 'hero' : null;
/* CUT LIKE A FILM: a finished list of shots is cut again before it plays, by the rules an editor works to.
     · the cut to whoever speaks next comes a moment BEFORE the line on screen ends, on their face as they take it in, so
       the cut and the voice never fall together;
     · a long line leaves the speaker for a moment, for the one listening (or, when a foe is talking, the hand at the
       hero's weapon), then comes back;
     · the size moves: after a wide, someone's first close is a loose one, the next is tighter, and the last line is the tightest.
   The side of the line is kept by the lens itself (placeShot). A split line is the same line on the subtitle and to a skip.
   shots: the scene's · foes: for each actor on set, is it a foe · main: who the hero is talking to when a line doesn't say */
const FILM = { lead: 0.75, share: 0.24, long: 6.2, foeLong: 4.6, away: 1.5, loose: 1.35, tight: 0.88 };
function filmCut(shots, foes, main = 0, holos = []){
  // the same words under another picture
  const under = (pic, s, t) => ({ ...pic, line: s.line, comms: s.comms, speaker: typeof talker(s) === 'number' ? talker(s) : -1, heroSpeaks: talker(s) === 'hero', t, title: undefined, where: undefined });
  const face = faceOn, key = keyShot(shots);
  // the sizes
  let since = 0, last = null;
  for (const s of shots){
    if (s.kind === 'two' || s.kind === 'stand' || !s.line){ since = 0; continue; }
    if (face(s) === null) continue;
    if (s.kind === 'close' || s.kind === 'reverse' || s.kind === 'comms'){ if (since < 2) s.tall = s.tall.map(v => v * FILM.loose); since++; }
    last = s;
  }
  if (last && since > 2) last.tall = last.tall.map(v => v * FILM.tight);
  const out = [];
  let hand = false;
  shots.forEach((s, i) => {
    const n = shots[i + 1], who = face(s), foe = typeof who === 'number' && foes[who];
    let mine = s, rest = s.t;
    if (s === key){ out.push(...closeUp(s, talker(s), holos)); return; }
    // away to the listener and back, inside a long line
    if (who !== null && talker(s) === who && s.t >= (foe ? FILM.foeLong : FILM.long)){
      const other = who === 'hero' ? main : 'hero', side = who === 'hero' ? -Math.sign(s.from[0]) || 1 : Math.sign(s.from[0]) || 1;
      let pic = null;
      if (other === 'hero'){ pic = foe && !hand ? detail('hilt', 1) : onHero(s.line, side, 1, false); if (pic.kind === 'detail') hand = true; }
      else if (other in foes) pic = overHero(other, s.line, side, 1);
      if (pic){
        const t0 = Math.max(1.6, s.t * 0.42), away = pic.kind === 'detail' ? 1.2 : FILM.away, a = { ...s, t: t0, k0: 0, k1: t0 / (s.t - away) };
        out.push(a, under(pic, s, away));
        mine = { ...s, t: s.t - t0 - away, k0: a.k1, k1: 1, same: a, title: undefined, where: undefined, faceActor: undefined };
        rest = mine.t;
      }
    }
    // the next one's face, a moment before their line
    const nf = face(n);
    if (s.line && nf !== null && nf !== who && n !== key && !n.comms && !s.comms && !n.title && n.where === undefined && !n.walk && n.faceActor == null && rest > 2){
      const lead = Math.min(FILM.lead, rest * FILM.share), T = under(n, s, lead);
      T.k0 = 0; T.k1 = lead / (lead + n.t); T.kind = 'listen';
      n.same = T; n.k0 = T.k1; n.k1 = 1;
      mine.t -= lead; out.push(mine, T);
    } else out.push(mine);
  });
  return dress(out);
}
/* THE CLOSE-UP. One line in a scene gets a face that fills the frame, and only one, so it means something: which is in
   data/scene-style.js. A duel with nothing more to say gives it to the hero's eyes, the moment before the blades (kind 'ready') */
function keyShot(shots){
  const at = shots.filter(s => s.line && s.line[1] && s.tall && (s.kind === 'two' || faceOn(s) !== null));
  const named = at.find(s => KEY_LINES.some(w => String(s.line[1]).includes(w))), eyes = shots.find(s => s.kind === 'ready');
  if (named || eyes) return named || eyes;
  let best = null, most = 0;
  at.forEach((s, i) => {
    const say = String(s.line[1]), v = (KEY_FEEL[feelingOf(s.line[0], say)] || 0) + i / at.length + (say.length < 60 ? 0.6 : 0) + (talker(s) === 'hero' ? 0.5 : 0) - (s.comms ? 0.8 : 0) - (i === 0 && at.length > 1 ? 0.7 : 0);
    if (v > most){ most = v; best = s; }
  });
  return best;
}
// the key line's shots: the close-up itself, after the picture it had, if that was the pair or the line is a long one
const KEY = { long: 4.6, first: 0.45, snap: 0.3 };   // (s · the share of the line before it · how long the zoom in takes)
function closeUp(s, talks, holos){
  const K = styleOf(G.hero).key, ghost = holos[talks], who = ghost ? 'hero' : s.kind === 'two' ? talks === null ? 'hero' : talks : null;
  // (a line on the pair is said again as a single on whoever says it, or on the hero hearing it. There is little to read in
  // a hologram's face: a call is a close-up of the hero hearing it too, bar a child's)
  const one = who === null ? s : { ...(who === 'hero' ? onHero(s.line, 1, s.t, talks === 'hero') : overHero(who, s.line, 1, s.t)), comms: s.comms, faceActor: s.faceActor, speaker: typeof talks === 'number' ? talks : -1 };
  const out = [], how = K.how === 'snap' && !handheld() ? 'cut' : K.how, split = ghost || s.kind === 'two' || how !== 'push' && s.t >= KEY.long;
  let t = s.line ? s.t : Math.max(s.t, 1.6);
  if (split){ const t0 = Math.max(1.6, s.t * KEY.first); out.push({ ...s, t: t0, k0: 0, k1: 0.5 }); t = Math.max(1.6, s.t - t0); }
  out.push({ ...one, t, key: how, title: split ? undefined : s.title, where: split ? undefined : s.where, faceActor: split ? undefined : one.faceActor });
  return out;
}
// every shot of a face or of the pair, in the hero's own style of filming (data/scene-style.js)
function dress(shots){
  const S = styleOf(G.hero);
  for (const s of shots){
    if (!s.tall || !s.eye || s.styled) continue;
    s.styled = true;
    const Z = s.kind === 'two' ? S.pair : s.key ? S.key : S.single, up = Z.up, v = (a) => [a[0], a[1], a[2] + up];
    s.plain = { from: s.from, to: s.to, look: s.look, lenses: null, aside: null, tall: s.tall, key: null };
    s.lenses = s.key ? S.single.lenses.slice(0, 3) : Z.lenses;
    s.from = v(s.from); s.to = v(s.to);
    if (s.kind === 'two'){ s.from[0] = Z.turn[0]; s.to[0] = Z.turn[1]; s.look = { ...s.look, h: -Z.look }; s.tall = s.tall.map((n, i) => n * Z.tall[i]); }
    else if (s.key){ s.tall = Z.tall.slice(); s.look = { ...s.look, h: -0.07 }; s.aside = Z.aside; }
    else { s.tall = s.tall.map((n, i) => n * Z.tall[i]); s.aside = Z.aside; }
    if (up < -0.5){ const half = (a) => [a[0], a[1], a[2] - up * 0.55]; s.plain = { from: half(s.from), to: half(s.to), look: s.look, lenses: s.lenses, aside: s.aside, tall: s.tall, plain: s.plain }; }
  }
  return shots;
}
// a camera in somebody's hands, how much of it the player wants: CAMERA SWAY, and none on COMFORT or with reduced motion
const handheld = () => { const h = styleOf(G.hero).hand; return h && camItself('calm') ? Math.min(1.6, (G.camSway ?? CAM_SWAY) / CAM_SWAY) : 0; };
// the end of a chapter's opening: the lens rises behind the hero and looks out over the field, and the objective comes up
// (from wherever behind the hero has a clear line: a shop wall or a crate stack behind them swings the lens round, or in)
// where the goal shot's lens comes down to: never under the head of a hero standing at ease, or a close one crops it
const goalLow = (d) => Math.max(2.45, d * 0.36);
// how far back it starts and ends, how high, and how far round, best first, each with how much clearer it has to be than
// the ones before it: up behind the hero; under a roof (an awning, a low arch) it stays down at their shoulders; and with
// a wall at their back, it looks out past one of them
const ROUND = [0.55, -0.55, 0.3, -0.3, 0.85, -0.85, 0];
const GOAL_AT = [...[7.2, 5.6, 4.4].map(d => [d, d * 0.74, d * 0.5, goalLow(d), ROUND, 0]), ...[7.2, 5.6, 4.4].map(d => [d, d * 0.74, 2.1, 1.9, ROUND, 0.2]),
                 ...[3.4, 2.7, 2].map(d => [d, d * 0.88, 2.6, 2.5, ROUND.slice(0, 4), 0.4])];
function goalShot(goal, yaw){
  const pp = playerPos();
  const clear = (a, d, h) => lensView(pp.x, pp.y + 1.5, pp.z, pp.x + Math.sin(yaw + a) * d, pp.y + h, pp.z + Math.cos(yaw + a) * d)
    - 0.3 * inWay(pp.x + Math.sin(yaw + a) * d, pp.z + Math.cos(yaw + a) * d, pp, null);   // (nor a squadmate stood across it)
  let best = null, bestK = -1;
  search: for (const [d0, d1, h0, h1, round, cost] of GOAL_AT) for (const a of round){
    if (1 - cost <= bestK) break search;
    const k = Math.min(clear(Math.PI + a, d0, h0), clear(Math.PI + a * 0.25, d1, h1), clear(Math.PI + a * 0.6, (d0 + d1) / 2, (h0 + h1) / 2)) - cost;
    if (k > bestK){ bestK = k; best = [a, d0, d1, h0, h1]; }
    if (k + cost > 0.98) break search;
  }
  const [a, d0, d1, h0, h1] = best;
  return asPicture(shot('hero', [Math.PI + a, d0, h0], [Math.PI + a * 0.25, d1, h1], Math.max(3.6, goal.length / CUT.readRate + 1.6),
    { on: 'hero', ahead: 12, h: 1.0 }, { goal, dropCast: true, kind: 'goal', faceYaw: yaw }), yaw);
}
/* an opening's last shot is the place's first picture (game/first-picture.js): the hero from low behind, the place over them,
   with the objective across it, and play comes in from there without a cut (finish). It is worked out as the shot comes up, once
   the cast has left the set and whoever stays (game/onset.js) stands where play will find them. With no clear view for one, the
   shot is what it was */
function asPicture(s, yaw){
  s.aim = () => {
    s.side = 1;
    if (C.kept.length){ keepCast(C.kept, C.keepYaw); C.kept = []; }
    const p = openingPicture(yaw, lookedUp);
    if (!p) return;
    pictureShot(p); Object.assign(s, { picture: p, fov: p.fov, still: true, at: 0, t: Math.max(s.t, OPEN.hold), rig: (k, pos, look) => { s.at = k; pictureAt(p, k, pos, look); } });
  };
  return s;
}

// the chapter the run is on, as its story tells it (its talk, its opening, its stage)
function chapterNow(id){
  const c = G.chapter >= 0 && chapterOrder(G.actTwo)[G.chapter];
  return c && c.id === id ? c : null;
}

// a chapter's opening (game/campaign.js, when its card closes): the place and the chapter's title, then the scene before
// the fight played on set (the chapter's `talk`: the people in it stand there with the hero, or call in as holograms),
// the chapter's own opening lines, and last the objective, over the field. Sets G.talkStaged to the chapter's id when its
// talk played here (the card's own retelling of it then stays quiet: game/campaign.js).
// own: a story's own opening for the chapter (its `opening`: plain lines, whoever is playing)
const everyHero = (v) => ({ jedi: v, mando: v });
export function playOpening(id, title, own){
  if (!C.on) G.talkStaged = null;   // (set again below if this chapter's talk plays here)
  const c = chapterNow(id);
  // (the shared openings are the Jedi's and the Mando's words: a story of the trooper's own doesn't borrow them, bar its prologue's)
  const o = own ? { ...everyHero(own.lines), rival: own.rival && { ...everyHero(own.rival), line: own.rival.line }, quarry: own.quarry }
                : (c && c.story === 'trooper' && !OPENINGS[id]?.trooper && id !== 'order') ? null : OPENINGS[id];
  const stage = (c && STAGE[c.story || ''] && STAGE[c.story][id]) || {};
  const talk = c && c.talk && Array.isArray(c.talk.lines) ? c.talk.lines.filter(l => Array.isArray(l) && l[1]) : [];
  if ((!o && !talk.length && !stage.goal) || C.on || G.mode !== 'play' || seen.has('open:' + id)) return false;
  prepScene(null);   // (the hero on their feet, and off a partner they stand on top of, before the cast is placed round them)
  const field = G.yaw;   // the way the chapter set the hero down: the objective is looked for out there, and play resumes facing it
  let lines = ((o && pick(o)) || []).slice();
  // (a chapter with pictures of its own: `film` in data/cutscene-stage.js. Whoever binds it places every lens, and the goal closes it like any other)
  const film = stage.film && FILMS[stage.film] && FILMS[stage.film]([...talk, ...lines], filmShot, title);
  if (film){
    lookedUp = false;
    const ok = start({ key: 'open:' + id, shots: [...film, ...(stage.goal ? [goalShot(stage.goal, field)] : [])], actors: [], face: null, keepYaw: field });
    if (ok && talk.length) G.talkStaged = id;
    return ok;
  }
  const shots = [firstLook(title, stage.giant)], actors = [], later = [];
  const pp = playerPos();
  let face = null, quarryName = null;
  // someone already in the chapter's way: the chase's quarry up ahead, or a rival watching from across the field. Their
  // shots come after the talk (the hero turns to them then); they are actor 0, the cast after them
  if (o && o.quarry){
    const q = boundActor('quarry');
    if (q){
      actors.push(q);
      const g = q.g.position; face = [g.x, g.z];
      quarryName = lines[0] && lines[0][0];
      const ov = overShoulder(2.2); ov.faceActor = 0;
      later.push(ov, ...actorLines(lines.slice(0, 1)));
      lines = lines.slice(1);
    }
  } else if (o && o.rival){   // it walks into view, says its piece, and stays to watch
    const r = pick(o.rival), spot = watchSpot(pp), side = { x: Math.cos(spot.yaw), z: -Math.sin(spot.yaw) };
    face = [spot.x, spot.z];
    const w = walkFrom(spot.x, spot.z, Math.atan2(-side.x, -side.z), 3.2), a = makeActor(r, w.x, w.z, 0);
    actors.push(a);
    const ov = overShoulder(2.6); ov.walk = [spot.x, spot.z, 2.4]; ov.faceActor = 0;
    later.push(ov, ...actorLines([pick(o.rival.line)], r.name));
  }
  // the scene on set: the talk, then the opening's own lines, with whoever is in them standing there (the opening's lines
  // after the one watching has had its say)
  const all = [...talk, ...lines], inTalk = new Set(talk.map(l => l[0]));
  const plan = castPlan(all, stage, inTalk, quarryName);
  const cast = [...plan].filter(([, how]) => how === 'on' || how === 'holo').map(([who, how]) => ({ who, holo: how === 'holo' }));
  const who2i = new Map();
  let castFace = null;
  // a scene without cuts (data/cutscene-stage.js `oneshot`): the cast stands off to one side, so the hero turns to them to
  // talk and back to the field for the objective. Only for a few words between the hero and the cast (ONE.talk, ONE.alone)
  const one = stage.oneshot && !actors.length && all.reduce((t, l) => t + lineTime(l), 0) <= ONE.talk
    && !allies.some(a => a.group && !(a.def.aide && plan.get(a.def.name) === 'on') && Math.hypot(a.group.position.x - pp.x, a.group.position.z - pp.z) < ONE.alone) ? { sd: 1, goalYaw: field } : null;
  if (cast.length){
    const names = cast.filter(m => !m.holo).map(m => m.who);
    const big = cast.map(m => girthOf(m.who));
    let spots = castSpots(big, pp, one ? ONE.castOff : 0, names);
    if (one && spots.miss){ const alt = castSpots(big, pp, -ONE.castOff, names); if ((alt.miss || 0) < spots.miss){ spots = alt; one.sd = -1; } }
    const base = actors.length;
    cast.forEach((m, k) => {
      const sp = spots[k], F = makeFigure(m.who, sp.x, sp.z, yawTo(sp.x, sp.z, pp.x, pp.z), { holo: m.holo, scene: true });
      if (!F){ plan.set(m.who, 'off'); return; }
      F.stays = !m.holo && !!castOf(m.who).stays && stage.stay !== false && !squadHas(m.who);   // (they stay on the field after: game/onset.js. One who fights beside you is there already)
      F.look = pp; F.room = big[k];   // (how much room they take up: game/blocking.js spaceFor)
      who2i.set(m.who, actors.length);
      actors.push(F);
    });
    if (who2i.size){ const g = actors[base].g.position; castFace = [g.x, g.z]; }
  }
  // the hero faces whoever they talk to first; which side of them a close is shot from: the side the figure stands on
  const first = castFace || face;
  const heroYaw = first ? yawTo(pp.x, pp.z, first[0], first[1]) : G.yaw;
  const sideOf = (i) => { const a = actors[i]; if (!a || !a.g) return 1; const r = Math.sin(yawTo(pp.x, pp.z, a.g.position.x, a.g.position.z) - heroYaw); return r >= 0 ? -1 : 1; };
  const where = talk.length ? (stage.where !== undefined ? stage.where : (c.talk.where || null)) : undefined;
  shots.push(...setShots(talk, plan, who2i, sideOf, where), ...later);
  shots.push(...setShots(lines, plan, who2i, sideOf, undefined, shots[shots.length - 1].kind !== 'two'));
  if (later.length && castFace && lines.length){ const k = shots.length - lines.length; shots[k].faceActor = who2i.values().next().value; }   // (back to the cast for the rest)
  const endYaw = face ? yawTo(pp.x, pp.z, face[0], face[1]) : field;
  let cut = false;
  C.building = actors.map(a => a.g);   // (the cast on set doesn't block the objective's view: rayClear)
  if (one){
    const key = keyShot(shots); if (key) key.key = 'one';   // (no cut: the lens goes in to that face, and comes away after)
    // no wide shot and no cut to the objective: the title comes up as the lens drifts off the play camera, the objective
    // as it rises behind the hero, and last it settles back where the play camera sits (oneLens)
    const beat = (t, extra) => shot('hero', [0, 1, 1], [0, 1, 1], t, { on: 'hero', h: 1 }, extra);
    shots[0] = beat(ONE.drift, { title, kind: 'drift' });
    shots.push(beat(stage.goal ? Math.max(3.6, stage.goal.length / CUT.readRate + 1.6) : 1.8, { goal: stage.goal || undefined, kind: 'goal', faceYaw: one.goalYaw }),
               beat(ONE.back, { kind: 'back' }));
  } else { shots.push(stage.goal ? goalShot(stage.goal, endYaw) : asPicture({ ...settle(), faceYaw: endYaw, dropCast: true }, endYaw)); cut = true; }
  C.building = null;
  if (stage.ship && !one && cut) shots[0].aim = null, shots.unshift(...shipShots(stage.ship, title, shots[0]));   // (on the way in, the hero's own ship: game/ship-shots.js)
  const foes = actors.map(a => a.kind ? !!(castOf(a.name) && castOf(a.name).foe) : true), played = cut ? filmCut(shots, foes, who2i.size ? who2i.values().next().value : 0, actors.map(a => !!a.holo && !little(a.name))) : shots;
  const ok = start({ key: 'open:' + id, shots: played, actors, face: first, one, keepYaw: endYaw, empty: !!stage.empty });   // (if it can't, start drops the cast it was given)
  if (ok && talk.length) G.talkStaged = id;
  return ok;
}

// a mission duel's entrance (game/mission.js, before its foe steps in). spec: { mid, foe, name, kicker, tint, scale,
// at: [x, z], line, quarry } as the host's hero sees the foe. Returns false when no scene plays (seen, or one is up).
// stage: on a guest, the host's marks for this scene (game/blocking.js)
export function playDuelIntro(spec, share = true, stage = null){
  if (!canStart('duel:' + spec.mid)) return false;   // (a retry: seen already, so no stand-in is built for it)
  if (!share && !spec.quarry && realFoeAt(spec.at)) return false;   // (a guest's copy that reached it too late: the real one is here already)
  prepScene(stage);   // (the hero on their feet, a guest on its mark beside the host, before anyone is placed round them)
  const jedi = G.chapter >= 0 && storyHero() === 'jedi' && JEDI_DUELS[spec.mid];   // (the Jedi's story has its own words for some)
  const lines = spec.talk ? [] : ((jedi && storyWords(jedi)) || (DUELS[spec.mid] && pick(DUELS[spec.mid])) || (spec.line ? [[null, spec.line]] : [])).slice();
  const actors = [];
  let at = spec.at;
  if (spec.quarry){
    const q = boundActor('quarry');
    if (!q) return false;
    q.scale = spec.scale || 1; actors.push(q); at = [q.g.position.x, q.g.position.z];
  } else {
    const pp = playerPos();
    // it walks up to its mark, where the real foe steps in after: a hero left standing on that mark by the fight before
    // steps back off it to talking distance (more from a bigger foe: game/blocking.js spaceFor), so the two don't end up
    // inside each other
    const a = makeActor(spec, at[0], at[1], 0);
    heroOff(at[0], at[1], spaceFor(a));
    const away = Math.atan2(at[0] - pp.x, at[1] - pp.z);
    const from = spec.near ? { x: at[0], z: at[1] } : walkFrom(at[0], at[1], away, 5);   // (near: they were standing there already: game/run-in.js)
    a.g.position.set(from.x, groundAt(from.x, from.z, 3.2), from.z); a.g.rotation.y = away + Math.PI;
    actors.push(a);
  }
  const ov = overShoulder(spec.quarry ? 1.8 : 1.3);
  if (!spec.quarry && !spec.near) ov.walk = [at[0], at[1], spec.finale ? 3.6 : 2.4];
  // it comes on: low and in front of it, the lens backing off as it walks up (the quarry is already standing: none)
  const track = !spec.quarry && !spec.near && shot('actor', [0.75, 4.6, 0.45], [0.45, 3.5, 0.75], 1.3, { on: 'actor', h: 1.45 }, { fov: 44, mirror: true, kind: 'walk' });
  const foeLines = [], rest = [];
  for (const ln of lines) (ln[0] ? rest : foeLines).push(ln);
  const close = actorLines(foeLines.length ? foeLines : [[spec.name, '']], spec.name);
  if (!foeLines.length && !spec.talk){ close[0].line = null; close[0].t = 2.2; }
  // straight on out of the mission before it (game/run-in.js): the two of you talk first, face to face, turn about
  if (spec.talk){ close.length = 0; for (const [who, words] of spec.talk) close.push(...(who === 'YOU' ? heroLines([[who, words]]) : actorLines([[null, words]], who))); }
  close[0].title = { k: spec.kicker || 'DUEL', h: spec.called || shownName(spec.name) };
  // the hero squares up to it: a beat on their face, low, before the fight (unless they have a line of their own)
  const ready = rest.length ? [] : [shot('hero', [0.5, 0, 0.0], [0.38, 0, -0.05], 1.2, { on: 'hero', ...FACE }, { eye: true, tall: [1.8, 1.55], mirror: true, kind: 'ready' })];
  // a saber wielder: both start with the hilt on the belt, and it draws at the end (game/duel-draw.js)
  const foe = actors[0], blade = !!(foe && foe.g && foe.g.userData.saber && (spec.quarry || (ENEMY_TYPES[spec.foe] || {}).weapon === 'saber'));
  if (blade) foe.drawForm = namedForm({ name: spec.name, form: spec.form }, spec.foe || 'acolyte').form;
  else if (foe && foe.own && foe.g) standFoe(foe, foeType(ENEMY_TYPES[spec.foe] ? spec.foe : 'duelist', !!spec.name), namedForm({ name: spec.name, form: spec.form }, spec.foe).form);
  // a final boss: his boots first, then the two of them across the floor with his name over it, and that wide frame again
  // once the blades are out
  const big = !!spec.finale;
  if (big){ close[0].title = null; ready.unshift(detail('hilt', 1.1)); }
  const shots = [ov, ...(big && track ? [detail('boots', 1.1)] : []), ...(track ? [track] : []),
    ...(big ? [standoff(3.0, { title: { k: spec.kicker || 'DUEL', h: spec.called || shownName(spec.name) } })] : []), ...close, ...heroLines(rest), ...ready, ...(blade ? [drawShot(), ...yourShot()] : foe && foe.draw ? [squareShot()] : []),
    ...(big ? [standoff(1.3)] : []), settle({ on: 'actor', h: 1.2 })];
  return start({ key: 'duel:' + spec.mid, shots: filmCut(shots, [true]), actors, face: at, draw: blade, share: share ? { k: 'duel', spec } : null, stage });
}

// a boss arrives (game/flow.js, game/sandbox.js): the two of them across the floor with his name over it, then him, low;
// his line and the voice's answer; the hand at the hilt, his blade, and that wide frame again as the fight begins.
// Outside the story he has nothing to say: the same arrival without the words
export function playBossIntro(share = true, stage = null){
  const story = G.chapter >= 0, fin = shared.finale && shared.finale.fin, key = 'boss:' + (story ? G.chapter : (fin && fin.id) || 'any');
  const b = canStart(key) && boundActor('boss');
  if (!b) return false;
  prepScene(stage);
  b.scale = shared.finale && b.g === shared.finale.group ? b.g.scale.x : 1.4;   // (a final boss on a foe's body: his own size)
  const own = story && { mando: MANDO_BOSS, jedi: storyWords(JEDI_BOSS) }[storyHero()];
  const lines = story ? (own || pick(BOSS)).slice() : [],   // (a story's own: data/campaign-mando.js, data/campaign-jedi.js)
        [name, epithet] = ((fin && (fin.def.title || fin.def.name)) || (isTrooper() ? MARSHAL_BOSS.title : isGunner() ? MAGISTRATE.title : VEXIS.title)).split(' — ');
  const first = shot('actor', [0.6, 5, 0.9], [0.4, 4.4, 1.3], lines.length ? lineTime(lines[0]) : 1.8, { on: 'actor', h: 2.2 }, { line: lines[0] || null, mirror: true });
  const g = b.g.position;
  // Darth Vexis's blade is out while he talks, and lights at the end (the Iron Magistrate's war-spear has no hilt to draw)
  const blade = b.g.userData.saber ? true : !isGunner() && !!b.g.userData.hand;
  if (blade) b.drawForm = (fin && fin.def.form) || (BOSS_FORM.sith || {}).form;
  const shots = [standoff(3.2, { title: { k: story ? String((chapterOrder(G.actTwo)[G.chapter] || {}).world || 'EXEGOL') : 'FINAL BOSS', h: name, p: epithet || '' } }), first, ...heroLines(lines.slice(1)), detail('hilt', 1.1),
    ...(blade ? [drawShot(), ...yourShot()] : []), standoff(1.3), settle({ on: 'actor', h: 1.8 })];
  return start({ key, shots: filmCut(shots, [true]), actors: [b], face: [g.x, g.z], draw: blade, share: share ? { k: 'boss' } : null, stage });
}

// any other scene by id (data/cutscenes.js SCENES): opts.mark [x, z] for a 'mark' scene, opts.onDone, opts.key (once a visit)
// (a scene with pictures of its own, `shots: 'film'`: whoever binds it places every lens. pic(seconds, rig(k, P, L, t), { fov, line, heroSpeaks, part }): game/film-found.js.
//  part: this picture has only that much of its line, 0..1, and the pictures after it have the rest. whole: nothing in it turns see-through)
const FILMS = {};
export const bindFilm = (id, fn) => { FILMS[id] = fn; };
const filmShot = (t, rig, extra = {}) => shot('hero', [0, 1, 1], [0, 1, 1], extra.line ? Math.max(t, lineTime(extra.line) * (extra.part || 1)) : t, { on: 'hero', h: 1 }, { kind: 'film', aim(){}, rig, ...extra });
export function playScene(id, opts = {}){
  const d = SCENES[id];
  if (!d || !canStart(opts.key)) return false;
  prepScene(opts.stage || null);   // (the hero on their feet, a guest on its mark beside the host)
  const lines = (opts.lines || pick(d) || []).slice(), actors = (opts.actors || []).slice();   // (opts.lines: a story's own words for the scene · actors: its own people, already standing there · bare: it does not come back to the hero)
  let shots;
  if (d.shots === 'mark' && opts.mark){
    const [mx, mz] = opts.mark;
    if (d.actor){ const r = pick(d.actor), pp = playerPos(); actors.push(makeActor(r, mx, mz, yawTo(mx, mz, pp.x, pp.z))); }
    shots = actors.length ? filmCut([overShoulder(1.6), ...actorLines(lines.slice(0, 1)), ...heroLines(lines.slice(1)), settle()], [true])
                          : filmCut([shot('mark', [0.6, 6, 2.2], [0.4, 5, 2.0], 2.4, { on: 'mark', h: 1.0 }), ...heroLines(lines), settle()], []);
  } else if (d.shots === 'film' && FILMS[id]) shots = [...FILMS[id](lines, filmShot), ...(opts.bare ? [] : [settle()])];
  else shots = filmCut([...heroLines(lines), settle()], []);
  return start({ key: opts.key, shots, actors, face: actors.length && !opts.actors ? 'actor' : opts.mark, mark: opts.mark ? { x: opts.mark[0], z: opts.mark[1] } : null,
                 onDone: opts.onDone, share: opts.share === false ? null : { k: 'scene', id, mark: opts.mark || null }, stage: opts.stage || null, empty: d.empty });
}

/* ---------- skipping ---------- */
// One key does both: a TAP of Space (or Enter, or a pad's A) moves on to the next line; HOLDING it for SKIP_HOLD seconds
// (the ring fills) skips the whole scene. A pad's MENU skips at once. A press let go after TAP_MAX seconds was the start
// of a hold that changed its mind: it does nothing. Space and A are jump too, so taps in the scene's first FIRST_GUARD
// seconds don't count (mashing jump as a fight ends shouldn't eat the first line), and a press that began before the
// scene did is never read. Esc doesn't skip: it pauses, and the scene waits under the pause screen.
// In co-op a tap only moves this player's own copy of the scene on; the hold is the skip vote (skipping below).
const SKIP_HOLD = 0.7, TAP_MAX = 0.3, FIRST_GUARD = 0.35, RING = 2 * Math.PI * 8;
const hold = { on: false, at: 0, t: 0 };   // t: the ring's fill (0..1), which drains back when the key is let go early
// (both timed on the wall clock, not by frames: a slow frame can't stretch a hold or turn a tap into one)
const since = (at) => (performance.now() - at) / 1000;
// on: the key (or A) is down. quiet: let go without counting it as a tap (a pause, a new scene)
export function holdSkip(on, quiet){
  if (!C.on){ hold.on = false; hold.t = 0; return; }
  if (on && !hold.on){ hold.at = performance.now(); hold.t = 0; }
  if (!on && hold.on && !quiet){
    const held = since(hold.at);
    if (held >= SKIP_HOLD){ hold.on = false; hold.t = 0; el.classList.remove('holding'); skipScene(); return; }   // (held long enough between two frames)
    if (held < TAP_MAX && since(C.at) >= FIRST_GUARD) nextLine();
  }
  hold.on = !!on;
  if (!hold.on) el.classList.remove('holding');
}
function stepHold(dt){
  if (!hold.on){ hold.t = Math.max(0, hold.t - dt * 3 / SKIP_HOLD); }
  else {
    const held = since(hold.at);
    hold.t = Math.min(1, held / SKIP_HOLD);
    if (held >= TAP_MAX * 0.5) el.classList.add('holding');   // (a tap never flashes the ring)
    if (held >= SKIP_HOLD){ hold.on = false; hold.t = 0; el.classList.remove('holding'); skipScene(); return; }
  }
  $('.cs-ring .fg').style.strokeDashoffset = (RING * (1 - hold.t)).toFixed(2);
}
// a tap: on to the next beat (the next shot with a different line, a title or the objective). The shots in between still
// play their cues (who stands where, who the hero faces, the cast leaving), just without their time on screen.
// Past the last beat the scene ends as if it had played out (not a skip: in co-op nobody else's copy is cut short).
export function nextLine(){
  if (!C.on) return;
  const cur = C.shots[C.i];
  let j = C.i + 1;
  while (j < C.shots.length && cur.line && C.shots[j].line === cur.line && !C.shots[j].title && !C.shots[j].goal) j++;
  if (j >= C.shots.length){ finish(false); return; }
  while (C.i < j){ C.i++; C.t = 0; showShot(); }
}
window.addEventListener('keydown', (e) => {
  if (!C.on || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); e.stopPropagation();
  if (e.repeat) return;
  holdSkip(true);
}, true);
window.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') holdSkip(false); }, true);   // (the key's own release still reaches the game)

/* ---------- co-op: the host's scenes play for the guest too; either side's skip ends both; foes hold while either watches ---------- */
on('csp', (m) => {
  if (net.role !== 'guest' || !m.s) return;
  try { guestCopy(m); } finally { if (connected()) send({ t: 'csa' }); }   // (played or not, the host hears back: askGuests)
});
function guestCopy(m){
  if (C.on || G.cardUp || G.mode !== 'play') return;
  const s = m.s;
  // (st: where the host's hero stands and the speaker is, after the host gave them room: this guest takes its mark beside
  // the host, and a foe breaking off stands where the host's copy of it does: game/blocking.js)
  const st = m.st && Array.isArray(m.st.lead) && Array.isArray(m.st.at) ? m.st : null;
  if (s.k === 'duel'){ playDuelIntro(s.spec, false, st); meetNamed(s.spec.name, s.spec.foe, s.spec.mid); }   // (the guest's codex: game/codex.js)
  else if (s.k === 'boss') bossWhenHere(st, performance.now());
  else if (s.k === 'scene') playScene(s.id, { mark: st && s.mark && SCENES[s.id] && SCENES[s.id].actor ? st.at : s.mark, share: false, stage: st });
}
// the boss's entrance on a guest frames his puppet, which lands with one of the host's next snapshots: on a slow link that
// is well after the word to play it, so it waits for him (a fixed beat used to miss him, and the guest got no entrance)
const BOSS_WAIT = 4000;   // (ms) longer and the host's copy is over: the fight is on
function bossWhenHere(st, t0){
  if (C.on || G.mode !== 'play' || performance.now() - t0 > BOSS_WAIT) return;
  if (binders.boss()) setTimeout(() => playBossIntro(false, st), 60);   // (a frame for his pose to land)
  else setTimeout(() => bossWhenHere(st, t0), 100);
}
on('csk', (m) => { if (C.on && (!m.k || m.k === C.key)) finish(false); });
const watching = new Set();   // the guests whose cutscene is playing
/* Every guest answers the host's word to play a scene (csa), whether its copy plays or not. Until each has, a duel's foe
   doesn't step in (game/mission.js introHeld): a guest whose copy starts late on a slow link would otherwise see the real
   foe already standing there and a stand-in walking up to it. A guest that never answers (a dropped or older client) is
   let go after ASK_MAX */
const asked = new Map();   // host: guest seat → when the word went out
const ASK_MAX = 6000;      // (ms)
function askGuests(){ const now = performance.now(); for (const s of guestSlots()) asked.set(s, now); }
export function guestsAnswering(){
  if (net.role !== 'host' || !asked.size) return false;
  const now = performance.now(), here = guestSlots();
  for (const [s, at] of asked) if (now - at > ASK_MAX || !here.includes(s)) asked.delete(s);
  return asked.size > 0;
}
on('csa', (m) => { if (net.role === 'host' && m.from != null) asked.delete(m.from); });
on('cso', (m) => {
  if (net.role !== 'host') return;
  if (m.o) watching.add(m.from); else { watching.delete(m.from); votes.delete(m.from); }
  coopRun.guestScene = watching.size > 0;
  tally();
});
on('closed', (slot) => {
  if (slot < 0){ watching.clear(); votes.clear(); asked.clear(); } else { watching.delete(slot); votes.delete(slot); asked.delete(slot); }
  coopRun.guestScene = watching.size > 0;
  if (net.role === 'host') tally();
});
on('status', (n) => {
  if (n.status === 'connected') return;
  watching.clear(); votes.clear(); asked.clear(); coopRun.guestScene = false;
  voted = false; lastTally = null; showVote(null);   // alone again: the next press just skips
});

/* ---------- co-op: SKIP VOTES — a scene ends only when every player watching it has pressed skip ----------
   The host keeps the count: its own vote (seat 0) while its scene plays, and each watching guest's (csv). Whenever it
   changes, every player is told who has voted (csvs), so the others see "<NAME> WANTS TO SKIP" and can agree. When
   the last one votes, the host ends the scene for everybody (csk with no key: whatever each of them is watching). */
let voted = false, lastTally = null;   // this player's vote · the last count heard
const votes = new Set();               // host: the seats that pressed skip
const voters = () => { const v = new Set(watching); if (C.on) v.add(0); return v; };
function tally(){
  if (net.role !== 'host') return;
  const v = voters();
  for (const s of [...votes]) if (!v.has(s)) votes.delete(s);
  if (!v.size){ votes.clear(); lastTally = null; return; }
  if (votes.size && votes.size >= v.size){   // everyone watching wants out
    votes.clear(); lastTally = null;
    send({ t: 'csk' });
    if (C.on) finish(false);
    return;
  }
  lastTally = { who: [...votes], of: v.size };
  if (connected()) send({ t: 'csvs', who: lastTally.who, of: lastTally.of });
  if (C.on) showVote(lastTally);
}
on('csv', (m) => { if (net.role !== 'host' || m.from == null) return; if (!watching.has(m.from) && !C.on) return; votes.add(m.from); tally(); });
on('csvs', (m) => {
  if (net.role !== 'guest' || !Array.isArray(m.who)) return;
  lastTally = { who: m.who.filter(s => Number.isInteger(s)).slice(0, 4), of: Math.max(1, Math.min(4, m.of | 0)) };
  if (C.on) showVote(lastTally);
});
// the line under the skip hint: who has asked to skip, and what this player can do about it
function showVote(t){
  const box = $('.cs-vote');
  const others = t ? t.who.filter(s => s !== net.slot) : [];
  if (!C.on || (!voted && !others.length)){ box.classList.remove('on'); el.classList.remove('voted'); box.textContent = ''; if (C.on) skipHint(); return; }
  const n = (voted ? 1 : 0) + others.length, of = Math.max(n, t ? t.of : 2);
  let html;
  if (voted) html = 'WAITING FOR ' + (of - n === 1 && of === 2 ? 'YOUR PARTNER' : (of - n) + ' MORE') + ' · <span>' + n + ' / ' + of + '</span>';
  else html = (others.length === 1 ? esc(nameOf(others[0])) + ' WANTS' : others.length + ' PLAYERS WANT') + ' TO SKIP · <span>' + n + ' / ' + of + '</span>';
  box.innerHTML = html;
  box.classList.add('on');
  el.classList.toggle('voted', voted);
  $('.cs-sk').innerHTML = voted ? 'skip asked' : padUsed() ? 'hold <b>A</b> to agree' : 'hold <b>SPACE</b> to agree';
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
