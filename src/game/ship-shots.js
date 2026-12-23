// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SHIP SHOTS: a chapter that starts on the way in (data/cutscene-stage.js `ship`). The hero's own ship (world/flight.js)
   roars past a lens hung in the sky, the lens gives chase down its tail toward the field and leans with it as it banks
   (a beat behind, and less far: the lens is another ship following, not bolted on), and as the wide look comes up the ship
   pulls away over the hero's head. game/cutscene.js playOpening puts these in front of the wide look. */

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { flyingShip } from '../world/flight.js';
import { flyby } from '../audio/director.js';
import { MUSIC } from '../audio/music.js';

const SHIP = { v: 34, by: 2.5, chase: 4.0, over: 26, sway: 7, rate: 1.05, bank: 0.4, lag: 0.38, lean: 0.55, off: 17, clear: 7 };   // (clear: how far the lens looks to the left of it, m: the title sits there)
const A = new THREE.Vector3(), B = new THREE.Vector3();
let F = null;   // the ship in the air now

export function dropShip(){ if (F && F.ship) F.ship.drop(); F = null; }

// where the ship is `t` seconds in: down a straight line that ends over the hero, swaying off it and back
function at(t, out){
  const s = (t - F.end) * F.v, k = Math.max(0, Math.min(1, t / F.end)), side = Math.sin(t * SHIP.rate + 0.6) * SHIP.sway * Math.min(1, Math.max(0, (F.end + 1 - t) / 2));
  const y = F.y + F.over + (F.alt - F.over) * (F.level ? (t < F.end ? 1 : 0) : 1 - k * k * (3 - 2 * k)) + Math.max(0, t - F.end) * 9;
  return out.set(F.x + F.sin * s + F.cos * side, y, F.z + F.cos * s - F.sin * side);
}
const bankAt = (t) => t > F.end + 1 ? 0 : Math.sin(t * SHIP.rate + 0.6) * SHIP.bank;   // (into the turn: it leans the way it is swinging back)
function fly(t){
  if (!F.ship) return;
  const g = F.ship.g; at(t, g.position); at(t + 0.12, B).sub(g.position);
  g.rotation.set(-Math.atan2(B.y, Math.hypot(B.x, B.z)), Math.atan2(B.x, B.z), bankAt(t));
  F.ship.step(t);
}

export function shipShots(o, title, wide){
  const pp = playerPos(), yaw = G.yaw + (o.turn || 0);
  dropShip();
  F = { x: pp.x, y: pp.y, z: pp.z, sin: Math.sin(yaw), cos: Math.cos(yaw), v: o.v || SHIP.v, alt: o.alt || 40, over: o.over || SHIP.over, level: o.chase === false, end: SHIP.by + SHIP.chase, ship: null };
  const side = o.side || 1, aspect = Math.max(1, 1.5 * innerHeight / innerWidth), still = new THREE.Vector3();
  const go = (heavy) => () => { if (!F) return;
    if (!F.ship){ F.ship = flyingShip(); scene.add(F.ship.g); }
    flyby(heavy ? 12 : 26, side * 0.5, heavy); };
  // past a lens that hangs where it is and turns to follow, from ahead of the ship to its tail
  const by = { on: 'hero', from: [0, 1, 1], to: [0, 1, 1], look: { on: 'hero', h: 1 }, t: SHIP.by, kind: 'ship', fov: 44, still: true,
    aim(){ go(true)(); MUSIC.shipIn(SHIP.by + (o.chase !== false ? SHIP.chase : 0), SHIP.by); at(SHIP.by * 0.52, still); still.x += F.cos * side * SHIP.off * aspect; still.z -= F.sin * side * SHIP.off * aspect; still.y -= 4.5; },
    rig(k, P, L, t){ fly(t); P.copy(still); at(t - 0.05, L); } };
  // down its tail
  const chase = { on: 'hero', from: [0, 1, 1], to: [0, 1, 1], look: { on: 'hero', h: 1 }, t: SHIP.chase, kind: 'ship', fov: 52, title,
    rig(k, P, L, t){ const T = SHIP.by + t; fly(T);
      at(T - 0.16, A); const back = (31 - 5 * k) * aspect, off = side * (6 - 9 * k);
      P.set(A.x - F.sin * back + F.cos * off, A.y + 6.5 - 1.5 * k, A.z - F.cos * back - F.sin * off);
      at(T, A); const c = aspect > 1 ? 0 : SHIP.clear; L.set(A.x + F.sin * 26 + F.cos * c, A.y - 5, A.z + F.cos * 26 - F.sin * c); },
    roll: (t) => bankAt(SHIP.by + t - SHIP.lag) * SHIP.lean };
  chase.aim = () => {};
  const down = o.chase !== false;   // (a field ringed by cliffs: only the pass, high up, and the wide look)
  // the wide look, the ship pulling away over it
  if (down) wide.title = undefined;
  wide.t = 3.4;
  // (the lens finds it going, then comes down off it onto the hero)
  wide.after = (t, L) => { fly(F.end + 1 + t); const k = Math.min(1, t / 1.9); L.lerp(at(F.end + 1 + t, A), 1 - k * k * (3 - 2 * k)); };
  return down ? [by, chase] : [by];
}
