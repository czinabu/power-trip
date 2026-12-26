// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEAM-UP FINISHERS (game/teamup.js): what two heroes do together that neither can do alone. The FIGHT earns one: a foe
// reeling or nearly beaten, a real crowd, a big one caught between you, the team hurt under fire. The offer then comes up, and
// ONE press by either hero (4 · a pad: D-pad down) sets it off: the partner's half goes off from wherever they stand, and
// they never lose hold of their hero. Solo, the hero's apprentice or a squadmate has the other half.
//
// Nobody is locked in place: the one who called it squares up for a breath and can walk, shoot, cut or dodge straight
// out of it. Only a move that carries the caller's own body (VAULT DROP, the Jedi's half of PIN & FINISH) holds the
// controls, for as long as he is in the air. Each hero then waits `cd` seconds. Bosses take a capped share (a raid boss's
// sunder bar takes a chunk instead: boss/finale.js teamupSunder).
//
// A move's two parts are its two heroes: heroes[0] plays part A, heroes[1] part B. Two of the same hero: the lower seat
// plays part A. Everything here is in metres and seconds.

export const TEAMUP = {
  key: '4',            // the keyboard key while an offer is up (HOLSTER otherwise: engine/input.js); a pad: D-pad down, data/gamepad.js `teamup`
  alt: 'u',            // the old key, still taken (and the key a pad's D-pad down sends)
  near: 16,            // a partner (or an ally, solo) must be within this of you for any offer
  cd: 20,              // s each hero waits after a team-up before the next (co-op)
  soloCd: 26,          // ...and solo, with an apprentice or a squadmate
  soloMul: 0.65,       // a solo team-up hits this share as hard as the two-hero one
  check: 0.12,         // s between looks for a setup
  hold: 0.8,           // s an offer stays good after its setup slips, so it never flickers and a press never misses it by a hair
  grace: 0.6,          // s after an offer goes (taken or lost) that the key still does nothing else: a late press never holsters
  square: 0.35,        // s the caller's body turns to the target
  worn: 0.4,           // a big foe under this share of its health is nearly beaten: open to a team-up as a reeling one is
  hurt: 0.6,           // the hero under this share of health: the time for a SHIELD DOME
  boss: { cap: 0.05, sunder: 0.22 },   // on a boss: at most this share of its health per team-up; a raid boss's sunder bar fills this share instead
  slowmo: 0.5, slowT: 0.22,            // the beat as it lands, on the caller's screen only
};

/* THE MOVES. reach: the farthest part A's hero may stand from the target; far: part B's; gap: the farthest the two heroes
   may stand apart (apart: a partner this far counts as near, for a move that wants them spread out). calls: the one part that
   can call it (either, when it isn't there). dur: how long it plays. hit: when (s after the go) the payoff lands. */
