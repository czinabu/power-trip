// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// POWER MASTERY: ranks earned by use that upgrade the abilities you own, plus abil(), the tuned-parameter lookup.

import { CFG } from './config.js';
import { MANDO } from './mando.js';
import { TROOPER } from './trooper.js';
import { G, isGunner, isTrooper } from '../state.js';
import { growPower } from './force-level.js';
import { taughtRow } from '../game/teachings.js';
import { MASTERY_SITH, masteryKey } from './force-sides.js';

/* ============================================================
   POWER MASTERY — every ability you own can be mastered twice, by USING it in a fight (game/upgrades.js trainAbility).
   Rank I and rank II each change the ability's tuning (`mul` multiplies a field of its CFG/MANDO entry, `add` adds
   to it). Ranks stack, and the ability code reads its numbers through abil(id) so a rank takes effect everywhere.
   `uses` is how many uses each rank asks for, counted from when you got it ([rank I, rank II in total]): the
   long-cooldown powers ask for fewer, so each rank takes roughly the same stretch of fighting.
   `r2` is the waveTotal rank II opens at, so an early ability can't be fully mastered within a wave or two of
   arriving (uses past the rank I mark still count; rank II lands at the first wave clear once it's open).
   `cost` is the old XP price of [rank I, rank II], kept only for /tools/progression-lab.html. Ids match the store
   ids where they differ from the cooldown key (jslam / mslam) so the two slams stay separate.
   ============================================================ */
