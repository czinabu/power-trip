// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S STORY: THE LEDGER OF NAMES (edit the words freely). The Jedi plays the shared chapter slots (data/campaign.js),
// and this file is the Jedi's version of each one: its title, chapter card, comms lines, opening scene and the talk
// before it. The plan, with the cast and the endings: /mnt/project-files/ (the "Jedi story: The Ledger of Names" doc).
//
// THE STORY. The Jedha temple keeps the Ledger of Names, the only record of every Force-sensitive child the Order has
// hidden since the Purge. The night the Empire comes, the gate is opened from inside by ILSA VENN, the hero's oldest
// friend, under an Inquisitor's mask. She serves DARTH VEXIS, who was once the apprentice of the hero's master, MASTER
// OREN VAEL. Vexis wants the Ledger's children for an order of his own. The hero gathers the scattered masters (TARN ODO
// the Wall, SERA QUILL the Acrobat, GENERAL RHENNA KAST the Knight), loses Vael on Mustafar, and decides whether Ilsa,
// and Vexis himself, can still be brought home.
//
// STORY-DEPENDENT WORDS. Anywhere a line, a list of lines or a title goes, `{ by: <choice id>, <answer>: …, … }` picks
// by what the run chose (game/choices.js). The choices are JEDI_CHOICES below; `actTwo` (lothal / hoth, Act II's pick)
// counts as one too. An answer with no entry falls back to `else`, and then to nothing.

