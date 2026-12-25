// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE THRONE, FROM BOTH ENDS OF THE YARD: how the last chapter of the Mandalorian's story opens (data/campaign-mando.js
// `exegol`, its words; data/cutscene-stage.js `film: 'throne'`). The two you are here for are on the field already
// (game/throne.js), so nobody is stood round the hero to talk: the lens goes to them, and comes back to you with it.
//
// It starts where he sits, looking down on how small you are, and ends on the bucket at your hip. And in the middle of what
// the Magistrate has to say, behind him, the boy knocks three times on the helmet he was put in. He never turns round.

import * as THREE from 'three';
import { bindFilm } from './cutscene.js';
import { throneReady, throneSays } from './throne.js';
import { rookRap } from './rook.js';
import { keepsakeSpot } from './keepsake.js';
import { playerPos } from '../player/helpers.js';
import { ROOK } from '../data/rook.js';

const MAG = 'THE IRON MAGISTRATE', YOU = 'YOU';
const move = (p0, p1, l0, l1 = l0) => (k, P, L) => { P.lerpVectors(p0, p1, k); L.lerpVectors(l0, l1, k); };

bindFilm('throne', (lines, pic, title) => {
  const T = throneReady(); if (!T) return null;
  const at = (x, y, z) => new THREE.Vector3(T.x + x, y, T.z + z), h = playerPos().clone();   // (from the top step, in front of the seat)
  const said = (who, n = 0) => lines.filter(l => l[0] === who)[n], voice = lines.filter(l => ![YOU, ROOK, MAG].includes(l[0]));
  const shot = (t, fov, rig, line, extra = {}, does) => pic(t, (k, P, L, now) => { throneSays(line ? line[0] : null); if (does) does(now); rig(k, P, L); }, { fov, line, whole: true, ...extra });
  const his = said(MAG), out = [];
  // what he sees, from behind the boy's helmet, out through the shield: one figure at the far gate
  out.push(shot(3.6, 34, move(at(3.55, 3.02, -2.5), at(3.45, 2.98, -2.25), new THREE.Vector3(h.x + 0.6, 2.0, h.z), new THREE.Vector3(h.x, 1.9, h.z)), null, { title }));
  // ...and from there: how far it is
  if (said(YOU)) out.push(shot(2.6, 17, move(new THREE.Vector3(h.x + 1.5, 2.2, h.z + 6.2), new THREE.Vector3(h.x + 1.35, 2.15, h.z + 5.7), at(0.5, 3.4, 0)), said(YOU), { heroSpeaks: true }));
  // him
  if (said(ROOK)) out.push(shot(2.6, 34, move(at(3.55, 2.56, 1.42), at(3.45, 2.58, 1.26), at(2.72, 2.62, -0.4)), said(ROOK)));
  // the other one, from about the height of a boy of nine
  if (his) out.push(shot(3, 34, move(at(1.55, 1.95, 2.5), at(1.4, 2.0, 2.15), at(0.05, 3.55, -1.1)), his, { part: 0.56 }));
  // the two of them. Three knocks, and he goes on talking
  let rapped = false;
  if (his) out.push(shot(3, 40, move(at(4.5, 2.75, 1.7), at(4.3, 2.75, 1.45), at(1.75, 3.2, -0.8)), his, { part: 0.44 }, (now) => { if (!rapped && now > 0.9){ rapped = true; rookRap(0.6, 0.9); } }));
  // what the throne is made of
  if (voice[0]) out.push(shot(3, 32, move(at(-2.5, 4.1, 0.9), at(-0.6, 4.6, 0.9), at(-1.5, 4.5, -2), at(0.9, 5.2, -2)), voice[0], { comms: true }));
  // what you brought
  const spot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  if (voice[1]) out.push(shot(2.6, 24, (k, P, L) => { if (!keepsakeSpot(spot)) spot.p.set(h.x, 1.3, h.z); L.copy(spot.p); P.set(spot.p.x + 0.75, spot.p.y + 0.12, spot.p.z + 1.75 - 0.15 * k); }, voice[1], { comms: true }));
  // (whatever else is said is said over the last of it)
  for (const l of voice.slice(2)) out.push(shot(2.4, 24, out.at(-1).rig, l, { comms: true }));
  return out;
});
