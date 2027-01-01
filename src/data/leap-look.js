// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW THE FORCE LEAP LOOKS (drawn by fx/leap-fx.js, out of fx/billows.js and fx/airflow.js). Looks only: nothing here changes how he
   flies (data/leap.js). The Force itself is never drawn as a shape. What it does to the world is: the floor's own dust, loose
   stones, the wind round his body and the picture bent by pressed air. Sizes in metres, times in seconds. */
export const LEAP_LOOK = {
  air: 0xe4f1fb, lean: 0.24,   // the air's colour, and how far it leans to his blade's
  // off the ground: dust thrown out along the floor and dragged up after him, stones that rise with him, the air let go of
  launch: { roll: { n: 18, speed: 10, size: [0.6, 2.4], life: 1.1, op: 0.95 }, plume: { n: 14, up: [2, 14], size: [0.9, 2.1], life: 0.8, op: 0.8 },
            stones: 6, stonesGrand: 5, lines: 6, light: 1.7, glow: 1.1, bend: { r: [0.5, 6.5], life: 0.42, push: 0.13 } },
  // on the way up: a streak of air so many times a second, and what the hands leave behind
  climb: { lines: 13, trail: 0.28 },
  // the glide takes his weight. k: how fast he was falling (0-1)
  catch: { lines: 14, mist: 14, light: 1.5, bend: { r: [0.3, 3.8], life: 0.32, push: 0.1 }, wash: { n: 14, speed: 6.5, size: [0.6, 2], life: 0.95, op: 0.85 } },
  // carried: the air pressed out of the floor under him from `from` m up, streaks up past him, trails off both hands. worn: how thin they get as the glide wears out
  glide: { from: 7, dust: 44, op: 0.6, lines: 7, trail: 0.8, worn: 0.35 },
  // let go: the wind tears past him, harder the faster he comes
  drop: { lines: 34, from: 8, full: 19, trail: 0.5 },
  soft: { roll: { n: 15, speed: 5.8, size: [0.6, 2.2], life: 0.95, op: 0.8 }, carry: 0.32 },
  // a Dive Strike lands on someone: as wide as its wave, his blade's light in the middle. age: s old the dust starts, because the blow stops the game on that frame
  dive: { roll: { n: 20, size: [1, 2.3], life: 1, op: 0.9, low: 0.45, age: 0.06 }, plume: 5, stones: 5, stonesGrand: 5, lines: 9, light: 2, glow: 1.5, bend: { r: [0.8, 6], life: 0.42, push: 0.13 } },
  hard: { roll: { n: 22, speed: 12, size: [0.75, 3], life: 1.25, op: 1 }, plume: 6, stones: 7, bend: { r: [0.4, 6], life: 0.38, push: 0.12 } },
};
