// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MANDALORIAN'S OWN STORY: what a campaign begun with the Mando plays, laid over the shared chapter slots
// (data/campaign.js). Edit the words freely.
//
// THE STORY. Years ago the hero pulled a boy out of a burning freighter and brought him home to a hidden covert in the
// canyons of ORVANE, an Outer Rim salt world. The boy is ROOK, nine now, and he talks too much and wants a helmet more
// than anything. The voice is THE ARMORER, who keeps the covert's forge. OSSIK VANE, the guild broker in the salt town
// of SALT HOLLOW, has handed the hero jobs for ten years. THE IRON MAGISTRATE, an Imperial warlord who wears armour
// beaten out of the beskar of every covert he has broken, holds Ossik's daughter NELL, and Ossik pays for her with the
// covert's location. The Magistrate does not want the hero dead. He wants the foundlings: raised in his armour, they
// will be the clans' strength turned into his. His hunter droid VX-7 takes Rook in Act I, and the rest of the story is
// the hero gathering the scattered clan and getting the boy back.
//
// How it lies over the chapters: each entry below is keyed by a chapter id and replaces that chapter's fields for a run
// whose story is the Mando's (G.storyHero: the hero who began the run, or a co-op host's). Ids and positions stay the
// same, so saves, the rewards each chapter hands out, the sandbox's unlocks and co-op all carry on as they were.
//   title, world      the chapter card's name and place
//   mission, arena    a mission chapter's mission (data/missions.js), and/or the map it's staged on ({ layout, arena }):
//                     a wave chapter's level is laid over with `arena` the same way (world/arena.js)
//   brief             the voice's lines on the chapter card
//   talk              the SCENE between chapters, on the card above the brief: { where, lines: [[who, say]…] }
//   lines             the comms during the chapter, as in data/campaign.js (wave per wave; chapter, duel, escape, clear, boss)
//   opening           the chapter's opening scene (data/cutscenes.js OPENINGS): { lines: [[who, say]…], rival?: {…} }
// Words here are plain (not per hero): whoever plays the Mando's story, a Jedi guest included, hears this story.
// The Jedi's story and the trooper's keep the chapters' own words and maps (and the trooper's file).

import { IRON, RAW } from './factions.js';

export const MANDO_VOICE = 'THE ARMORER';
// the cast who talk over comms or off screen: a cutscene line of theirs doesn't move the hero's mouth (game/cutscene.js)
export const MANDO_CAST = new Set(['ROOK', 'THE BOY', 'OSSIK VANE', 'VX-7', 'THE IRON MAGISTRATE', 'KAEL VARR', 'SKYE', 'BRAKKA', 'NELL']);
const A = MANDO_VOICE, ROOK = 'ROOK', BOY = 'THE BOY', SKYE = 'SKYE', OSSIK = 'OSSIK VANE', VX = 'VX-7', MAG = 'THE IRON MAGISTRATE';
const VX7 = { foe: 'duelist', name: 'VX-7', tint: 0x4a5a6a, scale: 1.06 };

// the act cards and Act II's pick, for the Mando's story
export const MANDO_ACTS = [
  { title: 'THE BROKEN COVERT',
    open: 'Orvane. Salt flats, red canyons, and under them a covert that has stayed hidden for twenty years. Someone has just sold it.' },
  { title: 'THE SCATTERED CLAN',
    open: 'The covert is ash and Rook is gone. The clan that lived through it is scattered: Skye caged on the Magistrate\'s prison barge, Brakka dug in on Thane with foundlings of their own. Each of them saw a piece of where the Magistrate keeps his foundlings. Bring them home, and bring the pieces.' },
  { title: 'THE IRON THRONE',
    open: 'VX-7 is running for the Magistrate with the last of the covert\'s secrets in its head. The Magistrate is waiting on Duren, his foundry world, on a throne of other people\'s armour. Rook is with him.' },
];
export const MANDO_ACT_TWO = {
  lothal: 'Break Skye out of the Gallows, the Magistrate\'s prison barge',
  hoth: 'Reach Brakka at the old holdfast on Thane before the hunters do',
};
// the pick's buttons, for the Mando's story (the shared ones name the Jedi's worlds)
export const MANDO_ACT_TWO_LABEL = { lothal: 'SKYE FIRST', hoth: 'BRAKKA FIRST' };

