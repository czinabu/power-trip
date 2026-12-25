// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MARSHAL, THE WHOLE FIGHT — his moves and his look (boss/marshal.js), and:
//   the turns   on his knee, in a short staged shot (boss/turn-shot.js): into II the signal rig comes alive on his arm, into III he
//               lets the pistols go and draws the baton
//   the end     his last order: it turns your whole squad on you, and you win them back (boss/marshal-order.js)

import { MARSHAL_BOSS as DEF } from '../data/bosses.js';
import { registerFinale } from './finale.js';
import { MARSHAL_MOVES, MARSHAL_LOOK as BASE, dropGuns, signalGlow, rightArm } from './marshal.js';
import { offArmOut } from './free-arm.js';
import { handAt } from './vexis.js';
import { turnShot, turnShotPose, turnShotFrame, turnShotDrop, turnShotNet } from './turn-shot.js';
import { lastOrder, orderArmour, orderFrame, orderDrop, orderNet, theirFall } from './marshal-order.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { V3 } from '../utils.js';
import { S } from '../audio/sfx.js';

const B = DEF.beat;
const TURNS = {
  2: {
    cut: 0.4,
    acts: [
      [0.9, (e) => { const p = e.group.position; burst(handAt(e), DEF.signalColor, 26, 7, 4, 0.8); S.windup(p, true); }],
      [1.5, (e) => { const p = e.group.position; spawnGroundShock(V3(p.x, p.y + 0.1, p.z), DEF.signalColor, 5, 0.5, 0.9); S.zap(p); }],
    ],
    // the wrist comes up before his face, and the light with it
    pose(e, t, dt){
      const k = Math.min(1, Math.max(0, (t - 0.6) / 0.5)) * (t < B.kneel ? 1 : 0);
      if (k > 0){ offArmOut(e, 0.75 * k, 0.55 * k, dt, 9); if (Math.random() < dt * 30) burst(handAt(e), DEF.signalColor, 1, 3, 2, 0.5); }
      signalGlow(e, t < 0.9 ? 0.2 + 0.2 * k : 1);
    },
  },
  3: {
    cut: 0.4,
    acts: [[1.05, dropGuns]],
    pose(e, t, dt){ if (t > 1.1 && t < B.kneel) rightArm(e, -1.5, dt, 9); },
  },
};
const look = {
  ...BASE,
  beatStart(e, M){ BASE.beatStart(e, M); turnShot(e, M.next, true, TURNS, B); },
  beatPose(e, M, t){ BASE.beatPose(e, M, t); turnShotPose(e); },
  damage(e, dmg, tick, opts, dir){ dmg = BASE.damage(e, dmg, tick, opts, dir); return dmg === null ? null : orderArmour(dmg); },
  frame(e, dt){ BASE.frame(e, dt); turnShotFrame(e, dt); orderFrame(e, dt); },
  defeatStart(e, M){ turnShotDrop(); orderDrop(); BASE.defeatStart(e, M); },
  teardown(){ turnShotDrop(); orderDrop(); BASE.teardown(); },
  fall: theirFall,
  // co-op: a partner's screen
  netFx(m, e){ BASE.netFx(m, e); turnShotNet(m, e, TURNS, B); orderNet(m, e); },
  guestFrame(e, dt){ BASE.guestFrame(e, dt); turnShotFrame(e, dt); orderFrame(e, dt); },
};
registerFinale(DEF, { lastOrder, ...MARSHAL_MOVES }, look);
