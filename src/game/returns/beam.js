// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A GUN ON YOUR SIDE that isn't in anybody's hands: a ship's, a gate's (game/returns/ship.js, gate.js). Every screen draws its own
// shots, at the foes it is shown; the host's are the ones that hurt.
import * as THREE from 'three';
import { enemies } from '../../state.js';
import { scene } from '../../engine/renderer.js';
import { V3 } from '../../utils.js';
import { damageEnemy } from '../../enemies/damage.js';
import { sparks } from '../../fx/ink.js';
import { dispose } from '../twists/kit.js';
import { S as SFX } from '../../audio/sfx.js';

const LIFE = 0.12, UP = new THREE.Vector3(0, 1, 0);
// G: { every, dmg, r } (s between shots, what one does, m it reaches)
export function beamGun(G, color = 0xffb060){
  const shots = []; let next = 0;
  return {
    // the nearest it can hit from there, or null
    aim(from){ let best = null, bd = G.r; for (const e of enemies){ if (e.dead || e.t.beast || e.converted || e.state === 'spawn') continue; const p = e.group.position, d = Math.hypot(p.x - from.x, p.z - from.z); if (d < bd){ bd = d; best = e; } } return best; },
    fire(dt, from, e, host){
      if ((next -= dt) > 0 || !e) return; next = G.every;
      const p = e.group.position, to = V3(p.x, p.y + 1, p.z), len = from.distanceTo(to), dir = to.clone().sub(from).normalize();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false, depthWrite: false }));
      m.position.copy(from).add(to).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, dir); m.scale.y = len; m.userData.noBake = true;
      scene.add(m); shots.push({ m, t: LIFE }); sparks(to, color, 4, 7); SFX.gun('allyScout', { pos: from });
      if (host) damageEnemy(e, G.dmg, V3(dir.x, 0, dir.z).normalize(), 3, false, true, { ally: true });
    },
    step(dt){ for (const s of [...shots]){ s.t -= dt; s.m.material.opacity = Math.max(0, s.t / LIFE); if (s.t <= 0){ scene.remove(s.m); dispose(s.m); shots.splice(shots.indexOf(s), 1); } } },
    end(){ for (const s of shots){ scene.remove(s.m); dispose(s.m); } shots.length = 0; },
  };
}