export const MANDO_CHAPTERS = {
  // ---------------- PROLOGUE: THE DAY YOU FOUND HIM (data/missions-finding.js) ----------------
  finding: {
    talk: { where: 'THE CINDERWAKE, DOWN ON THE SALT FLATS',
      lines: [[A, 'There is a fire on the flats. Leave it. Whoever shot that ship down will be along to count the bodies.'],
              ['YOU', 'Somebody might be alive.'],
              [A, 'Then they will not be for long. You have a bounty in the hold and a covert to come home to.'],
              ['YOU', 'I\'ve already landed.']] },
    brief: ['Six years ago, on the salt flats of Orvane, a freighter fell out of the sky.', 'You were only passing.'],
    lines: {
      clear: ['You went for a freighter and came back with a mouth to feed. What do they call him?',
              { who: 'YOU', say: 'What do they call you?' }, { who: BOY, say: '...Rook.' },
              'Then there is a Rook in this covert. Bring him home.'],
    } },
  'finding-day': {
    talk: { where: 'THE SALT FLATS, BESIDE A SHIP THAT WILL NOT START',
      lines: [[SKYE, 'It\'s the coupling. Don\'t say it.'],
              ['YOU', 'I said it was going.'],
              [SKYE, 'You said it.'],
              [ROOK, 'It\'s right THERE. I can see it from here! Skye doesn\'t need us. Skye, do you need us?'],
              [SKYE, 'I need ten minutes and nobody talking.']] },
    brief: ['A foundling does not keep a birthday. A foundling keeps the day somebody found them.', 'Today is his fifth. He asked to see the wreck.'],
    lines: {
      clear: ['He asked me for a helmet again. I told him what I told you, at his age.', { who: 'YOU', say: 'When you can lift it.' }, 'So you were listening.'],
    } },

  // ---------------- ACT I: THE BROKEN COVERT ----------------
  siege: {
    title: 'A JOB IN SALT HOLLOW', world: 'SALT HOLLOW, ORVANE',
    kind: 'mission', mission: 'salthollow', steps: 2,   // (it stands for the shared slot's two waves) a fight with a shape (the cantina street, the clamp relays, the pad), not two waves in the square
    talk: { where: 'ABOARD THE CINDERWAKE, LOW OVER THE SALT FLATS',
      lines: [[ROOK, 'You said next time I could come. This is next time.'],
              ['YOU', 'You said that. I said no.'],
              [ROOK, 'Then bring me back something. A real helmet. Not a bucket with eye holes.'],
              [OSSIK, 'Is that the boy? Tell him old Ossik says hello. Your mark is in the cantina, friend. Easy money. I owe you an easy one.']] },
    brief: ['Ossik Vane has put work your way for ten years, and he says this one is easy: a deserter with a price on him, drinking in Salt Hollow.',
            'Collect him and come home. Rook is waiting up.'],
    opening: { lines: [[OSSIK, 'Funny thing. The deserter left an hour ago. The men who came in after him did not.'], [A, 'That is not a bounty. That is an ambush. Fight your way to the pad.']] },
    says: ['Imperial armour outside the door, in the Magistrate\'s colours. They were waiting for you. Clear the street.',
           'Ossik has gone quiet. They have clamped the Cinderwake to the pad. The clamp relays are round the square. Cut all three.',
           'The engines take time from cold. Hold the pad until she lifts. Then home.'],
    lines: {
      clear: [{ who: OSSIK, say: 'They have Nell. My girl. They said they only wanted you away from home for an hour.' },
              { who: 'YOU', say: 'What did you sell them, Ossik?' }, 'The covert. Come home. Now.'],
    } },
  archive: {
    title: 'SMOKE OVER THE COVERT', world: 'THE COVERT, ORVANE',
    arena: { layout: 'covert', arena: 60 },
    talk: { where: 'THE CANYON, AT DUSK',
      lines: [['YOU', 'Armorer. Report.'],
              [A, 'They came down the canyon walls on cables. The upper yard is theirs. The foundlings are in the lower hangar.'],
              ['YOU', 'Rook?'],
              [A, 'With the others. He tried to take a blaster off the rack. I took it back.']] },
    brief: ['The covert is burning. The Magistrate\'s troops hold the upper yard, and the only way to the hangar is through them.',
            'The clan is carrying the foundlings down to the last ship. Clear the yard so they can.'],
    opening: { lines: [[A, 'Something walks with them that is not a soldier. It is counting our doors.']],
               rival: { ...VX7, line: [VX, 'Designate located. Covert confirmed. Counting foundlings: eleven.'] } },
    lines: {
      wave: [
        ['Keep them off the stair to the hangar.', { who: VX, rival: true, say: 'Mandalorian. The Magistrate does not require you. Stand aside and live.' }, { who: 'YOU', say: 'No.' }],
        ['That is VX-7, the Magistrate\'s hunter. It is not here for you. It is here for them. Hold the yard.'] ],
      clear: ['The yard is ours, for a moment.', { who: 'YOU', say: 'The droid. It\'s going for the hangar.' }, 'Then run.'],
    } },
  refuge: {
    title: 'THE LAST SHIP', world: 'THE COVERT, ORVANE',
    mission: 'covert',
    talk: { where: 'THE LOWER HANGAR',
      lines: [[ROOK, 'I knew you\'d come. I told them you\'d come.'],
              ['YOU', 'Get on the ship, Rook.'],
              [ROOK, 'I can help. I know where all the jammers are, I watched them put them up—'],
              [A, 'Rook. The ship.']] },
    brief: ['The last ship is loading in the hangar mouth, and the Magistrate has jammers on the canyon walls to keep it from calling for the rest of the clan.',
            'Hold the ramp. Then get down to the jammers quietly and rig them. Then deal with the droid.'],
    opening: { lines: [[A, 'Eleven foundlings and one ship. That ship lifts.']] },
    lines: {
      duel: [{ who: VX, rival: true, say: 'Foundling count aboard: ten. One unaccounted for. Searching.' }, 'One unaccounted for. Where is Rook?'],
      // (how it gets him, and what is said while it does: data/rook-taken.js)
      clear: ['Ten of them are away.', { who: 'YOU', say: 'There were eleven.' }, 'I know how many there were.'],   // (what the two of you say about it is on the walk: data/calm.js refuge)
    } },
  'trial-first': {
    title: 'THE EXILE\'S CHALLENGE', world: 'THE COVERT, ORVANE',
    arena: { layout: 'covert', arena: 60 },
    talk: { where: 'THE BURNED-OUT YARD, AT NIGHT',
      lines: [['KAEL VARR', 'Twenty years I stayed away from this covert. I come back and find it in cinders and a child taken on your watch.'],
              [A, 'Kael Varr was our best hunter, before he left us. He knows where the clan went when it scattered.'],
              ['KAEL VARR', 'By the old custom, I can challenge for the right to lead this hunt. I am challenging.'],
              ['YOU', 'Then make it quick. He\'s getting further away.']] },
    brief: ['Kael Varr walked away from the covert before Rook was born. He came back tonight, because the whole sector heard it burn.',
            'He will not follow you into this unless you put him on the ground first. That is the custom. Answer it.'],
    opening: { lines: [[A, 'He is better than he looks, and he looks very good. Respect him. Then beat him.']] },
    lines: {
      clear: ['Kael yields, and takes your hand.', { who: 'KAEL VARR', say: 'Skye is in a cell on the Gallows, the Magistrate\'s prison barge. Brakka went to ground on Thane two years back. And that droid always runs to the same place: wherever he is.' }],
    } },

  // ---------------- ACT II: THE SCATTERED CLAN ----------------
  lothal: {
    title: 'THE GALLOWS', world: 'THE STORM SEA OF VELL',
    mission: 'gallows',
    talk: { where: 'ABOARD THE CINDERWAKE, OVER THE STORM SEA',
      lines: [['KAEL VARR', 'Skye flew our patrols for six years. She got caught running guns for the rebels, and they put her on the Gallows. She never said a word about the covert.'],
              [A, 'The Gallows is the Magistrate\'s prison barge. It never comes to port. Nobody has ever walked off it.'],
              ['YOU', 'Then she flies off it.'],
              [A, 'Rook used to sit on her ship\'s wing and call out targets. She will want to know.']] },
    brief: ['Skye, the clan\'s ace, is in a cell on the Gallows, a prison barge riding out a storm on the sea of Vell. Her gunship is impounded on its deck.',
            'Breach the cell blocks, get Skye out of hers, and deal with the warden. Skye flew over the Magistrate\'s yards. She knows where his ships go.'],
    opening: { lines: [[A, 'Two cell blocks on that barge, a blast door on each. Blow them, and the barge is ours.'], ['YOU', 'And the warden?'], [A, 'The warden will come to you.']] },
    lines: {
      chapter: ['The guard is spread thin in this weather. Move fast.'],
      duel: ['The warden. Put it down and the Gallows is empty.'],
      clear: ['The cells are empty. Skye is out, and she has already heard about Rook.'],
    } },
  'trial-acrobat': {
    title: 'SKYE', world: 'THE STORM SEA OF VELL',
    arena: { layout: 'barge', arena: 60 },
    talk: { where: 'THE BARGE\'S DECK, AFTER THE STORM',
      lines: [['SKYE', 'You let them take him. From our own hangar. On your watch.'],
              ['YOU', 'Yes.'],
              ['SKYE', 'Then you\'d better fly like I do, because I\'m not following anyone slower than me to get him back.']] },
    brief: ['Skye is free, and furious, mostly with you.', 'Out here an argument means a fight. Keep her on the ground.'],
    lines: {
      clear: ['Skye lands, laughing for the first time in a year.', { who: 'SKYE', say: 'His supply ships run through the wrecks on Jakku. Fine. I\'ll fly.' }],
    } },
  hoth: {
    title: 'THE HOLDFAST', world: 'THE CEDAR FOREST OF THANE',
    mission: 'holdfast',
    talk: { where: 'ABOARD THE CINDERWAKE, LOW OVER THE TREES',
      lines: [['KAEL VARR', 'Two years ago another covert fell to him, out at Ash Hollow. Brakka got five of its foundlings out and went to ground in a fort our grandparents built on Thane.'],
              [A, 'The Magistrate\'s hunters reached Thane a week ago. Brakka has not answered since.'],
              ['YOU', 'Brakka never answers.'],
              ['KAEL VARR', 'True. But Brakka always shows up. This time, nobody has.']] },
    brief: ['Brakka, the clan\'s champion, is holding the old holdfast in the cedar forest of Thane with five foundlings from a covert that fell before ours.',
            'The Magistrate\'s hunters are in the trees. Hold the gate, light the signal cairns so the ship can find you, and get them all out.'],
    opening: { lines: [['BRAKKA', 'Five little ones in the tower and forty hunters in the trees. You took your time.'], ['YOU', 'Hold the wall. I have the gate.']] },
    lines: {
      chapter: [{ who: 'BRAKKA', say: 'They come up the lane every hour. Same lane. Hunters, not soldiers.' }],
      duel: [{ who: 'BRAKKA', say: 'The Houndmaster. It took Ash Hollow. I have the wall. It is yours.' }],
      clear: ['The hunters are broken and the cairns are burning. The Cinderwake is coming down through the trees.',
              { who: 'BRAKKA', say: 'Five foundlings, and every one of them is still breathing. Now tell me how they took the boy.' },
              { who: 'YOU', say: 'I had him on a line. They cut it.' }],
    } },
  'trial-knight': {
    title: 'BRAKKA', world: 'THE CEDAR FOREST OF THANE',
    arena: { layout: 'holdfast', arena: 60 },
    talk: { where: 'THE HOLDFAST\'S COURTYARD, AT DUSK',
      lines: [['BRAKKA', 'I trained you. I put the first dent in that helmet. If you\'ve gone soft, Rook pays for it.'],
              ['YOU', 'Then find out.']] },
    brief: ['Brakka will not take a step toward the Magistrate behind anyone who cannot beat them.', 'Beskar to beskar.'],
    lines: {
      clear: ['Brakka takes your hand, and gives you the heavy repeater off their own back.',
              { who: 'BRAKKA', say: 'He melts down every covert he breaks. Ash Hollow\'s beskar went to a meltworks on Caldus, an ice moon. Ours will be there now. Follow the metal, and you find the boy.' }],
    } },
  jakku: {
    talk: { where: 'A COMMS CALL, ON THE WAY TO JAKKU',
      lines: [{ by: 'ossik', trusted: [OSSIK, 'Don\'t hang up. Please. The Magistrate\'s ships pull their routes off the old wrecks on Jakku. The nav cores remember everything.'],
                else: [OSSIK, 'I know my name is on the clan\'s list. Hear me out before you come for it. The Magistrate\'s ships pull their routes off the old wrecks on Jakku.'] },
              ['YOU', 'Why should I believe you?'],
              [OSSIK, 'Because I have nothing left to sell. He still has Nell. Get the cores and you find where he keeps them both.'],
              ['SKYE', 'And watch yourself out there. Somebody with a lightsaber is digging in the same wrecks.']] },
    brief: ['Ossik says the Magistrate\'s routes are written in the nav cores of Jakku\'s wrecks, left there by the Clone Wars. Ossik has lied before.',
            'Pull the cores anyway. If he is telling the truth, they lead to the meltworks.'],
    lines: {
      duel: ['The salvage master wants the cores back, and that Jedi from the wrecks is on its other flank.', 'Work with it. Just this once. Then get to the ship.'],
      clear: ['The cores are aboard, and the Jedi from the wrecks is gone into the dunes. Ossik told the truth. For once.'],
    } },
  mustafar: {
    title: 'THE MELTWORKS', world: 'CALDUS, THE ICE MOON',
    mission: 'meltworks',
    talk: { where: 'ABOARD THE CINDERWAKE, ABOVE THE ICE OF CALDUS',
      lines: [['BRAKKA', 'Look at the moulds on the scans. Those are not for soldiers. They are small.'],
              [A, 'Helmets. He is making helmets for children.'],
              ['SKYE', 'Out of our beskar.']] },
    brief: ['The Magistrate\'s meltworks is cut into the ice of Caldus, and the covert\'s beskar is being poured there into armour sized for foundlings.',
            'Flood its moulds from the moon\'s own ice, then break the meltworks. If Rook is there, bring him out.'],
    lines: {
      chapter: ['Every mould in this place is a child\'s size.', { who: 'YOU', say: 'Then we break every one.' }],
      duel: [{ who: VX, rival: true, say: 'Designate: the Mandalorian. Bounty revised. Value: doubled.' }, 'Let it count. Get past the forgemaster, and get to the ship.'],
      clear: ['The meltworks are slag, and the beskar is coming home. Rook was gone before you landed. But there was a girl in the cells. Nell. Ossik\'s debt is paid.',
              { who: 'NELL', say: 'There was a boy in the next one. He knocked on the wall till I knocked back.' },
              { who: 'NELL', say: 'He said you would come. He said it like it was the weather.' }],
    } },

  // ---------------- ACT III: THE IRON THRONE ----------------
  chase: {
    talk: { where: 'A TRANSMISSION, ON EVERY CLAN CHANNEL',
      lines: [[MAG, 'You broke my meltworks. I have more. You took the broker\'s girl. I have more of those as well.'],
              [MAG, 'The boy asks for you every day. He has stopped asking whether you are coming. Come to Duren, and I will let you watch me put the helmet on him.'],
              ['YOU', 'I\'ll knock.'],
              ['SKYE', 'Got it. The droid\'s ship just landed at Khel Dar to refuel. The way through Duren\'s defences is in its head.']] },
    brief: ['VX-7 is at the Khel Dar spaceport, refuelling for its run home to the Magistrate. Its memory holds the codes for the guns around Duren.',
            'Run it down before it lifts. This time it does not get away.'],
    lines: {
      duel: [{ who: VX, rival: true, say: 'Escape vector denied. Engaging. Note: the foundling Rook asked me to tell you he is not scared.' }],
      clear: ['VX-7 is down. The codes for Duren\'s guns are in its memory core. Take it.'],
    } },
  spearhead: {
    title: 'THE IRON ROAD', world: 'DUREN, THE FOUNDRY WORLD',
    mission: 'iron-road',
    talk: { where: 'ABOARD THE CINDERWAKE, DOWN THROUGH THE SMOKE OF DUREN',
      lines: [{ by: 'ossik', trusted: [OSSIK, 'Nell is safe with the Armorer. I\'m flying the dropship in. Don\'t argue.'],
                else: [OSSIK, 'Nell is safe with the Armorer. I\'m flying the dropship in. Take it off what I owe.'] },
              ['KAEL VARR', 'Every hunter who ever left this clan is in the air behind us. All of them came back.'],
              ['BRAKKA', 'Then let us knock.']] },
    brief: ['The whole clan rides together for the first time since the covert fell, and Ossik Vane is flying the dropship.',
            'The Magistrate\'s last convoy is running the iron road to his citadel, the Iron Warden riding its rear. Run it down before the gate shuts. He is behind it, and so is Rook.'],
    lines: {
      clear: ['The convoy is burning on the road, and the gate is still shut.'],
    } },
  exegol: {
    title: 'THE IRON THRONE', world: 'THE IRON CITADEL, DUREN',
    arena: { layout: 'citadel', arena: 64 }, foeLook: { by: 'smiths', freed: IRON, buried: RAW },   // (and what else that did to them: data/returns.js throne)
    comes: 'The Magistrate gets to his feet.',
    talk: { where: 'THE GATE OF THE IRON CITADEL',
      lines: [['YOU', 'Rook.'],
              [ROOK, 'I heard you knock.'],
              [MAG, 'He wears your covert\'s beskar now. Every foundling I take, I take from a Mandalorian, and every one of them will be mine. Starting with yours.']] },
    opening: { lines: [[A, 'Duren. His citadel, his throne, his Iron Guard. Every helmet on that throne was a clan once.'], [A, 'Bring the boy home.']] },
    brief: ['The Magistrate holds his citadel with everything he has left. Rook stands beside a throne built out of the helmets of every covert he has broken.',
            'Through the Iron Guard, then through him. This is the Way.'],
    lines: {
      wave: [
        ['The Magistrate\'s Iron Guard. Best he has left.'],
        ['Brakka takes the left flank. Skye has the sky. Kael is with you.'],
        ['He is sending everything now. That is fear.'],
        [{ who: ROOK, say: 'I\'m not his! I told him every day! I\'m not his!' }, { who: 'YOU', say: 'I heard you, Rook!' }] ],
      boss: ['The Magistrate himself, in armour made from a hundred coverts. Blaster fire will not mark it.', 'Make him come to you. Then break him.'],
      sky: [{ who: MAG, rival: true, say: 'Then let it burn. All of it.' }, { who: ROOK, say: 'Your ROPE! Get him with your ROPE!' }],   // (the end of it: boss/magistrate-sky.js)
    } },
};

