// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING (the numbers and what each one is: data/aura.js). Two moments in an ordinary fight:
//
//   STILL   the last foe of a fight stands where he was killed (enemies/damage.js asks standStill in place of the kill cam). The
//           Jedi turns away and he falls in the parts he was cut into; the Mandalorian lowers the gun and he drops out of the
//           picture; the trooper turns away and a charge goes back over his shoulder
//   DREAD   after a run of kills, walking at what is left of a squad with your weapon quiet makes them back off (enemies/ai.js
//           aweStep), and the one you catch runs (enemies/rout.js). At the Mandalorian they shoot as they go, and it breaks on
//           the beskar (enemies/bolts.js scorned); at the trooper's word the nearest give up
//
// Co-op: the host's screen runs the foes. A guest who walks at them says so ('dread'), and sees them give ground in the
// snapshot. The one who stands is the moment of whoever killed him: a guest's is held up by the host, who tells them so with the
// kill (net/foes.js 'kb') and lets him go when they say ('sfall'). On the others' screens he just falls when he falls.

import { G, enemies, player, shared, isMando, isTrooper } from '../state.js';
import { AURA } from '../data/aura.js';
import { V3, clamp, rand, dampToward } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { panics } from '../enemies/burning.js';
import { routed } from '../enemies/rout.js';
import { severLimbs, applyCuts } from '../enemies/scars.js';
import { spareEnemy } from '../enemies/damage.js';
import { dropToken } from '../enemies/director.js';
import { stageCam, killCamOn, lensSees } from '../engine/killcam.js';
import { groundAt } from '../world/collision.js';
import { hush } from '../audio/engine.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { puff } from '../fx/ink.js';
import { send, on, connected, net } from '../net/session.js';
import { partnerMate } from '../net/partner.js';
import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { explosion, sparks, inkSprite } from '../fx/ink.js';
import { flashLight } from '../fx/lights.js';
import { fireAt } from '../enemies/fire.js';
import { S as SFX } from '../audio/sfx.js';

const ST = AURA.still, DR = AURA.dread;
// whose way of doing it: the blade's, the Mandalorian's guns', the trooper's
const wayOf = () => isTrooper() ? 'blast' : isMando() && player.weapon !== 'darksaber' && player.weapon !== 'fists' ? 'gun' : 'blade';
const FAR = Math.max(ST.blade.near[1], ST.gun.near[1], ST.blast.near[1]);
let S = null, stillAt = -999;   // the one who stands: { e, t, drop, cut, mask, by: the guest whose kill he is }
let kills = [], openT = 0, walkT = 0, dreadAt = -999, cryN = 0, told = null;
export const auraState = () => ({ still: S, open: openT - G.gt, wait: dreadAt + DR.cd - G.gt });   // (tests)
export function clearAura(){ if (S && S.e) S.e.still = null; S = null; kills = []; openT = walkT = 0; stillAt = dreadAt = -999; player.scornT = 0; player.cool = null; dropCharge(); }

