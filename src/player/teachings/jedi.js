// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE JEDI'S TEACHINGS (data/teachings.js), where the power does something the ordinary one never does:
     HELD BREATH     the barrier keeps what it stops (player/damage.js, enemies/bolts.js) and lets it go as a blast
     CIRCLING BLADE  the button held on a throw draws the blade into a ring round the hero (jedi/force.js flyThrown)
     THE SPEAR       the push's long narrow thrust: only its look is here, its reach is all in the numbers */

import { G, enemies, shared, player } from '../../state.js';
import { abil } from '../../data/mastery.js';
import { V3, clamp, TMP } from '../../utils.js';
import { S, sfx } from '../../audio/sfx.js';
import { floater } from '../../fx/floaters.js';
import { inkSprite, sparks, dustRing, motes } from '../../fx/ink.js';
import { spawnGroundShock } from '../../fx/vfx.js';
import { castFrom, castHands } from '../../fx/palms.js';
import { gust } from '../../fx/wind.js';
import { playerPos, forcePower } from '../helpers.js';
import { inReach, distToBody } from '../../enemies/bodyshape.js';
import { damageEnemy, flinchEnemy } from '../../enemies/damage.js';
import { batsThrow } from '../../enemies/brace.js';
import { damageBoss } from '../../boss/boss.js';
import { hooks } from '../../net/run.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { roomShove } from '../../world/loose.js';
import { LOOSE } from '../../data/room-react.js';
import { castGesture } from '../jedi/force.js';

/* ---------------- HELD BREATH ---------------- */
const GOLD = 0xffd98a;
export const breathing = () => player.barrierT > 0 && abil('barrier').taught === 'breath';
// how full it is, 0..1 (the bubble's colour: player/update.js)
export const breathFull = () => clamp((player.breath || 0) / abil('barrier').full, 0, 1);
// a blow soaked, or a bolt swallowed (`at`: where), kept
export function breathIn(n, at){
  if (!breathing() || !(n > 0)) return false;
  const was = breathFull();
  player.breath = (player.breath || 0) + n;
  if (at){
    const pp = playerPos();
    sparks(at, GOLD, 5, 9, { dir: V3(pp.x - at.x, pp.y + 1.3 - at.y, pp.z - at.z).normalize(), cone: 0.3, life: 0.2, grav: 0, stretch: 3, size: 0.4 });
    sfx(300 + 500 * breathFull(), 0.12, 'sine', 0.04, 500 + 700 * breathFull());
  }
  if (was < 1 && breathFull() >= 1){ floater(playerPos(), 'FULL', '#ffd98a', 'key'); sfx(880, 0.2, 'sine', 0.05, 1320); }
  return true;
}
// let it go: as the bubble drops, or the power's key pressed again
export function breathOut(){
  const A = abil('barrier'), B = A.blast, k = breathFull(), pp = playerPos();
  player.breath = 0; player.barrierT = 0;
  if (!(player.atkT > 0)) castGesture('letgo', 0.46);   // thrown open as it goes (mid-swing, the blade keeps his hands)
  if (!B) return;
  const R = B.near + (B.far - B.near) * k, dmg = B.dmg * k * forcePower() * (player.up.dmg || 1), knock = (B.knock + B.rise * k) * forcePower();
  if (hooks.power) hooks.power('repulse', GOLD, R);
  spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), GOLD, R + 1, 0.4, 0.5 + 0.4 * k);
  if (k > 0.3) spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), 0xffffff, R + 3, 0.6, 0.4);
  inkSprite({ pos: V3(pp.x, pp.y + 1.3, pp.z), shape: 'star', points: 10, sharp: 0.18, color: GOLD, size: [0.8, 1.4 + 3 * k], life: 0.18, steps: 2, coreW: 0.4 });
  dustRing(pp, R * 0.8); gust(pp, R, 14 + 12 * k, 0.4);
  roomShove(pp, null, R, -1, LOOSE.push);
  G.shake = Math.max(G.shake, 0.3 + 0.8 * k); G.hitstop = Math.max(G.hitstop, 0.1 * k);
  if (k > 0.3) S.repulse(null, k > 0.9); else S.push();
  let n = 0;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    TMP.subVectors(e.group.position, pp);
    if (Math.abs(TMP.y) > R * 0.7 || !inReach(e, pp, R)) continue;
    const kd = TMP.setY(0).normalize().clone();
    damageEnemy(e, Math.max(1, dmg), kd, knock, false, false, { slide: true, power: 'repulse' }); flinchEnemy(e, kd, 0.8);
    n++;
  }
  if (shared.boss && shared.boss.hp > 0 && dmg > 0 && shared.boss.group.position.distanceTo(pp) < R) damageBoss(dmg);
  tutEvent('breath', { n, k });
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
export function spearFx(dir, range, color, hands, hero){
  if (Math.abs(dir.y) < 0.4) dir.setY(0).normalize();   // (level at whoever stands on the floor, aimed a little over their heads or not)
  castFrom(hands || castHands(), 0.04, pts => {
    for (const at of pts){
      // the shaft of it: rings standing in the air down its whole length, the far ones last to go
      for (let i = 1; i <= 7; i++){ const d = 1 + Math.min(range, 16) * i / 7; inkSprite({ pos: V3(at.x + dir.x * d, at.y + dir.y * d, at.z + dir.z * d), normal: dir, shape: 'ring', inner: 0.72, color, size: [0.5, 1.15 - i * 0.05], life: 0.16 + i * 0.035, op: 0.85, coreW: 0.25, inkW: 0.18 }); }
      for (let i = 0; i < 4; i++) inkSprite({ pos: V3(at.x + dir.x * (0.6 + i * 0.5), at.y + dir.y * (0.6 + i * 0.5), at.z + dir.z * (0.6 + i * 0.5)), normal: dir, shape: 'ring', inner: 0.6, color, size: [0.9 - i * 0.12, 0.35], life: 0.26, delay: i * 0.018,
        op: 0.9, coreW: 0.2, inkW: 0.2, vel: dir.clone().multiplyScalar(range * 3.4) });
      sparks(at, 0xffffff, 10, range * 4.4, { dir, cone: 0.02, life: 0.24, grav: 0, stretch: 11, size: 0.6 });
      sparks(at, color, 16, range * 3.8, { dir, cone: 0.045, life: 0.28, grav: 0, stretch: 9, size: 0.55 });
      inkSprite({ pos: at, shape: 'star', points: 4, sharp: 0.1, color, size: [0.3, 1.3], life: 0.13, steps: 2, coreW: 0.45 });
    }
  }, hero);
}
// every so often, the bubble's gathered light (player/update.js)
export function breathMotes(dt){
  if (Math.random() < dt * 14 * breathFull()){ const pp = playerPos(); motes(V3(pp.x, pp.y + 0.4, pp.z), GOLD, 1, 0.8); }
}
