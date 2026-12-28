// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOE'S SHOT, from its muzzle at what it is after (enemies/ai.js, and the sides' own ways of firing: enemies/ways/).

import { CFG } from '../data/config.js';
import { V3, rand } from '../utils.js';
import { mutOn } from '../data/ngplus.js';
import { enemyDmgScale } from '../game/survival.js';
import { fireBolt } from './bolts.js';
import { heroAimH } from './coverfight.js';
import { wideAim, roomOf } from './bubble.js';
import { BUBBLE, ROOM } from '../data/duel-bubble.js';
import { over } from './line.js';

const WIDE = V3(0, 0, 0);
// a ranged foe lets fly at its target's TORSO including height — so a foe on a ledge gets shot AT, and bolts arc up to
// reach you (rather than skimming the ground and hitting you on top by accident). spread jitters a burst's later shots.
// wide: a shot at a hero in a duel (enemies/bubble.js), which mostly tears past them · mul: × its damage
export function fireAt(e, tgtPos, spread, wide, mul = 1){
  const g = e.group, t = e.t;
  const muzzle = V3(g.position.x, g.position.y + 1.5 - 0.4 * (e.kneelOne || 0) + over(e), g.position.z);   // (one firing from a knee: enemies/ways/. Over the wall in front of him: enemies/line.js)
  if (wide) tgtPos = wideAim(muzzle, tgtPos, WIDE, roomOf(e.hero) ? ROOM.miss : BUBBLE.miss);
  const aimH = e.hero && tgtPos === e.hero.pos ? heroAimH(e.hero) : 1.4;   // (the ARC trooper ducked behind low cover: what shows of him, enemies/coverfight.js)
  const aimDir = V3(tgtPos.x, tgtPos.y + aimH, tgtPos.z).sub(muzzle).normalize();
  if (spread){ aimDir.x += rand(-spread, spread); aimDir.y += rand(-spread, spread) * 0.5; aimDir.z += rand(-spread, spread); aimDir.normalize(); }
  e.kick = 1;   // the shoulders take the recoil (enemies/upper.js)
  fireBolt(muzzle, aimDir, t.boltSpeed * (mutOn('marksmen') ? 1.4 : 1), (e.converted ? t.dmg * CFG.convertDmgMult : t.dmg) * mul * enemyDmgScale(), e.converted, false, e);
}
