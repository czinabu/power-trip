// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CALM AFTER A CHAPTER'S LAST FIGHT (game/aftermath.js). Edit freely.
//
// A loud beat lands harder after a quiet one. When a chapter ends on a duel or a hold (a mission whose last objective is
// one, or a stretch of a level's waves), the next chapter card doesn't slam straight in: the field is quiet, the music
// drops, a marker comes up at the rally point (where the story's voice is waiting, if they stayed on set: game/onset.js)
// and a short exchange plays over the comms while you walk there. Reach it and the chapter closes (the upgrade screen,
// then the next card). About 20 to 40 seconds, and never more than `max`.
//
// First come the chapter's own closing words (its `clear` lines), then the choice it ends on, if it has one, and only then
// the marker and the exchange. So an exchange can pick up what was just said, and answer what was just chosen.
//
// The pools are said by a voice that may be standing at the rally point or on the comlink: nothing in them may say 'come to me'.
//
// Lines are [who, say]: who null is the story's voice (whoever speaks for the chapter: data/campaign.js storyVoice), 'YOU'
// is the hero. By story (the campaign's storyHero: jedi, mando, trooper):
//   duel / hold   exchanges for a chapter that ended on a duel or a hold (a wave chapter counts as a hold), one picked by
//                 the chapter's place in the story so a run doesn't hear the same one twice in a row. They are for a chapter
//                 with nothing more of its own to say: one whose closing words go on past its card gets none of these
//   chapters      a chapter's own exchange, by chapter id (wins over the pools); `false` skips the calm for that chapter.
//                 One that turns on a choice is { by: <choice id>, <answer>: [lines], else: [lines] } (game/choices.js)
//   label         the HUD's line while it runs

export const CALM_CFG = {
  after: ['duel', 'hold', 'snatch', 'ramp', 'loose', 'corps'],   // the last objective kinds that earn a calm (a wave chapter always does)
  markAt: 2.4,               // s: the marker and the exchange come up once the CHAPTER COMPLETE banner has been read
  markMax: 8,                // s: ...or with the last of the chapter's own closing words (its `clear` lines), but never later than this
  far: [24, 34],             // m: how far from the hero the rally point is, when nobody is waiting on set to mark it
  near: 10,                  // m: someone on set nearer than this is too close to walk to: they meet you at a new spot
  reach: 3.2,                // m: how close counts as there
  min: 5,                    // s: the earliest it can close, even standing on the marker (the exchange gets a word in)
  meet: 14,                  // s: a mission that goes straight on into a trial (game/run-in.js): at the latest, whether or not they have got to you
  max: 40,                   // s: it closes on its own, wherever you are
};

import { GATE_CALM } from './campaign-gate.js';

