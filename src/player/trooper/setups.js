// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARC TROOPER'S SETUPS AND FINISHES (tuning: data/setups.js): the fear ring at a foe's feet, the finishing hit on a
// pinned foe's side or back with the clones joining in, a scanned, ionised or pinned foe set off by the bash or by a
// clone's ordered shot, the last man standing's second wind, and the bash's point-blank follow-up.
// Called from enemies/bolts.js (his bolts, the clones'), player/trooper/kit.js (the bash, each frame), abilities.js (what
// a scan or an ion burst sets up) and mando/weapons.js (the trigger, the cooling).
// Co-op: the hero who does it lands the damage through damageEnemy, like any shot. A guest's setups go to the host, whose
// clones are the ones that set them off, and what goes off is drawn on the other screens (net/foefire.js hooks.setup).

import * as THREE from 'three';
import { G, player, enemies, bolts, isTrooper } from '../../state.js';
import { SETUPS } from '../../data/setups.js';
import { TROOPER } from '../../data/trooper.js';
import { RHYTHM } from '../../data/gunner-flow.js';
import { scene } from '../../engine/renderer.js';
import { V3 } from '../../utils.js';
import { sfx, S } from '../../audio/sfx.js';
import { hush } from '../../audio/engine.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { spawnHitSpark, spawnGroundShock } from '../../fx/vfx.js';
import { inkSprite, sparks } from '../../fx/ink.js';
import { showBanner } from '../../ui/banners.js';
import { bark } from '../../fx/barks.js';
import { playerPos, fwd } from '../helpers.js';
import { damageEnemy, flinchEnemy, staggerEnemy } from '../../enemies/damage.js';
import { fireBolt } from '../../enemies/bolts.js';
import { chestPos, bodyRadius } from '../../enemies/bodyshape.js';
import { shakeFoe, fearOf } from '../../enemies/coverfight.js';
import { allies } from '../../allies/squad.js';
import { hooks } from '../../net/run.js';
import { spawnBlasterBolt } from '../mando/weapons.js';
import { gunKick } from '../anim/gun-weight.js';
import { tutEvent } from '../../game/tutor-bus.js';

const live = (e) => !!e && !e.dead && !e.converted && !!e.group;
const headOf = (e, up = 2.5) => { const p = e.group.position; return V3(p.x, p.y + up * ((e.t && e.t.scale) || 1), p.z); };
const extra = (e, D) => D.dmg + Math.min(D.most, (e.maxHp || 0) * D.share);
// a blow going `dir` strikes this foe from its side or back
function fromBehind(e, dir){
  const r = e.group.rotation.y, l = Math.hypot(dir.x, dir.z) || 1;
  return (Math.sin(r) * dir.x + Math.cos(r) * dir.z) / l > RHYTHM.flankDot;
}
const standing = (a) => a.group && a.state !== 'down' && !(a.dazeT > G.gt) && !(a.turnT > G.gt);

