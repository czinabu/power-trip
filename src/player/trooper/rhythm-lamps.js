// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BATTLE RHYTHM ON HIM: three small lamps up the back of the ARC trooper's pack, where the camera sees them, one lit for
// each step of the meter (player/gunner-flow.js, data/gunner-flow.js RHYTHM). Full, all three pulse: COORDINATED FIRE is
// ready. Drawn only, on this player's own trooper.

import * as THREE from 'three';
import { G, player, isTrooper } from '../../state.js';
import { jointOf } from '../model/newman/gunner.js';
import { flowTier } from '../gunner-flow.js';

const OFF = new THREE.Color(0x16222c), ON = new THREE.Color(0.08, 0.85, 1.9), FULL = new THREE.Color(0.7, 1.7, 2.6), PLATE = 0x0b1016;
// how far back the pack's face stands, by what he carries (player/model/trooper.js backpack, and the Commando's field pack)
const FACE = { standard: -0.19, radio: -0.296, heavy: -0.338, commando: -0.3 }, UP = 0.162;
const geo = new THREE.BoxGeometry(0.105, 0.03, 0.014), plateGeo = new THREE.BoxGeometry(0.135, 0.15, 0.012);
let lamps = null, on = null;
const bars = [];

function mount(chest){
  if (!lamps){
    lamps = new THREE.Group();
    for (let i = 0; i < 3; i++){ const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: OFF, toneMapped: false })); m.position.y = (i - 1) * 0.044; bars.push(m); lamps.add(m); }
    const plate = new THREE.Mesh(plateGeo, new THREE.MeshBasicMaterial({ color: PLATE })); plate.position.z = 0.005; lamps.add(plate); }
  const parts = ((player.look || {}).trooper || {}).parts || {};
  lamps.position.set(0, UP, (parts.backpack && parts.backpack !== 'standard' ? FACE[parts.backpack] : parts.torso === 'commando' ? FACE.commando : 0) || FACE.standard);
  chest.add(lamps); on = chest;
}
export function updateRhythmLamps(){
  const chest = isTrooper() && player.rig && jointOf(player, 'chest', 'trooper');
  if (!chest){ if (lamps) lamps.visible = false; return; }
  if (on !== chest || lamps.parent !== chest) mount(chest);
  lamps.visible = true;
  const t = player.flowSig ? 3 : flowTier(), beat = 0.6 + 0.4 * Math.sin(G.gt * 9);
  bars.forEach((m, i) => { m.material.color.copy(i < t ? (t >= 3 ? FULL : ON) : OFF); if (t >= 3) m.material.color.multiplyScalar(beat); });
}
