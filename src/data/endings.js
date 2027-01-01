// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW A MISSION ENDS when it doesn't end in a duel (game/endings.js runs them; a mission's own numbers and words are on its
// objective in data/missions.js). Distances in metres, times in seconds. Edit freely.
//
//   EXTRACT      take the prize, and everyone comes. Fight back to the landing zone, hold it until the ship is down, get on
//   ESCAPE       a `flee` with a `pickup`: the place goes behind you (game/twists/flood.js), and the ship won't wait
//   LAST STAND   a hold with `after: 'relief'`: the clock runs out and the gunships come in over your head
//   (BRING IT DOWN is the walker's: data/walker.js)

/* THE SHIP that comes for you. come: from its first pass to its feet on the ground · away, high: how far off and how high it
   starts · foot: from its middle to the lip of its ramp · zone: from there on to the middle of the landing zone · board: how
   near the lip counts as aboard · wait: how long it holds for the rest of a party · wash: how far its landing throws people */
// (a mission's own pickup can say where it holds over the field at the end: hang: [x, height, z])
export const PICKUP = {
  come: 5, away: 90, high: 42, foot: 7.4, zone: 3.6, r: 6.5, board: 2.3, wait: 9, wash: 8.5,
  guns: { every: 0.75, range: 20, dmg: 42 },            // it covers you while its ramp is down
  lift: { hold: 3.6, climb: 3.4, top: 13, go: 9, over: 6.2, hang: 22 },     // the ride: before the mission is called won · m/s² up · as fast as it climbs · m/s² forward · over, hang: in the story, s until the view cuts to it holding over the field, and how high, for the chapter's last words
};

/* EVERYBODY ON BOARD (game/all-aboard.js): your squad goes up the ramp before it leaves. run, up: m/s to the ramp, and up it · lane:
   how far off its middle they keep, past you · gap: between one and the next · most: s, and whoever isn't there by then is counted in ·
   hatch: where the last of them stand and ride, [across, back from the ship's middle] · inside: where the rest go in */
export const ABOARD = { run: 6.2, up: 3.6, lane: 0.68, gap: 0.95, most: 8, hatch: [[-0.76, 5.05], [0.76, 5.05]], inside: [0, 4.3] };

/* EXTRACT. every, cap: how the waves close up and grow from the moment you take it to the moment the ship is down
   (an objective's own `every` and `cap` win) · hold: near the zone, the landing is quicker */
export const EXTRACT = { grab: 0.8, every: [9, 5], cap: [7, 12], first: 1.2 };

/* THE FLOOD (game/twists/flood.js): the ground goes from the far side in, and closes on the ship. from: how far from the
   ramp it starts · to: where it stops · spd: its pace · lead: further ahead of it than this and it hurries · mercy: nearer
   than this and it eases off · dps, foeDps: what standing in it costs · every, ahead: a vent bursts on your way */
export const FLOOD = { from: 72, to: 6.5, wait: 1.6, spd: 5.4, lead: 14, hurry: 1.6, mercy: 4, ease: 0.7, dps: 24, foeDps: 90,
  every: [1.2, 1.8], ahead: [6, 11], r: 2, fuse: 1.2, dmg: 12 };
export const FLOOD_LOOK = {
  lava: { deep: 0x5a1408, mid: 0xe2480e, hot: 0xffc24a, spit: 0xff8a2a, fog: 0x5a2616, title: 'THE FORGE IS GOING' },
  melt: { deep: 0x1c5c7c, mid: 0x54b4d4, hot: 0xeefcff, spit: 0xd8f4ff, fog: 0x9cc4d4, title: 'THE ICE IS GOING' },
  fuel: { deep: 0x6a1c06, mid: 0xff7a1a, hot: 0xffe08a, spit: 0xffb050, fog: 0x4a2418, title: 'THE FUEL IS GOING' },   // (a freighter's, soaked into the salt and alight)
};

/* THE GUNSHIPS over a last stand. each: s between one and the next · spd, high: their run · step: m between their hits ·
   r, dmg: each hit · over: when the mission may go on */
export const RELIEF = { each: 0.95, spd: 44, high: 11, reach: 78, step: 4.2, r: 5.5, dmg: 420, over: 6.2 };

export const ENDING_WORDS = {
  take: 'TAKE IT', inbound: 'SHIP IN', go: 'GET TO THE LANDING ZONE', hold: 'HOLD THE LANDING ZONE', down: 'GET ABOARD',
  wait: 'ABOARD · HOLD FOR THE OTHERS', away: 'AWAY',
  landed: ['THE SHIP IS DOWN', 'Get aboard.'], hunter: 'HUNTING YOU',
};