/* ---------------- THE FINISHING HIT ---------------- */
const joins = [];   // the clones' bolts on their way: { e, a, at, hitAt, dir }
// his bolt landed on `e` (enemies/bolts.js)
export function finishShot(e, dir){
  const D = SETUPS.finish;
  if (!live(e) || !(e.suppT > G.gt) || G.gt - (e.finishT ?? -99) < D.cd || !fromBehind(e, dir)) return;
  e.finishT = G.gt;
  const c = chestPos(e, V3()), pp = playerPos();
  if (!e.hyper) e.openUntil = Math.max(e.openUntil || 0, G.gt + D.openFor);
  damageEnemy(e, extra(e, D), dir, D.knock); flinchEnemy(e, dir, 1.1);
  floater(headOf(e), 'FINISHING HIT', '#ffd24a', 'key');
  inkSprite({ pos: c, shape: 'star', points: 6, sharp: 0.16, color: SETUPS.ring.open, size: [0.5, 1.9], life: 0.18, fadeAt: 0.4, steps: 2, coreW: 0.4 });
  sfx(980, 0.09, 'square', 0.05, 1500); sfx(120, 0.16, 'sawtooth', 0.06, 50);
  G.shake = Math.max(G.shake, 0.25);
  if (e.dead) return;
  const mates = allies.filter(a => standing(a) && a.group.position.distanceTo(pp) < D.reach)
    .sort((a, b) => a.group.position.distanceTo(e.group.position) - b.group.position.distanceTo(e.group.position)).slice(0, D.join);
  mates.forEach((a, i) => joins.push({ e, a, at: G.gt + D.delay + D.gap * i, hitAt: null }));
}
function updateJoins(){
  const D = SETUPS.finish;
  for (let i = joins.length - 1; i >= 0; i--){
    const s = joins[i];
    if (!live(s.e) || !s.a.group){ joins.splice(i, 1); continue; }
    if (s.hitAt == null){
      if (G.gt < s.at) continue;
      const g = s.a.group, fy = g.rotation.y, sc = (s.a.t && s.a.t.scale) || 1;
      const from = V3(g.position.x + Math.sin(fy) * 0.55, g.position.y + 1.42 * sc, g.position.z + Math.cos(fy) * 0.55), to = chestPos(s.e, V3());
      const d = V3(to.x - from.x, to.y - from.y, to.z - from.z), dist = d.length() || 1; d.divideScalar(dist);
      fireBolt(from, d, D.speed, 0, true, true);
      const b = bolts[bolts.length - 1];
      if (b){ b.mesh.material.color.setHex(D.color); b.mesh.scale.set(1.2, 1.6, 1.2); b.speed = D.speed; b.ghost = true; b.life = dist / D.speed; b.voice = 'ally';   // (drawn only: the hit is landed below)
        if (hooks.pbolt) hooks.pbolt(b, D.color, 1.2); }
      s.a.kick = 1; S.squadShot(from, (s.a.spec || s.a.def || {}).role);
      s.hitAt = G.gt + dist / D.speed; s.dir = V3(d.x, 0, d.z).normalize();
    } else if (G.gt >= s.hitAt){
      joins.splice(i, 1);
      damageEnemy(s.e, D.joinDmg * (player.up.dmg || 1), s.dir, 4); flinchEnemy(s.e, s.dir, 0.5);
      spawnHitSpark(chestPos(s.e, V3()), D.color, 0.8);
    }
  }
}

/* ---------------- SET OFF ---------------- */
// `e` is under ion or a scan for `secs` s (abilities.js; `remote`: a guest's, put on the host's foe)
export function primeFoe(e, kind, secs, remote, mark){   // (mark: a scan's own, when it isn't the ordinary one's: KILL ORDER)
  if (kind === 'ion'){ e.ionT = G.gt + secs; e.ionAt = G.gt; }
  else { e.scanT = G.gt + secs; e.scanAt = G.gt; if (remote) e.scanMul = mark || TROOPER.scan.mark; }
  if (e.net && !remote && hooks.setup) hooks.setup({ k: kind, n: e.nid, s: secs, m: mark });
}
function setupOf(e){
  const arm = SETUPS.setOff.arm;
  if (e.ionT > G.gt && G.gt - (e.ionAt || 0) > arm) return 'ion';
  if (e.scanT > G.gt && G.gt - (e.scanAt || 0) > arm) return 'scan';
  if (e.suppT > G.gt) return 'pin';
  return null;
}
// the bash, or (`byClone`: the bolt) a clone's shot at its ordered mark, lands on a foe that is set up. True when it goes off
export function setOff(e, dir, byClone){
  const T = SETUPS.setOff;
  if (!live(e) || G.gt - (e.setOffT ?? -99) < T.cd) return false;
  const k = setupOf(e); if (!k) return false;
  const D = T[k];
  e.setOffT = G.gt;
  if (k === 'ion') e.ionT = 0; else if (k === 'scan') e.scanT = 0;
  if (k !== 'pin' && e.net && hooks.setup) hooks.setup({ k, n: e.nid, s: 0 });
  setOffFx(e, k);
  if (hooks.setup) hooks.setup({ k: 'fx', n: e.nid, w: k });
  const opts = byClone ? { ally: true, by: byClone.ally, keep: byClone.keep } : undefined;
  damageEnemy(e, extra(e, D), dir, 6, false, false, opts);
  const p = e.group.position;
  if (k === 'pin' && live(e) && !e.hyper && !e.champion && !e.fin && !e.ff){
    if (e.t.heavy) flinchEnemy(e, dir, 1.4); else staggerEnemy(e, dir.x, dir.z, D.word);
  }
  if (D.r) for (const o of enemies){
    if (o === e || !live(o) || o.state === 'spawn') continue;
    const q = o.group.position, d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d > D.r + bodyRadius(o)) continue;
    if (D.panic) shakeFoe(o, D.panic);
    if (D.arc){
      const c = chestPos(o, V3()), v = V3(q.x - p.x, 0, q.z - p.z).normalize();
      sparks(c, D.color, 6, 7, { life: 0.25 }); spawnHitSpark(c, D.color, 0.8);
      damageEnemy(o, D.arc, v, 3, false, false, opts);
    }
  }
  return true;
}
// what it looks like (this screen's own, or a partner's: net/foefire.js)
export function setOffFx(e, k){
  const D = SETUPS.setOff[k]; if (!D || !e.group) return;
  const c = chestPos(e, V3()), p = e.group.position, css = '#' + D.color.toString(16).padStart(6, '0');
  floater(headOf(e), D.word, css, 'key');
  spawnHitSpark(c, D.color, 1.5); burst(c, D.color, 14, 9, 5);
  if (k === 'ion'){ spawnGroundShock(V3(p.x, p.y + 0.1, p.z), D.color, D.r, 0.4, 0.8); sfx(1900, 0.22, 'sawtooth', 0.05, 240); }
  else if (k === 'scan'){ inkSprite({ pos: c, shape: 'star', points: 4, sharp: 0.1, color: D.color, size: [0.6, 2.4], life: 0.2, fadeAt: 0.4, steps: 2, coreW: 0.4, spin: 2 }); sfx(1500, 0.12, 'square', 0.05, 500); sfx(80, 0.2, 'sawtooth', 0.07, 40); }
  else { inkSprite({ pos: c, shape: 'ring', inner: 0.8, color: D.color, size: [0.5, 2.6], life: 0.28, fadeAt: 0.3, coreW: 0.3, inkW: 0.2 }); sfx(200, 0.18, 'square', 0.05, 70); }
  G.shake = Math.max(G.shake, 0.22);
}