/* ---------- STILL ---------- */
// the last of the fight has been killed: does he stand? (own: this hero's own blow, not a squadmate's or a guest's)
// by: the co-op guest who killed him, on the host's screen. Whether they can take the moment is theirs to say (stoodHere)
export function standStill(e, tick, by = null){
  const g = e.group, mate = by != null ? partnerMate(by) : null, p = by != null ? mate && mate.pos : playerPos();
  if (!p || S || tick || by == null && G.killCam === false || G.gt - stillAt < ST.cd || G.mode !== 'play' || G.training || !g) return false;
  if (e.t.fly || e.t.beast || e.t.bomber || e.fin || e.finId || e.elite === 'volatile' || e.champion || e.warbringer || e.slump || g.position.y > groundAt(g.position.x, g.position.z, g.position.y + 0.5) + 0.3) return false;
  if (by == null && (killCamOn() || player.fin || player.palmT > 0 && player.palm && player.palm.td)) return false;   // (a finishing move is the end of him, and has its own shot)
  if (by == null && !free() || by == null && !inReach(e) || Math.hypot(g.position.x - p.x, g.position.z - p.z) > FAR) return false;
  S = { e, t: 0, drop: 0, cut: null, mask: null, by, way: by == null ? wayOf() : null }; stillAt = G.gt;
  e.still = S; e.fall = null; e.fallYaw = 0; e.crumple = false; e.vel.set(0, 0, 0); g.rotation.x = g.rotation.z = 0;
  if (by == null) hush(ST.most, 0.2);
  return true;
}
const inReach = (e) => { const q = e.group.position, p = playerPos(), d = Math.hypot(q.x - p.x, q.z - p.z), n = ST[wayOf()].near; return d >= n[0] && d <= n[1]; };
const free = () => player.grounded && player.hp > 0 && !player.downed && !shared.handsFull;
// a guest: the host is holding up the one this hero has just killed
export function stoodHere(nid){
  const e = enemies.find(o => o.net && o.nid === nid);
  if (!e || S || G.killCam === false || !free() || !inReach(e)) return send({ t: 'sfall', n: nid });
  S = { e, t: 0, drop: 0, cut: null, mask: null, by: null, way: wayOf() }; hush(ST.most, 0.2);
}
on('sfall', (m) => { if (net.role === 'host' && S && S.by === m.from && S.e.nid === m.n){ if (m.b) S.blown = new THREE.Vector3(+m.b[0] || 0, 0, +m.b[1] || 0); fall(); } });
const putAway = () => !!(player.unlit || player.holstered || player.stowed);
const facing = (f) => { const p = playerPos(), dx = f.x - p.x, dz = f.z - p.z, l = Math.hypot(dx, dz) || 1, y = player.group.rotation.y; return (Math.sin(y) * dx + Math.cos(y) * dz) / l; };
function fall(){
  const { e, cut, mask, by, blown } = S; S = null; if (e.still) e.still = null;
  if (e.net){ hush(0); send({ t: 'sfall', n: e.nid, b: blown ? [+blown.x.toFixed(2), +blown.z.toFixed(2)] : undefined }); return; }
  if (!enemies.includes(e) || e.state !== 'ragdoll') return;
  if (cut) severLimbs(...cut); if (mask) applyCuts(e, ...mask);
  if (blown){ e.defeat = null; e.crumple = false; e.fallYaw = rand(-1.4, 1.4); e.vel.copy(blown.normalize()).multiplyScalar(rand(6, 8)).setY(rand(8, 10)); if (by == null) hush(0); return; }   // (off his feet with it: the trooper's)
  if (!e.defeat){ e.crumple = 'front'; const y = e.group.rotation.y; e.vel.set(Math.sin(y) * 0.6, 0.2, Math.cos(y) * 0.6); }
  const p = e.group.position; if (by == null) hush(0); puff(V3(p.x, p.y + 0.2, p.z), 0xb9ad9c, 0.9, 0.7, V3(0, 0.6, 0), { delay: 0.45 });
}
// THE PICTURES. false: no room for one
// from in front of the hero, low, with him over the shoulder
const front = (P) => (k, a, KC) => {
  if (!S && k === 0) return false;
  const e = shotOf, p = playerPos(), f = e.at, dx = p.x - f.x, dz = p.z - f.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
  const d = P.dist * (1 - 0.06 * k), gy = p.y;
  for (const side of e.side ? [e.side] : [P.side, -P.side]){
    KC.lens.set(p.x + x * d - z * side, gy + P.up, p.z + z * d + x * side);
    KC.look.set(p.x - z * side * 0.55, gy + P.look, p.z + x * side * 0.55); KC.fov = P.fov;
    if (a > 0 || lensSees(KC.lens, p.x, gy + 1.4, p.z) && lensSees(KC.lens, p.x, gy + 0.5, p.z) && lensSees(KC.lens, f.x, f.y + 1.2, f.z)){ e.side = side; return true; }
  }
  return false;
};
// from behind the man who is dead and hasn't noticed, low by his hip, the hero small beyond him: it creeps in as he goes down
const past = (P) => (k, a, KC) => {
  if (!S && k === 0) return false;
  const e = shotOf, p = playerPos(), f = e.at;
  if (a === 0 || !e.dir){ const dx = p.x - f.x, dz = p.z - f.z, l = Math.hypot(dx, dz) || 1; e.dir = [dx / l, dz / l, l]; }
  const [x, z, l] = e.dir, d = P.back * (1 - 0.22 * k);
  for (const side of e.side ? [e.side] : [P.side, -P.side]){
    KC.lens.set(f.x - x * d - z * side, f.y + P.up, f.z - z * d + x * side); KC.look.set(p.x - z * side * 0.4, p.y + P.look, p.z + x * side * 0.4); KC.fov = P.fov - Math.min(12, l * 0.7) * (0.8 + 0.2 * k);
    if (a > 0 || lensSees(KC.lens, p.x, p.y + 1.4, p.z) && lensSees(KC.lens, p.x, p.y + 0.6, p.z)){ e.side = side; return true; }
  }
  return false;
};
const FRAMES = { blade: front(ST.blade.shot), blast: front(ST.blast.shot), gun: past(ST.gun.shot) };

