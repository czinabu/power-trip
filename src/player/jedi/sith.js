// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SITH'S OWN POWERS (data/force-sides.js has the pairs, data/config.js the numbers): Dread, Drain and Lightning. The fourth, the
// Choke, is a way of holding somebody: grasp.js. Whoever has them stands where a Jedi would; only what is in the hand is different.

import { CFG } from '../../data/config.js';
import { abil } from '../../data/mastery.js';
import { SITH_RED } from '../../data/force-sides.js';
import { grandOf, lookLevel } from '../../data/force-grand.js';
import { cdMul } from '../../data/stances.js';
import { forceLevel } from '../../data/force-level.js';
import { V3, clamp, rand } from '../../utils.js';
import { G, enemies, keys, player, shared } from '../../state.js';
import { forcePower, maxHp, playerPos, stance } from '../helpers.js';
import { heroAim, inAim, bossInAim } from '../aim.js';
import { chestPos } from '../../enemies/bodyshape.js';
import { damageEnemy } from '../../enemies/damage.js';
import { stormLock } from '../../enemies/brace.js';
import { terrify } from '../../enemies/fear.js';
import { foeForce } from '../../data/foe-force.js';
import { damageBoss } from '../../boss/boss.js';
import { inkSprite, motes, puff, sparks } from '../../fx/ink.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { floater, screenFlash } from '../../fx/floaters.js';
import { castHands, palmPoints } from '../../fx/palms.js';
import { S, sfx } from '../../audio/sfx.js';
import { hooks } from '../../net/run.js';
import { trainAbility } from '../../game/upgrades.js';
import { castGesture, fcost } from './force.js';
import { canPay, payForce } from './blood.js';
import { cancelSwing } from './combat.js';
import { drawLife, ensureJudgeLines } from './judgement-fx.js';

// paid for and on its cooldown, or false. `pair`: whose cooldown rules it goes by
function pay(id, pair, A, extraCd = 0){
  const cost = fcost(A.cost, id);
  if (!G.unlocked[id] || player.cds[id] > 0 || !canPay(cost) || G.mode !== 'play') return false;
  if (player.atkT > 0) cancelSwing();
  payForce(cost); player.cds[id] = A.cd * cdMul(stance(), pair) + extraCd; trainAbility(id);
  return true;
}

/* DREAD (V) — he lets them see it. For a few seconds the rank and file near him lose their heads and run, whoever comes near him in that
   time as well; a duellist weaker than he is falters, a brute drops its arm (enemies/fear.js). It turns no blow and stops no bolt */
export function forceDread(){
  const A = abil('dread');
  if (player.dreadT > 0 || !pay('dread', 'barrier', A, A.dur)) return;
  player.dreadT = A.dur; player.dreadTick = 0; player.dreadSeen = new Set();
  castGesture('dread', 0.8);
  const pp = playerPos();
  dreadFx(pp, A.radius, lookLevel());
  screenFlash('radial-gradient(ellipse at center, transparent 35%, rgba(40,0,8,.75) 100%)', 0.9, 0.7);
  G.shake = Math.max(G.shake, 0.35);
  S.dread();
  if (hooks.power) hooks.power('dread', SITH_RED, A.radius);
}
// the dark going out over the floor (a partner's too: net/partner-fx.js)
export function dreadFx(p, r, lv = 1){
  spawnGroundShock(V3(p.x, p.y + 0.1, p.z), 0x5a0814, r, 0.7, 0.8);
  spawnGroundShock(V3(p.x, p.y + 0.1, p.z), SITH_RED, r * 0.9, 0.95, 0.35);
  const n = 14 + Math.round(10 * grandOf(lv));
  for (let i = 0; i < n; i++){
    const a = i / n * Math.PI * 2 + rand(-0.1, 0.1), v = r * rand(0.9, 1.3);
    puff(V3(p.x + Math.sin(a) * 0.7, p.y + rand(0.1, 0.5), p.z + Math.cos(a) * 0.7), 0x1a0c12, rand(0.9, 1.5), rand(0.6, 0.9), V3(Math.sin(a) * v, rand(0.1, 0.5), Math.cos(a) * v));
  }
}
export function updateDread(dt){
  if (!(player.dreadT > 0)) return;
  if (G.mode !== 'play' || player.hp <= 0 || player.downed){ player.dreadT = 0; return; }
  player.dreadT -= dt;
  const pp = playerPos(), A = abil('dread');
  if (Math.random() < dt * 26){ const a = rand(0, 6.28), d = rand(0.3, 1.3); puff(V3(pp.x + Math.sin(a) * d, pp.y + 0.1, pp.z + Math.cos(a) * d), 0x1a0c12, rand(0.5, 0.9), rand(0.5, 0.8), V3(Math.sin(a), rand(0.6, 1.6), Math.cos(a))); }
  if ((player.dreadTick -= dt) > 0) return;
  player.dreadTick = 0.25;
  if (G.coopGuest){ if (hooks.fear) hooks.fear(A.radius, A.run); return; }   // (the host's screen runs the foes: net/foefire.js)
  terrify(pp, A.radius, A.run, player.dreadSeen, forceLevel());
}

/* DRAIN (X) — a hand out to somebody in the aim, and what keeps them on their feet comes across to him. It needs a victim, holds them
   where they are, and goes on to the next if they fall. Anything else he does lets go of it, and so does a blow that rocks him */
