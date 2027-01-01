// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL SHUTS THE DOOR: how the Ember Academy ends in the Jedi's story (the mission: data/missions-jedi.js academy-vael; played by
// game/last-ship.js; the hangar is world/last-door.js). The last ship is through a blast door that only shuts from the
// side Vael is on. Everything is in the door's own frame: the middle of its sill, +z in toward the ship. Edit freely.

const VAEL = 'MASTER VAEL', HERO = 'YOU', VEXIS = 'DARTH VEXIS';
export const DOOR = {
  at: [4.5, 34.9], w: 5.6, h: 4.4,                       // where it stands on the map, and how big the way through is
  go: { spot: [0, -1.9], r: 3.4, by: 45 },                // where you run to, how near is there, and s before it comes to you anyway
  hud: { title: 'GET TO THE LAST SHIP', status: 'RUN FOR THE HANGAR', held: 'THE DOOR' },
  // the strain: how fast it comes down on its own and goes up while you hold it (m/s), as low as it gets while there is still
  // something to say, how high you can get it, where it stops when you let it go, and s you can hold on after he has said it
  hold: { down: 0.75, up: 0.5, least: 2.5, most: 3.0, from: 4.4, slit: 0.46, most_s: 7, quit: 0.3 },
  scene: {
    you: [0.55, null, 0.8, Math.PI], party: [[-1.5, null, 2.3], [2.2, null, 2.1], [0.6, null, 3.1]], out: [0.4, 2.4, Math.PI],
    vael: [-0.95, -1.7], vexis: { from: [0.8, -15], to: [0.35, -5.6], secs: 6.5 },
    gap: 0.3, squad: [[-2.7, 3.5], [3.9, 5.2], [-3.9, 4.6]],   // (whoever else came with you, in the bay by the ship)
    shots: {
      smoke: { from: [-0.5, 2.05, 3.1], to: [0.15, 1.75, -9], fov: 42, push: 0.05 },
      two: { from: [2.9, 1.8, 3.9], to: [-0.45, 1.75, -1.2], fov: 44, push: 0.08 },
      hero: { from: [-1.0, 1.6, -0.35], to: [0.58, 2.05, 0.85], fov: 40, push: 0.06 },
      vael: { from: [0.3, 2.0, 0.5], to: [-0.72, 2.02, -1.7], fov: 36, push: 0.1 },
      kids: { from: [1.6, 1.25, 1.9], to: [-0.1, 0.95, 6.0], fov: 38, push: 0.05 },
      slit: { from: [0.75, 0.2, 2.5], to: [-0.05, 0.24, -4], fov: 34, push: 0.1 },
      shut: { from: [2.7, 1.5, 4.7], to: [0.1, 1.5, 0.2], fov: 42, push: 0.05 },
      board: { from: [-3.3, 1.75, 1.5], to: [0.35, 1.45, 5.6], fov: 46, push: 0.06 },
    },
    beats: [
      { shot: 'smoke', act: 'come', for: 1.5 },
      { who: VEXIS, say: 'Still hiding them behind you, Oren.', rival: true },
      { shot: 'vael', act: 'drop', who: VAEL, say: 'It only shuts from this side.' },
      { shot: 'two', act: 'catch', who: HERO, say: 'No! Get in!', for: 1.6 },
      { shot: 'kids', wait: 'say', who: VAEL, say: 'There are thirty children behind you.' },
      { shot: 'hero', wait: 'say', who: HERO, say: 'Then come with me.' },
      { shot: 'vael', wait: 'say', who: VAEL, say: 'I ran from him once. Let go.' },
      { wait: 'let', for: 0.4 },
      { shot: 'slit', act: 'fall', for: 5.2 },
      { act: 'shut', for: 0.6 },
      { shot: 'shut', who: HERO, say: 'Vael.', for: 2.4 },
      { shot: 'board', act: 'board', for: 5.6 },
      { act: 'dark', for: 0.6 },
    ],
  },
  // everybody goes up into the ship: s before the first child goes, and between one and the next · m/s · s you stand there a moment longer,
  // and a party after you · m in from the door: the foot of the ramp, and where the hatch swallows you
  board: { kids: [0.1, 0.3], kid: 2.3, you: [1.7, 0.55], pace: 1.75, foot: 4.1, hatch: 7.5, lanes: [0, -0.6, 0.6, 0] },
  // what is seen of it under the door: his blade and the other one, at these seconds after it falls
  under: { clash: [0.7, 1.25, 1.7, 2.35, 2.75, 3.3], out: 3.75 },
};
