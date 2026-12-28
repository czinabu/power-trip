// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE VALLEY'S LAST THREE PLACES — the Field of Names, the Drowned Library and the Seeing Stone, as each hero. The test itself is
// in valley.mjs, with the valley's other places: a suite of its own, so GitHub can run the two halves on two machines.
//   npm run build && npm run smoke:valley-places        (HEROES=jedi only that hero, PARTS=library only that, SHOTS=dir pictures)
process.env.PARTS ||= 'names,library,seeing';
await import('./valley.mjs');
