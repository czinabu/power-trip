// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW IT ENDS FOR A KNIGHT WHO WENT TO VEXIS (the places, the words and the lenses: data/knight-ends.js; how such a part goes: game/crossed.js). The
// first is on chapter 14's floor with its lamp lit (shared.nights), the second on the temple steps, where Sefa has the lamp.

import * as THREE from 'three';
import { G, shared } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { oilLamp } from '../world/arenas/farmhouse.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { KNIGHT_ENDS, HALL, STEPS, withoutTarn } from '../data/knight-ends.js';
import { answer, storyWords } from './choices.js';
import { crossedMission, crossedPart, inD } from './crossed.js';

for (const id of Object.values(KNIGHT_ENDS)) crossedMission(id, 'dark');
const told = (D) => withoutTarn(D, answer('tarn') === 'struck', storyWords);
let L = null;
const flicker = () => 1 + Math.sin(G.gt * 11.3) * 0.035 + Math.sin(G.gt * 27.1) * 0.025;
function drop(){ if (!L) return; for (const l of L.lights) releasePoolLight(l); if (L.lamp) scene.remove(L.lamp.g); L = null; }

crossedPart('knighthall', HALL, { told,
  frame(dt, def){
    const S = shared.nights; if (!def || def.id !== KNIGHT_ENDS.sat || !S) return;
    if (!L){ L = { lights: [holdPoolLight(0xffb060, 0, 20), holdPoolLight(0xffc890, 0, 15)] }; S.chalk.set(27); S.dark = 0; S.lamp.g.position.set(...HALL.lamp); S.leaf.forEach((g, n) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + (n ? 1 : -1) * 1.55; }); }
    const k = flicker(); S.lamp.set(k); const [a, b] = L.lights; if (a){ a.position.set(HALL.lamp[0], 1.2, HALL.lamp[2] - 0.7); a.intensity = 26 * k; } if (b){ b.position.set(-1.4, 3.4, HALL.at.z - 1.6); b.intensity = 18 * k; }
  },
  act(what, late, X, api){ if (what === 'leave'){ api.go.vael = [0.1, 11, 0, 1.5]; } },
  // (he looks at the floor by your feet, or at the children)
  step(dt, X, api){ const at = api.at('vael'); if (at) api.look.vael = api.S.speaker === 'HARL' || api.S.shot === 'two' ? V3(HALL.at.x - 3.2, 1.0, HALL.at.z + 0.8) : V3(HALL.at.x - 0.9, 0.3, HALL.at.z + 0.9); },
  clear: drop,
});
crossedPart('knightsteps', STEPS, { told,
  frame(dt, def){
    if (!def || def.id !== KNIGHT_ENDS.broke) return;
    if (!L){ const tin = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.5, metalness: 0.6 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 0.8 }); L = { lights: [holdPoolLight(0xffb060, 0, 15), holdPoolLight(0xffc890, 0, 12)], lamp: oilLamp(tin, dark) }; L.lamp.g.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); scene.add(L.lamp.g); }
    const [x, z] = inD(STEPS, [-0.75, -3.9]), y = groundAt(x, z, 1.4), k = flicker(); L.lamp.g.position.set(x, y, z); L.lamp.set(k); const [a, b] = L.lights, [bx, bz] = inD(STEPS, [-1.4, 0.6]);
    if (a){ a.position.set(x, y + 1.0, z); a.intensity = 16 * k; } if (b){ b.position.set(bx, 3.4, bz); b.intensity = 9; }
  },
  act(what, late, X, api){ if (what === 'up') api.go.six = [-1.7, -2.4, 0, 1.3]; },
  step(dt, X, api){ const s = api.at('six'), up = api.at('tarn'); if (s && up) api.look.six = V3(up.x, 2.2, up.z); if (api.S.shot === 'foot' && up){ const [x, z] = inD(STEPS, [-1.1, -4.3]); api.look.tarn = V3(x, 1, z); } else delete api.look.tarn; },
  clear: drop,
});