// THE CHARGE: off his hand, over his shoulder, down at the feet of the last of them. Nobody is left for it to hurt
let ball = null;
const ballGeo = new THREE.SphereGeometry(0.11, 12, 8), ballMat = new THREE.MeshStandardMaterial({ color: 0x8b8f96, metalness: 0.7, roughness: 0.35 }), dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.5, 0.25), toneMapped: false }), dotGeo = new THREE.SphereGeometry(0.045, 8, 6), _p = new THREE.Vector3();
function dropCharge(){ if (ball) scene.remove(ball.m); ball = null; }
function throwCharge(e){
  const m = new THREE.Mesh(ballGeo, ballMat), dot = new THREE.Mesh(dotGeo, dotMat); dot.position.y = 0.09; m.add(dot); m.visible = false; scene.add(m);
  dropCharge(); ball = { m, dot, e, t: 0, from: null, to: e.group.position.clone() }; player.cool = { kind: 'toss', t: 0 };
}
function stepCharge(dt){
  const B = ball, T = AURA.hands.toss; B.t += dt;
  if (B.t < T.at) return;
  if (!B.from){ const h = player.rig && player.rig.armL && player.rig.armL.wr; B.from = h ? h.getWorldPosition(new THREE.Vector3()) : playerPos().clone().setY(playerPos().y + 2.2); B.m.visible = true; SFX.whoosh(B.from, false, true); }
  const k = Math.min(1, (B.t - T.at) / ST.blast.fly), top = Math.max(B.from.y, B.to.y) + 1.1;
  B.m.position.set(B.from.x + (B.to.x - B.from.x) * k, (1 - k) * (1 - k) * B.from.y + 2 * (1 - k) * k * (top + 0.6) + k * k * (B.to.y + 0.12), B.from.z + (B.to.z - B.from.z) * k);
  B.m.rotation.x += dt * 13; B.dot.visible = Math.sin(B.t * 40) > -0.2;
  if (k < 1) return;
  const at = B.to, away = _p.subVectors(at, playerPos()).setY(0).clone(), e = B.e; dropCharge();
  explosion(at.clone().setY(at.y + 0.3), ST.blast.r, true); flashLight(0xffa04a, 9, 22, at.clone().setY(at.y + 1.6), 0.5); SFX.boom(at.clone(), 1.3); G.shake = Math.max(G.shake, 0.3);
  if (S && S.e === e){ S.blown = away.lengthSq() > 0.01 ? away : new THREE.Vector3(0, 0, 1); fall(); }
}

