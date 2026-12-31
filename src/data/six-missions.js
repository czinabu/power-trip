// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIX'S MISSIONS on the Missions page (data/mission-groups.js): the ones that make sense from the Sith side, in Vexis's words, and
// which chapter of Six's own story opens each. The rest of the page is the other three heroes' work, so it isn't Six's.
//
// Each entry lays a `six` beside the `jedi` and `mando` of the same line in data/missions.js (state.js heroKey picks it). A path is
// 'objectives.0.say'. What they all serve: Vexis keeps his school hidden from the Empire he works for.

export const SIX_MISSIONS = {
  pursuit: { after: 'quiet-ship', words: {
    'quarry': (jedi) => ({ ...jedi, name: 'THE GREY SISTER', kicker: 'INQUISITOR' }),
    'objectives.0.say': 'One of the Empire\'s Inquisitors has followed our ship home, and she means to tell them. Keep her in sight. Over the stalls, not around them, and take the roofline lane off the cross if you can climb it.',
    'objectives.1.say': 'She is making for the docks. The causeway is faster, if you can clear the gaps, and the stacks west of the hangars cut straight to the bay.',
    'objectives.2.say': 'Her ship is clamped down. She was trained to be afraid of me. She has never heard of you.',
    'done': 'The Empire still has a list of everybody I ever trained. You are still not on it.' } },
  hardride: { after: 'ash-road', words: {
    'objectives.0.say': 'He left Khel Dar an hour ago with a chart to the academy in his case. The Empire has paid him for it. There is one road out, and he has left his friends on it.',
    'objectives.1.say': 'That is a war skiff. It is only wood and iron. The danger is the men standing on it.',
    'done': 'The chart is mine again, and nobody else has seen it. The nine will sleep tonight.' } },
  graveyard: { after: 'seven', words: {
    'level.sub': 'The cores in these wrecks remember where his ships have been. Nobody else may.',
    'objectives.0.say': 'Four wrecks still hold their navigation cores, and they remember where my ships go. Pull each one before the salvage crews sell them. Mind the snipers on the hulls.',
    'objectives.0.consoles.2.found': () => ['THE CAPTAIN\'S HOLOCRON', 'The Republic cruiser kept more than its route.'],
    'objectives.3.hunter.line': 'Everything on Jakku has a price. Tell your master his has gone up.',
    'done': 'Every route they remember ends at my door. Now only we remember it.' } },
};

const at = (o, path) => path.split('.').reduce((v, k) => v && v[k], o);
export function wearSix(missions){
  for (const [id, { words }] of Object.entries(SIX_MISSIONS)) for (const [path, w] of Object.entries(words)){
    const v = at(missions[id], path);
    if (v && typeof v === 'object') v.six = typeof w === 'function' ? w(v.jedi) : w;
  }
}
/* is it Six's to play, and has their own story opened it? `closed`: has Six closed this chapter? */
export const sixMission = (m) => m.story === 'crossed' || !!SIX_MISSIONS[m.id];
export const sixMissionOpen = (id, closed) => !SIX_MISSIONS[id] || closed(SIX_MISSIONS[id].after);
