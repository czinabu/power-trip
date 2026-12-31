// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE GADGET SETS UP THE NEXT (data/mando.js pairing, opening, pay): the Mandalorian's combinations, and what they pay.
//   a burning foe yanked in lights whoever it is dragged past   (gadgets.js updateGrapple)
//   a detonator shot out of the air blows early, and bigger      (gadgets.js updateDetos)
//   a foe the rocket throws into a wall is open to a takedown    (updatePairings)
//   a heavy blow into a boss's wind-up cuts it short             (tryOpening; the rules are boss/finale.js breakMove)

import { G, enemies, bolts, player } from '../../state.js';
import { MANDO } from '../../data/mando.js';
import { V3, rand } from '../../utils.js';
import { hooks } from '../../net/run.js';
import { damageEnemy, staggerEnemy } from '../../enemies/damage.js';
import { burning, setAlight } from '../../enemies/burning.js';
import { collideSolids, clampToArena } from '../../world/collision.js';
import { underfoot } from '../../enemies/footing.js';
import { floater } from '../../fx/floaters.js';
import { inkSprite, dustRing } from '../../fx/ink.js';
import { sfx, S } from '../../audio/sfx.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { addFlow } from '../gunner-flow.js';
import { playerPos } from '../helpers.js';

const P = MANDO.pairing;
function paired(label, at){
  floater(V3(at.x, at.y + 2.4, at.z), label, '#ffb84a', 'key');
  inkSprite({ pos: V3(at.x, at.y + 1.2, at.z), shape: 'star', points: 8, sharp: 0.18, color: 0xffc46a, size: [0.7, 2.1], life: 0.16, steps: 2, coreW: 0.4, rot: rand(0, Math.PI) });
  sfx(520, 0.1, 'triangle', 0.06, 1040);
  addFlow('combo'); tutEvent('pairing');
}

/* ---------- a boss's move, cut short. k: 'rocket' | 'deto' | 'dark' | 'missile' ---------- */
export function tryOpening(e, k){
  if (e.fin){ if (hooks.breakMove && hooks.breakMove(e, k)) addFlow('opening'); return; }
  if (!e.finId || !e.net || G.gt < (e.brokeAsk ?? -99) + MANDO.opening.again) return;   // a co-op guest: the host's boss decides
  if (e.state !== 'windup' && e.state !== 'sig') return;
  e.brokeAsk = G.gt;
  if (hooks.gbreak) hooks.gbreak(e, k);
  addFlow('opening');
}

/* ---------- FIRE LINE: a burning foe on the line lights the ones it's dragged past ---------- */
export function dragFire(e){
  if (!burning(e)) return;
  const p = e.group.position;
  for (const o of enemies){
    if (o === e || o.dead || o.converted || o.state === 'spawn' || burning(o)) continue;
    const q = o.group.position;
    if (Math.hypot(q.x - p.x, q.z - p.z) > P.spread || Math.abs(q.y - p.y) > 2.5) continue;
    setAlight(o, MANDO.flame.burn, MANDO.flame.panic);
    if (!(e.fireLineT > G.gt)){ e.fireLineT = G.gt + 1.5; paired('FIRE LINE', q); }
  }
}

/* ---------- AIRBURST: one of his bolts meets the detonator in the air (or before it settles) ---------- */
export function shotOut(g, dt){
  const m = g.mesh.position;
  if (m.distanceTo(playerPos()) < P.clear) return false;   // (never right in his own face)
  for (const b of bolts){
    if (!b.playerShot || !b.friendly || b.ghost || b.life <= 0) continue;
    const q = b.mesh.position, back = Math.min(b.speed * dt * 1.5, b.speed * 0.05);   // (this frame's flight, a little more)
    const dx = m.x - q.x, dy = m.y - q.y, dz = m.z - q.z;
    const t = Math.max(-back, Math.min(b.speed * dt, dx * b.dir.x + dy * b.dir.y + dz * b.dir.z));
    if (Math.hypot(dx - b.dir.x * t, dy - b.dir.y * t, dz - b.dir.z * t) > P.shot) continue;
    b.life = 0;
    paired('AIRBURST', V3(m.x, m.y - 1, m.z));
    return true;
  }
  return false;
}

/* ---------- WALL SLAM: the rocket's blast throws a foe into something solid ---------- */
const thrown = [];
export function watchThrow(e, dir){ if (!e.dead && !e.t.heavy && !e.t.fly && !e.fin && !e.finId) thrown.push({ e, x: dir.x, z: dir.z, until: G.gt + 0.7, from: G.gt + 0.04 }); }
export function updatePairings(){
  for (let i = thrown.length - 1; i >= 0; i--){
    const w = thrown[i], e = w.e;
    if (e.dead || e.converted || G.gt > w.until || !enemies.includes(e)){ thrown.splice(i, 1); continue; }
    if (G.gt < w.from || e.state !== 'knockdown') continue;
    // a spot just ahead of the body: pushed back out of it, there's a wall there
    const p = e.group.position, q = V3(p.x + w.x * 0.8, p.y, p.z + w.z * 0.8), x = q.x, z = q.z;
    collideSolids(q, 0.35, false); clampToArena(q, null);
    if (Math.hypot(q.x - x, q.z - z) < 0.12) continue;
    thrown.splice(i, 1);
    const at = p.clone();
    damageEnemy(e, P.wallDmg * (player.up.dmg || 1) * (player.up.rocketDmg || 1), V3(-w.x, 0, -w.z), 0, false, false, { launch: false });
    S.heavy(at); dustRing(at, 1.4); G.shake = Math.max(G.shake, 0.45);
    if (!e.dead){
      e.vel.set(0, 0, 0); e.group.position.y = underfoot(e); e.group.rotation.x = e.group.rotation.z = 0;
      staggerEnemy(e, w.x, w.z, 'WALL SLAM');
      e.st = P.wall; e.stumble = 0;
      e.group.rotation.y = Math.atan2(-w.x, -w.z);   // his back to it
    }
    paired('WALL SLAM', at);
  }
}
