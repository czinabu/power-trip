// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A TROOPER MODEL, SAT DOWN: folded at the hips and the knees, as the throne has it (game/throne.js), on something `high` m up off
// the `floor`. Every frame it sits, after the figure's own step (game/cast.js stepFigure). look: a point its eyes are on · lean:
// rad forward. Its hands know only a rifle: game/shoulder.js reachFor puts them on its knees, or on what it holds.
// Anybody built like a hero sits with player/anim/sit.js sitRig. (Used by the quiet scenes, game/quiet.js, and the people at home.)

import * as THREE from 'three';
import { clamp } from '../utils.js';
import { updateLegs } from '../enemies/gait.js';
import { LEG_E } from '../enemies/mesh.js';

const _v = new THREE.Vector3();
export function sitTrooper(F, dt, { high, floor, lean = 0.1, look = null }){
  const g = F.g, u = g.userData, s = g.scale.x;
  if (u.thighL){
    const J = high / s + 0.13, th = Math.acos(clamp((J - LEG_E.kneeY) / (LEG_E.hipY - LEG_E.kneeY), -1, 1)); g.position.y = floor + (J - LEG_E.hipY) * s; updateLegs(F, g, dt, 'off');
    for (const [t, k, f, side] of [[u.thighL, u.shinL, u.footL, -1], [u.thighR, u.shinR, u.footR, 1]]){ t.rotation.set(-th, 0, 0.13 * side); k.rotation.x = th - 0.12 * side; f.rotation.x = 0.06; }
  }
  if (u.chest){
    u.chest.rotation.x += 0.16 + lean * 0.8;
    // (the squad is shorter than you: a glance up, not a chin in the air and the dark inside of a helmet)
    if (u.head && look){ u.head.updateWorldMatrix(true, false); u.head.getWorldPosition(_v); u.head.rotation.x = clamp(Math.atan2(_v.y + 0.12 * s - look.y, Math.hypot(look.x - _v.x, look.z - _v.z)), -0.1, 0.6) - u.chest.rotation.x; }
  }
}
