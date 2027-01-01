// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A STORY'S CHOICE, ASKED INSIDE A SCENE IN YOUR HANDS (game/in-hand.js): alone it is two keys over the picture (ui/two-ways.js); in a party
// everybody gets the card and the scene waits for the count (game/group-choice.js). A guest's screen never answers for the story: what was
// decided reaches it with the scene (S.way), and with the host's run (net/foes.js).
//
//   const Q = sceneAnswer(ch, ways, fallback)   ch: game/campaign.js sceneChoice, or null when it has been answered already
//   Q.wait(give)        from the scene's `wait`, every frame until give(key) has been called
//   Q.end(said, S)      from its `end` → what was said in the end: the fallback, for a scene that was put away before anybody answered

import { shared } from '../state.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { askInScene, settleChoice } from './campaign.js';
import { groupVote } from './group-choice.js';
import { answer, answered } from './choices.js';

export function sceneAnswer(ch, ways, fallback){
  const W = ch && twoWays(ch, ways); let asked = false;
  return {
    wait(give){
      if (!ch) return give(answer(fallback.id) || fallback.key);
      if (answered(ch.id)) return give(answer(ch.id));   // (on the cards, and the host has gone since)
      if (groupVote()){ if (!asked){ asked = true; askInScene(ch, give); } return; }
      const w = askTwo(W, 1 / 60); if (w){ settleChoice(ch, ways[w]); give(ways[w]); }
    },
    end(said, S){
      dropTwo(); shared.sceneAsk = null;
      if (S && S.follows) return S.way || said || answer(fallback.id) || fallback.key;
      if (!said && ch){ if (!answered(ch.id)) settleChoice(ch, fallback.key); said = answer(ch.id); }
      return said;
    },
  };
}
