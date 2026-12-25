// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IRON MAGISTRATE, THE WHOLE FIGHT — his moves and his look (boss/magistrate.js), and:
//   the turns   on his knee, in a short staged shot (boss/turn-shot.js): into II he throws his shield down and lights the flame on his
//               arm, into III his armour splits and the furnace in it shows
//   the end     he burns his own throne room and takes to the air, and you haul him down out of it (boss/magistrate-sky.js)

import { MAGISTRATE as DEF } from '../data/bosses.js';
import { registerFinale } from './finale.js';
import { MAGISTRATE_MOVES, MAGISTRATE_LOOK as BASE, cracks, castShield, spearArm, above } from './magistrate.js';
import { offArmOut, armRest } from './free-arm.js';
import { handAt } from './vexis.js';
import { turnShot, turnShotPose, turnShotFrame, turnShotDrop, turnShotNet } from './turn-shot.js';
import { burnSky, skyArmour, skyHigh, skyFrame, skyDrop, skyNet, skyState, skyArrive, skyBeaten, skyFall } from './magistrate-sky.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { V3, clamp } from '../utils.js';
import { S } from '../audio/sfx.js';

const B = DEF.beat;
const up = (t, a, b) => clamp((t - a) / (b - a), 0, 1) * (t < B.kneel ? 1 : 0);
// (on the butt of his spear, stood up beside him: held out it would lie across the hero in the picture)
const planted = (e, dt) => spearArm(e, 0.6, dt, 20);
const TURNS = {
  2: {
    cut: 0.4, kind: 'vessel',
    acts: [
      [0.75, (e) => { castShield(e); S.windup(e.group.position, true); }],
      [1.2, (e) => { const p = e.group.position; S.rocket(p); burst(handAt(e), DEF.flameColor, 30, 9, 5, 1); spawnGroundShock(V3(p.x, p.y + 0.1, p.z), DEF.flameColor, 5, 0.5, 0.9); }],
    ],
    // the fist that held the shield comes up, and the fire with it
    pose(e, t, dt){
      planted(e, dt);
      const k = up(t, 0.8, 1.1), lit = up(t, 1.2, 1.3);
      if (k > 0) offArmOut(e, 0.6 * k, 0.9 * k, dt, 12);
      if (lit > 0) for (let i = 0; i < 2; i++) burst(handAt(e), Math.random() < 0.5 ? 0xffd24a : DEF.flameColor, 1, 4, 5, 0.8);
    },
  },
  3: {
    cut: 0.4, kind: 'vessel',
    acts: [
      [0.75, (e) => { S.windup(e.group.position, true); }],
      [1.2, (e) => { const p = e.group.position; S.boom(p, 0.7); burst(above(e, 1.6), 0xff6a1a, 34, 10, 5, 1); burst(above(e, 1.6), 0x4a4a4a, 14, 7, 6, 1.2); spawnGroundShock(V3(p.x, p.y + 0.1, p.z), 0xff6a1a, 6, 0.5, 0.9); }],
    ],
    // held in, then it splits: his free arm goes up and the light comes out of him
    pose(e, t, dt){
      const held = up(t, 0.45, 0.8), out = up(t, 1.15, 1.3);
      planted(e, dt); if (held > 0) offArmOut(e, 0.1 + 0.4 * out, out, dt, 14);
      e.group.rotation.x += 0.18 * held * (1 - out) - 0.3 * out; cracks(e, out ? 1 : 0.4 * held);
    },
  },
};
const look = {
  ...BASE,
  beatStart(e, M){ BASE.beatStart(e, M); turnShot(e, M.next, true, TURNS, B); },
  beatPose(e, M, t){ BASE.beatPose(e, M, t); turnShotPose(e); },
  // (up in the air it is his jets that are hit, not his armour: any shot tells there)
  damage(e, dmg, tick, opts, dir){ if (skyHigh(e)) return skyArmour(e, dmg); dmg = BASE.damage(e, dmg, tick, opts, dir); return dmg === null ? null : skyArmour(e, dmg); },
  frame(e, dt){ armRest(e, dt); BASE.frame(e, dt); turnShotFrame(e, dt); skyFrame(e, dt); },
  defeatStart(e, M){ turnShotDrop(); BASE.defeatStart(e, M); skyBeaten(e); },
  teardown(){ turnShotDrop(); skyDrop(); BASE.teardown(); },
  fall: skyFall, state: skyState, arrive: skyArrive,
  // co-op: a partner's screen
  netFx(m, e){ BASE.netFx(m, e); turnShotNet(m, e, TURNS, B); skyNet(m, e); },
  guestFrame(e, dt){ armRest(e, dt); BASE.guestFrame(e, dt); turnShotFrame(e, dt); skyFrame(e, dt); },
};
registerFinale(DEF, { burnSky, ...MAGISTRATE_MOVES }, look);
