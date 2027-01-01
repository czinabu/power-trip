// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KEEPSAKES: what a story leaves in the hero's hands. A big moment of a campaign, or a choice, leaves one object with its
// history written on it. It is kept on the hero's profile (game/keepsakes.js), stands on a shelf in the home of its hero, and can be
// picked up and turned over on PROFILE > KEEPSAKES. It gives nothing but itself: no power, no rank XP, no look.
// Edit the words freely. Plain data and no imports, so tests read it too.
//
//   id      its own name in the record; never change one, a player's record holds it
//   after   the chapter whose close leaves it (data/campaign.js ids) · made: the Jedi's saber ceremony leaves it instead
//   gear    its model (tools/blender/gear/keepsakes.py, `keep-<gear>`); 'saber' and 'smallhelm' are the game's own
//   name, where, lines, gear: plain, or by a choice of the story: { by: <choice>, <answer>: …, else: … }. `else` is what
//           is told when the answer isn't known (a player from before keepsakes): it must be true either way
//   later   lines the story adds once a later chapter has closed: { after: <chapter>, line }. A line that doesn't fit the
//           answers so far is left out
// A STORY'S keepsakes go by whose story it is, not by who plays: a co-op guest is given the host's, because they were there.

export const KEEPSAKE_WORDS = {
  page: 'KEEPSAKES',
  kicker: 'YOU KEPT SOMETHING',
  again: 'IT WENT ANOTHER WAY',   // (a story played again with another choice: another object stands there now)
  stands: 'It stands on your shelf at home. PROFILE > KEEPSAKES to look at it again.',
  waits: 'STILL AHEAD',
  waitsLine: { jedi: 'Something in the Jedi\'s story will leave this place filled.', mando: 'Something in the Mandalorian\'s story will leave this place filled.', trooper: 'Something in the trooper\'s story will leave this place filled.' },
  others: 'FROM A FRIEND\'S STORY',
  othersLine: 'You were there when these were won.',
  turn: 'Drag to turn it',
  build: 'BUILD IT BY HAND',
  again2: 'BUILD IT AGAIN',
  unbuilt: 'The one on your belt was put together in a hurry. A Jedi builds their own, once, on their knees, with nothing but the Force to hold the pieces.',
  notYet: 'You build it in the Jedi\'s story, at the end of The Burning Archive.',
  notNow: 'Build it between runs, here or at the saber forge.',
  head: 'Six places, for what your story leaves in your hands. Each one keeps how you came by it.',
  many: 'What your story left you',   // (the hub's guide, of more than one at once: `… stands on your shelf now.`)
};