/* ---------------- THE BASH: a brute stopped, and the point-blank shot after ---------------- */
// the stock landed on `e` (player/trooper/kit.js), going `dir`
export function bashLanded(e, dir){
  const B = SETUPS.brute, P = SETUPS.pointBlank;
  if (!live(e)) return;
  if (e.t.heavy && !e.champion && !e.fin && !e.hyper && G.gt - (e.bruteT ?? -99) > B.cd){
    e.bruteT = G.gt;
    if (e.group.userData.bodyMat) e.group.userData.bodyMat.emissiveIntensity = 0;
    staggerEnemy(e, dir.x, dir.z); e.st = B.stun;
  }
  if (G.gt - (e.pbT ?? -99) < P.cd) return;
  player.pbFoe = e; player.pbUntil = G.gt + P.window;
  floater(headOf(e, 2.2), 'FIRE · POINT BLANK', '#bfe8ff', 'routine');
}
// the trigger (mando/weapons.js fireTrigger): true when it is the follow-up instead of a plain shot
export function pointBlank(){
  const P = SETUPS.pointBlank, e = player.pbFoe;
  if (player.pbMove > 0) return true;   // (still in the last one)
  if (!isTrooper() || !(player.pbUntil > G.gt) || !live(e)) return false;
  const pp = playerPos(), q = e.group.position;
  if (Math.hypot(q.x - pp.x, q.z - pp.z) - bodyRadius(e) > P.reach || Math.abs(q.y - pp.y) > 2.2) return false;
  player.pbUntil = 0; player.pbMove = P.time; player.pbShot = false; player.aiming = 0.8; e.pbT = G.gt;
  player.burstLeft = 0; player.burstQ = false;
  player.fireCd = Math.max(player.fireCd, P.time);
  const d = V3(q.x - pp.x, 0, q.z - pp.z).normalize();
  player.vel.addScaledVector(d, 4);
  sfx(420, 0.06, 'square', 0.04, 700);
  return true;
}
/* THE LAST BLOW (boss/last-blow.js) — a final boss on his knees: the gun raised and held on him, and one shot. time: s the
   whole of it takes · at: the share of it when he fires. `onStrike` is called as it fires, in place of any damage */
