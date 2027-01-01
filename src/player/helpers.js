// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Shortcuts: forward/right vectors, player position, current stance, max HP.

import { CFG } from '../data/config.js';
import { STANCES } from '../data/stances.js';
import { formGrip } from '../data/forms.js';
import { masteredStance } from '../data/force-level.js';
import { V3 } from '../utils.js';
import { rageMul } from './jedi/blood.js';
import { G, player, isGunner } from '../state.js';
import { vibroOn } from '../game/wood.js';

export const fwd = () => V3(Math.sin(G.yaw), 0, Math.cos(G.yaw));
export const rightV = () => V3(-Math.cos(G.yaw), 0, Math.sin(G.yaw));
export const playerPos = () => player.group.position;
// the Mando's darksaber drives its OWN stance; otherwise it's the Jedi's selected form
// (the form's numbers at its mastery rank: data/force-level.js masteredStance)
// (and while a vibrosword is in hand, what a blade throws off is steel's: STEEL)
export const STEEL = 0xbcd2e6, LENT = 0x4a86ff;   // the vibrosword's sparks · Vael's own blade, in your hand (data/campaign-jedi.js VAEL_FIGHTS)
const steeled = new WeakMap(), steel = (S) => { let o = steeled.get(S); if (!o) steeled.set(S, o = Object.assign(Object.create(S), { blade: STEEL })); return o; };
export const stance = () => { if (isGunner() && player.weapon === 'darksaber') return STANCES.darksaber; const S = masteredStance(G.stance); return vibroOn() && S ? steel(S) : S; };
// the grip the saber is held in: the Jedi's form decides when it has its own (Shien: reverse), else the preference
export const heldGrip = () => isGunner() ? G.saberGrip : formGrip(G.stance, G.saberGrip);
// the colour of the Jedi's blade itself: the crystal picked in the customizer, else the form's colour
export const bladeColor = (st = STANCES[G.stance]) => vibroOn() ? STEEL : G.arm === 'lent' && G.hero === 'jedi' ? LENT : healedBlade() ? HEALED : player.look?.jedi?.saber ?? st.blade;
// SIX, once the red is let go (data/spearhead-six.js `blade`): no colour at all, for the rest of that story
export const HEALED = 0xe8f0ff, healedBlade = () => G.chapter >= 0 && !G.storyLed && G.storyHero === 'six' && !!G.story && G.story.blade === 'white';
// the blade in hand burns in the colour it should (a story that begins, ends or is loaded can change it under you)
export function tuneBlade(hex = bladeColor()){
  for (const b of [player.blade, player.offSaber]) if (b){ if (b.glow) b.glow.material.color.setHex(hex); if (b.light) b.light.color.setHex(hex); }
}
// the Jedi's Force hits harder with the saber holstered: all his focus is on it (CFG.holster.power)
// (and Six's the harder the more hurt they are: jedi/blood.js)
export const forcePower = () => (!isGunner() && player.holstered ? CFG.holster.power : 1) * rageMul();
export const maxStam = () => CFG.player.maxStam + (player.up.maxStam || 0);   // includes the ENDURANCE / GRIT upgrades
export const maxHp = () => CFG.player.maxHp + (player.up.hpMax || 0);   // includes skill-tree Vitality

// the guard is up: held, or kept up through Soresu's step (jedi/form-dodge.js)
export const guardUp = () => player.blockHeld || (player.stepGuardUntil > G.gt && !(player.atkT > 0));

// a roll, dash or evade is keeping blows off right now (the soft part of a Force dash doesn't: player/movement.js)
export const dashSafe = () => player.dashT > 0 && !(player.dashSoftUntil > G.gt && G.gt >= (player.dashSoftFrom || 0));
