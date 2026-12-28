// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Mandalorian kit tuning (MANDO, MANDO_WEAPONS) plus Jedi Force-jump tuning.

import { G, player } from '../state.js';
import { TROOPER_WEAPONS } from './trooper.js';

/* ---------- MANDALORIAN loadout ---------- */
export const HEADSHOT_MULT = 2.4;   // a blaster bolt to the head zone hits this much harder
export const MANDO = {
  boltSpeed: 90, spread: 0.003,   // bolts go through the crosshair, fast enough that a strafing trooper at range needs only a small lead
  braceDR: 0.6,                                             // the beskar guard (BESKAR_GUARD): a blow soaked on the vambrace lands ×(1-this)
  // JETPACK runs on its OWN fuel (player.jet, separate from ability Force). Limited: drains fast, regen on the ground.
  jetThrust: 46, jetMaxUp: 8.0, jetDrain: 20, jetRegen: 7, jetRegenGround: 30, fallCap: 15, jetHover: 8,   // fuel is a real commitment: barely trickles back in the air, recovers only on the ground (touch down to refuel)
  // MOMENTUM FLIGHT. SPACE = vertical thrust (hover/climb). SHIFT (tap, airborne) = AIR DODGE (data/mobility.js); held = directional BOOST that drives
  // you where you're moving/facing and DIVES when you look down — strong forward momentum that CARRIES on release.
  airAccel: 26, airSpeed: 12, airSpeedMax: 24, airDrag: 0.55,   // gentle WASD steer · ref · momentum cap · low drift drag
  climbBase: 8.5, climbRange: 7, diveCap: 32,                   // SPACE vertical: base hover/climb + more looking up
  boostThrust: 50, boostDrain: 20, boostDiveAccel: 40,          // SHIFT boost: horizontal thrust · fuel/s · look-down dive accel
  // the boosted flight's Max Payne lay-out (player/animation.js): the most it lies over (rad) flying forward / backward /
  // sideways (and how far a side lay-out rolls onto the back), at full speed and height, and how fast it follows
  // POWER CELLS (auto, data/store.js MANDO_AUTO) — the guns' energy: each tier holds more heat before an overheat (cap)
  // and sheds it faster (cool), so the fire-rate upgrades that drain it quicker have something to draw on
  cells: { cap: [1, 1.25, 1.5, 1.8], cool: [1, 1.1, 1.2, 1.3] },
  // firing the jetpack missile he leans in over it, the pack aimed down the reticle: how far (rad), for how long (s),
  // and how fast it goes in
  missileLean: { lean: 0.4, time: 0.75, in: 0.08 },
  flightLean: { fwd: 1.2, back: 1.05, side: 1.1, sideUp: 0.22, rate: 8 },
  boostDash: { speed: 30, time: 0.30, cd: 0.6, fuel: 16 },      // ROCKET BOOST on the ground (SHIFT twice); spends jet fuel · the dive and air dodge: data/mobility.js
  // ABILITY base costs are deliberately STEEP — upgrades (player.up.abilityCostMul) bring them down
  flame: { range: 8.5, angle: 0.5, dmg: 36, knock: 4, fuel: 40,   // F (HELD) — flamethrower, Force/sec in a cone
    // SET ALIGHT (enemies/burning.js): a foe licked for `catch` s burns on for `burn` s at `burnDmg` a second, and the
    // rank and file panic for `panic` s: they drop what they were doing and run (× `run` speed)
    catch: 0.3, burn: 3.2, burnDmg: 5, panic: 2.2, run: 1.25 },
  // Q — wrist rocket: a PRECISE stagger. Knocks down the foe it hits and anyone right beside it, minimal damage. It used
  // to be a 6.6m, 60-knock blast every 2.4s from wave 1 (area denial on demand, and the same job as the detonator); the
  // wide blast now belongs to the THERMAL DETONATOR, and mastery grows the rocket back toward it late in the run.
  // Its JOB is breaking things: it floors troopers, sets off a jet trooper's pack, staggers a brute for `heavy` s (less if
  // hit again inside `again` s) and cuts a boss's wind-up short (`opening` below).
  rocket: { cost: 34, cd: 4.0, speed: 34, dmg: 14, radius: 3.2, knock: 24, heavy: 1.7, again: 6 },
  // A BOSS'S OPENING — a rocket, detonator, jetpack missile or Darksaber slash landing while a boss is winding up or in the
  // middle of a move that can be broken cuts it short and leaves him open this long (s), once in `again` s whatever did
  // it. A raid boss's sunder bar takes `sunder` of its length instead (boss/finale.js breakMove).
  opening: { again: 9, sunder: 0.12, rocket: 1.5, deto: 1.5, dark: 1.3, missile: 1.9 },
  // FIGHTING PAYS (player/mando/pairings.js, player/gunner-flow.js): with a fight on, power comes back × `regen` on its
  // own, and feats return the rest (power each; the same feat pays again only after `gap` s). Never jet fuel.
  pay: { regen: 0.65, gap: 0.3, head: 3, headKill: 5, ricochet: 6, airKill: 4, takedown: 12, catch: 3, opening: 10, combo: 10, dive: 5 },
  // PAIRINGS, one gadget setting up the next: a burning foe yanked in lights whoever it passes (`spread` m) · a detonator
  // shot out of the air (a bolt inside `shot` m of it, `clear` m or more from him) blows early and × `air` bigger and harder · a foe the rocket throws
  // into a wall stays open `wall` s, and takes `wallDmg`
  pairing: { spread: 2.4, shot: 0.9, clear: 4, air: { dmg: 1.4, radius: 1.3 }, wall: 2.2, wallDmg: 14 },
  // late/heavy ordnance is TAXING — long cooldowns + steep Force so the big blasts are a deliberate beat, not spam
  jetMissile: { cost: 74, cd: 14.0, speed: 30, dmg: 180, radius: 11, knock: 28 },  // Z — Boba-Fett back launcher: HUGE blast
  dark: { cost: 36, cd: 0.6, dmg: 78, range: 5.6, arc: 1.4, knock: 20 },      // DARKSABER weapon — LMB slash
  // DARKSABER THROW (RMB + LMB, Darksaber in hand) — hurl the spinning blade, then the gauntlet's grappling line latches
  // on and reels it home, cutting again on the way back. Every foe it touches is cut once going out and once coming back.
  darkThrow: { cost: 30, cd: 6.0, dmg: 58, speed: 30, range: 18, latch: 0.16, reelSpeed: 40, knock: 10 },
  // V — whistling birds (homing). They strike only what he has MARKED: foes in clear sight that the reticle has swept over
  // (inside `sweep` of it, in screen units) in the last `keep` s, up to `range` m off. Nothing swept: whoever is nearest the
  // reticle inside `loose`.
  birds: { cost: 48, cd: 12, count: 6, dmg: 20, radius: 2.6, speed: 26, knock: 6, range: 32, sweep: 0.13, keep: 2.5, loose: 0.4 },
  deto:  { cost: 42, cd: 5.2, fuse: 1.15, dmg: 72, radius: 6.5, knock: 22, range: 26, minRange: 3, flight: [0.35, 0.9] },   // thrown onto the reticle (range m; flight s, near → far)           // V — thermal detonator (sticky) — THE Mando area blast (radius 5.5→6.5 as the rocket shrank)
  // grapple: `snap` the wrist's flick before the line flies · `near` how far off a body's edge (rad) the reticle may be ·
  // `open` how long a foe hauled in stays reeling, and the one strong follow-up it is open to (bonus damage, reach m), not on
  // the same foe twice inside `again` s
  grapple: { cost: 18, cd: 1.2, range: 26, pullSpeed: 42, snap: 0.07, line: 150, near: 0.05, open: 1.0, bonus: 38, bonusReach: 5, again: 5 },                            // C — grappling hook
  // X (air) — jetpack slam (jet fuel). A beat of wind-up (the pack fires up, he rises a little with the fist cocked),
  // then the jets flip and drive him down; the landing is a superhero three-point with the fist in the deck. The
  // farther he falls the harder it lands (up to boost× damage/radius from fallFull m), and foes inside core are stunned.
  slam:  { cost: 34, dmg: 46, radius: 9, knock: 14, diveVel: 44, wind: 0.3, rise: 5, core: 3.5, stun: 1.4,
           fallFull: 12, boost: 1.35,
           speedFrom: 10, speedFull: 30, rush: 0.3 },       // and the speed he had when he called it adds up to `rush` more
  // (the E melee kit — string, catch, charge, dive kick, takedown — is tuned in data/duel.js MANDO_MELEE)
  // BACTA STIM (G) — the Mando's self-heal: jam a bacta injector into the gauntlet line. Mirrors the Jedi's Force
  // Mend (a quick channel → a big restore). Mutually exclusive with HUNTER'S CREED (heal-per-kill) so you commit to
  // ONE sustain path. Heal amount reuses CFG.abilities.mend.heal via mendComplete(). Cooldown tightened 14→10s (Pass
  // 55b) — at 14s its total healing-per-fight didn't clearly beat just taking BESKAR PLATING's free heal-on-pickup,
  // making the 200-XP purchase (now 150, see MANDO_STORE) feel pointless next to Hunter's Creed's free per-kill trickle.
  bacta: { cost: 42, cd: 10.0, channel: 0.5 },
  // THE GADGETS' BODY MOVEMENTS (player/anim/gadgetpose.js) — how long each plays (s) and when the thing itself leaves:
  // the arm is out before anything flies. deto.under: a throw closer than this (m) goes underarm
  gadget: { rocket: { time: 0.62, at: 0.11 }, birds: { time: 0.66, at: 0.26 }, deto: { time: 0.62, at: 0.2, under: 8 },
            lob: { time: 0.55, at: 0.2 }, yank: { time: 0.75 }, reel: { time: 0.6 },
            // what the masters teach (data/teachings.js), the trooper's too
            watch: { time: 0.95 }, fly: { time: 0.6 }, stomp: { time: 0.5 }, order: { time: 0.72 }, march: { time: 0.5 }, callin: { time: 1.0 } },
};
// THE GUNS. fire: 'semi'(1/click) · 'auto'(hold) · 'burst'(a click fires `burst` bolts `burstGap` s apart) · 'rifle'(disruptor) · 'saber'(melee)
// ENERGY model (Battlefront-2 style): no ammo. Each shot adds HEAT; cap it and you OVERHEAT and must wait for a full
// vent. `heat` = per-shot, `cool`/`overCool` = recovery per second (normal / while overheated). `vent` = how long the
// manual vent (R) locks the trigger: a pistol dumps its heat in a flick, the repeater's coolant takes a real beat.
// hipSpread/braceSpread = bolt cone (rad) hipfire vs while BRACING (hold RMB) · braceDmg = damage ×while braced.
// foStart/foEnd = distance where damage starts/finishes falling off · foMin = min damage mult (bracing also lifts this).
// kick = recoil per shot (the hand and the reticle jump) · climb = how far each shot walks the reticle up (px) ·
// flinch = how hard a bolt rocks the foe it hits · size = the bolt's thickness · col = its colour.
// adsZoom = degrees the view narrows while braced (aim down sights) · scopeFov = the view through a scope (engine/camera.js).
// `slot`: the LOADOUT slot the gun goes in (KIT_SLOTS below) — a SIDEARM on 1, a PRIMARY on 2. `twoHand` guns are
// shouldered (one long-gun model at a time: player/model/weapons.js); only the disruptor has a `scope` on RMB.
// BRACING is the core skill: it tightens the cone hard, boosts damage, and stretches your effective range.
/* HIS ARMS ON THE RUN, with the pistols down (anim/guns.js strideArms; the same joints as the trooper's sprint arms, looser) */
export const STRIDE_ARMS = {
  pistol: { base: -0.05, swing: 0.5, yaw: 0.12, tuck: 0.08, out: 0.06, bend: 1.05, bendFwd: 0.35, open: 0.25, wrist: 0.1, wristFwd: 0.5 },
  free:   { base: -0.05, swing: 0.62, yaw: 0.16, tuck: 0.08, out: 0.06, bend: 1.15, bendFwd: 0.35, open: 0.35, wrist: 0 },
};
/* HEAT BETWEEN GUNS — a gun put away keeps its heat and cools at `holster` × its own rate; one put away overheated is
   still locked when it comes back out until it has cooled (player/mando/gunheat.js). */
