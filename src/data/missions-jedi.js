// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S STORY, where it needs a mission of its own (campaign only: the Missions page keeps the originals; data/missions.js asks for these at its end).
//
//   academy-vael   the Ember Academy with Vael beside you the whole way, and the last ship at the end of it
//                  (game/last-ship.js: the door that only shuts from his side)
//   after-you      Sallow Reach: the clones who have the refuge's children, the wall you hold with them, and the landing you
//                  take together (data/after-you.js, game/after-you.js; the two battles: data/front.js sallowYard, sallowLanding)

//   open-door      Longwater: the Path's last port, held a ship at a time; the tone, the charge, the walker and the roll
//                  (data/open-door.js, game/open-door.js; the battles: data/front.js longwaterHold, longwaterCharge)

import { PURGE } from './factions.js';
import { LONGWATER_SPOTS } from '../world/arenas/longwater.js';

export function jediMissions(MISSIONS){
  const A = MISSIONS.academy, last = A.objectives.length - 1, out = {};
  out['academy-vael'] = { ...A, id: 'academy-vael', campaignOnly: true, heroes: ['jedi'],
    level: { ...A.level, lastShip: true },
    objectives: [
      ...A.objectives.map((o, i) => i !== last ? o : { ...o,
        say: 'The overseer who trained them. Read the swing, then punish it. Quickly, Knight. He is close. I can feel him.',
        trickle: { ...o.trickle, cap: 5, group: { grunt: 2, blaster: 1 } } }),   // (BALANCE: Vael used to leave before this one; there is more for him to do in it)
      { kind: 'lastship', title: 'GET TO THE LAST SHIP', music: 'chase', start: [0, 14, 0],
        say: 'Leave it! The last ship is in the hangar at the end of the lane, and they are waiting for us. Run!',
        pickup: { at: [4.5, 46.5], hang: [4, 24, 30], rider: { who: 'youngling', seed: 11 }, look: { hull: 0xb8bcc4, dark: 0x3a404c, stripe: 0x5ad2ff } },   // (the ship you walked onto, out over the field: game/endings.js)
        task: 'Run for the hangar with Vael', doneLine: 'THE LAST SHIP IS AWAY', doneSub: 'He is not on it.' },
    ],
    done: 'The children are out. All thirty of them.' };
  out['after-you'] = { id: 'after-you', title: 'AFTER YOU', campaignOnly: true, heroes: ['jedi'], sallow: true,
    blurb: 'find the transport that went quiet, and who has the children',
    level: { name: 'MISSION — SALLOW REACH', sub: 'A ferry landing on the mud, at night. The last place the transport called from.', arena: 72, floor: 0x6f7468, fog: 0x50707e, sky: 0x28486c, layout: 'sallow', waves: [], hazards: {} },
    start: [25, 13.6, -Math.PI / 2], kit: 5, grant: { jedi: ['throw', 'slam'] }, foeLook: PURGE, squad: 2, squadFrom: 1,
    objectives: [
      { kind: 'reach', title: 'FIND THE TRANSPORT', start: [25, 13.6, -Math.PI / 2],
        say: 'There. That is the ship. No lights, no engine. Go quietly, and look at everything.', task: 'Search the landing', doneLine: 'THE DOORKEEPERS', doneSub: 'Twelve clones, and sixteen children asleep.' },
      { kind: 'front', map: 'sallowYard', later: true, title: 'HOLD THE SEA WALL', start: [0, -14, 0], music: 'battle',
        say: 'They are coming over the mud for the children. Tell the clones to hold, and be where it is worst.', task: 'Hold the sea wall in front of the house', doneLine: 'THE WALL HOLDS', doneSub: 'Nobody got as far as the door.' },
      { kind: 'front', map: 'sallowLanding', later: true, title: 'TAKE THE LANDING', start: [0, -14, 0], music: 'battle',
        say: 'They have dug in round the ship, and it is the only way off this mud. You will not do this one from behind a wall.', task: 'Go over the wall with them and take the landing', doneLine: 'THE LANDING IS OURS', doneSub: 'Get them aboard before more of them come.' },
      { kind: 'ramps', title: 'GET THE CHILDREN ABOARD', start: [0, 4, 0],
        say: 'The Commander is bringing them down now. Go and see them off.', task: 'Meet the Commander at the ramp', doneLine: 'SIXTEEN AWAY', doneSub: 'And sixty clones who will come if you call.' },
    ],
    done: 'The transport is away, with all sixteen of them.' };
  out['open-door'] = { id: 'open-door', title: 'THE OPEN DOOR', campaignOnly: true, heroes: ['jedi'], longwater: true,
    blurb: 'hold the last port until three ships are away, then go out and meet them',
    level: { name: 'MISSION — LONGWATER', sub: 'The Hidden Path\'s last port, at first light. Three ships, and four hundred people still to board them.', arena: 170, floor: 0x8a9058, fog: 0xc8bca4, sky: 0x9ab4c4, layout: 'longwater', waves: [], hazards: {} },
    start: LONGWATER_SPOTS.allyStart, kit: 6, grant: { jedi: ['throw', 'slam'] }, foeLook: PURGE, squad: 2, squadMen: ['HINGE', 'DEADBOLT'], battle: true,
    objectives: [
      { kind: 'front', map: 'longwaterHold', title: 'HOLD THE DYKE', music: 'battle',
        say: 'There is a ship behind every stretch of this dyke, General, and families still walking up to it. Hold a stretch until its ship is full, and those men are free to come to the next. We cannot be everywhere. You can.',
        task: 'Hold each stretch until the ship behind it is away', doneLine: 'TWO SHIPS AWAY', doneSub: 'The last one is still loading. And it has gone very quiet.' },
      { kind: 'tone', title: 'THE TONE', start: [0, 34, Math.PI], task: 'Get to Wick', doneLine: 'THE LAST SHIP IS AWAY', doneSub: 'Nothing behind you now but water.' },
      { kind: 'front', map: 'longwaterCharge', later: true, title: 'GO AND MEET THEM', start: [0, 30, Math.PI], music: 'battle',
        task: 'Take the whole line across the plain', doneLine: 'THEIR LINES ARE BROKEN', doneSub: 'And something is walking through the smoke.' },
      { kind: 'walker', title: 'BRING DOWN THE WALKER', start: [0, -8, Math.PI], music: 'battle', doneLine: 'THE WALKER FALLS', doneSub: 'And the field is quiet.',
        say: 'Walker, straight up the road. The men have cable. Hook a leg, run it round, carry it to the next. Tie three together, and put a charge on its neck.',
        task: 'Tie three of its legs together with the cable, then set the charge on its neck',
        path: [[14, -72], [11, -50], [6, -30], [0, -10]],
        anchors: [{ leg: 0, style: 'seal' }, { leg: 1, style: 'sky' }, { leg: 3, style: 'line' }],
        drop: { group: { grunt: 2, blaster: 1 } }, crew: { officer: 1, blaster: 2, grunt: 1 },
        trickle: { every: 15, cap: 8, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4] },
      { kind: 'roll', title: 'CALL THE ROLL', start: [0, 20, 0], task: 'Go back to the dyke', doneLine: 'LONGWATER', doneSub: 'Four hundred people are asleep on three ships.' },
    ],
    done: 'Three ships are away, and four hundred people on them.' };
  return out;
}
