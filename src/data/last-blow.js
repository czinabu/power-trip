// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST BLOW, as data (boss/last-blow.js runs it): a final boss who is beaten goes down on his knees and stays there, and
// the fight waits on you. Every boss on the final boss layer (boss/finale.js) gets it, in every mode; add a hero's finish or
// a new boss's words here and in his definition (data/bosses.js: beatenLine, fallLine, spareLine).

export const LAST_BLOW = {
  kneel: 1.0,      // s he takes to come down before he waits on you (the kill cam's shots of it, if they play, go first)
  reach: 4.8,      // m: how close to stand to end it, or to spare him (more than he is kept off by while he waits, data/stand-clear.js: you may have been stepping back)
  gap: 0.35,       // m past his body a hero is kept off him while they end it, and after
  turn: 3.2,       // rad/s: how fast the hero comes round to face him while the kill cam shows his fall
  // a press counts once the prompt has been up `ready` s and the button has been still for `quiet` s, so the mash that
  // brought him down never decides for you; after `patience` s of the prompt any press does
  ready: 0.8, quiet: 0.35, patience: 2.5,
  hold: 1.0,       // s F is held to spare him (let go early and it runs back)
  // he waits for as long as you like in the story. Where nobody should be kept standing about he falls on his own after:
  alone: { sandbox: 20, coop: 30 },   // s, on the training floor · with others in the fight
  after: { strike: 1.9, spare: 2.6, lower: 0.3, back: 0.2 },  // s from the blow, or from the weapon coming down, until the fight is over · s before the end
                   // of the blow's swing the blade is lowered from · s after it that they step back off him with it (data/stand-clear.js fell)
  /* EACH HERO'S FINISH. wait: s at most for whatever he was in the middle of to run out first
     jedi      his form's own killing cut (the last beat of its saber finisher: data/finishers.js), `slow` × as long: a
               blow that is meant. Holstered, he draws first (`draw` s). The Mandalorian's Darksaber in hand does the same
     mando     the blade out of the vambrace (player/mando/melee.js)
     trooper   the gun raised and held on him `time` s (`at`: the share of it when it fires), one shot (player/trooper/setups.js) */
  finish: { wait: 0.7, jedi: { slow: 1.55, draw: 0.45 }, trooper: { time: 1.15, at: 0.62 } },
  /* THE FALL, from his knees (rock, hold, land: s from the blow): rocked back by it, a breath held, then over he goes.
     back / down: rad from upright · arch: how far the blow bends him back at the waist (as `pose`) · roll: rad he turns onto his
     side · slide: m he goes over by · lift: m his body rides up off the floor, so it lies on it */
  fall: { rock: 0.16, hold: 0.42, land: 1.0, back: -0.08, arch: -0.5, down: 1.46, roll: 0.3, slide: 0.35, lift: 0.1 },
  /* WHOSE FATE THE STORY ASKS ABOUT (boss id, the same as his story's last choice: data/campaign-jedi.js and the others): the
     answer that is a blow, and the one that spares him. No entry (Darth Kharel), or no story round him: only the blow */
  fates: { vexis: { strike: 'ended', spare: 'vael' }, magistrate: { strike: 'ended', spare: 'judged' }, marshal: { strike: 'ended', spare: 'home' } },
  // on his knees: how far he is bent over at the waist (0 upright .. 1 doubled over), how it rides his breath, and spared
  pose: { lean: 0.5, breath: 0.05, rate: 1.9, bow: 1.1 },
  /* THE VIEW WHILE HE WAITS (with KILL CAM on): the two of you side by side in the picture. angs: rad he stands off to one side of
     the way it looks, the first that nothing stands in the way of · dist: m behind the point `mid` of the way from you to him,
     and `look` m up, that it looks at · ups: m over your feet (the next one up where a crate or a step hides him) · in / out: s
     to ease in as you walk up, and to let go · away: rad of looking away from him that lets it go · own: share of your own
     look that still turns it */
  view: { angs: [0.95, 0.62, 1.4, 1.9], dist: 4.4, mid: 0.42, look: 0.85, ups: [1.75, 2.7], in: 1.1, out: 0.6, away: 0.95, own: 0.35 },
  // the prompt's words where the choice has none of its own (its options' labels come first)
  words: { strike: 'END IT', spare: 'SPARE HIM', far: 'GO TO HIM' },
};
