// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ============================================================
   CROSSED OUT: the campaign from the Sith side (game/six-run.js starts it, game/campaign.js runs it like any other)
   ============================================================
   You are SIX (data/six.js), the child Master Vael hid in a farmhouse, wrote off as lost and never came back for. Darth Vexis did
   come. Same year as the other three stories, seen from the other side of the same doors.

   What it is about: the light lets go and the dark holds on, and each has a price. No answer in it is marked good or evil.
   Two things nobody may say until late: that it was Vael who hid Six, and how long Vexis had been watching the lamp. Taking
   children is never excused, by anybody who should know better.

   It comes a few chapters at a time. The last one there is closes like any other, and the run waits there (game/six-run.js), so a
   save goes on by itself when the next chapter is added to the end of the list. One hero, alone: no squad, no apprentice, no co-op yet. */

export const SIX_VOICE = 'DARTH VEXIS';
const YOU = 'YOU';

export const SIX_ACTS = [
  { title: 'WRITTEN OFF', open: 'Eight years after the lamp, there are nine more who were put down as lost.' },
];

export const SIX_CHAPTERS = [
  { id: 'the-lamp', act: 0, kind: 'mission', mission: 'the-lamp', world: 'A FARMHOUSE, EIGHT YEARS AGO', prologue: true, steps: 0, silent: true,
    title: 'THE LAMP', brief: ['Somebody told you to keep the lamp lit until they came back.'], lines: {} },
  { id: 'quiet-ship', act: 0, kind: 'mission', mission: 'quiet-ship', world: 'A SHIP ON NO LIST',
    title: 'THE QUIET SHIP',
    brief: ['There is a ship that answers no calls and is on no list. It has nine children in it. Bring me all nine.'],
    talk: { lines: [[SIX_VOICE, 'It gives no name and asks for none. That is how I knew to look.'], [YOU, 'How many aboard?'], [SIX_VOICE, 'Nine I want. The rest is up to you.']] },
    lines: {
      chapter: ['They take the ones nobody will ask after. You know how that is done.'],
      clear: [],
    } },
];

/* WHAT IT TEACHES, AND WHEN: the Jedi's climb (data/store.js, data/force-level.js, data/forms.js) names the Jedi's chapters. Here is
   which of Six's stands for each, so one list of powers serves both. One with no chapter yet waits for it. */
const CLOSES = {
  siege: 'quiet-ship', archive: 'quiet-ship',
};
export const closesFor = (id) => CLOSES[id] || 'later';
