// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DUEL SIM — the boss duels (sim.mjs plan `bosses`, clip.mjs): Darth Vexis, survival's warbringer and the Jedi story's
// named duellists, set up the way their missions set them up (data/missions.js duel entries, game/mission.js
// spawnInquisitor: hp × the duellist's, dmg ×, a rematch's duel overrides, a master's repertoire), at the depth of the
// run they're met at. hpm(depth) is a campaign foe's health that deep.
import { NAMED_LOOKS } from '../../src/data/named-looks.js';
export function bossFoes(hpm){
  const champ = (form, rank, hp, dmg, depth, extra = {}) => ({ depth, foes: [{ type: 'acolyte', form, rank, hpMul: hpm(depth), champ: { hp, dmg, ...extra } }] });
  return {
    vexis:       { depth: 20, tmax: 300, foes: [{ type: 'vexis' }] },
    kharel:      { depth: 20, tmax: 300, foes: [{ type: 'kharel' }] },   // (Act IV's last boss, fought alone: he is built for a party)
    warbringer:  { depth: 10, tmax: 150, foes: [{ type: 'warbringer' }] },
    inquisitor:  champ('ataru', 'knight', 4, 1.1, 4, { name: 'THE INQUISITOR', duel: { block: 0.72, posture: 160, feint: 0.3, chain: 2, counter: 0.5 },
                       rage: 0.55, rageDuel: { feint: 0.45, delay: 0.45, chain: 3, thrust: 0.2 } }),   // the refuge (act I)
    vault:       champ('ataru', 'knight', 3.5, 1.1, 3, { name: 'THE INQUISITOR', duel: { block: 0.72, posture: 150, feint: 0.3, chain: 2, counter: 0.5 },
                       rage: 0.55, rageDuel: { feint: 0.45, delay: 0.4, chain: 3, thrust: 0.2 } }),   // the archive's vault, where the Jedi has no lightsaber yet
    jailer:      champ('djemso', 'knight', 2.6, 1.0, 7, { name: 'THE WARDEN', keeps: 'djemso', duel: { posture: 130, feint: 0.3, chain: 2, counter: 0.4 } }),   // the pens (the sandbox's Warden)
    warden:      champ('djemso', 'knight', 4.5, 1.15, 9, { name: 'THE WARDEN', duel: { block: 0.78, posture: 170, feint: 0.4, chain: 2, counter: 0.6 },
                       rage: 0.5, rageDuel: { feint: 0.42, delay: 0.35, chain: 3, thrust: 0.2 } }),   // the gate (SPEARHEAD)
    rematch:     champ('ataru', 'knight', 5.3, 1.25, 14, { name: 'THE INQUISITOR', duel: { block: 0.78, posture: 170, feint: 0.42, chain: 3, counter: 0.6 },
                       rage: 0.5, rageDuel: { feint: 0.52, delay: 0.35, chain: 3, thrust: 0.3 } }),   // the act III rematch
    grand:       champ('djemso', 'master', 4.3, 1.12, 18, { name: 'THE GRAND INQUISITOR', rep: ['djemso', 'ataru', 'soresu'], duel: { posture: 170, feint: 0.35, chain: 3, counter: 0.5 },
                       rage: 0.5, rageDuel: { feint: 0.4, delay: 0.3, chain: 3 } }),   // the Grand Inquisitor
    trialknight: champ('djemso', 'master', 4, 1, 14, { name: 'THE KNIGHT', keeps: 'djemso', duel: { block: 0.72, posture: 160, feint: 0.3, chain: 2, counter: 0.55 },
                       rage: 0.45, rageDuel: { chain: 3, counter: 0.6 } }),   // the Trial of the Knight
    collector:   champ('makashi', 'knight', 3.4, 1.05, 9, { name: 'THE COLLECTOR', duel: { posture: 125, feint: 0.35, chain: 3, counter: 0.4 },
                       rage: 0.5, rageDuel: { chain: 4, delay: 0.3 } }),   // Tavi's family (data/tavi-home.js)
    hadrak:      { depth: 12, tmax: 180, foes: [{ type: 'duelist', form: 'staff', rank: 'knight', hpMul: hpm(12), dress: NAMED_LOOKS['COMMANDER HADRAK'], champ: { name: 'COMMANDER HADRAK', hp: 4.6, dmg: 1.15, rage: 0.45 } }] },   // the base on Hoth: a spear, not a saber
    // (beskar turns a blade: data/armor-bite.js. As the Mandalorian's trial and Khel Dar's hunter have them)
    kael:        { depth: 6, tmax: 120, foes: [{ type: 'duelist', form: 'staff', rank: 'knight', hpMul: hpm(6), dress: NAMED_LOOKS['THE CHALLENGER'], champ: { name: 'THE CHALLENGER', hp: 2.6, dmg: 1 } }] },
    nix:         { depth: 9, tmax: 120, foes: [{ type: 'lancer', hpMul: hpm(9), dress: NAMED_LOOKS['NIX VARO'], champ: { name: 'NIX VARO', hp: 4, dmg: 1 } }] },
    // (not bosses: the two weapons a brute may bring, data/enemies.js BRUTE_BLADE, two at a time)
    brutemaul:   { depth: 6, tmax: 60, foes: [{ type: 'brute', arm: 'maul', hpMul: hpm(6) }, { type: 'brute', arm: 'maul', hpMul: hpm(6) }] },
    brutesword:  { depth: 6, tmax: 60, foes: [{ type: 'brute', arm: 'sword', hpMul: hpm(6) }, { type: 'brute', arm: 'sword', hpMul: hpm(6) }] },
  };
}