export const GUN_HEAT = { holster: 0.45 };
/* THE SNAP VENT — press R to vent, then R again inside the window (a share of the vent) and the breech snaps shut early
   with a few HOT SHOTS loaded (each gun's `hotShots`, × mul damage, for `hold` s), if it had at least minHeat to shed.
   One try a vent. An overheat can't be snapped: that is what running it dry costs. */
export const SNAP_VENT = { window: [0.42, 0.82], mul: 1.3, hold: 3.5, minHeat: 0.35 };
export const MANDO_WEAPONS = {
  single:    { name: 'BLASTER PISTOL', short: 'PISTOL', slot: 'sidearm', fire: 'semi', fireCd: 0.15, dmg: 32, dual: false, heat: 0.115, cool: 0.6, overCool: 0.46,
               hipSpread: 0.005, braceSpread: 0.002, braceDmg: 1.08, foStart: 18, foEnd: 44, foMin: 0.5, kick: 0.3, adsZoom: 18, vent: 0.45, hotShots: 3 },   // bolts track the reticle: a tight hip cone, tighter braced
  dual:      { name: 'DUAL BLASTERS', short: 'DUAL', slot: 'sidearm', fire: 'auto', fireCd: 0.11, dmg: 32, dual: true,  heat: 0.045, cool: 0.66, overCool: 0.5,
               hipSpread: 0.014, braceSpread: 0.006, braceDmg: 1.12, foStart: 10, foEnd: 24, foMin: 0.25, kick: 0.18, adsZoom: 12, vent: 0.6, hotShots: 8 },    // a touch looser, but still honest to the reticle
  // PULSE CARBINE — the mid-range primary: three-round bursts that kick up the target (the reticle settles back on
  // its own between bursts), accurate even from the hip, shorter falloff than the pistol, no guard behind it
  carbine:   { name: 'PULSE CARBINE', short: 'CARBINE', slot: 'primary', fire: 'burst', burst: 3, burstGap: 0.068, fireCd: 0.36, dmg: 21, heat: 0.046, cool: 0.72, overCool: 0.55,
               hipSpread: 0.007, braceSpread: 0.003, braceDmg: 1.1, foStart: 22, foEnd: 52, foMin: 0.55, kick: 0.17, climb: 3.2, flinch: 0.5,
               size: 1.25, col: 0x8fe8ff, twoHand: true, adsZoom: 17, vent: 0.55, hotShots: 6 },
  // HEAVY REPEATER — the crowd shredder: it SPINS UP while the trigger is held (spin.from → spin.to seconds between
  // shots over spin.up s; it winds back down over spin.down once you let go), heavy recoil and a wide cone, every bolt
  // rocks the foe, he walks slower while it fires (slow), and it cooks fast: an overheat or a vent costs a long beat
  repeater:  { name: 'HEAVY REPEATER', short: 'REPEATER', slot: 'primary', fire: 'auto', fireCd: 0.055, dmg: 15, heat: 0.021, cool: 0.4, overCool: 0.26,
               hipSpread: 0.024, braceSpread: 0.011, braceDmg: 1.06, foStart: 14, foEnd: 36, foMin: 0.45, kick: 0.24, climb: 0.9, flinch: 0.25,
               size: 1.7, col: 0xff8a4a, twoHand: true, spin: { from: 0.22, to: 0.055, up: 1.1, down: 1.4 }, slow: 0.55, adsZoom: 9, vent: 1.1, hotShots: 12 },
  disruptor: { name: 'DISRUPTOR', short: 'DISRUPTOR', fire: 'rifle', fireCd: 0.7, dmg: 150, dual: false, heat: 0.42, cool: 0.5, overCool: 0.4,
               hipSpread: 0, braceSpread: 0, braceDmg: 1, foStart: 999, foEnd: 999, foMin: 1, vent: 0.7, hotShots: 1,
               twoHand: true, scope: true, scopeFov: 22, stabDmg: 38, stabRange: 5.2,   // pinpoint sniper; else a fast electric spear
               // the stab: the whole move (s), the share of it where the prongs land (chamber → drive), the gap to the next
               // jab (a click inside the last stretch queues it), and the lunge
               stabTime: 0.34, stabHit: 0.3, stabCd: 0.38, stabQueue: 0.14, stabLunge: 9,
               // each jab spends charge (heat), and a ready guard can turn it (enemies/duel.js). The shock (s) wears off on a
               // foe jabbed again inside `forget` s: full, then less, then only a flinch; a final boss shakes it off sooner
               stabHeat: 0.17, stabShock: [2.0, 1.0, 0.5], stabShockBoss: [1.2, 0.4], stabForget: 6, stabJar: 0.16 },
  darksaber: { name: 'DARKSABER', short: 'DARKSABER', fire: 'saber', melee: true },                              // LMB slash; unlocked at the wave-5 fork
  fists:     { name: 'HOLSTERED', short: 'HOLSTER', fire: 'fists', melee: true },                              // 4: weapon holstered, LMB throws the close-quarters string (not in the wheel)
  ...TROOPER_WEAPONS,                                                                       // the clone trooper's DC-15 and twin DC-17s (data/trooper.js)
};

