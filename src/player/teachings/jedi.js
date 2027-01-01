// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S TEACHINGS (data/teachings.js), where the power does something the ordinary one never does:
     HELD BREATH     the barrier stops the foes round him too, until he lets go (jedi/force.js forceBarrier, player/update.js)
     CIRCLING BLADE  the button held on a throw draws the blade into a ring round the hero (jedi/force.js flyThrown)
     THE SPEAR       the push with a long narrow thrust down the middle of it: only its look is here (jedi/force.js forcePush) */

import { G, enemies, shared, player } from '../../state.js';
import { abil } from '../../data/mastery.js';
import { V3, clamp } from '../../utils.js';
import { S as S0, sfx } from '../../audio/sfx.js';
import { inkSprite, sparks, motes } from '../../fx/ink.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { castFrom, castHands } from '../../fx/palms.js';
import { grandOf, lookLevel } from '../../data/force-grand.js';
import { grandBlast } from '../../fx/force-grand.js';
import { playerPos } from '../helpers.js';
import { inReach, distToBody, chestPos } from '../../enemies/bodyshape.js';
import { damageEnemy } from '../../enemies/damage.js';
import { batsThrow } from '../../enemies/brace.js';
import { damageBoss } from '../../boss/boss.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { skilled } from '../../enemies/duel.js';
import { wardStop } from '../../fx/ward-fx.js';
import { castGesture } from '../jedi/force.js';
import { heldBolts, sendBack } from '../jedi/ward.js';

/* ---------------- HELD BREATH ----------------
   Everything the barrier does, and the foes near him stop with the bolts: each hangs where it was, mid-step or mid-swing,
   for as long as he holds it. A blow wakes the one it lands on a beat later, and a strong will breaks out by itself. A final
   boss isn't held at all. The state is the ordinary 'stasis' (enemies/ai.js), which the co-op link already carries. */
const GOLD = 0xffd98a;
const LOOSE_NOW = { spawn: 1, ragdoll: 1, knockdown: 1, getup: 1, fade: 1, lock: 1, grasped: 1, stasis: 1, yield: 1, spared: 1, held: 1, leap: 1, lunge: 1, sig: 1, gear: 1 };   // (not theirs to be stopped in: caught the moment they are out of it)
const stopped = new Map();   // foe -> { until, hp, at }
const woke = new Set();      // the ones this breath has had already
export const breathing = () => player.barrierT > 0 && !!abil('barrier').still;
export const stilled = () => [...stopped.keys()];
export function clearBreath(){ stopped.clear(); woke.clear(); player.hush = false; }
const strong = (e) => !!(e.champion || e.warbringer || e.noFloor || skilled(e));
function stop(e, S){
  const pp = playerPos(), c = chestPos(e, V3());
  if (e.aimLine) e.aimLine.visible = false;
  if (e.lungeLine) e.lungeLine.visible = false;
  e.volley = false; e.skid = null; if (e.vel) e.vel.set(0, 0, 0);
  e.state = 'stasis'; e.st = player.barrierT + 0.4;   // (over by itself if he never gets to let go)
  stopped.set(e, { until: strong(e) ? G.gt + S.strong : Infinity, hp: e.hp, at: G.gt });
  wardStop(c, V3(pp.x - c.x, 0, pp.z - c.z).normalize(), GOLD); motes(V3(c.x, c.y - 0.9, c.z), GOLD, 4, 0.5); S0.boltHold(c);
}
function wake(e, secs){
  stopped.delete(e); woke.add(e);
  if (e.dead || e.state !== 'stasis') return false;
  e.state = 'stagger'; e.st = secs; e.stumble = 0.15; return true;
}
// it goes up: no shove, everything just stops
export function breathStart(){
  const pp = playerPos(), S = abil('barrier').still;
  clearBreath(); player.hush = true;
  spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), GOLD, S.r, 0.6, 0.6);
  sfx(330, 0.7, 'sine', 0.06, 82); beat = 0.5;
}
let beat = 0;
export function updateBreath(dt){
  const S = abil('barrier').still, pp = playerPos(); if (!S) return;
  for (const [e, h] of stopped){
    if (e.dead || !enemies.includes(e)){ stopped.delete(e); continue; }
    if (e.state !== 'stasis'){ if (!e.net || G.gt - h.at > 0.6 || e.state === 'knockdown'){ stopped.delete(e); woke.add(e); } continue; }   // (floored, thrown, taken by something else. A co-op host's foe takes a moment to hear of it)
    if (e.hp < h.hp - 0.5){ h.hp = e.hp; h.until = Math.min(h.until, G.gt + S.struck); }
    if (G.gt >= h.until) wake(e, S.open * 0.6);
  }
  for (const e of enemies){
    if (e.dead || e.converted || e.fin || e.finId || e.hyper || LOOSE_NOW[e.state] || stopped.has(e) || woke.has(e)) continue;
    if (Math.abs(e.group.position.y - pp.y) < 4 && inReach(e, pp, S.r)) stop(e, S);
  }
  if ((beat -= dt) <= 0){ beat = 0.9; spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), GOLD, S.r, 0.8, 0.22); }
  if (Math.random() < dt * 12) motes(V3(pp.x + (Math.random() - 0.5) * S.r * 1.5, pp.y + 0.3, pp.z + (Math.random() - 0.5) * S.r * 1.5), GOLD, 1, 0.8);
}
/* let go: the bolts thrown back as ever (jedi/ward.js), and everybody he was holding left reeling where they stood.
   `early`: the key pressed again. False when he is holding nothing yet */