// the end. Its last lines point past this story: the Magistrate was a supplier, not the one he answered to (room left for
// the finale all three heroes will share)
export const MANDO_EPILOGUE = {
  title: 'THE CLAN IS WHOLE',
  world: 'THE NEW COVERT, ORVANE, ONE SEASON LATER',
  lines: [{ by: 'magistrate',
            judged: 'The Magistrate sits in a cell under the new covert. Every clan that comes up the canyon goes down to look at him once. The beskar he stole is back in our forge.',
            else: 'The Magistrate is gone. The beskar he stole is back in our forge, and it is being made into what it was always meant to be.' },
          'Skye flies patrol. Brakka trains the foundlings, all sixteen of them. Kael stayed.',
          { by: 'ossik',
            trusted: 'Ossik runs our supplies, and Nell will not stop asking Skye for flying lessons.',
            else: 'Ossik runs our supplies and never takes a credit for it. The clan has not forgotten what he did, and neither has he. Nell will not stop asking Skye for flying lessons.' },
          { by: 'smiths',
            freed: 'The smiths from Caldus found their way to us in the spring. Two of them work at the forge now.',
            else: 'Nobody has poured a helmet for a warlord since Caldus. Nobody who knew how is left.' },
          'Rook\'s helmet was the Magistrate\'s breastplate. He has not taken it off in a week.',
          'One more thing. Half the beskar the Magistrate took never reached his meltworks. His ledgers show it going out past the Rim, to a buyer who paid him in warships and never gave a name.',
          'Whoever is building an army out there, the Jedi from Jakku has been asking the same questions. Keep your armour on. This is the Way.'],
};