let shotOf = null;
function stepStill(raw){
  const { e } = S; S.t += raw;
  const gone = e.state !== 'ragdoll' && !(e.net && S.t < 0.6);   // (a guest hears of the kill before the snapshot shows it)
  if (!enemies.includes(e) || gone || G.mode !== 'play' || G.cutscene){ e.still = null; if (S.by == null) hush(0); S = null; dropCharge(); return; }
  if (S.toss){ if (!ball) fall(); return; }   // (the blast has him: stepCharge)
  if (S.drop > 0){ if ((S.drop -= raw) <= 0) fall(); return; }
  if (enemies.some(o => o !== e && !o.dead && !o.converted) || S.t > ST.most + (S.by != null ? 0.6 : 0)) return fall();   // (somebody else has come, or you only stood and looked at him)
  if (S.by != null) return;   // (theirs to walk away from)
  const D = ST[S.way], back = facing(e.group.position) < ST.back;
  if (S.t < ST.least || player.atkT > 0) return;
  if (S.way === 'gun'){ if (player.firing || player.zoom || player.blockHeld || G.gt - (player.lastShotT ?? -9) < ST.quiet) return; }
  else if (!back && !(S.way === 'blade' && putAway())) return;
  shotOf = { at: e.group.position.clone(), group: e.group, side: 0, dir: null };
  if (S.way === 'gun'){ player.aiming = 0; player.cool = { kind: 'twirl', t: 0 }; }
  if (S.way === 'blast'){ throwCharge(e); S.toss = true; }
  if (S.way !== 'blade' || back) stageCam(D.kind, e, FRAMES[S.way]);
  if (!S.toss) S.drop = D.beat;
}

