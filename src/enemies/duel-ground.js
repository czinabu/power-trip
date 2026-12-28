// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GROUND IN A DUEL (numbers: data/duel-ground.js): blows drive the loser back, parries hold, and a duellist circles,
// presses in and gives ground between its strikes. The host runs the foes; each player's own screen moves its own hero.

import { GIVE, FEET } from '../data/duel-ground.js';
import { G, enemies, player } from '../state.js';
import { V3, rand, clamp } from '../utils.js';
import { burst } from '../fx/particles.js';
import { navClearance } from './nav.js';

/* ---------------- giving ground ---------------- */
/* a blow drives a duellist back along (ax, az), away from whoever struck it. `kind`: GIVE.foe */
export function foeGives(e, kind, ax, az, mul = 1){
  if (!e || e.net || e.dead || e.hyper || e.rooted || e.hand || e.converted) return;   // (net: the host moves it)
  const l = Math.hypot(ax, az);
  if (!(l > 0.001)) return;
  const v = GIVE.foe[kind] * mul * (e.champion || e.boss ? GIVE.named : 1) * GIVE.drag, x = ax / l, z = az / l;
  const n = e.give || (e.give = { x: 0, z: 0 }), had = n.x * x + n.z * z;
  if (had < v){ n.x += x * (v - had); n.z += z * (v - had); }   // (topped up, never stacked)
  if (e.fw) e.fw.x = e.fw.z = 0;   // its own step is broken off
  if (v / GIVE.drag >= GIVE.dust) burst(V3(e.group.position.x, e.group.position.y + 0.08, e.group.position.z), 0x9a9080, 5, 1.6, 0.8, 0.45);
}
// how hard a hero's blow drives a guard: its weight, and a finisher's
export const blowMul = (kind, weight) => clamp(weight || 1, GIVE.weight[0], GIVE.weight[1]) * (kind === 'finisher' || kind === 'punchHeavy' ? GIVE.finisher : 1);
// the slide itself, before the walls get their say (enemies/ai.js). `stop`: a state that places the body itself
export function slideBack(e, dt, stop){
  const n = e.give;
  if (!n) return;
  if (stop || e.dead){ e.give = null; return; }
  const k = Math.exp(-GIVE.drag * dt), d = (1 - k) / GIVE.drag, p = e.group.position;
  p.x += n.x * d; p.z += n.z * d;
  n.x *= k; n.z *= k;
  if (n.x * n.x + n.z * n.z < 0.01) e.give = null;
}
/* this screen's hero gives ground along (ax, az), away from the blow. `kind`: GIVE.hero */
export function heroGives(kind, ax, az, mul = 1){
  const l = Math.hypot(ax, az);
  if (!(l > 0.001) || player.ride) return;
  const v = GIVE.hero[kind] * mul * GIVE.drag, x = ax / l, z = az / l, had = player.vel.x * x + player.vel.z * z;
  if (had < v){ player.vel.x += x * (v - had); player.vel.z += z * (v - had); }
}
// a parry: whatever was still carrying the hero back stops there (a dodge or a flip under way goes on)
export function heroHolds(ax, az){
  const l = Math.hypot(ax, az);
  if (!(l > 0.001) || player.flip || player.dashT > 0) return;
  const x = ax / l, z = az / l, had = player.vel.x * x + player.vel.z * z;
  if (had > 0){ player.vel.x -= x * had; player.vel.z -= z * had; }
  heroGives('parry', ax, az);
}

