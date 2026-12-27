// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING (the numbers and what each one is: data/aura.js). Two moments in an ordinary fight:
//
//   STILL   the last foe of a fight stands where he was killed until you turn your back on him (enemies/damage.js asks
//           standStill in place of the kill cam). What the blade took off him comes off as he falls, not before (enemies/scars.js)
//   DREAD   after a run of kills, walking at what is left of a squad with your weapon quiet makes them back off (enemies/ai.js
//           aweStep), and the one you catch runs (enemies/rout.js)
//
// Co-op: the host's screen runs the foes. A guest who walks at them says so ('dread'), and sees them give ground in the
// snapshot. The one who stands is the moment of whoever killed him: a guest's is held up by the host, who tells them so with the
// kill (net/foes.js 'kb') and lets him go when they say ('sfall'). On the others' screens he just falls when he falls.

import { G, enemies, player, shared } from '../state.js';
import { AURA } from '../data/aura.js';
import { V3, clamp, rand, dampToward } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { panics } from '../enemies/burning.js';
import { routed } from '../enemies/rout.js';
import { severLimbs, applyCuts } from '../enemies/scars.js';
import { dropToken } from '../enemies/director.js';
import { stageCam, lensSees } from '../engine/killcam.js';
import { groundAt } from '../world/collision.js';
import { hush } from '../audio/engine.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { puff } from '../fx/ink.js';
import { send, on, connected, net } from '../net/session.js';
import { partnerMate } from '../net/partner.js';

const ST = AURA.still, DR = AURA.dread;
let S = null, stillAt = -999;   // the one who stands: { e, t, drop, cut, mask, by: the guest whose kill he is }
let kills = [], openT = 0, walkT = 0, dreadAt = -999, cryN = 0, told = null;
export const auraState = () => ({ still: S, open: openT - G.gt, wait: dreadAt + DR.cd - G.gt });   // (tests)
export function clearAura(){ if (S && S.e) S.e.still = null; S = null; kills = []; openT = walkT = 0; stillAt = dreadAt = -999; }

