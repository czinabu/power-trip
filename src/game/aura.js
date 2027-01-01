// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING (the numbers: data/aura.js). A moment in an ordinary fight:
//
//   DREAD   after a run of kills, walking at what is left of a squad with your weapon quiet makes them back off (enemies/ai.js
//           aweStep), and the one you catch runs (enemies/rout.js). At the Mandalorian they shoot as they go, and it breaks on
//           the beskar (enemies/bolts.js scorned); at the trooper's word the nearest give up
//
// (There was another, the last foe of a fight dead on his feet until you turned away. It read as a fall that came late: a foe who
// is beaten goes down, and comes apart, on the blow.)
//
// Co-op: the host's screen runs the foes. A guest who walks at them says so ('dread'), and sees them give ground in the snapshot.

import { G, enemies, player, shared, isMando, isTrooper } from '../state.js';
import { AURA } from '../data/aura.js';
import { V3, rand, dampToward } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { panics } from '../enemies/burning.js';
import { routed } from '../enemies/rout.js';
import { spareEnemy } from '../enemies/damage.js';
import { dropToken } from '../enemies/director.js';
import { hush } from '../audio/engine.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { send, on, connected, net } from '../net/session.js';
import { partnerMate } from '../net/partner.js';
import { sparks, inkSprite } from '../fx/ink.js';
import { flashLight } from '../fx/lights.js';
import { fireAt } from '../enemies/fire.js';
import { S as SFX } from '../audio/sfx.js';

const DR = AURA.dread;
// whose way of doing it: the blade's, the Mandalorian's guns', the trooper's
const wayOf = () => isTrooper() ? 'blast' : isMando() && player.weapon !== 'darksaber' && player.weapon !== 'fists' ? 'gun' : 'blade';
let kills = [], openT = 0, walkT = 0, dreadAt = -999, cryN = 0, told = null;
export const auraState = () => ({ open: openT - G.gt, wait: dreadAt + DR.cd - G.gt });   // (tests)
export function clearAura(){ kills = []; openT = walkT = 0; dreadAt = -999; player.scornT = 0; }

/* ---------- DREAD ---------- */
// one of this hero's own kills (a guest's comes back to him from the host: net/run.js kb)
export function auraKill(){
  kills = kills.filter(t => G.gt - t < DR.within); kills.push(G.gt);
  if (kills.length >= DR.kills && G.gt - dreadAt > DR.cd){ if (!(openT > G.gt)) hint(); openT = G.gt + DR.open; }
}
const DOWN = { spawn: 1, ragdoll: 1, fade: 1, grasped: 1, lock: 1, yield: 1, spared: 1, held: 1, stasis: 1, knockdown: 1, getup: 1 };
export const scared = (e) => !e.dead && !e.converted && !e.t.officer && !e.t.beast && panics(e) && !DOWN[e.state] && !routed(e) && !(e.patrol && !e.patrol.alert) && !(e.way && e.way !== 'turned');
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
// this one gives ground for T s (aweStep, below), firing as he goes when `fire` is set
export function backOff(e, T, fire = 0){
  if (e.token) dropToken(e);
  if (e.aimLine) e.aimLine.visible = false;
  e.volley = false; e.plan = null; e.troop = null; e.appr = null;
  if (e.state !== 'chase'){ e.state = 'chase'; e.st = 0; e.group.userData.bodyMat.emissiveIntensity = 0; }
  e.aweT = G.gt + T; e.aweX = null; e.routPace = 0; e.aweFire = fire; e.tokenRest = Math.max(e.tokenRest || 0, T + 0.3); e.openUntil = e.aweT;
}
// whoever of the rank and file is round p gives ground. Returns how many
export function dread(p, way = 'blade'){
  const far = way === 'blade' ? DR.radius : DR.aheadGun, all = enemies.filter(e => !e.net && scared(e) && near(e, far, p)).sort((a, b) => a.group.position.distanceToSquared(p) - b.group.position.distanceToSquared(p));
  const quit = way === 'blast' ? Math.min(DR.quit.most, Math.ceil(all.length * DR.quit.part)) : 0, L = all.slice(quit);
  // at the trooper's word the nearest throw their weapons down, and are out of it
  all.slice(0, quit).forEach((e, i) => { if (e.token) dropToken(e); if (e.aimLine) e.aimLine.visible = false; e.group.userData.bodyMat.emissiveIntensity = 0; if (spareEnemy(e)) e.st = DR.quit.kneel + i * 0.25; if (i < 2) bark(e.group, AURA.yields[i], { color: '#cfe6ff' }); });
  for (const e of L) backOff(e, rand(...DR.time), way === 'gun' && e.t.ranged ? rand(0.1, 0.5) : 0);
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

// every frame (main.js): dt the world's
export function updateAura(dt){ stepDread(dt); }