export const KEEPSAKES = {
  // ---------------- THE LEDGER OF NAMES ----------------
  jedi: [
    { id: 'blade', after: 'last-lesson', gear: 'blade', name: 'ILSA\'S TRAINING BLADE', where: 'The temple dojo, Jedha',
      lines: ['You beat her with it still in her hand. It was the only round she ever lost to you.', 'She hung it on your hook that night instead of her own, and went out. You thought she had been careless.'],
      later: [
        { after: 'archive', line: 'You knew her in the vault, mask and all, by the way she stood. You learned to fight against this blade.' },
        { after: 'chase', line: { by: 'ilsa', spared: 'She saw it on your shelf and said nothing. She has not asked for it back.', struck: 'Nobody will come and ask for it back.' } },
        { after: 'exegol', line: { by: 'ilsa', spared: 'You gave it back to her on the temple steps, a year late. She hung it up here again. She says it is a loan.', struck: 'You showed the class her run with it. Two of them can nearly wait for the third.' } } ] },
    { id: 'saber', made: true, gear: 'saber', name: 'YOUR LIGHTSABER', where: 'Jedha',
      lines: ['You built it yourself, on your knees on the bare floor, with no hand on it but your own.', 'Master Vael stood by. He only spoke when it was lit.'],
      later: [
        { after: 'refuge', line: 'It held the last ship\'s ramp before it was a day old.' },
        { after: 'exegol', line: { by: 'vexis', vael: 'It put Darth Vexis on his knees, and then you switched it off.', ended: 'It ended Darth Vexis on his own throne.', else: 'It broke Darth Vexis in front of his own throne.' } } ] },
    { id: 'ledger', after: 'archive', gear: { by: 'ledger', burned: 'corner', else: 'page' }, where: 'The vault under the archive, Jedha',
      name: { by: 'ledger', burned: 'THE LEDGER\'S LAST CORNER', else: 'A PAGE OF THE LEDGER' },
      lines: { by: 'ledger',
        saved: ['One leaf of the Ledger of Names tore loose as you carried it up out of the fire.', 'Fourteen children, hidden before you were a Knight. Every name can still be read.'],
        burned: ['You burned the Ledger of Names, twenty years of children\'s names, so that nobody could ever use it.', 'This corner of the cover would not burn.'],
        else: ['One leaf of the Ledger of Names, torn loose the night the archive burned.', 'Fourteen children, hidden before you were a Knight. Every name can still be read.'] },
      later: [
        { after: 'chase', line: { by: 'ledger', saved: 'Ilsa stole the book from the refuge. She never knew it was a page short.', burned: 'Vexis searched for it for months. He never read one name.' } },
        { after: 'exegol', line: { by: 'ledger', saved: 'The book is back in the archives. You have started with the names on this page.', burned: 'Somewhere there are children nobody is looking for. You keep this so that somebody remembers them.' } } ] },
    { id: 'doll', after: 'lothal', gear: 'doll', name: 'A RAG LOTH-CAT', where: 'The pens, Tessaril',
      lines: ['Sera counted the children twice, and you were one short. She was at the back of the last block, holding this.', 'It is sewn out of a prison blanket. She put it in your hand on the ramp, so you would not be frightened on the way home.'],
      later: [{ after: 'chains', line: 'Forty more came out of the Citadel\'s stands. She was at the gate to meet them.' }] },
    { id: 'clasp', after: 'mustafar', gear: 'clasp', name: 'MASTER VAEL\'S CLASP', where: 'The Ember Academy, Mustafar',
      lines: [{ by: 'general', struck: 'Sexton\'s men found it on the academy floor, with the pin torn out. Vael went after Vexis alone, and this is what was left.', else: 'Kast\'s troopers found it on the academy floor, with the pin torn out. Vael went after Vexis alone, and this is what was left.' }, 'He had worn it since before the Purge.'],
      later: [{ after: 'chains', line: 'You gave it back to him when his chains came off. He closed your fingers round it, and said he had a new cloak in mind.' }] },
    { id: 'crystal', after: 'chase', gear: { by: 'ilsa', struck: 'redhilt', else: 'crystal' }, where: 'The docks, Khel Dar',
      name: { by: 'ilsa', struck: 'THE SEVENTH BLADE', else: 'ILSA\'S CRYSTAL' },
      lines: { by: 'ilsa',
        spared: ['She was on her knees, and you let her up. On the way back to the ship she took the red blade apart and gave you the stone out of it.', 'It bled for years. It is clearing, slowly, from one end.'],
        struck: ['She was on her knees, with this out of her reach.', 'It is what they gave her in place of a name. You have never lit it.'],
        else: ['It came out of the red blade she carried for Vexis, the day you ran her down on the docks.', 'It bled for years. It is clearing, slowly, from one end.'] },
      later: [{ after: 'exegol', line: { by: 'ilsa', spared: 'It is nearly half clear now. She checks.', struck: 'The younglings asked whose it was. You told them.' } }] },
  ],
  // ---------------- THE BROKEN COVERT ----------------
  mando: [
    { id: 'plate', after: 'finding', gear: 'plate', name: 'LOCKER ELEVEN', where: 'A wreck on the salt flats, Orvane',
      lines: ['There was a boy at the back of the locker, three years old, with a ship burning down around him.', 'The three small dents are from the inside. That is how you found him: he knocked.'],
      later: [
        { after: 'refuge', line: 'Eleven foundlings, the droid counted. It left with one.' },
        { after: 'mustafar', line: 'He was still knocking. A girl in the next cell heard it, and knocked back.' },
        { after: 'exegol', line: 'He has seen it on your shelf. He says he could get out of it by himself now.' } ] },
    { id: 'puck', after: 'siege', gear: 'puck', name: 'OSSIK\'S LAST PUCK', where: 'The cantina, Salt Hollow',
      lines: { by: 'ossik',
        trusted: ['Ten years of work came across Ossik\'s table on pucks like this one. The last was a lie, to keep you away from home for an hour.', 'You told him you would bring his daughter back anyway.'],
        marked: ['Ten years of work came across Ossik\'s table on pucks like this one. The last was a lie, to keep you away from home for an hour.', 'You put his name on the clan\'s list that night. You could have put it on this.'],
        else: ['Ten years of work came across Ossik\'s table on pucks like this one.', 'The last was a lie, to keep you away from home for an hour.'] },
      later: [
        { after: 'jakku', line: 'He told you where to look for the routes, and this time it was true.' },
        { after: 'mustafar', line: 'You brought Nell home out of the ice. The debt on this one is paid.' } ] },
    { id: 'horn', after: 'hoth', gear: 'horn', name: 'THE HOUNDMASTER\'S HORN', where: 'The holdfast, Thane',
      lines: ['Every hour it sounded, and every hour they came up the same lane. Then you put the Houndmaster down in front of Brakka\'s gate.', 'The three cuts in it are coverts. There was room left for a fourth.'],
      later: [{ after: 'exegol', line: 'Brakka\'s five foundlings have all tried to blow it. Only the smallest got a note out.' }] },
    { id: 'smiths', after: 'mustafar', gear: { by: 'smiths', buried: 'mould', else: 'hammer' }, where: 'The meltworks, Caldus',
      name: { by: 'smiths', buried: 'A MOULD FOR A SMALL HEAD', else: 'A HAMMER FROM CALDUS' },
      lines: { by: 'smiths',
        freed: ['You set the ship down and walked the smiths out across the ice, chained above the moulds one minute and free the next.', 'The first one out left this on the ramp. She said she was finished with it.'],
        buried: ['The ice closed over the meltworks, with the moulds in it, and with the smiths who poured them.', 'This half was already aboard. It fits a child of about six.'],
        else: ['It was on the ramp when you lifted off from Caldus, with the meltworks going under the ice behind you.', 'It has beaten out a hundred small helmets, and it will not beat out another.'] },
      later: [{ after: 'exegol', line: { by: 'smiths', freed: 'The Armorer has asked to borrow it twice. She has not said what for.', buried: 'Nobody makes his armour now. You keep this so that you do not have to wonder what it cost.' } }] },
    { id: 'eye', after: 'chase', gear: 'eye', name: 'VX-7\'S EYE', where: 'The spaceport, Khel Dar',
      lines: ['Skye took its core for what it knew. You took this.', 'It is the eye that stood outside the covert and counted your foundlings. The light in it is only the cell running down.'],
      later: [{ after: 'exegol', line: 'Rook turns it to face the wall whenever he goes past.' }] },
    { id: 'smallhelm', after: 'exegol', gear: 'smallhelm', name: 'THE HELMET THAT WASN\'T HIS', where: 'The iron throne, Duren',
      lines: { by: 'magistrate',
        judged: ['It was poured out of your covert\'s beskar and shut on Rook\'s head. You knelt down and took it off him, and it rolled to the foot of the throne.', 'It stood on the table when the Magistrate went before the clans. Nobody had to say what it was.'],
        ended: ['It was poured out of your covert\'s beskar and shut on Rook\'s head. You knelt down and took it off him, and it rolled to the foot of the throne.', 'The throne is empty. You kept this, so that nobody can say it never happened.'],
        else: ['It was poured out of your covert\'s beskar and shut on Rook\'s head.', 'You knelt down and took it off him, and it rolled to the foot of the throne.'] } },
  ],
  // ---------------- NO MORE ORDERS ----------------
  trooper: [
    { id: 'comm', after: 'order', gear: 'comm', name: 'THE COMM THAT STOPPED', where: 'A firebase in the jungle, the night of the order',
      lines: ['At midnight every comm in the company said the same thing. You put your boot on yours.', 'Vant and Brisk did the same. Nobody else did.'],
      later: [
        { after: 'refuge', line: 'Your chip had been switched off the night before. The boot was still your own idea.' },
        { after: 'exegol', line: 'The order never went out a second time. The clock still says midnight.' } ] },
    { id: 'ration', after: 'archive', gear: 'ration', name: 'WHAT VANT OWED BRISK', where: 'The garrison block, Vorran',
      lines: ['Brisk had been in a cell for a night, and the first thing he asked for was the ration bar Vant owed him.', 'Vant paid up on the gunship. Brisk took one bite, said it was stale, and gave it to you to hold until they settled it.'],
      later: [{ after: 'exegol', line: 'They have not settled it.' }] },
    { id: 'file', after: 'refuge', gear: 'file', name: 'YOUR OWN FILE', where: 'The Halcyon, adrift',
      lines: { by: 'halcyon',
        warned: ['The Halcyon fitted your chip and kept its trace. It runs for years, and then it goes flat, the night before the order. Somebody switched it off.', 'You read two hundred other names out over that console before you pulled this one.'],
        left: ['The Halcyon fitted your chip and kept its trace. It runs for years, and then it goes flat, the night before the order. Somebody switched it off.', 'There were two hundred more on the shelf beside it. You left those.'],
        else: ['The Halcyon fitted your chip and kept its trace. It runs for years, and then it goes flat.', 'That was the night before the order. Somebody switched it off.'] },
      later: [
        { after: 'trial-knight', line: 'It was General Kast. She had time for three chips, and she chose the three of you because you asked questions.' },
        { after: 'exegol', line: { by: 'halcyon', warned: 'Forty-one brothers answered. They have all signed the back.', left: 'Brisk asked once whose files were on either side of it.' } } ] },
    { id: 'podplate', after: 'lothal', gear: 'podplate', name: 'THE PLATE OFF YOUR POD', where: 'The lower levels, Kamino',
      lines: ['CT-0452. Before you had a name it was all anybody called you, and it was bolted to the glass you were grown behind.', 'The pod next to yours was the Marshal\'s. The sea has them both now.'],
      later: [{ after: 'trial-acrobat', line: 'He was first in the batch. You were second, until today.' }] },
    { id: 'vorn', after: 'jakku', gear: { by: 'vorn', took: 'cuffs', else: 'bars' }, where: 'The chip foundry',
      name: { by: 'vorn', took: 'THE CUFFS VORN WORE', else: 'CAPTAIN VORN\'S BARS' },
      lines: { by: 'vorn',
        took: ['He rode out of the foundry in the back of your gunship with these on, and did not say a word all the way.', 'One of you, chip and all.'],
        left: ['You took the list out of his hand, and his bars came away with it. The foundry roof came down behind you.', 'One of you, chip and all.'],
        else: ['They came off his chest at the foundry, by the burning line.', 'One of you, chip and all.'] },
      later: [
        { after: 'mustafar', line: { by: 'vorn', took: 'He told Vant how the gate guns cycled. You took the cuffs off after that.' } },
        { after: 'exegol', line: { by: 'vorn', took: 'He keeps the ship\'s books now. He has asked what became of these. You said you had lost them.', left: 'Nobody talks about the foundry. Nobody has moved these, either.' } } ] },
    { id: 'marshal', after: 'exegol', gear: { by: 'marshal', home: 'chip', else: 'tag' }, where: 'The relay spire',
      name: { by: 'marshal', home: 'THE MARSHAL\'S CHIP', else: 'CT-0451' },
      lines: { by: 'marshal',
        home: ['Patch took it out of him on the deck of the gunship. For a minute after, it went on listening.', 'Three days later your brother woke up and cried when he saw you. He does not remember the eight years. You do not bring them up.'],
        ended: ['It is his tag, off his neck, from the foot of the spire. The number is one before yours.', 'You buried him on Kamino, in the rain. Brisk said the words. Nobody else could.'],
        else: ['It is the Marshal\'s tag, from the foot of the spire. The number is one before yours.', 'He was always first in line.'] } },
  ],
};
export const KEEPSAKE_STORIES = Object.keys(KEEPSAKES);

// words with a story's answers filled in (game/choices.js does it for a run; this is for a record of one)
export function tell(v, picks = {}){
  if (v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => tell(x, picks)).filter(x => x != null);
  if (v.by){ const a = picks[v.by]; return tell(a != null && a in v ? v[a] : v.else, picks); }
  return v;
}
/* one keepsake as this record tells it. tale: { did: { chapter: times }, picks: { choice: answer } }
   → { id, story, gear, name, where, lines, later } */
export function readKeepsake(story, K, tale = {}){
  const did = tale.did || {}, picks = tale.picks || {};
  return { id: K.id, story, gear: tell(K.gear, picks), name: tell(K.name, picks), where: K.where, lines: tell(K.lines, picks),
    later: (K.later || []).filter(l => did[l.after]).map(l => tell(l.line, picks)).filter(Boolean) };
}
export const keepsakeAfter = (story, chapter) => (KEEPSAKES[story] || []).filter(K => K.after === chapter);
export const keepsakeOf = (story, id) => (KEEPSAKES[story] || []).find(K => K.id === id) || null;
