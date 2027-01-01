// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A DUELLIST'S PUSH AND PULL (who, when and every number: data/foe-powers.js). His state is 'cast' while he does it, and he holds no
   guard. e.cst: the cast the host is running { id, c, t, wind, hp }. e.cv: the picture of it { id, on, t }, which a co-op guest gets
   too (hooks.cast, net/foefire.js), so the hand comes up the same on both screens. What it does to a hero is judged on their own screen.

     tryCast(e, dist, hero, tx, tz)       in the chase: the Force, now? (true: the state is 'cast')
     updateCast(e, dt, dist, hero, tx, tz)   the 'cast' state
     castHurt(e, dmg, blade, power, dir)  a blow on him: does it break the cast? (enemies/damage.js)
     castFrame(e, dt, hero, dist)         every frame, both screens: how long you have crowded him or stood off, letting go
     castArms(e, dt)                      every frame, both screens, after the upper body: the open hand */
import * as THREE from 'three';
import { G, enemies, player, isGunner } from '../state.js';
import { V3, rand, clamp, dampToward } from '../utils.js';
import { FOE_POWERS as F } from '../data/foe-powers.js';
import { foeForce } from '../data/foe-force.js';
import { forceLevel } from '../data/force-level.js';
import { diffTellMul } from '../data/difficulty.js';
import { enemyDmgScale } from '../game/survival.js';
import { hooks } from '../net/run.js';
import { dashSafe } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { throwHero } from '../player/thrown.js';
import { wardStruck } from '../player/jedi/ward.js';
import { segBlockedBySolids } from '../world/collision.js';
import { TELLS, tellFx } from '../fx/tells.js';
import { inkSprite, sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { showBanner } from '../ui/banners.js';
import { S } from '../audio/sfx.js';
import { behindCamera, claimToken, dropToken } from './director.js';
import { navClearance } from './nav.js';
import { quickStrike, missedYou } from './duel.js';
import { onMe, staggerEnemy } from './damage.js';

const RED = TELLS.dodge.color, _h = V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function handAt(e, out){
  const n = e.group.userData.handL || e.group.userData.offArm;
  if (!n) return out.set(e.group.position.x, e.group.position.y + 1.4, e.group.position.z);
  n.updateWorldMatrix(true, false); return out.setFromMatrixPosition(n.matrixWorld);
}
const show = (e, id, on) => { castSeen(e, id, on); if (hooks.cast) hooks.cast(e, id, on); };
// on: 1 the hand comes up · 2 it goes · 0 done with, or knocked out of it (a guest hears it from the host)
export function castSeen(e, id, on){
  if (!on){ e.cv = null; return; }
  e.cv = { id, on, t: 0 };
  if (on === 2) wave(e, id);
}

/* ---------------- when ---------------- */
const lanes = new WeakMap();   // hero → no cast on them before this
const kitOf = e => e.duelMirror ? F.mirror : F.rank[e.rank];   // (the practice ring's mirror has what you have in a duel: game/duel-mode.js)
// has he the Force to use, and is this a fight he would use it in? (a named one below Knight is still a named one)
export const caster = e => !!e.ff && !!kitOf(e) && !e.fin && !e.sparring && !e.spar && !e.dummy && !e.converted && (!G.duel || e.duelMirror) && foeForce(e) > 0;
const free = e => !e.winded && !e.disarm && !e.hyper && !e.aiHold && !e.wayBusy && !e.goal && !e.groupPart && !e.counterQueued && !e.yielding && !(e.stunT > 0) && !(e.openUntil > G.gt) && !(e.wideUntil > G.gt);
const busyHero = () => player.saberLock || player.fin || player.ride || player.mantle || player.hang || player.thrown || player.gbT > 0;
const others = (e, hero) => enemies.some(o => o !== e && !o.dead && o.hero === hero && !o.t.ranged && (o.state === 'windup' || o.state === 'strike' || o.state === 'cast'));

export function tryCast(e, dist, hero, tx, tz){
  if (!caster(e) || !(G.gt > (e.castNext ?? 1e9)) || hero.down || !free(e)) return false;
  const K = kitOf(e), id = dist < F.push.far && (e.crowdT || 0) > K.crowd ? 'push' : K.moves.includes('pull') && dist > F.pull.near && dist < F.pull.far && (e.offT || 0) > F.pull.off ? 'pull' : null;
  if (!id) return false;
  const next = lanes.get(hero) || 0;
  if (next > G.gt && next < G.gt + 20) return false;   // (20: a new run starts the clock again)
  const p = e.group.position, q = hero.pos;
  if (Math.abs(q.y - p.y) > 1.5 || hero.local && (busyHero() || behindCamera(p)) || others(e, hero) || segBlockedBySolids(p.x, p.z, q.x, q.z)) return false;
  if (id === 'pull' && !footing(p.x, p.z, tx, tz, dist)) return false;   // (never over a drop)
  if (!claimToken(e)) return false;   // it is his turn, spent on this
  startCast(e, id, hero);
  return true;
}
// (a test can ask for one by name)
export function startCast(e, id, hero = e.hero){
  const c = F[id], d = F.diff[G.diff] ?? 1;
  e.state = 'cast'; e.st = 99; e.plan = null; e.troop = null; e.measT = null; e.press = null; e.plot = null;
  e.cst = { id, c, t: 0, wind: c.wind * diffTellMul(), hp: e.hp, hero };
  e.crowdT = e.offT = 0; e.castNext = G.gt + rand(F.rest[0], F.rest[1]) * (kitOf(e) || F.rank.knight).cd * d; e.castN = (e.castN || 0) + 1;
  G.lastMeleeWindupT = G.gt;
  if (hero) lanes.set(hero, G.gt + F.gap * d);
  show(e, id, 1);
  const p = e.group.position, q = hero ? hero.pos : p;
  // (the push's ring is what it reaches; the pull's is round your own feet: it is you he has hold of)
  if (id === 'push') tellFx('dodge', p, c.reach, e.cst.wind); else tellFx('dodge', q, 1.8, e.cst.wind);
  S.windup(p, true, { you: onMe(e) });
}
const footing = (x, z, dx, dz, d) => { for (let s = 0.8; s < d - 0.6; s += 0.8) if (navClearance(x + dx * s, z + dz * s) <= 0) return false; return true; };
// how far he may be shoved that way before the floor ends (where he stands is taken on trust)
const roomFor = (x, z, dx, dz, d) => { let s = 0.8; for (; s <= d; s += 0.6) if (navClearance(x + dx * s, z + dz * s) <= 0) return Math.max(0.8, s - 0.6); return d; };

function endCast(e, rest, open){
  e.state = 'recover'; e.st = rest; if (open) e.openUntil = G.gt + rest;
  if (e.token) dropToken(e, true);
}

/* ---------------- running it ---------------- */
export function updateCast(e, dt, dist, hero, tx, tz){
  const C = e.cst, g = e.group, u = g.userData;
  if (!C || !hero || hero.down || hero !== C.hero){ endCast(e, 0.3); return; }
  const c = C.c; C.t += dt;
  const k = clamp(C.t / C.wind, 0, 1);
  if (k < F.lock){ const d = wrap(Math.atan2(tx, tz) - g.rotation.y); g.rotation.y += clamp(d, -7 * dt, 7 * dt); }
  u.bodyMat.emissive.setHex(RED); u.bodyMat.emissiveIntensity = C.gone ? 0 : 0.25 + k * k * 1.1;
  g.rotation.x = dampToward(g.rotation.x, C.gone ? (C.id === 'push' ? 0.14 : -0.12) : C.id === 'push' ? -0.1 : 0.08, dt, 12);
  if (u.weaponArm){ u.weaponArm.rotation.x = dampToward(u.weaponArm.rotation.x, -0.3, dt, 10); u.weaponArm.rotation.z = dampToward(u.weaponArm.rotation.z, 0.35, dt, 10); }
  if (C.t < C.wind) return;
  if (!C.gone){
    C.gone = true; show(e, C.id, 2);
    const y = g.rotation.y, seen = dist < c.reach && Math.abs(hero.pos.y - g.position.y) < 2.2 && (dist < 0.8 || Math.abs(wrap(Math.atan2(tx, tz) - y)) < c.arc) && !segBlockedBySolids(g.position.x, g.position.z, hero.pos.x, hero.pos.z);
    if (seen){
      const dmg = e.t.dmg * c.dmg * enemyDmgScale(), lv = foeForce(e), most = C.id === 'push' ? roomFor(hero.pos.x, hero.pos.z, tx, tz, c.dist * F.k[1]) : Math.max(0, dist - c.to);
      if (hero.local) C.hit = castLands(e, C.id, dmg, lv, most, tx, tz) === 'hit';
      else if (hooks.castOn) hooks.castOn(e, C.id, dmg, lv, most, tx, tz, hero);
    }
    return;
  }
  if (C.t < C.wind + c.time) return;
  const moved = C.hit;   // (a partner's own screen says: net/foefire.js)
  if (C.id === 'pull' && moved && dist < e.t.range + 1.2){ quickStrike(e, F.pull.then * diffTellMul()); return; }   // right into the cut (it can be blocked, parried, stepped like any)
  if (moved){ e.state = 'recover'; e.st = c.rest; return; }   // (it is still his turn: he comes on after you)
  endCast(e, missedYou(e, 'spent') || c.miss, true);   // (he reached for you and you weren't there: a small opening, data/duel.js miss)
}

/* what it does to this screen's hero. (tx, tz): from the caster toward them · most: m there is room for */
export function castLands(e, id, dmg, lv, most, tx, tz){
  const c = F[id], pp = player.group.position, from = V3(e.group.position.x, e.group.position.y + 1.3, e.group.position.z);
  if (dashSafe()) return 'none';
  if (player.barrierT > 0){ wardStruck(from); floater(V3(pp.x, pp.y + 2.1, pp.z), 'HELD OFF', '#9fdcff'); return 'blocked'; }
  const k = G.duel ? 1 : clamp(1 + F.gap1 * (isGunner() ? F.gunner : lv - forceLevel()), F.k[0], F.k[1]);
  const res = hurtPlayer(G.duel ? 0 : dmg * k, from, false, false, false, { by: e, unblockable: true, blast: true, power: id });   // (blast: no blade catches or parries it. A duel is scored on the blades: there it only moves you, as a friend's does)
  if (res !== 'hit') return res;
  const s = id === 'push' ? 1 : -1, d = id === 'push' ? Math.min(most, c.dist * k) : most * Math.min(1, k);
  throwHero(tx * s, tz * s, d, c.time, c.hop);
  if (!G.duel) teach();
  return res;
}
const KEY = 'sw_seenfoeforce';
function teach(){
  try { if (localStorage.getItem(KEY) === '1') return; localStorage.setItem(KEY, '1'); } catch(e){ if (G.seenFoeForce) return; G.seenFoeForce = true; }
  showBanner('THEY HAVE THE FORCE TOO', isGunner() ? 'An open hand and a red ring: dash as it comes, or hit them hard before it does.' : 'An open hand and a red ring: dash as it comes, cut them, or push back and it breaks on them.', 5);
}

/* ---------------- breaking it ---------------- */
const SHOVES = { push: 1, repulse: 1, grasp: 1, pull: 1 };
// a blow on the caster (the host's). True: it broke on him there and then
export function castHurt(e, dmg, blade, power, dir){
  const C = e.cst;
  if (e.state !== 'cast' || !C || C.gone || e.dead) return false;
  const back = !!SHOVES[power];
  if (!back && !(blade && (dmg > 0 || e.duelMirror)) && C.hp - e.hp < e.maxHp * F.break) return false;
  const p = e.group.position;
  show(e, C.id, 0); e.cst = null; e.group.userData.bodyMat.emissiveIntensity = 0;
  if (back){   // pushed back in his face: open, as off a blow you stepped clean round
    staggerEnemy(e, dir ? dir.x : 0, dir ? dir.z : 0, 'FORCE BROKEN');
    const open = missedYou(e, 'side'); if (open) endCast(e, open, true); else if (e.token) dropToken(e, true);   // (a lesser blade simply reels)
    return true;
  }
  floater(V3(p.x, p.y + 2.1, p.z), 'INTERRUPT', '#9fe6ff');
  endCast(e, 0.3);
  return true;
}

/* ---------------- every frame, on both screens ---------------- */
export function castFrame(e, dt, hero, dist){
  const V = e.cv;
  if (V){ V.t += dt; if (e.dead || V.t > 2.5) e.cv = null; else if (V.on === 1) gather(e, V, dt); }   // (2.5 s: a guest who never heard the end of it)
  if (e.net) return;
  if (e.cst && e.state !== 'cast'){ show(e, e.cst.id, 0); e.cst = null; }
  if (e.castNext == null || e.castNext > G.gt + 60) e.castNext = G.gt + rand(F.first[0], F.first[1]) * (F.diff[G.diff] ?? 1);
  if (!hero || e.state === 'cast') return;
  // standing on him wears his patience; giving him room brings it back
  e.crowdT = dist < F.push.far ? (e.crowdT || 0) + dt : Math.max(0, (e.crowdT || 0) - dt * 1.5);
  e.offT = dist > F.pull.near ? (e.offT || 0) + dt : 0;
}
// the air drawn into the open hand
function gather(e, V, dt){
  if (Math.random() > dt * 40) return;
  const a = handAt(e, _h), o = V3(rand(-1, 1), rand(-0.6, 0.9), rand(-1, 1)).normalize().multiplyScalar(0.7);
  sparks(V3(a.x + o.x, a.y + o.y, a.z + o.z), RED, 1, 3.4, { dir: o.negate().normalize(), cone: 0.1, life: 0.2, grav: 0, stretch: 3 });
}
function wave(e, id){
  const g = e.group, y = g.rotation.y, a = handAt(e, V3()), dir = V3(Math.sin(y), 0, Math.cos(y)), push = id === 'push';
  if (push) S.push(g.position); else S.pull(g.position);
  for (let i = 0; i < 3; i++){
    const far = push ? 0.2 : 7 - i * 1.4, life = 0.3;
    inkSprite({ pos: a.clone().addScaledVector(dir, far), normal: dir, shape: 'ring', inner: push ? 0.66 : 0.84, color: RED, size: push ? [0.22, 2.6 - i * 0.4] : [1.9 - i * 0.3, 0.15], ease: 2, life, delay: i * 0.06, op: 0.9 - i * 0.2, fadeAt: 0.3, coreW: 0.14, inkW: 0.2,
                vel: dir.clone().multiplyScalar(push ? 15 - i * 2.5 : -far / life) });
  }
  inkSprite({ pos: a, shape: 'star', points: 6, sharp: 0.3, color: RED, size: [0.16, 0.6], life: 0.12, steps: 2, coreW: 0.45 });
}

/* the off hand: [how far the shoulder lifts, the elbow's bend] as it gathers, and as it goes */
const ARM = { push: [[-0.95, -1.75], [-1.5, -0.06]], pull: [[-1.5, -0.08], [-0.75, -1.9]] };
export function castArms(e, dt){
  const u = e.group.userData, sh = u.offArm, V = e.cv;
  if (!sh || !V && !(e.castK > 0.01)) return;
  if (V) e.castTo = ARM[V.id][V.on - 1];
  const k = e.castK = dampToward(e.castK || 0, V && !e.dead ? 1 : 0, dt, V ? 14 : 9), T = e.castAt || (e.castAt = [...e.castTo]);
  for (const i of [0, 1]) T[i] = dampToward(T[i], e.castTo[i], dt, 22);
  if (k <= 0.01){ e.castAt = null; return; }
  sh.quaternion.slerp(_q.setFromEuler(_e.set(T[0], 0, -0.04)), k);
  const el = u.elbowL || u['fore:offArm'];
  if (el){ if (el.userData.rest0 == null) el.userData.rest0 = el.rotation.x; el.rotation.x = (u.elbowL ? el.rotation.x : el.userData.rest0) * (1 - k) + T[1] * k; }
  if (u.elbowL && u.handL) u.handL.quaternion.slerp(_q.setFromEuler(_e.set(-1.1, 0, 0)), k);   // palm to you
}
