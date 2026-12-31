// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BIG JOB THAT CAN BE DONE A LITTLE AT A TIME is written once, as a generator that stops (`yield`) between its pieces. Whoever
// has time to spare steps it (game/soon.js); whoever needs it now runs it through to its end and gets what it returns.
export function through(it){ let r; do r = it.next(); while (!r.done); return r.value; }
