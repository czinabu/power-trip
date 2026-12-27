// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RUN-IN: a mission that walks straight into the trial after it. No upgrade page, no chapter card and no opening scene
// between the two: whoever is going to test you has been in the mission with you, and in the calm after it they go and stand where
// the duel starts. You walk over, they say what the trial's card would have had them say, and the trial begins.
//
// A chapter does it with an `into` on its `doorway` (data/campaign-jedi.js JEDI_WAYS_ON): { def: who (a squadmate of the story's
// own), at: [x, z] where they wait, if that isn't where the duel has them, from: [x, z, facing] where you come in, if the trial's
// own start is too far off to be walking up to somebody }, and only when the next chapter is a trial.
//   · on the same map the new field is built under the last picture of the old one, and the cut out of it is the first shot of the
//     duel's entrance (world/doorway.js freezePicture, cutTo). Out of a door in the map (Hoth's trench to its hangar) the screen
//     fades, as any walk on does.
//   · what the first chapter hands over (a new power's card, a learned form, the upgrade page) waits for the trial's close
//     (runInHolds: net/foes.js holdPopups).
//   · the trial is a chapter like any other: saved as it starts, retried from its own start, and played with its card when it's
//     loaded or begun any other way. Everything here is only for the walk from one into the other.
//
// Somebody who fights beside you may also KEEP A POST (`post: [x, z]` on a chapter's guest: Tarn on the refuge's ramp): they stay
// there and deal with whoever comes within KEEP of it, whatever the squad is told.
//
// Co-op: the host's squad has them (allies/squad.js), and each screen works out from its own chapter that it goes straight on.

import { G, player, enemies } from '../state.js';
import { chapterOrder } from '../data/campaign.js';
import { MISSIONS } from '../data/missions.js';
import { spreadDef } from '../world/spread.js';
import { findClearSpawn } from '../world/collision.js';
import { freezePicture, cutTo, fadedOut } from '../world/doorway.js';
import { playerPos } from '../player/helpers.js';
import { allies, handWalk } from '../allies/squad.js';
import { mate, bringMate } from '../allies/company.js';
import { V3 } from '../utils.js';

const PACE = 4.6, KEEP = 7, CUT_MOST = 5;   // m/s on the way to where they wait · m round a post · s the old picture may stay up
const R = { on: false, ch: -1, from: null, cutAt: 0, frames: 0 };
export const runInState = () => R;

// this chapter's way into the trial after it, if it has one
function lead(){
  const list = chapterOrder(G.actTwo), c = G.chapter >= 0 && list[G.chapter], n = c && list[G.chapter + 1];
  return c && c.doorway && c.doorway.into && n && n.trial ? { into: c.doorway.into, next: n } : null;
}
// game/campaign.js, as a chapter is won
export function armRunIn(){ R.on = !!lead(); R.ch = G.chapter; }
// the chapter just won goes straight on into its trial
export const runInDue = () => R.on && G.chapter === R.ch && G.chapterClosed === G.chapter;
// ...or that trial is on: what the chapter before it handed over is still to be shown
export const runInHolds = () => runInDue() || (R.on && G.chapter === R.ch + 1 && G.chapterClosed !== G.chapter);
// does starting `pos` now go straight on? (game/campaign.js startChapter). Any other chapter is the end of it
export function runInto(pos, opts){
  if (runInDue() && pos === R.ch + 1 && !opts.retry){ const L = lead(); R.from = (L && L.into.from) || null; return true; }
  if (pos !== R.ch + 1) R.on = false;
  return false;
}
// what is said on the way over: the trial's own talk
export const runInTalk = () => { const L = lead(), t = L && L.next.talk; return (t && t.lines) || []; };

// where they wait: the spot the duel has them on, or the one the way on names
function waitSpot(L){
  if (L.into.at) return findClearSpawn(L.into.at[0], L.into.at[1], 0.7);
  const o = spreadDef(MISSIONS[L.next.mission]).objectives[0];
  return { x: o.at[0], z: o.at[1] };
}
// the calm begins (game/aftermath.js; the host's): over there with them, and then they have eyes for nobody but you
export function sendAhead(){
  const L = lead(); if (!L || G.coopGuest) return;
  const at = waitSpot(L), up = mate(L.into.def.name), p = up && up.state !== 'down' ? up.group.position : at;
  const a = bringMate(L.into.def, p.x, p.z, up ? up.group.rotation.y : 0); if (!a) return;
  a.hand = (a, h) => {
    const g = a.group; if (handWalk(a, at.x, at.z, PACE, h) > 0.3) return;
    const q = playerPos(), f = Math.atan2(q.x - g.position.x, q.z - g.position.z);
    g.rotation.y += Math.atan2(Math.sin(f - g.rotation.y), Math.cos(f - g.rotation.y)) * Math.min(1, h * 6);
    return { face: g.rotation.y };
  };
}

// game/campaign.js startChapter, round the building of the new field
export function runInBuild(){ if (!fadedOut() && freezePicture()){ R.cutAt = performance.now(); R.frames = 0; } }
// every frame (main.js): out of the old picture once the duel's entrance has been drawn under it (or been skipped: the foe is there)
export function updateRunIn(){
  if (G.mode === 'menu' || G.chapter < 0) R.on = false;
  if (R.cutAt){
    if (G.cutscene) R.frames++;
    if (R.frames > 2 || (!G.cutscene && enemies.length) || G.mode !== 'play' || player.dead || performance.now() - R.cutAt > CUT_MOST * 1000){ R.cutAt = 0; cutTo(); }
  }
  if (G.mission && !G.coopGuest) for (const a of allies) if (!a.net && a.def.post && !a.hand && a.state !== 'down' && !a.ord.keep && a.ord.kind !== 'revive')
    a.ord = { kind: 'hold', at: V3(a.def.post[0], 0, a.def.post[1]), keep: KEEP };
}
