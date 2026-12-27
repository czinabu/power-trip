// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// OSSIK VANE, COME BACK (data/returns.js iron-road; the engine: game/returns.js). He flew the dropship in either way. If you went back
// for his daughter he puts it down in the middle of the road for you, guns going, and patches up whoever gets to him. If his name is
// on the clan's list he comes over once, low, puts everything he has on the convoy's rear guard, and is hit for it.
//
// The ship is every screen's own, and so are its shots; what they do is the host's.

import { G, player, enemies } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { V3, clamp, rand } from '../../utils.js';
import { playerPos, maxHp } from '../../player/helpers.js';
import { allies } from '../../allies/squad.js';
import { damageEnemy } from '../../enemies/damage.js';
import { explosion, puff, groundRing } from '../../fx/ink.js';
import { burst } from '../../fx/particles.js';
import { floater } from '../../fx/floaters.js';
import { S as SFX } from '../../audio/sfx.js';
import { engine } from '../../audio/sky.js';
import { dispose } from '../twists/kit.js';
import { shipMesh } from '../twists/gunship.js';
import { nearHero } from '../objectives.js';
import { castBody, stepBody, dropBody } from '../bodies.js';
import { flyIn, rampState, rampFoot, clearRamp } from '../ramp.js';
import { commsSpeaker } from '../story.js';
import { beamGun } from './beam.js';

export const LIFT = {
  call: false,      // (he says it when he comes: the ship isn't there from the start)
  begin(A){ A.st = 'wait'; A.gun = beamGun(A.W.gun, 0xffc27a); },
  step(A, dt, host){
    const W = A.W; A.gun.step(dt);
    if (A.st === 'wait'){
      if (!host) return; if (A.past) return false;
      const [x, z] = W.at, h = nearHero(x, z).pos; if (Math.hypot(h.x - x, h.z - z) < W.near) come(A); return;
    }
    const R = rampState(); if (R.st !== 'visit' || !R.S){ if (A.st === 'down' && A.F){ dropBody(A.F); A.F = null; } if (!R.S && R.st !== 'visit') return false; return; }
    const foot = rampFoot(), [x, z] = W.at, up = V3(x, R.S.group.position.y + 3.2, z);
    if (R.S.group.position.y < 9){ const e = A.gun.aim(up); A.gun.fire(dt, up, e, host); }
    if (!R.down) return;
    if (A.st !== 'down'){ A.st = 'down'; A.t0 = 0; A.F = castBody(W.who, x, foot.z - 1.2, 0); A.close(); }
    A.t0 += dt; const F = A.F, k = clamp(A.t0 / 1.1, 0, 1), me = playerPos(), p = F && F.g.position;
    if (F){ F.walking = k < 1; if (k < 1){ p.z = foot.z - 1.2 + 2.1 * k; F.g.rotation.y = 0; } stepBody(F, dt, { look: k < 1 ? null : me, talk: commsSpeaker() === W.who }); }
    // whoever gets to him
    const heal = (hp, most) => Math.min(most, hp + W.heal / 2.4 * dt);
    if (k >= 1 && Math.hypot(me.x - x, me.z - foot.z) < W.r && G.mode === 'play'){
      const was = player.hp; player.hp = heal(player.hp, maxHp()); A.got = (A.got || 0) + player.hp - was;
      if (player.hp > was && Math.random() < dt * 14) burst(V3(me.x + rand(-0.4, 0.4), me.y + rand(0.6, 1.8), me.z + rand(-0.4, 0.4)), 0x7bffae, 1, 1, 2, 0.6);
      if (A.got > 1 && !A.told){ A.told = true; floater(V3(me.x, me.y + 2.2, me.z), 'PATCHED UP', '#7bffae'); SFX.reward && SFX.reward(0); }
    }
    if (host) for (const a of allies) if (!a.net && a.state !== 'down' && Math.hypot(a.group.position.x - x, a.group.position.z - foot.z) < W.r) a.hp = heal(a.hp, a.maxHp);
  },
  snap: (A) => A.st === 'wait' ? 0 : 1,
  sync(A, w){ if (w && A.st === 'wait') come(A); },
  end(A){ A.gun.end(); dropBody(A.F); if (rampState().st === 'visit') clearRamp(); },
};
function come(A){ A.st = 'in'; flyIn(A.W.at, A.W.stay, A.W.look); A.say(A.W.call, { front: true }); }