/* ---------- DREAD ---------- */
// one of this hero's own kills (a guest's comes back to him from the host: net/run.js kb)
export function auraKill(){
  kills = kills.filter(t => G.gt - t < DR.within); kills.push(G.gt);
  if (kills.length >= DR.kills && G.gt - dreadAt > DR.cd){ if (!(openT > G.gt)) hint(); openT = G.gt + DR.open; }
}
const DOWN = { spawn: 1, ragdoll: 1, fade: 1, grasped: 1, lock: 1, yield: 1, spared: 1, stasis: 1, knockdown: 1, getup: 1 };
const scared = (e) => !e.dead && !e.converted && !e.t.officer && !e.t.beast && panics(e) && !DOWN[e.state] && !routed(e) && !(e.patrol && !e.patrol.alert) && !(e.way && e.way !== 'turned');
function hint(){
  if (told == null){ try { told = +localStorage.getItem('sw_auratold') || 0; } catch(err){ told = 0; } }
  if (told >= DR.word || enemies.filter(e => scared(e) && near(e, wayOf() === 'blade' ? DR.ahead : DR.aheadGun)).length < DR.need) return;
  told++; try { localStorage.setItem('sw_auratold', String(told)); } catch(err){}
  const p = playerPos(); floater(V3(p.x, p.y + 2.5, p.z), AURA.hint, '#ffe9b0');
}
const near = (e, r, p = playerPos()) => Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < r;
function stepDread(dt){
  if (!(openT > G.gt || player.scornT > G.gt) || G.mode !== 'play' || player.hp <= 0 || player.downed || shared.boss || shared.handsFull){ walkT = player.scornT = 0; return; }
  const v = player.moveVel, sp = Math.hypot(v.x, v.z), p = playerPos();
  const quiet = !(player.atkT > 0) && !player.firing && !(player.dashT > 0) && G.gt - Math.max(player.lastStrikeT || -9, player.lastShotT ?? -9) > DR.calm;
  if (player.scornT > G.gt && !(quiet && isMando())) player.scornT = 0;   // (his own shot, and it is a fight again)
  if (openT <= G.gt) return void (walkT = 0);
  let n = 0; const ahead = wayOf() === 'blade' ? DR.ahead : DR.aheadGun;
  if (quiet && player.grounded && sp > DR.pace[0] && sp < DR.pace[1]) for (const e of enemies){
    if (!scared(e)) continue; const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, l = Math.hypot(dx, dz) || 1;
    if (l < ahead && (dx * v.x + dz * v.z) / (l * sp) > DR.wide) n++;
  }
  walkT = n >= DR.need ? walkT + dt : 0;
  if (walkT < DR.sure) return;
  walkT = openT = 0; kills = []; dreadAt = G.gt; hush(1.4, 0.45);
  const way = wayOf();
  if (way === 'gun') player.scornT = G.gt + DR.scorn.time;
  if (way === 'blast'){ player.aiming = DR.quit.level; bark(player.group, AURA.orders[cryN % AURA.orders.length], { color: '#e8f1ff' }); }
  if (G.coopGuest) send({ t: 'dread', w: way }); else dread(p, way);
}
// THE BESKAR: a bolt that has reached the Mandalorian while he walks at them breaks on the plate (enemies/bolts.js)
export function scorned(at, dir){
  if (!(player.scornT > G.gt)) return false;
  const p = playerPos(), c = V3(p.x, Math.min(p.y + 2, Math.max(p.y + 1, at.y)), p.z).addScaledVector(dir, -0.42);
  // (glancing: it comes off to one side and past him, where the camera behind him can see it go)
  const side = Math.random() < 0.5 ? -1 : 1, off = V3(-dir.z * side, rand(0.25, 0.8), dir.x * side); off.addScaledVector(dir, 0.25).normalize(); c.addScaledVector(off, 0.22);
  sparks(c, 0xffc27a, 12, 12, { dir: off, cone: 0.55, life: 0.42, size: 0.5 }); sparks(c, 0xff5a3a, 2, 26, { dir: off, cone: 0.12, life: 0.3, size: 0.9 });
  inkSprite({ pos: c, shape: 'star', points: 6, sharp: 0.2, color: 0xfff1c8, size: [0.3, 0.85], life: 0.12, steps: 2, coreW: 0.4 });
  flashLight(0xffb060, 3, 4, c.clone(), 0.09); SFX.deflect(c.clone()); player.guardJolt = Math.max(player.guardJolt || 0, 0.5);
  return true;
}
// whoever of the rank and file is round p gives ground. Returns how many
export function dread(p, way = 'blade'){
  const far = way === 'blade' ? DR.radius : DR.aheadGun, all = enemies.filter(e => !e.net && scared(e) && near(e, far, p)).sort((a, b) => a.group.position.distanceToSquared(p) - b.group.position.distanceToSquared(p));
  const quit = way === 'blast' ? Math.min(DR.quit.most, Math.ceil(all.length * DR.quit.part)) : 0, L = all.slice(quit);
  // at the trooper's word the nearest throw their weapons down, and are out of it
  all.slice(0, quit).forEach((e, i) => { if (e.token) dropToken(e); if (e.aimLine) e.aimLine.visible = false; e.group.userData.bodyMat.emissiveIntensity = 0; if (spareEnemy(e)) e.st = DR.quit.kneel + i * 0.25; if (i < 2) bark(e.group, AURA.yields[i], { color: '#cfe6ff' }); });
  for (const e of L){
    if (e.token) dropToken(e);
    if (e.aimLine) e.aimLine.visible = false;
    e.volley = false; e.plan = null; e.troop = null; e.appr = null;
    if (e.state !== 'chase'){ e.state = 'chase'; e.st = 0; e.group.userData.bodyMat.emissiveIntensity = 0; }
    const T = rand(...DR.time); e.aweT = G.gt + T; e.aweX = null; e.routPace = 0; e.aweFire = way === 'gun' && e.t.ranged ? rand(0.1, 0.5) : 0; e.tokenRest = Math.max(e.tokenRest || 0, T + 0.3); e.openUntil = e.aweT;
  }
  const C = way === 'gun' ? AURA.scorned : AURA.cries;
  if (L.length) bark(L[0].group, C[cryN++ % C.length], { color: '#ffe27a' });
  if (L.length > 3) bark(L[L.length - 1].group, C[cryN++ % C.length], { color: '#ffe27a' });
  return all.length;
}
on('dread', (m) => { if (net.role !== 'host' || !connected()) return; const q = partnerMate(m.from); if (q && q.pos) dread(q.pos, m.w === 'gun' || m.w === 'blast' ? m.w : 'blade'); });
export const awed = (e) => !e.dead && e.aweT > G.gt;
/* BACKING OFF (enemies/ai.js, in the chase: the turn toward you is done already): the weapon down, eyes on you, the faster the
   faster you come, so the crowd opens in front of you and is not simply walked through. Run at, he keeps it up for a moment and
   then turns and runs too; so he does when caught up with, or with a wall at his back. True while he does it */
