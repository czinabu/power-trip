// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOEVER IS AT THE QUIET HOUSE, in the two chapters it is in (game/quiet-house.js and game/keeper.js): people who stand, sit, walk to a
// place and look at whoever is talking, each under a name of the chapter's own. `who()`: the chapter's list of them, { id: figure }.

import * as THREE from 'three';
import { G } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { sfx } from '../audio/sfx.js';
import { commsSpeaker } from './story.js';
import { inHand } from './in-hand.js';
import { makeFigure, stepFigure, dropFigure, castOf } from './cast.js';
import { kneel } from './kneeling.js';
import { CUT_SPOTS } from '../data/recuts.js';

const P = CUT_SPOTS.house, Y = P.top, _a = new THREE.Vector3(), CROWD = 'SOMEBODY OF THE HOUSE';
export const HOUSE_LOOKS = [['short', 0x7a5238, 0x1e1712], ['bald', 0xc69a78, 0x6a5a4a], ['long', 0x5a3a28, 0x2a2018], ['topknot', 0xe0b48e, 0x9a7a4c], ['buzz', 0x9a6a4a, 0x8a8680]];
export const THREE_OF = [['olla', 'OLLA'], ['brant', 'BRANT'], ['pip', 'PIP']];
// the floor there: the step, the gallery over the wall, or the ground below the hedge
export const floorAt = (x, z) => groundAt(x, z, z < P.edge ? Y + (x > P.gallery.x[0] && x < P.gallery.x[1] && z > P.gallery.z[0] && z < P.gallery.z[1] ? P.gallery.up + 1 : 2.4) : 1);
// knocking, heard and not seen: n of them, v loud
export function thumps(v, n){ let t = 0; for (let i = 0; i < n; i++){ const p = 62 + Math.random() * 46; setTimeout(() => { if (G.mode === 'play') sfx(p, 0.16, 'sine', v * (0.6 + Math.random() * 0.4), p * 0.6); }, t); t += 90 + Math.random() * 190; } }

export function folkOf(who){
  function person(id, name, x, z, yaw, look){
    const W = who(); if (W[id]) return W[id]; const opts = { scene: true, empty: true };
    if (look){ const D = castOf(name).look.jedi; opts.look = { jedi: { ...D, parts: { ...D.parts, hair: look[0] }, palette: { ...D.palette, skin: look[1], hair: look[2] } } }; }
    const F = makeFigure(name, x, z, yaw, opts); if (!F) return null; F.id = id; F.sits = false; F.eyes = null; F.g.position.y = floorAt(x, z); return W[id] = F;
  }
  const stand = (F, x, z, yaw) => { if (!F) return; F.to = null; F.walking = false; F.sits = false; F.busy = false; F.target.vis.position.y = 0; F.g.position.set(x, floorAt(x, z), z); if (yaw != null) F.g.rotation.y = yaw; F.g.visible = true; };
  const leave = (id) => { const W = who(); if (W[id]){ dropFigure(W[id]); delete W[id]; } };
  const goTo = (F, x, z, v = 1.7) => { if (F){ F.sits = F.busy = false; F.target.vis.position.y = 0; F.to = { x, z, v }; } };
  function step(dt){
    const h = playerPos(), sp = commsSpeaker(), scened = !!inHand();
    for (const F of Object.values(who())){
      const g = F.g.position, d = Math.hypot(g.x - h.x, g.z - h.z); F.talk = sp === F.name && F.name !== CROWD; if (!F.g.visible) continue;
      if (F.to){ const dx = F.to.x - g.x, dz = F.to.z - g.z, l = Math.hypot(dx, dz), v = F.to.v * dt; if (l <= v + 0.02){ F.to = null; F.walking = false; } else { g.x += dx / l * v; g.z += dz / l * v; F.walking = true; const a = Math.atan2(dx, dz); F.g.rotation.y += Math.atan2(Math.sin(a - F.g.rotation.y), Math.cos(a - F.g.rotation.y)) * Math.min(1, dt * 7); } }
      F.look = F.sits || F.to ? null : F.eyes || (scened || d < 9 ? _a.set(h.x, h.y + 1.9, h.z).clone() : null); F.busy = F.sits;
      if (d < 40 || scened || !F.posed){ F.posed = true; stepFigure(F, dt); if (F.sits) kneel(F); if (F.after) F.after(dt); }
    }
  }
  return { person, stand, leave, goTo, step };
}