/* THE CHOICES — asked on a card after a chapter is cleared (`after`), or after the last boss falls (`after: 'end'`), as
   the Jedi's are (data/campaign-jedi.js JEDI_CHOICES). Each moves the hero's CREED (data/alignment.js CHOICE_WEIGHT:
   HONOUR or RUTHLESS), and the words above pick by them. */
export const MANDO_CHOICES = [
  { id: 'ossik', after: 'siege', default: 'trusted', title: 'OSSIK VANE',
    lines: ['Ossik is still on the comm. He says they will kill Nell if he does not do what they say.',
            'He sold the covert. He has also handed you work for ten years. What do you tell him?'],
    options: [
      { key: 'trusted', label: 'GET NELL BACK', line: 'You will bring his daughter home. He owes the clan, and he will pay it.' },
      { key: 'marked', label: 'MARK HIM', line: 'His name goes on the clan\'s list. Whatever happens to Nell, he answers for this.' } ] },
  { id: 'smiths', after: 'mustafar', default: 'freed', title: 'THE SMITHS OF CALDUS',
    who: 'BRAKKA',
    lines: ['The smiths who poured those helmets are still down there, chained above the moulds, and the water is coming up. They are his prisoners, and every one of them knows how to make his armour.',
            'We set down and cut them loose, and some of them will sell what they know. Or we climb, and the ice closes over all of it. Your call.'],
    options: [
      { key: 'freed', label: 'CUT THEM LOOSE', line: 'You set down and walk the smiths out across the ice. Some of them may talk.' },
      { key: 'buried', label: 'LEAVE THEM TO THE ICE', line: 'You climb. The ice closes over the meltworks with the smiths still in it. Nobody makes his armour again.' } ] },
  { id: 'magistrate', after: 'end', default: 'ended', title: 'THE IRON MAGISTRATE',
    first: [['YOU', 'You were right. I never learned to let go.']],   // (his words to you as he came down off his throne: MANDO_BOSS below)
    lines: ['He is on his knees in front of his own throne, in armour beaten out of a hundred coverts.',
            'The clans would see him in chains, in front of every covert he broke. Or end it here, and nobody ever has to look at him again.'],
    options: [
      { key: 'judged', label: 'TAKE HIM IN', line: 'He goes before the clans in chains, and every covert he broke gets to look at him.', short: 'He goes before the clans, in chains.' },
      { key: 'ended', label: 'END IT', line: 'The Magistrate falls on his iron throne.' } ] },
];

