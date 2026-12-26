// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A RUNNER you can lay hands on: whoever is being chased is a real foe, so a blade, a bolt, a pull or a grapple does to it
// what it does to anyone. While it runs, the chase moves its body along a route (state 'sig' and e.rails: enemies/ai.js
// leaves both its feet and its height alone). The numbers are data/chases.js; what a chase is, and where it goes, is
// whoever runs it (game/mission.js pursuit, game/zone-chase.js).
//   reinIn(e, from)       take a foe in hand to run · letGo(e): give it back to the fight
//   runSpeed(R, base, dist, gap, dt)   how fast it goes this frame: its wind, its springs, its stumbles
//   caughtBy(R, dist, reach, dt)       how it was caught this frame ('blow', 'down', 'bay', 'reach'), or null
// Only the host runs one. A co-op guest hits the host's copy of it like any other foe, and their blows count the same.
import { G, enemies } from '../state.js';
import { V3, clamp } from '../utils.js';
import { CHASE } from '../data/chases.js';
import { takeFoe, giveFoe, openFoe, ready } from './twists/foehand.js';
import { pickHero } from './twists/kit.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { puff } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';

const over = (e, word, col = '#ffe27a') => floater(V3(e.group.position.x, e.group.position.y + 2.7, e.group.position.z), word, col, 'key');
// what a blow does to it while it runs: enemies/damage.js asks before anything lands
function blow(e, dmg, tick, opts, dir){
  const R = e.runner;
  if (R.rule){ dmg = R.rule(e, dmg, tick, opts, dir); if (dmg === null) return null; }
  if (opts && opts.ally) return dmg * CHASE.ally;
  if (tick || !dir || !R.running || R.graceT > 0) return dmg;
  const p = e.group.position, h = pickHero(p.x, p.z), d = h ? Math.hypot(h.pos.x - p.x, h.pos.z - p.z) : 99, how = opts && opts.power;
  if (how === 'pull'){ stumble(R, CHASE.pull.time, CHASE.pull.wind, 'HAULED BACK'); R.back = CHASE.pull.back; }
  else if (how) stumble(R, CHASE.shove.time, CHASE.shove.wind);
  else if (d < CHASE.arm && dmg > 0) R.how = 'blow';
  else if (dmg > 0 && G.gt >= R.nextTrip) stumble(R, dmg >= CHASE.heavy.from ? CHASE.heavy.time : CHASE.hit.time, dmg >= CHASE.heavy.from ? CHASE.heavy.wind : CHASE.hit.wind);
  return dmg;
}
export function stumble(R, secs, wind = 0, word = 'IT STUMBLES'){
  const e = R.e, p = e.group.position;
  R.tripT = Math.max(R.tripT, secs); R.springT = 0; R.awayT = 0; R.nextTrip = G.gt + CHASE.hit.again; tire(R, wind);
  puff(V3(p.x, p.y + 0.15, p.z), 0xb0a898, 1.3, 0.4, V3(0, 0.5, 0)); burst(V3(p.x, p.y + 0.3, p.z), 0xd0b080, 6, 3, 2, 0.6);
  if (G.gt > R.sayT){ R.sayT = G.gt + 1.2; over(e, word); }
}
// its wind goes; with none left it is blown, and slows to a jog
function tire(R, w){
  if (R.blownT > 0) return;
  R.wind = Math.max(0, R.wind - w);
  if (R.wind > 0) return;
  R.blownT = CHASE.wind.blown.time; R.springT = R.awayT = 0; R.sayT = G.gt + 1.2;
  over(R.e, 'OUT OF BREATH'); SFX.reward(1);
}

