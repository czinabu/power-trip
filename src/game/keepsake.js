// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT HE CARRIES: Rook's bucket on the Mandalorian's belt, from the yard where it came off (game/snatch.js) to the day he
// gives it back (game/homecoming.js). It hangs from a strap at the back of his right hip, its two holes looking back at
// you, and swings as he moves, in every chapter between the two: in the fight, in the covert, and in the scenes, because it
// is on his own body. Nothing about it is a stat.
//
// Co-op: the story is the host's, so it is on the host's Mandalorian, on every screen.

import * as THREE from 'three';
import { G, player, isMando } from '../state.js';
import { clamp } from '../utils.js';
import { net } from '../net/session.js';
import { hostHero, partnerPuppet } from '../net/partner.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { toonUnique } from '../world/ink.js';
import { bucketMesh } from './rook.js';
import { jointOf } from '../player/model/newman/gunner.js';

// at: where the strap is on his hips · face: which way it looks (rad off straight ahead) · size · drop: the strap's length
const HANG = { at: [0.235, 0.015, -0.13], face: Math.PI - 0.42, size: 0.74, drop: 0.055, swing: 62, still: 6.5, trail: 0.05, most: 0.95 };
const FROM = 'refuge';   // the chapter he loses him in: it is on his belt from the end of that one
const K = { now: false, given: false, held: false, hang: null, bucket: null, x: 0, z: 0, vx: 0, vz: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 };

export function keepsakeTaken(on = true){ K.now = on; if (on) K.given = false; }
// it is off his belt for now, in somebody's hands (game/quiet-sets.js dent)
export function keepsakeHeld(on){ K.held = on; }
export function keepsakeGiven(on = true){ K.given = on; if (on) K.now = false; }
export function carriesBucket(){
  if (K.now) return true;
  if (K.given || !(G.chapter >= 0) || storyHero() !== 'mando') return false;
  const at = chapterOrder(G.actTwo).findIndex(c => c.id === FROM);
  return at >= 0 && G.chapter > at;
}
// whose belt: this screen's own hero, or the host's (any: whoever has just picked it up. In the Missions list that can be a
// Jedi or the ARC trooper, and it stays with them to the end of that mission)
const wearer = (any) => net.role === 'guest' ? (any || hostHero() === 'mando' ? partnerPuppet(0) : null) : any || isMando() ? player : null;

function build(){
  const hang = K.hang = new THREE.Group(), s = HANG.size, strap = new THREE.Mesh(new THREE.BoxGeometry(0.034, HANG.drop + 0.05, 0.012), toonUnique(0x4a3222));
  const b = K.bucket = bucketMesh(); b.scale.setScalar(s); b.position.y = -HANG.drop - 0.19 * s; b.rotation.set(0.1, 0, 0.07); strap.position.y = -HANG.drop / 2; strap.castShadow = true;
  hang.add(strap, b); hang.position.set(...HANG.at); hang.rotation.order = 'YXZ'; hang.userData.noBake = true;
}
const _p = new THREE.Vector3(), _v = new THREE.Vector3();
// show: false hides it but keeps it hung there, for whoever is about to hand it over (keepsakeSpot)
export function updateKeepsake(dt, show = true){
  if (K.held) show = false;
  const T = carriesBucket() || !show ? wearer(K.now || !show) : null, hips = T && T.rig && T.rig.hips;
  if (!hips){ if (K.hang) K.hang.removeFromParent(); return; }
  if (!K.hang) build();
  const belt = jointOf(T, 'hips', T === player ? G.hero : null); if (K.hang.parent !== belt){ belt.add(K.hang); K.t = 0; }   // (a new outfit is a new body)
  K.hang.visible = show;
  if (!(dt > 0)) return;
  dt = Math.min(dt, 1 / 20);
  // it trails behind him, kicks when he stops, and his leg knocks it as it comes back
  const g = T.group, yaw = g.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw); g.getWorldPosition(_p);
  if (K.t < 0.1 || _p.distanceTo(K.p) > 2){ K.p.copy(_p); K.v.set(0, 0, 0); }
  _v.subVectors(_p, K.p).multiplyScalar(1 / dt); K.p.copy(_p); K.t += dt; _v.lerp(K.v, 0.6);
  const ax = clamp((_v.x - K.v.x) / dt, -60, 60), ay = clamp((_v.y - K.v.y) / dt, -60, 60), az = clamp((_v.z - K.v.z) / dt, -60, 60); K.v.copy(_v);
  const ahead = _v.x * s + _v.z * c, side = _v.x * c - _v.z * s, back = clamp(ahead * HANG.trail, -0.35, 0.6), out = clamp(side * HANG.trail * 0.6, -0.3, 0.4);
  K.vx += ((back - K.x) * HANG.swing - K.vx * HANG.still + (ax * s + az * c) * 0.32 + ay * 0.1) * dt; K.vz += ((out - K.z) * HANG.swing - K.vz * HANG.still + (ax * c - az * s) * 0.24) * dt;
  K.x = clamp(K.x + K.vx * dt, -0.5, HANG.most); K.z = clamp(K.z + K.vz * dt, -0.5, 0.6);
  const leg = T.rig.legR.hip.rotation.x - hips.rotation.x * 0; if (K.x < leg * 0.9){ K.x = leg * 0.9; if (K.vx < 0) K.vx *= -0.3; }
  // (it hangs straight down however he leans)
  K.hang.rotation.set(K.x - hips.rotation.x, 0, -K.z - hips.rotation.z);
  K.bucket.rotation.y = HANG.face;
}
// where it hangs in the world, for the hand that is about to hang it there: { p, q, s }
export function keepsakeSpot(out){
  if (!K.bucket || !K.hang.parent) return null;
  K.bucket.updateWorldMatrix(true, false); K.bucket.matrixWorld.decompose(out.p, out.q, out.s); return out;
}
// tests and pictures (window.GAME.keepsake)
export const keepsakeApi = { state: () => K, taken: keepsakeTaken, given: keepsakeGiven, on: carriesBucket };