export const MASTERY_JEDI = [
  { id:'push', nm:'FORCE PUSH', ico:'➤', cost:[250, 500], uses:[20, 45], r2:3, base:()=>CFG.abilities.push, owned:()=>!!G.unlocked.push,
    ranks:[ { ds:'Shoves 10% harder · much wider cone', mul:{ knock:1.1, angle:1.3 } },
            { ds:'Full-power LAUNCH (+10% shove) · −35% cooldown · +25% reach', mul:{ knock:1.1, cd:0.65, range:1.25 } } ] },
  { id:'pull', nm:'FORCE PULL', ico:'⟲', cost:[300, 550], uses:[14, 32], r2:4, base:()=>CFG.abilities.pull, owned:()=>!!G.unlocked.pull,
    ranks:[ { ds:'FORCE GRASP (hold C) from Force Level 5 · hauls 10% harder · +30% reach · wider grasp', mul:{ range:1.3, angle:1.2 } },
            { ds:'Full-power YANK (+10% haul) · −40% cooldown · −30% Force cost', mul:{ cd:0.6, cost:0.7 } } ] },   // (its haul is a Push's shove at the same rank: abilAt, below)
  { id:'throw', nm:'SABER THROW', ico:'✦', cost:[350, 650], uses:[12, 28], r2:5, base:()=>CFG.abilities.throw, owned:()=>!!G.unlocked.throw,
    ranks:[ { ds:'+60% blade damage', mul:{ dmg:1.6 } },
            { ds:'Flies 30% further &amp; faster · −35% cooldown', mul:{ range:1.3, speed:1.25, cd:0.65 } } ] },
  { id:'barrier', nm:'FORCE BARRIER', ico:'⛨', cost:[350, 650], uses:[8, 18], r2:5, base:()=>CFG.abilities.barrier, owned:()=>!!G.unlocked.barrier,
    ranks:[ { ds:'Lasts +1.5s · bolts you throw back hit 35% harder · longer cast shove', add:{ dur:1.5 }, mul:{ castKnock:1.4, sendDmg:1.35 } },
            { ds:'Blocks 80% damage · −35% cooldown · wider shoves', add:{ dr:0.1 }, mul:{ cd:0.65, knockR:1.25 } } ] },
  { id:'jslam', nm:'JUMP ATTACK', ico:'▼', cost:[450, 800], uses:[10, 24], r2:6, base:()=>CFG.abilities.slam, owned:()=>!!G.unlocked.slam,
    ranks:[ { ds:'+50% wave damage · +40% strike · +25% radius', mul:{ dmg:1.5, radius:1.25, strike:1.4 } },
            { ds:'SHOCKWAVE: a dive from a double jump or a Force Jump lands a far bigger wave · −25% cooldown', add:{ bigWave:1 }, mul:{ cd:0.75 } } ] },
  { id:'mend', nm:'FORCE MEND', ico:'✚', cost:[450, 800], uses:[5, 12], r2:6, base:()=>CFG.abilities.mend, owned:()=>!!G.unlocked.mend,
    ranks:[ { ds:'Heals 42% vitality (was 30%)', add:{ heal:0.12 } },
            { ds:'−25% cooldown · −25% Force cost', mul:{ cd:0.75, cost:0.75 } } ] },
  { id:'judge', nm:'FORCE JUDGEMENT', ico:'⚡', cost:[600, 1000], uses:[6, 14], r2:8, base:()=>CFG.abilities.judge, owned:()=>!!G.unlocked.judge,
    ranks:[ { ds:'+25% damage · channels 25% longer', mul:{ dmg:1.25, time:1.25 } },
            { ds:'−35% cooldown · +20% reach', mul:{ cd:0.65, range:1.2 } } ] },
  { id:'repulse', nm:'FORCE REPULSE', ico:'❂', cost:[600, 1000], uses:[6, 14], r2:8, base:()=>CFG.abilities.repulse, owned:()=>!!G.unlocked.repulse,
    ranks:[ { ds:'+40% damage · +15% radius · hurls 20% harder', mul:{ dmg:1.4, radius:1.15, knock:1.2 } },
            { ds:'Full-power BLAST (+15% hurl) · −35% cooldown · −20% Force cost', mul:{ cd:0.65, cost:0.8, knock:1.15 } } ] },
];
export const MASTERY_MANDO = [
  { id:'rocket', nm:'WRIST ROCKET', ico:'⏶', cost:[250, 500], uses:[12, 28], r2:3, base:()=>MANDO.rocket, owned:()=>!!G.unlocked.rocket,
    ranks:[ { ds:'+25% blast radius · 50% more knockback · double damage', mul:{ radius:1.25, knock:1.5, dmg:2 } },
            { ds:'Full-power BLAST (+32% knockback) · −40% cooldown · −25% Force cost', mul:{ cd:0.6, cost:0.75, knock:1.32 } } ] },
  { id:'flame', nm:'FLAMETHROWER', ico:'✦', cost:[250, 500], uses:[15, 35], r2:4, base:()=>MANDO.flame, owned:()=>!!G.unlocked.flame,
    ranks:[ { ds:'+30% damage · +20% reach', mul:{ dmg:1.3, range:1.2 } },
            { ds:'Burns 30% less Force · wider spray', mul:{ fuel:0.7, angle:1.2 } } ] },
  { id:'grapple', nm:'GRAPPLING HOOK', ico:'⌒', cost:[300, 550], uses:[15, 35], r2:5, base:()=>MANDO.grapple, owned:()=>!!G.unlocked.grapple,
    ranks:[ { ds:'+30% reach · reels 25% faster', mul:{ range:1.3, pullSpeed:1.25 } },
            { ds:'Half the cooldown · −40% Force cost', mul:{ cd:0.5, cost:0.6 } } ] },
  { id:'mslam', nm:'JETPACK SLAM', ico:'▼', cost:[300, 550], uses:[10, 24], r2:5, base:()=>MANDO.slam, owned:()=>!!G.unlocked.slam,
    ranks:[ { ds:'+60% damage · +25% radius · 50% more knockback', mul:{ dmg:1.6, radius:1.25, knock:1.5 } },
            { ds:'Burns 35% less jet fuel · full-power SLAM (+48% knockback)', mul:{ cost:0.65, knock:1.48 } } ] },
  { id:'bacta', nm:'BACTA STIM', ico:'✚', cost:[400, 700], uses:[5, 12], r2:7, base:()=>Object.assign({ heal: CFG.abilities.mend.heal }, MANDO.bacta), owned:()=>!!G.unlocked.bacta,
    ranks:[ { ds:'Heals 42% vitality (was 30%)', add:{ heal:0.12 } },
            { ds:'−25% cooldown · injects 40% faster', mul:{ cd:0.75, channel:0.6 } } ] },
  { id:'birds', nm:'WHISTLING BIRDS', ico:'✺', cost:[500, 850], uses:[8, 18], r2:9, base:()=>MANDO.birds, owned:()=>!!G.unlocked.birds,
    ranks:[ { ds:'+3 birds per volley', add:{ count:3 } },
            { ds:'+50% damage · −30% cooldown', mul:{ dmg:1.5, cd:0.7 } } ] },
  { id:'deto', nm:'THERMAL DETONATOR', ico:'◉', cost:[500, 850], uses:[10, 24], r2:9, base:()=>MANDO.deto, owned:()=>!!G.unlocked.deto,
    ranks:[ { ds:'+30% blast radius &amp; damage', mul:{ radius:1.3, dmg:1.3 } },
            { ds:'−40% cooldown · 30% shorter fuse', mul:{ cd:0.6, fuse:0.7 } } ] },
  { id:'jetmissile', nm:'JETPACK MISSILE', ico:'☄', cost:[650, 1000], uses:[5, 12], r2:10, base:()=>MANDO.jetMissile, owned:()=>!!G.unlocked.jetmissile,
    ranks:[ { ds:'+40% damage · +20% blast radius', mul:{ dmg:1.4, radius:1.2 } },
            { ds:'−35% cooldown · −20% Force cost', mul:{ cd:0.65, cost:0.8 } } ] },
];
// the ARC trooper's powers (player/trooper/abilities.js)
export const MASTERY_TROOPER = [
  { id:'scan', nm:'RECON SCAN', ico:'◎', cost:[250, 500], uses:[12, 28], r2:3, base:()=>TROOPER.scan, owned:()=>!!G.unlocked.scan,
    ranks:[ { ds:'Marks foes 40% further away · lasts 3s longer', mul:{ range:1.4 }, add:{ time:3 } },
            { ds:'Marked foes take 35% more (was 20%) · −35% cooldown', add:{ mark:0.15 }, mul:{ cd:0.65 } } ] },
  { id:'bshield', nm:'BUBBLE SHIELD', ico:'⛨', cost:[350, 650], uses:[6, 14], r2:5, base:()=>TROOPER.shield, owned:()=>!!G.unlocked.bshield,
    ranks:[ { ds:'+30% wider · lasts 3s longer', mul:{ radius:1.3 }, add:{ time:3 } },
            { ds:'−35% cooldown · −25% energy', mul:{ cd:0.65, cost:0.75 } } ] },
  { id:'ion', nm:'ION GRENADE', ico:'ϟ', cost:[350, 650], uses:[8, 18], r2:6, base:()=>TROOPER.ion, owned:()=>!!G.unlocked.ion,
    ranks:[ { ds:'Stuns 50% longer · +20% radius', mul:{ stun:1.5, radius:1.2 } },
            { ds:'−35% cooldown · −25% energy', mul:{ cd:0.65, cost:0.75 } } ] },
  { id:'breach', nm:'BREACH CHARGE', ico:'▣', cost:[350, 650], uses:[8, 18], r2:6, base:()=>TROOPER.breach, owned:()=>!!G.unlocked.breach,
    ranks:[ { ds:'+40% damage · +25% reach', mul:{ dmg:1.4, range:1.25 } },
            { ds:'−35% cooldown · arms faster', mul:{ cd:0.65, fuse:0.6 } } ] },
  { id:'artillery', nm:'ARTILLERY BARRAGE', ico:'✸', cost:[500, 850], uses:[5, 12], r2:9, base:()=>TROOPER.artillery, owned:()=>!!G.unlocked.artillery,
    ranks:[ { ds:'+3 shells, so it falls longer · +20% blast radius', add:{ shells:3 }, mul:{ radius:1.2 } },
            { ds:'−35% cooldown · lands faster', mul:{ cd:0.65, delay:0.6 } } ] },
  { id:'strafe', nm:'GUNSHIP STRAFE', ico:'✈', cost:[650, 1000], uses:[4, 10], r2:10, base:()=>TROOPER.strafe, owned:()=>!!G.unlocked.strafe,
    ranks:[ { ds:'+40% damage · +4 blasts', mul:{ dmg:1.4 }, add:{ blasts:4 } },
            { ds:'−35% cooldown · −20% energy', mul:{ cd:0.65, cost:0.8 } } ] },
];
const BY_ID = Object.fromEntries([...MASTERY_JEDI, ...MASTERY_SITH, ...MASTERY_MANDO, ...MASTERY_TROOPER].map(m => [m.id, m]));
export function masterySet(){ return isTrooper() ? MASTERY_TROOPER : isGunner() ? MASTERY_MANDO : MASTERY_JEDI; }
export function masteryRank(id){ return G.duel ? 0 : (G.mastery && G.mastery[masteryKey(id)]) || 0; }   // (a duel: every power at base strength, game/duel-mode.js)