export function aweStep(e, dt, from){
  const g = e.group, p = g.position, rx = p.x - from.x, rz = p.z - from.z, d = Math.hypot(rx, rz) || 1;
  if (e.aweX == null){ e.awePace = e.awePush = e.aweStuck = 0; e.aweFx = from.x; e.aweFz = from.z; }
  // (your own pace, read off where you were: a guest's is not known here any other way)
  const vx = (from.x - e.aweFx) / Math.max(dt, 1e-4), vz = (from.z - e.aweFz) / Math.max(dt, 1e-4), v = Math.min(Math.hypot(vx, vz), DR.pace[1]);
  e.aweFx = from.x; e.aweFz = from.z;
  const own = e.spd * DR.speed, near = Math.min(1, Math.max(0, (DR.room[1] - d) / (DR.room[1] - DR.room[0])));
  e.awePace = dampToward(e.awePace, own + Math.max(0, Math.min(v, DR.most) - own) * near, dt, 7);
  const sp = e.rooted ? 0 : e.awePace;
  const went = e.aweX == null ? 1 : Math.hypot(p.x - e.aweX, p.z - e.aweZ) / Math.max(1e-4, sp * dt);
  e.aweStuck = went < 0.3 ? e.aweStuck + dt : 0; e.aweX = p.x; e.aweZ = p.z;
  if (v > DR.rush && d < DR.room[1]) e.awePush += dt;
  if (d < DR.close || e.aweStuck > 0.4 || e.awePush > DR.push + (e.nid % 4) * 0.12){
    e.routT = G.gt + rand(...DR.run); e.routTurn = 0; e.routPace = Math.max(0, Math.min(v * 1.12, DR.pace[1] * 1.1)); e.aweT = 0; e.openUntil = e.routT; e.tokenRest = Math.max(e.tokenRest || 0, e.routT - G.gt + 0.4); return true;
  }
  // away from you, and along your way more than out to its sides
  const k = v > 1 ? 0.8 * near : 0, dx = rx / d + (v > 1 ? vx / v * k : 0), dz = rz / d + (v > 1 ? vz / v * k : 0), l = Math.hypot(dx, dz) || 1;
  p.x += dx / l * sp * dt; p.z += dz / l * sp * dt;
  if (e.aweFire > 0 && (e.aweFire -= dt) <= 0){ e.aweFire = rand(...DR.scorn.fire); fireAt(e, from, DR.scorn.miss); }   // (at the Mandalorian, and much good it does him)
  const arm = g.userData.weaponArm; if (arm) arm.rotation.x = e.aweFire > 0 ? dampToward(arm.rotation.x, -1.45, dt, 12) : dampToward(arm.rotation.x, 0.35 + Math.sin(G.gt * 13 + e.nid) * 0.05, dt, 6);
  e.walking = true; e.cvHold = false; e.stepWant = 0;
  return true;
}

// every frame (main.js): dt the world's, raw the clock on the wall
export function updateAura(dt, raw){ if (ball) stepCharge(dt); if (S) stepStill(raw); stepDread(dt); }
