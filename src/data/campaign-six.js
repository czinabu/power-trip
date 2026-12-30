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
  { id: 'other-door', act: 0, kind: 'mission', mission: 'other-door', world: 'UNDER THE TEMPLE, JEDHA',
    title: 'THE OTHER DOOR',
    brief: ['Tonight the Empire takes the temple on Jedha. Ilsa will open the front of it.', 'You are going under it. There is an older door down there, and I want it shut until I come.'],
    talk: { lines: [[SIX_VOICE, 'Seven has never done anything like this. You have.'], [YOU, 'They were kind to her.'], [SIX_VOICE, 'They were kind to a good many children. Ask them how many they kept.']] },
    lines: { chapter: ['Nobody up there may know you were here. Nor the Empire.'], clear: [] } },
  { id: 'ash-road', act: 0, kind: 'mission', mission: 'ash-road', world: 'MUSTAFAR',
    title: 'THE ASH ROAD',
    brief: ['The ship put them down at the end of the road. They have to walk the rest. Everybody I ever brought home has walked it.', 'You will walk in front.'],
    talk: { lines: [[YOU, 'They are frightened of me.'], [SIX_VOICE, 'So were you, of me. You kept up.'], [YOU, 'You had the only light.'], [SIX_VOICE, 'Yes.']] },
    lines: { chapter: ['There is a river at the end of it. You remember the river.'], clear: [] } },
  { id: 'seven', act: 0, kind: 'mission', mission: 'seven', world: 'THE ACADEMY, MUSTAFAR',
    title: 'SEVEN',
    brief: ['Seven goes out in the morning, behind a mask. The Empire wants an Inquisitor it can point at, and it may have her. It may not have you.', 'She has a count in her hands that somebody out there has heard. See that nobody hears it again.'],
    talk: { lines: [[YOU, 'You want me to fight her.'], [SIX_VOICE, 'I want you to finish teaching her. You put the wait in it.'], [YOU, 'It kept her alive.'], [SIX_VOICE, 'It will get her known.']] },
    lines: { chapter: ['Go through the long room first. They sleep better when one of us has walked past.'], clear: [] } },
  { id: 'wardens-clerk', act: 0, kind: 'mission', mission: 'wardens-clerk', world: 'TESSARIL, THE INQUISITORS\' PRISON MOON',
    title: 'THE WARDEN\'S CLERK',
    brief: ['The Empire keeps children on a moon called Tessaril until a ship comes for them. Some of them are gone before it does, and nobody there has noticed.', 'They are not coming to me. Find whoever is that good at it, and bring them home.'],
    talk: { lines: [[YOU, 'Whoever it is, they are getting them out.'], [SIX_VOICE, 'Out to where? Children who are let go of do not land anywhere, Six. You know that.'], [YOU, 'And if they don\'t want to come?'], [SIX_VOICE, 'You didn\'t, at first.']] },
    lines: { chapter: ['The Warden there reports to people who would like to know about you. It must not see you.'], clear: [] } },
];

/* WHAT YOU ARE ASKED (game/choices.js). On the meter these read HOLD ON and LET GO, and neither is called good */
export const SIX_CHOICES = [
  { id: 'daybook', after: 'other-door', default: 'took', title: 'THE DAYBOOK', stake: 'Four more names with a line through them, and the shelves are burning.',
    options: [ { key: 'took', label: 'TAKE IT', line: 'Somebody finally comes for them. It is Vexis.' },
               { key: 'burned', label: 'LEAVE IT TO BURN', line: 'He never finds them. Neither does anybody else.' } ] },
  { id: 'bex', after: 'ash-road', default: 'carried', title: 'BEX', stake: 'One child on the stone, and eight more standing in the heat.',
    options: [ { key: 'taught', label: 'TEACH BEX TO BE ANGRY', line: 'Bex walks across alone, and will never be only a child again.' },
               { key: 'carried', label: 'CARRY BEX', line: 'It takes longer. The others have to wait in the heat.' } ] },
  { id: 'clerk', after: 'wardens-clerk', default: 'dragged', title: 'THE CLERK', stake: 'The children only slip out while he is at his desk. Sooner or later somebody will check his sums.',
    options: [ { key: 'dragged', label: 'DRAG HIM OUT', line: 'He lives, and the numbers stop changing.' },
               { key: 'left', label: 'LEAVE HIM AT HIS DESK', line: 'More children slip out. One day the Empire catches him.' } ] },
];

/* WHAT IT TEACHES, AND WHEN: the Jedi's climb (data/store.js, data/force-level.js, data/forms.js) names the Jedi's chapters. Here is
   which of Six's stands for each, so one list of powers serves both. One with no chapter yet waits for it. */
const CLOSES = {
  siege: 'quiet-ship', archive: 'quiet-ship', 'trial-first': 'other-door', 'trial-acrobat': 'ash-road', 'trial-knight': 'seven', jakku: 'wardens-clerk',
};
export const closesFor = (id) => CLOSES[id] || 'later';