export const TEAMUPS = {
  // Jedi + Mando: a foe with nothing left to stand on is lifted high in the Force, and the Mando's rocket meets it in the air
  lift: { name: 'LIFT & LAUNCH', heroes: ['jedi', 'mando'], reach: 14, far: 30, gap: 24, dur: 1.0, hit: 0.8, rise: 3.2,
          dmg: 140, splash: 4.5, splashDmg: 45, knock: 18,
          says: ['Lifting him!', 'Rocket away.'] },
  // Mando + Jedi: the Mando's whipcord slings the Jedi over the front rank and down into the crowd: a plunging Force slam
  vault: { name: 'VAULT DROP', heroes: ['mando', 'jedi'], reach: 26, far: 20, gap: 9, calls: 'b', dur: 0.95, hit: 0.85, min: 4, crowd: 5, height: 4.2, cord: 0.32,
           dmg: 60, radius: 5.5, knock: 16,
           says: ['Hold on!', 'Throw me!'] },
  // Trooper + Jedi: the trooper's fire breaks a duellist's guard. The Jedi calling it goes straight in; the trooper
  // calling it leaves him reeling, for the Jedi's next cut to finish
  pin: { name: 'PIN & FINISH', heroes: ['trooper', 'jedi'], reach: 35, far: 9, gap: 30, dur: 0.6, hit: 0.35, pinT: 2.4, worn: 0.75,
         dmg: 30, says: ['Pinning him!', 'He\'s mine.'] },
  // Jedi + trooper: hurt and under fire, a Force barrier over the two of them and the squad; enemy bolts die on it
  barrier: { name: 'SHIELD DOME', heroes: ['jedi', 'trooper'], reach: 9, far: 9, gap: 9, dur: 0.6, hit: 0.2, radius: 7.5, life: 7, shooters: 3,
             says: ['Behind me!', 'Squad, on me!'] },
  // Trooper + Mando: the trooper marks up to four foes, the Mando's micro-rockets take every mark at once
  mark: { name: 'MARKED VOLLEY', heroes: ['trooper', 'mando'], reach: 40, far: 40, gap: 30, dur: 0.95, hit: 0.8, marks: 4, spread: 12, min: 4,
          dmg: 70, says: ['Targets marked!', 'Birds away.'] },
  // Trooper + Mando: the trooper's frag flushes a crowd, the Mando's flamer sweeps it
  sweep: { name: 'FIRE SWEEP', heroes: ['trooper', 'mando'], reach: 20, far: 12, gap: 16, dur: 1.5, hit: 0.5, burn: 0.9, min: 4, crowd: 6,
           dmg: 55, burnDmg: 70, radius: 6, knock: 12,
           says: ['Frag out!', 'Burn them out.'] },
  // Jedi + Jedi: two pushes as one, a wave that floors anything in front, even the big ones reel
  push: { name: 'TWIN PUSH', heroes: ['jedi', 'jedi'], reach: 12, far: 12, gap: 8, dur: 0.6, hit: 0.24, min: 4, range: 15, cone: 0.55,
          dmg: 45, knock: 26, says: ['Together!', 'Now!'] },
  // Jedi + Jedi: back to back in a crowd, a spinning cut all round, then each guards the other's back for a while
  backs: { name: 'BACK TO BACK', heroes: ['jedi', 'jedi'], reach: 7, far: 7, gap: 5, dur: 0.5, hit: 0.24, min: 4, ring: 7, cut: 4.2, guard: 8,
           dmg: 40, knock: 10, says: ['I\'ve got your back.', 'And I yours.'] },
  // Mando + Mando: a big foe caught between the two, a rocket from each side at once cracks its armour
  cross: { name: 'CROSSFIRE', heroes: ['mando', 'mando'], reach: 22, far: 22, gap: 36, apart: 36, dur: 0.8, hit: 0.6, flank: -0.25,
           dmg: 150, splash: 3.5, splashDmg: 35, knock: 14, says: ['Got him between us!', 'Fire!'] },
  // Trooper + trooper: one paints a far crowd, the other calls the barrage in on it
  barrage: { name: 'ARTILLERY CALL', heroes: ['trooper', 'trooper'], reach: 40, far: 40, gap: 30, dur: 1.0, hit: 0.9, minD: 12, min: 4, crowd: 5,
             shells: 5, spread: 3.5, every: 0.14, radius: 3.5, dmg: 50, knock: 12, says: ['Target painted!', 'Fire for effect!'] },
};

// which moves a pair can do, the first whose setup is right is offered (pair key: the two heroes, sorted)
export const PAIRS = {
  'jedi+mando': ['lift', 'vault'],
  'jedi+trooper': ['barrier', 'pin'],
  'mando+trooper': ['sweep', 'mark'],
  'jedi+jedi': ['backs', 'push'],
  'mando+mando': ['cross'],
  'trooper+trooper': ['barrage'],
};
export const pairKey = (a, b) => [a, b].sort().join('+');

/* SOLO: the hero's apprentice or a squadmate has the other half (allies/apprentice.js, allies/squad.js).
   ally: who it takes (apprentice: the Padawan or the foundling; squad: any squadmate). */
export const SOLO = {
  jedi: [{ k: 'pin', ally: 'squad' }, { k: 'push', ally: 'apprentice' }, { k: 'backs', ally: 'any' }],
  mando: [{ k: 'cross', ally: 'any' }, { k: 'mark', ally: 'any' }],
  trooper: [{ k: 'sweep', ally: 'squad' }, { k: 'barrage', ally: 'squad' }, { k: 'mark', ally: 'squad' }],
};
