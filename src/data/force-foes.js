// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW FOES TAKE A FORCE POWER (enemies/brace.js) — a power that works every time on everyone is the only one worth casting,
   so the ones who know the Force learn from it, and the ones too big to throw still show it landed. */
export const FORCE_FOES = {
  /* DIGGING IN: a skilled blade is thrown in full by the first shove. Within `memory` s of the last one the second only
     skids it (`reel` s of stumbling), and from the third on it is braced: it slides `give` m behind its blade and fights
     on. Breaking its guard clears it. A Repulse is never fully braced. Blasts that would floor it count as shoves too. */
  brace: { memory: 6, reel: 0.8, give: 0.55, hold: 0.7 },
  /* A BRUTE too heavy to throw gives at least `step` m and drops its arm for `reel` s, which breaks a wind-up; it can't be
     made to again for `poise` s (until then it only gives ground). */
  brute: { step: 0.8, reel: 0.8, poise: 3 },
  /* THE CEILING (Caleb, 2026-12-30: how powerful should the top really be): one cast wins a moment, never the whole fight. Whoever a
     Push or a Pull has put on his back has his feet set for `time` s from then: another only skids him, so a squad can't be kept on
     the floor. A Repulse, a Jump Attack or a wall still floors him. */
  footing: { time: 4.5 },
  // a thrown saber met by a ready skilled guard: batted home, for this share of the guard
  bat: 0.45,
  /* JUDGEMENT: the first foe takes it in full, each link after it `link` of that. A skilled guard facing the storm catches
     it: `through` of the damage lands, and every tick eats `strain` of the guard until it breaks. A brute takes `heavy` of it: even at the top one cast leaves him standing. */
  judge: { link: 0.5, heavy: 0.6, through: 0.35, strain: 0.055 },
  /* REPULSE: a body it hurls hits what it is thrown into. For `time` s after the blast, meeting a wall or another foe at
     over `speed` m/s does `dmg` × the blast's damage to it (and to the foe it hit, who staggers), once each. */
  hurl: { time: 1.3, speed: 4.5, dmg: 0.8, reach: 1.5 },
  /* PULLED OFF ITS FOOTING: a skilled blade a Pull drags in (the first in a while, not one it has dug in against) can't turn the next cut from
     the front for `open` s. It counts as an opening made by pressure, not a broken guard (data/duel.js press.wound). */
  pull: { open: 1.2 },
  /* INTO A WALL: a foe a Push drives into a wall, a crate or the arena's edge at over `speed` m/s within `time` s is stunned
     against it for `stun` s (long enough to walk up and finish it) and takes `dmg`. A skilled blade is only caught like that
     once in `again` s: after that it takes the knock and keeps its feet. */
  wall: { time: 1.1, speed: 3, stun: 2.4, dmg: 10, again: 20 },
  /* CATCH: roll or dash at your thrown saber within `reach` m once it is `min` m out and it is back in the hand, straight
     into a rising cut (× `dmg`, `knock` floors a light foe); `cd` of the throw's cooldown is left. */
  catch: { reach: 3, min: 3, dmg: 1.35, knock: 18, cd: 0.5 },
  /* BARRIER (player/jedi/ward.js): the shove as it goes up staggers `reel` s and floors nobody; a melee blow met in the first
     `catch` s goes back at whoever swung it (`back` × the blow, never less than `min`), and one landing later jars an ordinary
     foe (`jar`, its knock). A bolt within `reach` m stops `give` m further in (never nearer than `near`), `most` at a time. Thrown back they
     fly at `speed`, at foes within `far` m whose bearing is inside `cone` (a cosine) of the aim, for config's `sendDmg`, or
     `bolt` for one stopped in that first beat. */
  barrier: { reel: 0.7, catch: 0.25, back: 1.5, min: 24, bolt: 38, jar: 12, reach: 3.6, give: 0.6, near: 1.5, most: 12, speed: 62, far: 40, cone: 0.5 },
};
// the powers as the co-op link names them (net/run.js queueHit): a guest's cast is judged on the host's foes the same way
export const POWER_IDS = ['', 'push', 'pull', 'judge', 'repulse', 'barrier', 'grasp', 'drain'];
