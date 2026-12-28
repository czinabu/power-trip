// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDE YOU LEAN TO, ON THE HERO (numbers: data/lean-aura.js): an aurora of light or dark hangs round the Jedi
// (fx/lean-aurora.js, one draw), the Mandalorian's and the trooper's armour shines or smoulders (no draw: only numbers the hero's own
// surface already reads: player/model/lean-look.js, styles.js auraOf, wear.js). Yours, a co-op partner's (their profile card carries their
// meter) and the figure on the menu's stand. Settings · LIGHT AND DARK GLOW turns it off (G.leanGlow).

import { G, player } from '../state.js';
import { LEAN_AURA as A } from '../data/lean-aura.js';
import { FORCE_MAX, forceLevel } from '../data/force-level.js';
import { AURA_T } from '../player/model/styles.js';
import { showLean } from '../player/model/lean-look.js';
import { alignOf } from './profile.js';
import { playingTavi } from './tavi-trial.js';
import { partnerCards, partnerPuppet } from '../net/partner.js';

/* a flare begins as a power or a finishing move does */
export const flareLean = (T) => { if (T) T.leanFlare = 1; };
const fade = (T, dt) => { T.leanFlare = Math.max(0, (T.leanFlare || 0) - dt * A.fade); return T.leanFlare * T.leanFlare; };
let casting = 0, judging = 0, slam = false, fin = null, streak = 0;
function watchHero(){
  const cast = player.castT || 0, held = player.castKind === 'reach' || player.castKind === 'hold', judge = player.judgeT || 0;
  if (cast > casting + 0.05 && !held || judge > judging || player.slamming && !slam || player.fin && player.fin !== fin) flareLean(player);
  if (G.hero !== 'jedi' && G.streak > streak && G.streak % A.streak === 0) flareLean(player);
  casting = cast; judging = judge; slam = !!player.slamming; fin = player.fin || null; streak = G.streak || 0;
}

export function updateLeanAura(dt){   // once a frame (main.js), on the fight's own time
  AURA_T.value = (AURA_T.value + dt) % 1000;
  watchHero();
  const lv = G.hero === 'jedi' ? A.level[0] + (A.level[1] - A.level[0]) * (forceLevel() - 1) / Math.max(1, FORCE_MAX - 1) : 1;
  showLean(player, G.hero, playingTavi() ? 0 : alignOf(G.hero), lv, fade(player, dt));   // (Tavi's trial: not their hero's to wear)
  for (const c of partnerCards()){
    const P = c.card && partnerPuppet(c.slot);
    if (P) showLean(P, c.card.h, c.card.a || 0, 1, fade(P, dt));
  }
}
// what is on each partner you can see (tests)
export const leanTheirs = () => partnerCards().map(c => partnerPuppet(c.slot)).filter(P => P && P.auraU).map(P => ({ w: Math.max(...P.auraU.map(u => u.value.w)), mode: P.auraU[0].mode.value, soot: P.leanSoot || 0, aurora: P.aurora && P.aurora.visible ? P.aurora.material.uniforms.uK.value : 0 }));
