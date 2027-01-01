// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CUTSCENES, as data: the words and players of the campaign's short in-engine scenes (game/cutscene.js plays them).
// Edit the words freely. A line is [who, what they say]; `who` and the line can each be { jedi, mando } or plain.
//
// Which scenes play, and when:
//   OPENINGS[chapter id]   after BEGIN on the chapter card: a wide look at the place, the chapter's title, then the
//                          hero and a line or two. `rival` adds the Inquisitor (or VX-7) watching from across the field,
//                          with its own line; `quarry: true` frames the chase's quarry where it already stands.
//   DUELS[mission id]      before a mission's duel foe steps in: it walks up, its name comes up, it speaks. Without an
//                          entry here the foe says its objective's `line` (data/missions.js). Plays in the campaign and
//                          the Missions tab alike.
//   BOSS                   in the campaign, as Darth Vexis or the Iron Magistrate arrives on Exegol.
//   SCENES[id]             any other scene, played by id from game code: playScene(id, { mark: [x, z] })
//                          (the Inquisitor's escape, the epilogue: the story beats in game/story.js call these).
// A tap of Space or Enter (A on a pad) moves a scene on a line; holding it (or MENU on a pad) skips the scene. In co-op
// a skip is a vote: the scene ends once everyone watching has asked.

import { MEET as MEET_SIX } from './throne-six.js';
import { VOICE } from './campaign.js';
import { MARSHAL as MARSHAL_DRESS, TAKEN } from './allies.js';

// the frame: letterbox bars (a share of the screen's height each), fades, and how long a line stays up at the least
export const CUT = { bars: 0.11, fadeIn: 0.4, fadeOut: 0.35, minLine: 2.6, readRate: 15 };   // readRate: characters a second

const INQ = { jedi: { foe: 'acolyte', name: 'THE INQUISITOR', tint: 0xa01a22, scale: 1.09 },
              mando: { foe: 'duelist', name: 'VX-7', tint: 0x4a5a6a, scale: 1.06 } };

const ORDER_OPENS = [[VOICE.trooper, 'Midnight. The comms lit up, and every visor in the company turned to the General. Not ours.'],
                     [VOICE.trooper, 'Whatever that order was, brother, we are not following it.']];
const MARSHAL = { foe: 'officer', dress: MARSHAL_DRESS, name: 'THE MARSHAL', tint: 0xc9a040, scale: 1.12 };   // in his own black-and-gold armour (data/allies.js MARSHAL)
const CANTOR = { foe: 'acolyte', name: 'THE CANTOR', tint: 0x6a3a8a, scale: 1.04 };   // (its look: data/saber-cast.js CAST)
const OVERSEER = { foe: 'brute', name: 'THE OVERSEER', tint: 0xff7a1e, scale: 1.35 };   // the Ember Academy's (data/missions.js academy)
const CANTOR_LEAVES = [['THE CANTOR', 'The door is open now. He has waited a long time to meet whoever opened it.']];
const MARSHAL_LEAVES = [['THE MARSHAL', 'Run, then. Hide your General. I will find you both, brother. It is what we were made for.']];

export const OPENINGS = {
  // the ARC trooper's prologue: one set of words for whoever plays it
  order: {
    jedi:  ORDER_OPENS, mando: ORDER_OPENS },
  // ---------------- ACT I ----------------
  siege: {
    jedi:  [[VOICE.jedi, 'Listen. That is the sound of a thousand years ending, unless you stand in its way.']],
    mando: [[VOICE.mando, 'They came with the dawn. Let them learn what sleeps under this temple.']] },
  archive: {
    jedi:  [[VOICE.jedi, 'Smoke in the archive. And there, above the stair. That is no soldier.']],
    mando: [[VOICE.mando, 'A hunter droid walks with them. It is counting our doors.']],
    rival: { ...INQ, line: { jedi: ['THE INQUISITOR', 'Run, little Padawan. I only need to see which way you run.'],
                             mando: ['VX-7', 'Covert located. Counting foundlings.'] } } },
  refuge: {
    jedi:  [[VOICE.jedi, 'The last transport. Every youngling aboard it is a promise we made.']],
    mando: [[VOICE.mando, 'One ship between the foundlings and the Magistrate. That ship lifts.']] },
  'trial-first': {
    jedi:  [[VOICE.jedi, 'The Wall has not lost a duel in twenty years. It does not need to win this one. You do.']],
    mando: [[VOICE.mando, 'The old custom is older than any of us. Answer it with respect. Then win.']] },

  // ---------------- ACT II ----------------
  lothal: {
    jedi:  [[VOICE.jedi, 'Lothal. Grass to the horizon, and somewhere under it, a cell.']],
    mando: [[VOICE.mando, 'The ace is under that outpost. The droid is our key. Keep it whole.']] },
  'trial-acrobat': {
    jedi:  [[VOICE.jedi, 'It has been caged a long time. Expect it to want to stretch.']],
    mando: [[VOICE.mando, 'The ace flies like it has nothing to lose. Ground it.']] },
  hoth: {
    jedi:  [[VOICE.jedi, 'Cold enough to stop a heart. The Knight\'s line has held nine days. Help it hold a tenth.']],
    mando: [[VOICE.mando, 'The champion is in those trenches. So is the Empire. Reach the first through the second.']] },
  'trial-knight': {
    jedi:  [[VOICE.jedi, 'The Knight fought in the war before the war. Listen to its blade. It is teaching.']],
    mando: [[VOICE.mando, 'Beskar against beskar. The champion respects only the one still standing.']] },
  jakku: {
    jedi:  [[VOICE.jedi, 'A graveyard of ships, and every one of them remembers where it was going.']],
    mando: [[VOICE.mando, 'Old wrecks, older routes. The cores know where his beskar goes.']] },
  mustafar: {
    jedi:  [[VOICE.jedi, 'Feel that heat? That is his army being born. End it here.']],
    mando: [[VOICE.mando, 'That glow is our beskar, melting. Take it back.']] },

  // ---------------- ACT III ----------------
  chase: {
    jedi:  [['THE SEVENTH BLADE', 'Catch me, then. I have somewhere to be.'], [VOICE.jedi, 'It is faster than it was. So are you.']],
    mando: [['VX-7', 'Pursuer identified. Evasion protocol.'], [VOICE.mando, 'It runs. Good. Things that run can be caught.']],
    quarry: true },
  spearhead: {
    jedi:  [[VOICE.jedi, 'Look around you. Masters, troopers, the hope of the younglings. You built this army.']],
    mando: [[VOICE.mando, 'The clan rides together again. It has been a long time.']] },
  exegol: {
    jedi:  [[VOICE.jedi, 'Exegol. Whatever he was to me once, to you he is only the last door.']],
    mando: [[VOICE.mando, 'Exegol. The Magistrate\'s throne. Bring it down.']] },
};

