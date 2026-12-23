// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLADE LIGHTS THE SCENE, as data (fx/mood-light.js runs it). In a big moment the world's own lights drop for a beat
// and one real light, off the blade (or a gunner's muzzle), takes over: a big kill's shot (engine/killcam.js), a saber lock
// (engine/camera.js) and a duel foe drawing its blade (game/cutscene.js). It only changes the picture, never the fight.
//   room    what's left of the world's lights at full strength (sun, sky fill, rim, lamps)
//   bare    ...when there is no light to spare for the blade (a mission twist holds them both)
//   power / dist   the blade's light: its strength and its reach (m)
//   off     how far (m) toward the lens it hangs off the blade, so it falls on the faces the lens sees
//   in / out       how fast it comes and goes (per second, real time): eased, never a flash
//   lock    how deep a saber lock goes (0..1): you are still playing through it
//   muzzle  the light's colour when the kill was a gun's
export const MOOD = {
  room: 0.2, bare: 0.55, power: 15, dist: 9, off: 0.9, in: 7, out: 3, lock: 0.6, muzzle: 0xffb066,
};
