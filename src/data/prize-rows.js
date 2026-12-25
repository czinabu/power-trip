// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PRIZES PAGE's rows (PROFILE › PRIZES, ui/prizes-ui.js), in the order it shows them: one row for each thing a hero can do
// that hands prizes out. A row holds every part and look whose ask (`earn`: data/saber-parts.js lists them) is one of its
// `asks`, the nearest first, so a prize added to a bench is on the page by itself. A row its hero has nothing on doesn't show.
//   nm    its name · ic its icon (ui/icons.js)
//   u     what its asks count, one and many ('win|wins'): how far the hero is, and what each prize asks. The rows without it
//         (a rank, a chapter, a path) name the thing itself
//   how   where it is done and what counts, in a sentence
// Leaf data only.
export const PRIZE_ROWS = [
  { id: 'rank', nm: 'YOUR RANK', ic: 'spark', asks: ['rank', 'top'],
    how: 'Everything you win counts toward your rank, and nearly every rank brings a look of its own.' },
  { id: 'story', nm: 'THE CAMPAIGN', ic: 'saga', asks: ['chapter', 'won', 'ng'],
    how: 'The story, chapter by chapter, and NEW GAME+ once you have beaten it.' },
  { id: 'built', nm: 'THE FIRST SABER', ic: 'blade', asks: ['built'],
    how: 'Build your lightsaber by hand: after THE LAST LESSON in the Jedi\'s story, or any time from the saber workbench.' },
  { id: 'missions', nm: 'MISSIONS', ic: 'target', asks: ['missions'], u: 'win|wins',
    how: 'Story missions, picked on the MISSIONS page. Each one counts once.' },
  { id: 'sides', nm: 'SIDE MISSIONS', ic: 'call', asks: ['sides'], u: 'win|wins',
    how: 'Calls for aid, on the MISSIONS page or at your hub. Each one counts once.' },
  { id: 'medals', nm: 'MEDALS', ic: 'shield', asks: ['medals'], u: 'medal|medals',
    how: 'Up to three on every mission. Go back for the ones you missed.' },
  { id: 'places', nm: 'PLACES', ic: 'saga', asks: ['place'],
    how: 'Every medal on every mission set there, whenever you won it. Replay one from the MISSIONS page.' },
  { id: 'assignments', nm: 'ASSIGNMENTS', ic: 'list', asks: ['assignments'], u: 'finished|finished',
    how: 'Three missions with one ask, taken at the top of the MISSIONS page. One at a time, and it waits for you.' },
  { id: 'bounties', nm: 'BOUNTIES', ic: 'target', asks: ['bounties'], u: 'brought in|brought in',
    how: 'Take a name off the board by the gate of an open zone, and go and find them.' },
  { id: 'alive', nm: 'BOUNTIES ALIVE', ic: 'cross', asks: ['alive'], u: 'alive|alive',
    how: 'The same hunts. Beat them, bind them, and walk them back. The same name can be brought in again.' },
  { id: 'arcade', nm: 'CHALLENGES', ic: 'dice', asks: ['arcade'], u: 'win|wins',
    how: 'CHALLENGES on the main menu: a random mission every time, and every win counts.' },
  { id: 'waves', nm: 'SURVIVAL', ic: 'waves', asks: ['waves'], u: 'wave|waves',
    how: 'SURVIVAL on the main menu. The waves of every run add up, however it ends.' },
  { id: 'duels', nm: 'DUELLISTS', ic: 'sabers', asks: ['duels'], u: 'beaten|beaten',
    how: 'Any foe who fights you guard to guard, in any mode but practice.' },
  { id: 'raids', nm: 'RAIDS', ic: 'gate', asks: ['raids'], u: 'win|wins',
    how: 'The raid table at your hub, open once Act IV is beaten.' },
  // the trooper's squad
  { id: 'revives', nm: 'NO ONE LEFT BEHIND', ic: 'cross', asks: ['revives'], u: 'got up|got up',
    how: 'Get a downed squadmate back on their feet with your own hands.' },
  { id: 'squadWaves', nm: 'A WHOLE SQUAD', ic: 'party', asks: ['squadWaves'], u: 'wave|waves',
    how: 'Survival waves cleared with every squadmate still standing.' },
  // what each hero hunts for on the maps (data/finds.js)
  { id: 'holocrons', nm: 'HOLOCRONS', ic: 'holo', asks: ['holocrons'], u: 'found|found',
    how: 'Hidden on the story maps and in the open zones. The codex keeps what each one says.' },
  { id: 'caves', nm: 'CRYSTAL CAVES', ic: 'gem', asks: ['caves'], u: 'harvested|harvested',
    how: 'Hidden on the story maps and in the open zones.' },
  { id: 'beskar', nm: 'LOST BESKAR', ic: 'helm', asks: ['beskar'], u: 'piece|pieces',
    how: 'Cairns on the story maps and in the open zones. The codex keeps whose each one was.' },
  { id: 'lockboxes', nm: 'LOCKBOXES', ic: 'lock', asks: ['lockboxes'], u: 'opened|opened',
    how: 'Hidden on the story maps and in the open zones.' },
  { id: 'tags', nm: 'FALLEN BROTHERS', ic: 'helm', asks: ['tags'], u: 'found|found',
    how: 'Graves on the story maps and in the open zones. The codex keeps every name.' },
  { id: 'caches', nm: 'SUPPLY CACHES', ic: 'grid', asks: ['caches'], u: 'opened|opened',
    how: 'Hidden on the story maps and in the open zones.' },
  { id: 'path', nm: 'LIGHT AND DARK', ic: 'aura', asks: ['light', 'dark'],
    how: 'Story choices, and sparing or striking down the foes you have beaten.' },
];