/* THE LOADOUT (the Mando's answer to the Jedi's three forms) — two slots: a SIDEARM on 1 and a PRIMARY on 2. Key 3
   stays the signature weapon (the Disruptor or the Darksaber, the store's fork) and 4 holsters. Each slot holds one gun
   of its kind or null; the guns not carried stay in the ARMORY (ui/armory-ui.js). A campaign or survival run starts on
   RUN_KIT and grows as the run is handed guns (ARMORY_PATH): a gun for an empty slot goes straight in, one for a full
   slot opens the armory to choose which to carry. The training grounds' lessons set their own; a mission or the
   sandbox starts on what was picked before the fight (else DEFAULT_KIT, from what the story has opened). */
export const KIT_SLOTS = ['sidearm', 'primary'];
export const KIT_LABEL = { sidearm: 'SIDEARM', primary: 'PRIMARY' };
export const RUN_KIT = { sidearm: 'single', primary: null };
export const DEFAULT_KIT = { sidearm: 'single', primary: 'carbine' };
// where a run is handed each gun (the auto-unlocks in data/store.js are built from this): `chapter` for the campaign,
// `stage` (waveTotal) for survival and the missions. The blaster pistol is in the starting kit.
export const ARMORY_PATH = [
  { weapon: 'carbine',  chapter: 'siege',        stage: 1 },   // the first primary: taken off the siege's dead
  { weapon: 'dual',     chapter: 'archive',      stage: 2 },   // a second pistol: now the sidearm is a choice
  { weapon: 'repeater', chapter: 'trial-knight', stage: 5 },   // the heavy gun, the bounty for the champion's trial
];
// THE ARMORY CODEX — what each gun is for, shown on the armory page (ui/armory-ui.js). Keep in step with MANDO_WEAPONS.
export const ARMORY_CODEX = {
  single:   { tag: 'PRECISION', best: 'Single targets, headshots, and holding a line', lore: 'A Mandalorian\'s first gun: a heavy blaster pistol in one hand, and the other arm free to guard with.',
              pros: ['Pinpoint, with the longest reach of the blasters', 'The only gun with the held beskar guard: hold RMB and the vambrace stops fire and blows from the front', 'Headshots hit 2.4×'],
              cons: ['One bolt at a time', 'Firing lowers the guard for half a second'] },
  dual:     { tag: 'CLOSE WORK', best: 'Rushing troopers and anything within ten metres', lore: 'Two pistols, one in each hand. Fire poured out up close, and nothing behind it.',
              pros: ['Hold the trigger: they pour fire', 'The hardest-hitting blasters inside ten metres', 'Bracing (RMB) tightens them into real damage'],
              cons: ['Harsh falloff past ten metres', 'No held guard: bracing is offence only, so the timed parry (tap RMB) is the defence'] },
  carbine:  { tag: 'MID RANGE', best: 'Troopers at mid range, officers, jet troopers', lore: 'A shouldered pulse carbine. Three bolts a pull, steady from the hip.',
              pros: ['Three-round bursts, accurate even moving', 'Long reach before damage drops off', 'A quick vent'],
              cons: ['Each burst kicks up: land the first bolt where you want it', 'No held guard behind it, only the timed parry (tap RMB)'] },
  repeater: { tag: 'SUPPRESSION', best: 'Crowds, brutes and shields', lore: 'A heavy repeating blaster off a dead gunner\'s emplacement. It has to wind up, and then it does not stop.',
              pros: ['Spins up to the highest fire rate of any gun', 'Every bolt rocks the foe it hits', 'Holds a crowd back on its own'],
              cons: ['Slow to wind up, wide cone, heavy recoil', 'You walk slower while it fires', 'Cooks fast, and an overheat or a vent costs a long beat', 'No held guard, only the timed parry (tap RMB)'] },
  disruptor: { tag: 'SIGNATURE', best: 'Far targets, elites, and a line of them', lore: 'A disruptor rifle the Armorer forges for him. In the scope it ends a fight from afar; from the hip its prongs are a spear.',
              pros: ['One heavy shot in the scope (hold RMB)', 'Unscoped, an electric spear: the first jab stuns hard', 'Overcharged, it tears through a whole line'],
              cons: ['Slow to fire again', 'Cooks after a couple of shots, and the spear draws on the same charge', 'A raised guard turns the spear, and a foe shakes off repeat shocks', 'No held guard: a tap of RMB parries, a hold scopes'] },
};
const _gunOwned = { single: () => true, dual: () => !!G.unlocked.dual, carbine: () => !!G.unlocked.carbine, repeater: () => !!G.unlocked.repeater,
  disruptor: () => !!G.unlocked.disruptor, darksaber: () => !!player.up.darksaber, fists: () => true };
