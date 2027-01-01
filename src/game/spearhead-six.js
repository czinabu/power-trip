// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SPEARHEAD, FOR SOMEBODY WHO WALKED AWAY (words, places and beats: data/spearhead-six.js; how such a part goes: game/crossed.js). What becomes of
// the blade is kept in the story as `blade`, and player/helpers.js bladeColor goes by it from then on. smoke:spearhead-six

import * as THREE from 'three';
import { G, player } from '../state.js';
import { playerPos, bladeColor, tuneBlade, HEALED } from '../player/helpers.js';
import { wakeBlade, atEase } from '../player/holster.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { SPEAR_ID, LIST, RED } from '../data/spearhead-six.js';
import { crossedMission, crossedPart, spotIn } from './crossed.js';

crossedMission(SPEAR_ID);
crossedPart('spearlist', LIST);

const from = new THREE.Color(), to = new THREE.Color(HEALED), now = new THREE.Color();
let lit = false, heal = -1;
crossedPart('spearblade', RED, {
  begin(){ lit = false; heal = -1; },
  act(what, late, X, api){
    if (what === 'out'){ lit = true; if (api.S.me){ wakeBlade(); if (late < 0.5) SFX.ignite(G.stance, playerPos()); } }
    // it lets go of the red a little at a time, and it can be heard
    if (what === 'heal'){ heal = 0; from.setHex(player.look?.jedi?.saber ?? 0xff2a3c); if (late < 0.5) sfx(96, 2.8, 'sine', 0.06, 420); }
    if (what === 'away'){ lit = false; heal = heal >= 0 ? 1 : -1; tuneBlade(); atEase(); }
  },
  step(dt, X, api){
    api.look.you = lit && api.S.speaker !== RED.who.ilsa[0] ? spotIn(RED, ...RED.held) : null;
    if (heal >= 0 && heal < 1){ heal = Math.min(1, heal + dt / 3); now.copy(from).lerp(to, heal * heal); tuneBlade(now.getHex()); }
    else if (lit && heal < 0) tuneBlade(player.look?.jedi?.saber ?? bladeColor());
  },
  end(){ tuneBlade(); lit = false; heal = -1; },
});
