// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FILM LOOK OF A SCENE (engine/film-look.js; Settings · CAMERA · Film look): a soft background behind a face, the place's own
// colours a step deeper, and a light grain. Scenes only: play never wears it.
export const FILM = {
  // THE SOFT BACKGROUND, HIGH graphics only. It goes by how much the frame takes in at the subject (metres, bottom to top), as a
  // real lens does: all of it on a face, none on a wide shot of a place
  blur: 0.62, close: 1.7, wide: 6.5,
  focus: 5,              // how quickly the focus moves to someone else inside one shot (per second; at a cut it is there at once)
  // THE COLOUR: the place's own grade (data/worlds.js: what its shadows and its bright parts lean to), leaned on this much further.
  // con and lift: a film's soft contrast, the blacks a little off black
  lean: 1.25, sat: 0.95, con: 1.04, lift: 0.014,
  grain: 0.2, fps: 24,   // the grain, and how often it changes (it holds still with reduced motion)
  in: 0.5, out: 0.6,     // seconds to come on as a scene starts, and to leave the picture once play has it back
  // a machine that can't keep up with the soft background loses it for the visit: `slow` seconds a frame on average, over `over` frames
  slow: 0.038, over: 50,
};