// the ability's tuning with its mastery ranks applied. Built fresh on each call (a small copy), so live edits to
// CFG / MANDO from the console still take effect.
export function abil(id){ return taught(id, abilAt(id, masteryRank(id))); }
// a master's way of using it (data/teachings.js), laid over the ranks. `taught` names it, for the code that behaves differently
function taught(id, v){
  const t = taughtRow(id); if (!t) return v;
  for (const k in t.mul || {}) v[k] *= t.mul[k];
  for (const k in t.add || {}) v[k] += t.add[k];
  Object.assign(v, t.set);
  v.taught = t.id;
  return v;
}
/* the ability's tuning as if it held mastery rank `r`. Force Pull hauls with Push's shove at Pull's own rank
   (player/jedi/force.js pullKnock), so the two always move a foe the same distance, one away and one in. */
export function abilAt(id, r){
  const m = BY_ID[id];
  const v = Object.assign({}, m.base());
  for (let i = 0; i < r; i++){
    const rk = m.ranks[i];
    for (const k in rk.mul || {}) v[k] *= rk.mul[k];
    for (const k in rk.add || {}) v[k] += rk.add[k];
  }
  return growPower(id, v);   // the Jedi's Force Level, by the share the form in hand draws on (data/force-level.js)
}
// the heal fraction mendComplete() restores — Force Mend for the Jedi, Bacta Stim for the Mando
export function healFrac(){ return abil(isGunner() ? 'bacta' : 'mend').heal; }
