// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH KHAREL, THE WHOLE FIGHT — his moves and his look (boss/kharel.js), and:
//   the turns   on his knee, in a short staged shot (boss/turn-shot.js): into II he puts his hand to the floor and his wards wake under
//               it, into III the vessel cracks and what is in it looks out
//   the end     he opens the gate, and you break the chains that hold him to this side of it (boss/kharel-gate.js)

import { KHAREL as DEF } from '../data/boss-kharel.js';
import { registerFinale } from './finale.js';
import { KHAREL_MOVES, KHAREL_LOOK as BASE } from './kharel.js';
import { offArmOut, swordArm, handAt } from './vexis.js';
import { turnShot, turnShotPose, turnShotFrame, turnShotDrop, turnShotNet } from './turn-shot.js';
import { openGate, gateArmour, gateFrame, gateDrop, gateNet, gatePush, gateTakes, gateState, gateArrive, gateBeaten, itsFall } from './kharel-gate.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { V3, clamp, rand } from '../utils.js';
import { S } from '../audio/sfx.js';

const B = DEF.beat, VIOLET = 0xb46bff;
const up = (t, a, b) => clamp((t - a) / (b - a), 0, 1) * (t < B.kneel ? 1 : 0);
const TURNS = {
  2: {
    cut: 0.4, kind: 'vessel',
    acts: [
      [1.0, (e) => { const p = e.group.position; S.windup(p, true); }],
      [1.35, (e) => { const p = e.group.position; S.zap(p); S.slam(p); for (const r of [2.5, 5, 9]) spawnGroundShock(V3(p.x, p.y + 0.1, p.z), VIOLET, r, 0.35 + r * 0.06, 0.9); burst(V3(p.x, p.y + 0.3, p.z), VIOLET, 30, 9, 4, 0.9); }],
    ],
    // his hand up, and down onto the floor
    pose(e, t, dt){
      const lift = up(t, 0.55, 1.05), down = up(t, 1.2, 1.35);
      if (lift > 0){ offArmOut(e, 0.7 * lift, 1.1 * lift * (1 - down) - 0.75 * down, dt, 14); swordArm(e, 0.3, dt); }
      if (lift > 0 && Math.random() < dt * 40) burst(handAt(e), VIOLET, 1, 3, 2, 0.5);
      e.group.rotation.x += 0.18 * down;
    },
  },
  3: {
    cut: 0.4, kind: 'vessel',
    acts: [
      [0.8, (e) => { S.windup(e.group.position, true); }],
      [1.2, (e) => { const p = e.group.position, y = p.y + 1.6 * e.group.scale.y; burst(V3(p.x, y, p.z), 0xe8d8ff, 34, 11, 5, 1); burst(V3(p.x, y, p.z), 0xa4a8b4, 16, 7, 6, 1); spawnGroundShock(V3(p.x, p.y + 0.1, p.z), VIOLET, 6, 0.5, 0.9); S.stun(p); S.roar(p); }],
    ],
    // bent over it, then thrown open by it: arms wide, head back, the light coming out of him
    pose(e, t, dt){
      const held = up(t, 0.5, 0.9), out = up(t, 1.15, 1.3), g = e.group;
      if (held > 0){ offArmOut(e, 0.15 + 0.4 * out, 0.1 + 1.0 * out, dt, 14); swordArm(e, 0.4 - 1.1 * out, dt, 14); }
      g.rotation.x += 0.2 * held * (1 - out) - 0.38 * out;
      if (held > 0 && Math.random() < dt * (16 + 50 * out)) burst(V3(g.position.x + rand(-0.4, 0.4), g.position.y + rand(1, 2.1) * g.scale.y, g.position.z + rand(-0.4, 0.4)), out ? 0xe8d8ff : VIOLET, 1, 4, 2, 0.6);
    },
  },
};
const look = {
  ...BASE,
  beatStart(e, M){ if (BASE.beatStart) BASE.beatStart(e, M); turnShot(e, M.next, true, TURNS, B); },
  beatPose(e, M, t){ if (BASE.beatPose) BASE.beatPose(e, M, t); turnShotPose(e); },
  damage(e, dmg, tick, opts, dir){ dmg = BASE.damage(e, dmg, tick, opts, dir); return dmg === null ? null : gateArmour(dmg); },
  push: (f) => gatePush(f),
  frame(e, dt){ BASE.frame(e, dt); turnShotFrame(e, dt); gateFrame(e, dt); },
  defeatStart(e, M){ turnShotDrop(); if (BASE.defeatStart) BASE.defeatStart(e, M); gateBeaten(e); },
  defeatPose(e, L, a){ if (BASE.defeatPose) BASE.defeatPose(e, L, a); gateTakes(e, L); },
  teardown(){ turnShotDrop(); gateDrop(); BASE.teardown(); },
  fall: itsFall,
  state: gateState, arrive: gateArrive,
  // co-op: a partner's screen
  netFx(m, e){ BASE.netFx(m, e); turnShotNet(m, e, TURNS, B); gateNet(m, e); },
  guestFrame(e, dt){ BASE.guestFrame(e, dt); turnShotFrame(e, dt); gateFrame(e, dt); },
};
registerFinale(DEF, { openGate, ...KHAREL_MOVES }, look);
