// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSING OVER: each half of a pair (data/force-sides.js) that is in hand is handed in for its partner. The same key, the same
// place in the climb, and the same mastery, which was always kept under one name for both. Nothing is won or lost by it, and what
// was never chosen (Saber Throw instead of Dread) has nothing to trade.
//
// It is one way, for that story: G.story.side is saved with the run, and from then on the story hands out the other side's powers
// (game/progression.js storeSet). Only whoever's story it is trades: a co-op guest keeps their own. smoke:door-six

import { G, player } from '../state.js';
import { PAIRS, crossedOver, wentDark } from '../data/force-sides.js';
import { syncJediChips } from './flow.js';
import { showBanner } from '../ui/banners.js';

const UP = { graspMulti: 1, choke: 1, judgeUp: 1, lightningUp: 1 };   // (kept in player.up, not in G.unlocked)
const NAME = { barrier: 'FORCE BARRIER', mend: 'FORCE MEND', judge: 'FORCE JUDGEMENT', graspMulti: 'THE GRASP, THREE AT ONCE', dread: 'DREAD', drain: 'DRAIN', lightning: 'FORCE LIGHTNING', choke: 'THE CHOKE' };
const both = [...PAIRS, ['judgeUp', 'lightningUp']];
const box = (id) => UP[id] ? player.up : G.unlocked;

// every half that is in hand, for its partner. Returns what was handed out
export function handOver(to){
  const got = [], all = to === 'light' ? both : both.map(([j, s]) => [s, j]);   // ([what is handed out, what is handed in])
  for (const [light, dark] of all) if (box(dark)[dark]){ box(dark)[dark] = false; box(light)[light] = true; got.push(light); }
  if (player.cds) for (const [light, dark] of all) if (player.cds[dark] > 0){ player.cds[light] = Math.max(player.cds[light] || 0, player.cds[dark]); player.cds[dark] = 0; }
  return got;
}
export function crossOver(to = 'light'){
  if ((to === 'light' ? crossedOver() : wentDark()) || G.coopGuest || !(G.chapter >= 0)) return [];
  const got = handOver(to);
  G.story = { ...(G.story || {}), side: to }; syncJediChips();
  const names = got.map(id => NAME[id]).filter(Boolean);
  if (names.length) showBanner('THE OTHER HALF', names.join(' · ') + ', on the same keys', 5);
  return got;
}