const FRESH = { running: true, tripT: 0, springT: 0, springCd: 1, blownT: 0, awayT: 0, graceT: 0, nearT: 0, nextTrip: 0, sayT: 0, back: 0, how: null };
// only the breath of one, for a runner somebody else moves and catches (game/bounty-quarry.js)
export const lungs = (e) => ({ ...FRESH, e, wind: 1, hp: e.hp });
export function reinIn(e, away = false){
  // (away: it has just fought its way out, and has a lead coming)
  const R = e.runner || (e.runner = { e, rule: e.dmgRule || null, floor: !!e.noFloor, wind: 1 });
  takeFoe(e); e.rails = e.noFloor = true; e.dmgRule = blow; e.skid = e.nudge = null; e.finUntil = 1e9;   // (no finisher on the run)
  Object.assign(R, FRESH, { hp: e.hp });
  e.hpFloor = Math.max(1, e.maxHp * CHASE.floor);
  if (away){ e.hyper = true; R.awayT = CHASE.away.time; R.graceT = CHASE.away.grace; R.wind = Math.max(R.wind, CHASE.away.wind); }
  return R;
}
// it turns and fights. how: what caught it (a blow leaves it reeling)
export function letGo(e, how){
  const R = e.runner;
  R.running = false; e.rails = false; e.flyY = null; e.deck = false; e.legMode = null; e.dmgRule = R.rule; e.noFloor = R.floor; e.finUntil = 0; e.hyper = false;
  if (e.state === 'sig'){ giveFoe(e, 0.2); if (how === 'blow' || how === 'bay') openFoe(e, CHASE.open, how === 'blow' ? 'CAUGHT' : 'RUN TO GROUND'); else e.state = 'chase'; }
}
// still a foe on the field, and still ours to run
export const standing = (e) => !!e && !e.dead && enemies.includes(e);
export const steady = (R) => { const e = R.e; if (e.state === 'sig') return true; if (!ready(e)) return false; takeFoe(e); return true; };

// base: the leg's pace at this gap · dist: how far off the nearest hero is · ahead: that hero is in front of it
export function runSpeed(R, base, dist, ahead, dt){
  const W = CHASE.wind, e = R.e;
  R.springCd -= dt; R.graceT -= dt; e.hyper = R.graceT > 0;   // (nothing breaks its stride as it breaks away)
  if (R.blownT > 0){ if ((R.blownT -= dt) <= 0) R.wind = W.blown.back; return W.blown.speed; }
  if (R.tripT > 0){ R.tripT -= dt; return base * CHASE.hit.slow; }
  if (R.awayT > 0){ R.awayT -= dt; return CHASE.away.speed; }
  if (dist < W.near) tire(R, W.drain * dt); else if (dist > W.far) R.wind = Math.min(1, R.wind + W.rest * dt);
  if (R.blownT > 0) return W.blown.speed;
  const T = CHASE.spring;
  if (R.springT > 0){ R.springT -= dt; return T.speed; }
  if (dist < T.at && !ahead && R.springCd <= 0 && R.wind > T.cost){
    const p = e.group.position; R.springT = T.time; R.springCd = T.gap; tire(R, T.cost);
    puff(V3(p.x, p.y + 0.2, p.z), 0xb0a898, 1.8, 0.5, V3(0, 0.6, 0)); SFX.dash(p); return T.speed;
  }
  const k = clamp(R.wind / W.tail, 0, 1);
  return Math.min(base, W.slow + (Math.max(base, W.slow) - W.slow) * k);
}
export function caughtBy(R, dist, reach, dt){
  const e = R.e;
  if (R.how) return R.how;
  if (e.state !== 'sig' && !ready(e)) return 'down';   // knocked off its feet, held, or bound: whatever took it out of its stride
  if (e.hp <= R.hp - e.maxHp * CHASE.bay) return 'bay';
  R.nearT = dist < reach && !(R.graceT > 0) ? R.nearT + dt : 0;
  return R.nearT > CHASE.hold ? 'reach' : null;
}
// the word for how it is doing, for the objective line
export const breath = (R) => R.blownT > 0 ? 'OUT OF BREATH' : R.tripT > 0 ? 'STUMBLING' : R.wind < CHASE.wind.tail ? 'TIRING' : '';