export function breathOut(early){
  const S = abil('barrier').still, pp = playerPos(), bolts = heldBolts().length;
  if (early && !bolts && !stopped.size) return false;
  let n = 0; for (const e of stilled()) if (wake(e, S ? S.open : 0.6)) n++;
  clearBreath();
  if (!(player.atkT > 0)) castGesture('letgo', 0.46);   // thrown open as it goes (mid-swing, the blade keeps his hands)
  sendBack(early, true);
  if (n){
    spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), GOLD, S ? S.r : 5, 0.35, 0.7);
    grandBlast(pp, GOLD, S ? S.r : 5, lookLevel());   // (data/force-grand.js)
    G.shake = Math.max(G.shake, 0.35); S0.push(); sfx(110, 0.4, 'sine', 0.07, 300);
  }
  tutEvent('breath', { n, bolts });
  return true;
}

/* ---------------- CIRCLING BLADE ----------------
   A tap is the ordinary throw. With the button still down `hold` s after it left, the blade in the air is drawn into a ring
   round him, and goes round for as long as the button is held (`stay` s at most); let go and it comes home. It has no fixed
   distance: it swings in or out to whoever it comes round to next, from right beside him (`near`) to `reach` m off. */
let throwNo = 0;
const TAU = Math.PI * 2;
// the button's say over a blade in the air, a frame (jedi/force.js flyThrown). `held` is dropped for good once it is let go, or batted.
// True on the frame it is drawn in
export function holdRound(sp){
  if (!sp.held) return false;
  if (!player.atkHeld){ sp.held = false; return false; }
  if (sp.orbit || G.gt - sp.at < abil('throw').hold) return false;
  const pp = playerPos(), m = sp.mesh.position;
  sp.returning = false;
  sp.orbit = { a: Math.atan2(m.x - pp.x, m.z - pp.z), r: Math.hypot(m.x - pp.x, m.z - pp.z), y: m.y - pp.y, t: 0, id: ++throwNo, cut: new Set(), at: new Map() };
  for (const e of sp.hitSet) sp.orbit.at.set(e, G.gt);   // (whoever it met on the way out has had this pass's cut)
  return true;
}
function callBack(sp){ sp.returning = true; sp.held = false; sp.hitSet.clear(); sp.orbit = null; }
const canCut = (e) => !e.dead && !e.converted && e.state !== 'spawn';
// who it comes round to next: of those close together on its way, the one it has gone longest without cutting
function nextRound(O, A, way, pp){
  let best = null, first = TAU;
  const list = [];
  const see = (who, p) => {
    const dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz), was = O.at.get(who) ?? -9;
    if (d > A.reach + 1 || Math.abs(p.y - pp.y) > 2.2 || G.gt - was < A.again * 0.75) return;   // (one just cut is no use steering for; by the time it is round again, it is)
    const ahead = (((Math.atan2(dx, dz) - O.a) * way) % TAU + TAU) % TAU;
    first = Math.min(first, ahead); list.push({ ahead, was, d, y: p.y - pp.y });
  };
  for (const e of enemies) if (canCut(e)) see(e, e.group.position);
  if (shared.boss && shared.boss.hp > 0) see(shared.boss, shared.boss.group.position);
  for (const q of list) if (q.ahead < first + 0.5 && (!best || q.was < best.was)) best = q;
  return best && best.ahead < 1.8 ? best : null;
}
// one frame of it; the flight home is the ordinary one's
export function flyRound(sp, dt){
  const A = abil('throw'), O = sp.orbit, pp = playerPos(), m = sp.mesh.position, way = sp.off ? -1 : 1;   // (Jar'Kai's two go opposite ways)
  O.t += dt;
  if (!sp.held || O.t > A.stay){ callBack(sp); return; }
  const q = nextRound(O, A, way, pp), k = Math.min(1, dt * 13);
  O.r += ((q ? clamp(q.d, A.near, A.reach) : A.ring) - O.r) * k;
  O.y += ((q ? q.y : 0) + 1.25 - O.y) * k;
  O.a += A.turn * dt * way;
  m.set(pp.x + Math.sin(O.a) * O.r, pp.y + O.y + Math.sin(O.a * 2) * 0.12, pp.z + Math.cos(O.a) * O.r);
  const dmg = A.dmg * A.cut;
  for (const e of enemies){
    if (!canCut(e) || G.gt - (O.at.get(e) ?? -9) < A.again || distToBody(e, m) > 0.95) continue;
    O.at.set(e, G.gt);
    if (batsThrow(e, m.x - pp.x, m.z - pp.z)){ callBack(sp); return; }
    damageEnemy(e, dmg, V3(Math.cos(O.a) * way, 0, -Math.sin(O.a) * way), A.shove);   // (the way the blade is going)
    O.cut.add(e); tutEvent('circled', { n: O.cut.size, id: O.id });
  }
  const B = shared.boss;
  if (B && B.hp > 0 && G.gt - (O.at.get(B) ?? -9) > A.again && Math.hypot(m.x - B.group.position.x, m.z - B.group.position.z) < 2.2 && Math.abs(m.y - B.group.position.y - 1.6) < 2.6){ O.at.set(B, G.gt); damageBoss(dmg); }
}