const reachable = (e, aim, A, k = 1) => !e.dead && !e.converted && e.state !== 'spawn' && e.state !== 'fade' && e.group.position.distanceTo(playerPos()) < A.range * k && inAim(e, aim, A.range * k, Math.cos(A.angle), 0.2);
function victim(A){
  const aim = heroAim(), pp = playerPos(); let best = null, bd = 1e9;
  for (const e of enemies){ if (!reachable(e, aim, A)) continue; const d = e.group.position.distanceTo(pp); if (d < bd){ bd = d; best = e; } }
  return best || (bossInAim(aim, A.range, Math.cos(A.angle), 0.2) ? shared.boss : null);
}
export function forceDrain(){
  const A = abil('drain');
  if (!G.unlocked.drain || player.drainT > 0 || player.cds.drain > 0 || G.mode !== 'play') return;
  const v = victim(A);
  if (!v){ floater(playerPos(), 'NOBODY IN REACH', '#aa7788'); return; }   // (nothing is spent on empty air)
  if (!pay('drain', 'mend', A)) return;
  castGesture('drain', 0.5);
  player.drainT = A.time; player.drainTick = 0; player.drainOn = v; player.drainSum = 0;
  S.drain();
}
function endDrain(){
  drawLife(null);
  const got = Math.round(player.drainSum || 0);
  player.drainT = 0; player.drainOn = null; player.drainSum = 0;
  if (got > 0) floater(playerPos(), '+' + got, '#ff7a86');
}
export function updateDrain(dt){
  if (!(player.drainT > 0)){ drawLife(null); return; }
  const A = abil('drain');
  if (G.mode !== 'play' || player.hp <= 0 || player.downed || player.atkT > 0 || player.blockHeld || player.dashT > 0 || player.flinchT > 0 || player.kickT > 0 || player.saberLock || player.castT > 0 && player.castKind !== 'drain'){ endDrain(); return; }
  player.drainT -= dt;
  player.castT = Math.max(player.castT, 0.12); player.castMax = 0.5; player.castKind = 'drain';
  let v = player.drainOn;
  const boss = v && v === shared.boss;
  if (!v || (boss ? !(v.hp > 0) : !enemies.includes(v) || !reachable(v, heroAim(), A, 1.3))) v = player.drainOn = victim(A);
  if (!v){ endDrain(); return; }
  const at = v === shared.boss ? V3(v.group.position.x, v.group.position.y + 2.2, v.group.position.z) : chestPos(v);
  // out of them and into the hand
  const hands = palmPoints(castHands()), h = hands[0], to = V3(h.x - at.x, h.y - at.y, h.z - at.z), d = to.length();
  drawLife(at, h, G.gt);
  if (d > 0.3 && Math.random() < dt * 30) sparks(at, 0xffc4b8, 1, d / 0.4, { dir: to.divideScalar(d), cone: 0.12, life: 0.4, grav: 0, stretch: 2, size: 0.3 });
  if (Math.random() < dt * 14) inkSprite({ pos: h, shape: 'star', points: 6, sharp: 0.25, color: SITH_RED, size: [0.5, 0.15], life: 0.12, steps: 2, coreW: 0.4 });
  if ((player.drainTick -= dt) <= 0){
    player.drainTick += A.tick;
    const share = A.tick / A.time, strong = v === shared.boss || v.champion || v.warbringer || v.noFloor || foeForce(v) >= forceLevel();   // (as strong as he is: they give up half as much, and are not held)
    const got = Math.min(maxHp() - player.hp, maxHp() * A.heal * share * (strong ? 0.5 : 1));
    player.hp += got; player.drainSum += got; player.lastHurt = G.gt;
    if (v === shared.boss) damageBoss(A.dmg * share * forcePower(), true);
    else {
      if (!strong) stormLock(v);
      damageEnemy(v, A.dmg * share * forcePower(), null, 0, false, true, { power: 'drain' });
    }
    if (Math.random() < 0.35) motes(V3(playerPos().x, playerPos().y, playerPos().z), SITH_RED, 2, 0.5, { h: 1.8 });
  }
  if (player.drainT <= 0) endDrain();
}

/* LIGHTNING (HOLD R) — Judgement's channel (force.js updateJudgement, judgement-fx.js) with none of its restraint: red, fewer of them
   and harder, for as long as the key is down. Past `safe` it burns him too. It never kills him: with too little left he lets go */
export function forceLightning(){
  const A = abil('lightning');
  if (player.judgeT > 0 || !pay('lightning', 'judge', A)) return;
  player.judgeKind = 'lightning'; player.judgeT = A.time; player.judgeTick = 0; player.judgeTargets = []; player.judgeHeld = 0; player.judgeBurnt = false;
  ensureJudgeLines();
  S.zap(); sfx(70, 0.5, 'sawtooth', 0.07, 38);
  G.shake = Math.max(G.shake, 0.4);
}
// what holding it does to him this frame (before its blows: updateJudgement)
export function holdLightning(dt, A){
  player.judgeHeld += dt;
  if (!keys.r && player.judgeHeld > A.min){ player.judgeT = 0; return; }
  if (player.judgeHeld < A.safe) return;
  const floor = maxHp() * CFG.abilities.lightning.leave;
  if (player.hp <= floor){ player.judgeT = 0; floater(playerPos(), 'TOO WEAK TO HOLD IT', '#ff7a86'); return; }
  player.hp = Math.max(floor, player.hp - maxHp() * A.burn * dt); player.lastHurt = G.gt;
  if (!player.judgeBurnt){
    player.judgeBurnt = true; floater(playerPos(), 'IT BURNS YOU', '#ff7a86');
    screenFlash('radial-gradient(ellipse at center, transparent 45%, rgba(255,30,40,.45) 100%)', 0.8, 0.5);
  }
  if (Math.random() < clamp(dt * 20, 0, 1)) for (const h of palmPoints(castHands())) sparks(h, 0xff6a5a, 1, 5, { up: 0.6, life: 0.25, size: 0.32 });
}
