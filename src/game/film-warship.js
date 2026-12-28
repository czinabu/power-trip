// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY UP TO THE WARSHIP: how the fifth chapter of Act IV opens (its words: data/campaign-gate.js `gate-warship`;
// data/cutscene-stage.js `film: 'warship'`). The ship and the stolen shuttle are a model hung over the hangar's roof for as long
// as it lasts, with the real sky and the planet behind them, so how small you are next to it is the whole of the picture.
//
// Four lenses: the ship; the shuttle going in under it; its belly coming over; and then you, on the deck.

import * as THREE from 'three';
import { bindFilm } from './cutscene.js';
import { scene } from '../engine/renderer.js';
import { shared } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { warshipMesh } from '../world/craft/warship.js';
import { craftMesh } from '../world/craft/index.js';

const O = new THREE.Vector3(0, 30, 0), LONG = 30;   // where it hangs, and how long it is there, m (level with the planet: data/worlds.js destroyer)
let set = null;
function build(){
  if (set) return set;
  const g = new THREE.Group(), ship = warshipMesh({ sun: [-0.7, 0.55, 0.6], dark: 0.3, haze: 0x3c3a5c, hazed: 0.08 }), us = craftMesh('dropship', { color: 0xb8c0cc, color2: 0x5a6270 }, true);
  ship.scale.setScalar(LONG); us.scale.setScalar(0.03); us.traverse(m => { m.castShadow = false; m.userData.passThrough = true; }); g.position.copy(O); g.add(ship, us); scene.add(g);
  // (the hangar itself is not there yet: only the sky over it)
  const away = shared.arenaGroup.children.filter(m => m.visible && !m.isLight && !(m.geometry && m.geometry.type === 'SphereGeometry' && m.material.side === THREE.BackSide)); for (const m of away) m.visible = false;
  return set = { g, us, away };
}
export function dropWarship(){ if (set){ scene.remove(set.g); for (const m of set.away) m.visible = true; set = null; } }
const move = (p0, p1, l0, l1 = l0) => (k, P, L) => { P.lerpVectors(p0, p1, k); L.lerpVectors(l0, l1, k); };
const at = (x, y, z) => new THREE.Vector3(x, y, z).add(O);

bindFilm('warship', (lines, pic, title) => {
  const h = playerPos().clone();
  // the shuttle's way in: up from under the lens to the light in the ship's belly
  const from = new THREE.Vector3(5.2, -5.4, 13), to = new THREE.Vector3(0.2, -1.6, -3.0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const fly = (u) => { const S = build(); S.us.position.lerpVectors(from, to, u); S.us.position.y -= Math.sin(u * Math.PI) * 0.5; _a.lerpVectors(from, to, Math.min(1, u + 0.02)); _a.y -= Math.sin(Math.min(1, u + 0.02) * Math.PI) * 0.5; S.us.lookAt(_b.copy(_a).add(O)); };
  const shot = (t, fov, rig, line, u0, u1, extra = {}) => pic(t, (k, P, L) => { fly(u0 + (u1 - u0) * k); rig(k, P, L); }, { fov, line, whole: true, ...extra });
  const near = (a, b, c) => (k, P, L) => { const p = set.us.position; P.set(p.x + a, p.y + b, p.z + c).add(O); L.copy(p).add(O); L.y += 0.2; };
  const out = [
    shot(4.6, 42, move(at(9.5, -3.4, 25), at(8.6, -3.2, 23.4), at(-0.6, 0.6, 0)), lines[0], 0, 0.3, { title }),
    shot(2.4, 30, near(0.95, 0.12, 2.3), lines[1], 0.3, 0.48, { heroSpeaks: true }),
    shot(3.2, 50, move(at(2.2, -4.6, 7.6), at(1.9, -4.4, 6.4), at(0.2, -0.6, -3)), lines[2], 0.48, 0.9),
  ];
  // and set down in there. The rest of it she says over the deck
  const deck = move(new THREE.Vector3(h.x + 6.4, 1.5, h.z + 7.2), new THREE.Vector3(h.x + 5.9, 1.5, h.z + 6.4), new THREE.Vector3(h.x - 2.4, 2.4, h.z));
  for (const l of lines.slice(3)) out.push(pic(3, (k, P, L) => { dropWarship(); deck(k, P, L); }, { fov: 40, line: l, whole: true, comms: true }));
  return out;
});
