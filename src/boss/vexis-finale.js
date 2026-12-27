// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH VEXIS, THE WHOLE FIGHT — his moves and his look (boss/vexis.js, lent to Darth Kharel too), and what only his fight has:
//   phase II    his lightning brings the pillars down, and the fallen stone is cover (boss/vexis-room.js)
//   phase III   he puts out the lights: two blades in the dark, until his lightning shows him (boss/vexis-dark.js)
//   the turns   each of those done in front of you, in a short staged shot, while he is on his knee (boss/vexis-turns.js)
//   a friend    in the Jedi's story somebody comes out of that dark and leaves him open for you (game/friend-opens.js)
//   the end     one last storm from both hands, that you catch on your blade and walk back into him (boss/vexis-storm.js)

import { VEXIS } from '../data/bosses.js';
import { registerFinale } from './finale.js';
import { VEXIS_MOVES, VEXIS_LOOK as BASE } from './vexis.js';
import { pour, stopAt, clearSpot, roomFresh, roomFrame, roomBeaten, roomDrop, roomNet, roomState, roomRestore } from './vexis-room.js';
import { darkStart, darkDrop, darkK, darkFrame } from './vexis-dark.js';
import { turnStart, turnFrame, turnPose, turnDrop, turnNet } from './vexis-turns.js';
import { lastStorm, stormFrame, stormArmour, stormPush, stormBeaten, stormDrop, stormNet } from './vexis-storm.js';
import { bladeFrame } from './vexis-blade.js';
import { friendMove, friendFrame, friendDrop } from '../game/friend-opens.js';

const every = (e, dt, host, up) => { roomFrame(e, dt, host); turnFrame(e, dt); stormFrame(e, dt); bladeFrame(e, dt); darkFrame(e, dt, up); };
export const VEXIS_FIGHT_LOOK = {
  ...BASE,
  room: { pour, stopAt, clearSpot },
  spawn(){ roomFresh(); friendDrop(); },
  friend: friendMove,   // (who the Jedi's story has left you with: game/friend-opens.js)
  phase(e, p){ if (p >= 3) darkStart(); else darkDrop(); },
  darkK,
  beatStart(e, M){ BASE.beatStart(e, M); turnStart(e, M.next, true); },
  beatPose(e, M, t){ BASE.beatPose(e, M, t); turnPose(e); },
  damage: (e, dmg) => stormArmour(dmg), push: stormPush,
  frame(e, dt){ BASE.frame(e, dt); every(e, dt, true, !e.fin.over); friendFrame(e, dt); },
  defeatStart(e, M){ turnDrop(); friendDrop(); stormBeaten(); BASE.defeatStart(e, M); roomBeaten(); },
  teardown(){ BASE.teardown(); turnDrop(); friendDrop(); stormDrop(); roomDrop(); darkDrop(); },
  // co-op: a partner's screen
  netFx(m, e){ BASE.netFx(m, e); roomNet(m); turnNet(m, e); stormNet(m, e); },
  guestFrame(e, dt){ BASE.guestFrame.call(this, e, dt); every(e, dt, false, !e.beaten); },
  state: roomState, arrive: roomRestore,
};
registerFinale(VEXIS, { lastStorm, ...VEXIS_MOVES }, VEXIS_FIGHT_LOOK);