import { WENT_ENDINGS } from './knight-ends.js';
export const JEDI_VOICE = 'MASTER VAEL';
// from the chase on (a chapter's `voice`): Vael is Vexis's prisoner, so General Kast has the comms. If you killed her at her trial it is
// Commander Sexton, and Hinge if he didn't come back from Longwater
const CLONE = { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' };
export const JEDI_VOICE_LATE = { by: 'general', struck: CLONE, else: 'GENERAL KAST' };

// who says what, for the lines below
const VAEL = 'MASTER VAEL', ILSA = 'ILSA VENN', KAST = 'GENERAL KAST', TARN = 'TARN ODO', SERA = 'SERA QUILL', VEXIS = 'DARTH VEXIS',
  DACE = 'CAPTAIN DACE', MANDO = 'THE MANDALORIAN', HERO = 'YOU';
const say = (who, line) => ({ who, say: line });
const rival = (who, line) => ({ who, say: line, rival: true });
export const VAEL_FIGHTS = { name: VAEL, role: 'jedi', hero: 'jedi', cast: VAEL, stance: 'soresu', blade: 0x4a86ff, model: 'acolyte', color: 0xd2c4a2, eye: 0x4a86ff, cloth: 0x3b2a1e };
// Ilsa, for the one fight you have beside her (data/temple-steps.js): quick, and never still
export const ILSA_FIGHTS = { name: ILSA, role: 'jedi', hero: 'jedi', cast: ILSA, stance: 'ataru', blade: 0x59a8ff, model: 'acolyte', color: 0xb9a888, eye: 0x59a8ff, cloth: 0x2a2320 };
// and Rhenna Kast, for the one blow she has left (data/friend-opens.js)
export const KAST_FIGHTS = { name: KAST, role: 'jedi', hero: 'jedi', cast: KAST, stance: 'makashi', blade: 0x5ad2ff, model: 'acolyte', color: 0x6b6c72, eye: 0x5ad2ff, cloth: 0x4a4b50 };
// THE THREE WHO TEST YOU, in the mission before their trial (their look is the trial's own, data/saber-cast.js, and their blade is their
// form's, data/stances.js, as it is in the duel). `post`:
// where one keeps their ground, whatever the squad does (game/run-in.js) · `joins`: one who comes in part-way (game/mission.js)
const TARN_FIGHTS = { name: TARN, role: 'elder', hero: 'jedi', cast: TARN, stance: 'soresu', blade: 0xcfe2ff, model: 'acolyte', color: 0x3e5236, eye: 0xcfe2ff, cloth: 0x24331f, scale: 1.06 };
export const SERA_FIGHTS = { name: SERA, role: 'jedi', hero: 'jedi', cast: SERA, stance: 'ataru', blade: 0x35c8ff, model: 'acolyte', color: 0xe6e2d8, eye: 0x35c8ff, cloth: 0x8c7656 };
const KAST_LINE = { ...KAST_FIGHTS, stance: 'djemso', blade: 0xb24bff, eye: 0xb24bff };
const INQ = { foe: 'acolyte', name: 'THE INQUISITOR', tint: 0xa01a22, scale: 1.09 };   // (data/cutscenes.js INQ.jedi)

export const JEDI_ACTS = [
  { title: 'THE FALL OF JEDHA',
    open: 'The temple has kept the Ledger of Names for twenty years. Tonight the Empire comes for it, and it knows exactly where to look.' },
  { title: 'THE SCATTERED MASTERS',
    open: { by: 'ledger',
      saved: 'The Ledger knows where the last masters went: Sera Quill to the Inquisitors\' prison moon, Tessaril, Rhenna Kast to the trenches of Hoth. Find them before Vexis reads it too.',
      burned: { by: 'tarn',
        struck: 'The Ledger is ash, and the one man who might have known the roads in it is dead. There are only rumours now: a Jedi in a cell on some Imperial prison moon, a Jedi general on Hoth. Find them.',
        else: 'The Ledger is ash, and so is every road it knew. Tarn has heard rumours: a Jedi in a cell on some Imperial prison moon, a Jedi general on Hoth. Find them.' } } },
  { title: 'THE SEVENTH BLADE',
    open: { by: 'general',
      struck: 'Vexis has Master Vael. Ilsa is running to him with the last thing he needs. This is Sexton, General. Rhenna Kast should have had the comms for this. It is me instead.',
      else: 'Vexis has Master Vael. Ilsa is running to him with the last thing he needs. This is Rhenna Kast. I have the comms now. Let us end this together.' } },
];
export const JEDI_ACT_TWO = {
  lothal: 'Empty the pens on Tessaril and free Sera Quill. Hoth will have to hold without you for a while',
  hoth: 'Join Rhenna Kast in the trenches. The pens will have to wait for you',
};

// before the act's pick: the voice's line under the choice (the consequence, said plainly)
export const JEDI_ACT_TWO_WARN = 'Whichever you leave for second will not wait well. The pens will ship their children off. Hoth will lose its forward trench.';

// per chapter id, laid over the shared slot (data/campaign.js storyChapter; the fields are listed in data/campaign-mando.js).
// Besides those: `guests` fight beside you for the chapter (squadmates of the story's own: allies/squad.js addSquadmate),
// `evacuees` retells who a hold's evacuees are ({ kind, name }: game/mission.js), `says` replaces the voice's line on a mission chapter's objectives, by objective (null keeps the mission's),
// `escapeLines` are the words of its duel foe's escape scene (data/cutscenes.js SCENES), `leaves` ({ who, at }) is someone on
// set who goes off on their own once the mission reaches objective `at`, from 0 (game/onset.js), and `doorway` walks the hero on
// into the next chapter: the calm after it ends where the next one starts, the screen fades and the next chapter comes up
// right there (game/aftermath.js THE WAY ON, world/doorway.js). `at` is where ('next': the next chapter's start on this
// same map; [x, z]: a door out of this map; none: the temple's great doors, which open first). Its words: `label` the
// HUD's title, `to` its line on the way, and for the temple doors `through` after they open and `open` what is said as
// they do ([who, say], who null: the story's voice). `into`: straight on into the trial after it, with whoever gives it
// ({ def, at }) waiting there for you: no card and no upgrade page between the two (game/run-in.js). The ways on that aren't the siege's are in JEDI_WAYS_ON below.
export const JEDI_CHAPTERS = {
  // ---------------- ACT I: THE FALL OF JEDHA ----------------
  'last-lesson': {
    brief: ['The temple is asleep, except for the dojo.', 'One more round with Ilsa before lights out. She has never let you win one.'],
    talk: { where: 'THE TEMPLE DOJO',
      lines: [[ILSA, 'Again. You drop your guard when you are tired. Vexis would have had your head twice tonight.'],
           [HERO, 'Vexis is a story Master Vael tells to keep us in the dojo.'],
           [ILSA, 'Is he? Then ask Vael why the Order hides, while the Empire hunts children in the open. Ask him why he never answers.']] },
    opening: { lines: [[VAEL, 'One more round, then bed. Both of you.']] },
    says: ['Training blades, first to yield. Ilsa is faster than you and knows it. She likes to wait before the third cut. Turn that one aside, then answer.'],
    lines: {
      duel: [rival(ILSA, 'Guard up. You always drop it when you are tired.')],
      clear: [say(VAEL, 'Get some sleep. It will be morning before either of us is ready.')] } },   // (what she says as she goes, and the trials: data/knighting.js)
  siege: {
    brief: ['They are on the pilgrim road, and the gate will not hold them all night.', 'Ilsa is on the steps already. Go and stand with her.'],
    arena: { pilgrimGate: true },   // (world/pilgrim-gate.js: the old way in from the city, shut for now)
    // Vael and Ilsa fight beside you on the steps (melee squadmates: data/allies.js SQUAD.roles.jedi; Jedi as yours is: data/hero-allies.js).
    // What she does there, and where she goes: game/steps.js, data/temple-steps.js
    guests: [ILSA_FIGHTS, VAEL_FIGHTS],
    talk: { where: 'THE TEMPLE STEPS, BEFORE DAWN',
      lines: [[HERO, 'You said you had somewhere to be.'],
           [ILSA, 'I am here, am I not? Guard up, this time.'],
           [VAEL, 'The gate is barred. They will come over the walls until they think of something better.'],
           { by: 'sword', lent: [HERO, 'And I have nothing in my hands.'] },
           { by: 'sword', lent: [VAEL, 'You have this. A vibrosword. It will stop a lightsaber. It will not send a bolt back, so do not wait for one.'] },
           { by: 'sword', lent: [ILSA, 'So get close. You are better up close.'] }] },
    opening: { lines: [[VAEL, 'Listen. That is the sound of a thousand years ending, unless somebody stands in its way.'],
              [ILSA, 'Three somebodies. I will take your left. You always leave it open.']] },
    lines: {
      wave: [
        ['Over the wall. Meet them on the steps.'],
        null ],   // (the gate says it: game/steps.js)
      clear: ['The bar on that gate was lifted from the inside.', say(HERO, 'Then they got to her. We have to look for her.'),
              'There is smoke over the east wing. The archive is burning, and the Ledger is under it. Come.'] },
    // the walk from the steps into the temple, and through it to the archive (chapter 2 opens at its south doors)
    doorway: { label: 'INTO THE TEMPLE', to: 'WALK TO THE TEMPLE DOORS', through: 'GO THROUGH TO THE ARCHIVE',
      open: [[VAEL, 'Open them. The archive is through the east hall. I will hold this door behind you. Keep your comlink open.']] } },
  archive: {
    // a mission of its own in the Jedi's story (data/missions.js vault), standing in for the level's last two waves
    title: 'THE BURNING ARCHIVE', kind: 'mission', mission: 'vault', steps: 2,
    brief: ['The archive is burning. The Ledger of Names is in the vault below it.',
            'Every child the temple has taken in for twenty years, and where each one has been hidden since the Purge. Get the archivists out, then get to the vault before anyone else does.'],
    // (the first time he isn't beside you, so he says how he is talking to you, and from where. On the comlink from here on, until he climbs up to you at the end of it)
    opening: { lines: [[VAEL, 'I am at the temple doors, on your comlink. I will be in your ear the whole way.'],
                       [VAEL, 'The archive is burning, and the Ledger of Names is in the vault beneath it. Twenty years of names, and since the Purge, where every one of them is hidden.'],
                       [HERO, 'And Ilsa?'],
                       [VAEL, 'If she can walk, she will be on her way to that vault. Get there first.']],
               rival: { ...INQ, line: ['THE INQUISITOR', 'Walk them out if you like, Padawan. I already know the way down.'] } },
    // nothing gives her away here but how she fights: one, two, and wait for it (game/her-run.js)
    escapeLines: [[HERO, 'He sent you to the gate.'], [ILSA, 'And I opened it. Do not look at me like that. Somebody had to stop hiding.'], [VEXIS, 'Leave the book, Seven. Come home.']],   // (his voice, out of her own comm: she hasn't had a name with him either)
    lines: {
      chapter: ['Get to the doors. The archivists are behind them.'],
      duel: [rival('THE INQUISITOR', 'You should not have followed me down here.')],
      escape: [{ by: 'sword', lent: say(HERO, 'She has broken my sword.') }, 'Let her go. Listen to me. Let her go. The Ledger is still there. Take it, and get out.'],
      clear: ['The archivists are out. The archive is not, and the Ledger is in your hands.',
              say(HERO, 'It was Ilsa.'),
              'I know. She knows every parry you have, so learn one she has never seen: Makashi, the duellist\'s form.',
              'Stay where you are. I had to go back to the dojo for something. I am coming up.'] } },   // (and he makes a Knight of you: data/knighting.js)
  refuge: {
    guests: [{ ...TARN_FIGHTS, post: [3.4, 11.4] }],   // (the foot of the ramp)
    called: ILSA,   // (you know who it is by now, so the duel says so)
    brief: { by: 'ledger',
      saved: ['The younglings reached the refuge. So did Ilsa, and she has seen the Ledger in your hands.', 'The last transport is still loading. Hold the ramp. If she comes for it, meet her.'],
      burned: ['The younglings reached the refuge. So did Ilsa, and the ash of the Ledger did not slow her down.', 'The last transport is still loading. Hold the ramp. If she comes, meet her.'] },
    opening: { lines: [[VAEL, 'I am inside, sending them up to you. Every youngling on that transport is a promise this temple made.'],
              [HERO, { by: 'ledger', saved: 'I know three of their names now.', burned: 'I burned the book. I kept three.' }],   // (Ilsa, Pell and Joss: data/pages.js, data/roll-call.js)
              [VAEL, 'Ilsa was my student too.']] },
    escapeLines: [['ILSA VENN', 'Not today. I have seen which way the transport went.']],
    says: [null, null, 'Ilsa has come for you, not the refuge. Read the blade, not the face.'],
    lines: {
      chapter: [say(TARN, 'I have the ramp, Knight. Nobody gets up it. The field is yours.')],
      duel: [rival(ILSA, { by: 'ledger', saved: 'Give me the Ledger. You do not know what he will do if I come back without it.', burned: 'You burned it. Twenty years of names, and you burned them. Do you know what you have done to me?' })],
      escape: [say(HERO, 'She looked at the transport. She let it go.')],
      clear: ['The transport is away. The one who held that ramp is the refuge\'s keeper: Tarn Odo, the Wall.', 'Tarn will not trust you with the children until Tarn has tested you. And Tarn is right not to, tonight.'] } },
  'trial-first': {
    title: 'TRIAL OF THE WALL', shipGone: true,   // (you have just seen it off)
    brief: ['Tarn Odo has held this refuge\'s door for twenty years.', 'One of the temple\'s own just opened ours to the Empire. Tarn wants to know which side of the door you stand on.'],
    opening: { lines: [[VAEL, 'Tarn Odo has not lost a duel in twenty years. Tarn does not need to win this one. You do.']] },
    says: ['Tarn barely strikes. Tarn waits for you to tire. Push that guard open, and do not swing yourself empty.'],
    talk: { where: 'THE HIDDEN REFUGE, AT THE DOOR',
      lines: [[TARN, 'You fight well. So does she, and the temple fell tonight because she opened its gate. Why should I open mine to you?'],
           [HERO, 'Because I held the steps while she did it.'],
           [TARN, 'Then hold this.']] },
    lines: {
      clear: { by: 'tarn',
        struck: ['He had let go of it, Knight. I saw it on the ground.', say(HERO, 'I know.'),
                 'His holocron is on the shelf inside the door. Soresu, the form that holds. Take it. He meant it for you.',
                 'Come and sit with me. There is something about Vexis you should have heard before tonight.'],
        else: [say(TARN, 'Good. You held. Then Soresu is yours: the form that holds.'),
               say(TARN, 'Vael. Tell your Knight about Vexis. All of it. You owe them that before you send them anywhere.'),
               'Tarn is right. Come and sit with me, Knight.'] } } },   // (and there he does: data/quiet.js)

  // ---------------- ACT II: THE SCATTERED MASTERS ----------------
  // (the clones who defected: words and scenes in data/after-you.js, the two battles in data/front.js)
  'after-you': {
    title: 'AFTER YOU', world: 'SALLOW REACH, A FERRY LANDING ON THE MUD',
    brief: ['The masters will have to wait a night. The transport Tarn held that ramp for has gone quiet, with sixteen of our children aboard.', 'Its last signal came from Sallow Reach, a ferry landing nobody has used in years. Find it. Go softly.'],
    opening: { lines: [[VAEL, 'Sixteen children, Knight. I counted them up that ramp myself.'],
                       [HERO, 'Ilsa saw which way they went.'],
                       [VAEL, 'I know. If you see white armour down there, you do not talk. You run.']] },
    lines: {
      clear: ['Eight years I have crossed the street from that armour. I should like to thank him myself, one day.', say(HERO, 'He would rather you held a door for somebody, Master.')] } },
  lothal: {
    harder: 'hoth',   // left for second (Hoth picked first): its foes are dug in (game/mission.js queueGroup)
    title: 'THE PENS', world: 'TESSARIL, THE INQUISITORS\' PRISON MOON', mission: 'pens',
    brief: { by: 'actTwo',
      lothal: [{ by: 'ledger', saved: 'The Ledger marks a moon called Tessaril: the pens, where the Inquisitors keep the children they catch until the ships come for them.', burned: { by: 'tarn', struck: 'One of the pilots on the last transport spoke of a moon called Tessaril: the pens, where the Inquisitors keep the children they catch until the ships come for them.', else: 'Tarn has heard of a moon called Tessaril: the pens, where the Inquisitors keep the children they catch until the ships come for them.' } },
               'A year ago Sera Quill tried to empty it, and they caught her. RX-4 has the cell codes. Walk it in, open the pens, and finish what she started.'],
      hoth: ['We are late. A ship came for half the children while we were on Hoth. The rest are still in the pens, and so is Sera.', 'Walk RX-4 in, open what is left of the cells, and get every one of them out.'] },
    opening: { lines: [[VAEL, 'Tessaril. No sun, no grass, rain that never stops. They chose it well.'],
                       [HERO, 'Nobody would hear them out here.'],
                       [VAEL, 'RX-4 has the cell codes. Walk it to the gate, and every pen opens at once.']] },
    guests: [{ ...SERA_FIGHTS, joins: { at: 2, from: [2.4, -24], line: 'A year in there, and they send me a droid. Fine. Stay with the little ones. I will be everywhere else.' } }],   // (out of the cell you have just opened)
    says: [null, null, 'The children are running for the ship. Stay with them until the last one is through the gate. Sera is with them. She will not leave until they are clear.',
           'Sera has counted twice. We are one short. A little girl, still hiding at the back of the last block. The ship is up with the others and coming round again. Bring her out to it.'],
    lines: {
      chapter: ['RX-4 has sliced the prison\'s cell codes. Walk it to the gate and every pen opens.'],
      duel: ['The Warden of the pens. It never hunted a Jedi in its life: it only kept what the others caught. Get her past it to the ship, and then see that it never keeps anyone again.'],
      clear: [say(SERA, 'A year in that cell, listening to them cry at night. A whole year, and the Order sends one Knight.'), say(HERO, 'One was who they had.'), 'She is asking the pilot to set you both down again.'] } },
  'trial-acrobat': {
    title: 'TRIAL OF SERA QUILL', world: 'TESSARIL, THE INQUISITORS\' PRISON MOON', mission: 'trial-sera',
    brief: { by: 'actTwo',
      lothal: ['Sera wants to know who came for her before she follows anyone anywhere.', 'She will not stand still. Neither should you.'],
      hoth: ['Sera is hurt, and angrier for every child that ship took. She still wants to see what you are.', 'She will not stand still. Neither should you.'] },
    opening: { lines: [[VAEL, 'She has been caged a long time. Expect her to want to stretch.']] },
    says: ['Sera strikes from the air and is gone before you answer. Catch the landing, then punish her while she breathes.'],
    talk: { where: 'TESSARIL, IN THE RAIN BY THE SHIP',
      lines: [[SERA, 'Vael sent you? Vael, who told us all to hide and wait? Those children waited too. Look where it got them.'],
           [HERO, 'Ilsa did not wait. She opened the temple gate for the Empire.'],
           { by: 'tarn', struck: [SERA, 'Ilsa did? Then the Order is worse off than I thought. And Tarn? He never lets anyone fly without him.'],
             else: { by: 'general', struck: [SERA, 'Ilsa did? Then the Order is worse off than I thought. And the general on Hoth? The guards were all afraid of her.'],
               else: [SERA, 'Ilsa did? Then the Order is worse off than I thought. Come on. Show me you can keep up.'] } },
           { by: 'tarn', struck: { by: 'general', struck: [HERO, 'Tarn put his lightsaber down, and I killed him. Then General Kast did, and I killed her.'], else: [HERO, 'Tarn put his lightsaber down, and I killed him.'] },
             else: { by: 'general', struck: [HERO, 'She put her lightsaber down, and I killed her.'] } },
           { by: 'tarn', struck: [SERA, 'Then keep yours up. I am not putting mine down.'], else: { by: 'general', struck: [SERA, 'Then keep yours up. I am not putting mine down.'] } }] },
    lines: {
      // (Hoth first: Ataru came from the enclave's holocron, data/forms.js FORM_PATH, so Sera sharpens it instead)
      clear: { by: 'sera',
        struck: ['The children on that ship are asking where she is, Knight.', say(HERO, 'Tell them to sit down. We are leaving.'),
                 { by: 'actTwo', lothal: 'She came at you at full speed, and you kept up with her. That was Ataru. You have it now, and she does not.',
                   hoth: 'The holocron taught you Ataru\'s shapes. She showed you its speed tonight, and nobody will ever see hers again.' }],
        else: [{ by: 'actTwo', lothal: 'Sera laughs for the first time in a year. She teaches you Ataru the only way she knows: at full speed.',
                  hoth: 'Sera laughs for the first time in a year. The holocron taught you Ataru\'s shapes. She teaches you its speed.' },
               say(SERA, 'I will fly with you. Not for Vael. For the kids in that Ledger.')] } } },
  hoth: {
    harder: 'lothal',   // left for second (the pens picked first): its foes are dug in
    guests: [KAST_LINE],   // (she holds the trench beside you, from the first of them to the last)
    title: 'THE LAST ENCLAVE', world: 'HOTH, AN ENCLAVE UNDER THE ICE',
    brief: { by: 'actTwo',
      hoth: [{ by: 'ledger', saved: 'The Ledger lists an enclave under the ice on Hoth: forty children, hidden there since the Purge.', burned: { by: 'tarn', struck: 'Tarn had one place written on the inside of his door. An enclave under the ice on Hoth: forty children, hidden there since the Purge.', else: 'Tarn says there is an enclave under the ice on Hoth: forty children, hidden there since the Purge.' } },
             'The Empire has found it. General Rhenna Kast and her clones are holding the trenches until the transports carrying them clear the shield. Fight beside her.'],
      lothal: ['We are late. Hoth\'s forward trench fell two days ago, and Kast has pulled back to the rear line with the last of the children behind her.', 'Win the trench back beside her, and she might forgive us for taking so long.'] },
    opening: { lines: [[VAEL, 'Cold enough to stop a heart, and on nobody\'s map. That is why we hid them here. Kast\'s line has held for nine days so the children could stay hidden. Help it hold a tenth.']] },
    talk: { where: 'HOTH, THE COMMAND TRENCH',
      lines: [[KAST, 'You are Vael\'s? Then you are late, and so is he. Hold the forward trench until the transports are away, and we will talk after.'],
           [HERO, 'Those clones fight for you.'],
           [KAST, 'Three men got me out the night the order came. The rest of the company came looking for me. Your medic, Needle, cut the chips out of them one at a time, and every one of them asked to stay.']] },
    says: [null, null, 'The transports with the children are launching. Fall back to the rear trench and hold it until the last one clears the shield.'],
    lines: {
      chapter: [say(KAST, 'Your Doorkeepers have the left. My company has the rest. You take the middle, Knight.')],
      duel: [say(KAST, 'Their siege trooper. I have the left. Take it, and I will see how you fight.')],
      // (Hoth first: the enclave's holocron teaches Ataru here, before the Knight's Djem So trial: data/forms.js FORM_PATH)
      clear: ['The line held, and every transport cleared the shield. Kast saw you hold it.',
              { by: 'actTwo', hoth: 'In the empty enclave, the children\'s old teacher left a holocron behind: Form IV, Ataru, the acrobat\'s form.' },
              say(KAST, 'Walk with me to the hangar. There is one more ship to load, and I want to see your blade first.')] } },
  'trial-knight': {
    title: 'TRIAL OF GENERAL KAST', world: 'HOTH, THE ENCLAVE\'S HANGAR',
    brief: ['Kast has buried too many soldiers for an Order that no longer exists.', 'She fights blade to blade, and she punishes a careless block.'],
    opening: { lines: [[VAEL, 'Kast fought in the war before the war. Listen to her blade. It is teaching.']] },
    says: ['Kast meets every careless block with a riposte. Parry, do not block, and answer her in kind.'],
    talk: { where: 'HOTH, THE ENCLAVE\'S HANGAR',
      lines: [[KAST, 'Vael wants the masters back together. Why? So we can hide better?'],
           [HERO, 'So Vexis does not find the rest of the children before we do.'],
           { by: 'tarn',
             struck: { by: 'sera', struck: [KAST, 'That is a reason. Tarn Odo is dead. So is Sera Quill. Vael would not tell me how.'], else: [KAST, 'That is a reason. Tarn Odo is dead, and Vael would not tell me how.'] },
             else: { by: 'sera', struck: [KAST, 'That is a reason. Sera Quill got out of that prison alive, and she is not with you. Vael would not tell me why.'], else: [KAST, 'That is a reason. Let us see if you are one.'] } },
           { by: 'tarn', struck: { by: 'sera', struck: [HERO, 'They yielded to me. I killed them both.'], else: [HERO, 'He yielded to me. I killed him.'] }, else: { by: 'sera', struck: [HERO, 'She yielded to me. I killed her.'] } },
           { by: 'tarn', struck: [KAST, 'Then I know what I am looking for. Draw.'], else: { by: 'sera', struck: [KAST, 'Then I know what I am looking for. Draw.'] } }] },
    lines: {
      clear: { by: 'general',
        struck: ['Her men carried her out themselves, Knight. They would not let anybody help.',
                 say('SGT. HOLLIS', 'Where she went, we went. Now we go where the children go. That is not the same as following you.'), say(HERO, 'I know.'),
                 'She broke blades with a form called Djem So. You learned it the hard way, with her on the other end of it. It is yours now. Nobody will ever teach it to you properly.'],
        else: ['Kast lowers her blade, and teaches you Djem So, the form she breaks a blade with. Form V has another road, she says. She never had the patience for it.',
               { by: 'actTwo', hoth: say(KAST, 'Sixty troopers come with me. Where I go, they go. Tell Vael that.'),
                 lothal: say(KAST, 'Forty troopers come with me. A week ago it was sixty. Where I go, they go. Tell Vael that.') }, say(HERO, 'He can hear you.')] } } },
  jakku: {
    title: 'SALVAGE RIGHTS', world: 'JAKKU, THE WRECK OF A CHILD TRANSPORT',
    brief: ['The ship that took children from the pens went down on Jakku. Its nav cores know where it was taking them.',
            'Pull the cores before Vexis\'s salvage crews burn them. And be careful: we are not the only ones here for them.'],
    // the Mandalorian fights beside you here (a squadmate for the chapter: allies/squad.js); their own story has this meeting too
    says: ['The transport broke apart over four wrecks, and each still holds a nav core. Pull every one before the salvage crews burn them. Mind the snipers on the hulls.'],
    guests: [{ name: 'THE MANDALORIAN', role: 'heavy', hero: 'mando', cast: 'THE MANDALORIAN', weapon: 'dual', model: 'mandalorian', color: 0x8c8f94, eye: 0xffa040, cloth: 0x3a3a3a }],   // (a Mandalorian as the Mando hero is)
    opening: { lines: [[VAEL, 'A graveyard of ships from the Clone Wars. The newest wreck in it was carrying children.'],
              [MANDO, 'Jedi. You are on my salvage.'],
              [VAEL, 'A Mandalorian. The clans have been losing their foundlings down the same road.'],
              [HERO, 'We are looking for children. Are you?']] },
    lines: {
      chapter: [say(MANDO, 'Those cores tell me where my clan\'s foundlings went. Yours too, by the look of you. We can both have that.')],
      clear: ['The cores are clean. Every route ends in the same place: Mustafar.',
              'And in the wreck, a stolen holocron: Captain Aurel Dace\'s. Shien, a reverse grip that sends every bolt home.',
              say(MANDO, 'Mustafar, then. Our roads split here, Jedi. If you find any of ours there, send them home.'),
              say(HERO, 'You have my word.')] } },
  mustafar: {
    title: 'THE EMBER ACADEMY', world: 'MUSTAFAR, VEXIS\'S ACADEMY', mission: 'academy-vael',   // (data/missions-jedi.js: the last ship at the end of it)
    brief: ['It is not only a forge. Vexis trains the children he has taken here: an academy, built around the fire.',
            'I am coming with you this time. Whatever he is making of them, I made him first, and I will see it with my own eyes.'],
    opening: { lines: [[VAEL, 'Feel that heat. He teaches them in that.'],
              [VAEL, 'And something else. He knows we are here.']] },
    // ...and he means it: blade out beside you to the last door (game/last-ship.js). `aide`: a hand in the fight, not one of your squad (allies/squad.js)
    guests: [{ ...VAEL_FIGHTS, role: 'elder', aide: true }],
    lines: {
      chapter: ['The academy is guarded by its own overseers. Do not let the heat drive you into the channels.', rival(VEXIS, 'Oren. You came yourself. I knew the children would bring you.')],
      duel: [rival(VEXIS, 'Take your time, old man. I have kept a place for you.')],
      clear: [{ by: 'general', struck: say(CLONE, 'General, this is Sexton. I have your ship. Every child is on it, and he is not.'), else: say(KAST, 'Knight, this is Kast. I have your ship. Every child is on it, and he is not.') },
              say(JEDI_VOICE_LATE, 'Vexis has taken him alive. The academy was a lure, and Vael was the catch.')] } },

  // ---------------- ACT III: THE SEVENTH BLADE ----------------
  chase: {
    voice: JEDI_VOICE_LATE,
    brief: { by: 'ledger',
      saved: ['Ilsa came back for the Ledger while we were on Mustafar, and she got it. She is at Khel Dar, making for her ship.', 'Run her down. If Vexis gets that book, every child in it is his.'],
      burned: ['Ilsa has the refuge\'s new coordinates. Vexis cannot read the Ledger, so he will settle for the children at the refuge.', 'She is at Khel Dar, making for her ship. Run her down.'] },
    opening: { lines: [[ILSA, 'You should have let me go at the refuge. Catch me, then.'],
              [JEDI_VOICE_LATE, 'She is fast. So are you.']], quarry: true },
    says: [{ by: 'ledger', saved: 'Ilsa has the Ledger. Keep her in sight. Over the stalls, not around them, and take the roofline lane off the cross if you can climb it.',
                           burned: 'Ilsa has the refuge\'s coordinates. Keep her in sight. Over the stalls, not around them, and take the roofline lane off the cross if you can climb it.' },
           'She is making for the docks. The causeway is faster, if you can clear the gaps, and the stacks west of the hangars cut straight to the bay.',
           { by: 'general', struck: 'Her ship is clamped down. Nowhere left to run. Beat her, General. What you do after that is yours to answer for.', else: 'Her ship is clamped down. Nowhere left to run. Beat her, Knight. Then we will see.' }],
    lines: {
      duel: [rival(ILSA, 'He has Vael. Do you understand? If I go back with nothing, he kills him.'), say(HERO, 'I know he has him. Put the blade down, Ilsa.')],
      clear: { by: 'cross', went: [], stay: { by: 'ilsa',
        spared: [say(ILSA, 'He will kill Vael for this.'), say(HERO, 'Then help me get there first.')],
        struck: ['The refuge is safe tonight. Nobody there will ever ask you what it cost.'] } } } },
  // (the clones' own battle: scenes in data/open-door.js, the two fronts in data/front.js. Kast is at the relay on Kesh, with the trooper)
  'open-door': {
    voice: { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' },
    title: 'THE OPEN DOOR', world: 'LONGWATER, THE HIDDEN PATH\'S LAST PORT',
    guests: [{ ...SERA_FIGHTS, unless: { sera: 'struck' }, joins: { at: 2, from: [3.4, 33] } }],
    brief: { by: 'chips',
      stand: ['Longwater is the last door the Path has, General, and the Empire has found it. Three ships are loading. They need the morning.', 'Every man I have is on that dyke, the thirty-one as well. Come and stand with us.'],
      keep: ['Longwater is the last door the Path has, General, and the Empire has found it. Three ships are loading. They need the morning.', 'The thirty-one are aboard, as you asked. It leaves the dyke thin. Come and stand with us.'] },
    opening: { lines: [{ by: 'general', struck: ['COMMANDER SEXTON', 'Four hundred people behind us, General. And General Kast\'s men beside us. They asked me not to put them next to you.'],
                         else: ['COMMANDER SEXTON', 'Four hundred people behind us, General. And General Kast is off on some errand on Kesh that she would not tell me about.'] },
                       { by: 'general', struck: [HERO, 'Then do not. How long do the ships need?'], else: [HERO, 'Then it is a good one. How long do they need?'] },
                       ['COMMANDER SEXTON', 'Longer than we have. After you.']] },
    lines: {
      clear: { by: 'general',
        struck: [say(CLONE, 'A spire on Kesh sent that tone, General, to every clone in the galaxy. Somebody got inside it and switched it off.'),
                 say(HERO, 'Who?'), say(CLONE, 'Another clone. General Kast knew him. She is the one who could have told us.')],
        else: [say(KAST, 'Knight. A spire on Kesh sent that tone, to every clone in the galaxy. Somebody got inside it and switched it off.'),
               say(HERO, 'Who?'), say(KAST, 'Another clone. I will tell you when I can do it properly.')] } } },
  return: {
    voice: JEDI_VOICE_LATE,
    brief: { by: 'ilsa',
      spared: [{ by: 'tarn', struck: { by: 'sera', struck: 'I went through the archive\'s ashes myself. This was in them.', else: 'Sera found it in the archive\'s ashes.' }, else: 'Tarn found it in the archive\'s ashes.' }, 'Vexis never came to Jedha for the Ledger. He came for the old Sith gate under the dais, his own road to Exegol.', 'Ilsa knows it. She stood watch over it the night she opened the temple. Go back, and open it.'],
      struck: [{ by: 'tarn', struck: { by: 'sera', struck: 'I went through the archive\'s ashes myself. This was in them.', else: 'Sera found it in the archive\'s ashes.' }, else: 'Tarn found it in the archive\'s ashes.' }, 'Vexis never came to Jedha for the Ledger. He came for the old Sith gate under the dais, his own road to Exegol.', 'Nobody living knows how to open it. Go back to the temple and find out.'] },
    talk: { where: 'JEDHA, THE TEMPLE\'S GREAT HALL AT NIGHT',
      lines: [{ by: 'tarn', struck: { by: 'sera', struck: [HERO, 'I grew up on these steps. I never once wondered what was under the dais.'], else: [SERA, 'I learned to fall on these steps. I never once wondered what was under the dais.'] }, else: [TARN, 'I grew up on these steps. I never once wondered what was under the dais.'] },
           [JEDI_VOICE_LATE, 'An old Sith gate. Exegol is on no chart, and no fleet has ever found it. This is his road there, and the Empire has kept it for him.'],
           { by: 'ilsa',
             spared: [ILSA, 'He made me stand watch over it the night I opened the temple. I never asked where it went. I should have.'],
             struck: [HERO, 'Then we take his road.'] }] },
    opening: { lines: [[JEDI_VOICE_LATE, 'The last time you stood here, it was burning. Now it is only dark. Watch the shadows.']] },
    says: ['The Inquisitors left a garrison walking the courtyard, and three seals on the gate. They have not seen you yet. Break the seals before they do.',
           { by: 'ilsa', spared: 'Ilsa is reading the gate. Hold the dais until she has it open, and keep off the summit while it burns.',
                         struck: 'The gate is waking on its own. Hold the dais until it opens, and keep off the summit while it burns.' },
           'The gate shows you something with a blade. It is not real. Its strikes are.'],
    lines: {
      duel: [{ by: 'ilsa',
        spared: rival('THE ECHO', 'You spared her on the dock. You will spare him too, when the time comes, and he will kill you for it.'),
        struck: rival('THE ECHO', 'You struck her down on the dock. You will finish what he started. You already have.') },
        say(HERO, 'I know what I did.')],
      clear: [{ by: 'ilsa', spared: say(ILSA, 'It is open. Exegol is on the other side, and so is Vael.'), struck: 'The gate is open. Exegol is on the other side, and so is Vael.' },
              { by: 'tarn', struck: { by: 'sera', struck: 'Something else is on the other side too. I felt it look at us.', else: say(SERA, 'Something else is on the other side too. I felt it look at us.') }, else: say(TARN, 'Something else is on the other side too. I felt it look at us.') },
              { by: 'tarn', struck: 'The Temple Guards who held this dais left their staffs here when the temple fell. Take one through with you.', else: say(TARN, 'The Temple Guards who held this dais left their staffs here when the temple fell. Take one through with you.') }] } },
  spearhead: {
    voice: JEDI_VOICE_LATE,
    brief: { by: 'ilsa',
      spared: [{ by: 'general',
                 struck: { by: 'tarn', struck: { by: 'sera', struck: 'Your Doorkeepers are here, General, and the company from Hoth. And Ilsa. You went out to find three masters. None of them is here.', else: 'Everyone who is left is here: Sera, your Doorkeepers, the company from Hoth. And Ilsa. Nobody has said Tarn\'s name today, or General Kast\'s.' },
                   else: { by: 'sera', struck: 'Everyone who is left is here: Tarn, your Doorkeepers, the company from Hoth. And Ilsa. Nobody has said Sera\'s name today, or General Kast\'s.', else: 'Almost everyone you found is here: Tarn, Sera, your Doorkeepers. And Ilsa. The company from Hoth came too. Nobody has said General Kast\'s name today.' } },
                 else: { by: 'tarn', struck: { by: 'sera', struck: 'My troopers are here, and your Doorkeepers. And Ilsa, which I still cannot believe. I kept two places for the others. I do not know why.', else: 'Almost everyone you found is here: Sera, my troopers, your Doorkeepers. And Ilsa, which I still cannot believe. Nobody has said Tarn\'s name today.' },
                 else: { by: 'sera', struck: 'Almost everyone you found is here: Tarn, my troopers, your Doorkeepers. And Ilsa, which I still cannot believe. Nobody has said Sera\'s name today.', else: 'Everyone you found is here: Tarn, Sera, my troopers, your Doorkeepers. And Ilsa, which I still cannot believe.' } } }, 'She knows the Citadel. Break the line in front of its door, and she will open it for us.'],
      struck: [{ by: 'general',
                 struck: { by: 'tarn', struck: { by: 'sera', struck: 'Your Doorkeepers are here, and the company from Hoth. You are the only Jedi on this field, General.', else: 'Sera is here, with your Doorkeepers and the company from Hoth. There should have been three more.' },
                   else: { by: 'sera', struck: 'Tarn is here, with your Doorkeepers and the company from Hoth. There should have been three more.', else: 'Tarn and Sera are here, with your Doorkeepers and the company from Hoth. There should have been two more.' } },
                 else: { by: 'tarn', struck: { by: 'sera', struck: 'My troopers are here, and your Doorkeepers. There should have been three more.', else: 'Sera is here, with my troopers and your Doorkeepers. There should have been two more.' },
                 else: { by: 'sera', struck: 'Tarn is here, with my troopers and your Doorkeepers. There should have been two more.', else: 'Everyone you found is here: Tarn, Sera, my troopers and your Doorkeepers.' } } }, 'Break their line before the Citadel\'s door. With Ilsa gone, we open it the hard way.'] },
    says: [{ by: 'general',
      struck: { by: 'roll',
        whole: 'The company from Hoth has both sides of you, General, and your Doorkeepers the middle, every man who stood at Longwater. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        few: 'The company from Hoth has both sides of you, General, and your Doorkeepers the middle. They have left gaps where the others would stand. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        many: 'The company from Hoth has both sides of you, General, and what is left of your Doorkeepers the middle. I told them to rest. They laughed at me. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        else: 'The company from Hoth and your Doorkeepers are with you, General. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.' },
      else: { by: 'roll',
        whole: 'My troopers on either side of you, Knight, and your Doorkeepers in the middle, every man who stood at Longwater. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        few: 'My troopers on either side of you, Knight, and your Doorkeepers in the middle. They have left gaps where the others would stand. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        many: 'My troopers on either side of you, Knight, and what is left of your Doorkeepers in the middle. I told them to rest. They laughed at me. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.',
        else: 'My troopers and your Doorkeepers are with you, Knight. Something holds each stretch of their line together: an officer, a gun, a shield. Break it, and we will take the ground.' } }],
    opening: { lines: [{ by: 'general', struck: [CLONE, 'Look behind you, General. This is everyone who would still come.'], else: [KAST, 'Look behind you, Knight. You built this army.'] },
                       { by: 'general', struck: [HERO, 'Then it will have to be enough.'], else: [HERO, 'They built it. I only asked.'] }] },
    talk: { where: 'THROUGH THE GATE, ON THE ROAD TO EXEGOL',
      lines: { by: 'ilsa',
        spared: [[ILSA, 'Why did you spare me?'], [HERO, 'Because you were scared, not cruel. And I need someone who knows the Citadel.'], [ILSA, 'Then I will get you inside it. And after that, I will find out if I can still be a Jedi.']],
        struck: { by: 'sera',
          struck: { by: 'tarn',
            struck: [{ by: 'general', struck: [CLONE, 'Tarn. Sera. General Kast. Ilsa. Was there one of them you could have let live?'], else: [KAST, 'Tarn. Sera. Ilsa. Was there one of them you could have let live?'] },
                     [HERO, 'All of them.'], [JEDI_VOICE_LATE, 'Then remember that, when he is the one on his knees.']],
            else: [[TARN, 'Sera, and then Ilsa. Was it the right thing?'], [HERO, 'It was the thing that had to happen.'], [TARN, 'That is what Vexis would say.']] },
          else: [[SERA, 'Was it the right thing, with Ilsa?'], [HERO, 'It was the thing that had to happen.'], [SERA, 'That is what Vexis would say.']] } } },
    lines: {
      clear: { by: 'ilsa', spared: [say(ILSA, 'The door is open. He is through there, and so is Vael.')], struck: ['The door is down. Vael is through there.'] } } },
  chains: {
    voice: JEDI_VOICE_LATE,
    mission: { by: 'ilsa', spared: 'chains', struck: 'chains-alone' },   // (without Ilsa, all three chains are yours, and the hold is longer)
    brief: { by: 'ilsa',
      spared: ['Vael is chained before the throne, and the children Vexis took from the academy are in the stands, waiting to be his.', 'Ilsa knows the chains. She takes one. Break the other two, and get the children out.'],
      struck: ['Vael is chained before the throne, and the children Vexis took from the academy are in the stands, waiting to be his.', 'Three chains, and nobody left who knows them. Break them all, and get the children out.'] },
    talk: { where: 'THE CITADEL, BEHIND THE DOOR',
      lines: { by: 'ilsa',
        spared: [[ILSA, 'He keeps them in the stands so they can watch. That is how he taught me.'], [HERO, 'Then this is the last thing they watch here.']],
        struck: [[JEDI_VOICE_LATE, 'Forty children in those stands, and Vael on his knees in front of them.'], [HERO, 'Not for long.']] } },
    opening: { lines: [[VAEL, 'You came. I told Ilsa you would. I told Vexis too.'], [HERO, 'I let go once, Master. Not twice.']] },
    says: [{ by: 'ilsa', spared: 'Ilsa has the left chain. Break the other two. Stand at each anchor until it gives.',
                         struck: 'Three chains, and nobody left who knows them. Stand at each anchor until it gives.' },
           'The children are running for the gate. Hold the floor until the last one is past you. Vael is with them. He will not let one fall behind.',
           'His Grand Inquisitor. Every hunter who came for the children answered to it. It answers to you now.'],
    lines: {
      duel: [rival('THE GRAND INQUISITOR', 'Every name in that Ledger was mine to collect.'), say(HERO, 'You only ever gave them numbers.'), say(VAEL, 'Go. I have the children.')],
      clear: [say(VAEL, 'I am free, and they are out. Now there is only my old apprentice.'), 'Vexis is on his feet. He is coming down off that throne.'] } },
  exegol: {
    voice: JEDI_VOICE_LATE,
    brief: ['Vael is free and the children are out. Vexis has thrown everything he has left between you and the throne.', 'Whatever waits on that throne, you are not facing it alone.'],
    opening: { lines: [{ by: 'general', struck: [CLONE, 'Exegol. One more door, General. After you.'], else: [KAST, 'Exegol. Whatever he was to Vael once, to you he is only the last door.'] }] },
    lines: {
      wave: [
        ['This is where the Sith once ruled. Do not listen to the voices in the stone.'],
        [{ by: 'general',
           struck: { by: 'tarn', struck: { by: 'sera', struck: 'The Hoth company has the right, and your Doorkeepers the way out. I have nobody for the left, and nobody for the sky. Keep moving forward.', else: 'Sera has the sky, the Hoth company the right, and your Doorkeepers the way out. The left was Tarn\'s. Nobody has it. Keep moving forward.' },
           else: { by: 'sera', struck: 'Tarn holds the left, the Hoth company the right, and your Doorkeepers have the way out. The sky was Sera\'s. Nobody has it. Keep moving forward.', else: 'Tarn holds the left, Sera the sky, the Hoth company the right, and your Doorkeepers have the way out. Keep moving forward.' } },
           else: { by: 'tarn', struck: { by: 'sera', struck: 'My troopers have the right, and your Doorkeepers the way out. I have nobody for the left, and nobody for the sky. Keep moving forward.', else: 'Sera has the sky, my troopers the right, and your Doorkeepers the way out. The left was Tarn\'s. Nobody has it. Keep moving forward.' },
           else: { by: 'sera', struck: 'Tarn holds the left, my troopers the right, and your Doorkeepers have the way out. The sky was Sera\'s. Nobody has it. Keep moving forward.', else: 'Tarn holds the left, Sera the sky, my troopers the right, and your Doorkeepers have the way out. Keep moving forward.' } } }],
        ['He is sending everything now.', say(HERO, 'He is afraid.')],
        [{ by: 'ilsa', spared: say(ILSA, 'Vael is at the gate with the children, and he can hear us. Keep Vexis looking at you, and he will never reach them.'), struck: 'The last of his guard. Vael is at the gate with the children, on my comlink. Nothing gets past you.' }] ],
      boss: [rival(VEXIS, { by: 'ilsa', spared: 'Ilsa. You brought them here. Then you can watch them die, the way you watched the temple burn.', struck: 'You killed Ilsa. Oren\'s Knight, killing a girl on her knees. You will make a fine Sith.' }),
             { by: 'tarn',
               struck: { by: 'sera', struck: rival(VEXIS, 'And the old man at the refuge. And Sera Quill. They let go of their lightsabers, and you cut them down. I never even asked you to.'), else: rival(VEXIS, 'And the old man at the refuge. He let go of his lightsaber, and you cut him down. I never even asked you to.') },
               else: { by: 'sera', struck: rival(VEXIS, 'And Sera Quill. A year in my prison could not finish her. You did it in an afternoon, with her hands empty.') } },
             { by: 'general', struck: rival(VEXIS, 'Rhenna Kast held my legions off that ice for nine days. Then she let you in.') },
             say(VAEL, 'Catch his lightning, and do not let him make you angry. He is better at anger than you.')],
      storm: [rival(VEXIS, 'No more blades. Burn!'), say(VAEL, 'Hold your blade to it, and walk. He has nothing left but this.')],   // (his last storm: boss/vexis-storm.js)
      phase2: [rival(VEXIS, { by: 'ilsa', spared: 'You think the girl will save you? She opened one door for me already. She will open another.', struck: 'Do you feel it? The part of you that struck her down on the dock. Let it out.' }),
               { by: 'ilsa', spared: say(HERO, 'She did. This one.'), struck: say(HERO, 'I feel it. You cannot have it.') }],
      phase3: [rival(VEXIS, 'Oren! Watch your Knight die, the way you watched me fall!'),
               { by: 'ilsa', spared: say(ILSA, 'He is tiring. In all my years with him I never saw that. Finish it!'), struck: { by: 'general', struck: rival(VEXIS, 'No Ilsa. No General. You did that for me. Nobody is coming, Knight.'), else: say(KAST, 'Now, Knight. End it.') } }] } },
};


/* THE CHOICES — asked on a card after a chapter is cleared (`after`), or after the last boss falls (`after: 'end'`).
   The run remembers the answer (G.story, saved with the run) and the words above pick by it; `default` stands in until
   it's asked (a save from before it was). Asked in a scene and not on a card (ui/two-ways.js), `stake` is one line on what it is
   about, and an option's `short` stands in for its line. `who` says it (the chapter's voice if not). */
export const JEDI_CHOICES = [
  { id: 'ledger', after: 'archive', default: 'saved', title: 'THE LEDGER OF NAMES',
    lines: ['Twenty years of names, and it is already burning at the edges.',
            'If we carry it out, it can be taken from us. If we burn it, nobody finds those children ever again. Not Vexis. Not us.'],
    options: [
      { key: 'saved', label: 'CARRY IT OUT', line: 'It shows you where the masters are. Vexis can still take it.' },
      { key: 'burned', label: 'BURN IT', line: 'Nobody can use it, and nobody can find those children. Not even you.' } ] },
  // (inFight: asked with the blade still at his neck, and never on the chapter's close: game/held-strike.js)
  { id: 'tarn', after: 'trial-first', default: 'spared', inFight: true, title: 'THE KEEPER OF THE REFUGE', stake: 'Tarn Odo is beaten. He let go of his lightsaber.',
    who: VAEL,
    lines: ['He asked if you could hold a door, and he has his answer.', 'He is on his knees, Knight, and there is nothing in his hands.'],
    options: [
      { key: 'spared', label: 'LOWER YOUR BLADE', line: 'It was a test. He comes home with you, and he teaches.', short: 'He comes home with you.' },
      { key: 'struck', label: 'KILL HIM', line: 'He has yielded, and you kill him anyway. He is gone for the rest of the story.', short: 'He is gone for the rest of the story.' } ] },
  { id: 'sera', after: 'trial-acrobat', default: 'spared', inFight: true, title: 'THE ONE WHO STAYED WITH THEM', stake: 'Sera Quill is beaten. She let go of her lightsaber.',
    who: VAEL,
    lines: ['A year in a cell, and she still wanted to see what you were. Now she has.', 'She is on her knees, Knight, and there is a ship full of children behind her.'],
    options: [
      { key: 'spared', label: 'LOWER YOUR BLADE', line: 'It was a test. She flies with you, and she teaches.', short: 'She flies with you.' },
      { key: 'struck', label: 'KILL HER', line: 'She has yielded, and you kill her anyway. She is gone for the rest of the story.', short: 'She is gone for the rest of the story.' } ] },
  { id: 'general', after: 'trial-knight', default: 'spared', inFight: true, title: 'THE ONE WHO HELD THE LINE', stake: 'General Kast is beaten. She let go of her lightsaber.',
    who: VAEL,
    lines: ['Nine days on that ice, so that forty children could leave it. Then she asked to see your blade, and now she has.', 'She is on her knees, Knight, and her men are watching.'],
    options: [
      { key: 'spared', label: 'LOWER YOUR BLADE', line: 'It was a test. She comes home with you, and she teaches.', short: 'She comes home with you.' },
      { key: 'struck', label: 'KILL HER', line: 'She has yielded, and you kill her anyway. She is gone for the rest of the story.', short: 'She is gone for the rest of the story.' } ] },
  { id: 'ilsa', after: 'chase', default: 'spared', title: 'ILSA VENN', stake: 'Ilsa opened the temple gate to the Empire. Now she is beaten.',
    who: JEDI_VOICE_LATE,
    lines: ['She is on her knees, and her saber is out of reach.', { by: 'general', struck: 'I will not tell you what to do, General. I was on Hoth.', else: 'Whatever you choose, I will stand by it. But you are the one who has to live with it.' }],
    options: [
      { key: 'spared', label: 'SPARE HER', line: 'Take her with you. She knows the way to Exegol.' },
      { key: 'struck', label: 'STRIKE HER DOWN', line: 'She opened the gate. She has had her last chance.', short: 'She dies here, on the dock.' } ] },
  // (the second thing asked on the dock, in the same place: data/dock.js CROSS. Gone: the rest of the story is data/knight-road.js. `together`: how it
  // reads in a party, who are asked together and go together)
  { id: 'cross', after: 'chase', default: 'stay', title: 'IN HER PLACE', who: 'DARTH VEXIS', stake: 'Vexis has Master Vael, and wants somebody to talk to.',
    lines: ['Her ship knows the way. Come back in her place, by yourself, and he lives.', 'Nobody will come after you if you don\'t. You will only know.'],
    together: { lines: ['Her ship knows the way. Come back in her place, and he lives. Bring whoever is standing next to you, and nobody else.', 'Nobody will come after you if you don\'t. You will only know.'],
      went: 'Vael lives. You all go, and nobody you leave behind will understand it.' },
    options: [
      { key: 'went', label: 'GO BACK IN HER PLACE', line: 'Vael lives. You go alone, and nobody you leave behind will understand it.' },
      { key: 'stay', label: 'STAY', line: 'You let go of him tonight, and go after him later with everybody else.' } ] },
  { id: 'chair', after: 'knight-chair', when: { cross: 'went' }, default: 'broke', title: 'THE CHAIR', stake: 'Sixty people in the Citadel, nine on a field, and something under the chair that would like to talk to one of you.',
    options: [ { key: 'sat', label: 'SIT IN IT', line: 'They stay together, and nobody dares to touch them. It has somebody to talk to.' },
               { key: 'broke', label: 'BREAK IT', line: 'Nobody ever sits over them again. They scatter, and some of them won\'t get far.' } ] },
  // (late: asked on its own card the night before the next chapter, after everything the chase leaves behind)
  { id: 'chips', after: 'chase', when: { cross: 'stay' }, late: true, default: 'stand', title: 'THE THIRTY-ONE',
    who: 'COMMANDER SEXTON',
    lines: ['The Empire has found Longwater, General. The Path\'s last port. It will be there by morning, and so will we.',
            'Thirty-one of my men still have a chip in. Needle has run out of time. If somebody sends that order again while they are on the line, I do not know who they will be. Wick is one of them.'],
    options: [
      { key: 'stand', label: 'LET THEM STAND WITH YOU', line: 'The whole battalion on the line. If the order comes, thirty-one rifles are on it too.' },
      { key: 'keep', label: 'KEEP THEM OFF THE LINE', line: 'They wait aboard the last ship, with the families. You will be short of men all morning.' } ] },
  // (unless: never asked when that is how it went. There is only one of them left to give it to, and the scene does)
  { id: 'hilt', after: 'open-door', when: { cross: 'stay' }, unless: { sera: 'struck' }, default: 'his', title: 'HIS GENERAL\'S LIGHTSABER', stake: 'The lightsaber you carry belonged to Sexton\'s General, who trained Sera.',
    who: { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' },
    lines: { by: 'sexton', lost: ['You still have his General\'s lightsaber on your belt. He looked at it every day.'], else: ['You still wear it. I can look at it now. I did not think I would.'] },
    options: [
      { key: 'sera', label: 'GIVE IT TO SERA', line: 'It was her master\'s. She told you to wear it until the Commander could bear to see it.', short: 'She carries her master\'s blade from now on.' },
      { key: 'his', label: { by: 'sexton', lost: 'LAY IT WITH HIM', else: 'GIVE IT TO SEXTON' }, line: 'He was laughing with the man who carried it, a minute before.', short: { by: 'sexton', lost: 'He takes it back to his General himself.', else: 'He keeps it, for the General he lost.' } } ] },
  { id: 'vexis', after: 'end', when: { cross: 'stay' }, default: 'ended', title: 'DARTH VEXIS',
    who: 'MASTER VAEL',
    lines: ['He is beaten. He will not get up again unless we let him.', 'He was my student. I failed him once. Let me take him home, and try again. Or end it. You have earned the right to choose.'],
    options: [
      { key: 'vael', label: 'GIVE HIM TO VAEL', line: 'Vexis lives, a prisoner. Vael tries to bring him back.', short: 'He lives, a prisoner. Vael tries to bring him back.' },
      { key: 'ended', label: 'END IT', line: 'Vexis falls here, on his own throne.' } ] },
];

/* THE ENDINGS — picked by Ilsa (spared / struck) and Vexis (vael / ended). The Ledger changes a line, and every ending
   closes on the same warning: the gate under Jedha has opened on something far worse than Vexis (the threat all three
   heroes will one day face together). */
const GATE_LINE = 'And under the temple, the old Sith gate has not gone quiet since Exegol. Something on the other side of it heard us. Vexis was only ever the one at the door.';
const LEDGER_LINE = { by: 'ledger',
  saved: { by: 'tarn', struck: 'The Ledger stands in the archives, where Tarn should have kept it. Pell reads the names aloud now. One by one, we will find them.', else: 'The Ledger is safe in Tarn\'s keeping. One by one, we will find the children in it, before anyone else can.' },
  burned: 'The Ledger is ash. Somewhere out there are children nobody will ever come for. I hope they never need us.' };
// what became of the battalion, by how many of them walked off Longwater (game/open-door.js · a story from before it says nothing)
const DOOR_LINE = { by: 'roll',
  whole: 'The Doorkeepers have the rooms by the temple gate. Every man who stood at Longwater is in them, and not one of them sleeps with his door shut.',
  few: 'The Doorkeepers have the rooms by the temple gate. There is a door in the yard with names painted on it, and every new youngling learns to read from it.',
  many: 'There are more names on the Doorkeepers\' wall now than men at their fire. The ones who are left still keep the gate, and they leave a light on for the rest.' };
export const JEDI_ENDINGS = { ...WENT_ENDINGS,
  'spared-vael': { title: 'THE LONG ROAD HOME', world: 'JEDHA, ONE YEAR LATER',
    lines: ['Vexis sits in a cell under the temple, and every evening Oren Vael sits outside it and talks. Some nights Vexis answers.',
            { by: 'tarn', struck: { by: 'sera', struck: 'Ilsa teaches the younglings what the Order got wrong. There is nobody to teach them to hold, or to fall and get up again. They ask her why. She sends them to you.', else: 'Ilsa teaches the younglings what the Order got wrong. Sera teaches them to fall and get up again. Nobody teaches them to hold.' },
              else: { by: 'sera', struck: 'Ilsa teaches the younglings what the Order got wrong. Tarn teaches them to hold. Nobody teaches them to fall and get up again.', else: 'Ilsa teaches the younglings what the Order got wrong. Tarn teaches them to hold. Sera teaches them to fall and get up again.' } },
            DOOR_LINE, LEDGER_LINE, GATE_LINE] },
  'spared-ended': { title: 'THE ORDER ENDURES', world: 'JEDHA, ONE YEAR LATER',
    lines: ['Vexis is gone. Vael mourns him anyway. That is the difference between them.',
            'Ilsa stands beside you on the temple steps, where she opened the gate. She has not asked to be forgiven. She has earned some of it.',
            DOOR_LINE, LEDGER_LINE, GATE_LINE] },
  'struck-vael': { title: 'WHAT IS LEFT', world: 'JEDHA, ONE YEAR LATER',
    lines: [{ by: 'general', struck: 'Vael took Vexis away on the night of Exegol, and has not come back. You think he is trying to save one student, since he could not save the others.',
              else: 'Vael took Vexis away on the night of Exegol, and has not come back. Kast says he is trying to save one student, since he could not save the other.' },
            'You lead what is left of the Order now. The younglings asked about Ilsa. You told them whose blade it was, and what the wait is for.',
            DOOR_LINE, LEDGER_LINE, GATE_LINE] },
  'struck-ended': { title: 'THE SEVENTH BLADE', world: 'JEDHA, ONE YEAR LATER',
    lines: ['You won. Vexis is dead, and so is Ilsa, and everything she knew about a blade is yours to teach.',
            'Vael watches you train the younglings and says nothing. He said nothing once before, too.',
            DOOR_LINE, LEDGER_LINE, GATE_LINE] },
};

// the Form VII pick right after the chase (game/meditation.js): a word on what you just did
export const JEDI_FORK_LINE = { by: 'ilsa',
  spared: 'You spared her when nobody would have blamed you. That is control. Vaapad will understand it. Juyo will not.',
  struck: 'You did not hesitate with Ilsa. Juyo knows that feeling. Be careful how much you let it in.' };
export const JEDI_CAST = [VAEL, ILSA, KAST, TARN, SERA, VEXIS, DACE, MANDO, 'THE INQUISITOR', 'COMMANDER SEXTON', 'HINGE', JEDI_VOICE];   // (never the hero's own lines: game/cutscene.js)

// the words in scenes the Jedi shares with the other heroes (data/cutscenes.js), in the Jedi's version
export const JEDI_DUELS = {
  refuge: [[null, { by: 'ledger', saved: 'You should have left it in the fire. Give it to me.', burned: 'All those names. You did not even read them first.' }],
           [HERO, 'I read three of them.']],
  pursuit: [[null, 'He taught me the seventh form. Let me show you what Vael never would.']],
};
export const JEDI_BOSS = [[VEXIS, 'Oren\'s last student. Did he ever tell you what I was to him? Did he tell you about Ilsa?'],
                          [HERO, 'He told me. He still pours your cup.']];   // (data/quiet.js: the two cups at the refuge)
export const JEDI_VICTORY = 'THE HERALD OF THE VOID HAS FALLEN';   // the win screen's line under VICTORY (game/summary.js)
export const JEDI_EPILOGUE_SCENE = { by: 'vexis', vael: [[VAEL, 'Come, my old apprentice. We have a long way to go.']], ended: [[HERO, 'I am sorry, Master.'], [VAEL, 'So am I. Come home.']] };

// THE WAYS ON (see `doorway` above): the chapters that share a place with the next one walk straight into it
export const JEDI_WAYS_ON = {
  refuge: { at: 'next', into: { def: TARN_FIGHTS, from: [0, -1, Math.PI] } },
  lothal: { at: 'next', into: { def: SERA_FIGHTS, from: [0, 0, Math.PI] } },   // (won in the hatch of a ship: from the dark, back on the ground)
  hoth:   { at: [26, 60.6], into: { def: KAST_LINE, from: [5, -7.7, -Math.PI / 2] } },   // (into the hangar, behind the base's blast wall: world/arenas/icefront.js)
  chains: { at: 'next', label: 'TO THE THRONE', to: 'WALK ON TOWARD THE THRONE' },
};
for (const [id, way] of Object.entries(JEDI_WAYS_ON)) JEDI_CHAPTERS[id].doorway = way;
