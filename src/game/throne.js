// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IRON THRONE (the last chapter of the Mandalorian's story: data/campaign-mando.js `exegol`; its numbers: data/throne.js).
// Who you came for is on the field from the first second of it: Rook, stood beside the throne in a helmet that isn't his,
// and the Magistrate on it, watching. A shield is shut over the two of them. When the Iron Guard is spent he gets up and
// walks out through it, and it stays shut behind him, so the way to Rook is through him. What Rook does about it from in
// there is game/throne-calls.js.
//
// Every screen runs it by itself, off the phase the run is in (shared.levelPhase), so a co-op guest, a retry from the boss
// and somebody who skipped every scene all find the same thing there.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, shared, solids, bolts } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { chapterAt } from './campaign.js';
import { storyHero } from '../data/campaign.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { inCast, sceneOn } from './cutscene.js';
import { nearHero } from './objectives.js';
import { rook, rookAt, rookGo, rookWear, rookSays, updateRook, rookInScene, clearRook } from './rook.js';
import { updateCalls, updateYard, shieldHit, clearCalls } from './throne-calls.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { solidsChanged } from '../world/collision.js';
import { barrierMaterial, bindBarrier, sparks, groundRing } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { CITADEL } from '../world/arenas/citadel.js';
import { ROOK } from '../data/rook.js';
import { commsSpeaker } from './story.js';
import { THRONE as K } from '../data/throne.js';

const MAG = 'THE IRON MAGISTRATE';
const FRESH = () => ({ room: null, x: 0, z: 0, mag: null, up: -1, gone: false, wall: null, solid: null, k: 0, t: 0, flash: 0, says: null, open: false });
const T = FRESH();
export const throneState = () => T;
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
// is this it: his story's last chapter, on its own ground
const here = () => G.chapter >= 0 && (G.mode === 'play' || G.mode === 'dead') && storyHero() === K.story && shared.placeLayout === K.layout && (chapterAt(G.chapter) || {}).id === K.chapter;

/* ---------- the shield ---------- */
function raise(){
  const { r, h, z } = CITADEL.ring, cz = T.z + (z - CITADEL.step[1]), g = T.wall = new THREE.Group(), m = barrierMaterial(K.shield.color); m.opacity = 0;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 56, 1, true), m); wall.position.y = h / 2; bindBarrier(wall); wall.renderOrder = 5;
  const lid = new THREE.Mesh(new THREE.CircleGeometry(r, 44).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: K.shield.color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); lid.position.y = h;
  g.add(wall, lid); g.position.set(T.x, 0, cz); g.userData.noBake = true; g.traverse(o => { o.userData.noBake = true; }); scene.add(g);
  g.userData.wall = wall; g.userData.lid = lid;
  solids.push(T.solid = { x: T.x, z: cz, r, h }); solidsChanged();
}
function lower(){
  if (T.solid){ const i = solids.indexOf(T.solid); if (i >= 0) solids.splice(i, 1); T.solid = null; solidsChanged(); }
}
// it goes down for good: there is nobody left to keep him in, or you out (game/homecoming.js)
export function openThrone(){ if (!T.solid) return false; lower(); T.flash = 1.8; T.open = true; return true; }
function stepShield(dt){
  const g = T.wall; if (!g) return;
  const on = T.solid ? 1 : 0; T.k += (on - T.k) * Math.min(1, dt * (on ? 5 : 3)); T.flash = Math.max(0, (T.flash || 0) - dt * 2.2);
  const m = g.userData.wall.material; m.opacity = K.shield.k * T.k * (1 + T.flash * 1.6); g.userData.lid.material.opacity = 0.09 * T.k; g.visible = T.k > 0.01;
  // a bolt on it: it rings, and says where
  if (on) for (const b of bolts){ const p = b.mesh && b.mesh.position; if (!p || b.rang || Math.hypot(p.x - g.position.x, p.z - g.position.z) > T.solid.r + 0.7 || p.y > T.solid.h) continue; b.rang = true; T.flash = 1; shieldHit(); sparks(V3(p.x, p.y, p.z), K.shield.color, 5, 5); }
}

/* ---------- him, on it ----------
   u: 0 he is sat there · 1 he is on his feet. He is the cast's figure (data/cast.js), folded at the hips and the knees */