// a mission duel's entrance: the foe's words (the first line is spoken by the foe itself when its who is null)
export const DUELS = {
  refuge: {
    jedi:  [[null, 'You fight like the master who trained you. I left the last one on the archive steps.'],
            [VOICE.jedi, 'Read the blade, not the mask.']],
    mando: [[null, 'A Mandalorian, guarding Jedi children. How far the clans have fallen.']] },
  strike: {
    jedi:  [[null, 'Vexis said a Knight would come. He did not say you would come with so few.']],
    mando: [[null, 'The Magistrate sends his regards. And his beskar.']] },
  'strike-exegol': {
    jedi:  [[null, 'Vexis said a Knight would come. He did not say you would bring an army.']],
    mando: [[null, 'The Magistrate sends his regards. And his beskar.']] },
  'throne-six': { jedi: MEET_SIX },
  'spearhead-six': { jedi: [[null, 'He said you\'d come back up this road. He didn\'t say you\'d bring them.']] },
  pursuit: {
    jedi:  [[null, 'He taught me the seventh form, Knight. Let me show you what your master never could.']],
    mando: [[null, 'Bounty located. Termination authorised.']] },
  icefront: {
    jedi:  [[null, 'The line ends here, General.']],
    mando: [[null, 'Your champion is next.']] },
  graveyard: {
    jedi:  [[null, 'Everything on Jakku belongs to someone. Today it belongs to Vexis.']],
    mando: [[null, 'Fine plates. I\'ll strip them off you myself.']] },
  grassland: {
    jedi:  [[null, 'This pad is closed, Jedi.']],
    mando: [[null, 'Nothing lands on my pad.']] },
  forge: {
    jedi:  [[null, 'You broke my forge. I will make your blade from what is left of it.']],
    mando: [[null, 'Beskar melts like anything else. So will you.']] },
  order66: [[null, 'Good soldiers follow orders, brother. Step aside.'], [VOICE.trooper, 'He means it. So do we.']],
  covert: {   // the Mando's story: VX-7 in the covert's hangar, with a foundling still unaccounted for
    jedi:  [[null, 'Jedi. Irrelevant. Foundling count aboard the ship: ten. One unaccounted for.']],
    mando: [[null, 'Foundling count aboard: ten. One unaccounted for. You will not prevent the count.'], ['THE ARMORER', 'One missing. Rook. Break that droid.']] },
  'finding-day': [[null, 'Everything that falls on this salt is mine. That ship. That armour. You.'], ['ROOK', 'It\'s wearing my SHIP!']],   // the Mando's prologue: the Breaker, in the freighter's own plates
  breakout: {
    jedi:  [[null, 'Those were my prisoners, Jedi. I will have every one of them back.']],
    mando: [[null, 'You emptied my cells. I\'ll fill one with you.']] },
};

// the last boss arrives (campaign only)
export const BOSS = {
  jedi:  [['DARTH VEXIS', 'My old master\'s last student. Did they ever tell you what I was to them?'],
          [VOICE.jedi, 'Do not listen to him. Finish it.']],
  mando: [['THE IRON MAGISTRATE', 'Every covert I break makes this armour heavier. Yours will make it whole.'],
          [VOICE.mando, 'This is the Way.']],
};