// the hero has this gun at all (in the armory or in hand)
export function weaponOwned(name){ const f = _gunOwned[name]; return !!(f && f()); }
// a loadout as stored or handed in → { sidearm, primary }, each a gun of that slot the hero owns, or null. The
// sidearm never stays empty: the blaster pistol is always there.
export function cleanKit(kit, owned = weaponOwned){
  const out = {};
  for (const s of KIT_SLOTS){
    const id = kit && kit[s];
    out[s] = id && MANDO_WEAPONS[id] && MANDO_WEAPONS[id].slot === s && owned(id) ? id : null;
  }
  if (!out.sidearm) out.sidearm = 'single';
  return out;
}
export const kitOf = () => G.mandoKit || RUN_KIT;
// the best kit for what the hero owns: the pistol (its guard) and the newest primary
export function bestKit(owned = weaponOwned){
  const prim = ARMORY_PATH.map(p => p.weapon).filter(w => MANDO_WEAPONS[w].slot === 'primary' && owned(w)).pop() || null;
  return cleanKit({ sidearm: 'single', primary: prim }, owned);
}
// the weapon on each number key: 1 sidearm · 2 primary · 3 signature (Disruptor or Darksaber, whichever was taken)
export const signatureWeapon = () => player.up.darksaber ? 'darksaber' : 'disruptor';
export function keyWeapon(k){ const kit = kitOf(); return k === '1' ? kit.sidearm : k === '2' ? kit.primary : k === '3' ? signatureWeapon() : null; }
// the wheel's order: what's carried
export function carriedOrder(){ const kit = kitOf(); return [kit.sidearm, kit.primary, signatureWeapon()].filter(w => w && weaponUnlocked(w)); }
// BESKAR PARRY — TAP RMB as a bolt arrives: the vambrace comes up and the bolt RICOCHETS straight back at whoever
// fired it, harder and faster than it came (any gun but the Darksaber, which parries like a lightsaber; works in the
// air too — it's armour, not footwork). window: how long a press stays live (s; difficulty adds its window) · lock: a
// press that catches nothing can't be pressed again for this long, so mashing RMB doesn't work · dmg: the ricochet's
// damage, × the bolt's (at least min) · speed: × the bolt's speed · vent: share of the gun's heat it bleeds off ·
// stam: stamina handed back · pose: how long the vambrace stays up after a catch (the left arm's block pose) ·
// scope: a press that opens the window must be HELD this long before a scoped gun's sight comes up, so a tap parries
// without throwing the view down the scope (a press inside the lockout opens no window and scopes at once)
// THE TAP IS THE HERO'S, NOT THE GUN'S: every blaster and his bare hands have it. Only the HELD guard below is the
// pistol's. The reticle says which is live (ui/hud.js guardCue).
export const BESKAR_PARRY = { window: 0.2, lock: 0.4, dmg: 2.4, min: 34, speed: 1.6, vent: 0.35, stam: 10, pose: 0.22, scope: 0.12 };
/* THE BESKAR GUARD — HOLD RMB with the single blaster (or holstered, with his fists): the left vambrace comes up before
   the face and what meets it STOPS there. A bolt is blocked, not sent back (the ricochet is the timed tap above); a
   blow is soaked (MANDO.braceDR), a lightsaber's too, since beskar turns a blade. Hold blocks, tap answers: the same
   split as a Jedi's guard, and the tap now turns a blow as well as a bolt (player/damage.js). It is one forearm, not a
   wall: it covers the front only, every hit on it costs stamina, and a shot lowers it for a moment (`back`).
     bolts   how far round the front it stops a bolt: the least dot of the bolt's bearing on the way he faces (1 dead ahead)
     blows   the same for a blow, a little wider: he turns the arm into a swing
     bolt    stamina a stopped bolt costs · blow: a soaked blow (× how heavy it is: data/config.js blockHeavy)
     saber   × that for a duellist's blade: the beskar holds, the arm behind it tires fast
     push    how hard a soaked blow drives him back (× how heavy)
     back    s after the last shot before the arm is up again
     low     the share of his stamina under which the arm starts to sag: the guard is about to give */
