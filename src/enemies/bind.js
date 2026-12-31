// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BOTH BLADES IN A SABER LOCK (data/binds.js): which hold each fighter takes in a bind where either has two sabers, where the
// blades meet, and the fists that put them there. enemies/duel.js asks for it as the blades bind and every frame after; the foe's
// arms go there in enemies/foestance.js and the hero's in player/anim/bind.js, both onto the same points, so the blades stay
// crossed wherever the struggle takes them.

import * as THREE from 'three';
import { BIND_PAIR, BIND_ONE, BIND_BOTH, BIND_MOVE, BIND_DIST } from '../data/binds.js';
import { DUEL } from '../data/duel.js';
import { G } from '../state.js';
import { FOE_STANCE } from '../data/foe-stances.js';

// a foe with a saber in each hand and both arms to hold them with (enemies/foestance.js offSaber)
export function foePair(e){
  const u = e.group.userData;
  return e.ff === 'jarkai' && !!(u.saber && u.elbowOff && u.offArm && u.weaponArm) && !u.weaponArm.userData.cut && !u.offArm.userData.cut && (!u.offHome || u.offArm.parent === u.offHome);
}
// a foe whose one saber its arm can hold any way it is asked (not a staff, a pike or a vibrosword: those bind as they ever did)
const foeOne = e => { const u = e.group.userData, S = e.ff && FOE_STANCE[e.ff]; return !!(S && S.hero !== false && u.saber && !u.staff && u.offArm && u.weaponArm && u['fore:weaponArm']) && !u.weaponArm.userData.cut; };
/* the two holds of a bind between foe `e` and a hero who has the grips `mine` ('regular/reverse': two sabers, main and off;
   'regular', 'reverse' or 'staff': one; null: his arms are not posed here): { foe, hero, two }, or null for a bind of one blade on one */
export function bindOf(e, mine, kind, P){
  const pair = foePair(e), both = !!mine && mine.includes('/'), hangs = both && mine.startsWith('reverse');   // (hangs: his lead blade runs down from the fist)
  if (!pair && !both) return null;
  const F = pair && both ? BIND_BOTH[hangs ? 'foeHang' : 'foe'] : pair ? BIND_PAIR.foe : !foeOne(e) ? null : FOE_STANCE[e.ff].grip === 'reverse' ? BIND_ONE.foeRev : hangs ? BIND_ONE.foeOver : BIND_ONE.foe;
  const H = !mine ? null : pair && both ? BIND_BOTH[mine] : both ? BIND_PAIR[mine] : BIND_ONE[mine];
  // where they meet is up to whoever has the one blade, and measured from its feet (nobody posed on that side: as a single blade's)
  const at = pair && both ? BIND_BOTH[hangs ? 'atHang' : 'at'][kind] : (pair ? H || BIND_ONE.regular : F || BIND_ONE.foe)[kind].at;
  return { kind, foe: F && F[kind], hero: H && H[kind], two: pair && both, at, from: pair ? 'hero' : 'foe', p: P };
}
/* THE POINTS OF IT, in the world, written into `B.p`: where the blades meet (`at`, and two against two the off hands' `off`), and where each
   fist is (`foe`, `foeOff`, `hero`, `heroOff`). h, f: the hero's feet and the foe's, hs, fs their sizes; bal: who is winning (−1 … 1);
   shake, lift (m): the tremble and a shove's heave */