// scenes played by id (playScene): `shots` is 'mark' (a look at the spot passed in, then back to the hero) or 'hero'
export const SCENES = {
  // (the refuge's duel foe is the Inquisitor for both heroes: VX-7 is the Mando's quarry later, at Khel Dar)
  'inq-escape': { shots: 'mark', actor: { jedi: INQ.jedi, mando: INQ.jedi },
    jedi:  [['THE INQUISITOR', 'Not today, Knight. I have seen which way the ships went.']],
    mando: [['THE INQUISITOR', 'Keep your foundlings, hunter. For now. I have seen which way the ships went.']] },
  // the ARC trooper's prologue (data/missions.js order66): the Marshal breaks off into the jungle
  'marshal-escape': { shots: 'mark', actor: { jedi: { ...MARSHAL, dress: TAKEN }, mando: { ...MARSHAL, dress: TAKEN } },   // (that night he is still in your colours)
    jedi: MARSHAL_LEAVES, mando: MARSHAL_LEAVES },
  // Auditor Marrow comes to look at a world you set free (its words: data/marrow.js; its pictures: game/marrow.js)
  marrow: { shots: 'film', empty: true },
  // …and her own ship: over her desk, and the last pictures of the war (data/remainder.js; game/remainder-film.js)
  page: { shots: 'film', empty: true },
  pageend: { shots: 'film', empty: true },
  // the Mando's prologue: the locker opens (data/missions-finding.js; its pictures: game/film-found.js)
  found: { shots: 'film', empty: true,   // (empty: nobody holds a gun on a child)
    trooper: [['THE BOY', 'None of you have a face.'], ['YOU', 'They\'re helmets.'], ['THE BOY', 'Can I have one?'], ['YOU', 'Can you run?']],
    jedi:  [['THE BOY', 'Your friend doesn\'t have a face.'], ['YOU', 'It\'s a helmet.'], ['THE BOY', 'Can I have one?'], ['YOU', 'Can you run?']],
    mando: [['THE BOY', 'You don\'t have a face.'], ['YOU', 'It\'s a helmet.'], ['THE BOY', 'Can I have one?'], ['YOU', 'Can you run?']] },
  // the ARC trooper's story: the Marshal breaks off at the war camp and in the canyon (data/missions.js warcamp, hunt)
  // under the ice on Hoth (data/missions-hoth.js): the door is up, and she is standing in the light
  'threl-found': { shots: 'mark', actor: { jedi: 'MASTER THREL', mando: 'MASTER THREL', trooper: 'MASTER THREL' },
    jedi: [['MASTER THREL', 'I taught the children one rule. Never up. I did not think anyone would come down.'], ['YOU', 'Come home, Master.'], ['MASTER THREL', 'Not without them. Kast\'s rear guard. Everybody up there thinks they are dead.']],
    mando: [['MASTER THREL', 'A Mandalorian. Eight years, and that is who hears me.'], ['YOU', 'I can get you out.'], ['MASTER THREL', 'Not without them. Kast\'s rear guard. Everybody up there thinks they are dead.']],
    trooper: [['MASTER THREL', 'That armour. For a moment I thought you had come to finish it.'], ['YOU', 'We\'re here to take you home, ma\'am.'], ['MASTER THREL', 'Then take them. They are your brothers. Everybody up there thinks they are dead.']] },
  'marshal-camp': { shots: 'mark', actor: { jedi: MARSHAL, mando: MARSHAL },
    jedi: [['THE MARSHAL', 'Keep the camp, brother. I am keeping your Captain.']], mando: [['THE MARSHAL', 'Keep the camp, brother. I am keeping your Captain.']] },
  'marshal-canyon': { shots: 'mark', actor: { jedi: MARSHAL, mando: MARSHAL },
    jedi: [['THE MARSHAL', 'Take him back, brother. Ask him what he hears at night.']], mando: [['THE MARSHAL', 'Take him back, brother. Ask him what he hears at night.']] },
  // ACT IV: the Cantor backs into the gate at Jedha (data/missions-gate.js gate-wake), the same figure you just fought
  'cantor-escape': { shots: 'mark', actor: { jedi: CANTOR, mando: CANTOR },
    jedi: CANTOR_LEAVES, mando: CANTOR_LEAVES },
  // THE EMBER ACADEMY: its overseer breaks off into the smoke with the children gone (data/missions.js academy)
  'overseer-escape': { shots: 'mark', actor: { jedi: OVERSEER, mando: OVERSEER },
    jedi:  [['THE OVERSEER', 'Keep the little ones, Jedi. The master already has the one he wanted.']],
    mando: [['THE OVERSEER', 'Keep the little ones, hunter. The master already has the one he wanted.']] },
  // the last look at the hero (the epilogue's card says the rest: game/campaign.js showEpilogue). Each story has its own words
  // for it (data/campaign.js lastWords); these are Act IV's, to whichever hero you are
  epilogue: { shots: 'hero',
    jedi:    [[VOICE.jedi, 'It is over.']],
    mando:   [[VOICE.mando, 'It is done.']],
    trooper: [[VOICE.trooper, 'It is done, brother.']] },
};