export function lastShot(e, time, at, onStrike){
  player.pbFoe = e; player.pbUntil = 0; player.pbShot = false; player.pbMove = player.pbTime = time; player.pbAt = at; player.pbLast = onStrike;
  player.burstLeft = 0; player.burstQ = false; player.fireCd = Math.max(player.fireCd, time);
}
// THE HELD STRIKE (game/held-strike.js): the gun comes up and stays on them, until it is let go (pbStay off) or lowered
export function heldShot(e, time, at, onStrike){ lastShot(e, time, at, onStrike); player.pbStay = true; player.pbHeld = false; }
export function dropShot(){ player.pbStay = player.pbHeld = false; if (!player.pbLast) return; player.pbMove = player.pbTime = player.pbAt = 0; player.pbLast = null; player.pbFoe = null; }
// where the gun of the last shot is held: his chest, as he kneels (mando/weapons.js mandoAimPoint)
export const lastShotAim = () => { if (!(player.pbMove > 0) || !player.pbLast && !player.pbDone || !player.pbFoe) return null; const p = player.pbFoe.group.position, s = player.pbFoe.group.scale.y; return AIM.set(p.x, p.y + 1.05 * s, p.z); };
const AIM = new THREE.Vector3();
const pbTime = () => player.pbTime || SETUPS.pointBlank.time, pbAt = () => player.pbAt || SETUPS.pointBlank.at;
function pointBlankShot(){
  const P = SETUPS.pointBlank, e = player.pbFoe, pp = playerPos(), f = fwd(), held = lastShotAim(), last = player.pbLast;
  const to = held ? held.clone() : live(e) ? chestPos(e, V3()) : V3(pp.x + f.x * 2.5, pp.y + 1.4, pp.z + f.z * 2.5);
  const o = V3(pp.x + f.x * 0.65, pp.y + 1.5, pp.z + f.z * 0.65), d = V3(to.x - o.x, to.y - o.y, to.z - o.z), dist = Math.max(0.3, d.length()); d.normalize();
  spawnBlasterBolt(o, d, 0, P.color, 2.4, null, { spread: 0, to, voice: 'burst' });
  const b = bolts[bolts.length - 1];
  if (b){ b.ghost = true; b.life = dist / (b.speed || 60); }
  const flat = V3(d.x, 0, d.z).normalize();
  player.recoil = 0.75; player.recoilKick = 0.75; gunKick(1, 1.4);
  if (last) hush(0);
  S.gun('burst', { k: 1.2, p: 0.85, charged: true }); sfx(85, 0.2, 'sawtooth', 0.09, 38);
  G.shake = Math.max(G.shake, 0.4);
  if (last){
    player.pbLast = null; player.pbDone = true;
    G.hitstop = Math.max(G.hitstop, 0.16); G.shake = Math.max(G.shake, 0.8);
    inkSprite({ pos: to, shape: 'star', points: 7, sharp: 0.2, color: P.color, size: [0.6, 2.2], life: 0.16, fadeAt: 0.4, steps: 2, coreW: 0.45 });
    sparks(to, 0xfff1c8, 12, 14, { dir: flat, cone: 0.6, life: 0.28 }); S.blastHit(to, 1.6, e);
    last();
    return;
  }
  if (!player.overheat) player.heat = Math.min(0.99, (player.heat || 0) + P.heat);
  if (!live(e)) return;
  tutEvent('pointBlank');
  G.hitstop = Math.max(G.hitstop, 0.06);
  inkSprite({ pos: to, shape: 'star', points: 7, sharp: 0.2, color: P.color, size: [0.6, 2.2], life: 0.16, fadeAt: 0.4, steps: 2, coreW: 0.45 });
  sparks(to, 0xfff1c8, 12, 14, { dir: flat, cone: 0.6, life: 0.28 });
  damageEnemy(e, P.dmg * (player.up.dmg || 1), flat, P.knock); flinchEnemy(e, flat, 1.3);
  player.hitMarkT = 1; player.hitMarkKind = e.dead ? 'kill' : 'head';
}
/* the drive of the gun through the move, for the pose (player/animation.js): -0.3 chambered back … 1 driven out into the
   foe, then the shot throws it up and he brings it home. 0 when he isn't in it */
export function pointBlankDrive(){
  if (!(player.pbMove > 0)) return 0;
  const k = 1 - player.pbMove / pbTime(), a = pbAt();
  if (k < a * 0.4) return -0.3 * k / (a * 0.4);
  if (k < a) return -0.3 + 1.2 * (k - a * 0.4) / (a * 0.6);
  return Math.max(0.001, 0.9 * (1 - (k - a) / (1 - a)));
}

// the same for the bash itself, over its first beat (0 when he isn't in it)
export function stockJab(p){
  const t = TROOPER.bash.cd - (p.bashCd || 0), T = 0.26;
  if (!(p.bashCd > 0) || t >= T) return 0;
  return t < 0.08 ? 0.001 + 0.9 * t / 0.08 : 0.9 * (1 - (t - 0.08) / (T - 0.08)) + 0.001;
}