/* ---------------- THE SPEAR ---------------- */
// the lance of it, out of the palm(s) down the aim (net/partner-fx.js draws a partner's with this too)
export function spearFx(dir, range, color, hands, hero, lv = 1){
  const big = 1 + 0.5 * grandOf(lv);   // (data/force-grand.js)
  if (Math.abs(dir.y) < 0.4) dir.setY(0).normalize();   // (level at whoever stands on the floor, aimed a little over their heads or not)
  castFrom(hands || castHands(), 0.04, pts => {
    for (const at of pts){
      // the shaft of it: rings standing in the air down its whole length, the far ones last to go
      for (let i = 1; i <= 7; i++){ const d = 1 + Math.min(range, 16) * i / 7; inkSprite({ pos: V3(at.x + dir.x * d, at.y + dir.y * d, at.z + dir.z * d), normal: dir, shape: 'ring', inner: 0.72, color, size: [0.5, (1.15 - i * 0.05) * big], life: 0.16 + i * 0.035, op: 0.85, coreW: 0.25, inkW: 0.18 }); }
      for (let i = 0; i < 4; i++) inkSprite({ pos: V3(at.x + dir.x * (0.6 + i * 0.5), at.y + dir.y * (0.6 + i * 0.5), at.z + dir.z * (0.6 + i * 0.5)), normal: dir, shape: 'ring', inner: 0.6, color, size: [(0.9 - i * 0.12) * big, 0.35], life: 0.26, delay: i * 0.018,
        op: 0.9, coreW: 0.2, inkW: 0.2, vel: dir.clone().multiplyScalar(range * 3.4) });
      sparks(at, 0xffffff, 10, range * 4.4, { dir, cone: 0.02, life: 0.24, grav: 0, stretch: 11, size: 0.6 });
      sparks(at, color, 16, range * 3.8, { dir, cone: 0.045, life: 0.28, grav: 0, stretch: 9, size: 0.55 });
      inkSprite({ pos: at, shape: 'star', points: 4, sharp: 0.1, color, size: [0.3, 1.3], life: 0.13, steps: 2, coreW: 0.45 });
    }
  }, hero);
}