export const BESKAR_GUARD = { bolts: 0.34, blows: 0.1, bolt: 5, blow: 5, saber: 2, push: 2, back: 0.5, low: 0.2 };
// JEDI aerial Force-control — only kicks in when you HOLD space (a tap is just a normal jump). The TAKEOFF
// costs the bulk of the Force up front, then a slow drain while held; it arcs to an apex under gentled gravity
// then a glide down with some weight in it: full gravity until he falls at glideFall m/s, and held there. Power LEVELS UP automatically (player.up.fjTier), like the jetpack.
export const JEDI_FORCE = { soarAccel: 20, soarMax: 11.5, riseGravity: 0.72, dropGravity: 1, glideFall: 6.2 };
/* A leap is paid for by what it lifts: `fullLift` m/s or more on top of the climb he already has is the whole cost, less
   is a share of it, and held on out of a double jump that already climbs as fast costs nothing to start.
   `explore`: outside a fight leaps, double jumps and wall kicks cost this share, so getting about a map leaves a Force to
   arrive with (dashes are free there: data/mobility.js explore) */
export const JUMP_COST = { fullLift: 3, explore: 0.5 };
export const JUMP_HOLD_THRESH = 0.14;   // hold space longer than this (airborne) to trigger the Force jump vs. a tap
export const DJUMP_FORCE = 14;   // the Jedi double-jump spends this much Force (no Force → no second jump)
export const WALLKICK_FORCE = 8;   // kicking off a wall-run (SPACE) spends this much Force, so chaining kicks between two walls self-limits
export const MELEE_WINDUP_GAP = 0.25;   // min seconds between two hostile melee foes starting a windup on the player
export function forceJumpPow(){   // scales with the auto-leveled Force-jump tier (weak early, strong late)
  const t = player.up.fjTier || 0;
  return { takeoff:  [10.5, 12, 13.5][t] || 10.5,  // the climb he is lifted to (m/s): four metres up at the first tier, against a plain jump's under two, and further than a double jump goes at any. The top tier's is what the maps' perches are built to
           initCost: [24, 22, 20][t]   || 24,      // the up-front Force cost (the majority of a leap), for a full lift: see fullLift
           holdCost: [9, 7.5, 6][t]    || 9,       // slow drain/sec while still rising
           glideCost:[4, 3.5, 3][t]    || 4 };     // even slower drain/sec while gliding down
}
// the hero can draw this gun right now: owned, and (for a sidearm or primary) carried in the loadout. Each gunner holds
// only its own guns: the trooper's are its two, always drawn (data/trooper.js)
export function weaponUnlocked(name){
  const tw = !!TROOPER_WEAPONS[name];
  if (tw || G.hero === 'trooper') return tw && G.hero === 'trooper' && (name !== 'launcher' || !!G.unlocked.launcher);   // (the launcher is the Commando's)
  if (!weaponOwned(name)) return false;
  const W = MANDO_WEAPONS[name];
  return !W || !W.slot || kitOf()[W.slot] === name;
}
