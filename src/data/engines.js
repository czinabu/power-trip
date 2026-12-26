// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ENGINES: what everything that flies, hovers or walks past sounds like (audio/sky.js follows them across the sky). Whoever
// draws one gives it its engine, engine(mesh, 'tie'), and one that is seen is heard.
//
//   tex     the motor itself (audio/textures.js) · rate: its pitch, 1 as written
//   lvl     how loud, close to
//   near    m within which it is at its loudest · reach: m past that to a bit under half of it · far: m at which it is gone
//   dop     how far its pitch bends as it comes and goes: 1 is what it really would, a slow one needs more to show it
//   cruise  m/s at which it gives everything · idle: the share of that it keeps while it hangs still
//   tall    m it stands over the point it is drawn from: no wall comes between you and that
//   pass    going by within r m it tears the air behind it: g how loud, hz how deep, and `low` a weight you feel under it
//
// Levels were set by measurement. A fighter over the rooftops peaks around -27 LUFS, far flights sit in the air of the
// place at -36 and under, and a gunship right over your head is some 6 dB under an explosion. Audition them in
// /tools/sound-lab.html; `npm run sounds:check` makes sure every one named in the code is here.

export const ENGINES = {
  // fighters
  tie:       { tex: 'tie', lvl: 1.35, near: 12, reach: 22, far: 420, dop: 1, cruise: 45, idle: 0.35, pass: { r: 120, g: 0.036, hz: 1500 } },
  xwing:     { tex: 'xwing', lvl: 1.3, near: 12, reach: 22, far: 420, dop: 1, cruise: 45, idle: 0.35, pass: { r: 120, g: 0.036, hz: 1050 } },
  speeder:   { tex: 'speeder', lvl: 0.6, near: 6, reach: 15, far: 170, dop: 1.7, cruise: 14, idle: 0.4, pass: { r: 45, g: 0.04, hz: 1200 } },
  swoop:     { tex: 'speeder', rate: 0.78, lvl: 0.7, near: 6, reach: 15, far: 180, dop: 1.7, cruise: 14, idle: 0.45, pass: { r: 45, g: 0.05, hz: 900, low: 0.3 } },
  // the big ones
  gunship:   { tex: 'gunship', lvl: 0.75, near: 10, reach: 44, far: 460, dop: 1.3, cruise: 18, idle: 0.6, pass: { r: 130, g: 0.085, hz: 620, low: 1 } },
  dropship:  { tex: 'shuttle', lvl: 0.6, near: 14, reach: 36, far: 480, dop: 1.5, cruise: 16, idle: 0.6, pass: { r: 70, g: 0.04, hz: 420, low: 0.7 } },
  freighter: { tex: 'freighter', lvl: 0.65, near: 14, reach: 36, far: 480, dop: 1.3, cruise: 20, idle: 0.6, pass: { r: 90, g: 0.05, hz: 480, low: 0.9 } },
  hauler:    { tex: 'hauler', lvl: 0.65, near: 8, reach: 18, far: 200, dop: 1.7, cruise: 10, idle: 0.5 },
  // the heroes' own ships, in the shots that open a chapter: over the score, which is at its fullest there
  jediShip:    { tex: 'xwing', rate: 0.72, lvl: 0.95, near: 12, reach: 28, far: 400, dop: 1, cruise: 20, idle: 0.6, pass: { r: 60, g: 0.16, hz: 800, low: 0.9 } },
  huntersShip: { tex: 'freighter', rate: 1.12, lvl: 0.95, near: 12, reach: 28, far: 400, dop: 1, cruise: 20, idle: 0.6, pass: { r: 60, g: 0.16, hz: 560, low: 1 } },
  trooperShip: { tex: 'gunship', rate: 0.94, lvl: 0.95, near: 12, reach: 28, far: 400, dop: 1, cruise: 20, idle: 0.6, pass: { r: 60, g: 0.16, hz: 620, low: 1 } },
  // on the ground, or near it
  jetpack:   { tex: 'jet', lvl: 0.2, near: 4, reach: 8, far: 45, dop: 1.5, cruise: 5, idle: 0.7 },
  truck:     { tex: 'hauler', rate: 1.2, lvl: 0.5, near: 5, reach: 11, far: 90, dop: 1.6, cruise: 6, idle: 0.55 },
  walker:    { tex: 'walker', lvl: 0.32, near: 14, reach: 14, far: 130, dop: 0, cruise: 1, idle: 0.8, tall: 20 },
  // shot down: the same howl going to pieces on its way to the ground
  wreck:     { tex: 'tie', rate: 0.62, lvl: 1.2, near: 12, reach: 30, far: 520, dop: 1.7, cruise: 30, idle: 0.6 },
};