/* ---------- STILL ---------- */
// the last of the fight has been killed: does he stand? (own: this hero's own blow, not a squadmate's or a guest's)
// by: the co-op guest who killed him, on the host's screen. Whether they can take the moment is theirs to say (stoodHere)
export function standStill(e, tick, by = null){
  const g = e.group, mate = by != null ? partnerMate(by) : null, p = by != null ? mate && mate.pos : playerPos();
  if (!p || S || tick || by == null && G.killCam === false || G.gt - stillAt < ST.cd || G.mode !== 'play' || G.training || !g) return false;
  if (e.t.fly || e.t.beast || e.t.bomber || e.fin || e.finId || e.elite === 'volatile' || e.champion || e.warbringer || e.slump || g.position.y > groundAt(g.position.x, g.position.z, g.position.y + 0.5) + 0.3) return false;
  if (by == null && !free() || Math.hypot(g.position.x - p.x, g.position.z - p.z) > ST.near) return false;
  S = { e, t: 0, drop: 0, cut: null, mask: null, by }; stillAt = G.gt;
  e.still = S; e.fall = null; e.fallYaw = 0; e.crumple = false; e.vel.set(0, 0, 0); g.rotation.x = g.rotation.z = 0;
  if (by == null) hush(ST.most, 0.2);
  return true;
}
const free = () => player.grounded && player.hp > 0 && !player.downed && !shared.handsFull;
// a guest: the host is holding up the one this hero has just killed
export function stoodHere(nid){
  const e = enemies.find(o => o.net && o.nid === nid);
  if (!e || S || G.killCam === false || !free()) return send({ t: 'sfall', n: nid });
  S = { e, t: 0, drop: 0, cut: null, mask: null, by: null }; hush(ST.most, 0.2);
}
on('sfall', (m) => { if (net.role === 'host' && S && S.by === m.from && S.e.nid === m.n) fall(); });
const putAway = () => !!(player.unlit || player.holstered || player.stowed);
const facing = (f) => { const p = playerPos(), dx = f.x - p.x, dz = f.z - p.z, l = Math.hypot(dx, dz) || 1, y = player.group.rotation.y; return (Math.sin(y) * dx + Math.cos(y) * dz) / l; };
function fall(){
  const { e, cut, mask, by } = S; S = null; if (e.still) e.still = null;
  if (e.net){ hush(0); send({ t: 'sfall', n: e.nid }); return; }
  if (!enemies.includes(e) || e.state !== 'ragdoll') return;
  if (cut) severLimbs(...cut); if (mask) applyCuts(e, ...mask);
  if (!e.defeat){ e.crumple = 'front'; const y = e.group.rotation.y; e.vel.set(Math.sin(y) * 0.6, 0.2, Math.cos(y) * 0.6); }
  const p = e.group.position; if (by == null) hush(0); puff(V3(p.x, p.y + 0.2, p.z), 0xb9ad9c, 0.9, 0.7, V3(0, 0.6, 0), { delay: 0.45 });
}
// from in front of the hero, low, with him over the shoulder. false: no room for it
function picture(k, a, KC){
  if (!S && k === 0) return false;
  const e = shotOf, p = playerPos(), f = e.group.position, P = ST.shot, dx = p.x - f.x, dz = p.z - f.z, l = Math.hypot(dx, dz) || 1, x = dx / l, z = dz / l;
  const d = P.dist * (1 - 0.06 * k), gy = p.y;
  for (const side of [P.side, -P.side]){
    KC.lens.set(p.x + x * d - z * side, gy + P.up, p.z + z * d + x * side);
    KC.look.set(p.x - z * side * 0.55, gy + P.look, p.z + x * side * 0.55); KC.fov = P.fov;
    if (a > 0 || lensSees(KC.lens, p.x, gy + 1.4, p.z) && lensSees(KC.lens, p.x, gy + 0.5, p.z) && lensSees(KC.lens, f.x, f.y + 1.2, f.z)) return true;
  }
  return false;
}
let shotOf = null;
function stepStill(raw){
  const { e } = S; S.t += raw;
  const gone = e.state !== 'ragdoll' && !(e.net && S.t < 0.6);   // (a guest hears of the kill before the snapshot shows it)
  if (!enemies.includes(e) || gone || G.mode !== 'play' || G.cutscene){ e.still = null; if (S.by == null) hush(0); S = null; return; }
  if (S.drop > 0){ if ((S.drop -= raw) <= 0) fall(); return; }
  if (enemies.some(o => !o.dead && !o.converted) || S.t > ST.most + (S.by != null ? 0.6 : 0)) return fall();   // (somebody else has come, or you only stood and looked at him)
  if (S.by != null) return;   // (theirs to walk away from)
  if (S.t < ST.least || player.atkT > 0) return;
  if (facing(e.group.position) > ST.back && !putAway()) return;
  shotOf = e; if (facing(e.group.position) < ST.back) stageCam('still', e, picture);
  S.drop = ST.beat;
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
  if (told >= DR.word || enemies.filter(e => scared(e) && near(e, DR.ahead)).length < DR.need) return;
  told++; try { localStorage.setItem('sw_auratold', String(told)); } catch(err){}
  const p = playerPos(); floater(V3(p.x, p.y + 2.5, p.z), AURA.hint, '#ffe9b0');
}
const near = (e, r, p = playerPos()) => Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < r;
function stepDread(dt){
  if (!(openT > G.gt) || G.mode !== 'play' || player.hp <= 0 || player.downed || shared.boss || shared.handsFull){ walkT = 0; return; }
  const v = player.moveVel, sp = Math.hypot(v.x, v.z), p = playerPos();
  const quiet = !(player.atkT > 0) && !player.firing && !(player.dashT > 0) && G.gt - (player.lastStrikeT || -9) > DR.calm;
  let n = 0;
  if (quiet && player.grounded && sp > DR.pace[0] && sp < DR.pace[1]) for (const e of enemies){
    if (!scared(e)) continue; const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, l = Math.hypot(dx, dz) || 1;
    if (l < DR.ahead && (dx * v.x + dz * v.z) / (l * sp) > DR.wide) n++;
  }
  walkT = n >= DR.need ? walkT + dt : 0;
  if (walkT < DR.sure) return;
  walkT = openT = 0; kills = []; dreadAt = G.gt; hush(1.4, 0.45);
  if (G.coopGuest) send({ t: 'dread' }); else dread(p);
}
// whoever of the rank and file is round p gives ground. Returns how many
export function dread(p){
  const L = enemies.filter(e => !e.net && scared(e) && near(e, DR.radius, p));
  for (const e of L){
    if (e.token) dropToken(e);
    if (e.aimLine) e.aimLine.visible = false;
    e.volley = false; e.plan = null; e.troop = null; e.appr = null;
    if (e.state !== 'chase'){ e.state = 'chase'; e.st = 0; e.group.userData.bodyMat.emissiveIntensity = 0; }
    const T = rand(...DR.time); e.aweT = G.gt + T; e.aweX = null; e.routPace = 0; e.tokenRest = Math.max(e.tokenRest || 0, T + 0.3); e.openUntil = e.aweT;
  }
  if (L.length) bark(L[0].group, AURA.cries[cryN++ % AURA.cries.length], { color: '#ffe27a' });
  if (L.length > 3) bark(L[L.length - 1].group, AURA.cries[cryN++ % AURA.cries.length], { color: '#ffe27a' });
  return L.length;
}
on('dread', (m) => { if (net.role !== 'host' || !connected()) return; const q = partnerMate(m.from); if (q && q.pos) dread(q.pos); });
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
  const arm = g.userData.weaponArm; if (arm) arm.rotation.x = dampToward(arm.rotation.x, 0.35 + Math.sin(G.gt * 13 + e.nid) * 0.05, dt, 6);
  e.walking = true; e.cvHold = false; e.stepWant = 0;
  return true;
}

// every frame (main.js): dt the world's, raw the clock on the wall
export function updateAura(dt, raw){ if (S) stepStill(raw); stepDread(dt); }