// the scenes for the Mando's story that aren't a chapter's opening (data/cutscenes.js)
export const MANDO_BOSS = [[MAG, 'You came all this way for one boy. That is why your clans lose, Mandalorian. You never learned to let go of anything.'],
                           ['YOU', 'This is the Way.']];

// the win screen's line under VICTORY (game/summary.js)
export const MANDO_VICTORY = 'THE IRON THRONE IS EMPTY';

// the last look at the hero, once the last choice is made and before the epilogue's card (data/cutscenes.js SCENES.epilogue)
export const MANDO_EPILOGUE_SCENE = [['YOU', 'Come on, Rook. Home.']];

// THE WAYS ON (a chapter's `doorway`: game/aftermath.js THE WAY ON): the chapters that share a place with the next one
// walk straight into it. `at` 'next' is the next chapter's start on this same map; [x, z] a way off this map
export const MANDO_WAYS_ON = {
  archive:   { at: 'next', label: 'TO THE HANGAR', to: 'WALK DOWN TO THE LOWER HANGAR' },
  refuge:    { at: 'next', label: 'TO KAEL', to: 'WALK TO WHERE KAEL WAITS' },
  lothal:    { at: 'next', label: 'TO SKYE', to: 'WALK TO WHERE SKYE WAITS' },
  hoth:      { at: 'next', label: 'TO BRAKKA', to: 'WALK TO WHERE BRAKKA WAITS' },
  spearhead: { at: [0, -51.4], label: 'THROUGH THE GATE', to: 'WALK THROUGH THE CITADEL GATE' },   // (the one you knocked on: data/trail.js)
};
for (const [id, way] of Object.entries(MANDO_WAYS_ON)) MANDO_CHAPTERS[id].doorway = way;
