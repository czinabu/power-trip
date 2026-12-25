// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOCKER OPENS: the night the Mandalorian found him (data/missions-finding.js), as a scene with pictures of its own.
// The words are data/cutscenes.js 'found'. Every lens is placed by hand round one spot, the locker at the far end of the
// hold, and it is nearly always down where he is: a boy of three, looking up at somebody very large with no face.
//
// The world stands still under a scene, so the boy (the mission's prize, game/endings.js) is moved from here: he comes out
// from under his arms as he is spoken to, and by the last picture he is on his feet and out of the door.

import * as THREE from 'three';
import { bindFilm } from './cutscene.js';
import { endingState } from './endings.js';
import { animateCivilian } from '../enemies/civilian.js';
import { playerPos } from '../player/helpers.js';
import { player } from '../state.js';
import { net } from '../net/session.js';
import { clamp } from '../utils.js';
import { FLATS_SPOTS } from '../world/arenas/saltflats.js';

const [LX, LZ] = FLATS_SPOTS.locker, HIM = [22.5, LZ], HERO = [LX - 0.25, LZ];   // where the two of them stand
const at = (x, y, z) => new THREE.Vector3(x, y, z);
// one picture: a lens easing from p0 to p1 (a touch, never a sweep), looking from l0 to l1
const move = (p0, p1, l0, l1 = l0) => (k, P, L) => { P.lerpVectors(p0, p1, k); L.lerpVectors(l0, l1, k); };

bindFilm('found', (lines, pic) => {
  const E = endingState(), m = E.prize && E.prize.m, mine = net.role !== 'guest', S = { t: 0, all: 0, go: 0 };
  if (mine){ const p = playerPos(); p.x = HERO[0]; p.z = HERO[1]; }
  // he looks out from under his arms, then up, and up; and in the last picture he comes out to the hand held out to him
  const boy = (t, last) => {
    const dt = clamp(t >= S.t ? t - S.t : t, 0, 0.1); S.t = t; S.all += dt; if (last) S.go += dt; if (!m) return;
    const out = clamp((S.all - 1.5) / 1.3, 0, 1), step = clamp((S.go - 0.7) / 1.1, 0, 1), down = clamp(S.go / 0.8, 0, 1);
    E.prize.cower = 1 - out;
    m.position.x = E.prize.o.prize.at[0] - 1.12 * step; m.rotation.y = -Math.PI / 2;
    animateCivilian(m, E.prize.st, dt, false, 1 - out);
    const h = m.userData.head; if (h) h.rotation.x -= 0.5 * out - 0.2 * down;
  };
  const shot = (t, fov, rig, line, me, kneel) => pic(t, (k, P, L, now) => { boy(now, kneel && kneel.reach); if (mine) player.kneel = kneel || null; rig(k, P, L); }, { fov, line, heroSpeaks: !!me });
  const face = at(HIM[0], 0.97, HIM[1]), helm = at(HERO[0], 2.42, HERO[1]);
  return [
    // from the back of the locker, past him: light, and then whoever is standing in it
    shot(2.6, 48, move(at(23.12, 1.12, LZ + 0.62), at(23.02, 1.02, LZ + 0.5), at(HERO[0], 1.6, LZ), at(HERO[0], 1.95, LZ))),
    // from over the hero's shoulder: how small he is
    shot(2.3, 30, move(at(19.1, 2.95, LZ + 1.25), at(19.35, 2.8, LZ + 1.15), at(HIM[0] - 0.3, 0.95, LZ)), lines[0], false),
    // up at the helmet, from where he is
    shot(2.0, 34, move(at(22.25, 0.86, LZ + 0.5), at(22.1, 0.9, LZ + 0.46), helm), lines[1], true),
    // his face (and out of the picture, the hero gets down to it)
    shot(2.2, 24, move(at(20.95, 1.2, LZ + 0.62), at(21.1, 1.16, LZ + 0.55), face), lines[2], false, {}),
    // the two of them, one knee down, a hand out
    shot(3.0, 50, move(at(21.1, 1.0, LZ + 2.3), at(21.02, 1.06, LZ + 2.12), at(21.06, 1.18, LZ), at(20.98, 1.2, LZ)), lines[3], true, { reach: 1 }),
  ];
});
