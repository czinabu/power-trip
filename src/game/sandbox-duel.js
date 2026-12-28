// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NAMED DUELLISTS IN THE SANDBOX (data/sandbox-duellists.js): the story's Inquisitors, called in from the panel or placed in
// the battle simulator. They fight as they do in their mission, sharpening near the end, but never break off and run.

import { S } from '../audio/sfx.js';
import { G, enemies, heroKey } from '../state.js';
import { V3 } from '../utils.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { SANDBOX_DUELLISTS, duelEntry } from '../data/sandbox-duellists.js';
import { TAUNTS } from '../data/duel-taunts.js';
import { shownName } from '../data/named-looks.js';
import { showBanner } from '../ui/banners.js';
import { makeNamed, enrageNamed } from './named-foe.js';

// quiet: no entrance (a battle being set up, or the second and third of a group)
export function spawnDuellist(id, x, z, quiet){
  const d = SANDBOX_DUELLISTS[id], o = { ...duelEntry(id) };
  // the panel's FORM and RANK picks count for them too; a picked rank brings that rank's own guard and tricks
  if (G.sbFoeForm) o.form = G.sbFoeForm;
  if (G.sbFoeRank){ o.rank = G.sbFoeRank; delete o.duel; delete o.rageDuel; }
  const e = makeNamed(o, d.mission, (opts) => { spawnEnemy(o.foe, V3(x, 0, z), opts); return enemies[enemies.length - 1]; }, { quiet, line: d.line, kicker: 'INQUISITOR' });
  e.sbId = id; e.sbDuel = o;
  return e;
}
// each frame: the last part of each one's duel
export function updateDuellists(){
  for (const e of enemies){
    const o = e.sbDuel;
    if (!o || !o.rage || e.sbRaged || e.dead || e.dummy || e.hp > e.maxHp * o.rage) continue;
    e.sbRaged = true;
    enrageNamed(e, o);
    const L = TAUNTS[SANDBOX_DUELLISTS[e.sbId].mission] || TAUNTS[o.name], t = Array.isArray(L) ? L : L && heroKey(L);
    showBanner(shownName(o.name), t ? '\u201c' + t[(Math.random() * t.length) | 0] + '\u201d' : '', 2.6, { kicker: 'PRESSES THE ATTACK' });
    S.roar(e.group.position);
  }
}
