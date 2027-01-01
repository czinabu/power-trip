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
   save goes on by itself when the next chapter is added to the end of the list. No squad, no apprentice. The first eleven chapters are for
   one player; from the wall on (`partyReady`) it can be hosted, and a guest comes as whoever they are, with their own powers. */

import { KEEPER_FIGHTS } from './keeper.js';
import { SERA_FIGHTS, ILSA_FIGHTS } from './campaign-jedi.js';
import { KNIGHT_FIGHTS } from './door-six.js';
import { FIGHT } from './throne-six.js';

export const SIX_VOICE = 'DARTH VEXIS';
const YOU = 'YOU';

export const SIX_ACTS = [
  { title: 'WRITTEN OFF', open: 'Eight years after the lamp, there are nine more who were put down as lost.' },
  { title: 'WHOEVER RAN', open: 'Two people are out there who are better at hiding than I would like. One of them used to live here.' },
  { title: { by: 'wall', back: 'SOMEBODY IS COMING', away: 'WHOEVER IS LATE' }, open: { by: 'wall', back: 'The Empire has worked out that it is missing something, Six. We can\'t all be here when it comes to look.', away: 'There is somebody walking up the road to Longwater with a red blade. One. On foot.' } },
];
// Act II's pick (data/campaign.js ACT_TWO: every story's two pairs go by the same two names)
export const SIX_ACT_TWO = { lothal: 'Find out who is losing the Empire\'s prisoners on Tessaril', hoth: 'Go after the student who ran, among the wrecks on Jakku' };
export const SIX_ACT_TWO_LABEL = { lothal: 'THE CLERK FIRST', hoth: 'TOVE FIRST' };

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
  { id: 'wardens-clerk', act: 1, pair: 'lothal', kind: 'mission', mission: 'wardens-clerk', world: 'TESSARIL, THE INQUISITORS\' PRISON MOON',
    title: 'THE WARDEN\'S CLERK',
    brief: ['The Empire keeps children on a moon called Tessaril until a ship comes for them. Some of them are gone before it does, and nobody there has noticed.', 'They are not coming to me. Find whoever is that good at it, and bring them home.'],
    talk: { lines: [[YOU, 'Whoever it is, they are getting them out.'], [SIX_VOICE, 'Out to where? Children who are let go of do not land anywhere, Six. You know that.'], [YOU, 'And if they don\'t want to come?'], [SIX_VOICE, 'You didn\'t, at first.']] },
    lines: { chapter: ['The Warden there reports to people who would like to know about you. It must not see you.'], clear: [] } },
  { id: 'tove', act: 1, pair: 'hoth', kind: 'mission', mission: 'tove', world: 'JAKKU, THE STARSHIP GRAVEYARD',
    title: 'TOVE',
    brief: ['Three left us a year ago. She walked out through the gate, at night, and swept the road behind her.', 'The Empire has people looking for her on Jakku. Get there before they do, and bring her home.'],
    talk: { lines: [[YOU, 'You said she was dead.'], [SIX_VOICE, 'I said that she was gone. You were very upset.'], [YOU, 'She used to sit on the end of my bed.'], [SIX_VOICE, 'Then she will be glad that it is you.']] },
    lines: { chapter: ['The Empire doesn\'t know what she is. If it asks her nicely, it will know what we all are.'], clear: [] } },
  { id: 'quiet-house', act: 1, kind: 'mission', mission: 'quiet-house', world: 'THE HIGH CEDARS, THANE',
    title: 'THE QUIET HOUSE',
    brief: ['There is a house on Thane full of people like us. They take no side, and nobody has ever come for them.', 'The Empire is going to count what is in this mountain. Ask them if they would have nine children for a day.'],
    talk: { lines: [[YOU, 'Why would they?'], [SIX_VOICE, 'Because they are kind. Everybody says so.'], [YOU, 'You don\'t.'], [SIX_VOICE, 'I would like you to see it for yourself.']] },
    lines: { chapter: ['Ask nicely, Six. Then look at what they do.'], clear: [] } },
  { id: 'keeper', act: 1, kind: 'mission', mission: 'keeper', world: 'THE HIGH CEDARS, THANE',
    title: 'THE KEEPER',
    brief: ['There are three people by their fire who were followed, and a gate that does not shut.', 'She has taken her blade down off the shelf. She will want to know who you are when somebody hits you back.'],
    talk: { lines: [[YOU, 'You could have told me what I would see from up there.'], [SIX_VOICE, 'I told you to look.'], [YOU, 'She\'s old. I don\'t want to fight her.'], [SIX_VOICE, 'She wants to be fought, Six. It is a kindness. Be careful how much of one.']] },
    lines: { chapter: ['She will not come to you. Think about why.'], clear: [] },
    guests: [KEEPER_FIGHTS] },   // (from the duel on: `joins`, data/keeper.js)
  { id: 'empires-count', act: 1, kind: 'mission', mission: 'empires-count', world: 'THE ACADEMY, MUSTAFAR',
    title: 'THE EMPIRE\'S COUNT',
    brief: ['The Empire pays for this mountain, and today it is sending somebody to see what it gets for the money.', 'It knows about me, and it knows about Seven. It is going to go away not knowing about anybody else.'],
    talk: { lines: [[YOU, 'We could go up the road until they have gone.'], [SIX_VOICE, 'Nine children, in the ash, with a ship overhead?'], [YOU, 'Then where?'], [SIX_VOICE, 'Here. People seldom see what they have been told is not there.']] },
    lines: { chapter: ['If they find one of you, they find all of you. So be nobody, Six. You used to be very good at it.'], clear: [] } },
  { id: 'night-vael-came', act: 1, kind: 'mission', mission: 'night-vael-came', world: 'THE FORGE, MUSTAFAR',
    title: 'THE NIGHT VAEL CAME',
    brief: ['The thirty have been under this mountain for nine days. You have not asked me about them, and I have noticed.', 'Somebody is coming for them. I have known him for longer than you have been alive.'],
    talk: { lines: [[YOU, 'Do we stop them?'], [SIX_VOICE, 'No.'], [YOU, 'Then we let them go.'], [SIX_VOICE, 'I am letting them go. You are going to make sure that nobody finds out it was easy.']] },
    lines: { chapter: ['The nine are in the long room, and the door is shut. If you hear Bex counting, you are too close to the house.'], clear: [] } },
  { id: 'thirtieth-night', act: 1, kind: 'mission', mission: 'thirtieth-night', world: 'BELOW THE ACADEMY, MUSTAFAR',
    title: 'THE THIRTIETH NIGHT',
    brief: ['He has asked for nothing. He has only asked whether you had eaten.', 'Sit up with him tonight, Six. He will want to tell you something, and I would rather that you heard it from him than wondered.'],
    talk: { lines: [[YOU, 'You know what he\'s going to say.'], [SIX_VOICE, 'I know what I would say.'], [YOU, 'Will it be true?'], [SIX_VOICE, 'Oren does not lie. It has cost other people a great deal.']] },
    lines: { chapter: ['There is oil in the lamp. I filled it myself.'], clear: [] } },
  // (from here on, for a Six who went back: `when`, an answer the chapter needs. data/campaign.js chapterOrder)
  { id: 'whoever-stays', act: 2, when: { wall: 'back' }, kind: 'mission', mission: 'whoever-stays', world: 'THE ACADEMY, MUSTAFAR',
    title: 'WHOEVER STAYS',
    brief: ['The Empire sent men down my stairs, and they have not reported back. It will send more, and then it will send ships.', 'We are going to Exegol. I can\'t carry everybody, so I have asked One to come home.'],
    talk: { lines: [[YOU, 'You said that I would never have to meet One.'], [SIX_VOICE, 'I said that I hoped you wouldn\'t.'], [YOU, 'What does One do?'], [SIX_VOICE, 'What I can\'t.']] },
    lines: { chapter: ['Whatever One says to you today, Six, it will not be a lie. I would like you to remember that I warned you.'], clear: [] } },
  { id: 'black-ships', act: 2, when: { wall: 'back' }, kind: 'mission', mission: 'black-ships', world: 'THE ACADEMY GATE, MUSTAFAR',
    title: 'THE BLACK SHIPS',
    brief: ['It is the second night. Rua has asked you how many times you have looked at the road.', 'Harl has the window. Sefa has the lamp. Bex has counted, and there are nine.'],
    talk: { lines: [['HARL', 'What do we do if it\'s not him?'], [YOU, 'You stay inside.'], ['HARL', 'And what do you do?'], [YOU, 'I stay outside.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'twenty-seven-nights', act: 2, when: { wall: 'back' }, kind: 'mission', mission: 'twenty-seven-nights', world: 'THE CITADEL, EXEGOL',
    title: 'TWENTY-SEVEN NIGHTS',
    brief: ['Everybody has a bed, and it is quiet. The nine went to sleep holding on to each other\'s sleeves.', 'You have been saving a piece of chalk since the farmhouse.'],
    talk: { lines: [[SIX_VOICE, 'You haven\'t asked me what I did here for two nights.'], [YOU, 'No.'], [SIX_VOICE, 'You have been wanting to ask me something, Six. Since the road.'], [YOU, 'Go to bed.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'middle-road', act: 2, when: { wall: 'back' }, kind: 'mission', mission: 'middle-road', world: 'BEHIND THE CITADEL, EXEGOL',
    title: 'THE MIDDLE OF THE ROAD',
    brief: ['The Jedi are on the front stairs, and he has gone down to them. You are to take all nine out by the back.', 'It is one road. Everybody who has ever wanted these children has an army on one side of it or the other.'],
    talk: { lines: [['WEN', 'He knocked. Did you hear him? He\'s never done that.'], [YOU, 'I heard.'], ['WEN', 'What did he want?'], [YOU, 'He wanted to be let in.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'empty-chair', act: 2, when: { wall: 'back' }, kind: 'mission', mission: 'empty-chair', world: 'THE CITADEL, EXEGOL',
    title: 'THE EMPTY CHAIR',
    brief: ['The storm has stopped, and there is morning over the Citadel. Nobody here has seen one before.', 'One is somewhere inside, on the way to the chair. You told Harl that it would be no nights at all.'],
    talk: { lines: [['SEFA', 'If I turn it right down, it lasts longer. But then you can\'t see it from up there.'], [YOU, 'Leave it up.'], ['SEFA', 'Then you\'ll have to be quick.'], [YOU, 'I know.']] },
    lines: { chapter: [], clear: [] } },
  // THE SWITCH: from here on, for a Six who walked away. The Jedi's second half, from the side of somebody they have no reason to trust
  { id: 'open-door-six', act: 2, when: { wall: 'away' }, kind: 'mission', mission: 'open-door-six', world: 'LONGWATER, THE HIDDEN PATH\'S LAST PORT',
    title: 'THE OPEN DOOR', voice: 'COMMANDER SEXTON',
    guests: [{ ...KNIGHT_FIGHTS, joins: { at: 1, from: [1.6, 30] } }, { ...SERA_FIGHTS, joins: { at: 3, from: [3.4, 33] } }],
    brief: ['You walked for two days, and then you paid somebody. There is a port on a lake that the Empire is only just finding out about.', 'You have a red blade, and nine names, and nobody there has any reason to listen to you.'],
    lines: { chapter: [], clear: [] } },
  { id: 'jedha-six', act: 2, when: { wall: 'away' }, kind: 'mission', mission: 'jedha-six', world: 'JEDHA, THE TEMPLE AT NIGHT',
    title: 'RETURN TO JEDHA', voice: 'ILSA VENN',
    guests: [{ ...ILSA_FIGHTS, joins: { at: 1, from: [1.6, 20] } }, { ...KNIGHT_FIGHTS, joins: { at: 1, from: [-1.6, 21] } }],
    brief: ['You told them about a gate under their own temple. They have only just finished burying people there.', 'Somebody asked to go up ahead of the others. She said that you would know her by the way she counts.'],
    talk: { lines: [['THE KNIGHT', 'You\'ve been putting that off since the lake.'], [YOU, 'What?'], ['THE KNIGHT', 'Asking me what she said about you.'], [YOU, 'What did she say?'], ['THE KNIGHT', 'Ask her.']] },
    lines: { duel: [['THE ECHO', 'You counted them on your way out. How many was it?'], [YOU, 'Nine.']].map(([who, say]) => ({ who, say })), chapter: [], clear: [] } },
  { id: 'spearhead-six', act: 2, when: { wall: 'away' }, kind: 'mission', mission: 'spearhead-six', world: 'EXEGOL, THE ROAD TO THE CITADEL',
    title: 'SPEARHEAD', voice: 'GENERAL KAST',
    guests: [{ ...KNIGHT_FIGHTS, joins: { at: 1, from: [1.6, 44] } }, { ...ILSA_FIGHTS, joins: { at: 1, from: [-1.6, 45] } }],
    brief: ['Everybody who ever came through Longwater is on this road tonight, and somebody has written all of them down.', 'There is a lamp in a window of the Citadel, high up on the right. It is lit every night, and it looks out this way.'],
    talk: { lines: [[YOU, 'It\'s Sefa\'s turn tonight.'], ['ILSA VENN', 'You can tell?'], [YOU, 'It\'s in the middle of the window. Ivo always puts it down crooked.'], ['ILSA VENN', 'I never noticed.'], [YOU, 'You never had to light it.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'chains-six', act: 2, when: { wall: 'away' }, kind: 'mission', mission: 'chains-six', world: 'EXEGOL, THE CITADEL',
    title: 'VAEL\'S CHAINS', voice: 'ILSA VENN',
    guests: [ILSA_FIGHTS, KNIGHT_FIGHTS],
    brief: ['He has put Master Vael where nobody could miss him, on a chain in front of the throne.', 'The children are up in the stands. Nine of them went to sleep one night, and you were gone in the morning.'],
    lines: { chapter: [], clear: [] } },
  { id: 'throne-six', act: 2, when: { wall: 'away' }, kind: 'mission', mission: 'throne-six', world: 'EXEGOL',
    title: 'THRONE OF EXEGOL', voice: 'THE KNIGHT',
    guests: [ILSA_FIGHTS, KNIGHT_FIGHTS],
    brief: ['Everybody is out, and nobody has asked you to go back in.', 'He is sitting up there with the door open. He has been waiting for you, and he has never once told you how long.'],
    lines: { ...FIGHT, chapter: [], clear: [] } },
  // ...and how it ends on that side, by what became of him (data/crossed-ends.js)
  { id: 'thirty-nights', act: 2, epilogue: true, when: { wall: 'away', vexis: 'vael' }, kind: 'mission', mission: 'thirty-nights', world: 'A CELL UNDER THE TEMPLE, JEDHA',
    title: 'THIRTY NIGHTS',
    brief: ['Vael carried him down off the throne, and nobody helped, because he asked them not to.', 'He has a room with a door that locks, and a passage outside it. It has been thirty nights.'],
    lines: { chapter: [], clear: [] } },
  { id: 'other-side', act: 2, epilogue: true, when: { wall: 'away', vexis: 'ended' }, kind: 'mission', mission: 'other-side', world: 'A FARMHOUSE ON AN EMPTY ROAD',
    title: 'THE OTHER SIDE OF THE WALL',
    brief: ['Nobody at the temple knew where to put him, so you brought him here, and dug it yourself.', 'The nine have been in the house for a week. Somebody came up the road this afternoon with a book under his arm.'],
    lines: { chapter: [], clear: [] } },
  // HOW IT ENDS, by the answer to the chair: no number on it, only EPILOGUE (data/last-lamp.js)
  { id: 'lamp-citadel', act: 2, epilogue: true, when: { wall: 'back', chair: 'sat' }, kind: 'mission', mission: 'lamp-citadel', world: 'THE CITADEL, EXEGOL',
    title: 'THE LAMP BY THE DOOR',
    brief: ['The nine came up by the stairs, with the lamp in front of them, and nobody in the Citadel has been left alone since.', 'It has been thirty nights. It talks to you in most of them.'],
    lines: { chapter: [], clear: [] } },
  { id: 'lamp-road', act: 2, epilogue: true, when: { wall: 'back', chair: 'broke' }, kind: 'mission', mission: 'lamp-road', world: 'A FARMHOUSE ON AN EMPTY ROAD',
    title: 'THE LAMP IN THE WINDOW',
    brief: ['You came down before the oil went, and nobody had anywhere to go. Somebody knew of a house.', 'It has a table, one bed, and thirty marks on the wall. You have told everybody that you left on the way where it is.'],
    lines: { chapter: [], clear: [] } },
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
  { id: 'tove', after: 'tove', default: 'back', title: 'TOVE', stake: 'She will not come home. The Empire has found the wreck she sleeps in, and there will be more of them.',
    options: [ { key: 'back', label: 'BRING HER BACK', line: 'She is safe, and she is not free.' },
               { key: 'run', label: 'LET HER RUN', line: 'She is free, and the Empire is hunting her.' } ] },
  { id: 'wall', after: 'thirtieth-night', default: 'back', title: 'THE WALL', stake: 'Twenty-seven marks. He stood out here from the third night, and he let you think that nobody was coming.',
    options: [ { key: 'back', label: 'GO BACK', line: 'Nine children are asleep in his house. You stay for them.' },
               { key: 'away', label: 'WALK AWAY', line: 'Not one more night in his house. The nine wake up without you.' } ] },
  { id: 'chair', after: 'empty-chair', default: 'broke', title: 'THE CHAIR', stake: 'Sixty people in the Citadel, nine on a field, and something under the chair that would like to talk to one of you.',
    options: [ { key: 'sat', label: 'SIT IN IT', line: 'They stay together, and nobody dares to touch them. It has somebody to talk to.' },
               { key: 'broke', label: 'BREAK IT', line: 'Nobody ever sits over them again. They scatter, and some of them won\'t get far.' } ] },
  { id: 'blade', after: 'spearhead-six', default: 'red', title: 'THE RED BLADE', stake: 'It was blue once. You hurt it until it went the way you felt. Nine children know you by it.',
    options: [ { key: 'red', label: 'LEAVE IT RED', line: 'You did this, and you won\'t hide it. The nine will know who it is.' },
               { key: 'white', label: 'LET IT GO', line: 'It gives everything back, and it hurts. It has no colour after that.' } ] },
  { id: 'vexis', after: 'throne-six', default: 'ended', title: 'DARTH VEXIS', who: 'MASTER VAEL', stake: 'He came for you when nobody else did. He did the same to you as he did to them.',
    lines: ['He\'s beaten. I won\'t ask you for him. I haven\'t the right.', 'But if you leave him here alive, I\'ll carry him.'],
    options: [ { key: 'vael', label: 'GIVE HIM TO VAEL', line: 'He lives, behind a door, and somebody sits outside it every evening.', short: 'He lives, behind a door, and Vael sits outside it.' },
               { key: 'ended', label: 'END IT', line: 'Nobody ever waits outside a wall for him again.' } ] },
];

/* WHAT IT TEACHES, AND WHEN: the Jedi's climb (data/store.js, data/force-level.js, data/forms.js) names the Jedi's chapters. Here is
   which of Six's stands for each, so one list of powers serves both. One with no chapter yet waits for it. */
const CLOSES = {
  siege: 'quiet-ship', archive: 'quiet-ship', 'trial-first': 'other-door', 'trial-acrobat': 'ash-road', 'trial-knight': 'seven', jakku: 'wardens-clerk', mustafar: 'quiet-house', chase: 'keeper', 'return': 'empires-count',
  'thirtieth-night': 'thirtieth-night',   // (the second capstone: data/skills.js CAPSTONES)
};
export const closesFor = (id) => CLOSES[id] || 'later';
// CO-OP: everything after the choice at the wall can be hosted (net/foes.js runKind, ui/menus.js)
export const partyReady = (c) => !!(c && c.when);
// ...and a guest of it is never handed Six's climb but their own: all that the other three stories hand out by then, and the last of it as
// the chapters go by (how many of Six's have to be behind them: game/flow.js chapterClosed)
const GUEST_WAITS = { spearhead: 2, chains: 3, exegol: 5 };
export const guestHolds = (id, done) => done >= (GUEST_WAITS[id] || 0);
