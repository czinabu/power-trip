// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// IN HER PLACE: the second thing that is asked on the dock (data/dock.js CROSS), straight after what becomes of Ilsa (game/dock.js). One that says
// yes goes on to data/knight-road.js. In a party nobody is asked and everybody stays: the road through the Citadel is one person's.

import { G, shared, player, keys } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { allies } from '../allies/squad.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { sfx } from '../audio/sfx.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { inParty, answer } from './choices.js';
import { DOCK, CROSS as D } from '../data/dock.js';

const ID = 'dockcross', ILSA = 'ILSA VENN';
export const crossDue = () => !inParty() && !!sceneChoice(D.choice);
export const playCross = () => playInHand(ID);
export const crossOn = () => inHand() === ID;
const beep = () => { for (const t of [0, 0.16]) setTimeout(() => sfx(1250, 0.07, 'square', 0.02, 1250), t * 1000); };

sceneBook(ID, (_, S) => {
  const A = DOCK.at, story = Object.fromEntries(['ilsa', 'tarn', 'sera', 'general', 'sexton'].map(k => [k, answer(k)])), C = { ...D, beats: D.beats(story), then: D.then(story) }, ch = sceneChoice(D.choice), W = ch && twoWays(ch, D.ways), up = story.ilsa !== 'struck';
  const at = inFrame(A, D.her[0], 0, D.her[1]).clone(), her = up ? makeFigure(ILSA, at.x, at.z, A.yaw + D.her[2], { scene: true, empty: true }) : null, mates = allies.filter(a => a.def.name === ILSA);
  let st = '', said = null, held = false; atEase(); for (const a of mates) a.group.visible = false; if (her && her.target.saberHand) her.target.saberHand.visible = false;
  const give = (key) => { said = key; st = 'said'; held = keys.f; S.branch(key); };
  return { D: C, A, get noSkip(){ return st === 'ask' || held; }, skipTo: (Q) => said ? null : Q.beats[C.beats.length - 1].t0 + 0.01,
    act(what){ if (what === 'call') beep(); if (what === 'ask') st = 'ask'; if (what === 'off') sfx(700, 0.12, 'square', 0.02, 260); if (what === 'go' && S.me) S.stand(...D.go); },
    wait(){ if (said) return false; if (!ch){ give(D.default); return false; } const w = askTwo(W, 1 / 60); if (w){ settleChoice(ch, D.ways[w]); give(D.ways[w]); } return !said; },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null; const h = playerPos();
      if (her){ her.talk = S.speaker === ILSA; her.look = V3(h.x, h.y + 1.7, h.z); stepFigure(her, dt); }
      if (S.mine) player.touch = { look: said === 'went' && S.shot === 'go' ? inFrame(A, 0, 2, -14).clone() : her ? V3(her.g.position.x, h.y + 1.7, her.g.position.z) : inFrame(A, 0, 0.5, 0).clone() };
    },
    end(){ dropTwo(); shared.sceneAsk = null; player.touch = null; if (!said && ch){ settleChoice(ch, D.default); said = D.default; } if (her) dropFigure(her); for (const a of mates) a.group.visible = said !== 'went'; G.sceneLit = false; } };
});