/* ---------- one pass ---------- */
export const PASS = {
  call: false,
  begin(A){
    const W = A.W, [[x0, z0], [x1, z1]] = W.line, len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    A.L = { x0, z0, dx, dz, len, yaw: Math.atan2(dx, dz), at: (W.over[0] - x0) * dx + (W.over[1] - z0) * dz }; A.k = -1; A.bombs = 0; A.hurt = false;
  },
  step(A, dt, host){
    const W = A.W, L = A.L;
    if (A.k < 0){ if (!host) return; if (A.past) return false; const h = nearHero(...W.over).pos; if (Math.hypot(h.x - W.over[0], h.z - W.over[1]) < W.near && enemies.filter(e => !e.dead && Math.hypot(e.group.position.x - W.over[0], e.group.position.z - W.over[1]) < 14).length >= (A.API.frac() < W.late ? W.few : 1)) fly(A); return; }
    A.k += dt; const d = A.k * W.spd, m = A.m, down = clamp(1 - Math.abs(d - L.at) / 46, 0, 1), after = Math.max(0, d - L.at - 10);
    if (d > L.len) return false;
    m.position.set(L.x0 + L.dx * d, W.high + (1 - down) * 14 - Math.min(5, after * 0.1) + Math.sin(A.k * 9) * (A.hurt ? 0.25 : 0), L.z0 + L.dz * d);
    m.rotation.set(0.1 * down, L.yaw, A.hurt ? 0.22 + Math.sin(A.k * 7) * 0.1 : Math.sin(A.k * 2) * 0.06);
    // what he drops, walking up the road under him
    while (A.bombs < W.bombs && d > L.at + (A.bombs - (W.bombs - 1) / 2) * W.walk){ const s = L.at + (A.bombs - (W.bombs - 1) / 2) * W.walk, i = A.bombs++; bomb(W, L.x0 + L.dx * s + (i % 2 ? 1.5 : -1.5) * L.dz, L.z0 + L.dz * s - (i % 2 ? 1.5 : -1.5) * L.dx, host, i); }
    if (!A.hurt && d > L.at + W.bombs * W.walk / 2 + 5){ A.hurt = true; const p = m.position; explosion(V3(p.x, p.y, p.z), 3, true); SFX.boom(V3(p.x, p.y, p.z), 0.9); G.shake = Math.max(G.shake, 0.5); A.close(); }
    if (A.hurt && Math.random() < dt * 34){ const p = m.position; puff(V3(p.x - L.dx * 5, p.y + rand(-0.4, 0.8), p.z - L.dz * 5), 0x2a2628, rand(1.6, 2.8), 1.5, V3(rand(-1, 1), 1.6, rand(-1, 1))); if (Math.random() < 0.4) burst(V3(p.x, p.y, p.z), 0xff8a3a, 2, 4, 1, 0.8); }
  },
  snap: (A) => A.k < 0 ? 0 : 1,
  sync(A, w){ if (w && A.k < 0) fly(A); },
  end(A){ if (A.m){ scene.remove(A.m); dispose(A.m); A.m = null; } },
};
function fly(A){ A.k = 0; A.m = shipMesh(A.W.look); A.m.scale.setScalar(1.15); scene.add(engine(A.m, 'gunship', { size: 1.2, bus: 'sfx' })); A.say(A.W.call, { front: true }); }
function bomb(W, x, z, host, i){
  const p = V3(x, 0.3, z); explosion(p, 3.2, i % 2 === 0); groundRing(p, 0xffb060, W.r, 0.4, 0.7); SFX.boom(p, 0.45); G.shake = Math.max(G.shake, 0.45);
  if (host) for (const e of [...enemies]){ const g = e.group.position; if (!e.dead && !e.converted && !e.rails && Math.hypot(g.x - x, g.z - z) < W.r) damageEnemy(e, W.dmg, V3(g.x - x, 0, g.z - z).normalize(), 12, false, false, { launch: true }); }
}
