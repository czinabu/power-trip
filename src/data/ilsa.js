// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ILSA VENN'S SWORDPLAY, and what it gives away. Edit freely.
//
// HER RUN (game/her-run.js): two quick cuts, a held breath with the blade up, and then the third. "One. Two. And wait for
// it." She teaches it to you the night before the siege; the Inquisitor in the vault opens with it, and that is the only
// thing that says who is under the mask. On the temple steps she gives you the third one, and she does it again to Vexis.
//   close    s she may take to get to you · reach: how near she comes, as a share of her blade's
//   wind     s each cut takes to come (the third's is after the wait)
//   wait     s the blade hangs up there: swing early and it costs you
//   ward     × the damage she takes while she is at it
//   open     s she is wide open for once you have met the third (turned aside or slipped; a held guard is worth `held` of it)
//   again    s before she tries it again
// An objective's `run` (data/missions.js) says when: { marks: [share of her health…], teach: true: counted out loud,
// know: where the Jedi of the story sees who it is, or tells her so (RUN_SAID.knows), waits: [share of `wait`, for each time she
// does it], words: [{ before, met, early }, each [who, line]] said in place of the lesson (data/seven.js) }
export const HER_RUN = {
  close: 4, reach: 0.8, wind: [0.42, 0.3, 0.26], wait: 0.85, ward: 0.3, open: 2.6, held: 0.55, again: 7,
};
export const COUNT = ['ONE', 'TWO', 'WAIT FOR IT', 'THREE'];
export const RUN_SAID = {
  // the night before: she tells you how to beat it, because you are friends and it is late
  teach: 'One. Two. And wait for it...',
  early: 'Three. You always go early.', met: 'Three. Good. You waited.',
  tip: ['HER RUN', 'Two quick cuts, a breath, and then the third. Turn the third aside and she is open.'],
  // where you see who it is, or say so: you as the third one is met (`said`), and her once she has stopped dead
  knows: {
    vault: { said: ['One. Two. And wait for it.', 'Ilsa?'], her: 'You took your time.' },
    dock: { said: ['Seven is a number. Your name is Ilsa.'], her: 'Do not call me that.' },
  },
};
// how long she stands there with her blade down when you say her name (s)
export const CAUGHT = { still: 2.6 };