/* ---------------- LAST MAN STANDING ---------------- */
let hadSquad = false;
export const lastMan = () => isTrooper() && player.lastManT > G.gt;
export const lastManCool = () => lastMan() ? SETUPS.lastMan.cool : 1;
export const lastManShake = () => lastMan() ? SETUPS.lastMan.shake : 1;
function updateLastMan(){
  const D = SETUPS.lastMan, up = allies.some(a => a.group && a.state !== 'down');
  if (up || !allies.length){ hadSquad = up; return; }
  if (!hadSquad) return;
  hadSquad = false;
  if (player.downed || G.gt - (player.lastManAt ?? -99) < D.cd) return;
  if (!enemies.some(live)) return;
  player.lastManAt = G.gt; player.lastManT = G.gt + D.time;
  showBanner('LAST MAN STANDING', 'Your guns cool faster and your aim holds. Hold on.', 2.2);
  bark(player.group, 'NOT TODAY.', { who: '', color: '#bfe8ff' });
  const pp = playerPos();
  spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), 0x6ab8ff, 5, 0.6, 0.6);
  sfx(110, 0.5, 'sine', 0.09, 220); sfx(440, 0.4, 'triangle', 0.05, 660);
}

/* ---------------- THE FEAR RING ---------------- */
const pool = [];   // { g, track, fill, arc, e }
const FULL = 48;
function ringNode(){
  const R = SETUPS.ring, mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const half = Math.acos(RHYTHM.flankDot), g = new THREE.Group();
  const track = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, FULL), mat(0x0a1420, 0.45));
  const fill = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.02, FULL), mat(R.fear, 0.85));
  const arc = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.08, 32, 1, Math.PI / 2 - half, half * 2), mat(R.open, 0.9));   // (its back and sides: +y here is behind it)
  for (const m of [track, fill, arc]){ m.rotation.x = -Math.PI / 2; m.renderOrder = 5; g.add(m); }
  scene.add(g);
  return { g, track, fill, arc };
}
function updateRings(){
  const R = SETUPS.ring;
  let n = 0;
  if (isTrooper() && G.mode === 'play') for (const e of enemies){
    if (n >= R.max) break;
    if (!live(e) || !e.group.visible || e.state === 'spawn') continue;
    const pinned = e.suppT > G.gt, f = pinned ? 1 : fearOf(e);
    if (f < R.from) continue;
    const q = pool[n] || (pool[n] = ringNode()); n++;
    const p = e.group.position;
    q.g.visible = true;
    q.g.position.set(p.x, p.y + 0.07, p.z); q.g.rotation.y = e.group.rotation.y;
    q.g.scale.setScalar(R.r * Math.max(1, bodyRadius(e) / 0.45));
    q.track.visible = q.fill.visible = !pinned; q.arc.visible = pinned;
    if (pinned){
      const ready = G.gt - (e.finishT ?? -99) >= SETUPS.finish.cd;
      q.arc.material.opacity = ready ? 0.75 + 0.25 * Math.sin(G.gt * 9) : 0.22;
    } else q.fill.geometry.setDrawRange(0, Math.max(1, Math.round(f * FULL)) * 6);
  }
  for (let i = n; i < pool.length; i++) pool[i].g.visible = false;
}

/* ---------------- EACH FRAME (player/trooper/kit.js) ---------------- */
export function updateSetups(dt){
  updateJoins();
  if (player.pbMove > 0){
    player.pbMove = Math.max(player.pbStay ? pbTime() * (1 - pbAt()) + 0.01 : 0, player.pbMove - dt); player.pbHeld = !!player.pbStay && player.pbMove <= pbTime() * (1 - pbAt()) + 0.011; player.aiming = Math.max(player.aiming, 0.3);
    if (!player.pbShot && 1 - player.pbMove / pbTime() >= pbAt()){ player.pbShot = true; pointBlankShot(); }
    if (player.pbMove <= 0){ player.pbTime = player.pbAt = 0; player.pbLast = null; player.pbDone = false; }
  }
  updateLastMan();
  updateRings();
}
export function resetSetups(){
  joins.length = 0; hadSquad = false;
  player.pbStay = player.pbHeld = false; player.pbFoe = null; player.pbUntil = 0; player.pbMove = 0; player.pbTime = player.pbAt = 0; player.pbLast = null; player.pbDone = false; player.lastManT = 0; player.lastManAt = -99;
  for (const q of pool) q.g.visible = false;
}
