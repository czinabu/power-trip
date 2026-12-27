// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S STORY, where it needs a mission of its own (campaign only: the Missions page keeps the originals; data/missions.js asks for these at its end).
//
//   academy-vael   the Ember Academy with Vael beside you the whole way, and the last ship at the end of it
//                  (game/last-ship.js: the door that only shuts from his side)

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
        task: 'Run for the hangar with Vael', doneLine: 'THE LAST SHIP IS AWAY', doneSub: 'He is not on it.' },
    ],
    done: 'The children are out. All thirty of them.' };
  return out;
}
