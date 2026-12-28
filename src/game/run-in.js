// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RUN-IN: a mission that goes straight into the trial after it. No upgrade page, no chapter card, no marker and no prompt between
// the two: whoever is going to test you has been in the mission with you, and as its closing words are said they put their blade
// away and walk up to you. Once they are there it cuts to the two of you, face to face on the trial's own ground: the trial's `talk`
// is the first part of the duel's entrance (game/cutscene.js playDuelIntro, spec.talk), and the blades come out at the end of it.
//
// A chapter does it with an `into` on its `doorway` (data/campaign-jedi.js JEDI_WAYS_ON): { def: who (a squadmate of the story's
// own), from: [x, z, facing] where you stand for the talk, a few steps from where the duel has them }, and only when the next chapter
// is a trial.
//   · on the same map (`at: 'next'`) the new field is built under the last picture of the old one, and the cut out of it is the
//     entrance's first shot (world/doorway.js freezePicture, cutTo). To another map, or out of a ship, the screen fades instead.
//   · what the first chapter hands over (a new power's card, a learned form, the upgrade page) waits for the trial's close
//     (runInHolds: net/foes.js holdPopups).
//   · the trial is a chapter like any other: saved as it starts, retried from its own start, and played with its card when it's
//     loaded or begun any other way. Everything here is only for the walk from one into the other.
//
// Somebody who fights beside you may also KEEP A POST (`post: [x, z]` on a chapter's guest: Tarn on the refuge's ramp): they stay
// there and deal with whoever comes within KEEP of it, whatever the squad is told.
//
// Co-op: the host's squad has them (allies/squad.js) and they walk up to the host; each screen works out from its own chapter that it
// goes straight on, and the entrance reaches the guests with its talk (the scene's spec).

import { G, shared, player, enemies } from '../state.js';
import { chapterOrder } from '../data/campaign.js';
import { freezePicture, cutTo, fadedOut } from '../world/doorway.js';
import { playerPos } from '../player/helpers.js';
import { allies, handWalk } from '../allies/squad.js';
import { mate, bringMate } from '../allies/company.js';
import { fitBlade, extShown } from '../fx/trail.js';
import { V3 } from '../utils.js';

const PACE = [2.3, 5], SLOW = 7, STOP = 3.2, MET = 4.6;   // m/s up to you, near and far · m: near · where they stop · there, for the talk to begin
const KEEP = 7, CUT_MOST = 5, AWAY = 0.35;   // m round a post · s the old picture may stay up · s their blade takes to go out
const R = { on: false, ch: -1, from: null, talk: null, cutAt: 0, frames: 0, out: 0 };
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
  if (runInDue() && pos === R.ch + 1 && !opts.retry){ const L = lead(); R.from = (L && L.into.from) || null; R.talk = (L && L.next.talk && L.next.talk.lines) || null; return true; }
  if (pos !== R.ch + 1) R.on = false;
  return false;
}
// what the two of you say before the blades come out: the trial's own talk (game/mission.js, for the duel's entrance)
export const runInTalk = () => R.talk;

// the calm begins (game/aftermath.js; the host's): over to you, wherever you wander, and then they have eyes for nobody else
export function comeOver(){
  const L = lead(); if (!L || G.coopGuest) return;
  const up = mate(L.into.def.name); if (!up || up.state === 'down' || up.net) return;   // (nobody to walk over: it cuts to them all the same)
  const p = up.group.position, a = bringMate(L.into.def, p.x, p.z, up.group.rotation.y); if (!a) return;
  a.hand = (a, h) => {
    const g = a.group, q = playerPos(), dx = q.x - g.position.x, dz = q.z - g.position.z, d = Math.hypot(dx, dz), k = Math.max(0, d - STOP) / (d || 1);
    if (d > STOP + 0.3){ handWalk(a, g.position.x + dx * k, g.position.z + dz * k, d > SLOW ? PACE[1] : PACE[0], h); return; }
    const f = Math.atan2(dx, dz); g.rotation.y += Math.atan2(Math.sin(f - g.rotation.y), Math.cos(f - g.rotation.y)) * Math.min(1, h * 6);
    return { face: g.rotation.y };
  };
}
// are they there?
export function runInMet(){
  const L = lead(), a = L && mate(L.into.def.name), q = playerPos();
  return !a || a.state === 'down' || Math.hypot(a.group.position.x - q.x, a.group.position.z - q.z) < MET;
}
// every screen, from the calm to the cut: the fight is over, so their blade goes out, the arms hang, and nothing marks them
function calmThem(){
  const c = G.chapter === R.ch && G.calm && runInDue() ? lead() : null;
  if (c) shared.meeting = c.into.def.name;   // (allies/squad.js: no marker)
  else if (!runInDue() && !R.cutAt) shared.meeting = null;   // (kept for the picture the cut is made from)
  const a = shared.meeting && mate(shared.meeting), P = a && a.hb && a.hb.S.state;
  if (!P || !P.blade || P.unlit === 2) return;
  if (!P.unlit){ P.unlit = 1; P.easy = true; R.out = G.gt; }
  const k = Math.min(1, (G.gt - R.out) / AWAY); fitBlade(P, extShown(1 - k, -1), false);
  if (k >= 1){ P.unlit = 2; P.blade.blade.visible = P.blade.glow.visible = false; }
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
  calmThem();
  if (G.mission && !G.coopGuest) for (const a of allies) if (!a.net && a.def.post && !a.hand && a.state !== 'down' && !a.ord.keep && a.ord.kind !== 'revive')
    a.ord = { kind: 'hold', at: V3(a.def.post[0], 0, a.def.post[1]), keep: KEEP };
}