/* ---------------- a duellist's feet ---------------- */
const INTENTS = ['circle', 'back', 'press', 'hold'];
const room = (e, x, z) => {
  if (navClearance(x, z) < FEET.clear) return false;
  for (const o of enemies) if (o !== e && !o.dead && Math.hypot(o.group.position.x - x, o.group.position.z - z) < FEET.crowd) return false;
  return true;
};
function choose(e, fw, dist, tx, tz, local){
  const F = FEET, st = F.form[e.ff] || {}, reach = e.t.range;
  const worn = e.winded || (e.breath != null && e.dp.stam && e.breath < e.dp.stam * 0.3) || e.posture > e.dp.posture * 0.65;
  const yours = local && (player.flinchT > 0 || player.exhausted || player.stam < 15);
  const p = e.group.position;
  fw.group = enemies.some(o => o !== e && !o.dead && !o.converted && Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) < F.group.near);
  let sum = 0;
  const w = INTENTS.map(k => {
    let v = F.want[k] * (st[k] ?? 1) * (worn ? F.tired[k] ?? 1 : yours ? F.winning[k] ?? 1 : 1);
    if (k === 'press' && (dist < reach || fw.group)) v = 0;
    if (k === 'back' && dist > reach + F.far) v = 0;
    sum += v; return v;
  });
  let r = Math.random() * sum;
  fw.i = 'circle';
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0){ fw.i = INTENTS[i]; break; }
  if (dist < reach * F.near && fw.i !== 'circle') fw.i = 'back';
  if (dist > reach + F.far) fw.i = fw.i === 'hold' || fw.group ? 'circle' : 'press';
  // which way round: across the way you are strafing, else as it likes
  const mv = player.moveVel, along = local && mv ? mv.x * -tz + mv.z * tx : 0;
  fw.s = Math.abs(along) > 1.5 && Math.random() < F.cutOff ? Math.sign(along) : Math.random() < 0.65 ? (fw.s || 1) : -(fw.s || 1);
  fw.t = rand(F.beat[0], F.beat[1]);
}
/* one frame of it. (tx, tz): toward the hero it faces, `dist` m off · pace: × speed (0 plants it) · local: that hero is
   this screen's. Moves the body; the walls and the hero's own room are seen to after (enemies/ai.js). */
export function footwork(e, dt, dist, tx, tz, pace, local){
  const F = FEET, p = e.group.position, fw = e.fw || (e.fw = { x: 0, z: 0, t: 0, s: Math.random() < 0.5 ? 1 : -1, i: 'hold' });
  if ((fw.t -= dt) <= 0) choose(e, fw, dist, tx, tz, local);
  const v = (F.speed[fw.i] || 0) * (F.form[e.ff]?.pace ?? 1) * (fw.group ? F.group.pace : 1) * pace;
  // (nx, nz) runs round the hero: the side it circles to
  let wx = 0, wz = 0;
  if (fw.i === 'circle'){
    const mend = clamp((dist - e.t.range - F.ring) * F.drift, -0.6, 0.6);
    wx = -tz * fw.s + tx * mend; wz = tx * fw.s + tz * mend;
  } else if (fw.i !== 'hold' && !(fw.i === 'press' && dist < e.t.range * 0.85)){ const d = fw.i === 'press' ? 1 : -1; const n = F.slant[fw.i] * fw.s; wx = tx * d - tz * n; wz = tz * d + tx * n; }
  const l = Math.hypot(wx, wz);
  if (l > 0.001 && v > 0){
    wx /= l; wz /= l;
    if (!room(e, p.x + wx * 0.8, p.z + wz * 0.8)){
      // something in the way: round the other side, and if that's shut too it stands
      if (G.gt > (fw.flip || 0)){ fw.flip = G.gt + 0.4; fw.s *= -1; if (fw.i === 'back') fw.i = 'circle'; }
      wx = wz = 0;
    }
  }
  const dx = wx * v - fw.x, dz = wz * v - fw.z, dl = Math.hypot(dx, dz);
  if (dl > 1e-4){ const a = Math.min(1, F.accel * dt / dl); fw.x += dx * a; fw.z += dz * a; }
  p.x += fw.x * dt; p.z += fw.z * dt;
  if (Math.hypot(fw.x, fw.z) > 0.35) e.walking = true;
}
// may it use its feet now? (not when something else is moving it, or it is fighting somebody other than a hero)
export const lightFeet = e => !!(e.dp && e.dp.footwork) && !e.winded && !e.rooted && !e.converted && !e.dummy && !e.aiHold && !e.hyper && !e.hand && !e.wayBusy
  && !(e.stunT > 0) && !(e.dodgeT > 0) && !(e.skipT > 0) && !(e.boundUntil > G.gt) && !(e.slide > 0) && !e.skid;