const SEAT = { th: -1.5, sh: 1.44, out: 0.17 };
function sit(F, dt, u){
  const g = F.g, d = g.userData, s = g.scale.x, k = 1 - ease(u), hip = d.thighL ? d.thighL.position.y : 0.94, look = nearHero(T.x, T.z).pos;
  // up off it: his weight goes forward over his feet first
  const over = Math.sin(clamp(u, 0, 1) * Math.PI) * 0.5;
  g.position.set(T.x, K.top + (K.sit.y - hip * s - K.top) * k, T.z + K.sit.z + (K.up.z - K.sit.z) * ease(u * 1.15)); g.rotation.set(0, 0, 0);
  updateLegs(F, g, dt, 'off');
  [[d.thighL, d.shinL, d.footL, -1], [d.thighR, d.shinR, d.footR, 1]].forEach(([th, sh, ft, side]) => { if (!th) return; th.rotation.set(SEAT.th * k, 0, SEAT.out * side * k); sh.rotation.x = SEAT.sh * k; ft.rotation.x = 0.06 * k; });
  d.talk = (T.says || commsSpeaker()) === MAG;
  F.stanceLean = over - 0.1 * k; updateUpper(F, g, dt, { x: look.x, y: look.y, z: look.z });   // (at you. He never once looks at the boy)
}
function stepMagistrate(dt){
  const F = T.mag, fight = shared.levelPhase === 'bossfight';
  if (T.gone || shared.finale || shared.boss){ if (F){ dropFigure(F); T.mag = null; } T.gone = true; stepRook(dt); return; }   // (the one you fight has stepped in)
  if (!F) return;
  F.g.visible = !inCast(MAG);
  if (fight && T.up < 0){ T.up = 0; SFX.slam && SFX.slam(F.g.position); }
  if (T.up < 0) return void sit(F, dt, 0);
  T.up += dt; const u = T.up / K.up.secs;
  if (u < 1) return void sit(F, dt, u);
  if (!F.down){ F.down = true; F.stanceLean = 0; F.look = playerPos(); const p = F.g.position, to = T.z + K.walk.to; F.walk = { x0: p.x, z0: p.z, x1: T.x, z1: to, t: K.walk.secs, k: 0 }; if (F.g.userData.shield) F.g.userData.shield.visible = true; }
  const z0 = F.g.position.z; stepFigure(F, dt);
  // out through it
  const edge = T.wall && T.solid ? T.wall.position.z + T.solid.r : 1e9; if (z0 < edge && F.g.position.z >= edge){ T.flash = 1.6; SFX.shieldHit && SFX.shieldHit(F.g.position); groundRing(V3(F.g.position.x, 0.1, F.g.position.z), K.shield.color, 3, 0.5, 0.8); }
}

// the seat is empty: he comes down to the edge of it, as near to you as it lets him
function stepRook(dt){ if (T.t < 0 || !rook()) return; T.t += dt; if (T.t > K.front[4]){ T.t = -1; toFront(); } }
function toFront(now){ const [x, z, yaw, y] = K.front, o = { y, yaw, pose: 'stand' }; if (now) rookAt(T.x + x, T.z + z, yaw, o); else rookGo(T.x + x, T.z + z, o); }

/* ---------- every frame, every screen (main.js) ---------- */
export function updateThrone(dt){
  if (!here()){ if (T.room) clearThrone(); return; }
  if (T.room !== shared.arenaGroup) begin();
  if (!T.wall) return;
  if (T.says && !sceneOn()) throneSays(null);
  if (rook()) rookInScene(inCast(ROOK));
  stepShield(dt); stepMagistrate(dt);
  if (shared.finale) updateCalls(dt); else if (!T.open) updateYard(T.wall.position, CITADEL.ring.r);
  updateRook(dt, false);   // (in a scene too: they are in the room, whatever the lens is on)
}
// who is speaking, in a scene played at the throne (game/film-throne.js)
export function throneSays(who){ T.says = who; rookSays(who === ROOK); }
// the room as it stands (a scene can be asked for before the first frame of it): { x, z } is the top step, in front of the seat
export function throneReady(){ if (here() && T.room !== shared.arenaGroup) begin(); return T.wall && T.mag ? T : null; }
function begin(){
  clearThrone(shared.levelPhase === 'bossfight'); T.room = shared.arenaGroup;
  const [ax, az] = CITADEL.step, [x, z] = shared.spreadAt ? shared.spreadAt(ax, az) : [ax, az]; T.x = x; T.z = z;
  raise();
  const [rx, rz, yaw] = K.rook; rookAt(x + rx, z + rz, yaw, { y: K.top }); rookWear(true, true, 'helm');
  // (a retry from the boss: he is up already)
  if (shared.levelPhase === 'bossfight' || shared.finale || shared.boss){ T.gone = true; T.t = -1; toFront(true); return; }
  const F = T.mag = makeFigure(MAG, x, z + K.sit.z, 0); if (!F) return;
  F.idle = false; F.g.userData.noBake = true; if (F.g.userData.shield) F.g.userData.shield.visible = false;
  sit(F, 1 / 60, 0);
}
export function clearThrone(again){
  if (T.mag) dropFigure(T.mag);
  if (T.room || !again) clearCalls(again);
  if (T.wall){ scene.remove(T.wall); T.wall.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); }
  lower(); if (T.room) clearRook(); Object.assign(T, FRESH());
}