export const CALM = {
  gate: GATE_CALM,   // ACT IV (data/campaign-gate.js)
  // CROSSED OUT (data/campaign-six.js): its two first chapters end on a scene of their own, so nothing more is said after them
  six: {
    label: 'GO BACK',
    duel: [[[null, 'You stopped to breathe. Good. The ones who do not, I bury.']], [[null, 'Put it away. You are done here, and you know when you are done.'], ['YOU', 'I know when you say so.'], [null, 'Then learn.']]],
    hold: [[[null, 'Quiet. Hear how much of it was you?']], [[null, 'Enough. Come back to me.']]],
    chapters: { 'the-lamp': false, 'quiet-ship': false, 'other-door': false, 'ash-road': false, 'seven': false, 'wardens-clerk': false, 'tove': false, 'quiet-house': false, 'keeper': false, 'empires-count': false, 'night-vael-came': false, 'thirtieth-night': false, 'whoever-stays': false, 'knight-stays': false, 'knight-ships': false, 'knight-nights': false, 'knight-middle': false, 'knight-chair': false, 'knight-hall': false, 'knight-steps': false, 'black-ships': false, 'twenty-seven-nights': false, 'middle-road': false, 'empty-chair': false, 'lamp-citadel': false, 'lamp-road': false, 'open-door-six': false, 'jedha-six': false, 'spearhead-six': false, 'chains-six': false, 'throne-six': false, 'thirty-nights': false, 'other-side': false },
  },
  jedi: {
    label: 'REGROUP',
    duel: [
      [[null, 'Breathe. Let your hands stop shaking before you holster that blade. Then regroup.']],
      [[null, 'It is done. Walk, do not run. Running is for when something is chasing you.'], ['YOU', 'Nothing is chasing me.'], [null, 'Then walk.']],
      [[null, 'You won that one. Carry it lightly. The next one will not care how this one went.']],
      [[null, 'Good. Let the Force settle before we move on.']],
    ],
    hold: [
      [[null, 'The line held. Take the walk back slowly; you have earned that much.']],
      [[null, 'Quiet now. Listen to it. It does not happen often, and it never lasts.'], ['YOU', 'Where to?'], [null, 'To the beacon. Then onward.']],
      [[null, 'That is the last of them. Regroup at the beacon, and drink something.']],
    ],
    chapters: {
      siege: [['MASTER VAEL', 'Walk with me to the doors. The archive will still be burning in a minute, and I need you steady when we get there.']],   // (then through them: its `doorway`, data/campaign-jedi.js)
      mustafar: [['YOU', 'I let go of the door.'], { by: 'general', struck: ['COMMANDER SEXTON', 'And thirty children are alive because you did, General. Go and sit with them.'], else: ['GENERAL KAST', 'And thirty children are alive because you did. Go and sit with them, Knight.'] }],   // (and you do: data/quiet.js)
      chase: { by: 'ilsa', unless: { cross: 'went' },   // (nobody walks back with a Knight who went to Vexis)
        spared: [{ by: 'general', struck: ['COMMANDER SEXTON', 'You let her up. I did not think you would, General. Walk her back to the ship.'], else: ['GENERAL KAST', 'You let her up. Good. Keep her close, and walk her back to the ship.'] }],
        struck: [['YOU', 'She did not put her guard up.'], { by: 'general', struck: ['COMMANDER SEXTON', 'No, General. They never do.'], else: ['GENERAL KAST', 'I know. I saw.'] }] },
      exegol: false,
    },
  },
  mando: {
    label: 'REGROUP',
    duel: [
      [[null, 'It is done. Check your plates and your charges as you walk.']],
      [[null, 'You put them down. Now let your breathing come back.'], ['YOU', 'It has.'], [null, 'It has not. I can hear it from here.']],
      [[null, 'Good. Walk back. We do not leave anyone on the field, including you.']],
    ],
    hold: [
      [[null, 'They are broken. Walk the line back and count who is still standing.']],
      [[null, 'Quiet. The clan will remember that you held here. Regroup.'], ['YOU', 'This is the Way.'], [null, 'This is the Way.']],
      [[null, 'That is the last of them. Come back. Reload while you walk.']],
    ],
    chapters: {
      siege: { by: 'ossik',
        trusted: [['OSSIK VANE', 'I will pay it back. Every credit, every day of it. Just find her.'], ['THE ARMORER', 'Later, broker. Fly.']],
        marked: [['OSSIK VANE', 'I know what I did, friend. I know.'], ['THE ARMORER', 'Leave him to it. Fly.']] },
      archive: [['THE ARMORER', 'Reload as you walk. The hangar is through the lower yard.']],
      refuge: [['YOU', 'He was counting on me.'], ['THE ARMORER', 'He still is.'], ['YOU', 'He\'ll want this back.'], ['THE ARMORER', 'Then do not lose it. And do not go alone.']],
      'trial-first': [['YOU', 'He hits hard.'], ['THE ARMORER', 'So do you. Walk it off.']],
      'trial-acrobat': [['SKYE', 'Best of three?'], ['YOU', 'After.'], ['SKYE', 'After.']],
      'trial-knight': [['BRAKKA', 'Who taught you to drop your shoulder like that?'], ['YOU', 'You did.'], ['BRAKKA', 'Hm. Good.']],
      exegol: false,
    },
  },
  trooper: {
    label: 'RALLY POINT',
    duel: [
      [[null, 'Target down. Weapons cool, brother. Regroup.']],
      [[null, 'That is how it is done. Walk it back, and check your packs.'], ['YOU', 'Packs are fine.'], [null, 'Check them anyway.']],
      [[null, 'Good work. Stand down for a minute. That is an order, and the only kind I still give.']],
    ],
    hold: [
      [[null, 'Line held. Count heads on your way back.'], ['SGT. VANT', 'All here, Captain. Brisk is talking, so he is alive.']],
      [[null, 'They are done. Rally point, brother. Walk, do not run; nobody is shooting.']],
      [[null, 'That is the last wave. Breathe, then regroup.']],
    ],
    chapters: {
      siege: [['THE CAPTAIN', 'Reload, then rally on me. We are going after Brisk, and I want everyone breathing when we get there.']],
      archive: [['THE CAPTAIN', 'Walk him back to the gunship, slowly. He will want to tell you the whole thing.'], ['BRISK', 'Every word of it.']],
      refuge: { by: 'halcyon',
        warned: [['THE CAPTAIN', 'That was the last name. Some of them will hear it in time.'], ['YOU', 'And the rest?'], ['THE CAPTAIN', 'The rest will know somebody called.']],
        left: [['THE CAPTAIN', 'Do not think about the rest of that list, brother. Walk.'], ['YOU', 'Are you?'], ['THE CAPTAIN', 'Every name.']] },
      lothal: [['THE CAPTAIN', 'Walk with me, brother. The rain is not going anywhere, and there is one more thing down here I want you to see.']],
      'trial-acrobat': [['YOU', 'And you?'], ['THE CAPTAIN', 'Right behind him, brother. Every time.']],   // (he was always first in line)
      jakku: { by: 'vorn',
        took: [['SGT. VANT', 'He is in the back, cuffed. He has not said a word.'], ['BRISK', 'I have said plenty.']],
        left: [['SGT. VANT', 'I have the list. Walk, and do not look back at it.'], ['YOU', 'Did you?'], ['SGT. VANT', 'Once.']] },
      // (his kit: it comes up the canyon after him, data/corps.js)
      mustafar: [['SGT. VANT', 'He kept his old ARC kit in the gunship. He said it was yours the day you held a line without him.'], ['YOU', 'I would rather have him back.'], ['SGT. VANT', 'Then leave it in the crate, brother. We go and get him, and he can hand it to you himself.']],
      spearhead: [['GENERAL KAST', 'Trooper. Give me a minute, before you go up.']],   // (data/quiet.js)
      exegol: false,
    },
  },
};