const _n = new THREE.Vector3(), _w = new THREE.Vector3();
export function bindPoints(B, h, hs, f, fs, bal, slide, shake, lift){
  const P = B.p, A = B.at, M = BIND_MOVE;
  _n.set(f.x - h.x, 0, f.z - h.z).normalize(); _w.set(-_n.z, 0, _n.x);   // (toward the foe, and to both their weapon sides)
  const put = (out, foe, v, by) => { const s = foe ? fs : hs, q = foe ? f : h; return out.set(q.x, h.y + v[1] * s + bal * M.rise * by, q.z).addScaledVector(_w, v[0] * s).addScaledVector(_n, (foe ? -v[2] : v[2]) * s + bal * (slide + M.slide) * by); };
  put(P.at, B.from === 'foe', B.two ? A.at : A, 1).y += shake + lift; P.at.addScaledVector(_w, shake * 0.6);
  if (B.two){ put(P.off, false, A.off, 1).y += lift - shake; } else P.off.copy(P.at);
  if (B.foe){ put(P.foe, true, B.foe.main[0], M.fists); const O = B.foe.off || B.foe.free; if (O) put(P.foeOff, true, O[0], B.foe.off ? M.fists : 0); }
  if (B.hero){ put(P.hero, false, B.hero.main[0], M.fists); const O = B.hero.off || B.hero.free; if (O) put(P.heroOff, false, O[0], B.hero.off ? M.fists : 0); }
  return P;
}
export const HERO_SIZE = 1.18;   // (the hero model's scale: player/model/index.js)
export const bindSpots = () => ({ at: new THREE.Vector3(), off: new THREE.Vector3(), foe: new THREE.Vector3(), foeOff: new THREE.Vector3(), hero: new THREE.Vector3(), heroOff: new THREE.Vector3() });
// the foe's half of bind `B`, for its arms (enemies/foestance.js toBind); none: its weapon binds its own way
export function layBind(e, B){
  if (!B || !B.foe){ e.bind = null; return; }
  if (!e.bind) e.bind = { p: B.p, t: G.gt, both: false };
  e.bind.foe = B.foe;
  const S = !B.foe.off && FOE_STANCE[e.ff]; e.bind.both = !!S && S.off !== 'fencer' && S.grip !== 'reverse';   // (a single blade held against two: both hands on it, but for Makashi's)
}
/* SOMEBODY ELSE'S BIND, in co-op: the player in it says which it is (`bindSaid`: the kind, their grips, who is winning), the host passes
   it on (net/foes.js), and every other screen lays the foe's arms from that. Their own hero's pose comes with them. */
const KINDS = ['mid', 'high', 'low', 'body'], GRIPS = ['regular', 'reverse', 'staff', 'regular/regular', 'regular/reverse', 'reverse/reverse'];
export const sayBind = (kind, mine, bal) => [KINDS.indexOf(kind), GRIPS.indexOf(mine), Math.round(bal * 100) / 100];
const _h = new THREE.Vector3();
export function seenBind(e, dt){
  const s = e.state === 'lock' && !e.dead && e.bindSaid;
  if (!s || !s.length || !GRIPS[s[1]]){ if (e.bind && e.bindSeen){ e.bind = null; e.boundAt = G.gt; } e.bindSeen = null; if (e.state !== 'lock') e.bindSaid = 0; return; }
  const W = e.bindSeen || (e.bindSeen = { p: bindSpots(), bal: s[2] || 0 }), B = bindOf(e, GRIPS[s[1]], KINDS[s[0]] || 'mid', W.p), g = e.group;
  W.bal += (Math.max(-1, Math.min(1, s[2] || 0)) - W.bal) * (1 - Math.exp(-10 * dt));
  if (B && B.foe){
    const d = BIND_DIST[B.kind] + W.bal * DUEL.lock.press3d.give;   // (their hero stands where the foe faces, as far off as a bind holds them)
    _h.set(g.position.x + Math.sin(g.rotation.y) * d, g.position.y, g.position.z + Math.cos(g.rotation.y) * d);
    bindPoints(B, _h, HERO_SIZE, g.position, g.scale.x, W.bal, DUEL.lock.press3d.slide, Math.sin(G.gt * 31) * BIND_MOVE.shake, 0);
  }
  layBind(e, B);
}
/* A FIST AND ITS BLADE — the fist at `F`, or as near it as an arm `reach` long from the shoulder at `S` can go and no nearer the crossing `C` than
   `lo` (a hilt's length and a little), and the blade from it through C. So the blade is on C whatever the arm can do. */
export function fistFor(S, reach, C, F, lo, hand, blade){
  hand.copy(F).sub(S); const L = hand.length(); if (L > reach) hand.multiplyScalar(reach / L); hand.add(S);
  const d = blade.subVectors(C, hand).length() || 1; blade.divideScalar(d);
  if (d < lo) hand.addScaledVector(blade, d - lo);
}
