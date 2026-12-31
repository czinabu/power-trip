// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A FEW CUTS NOBODY SEES — behind the loader (engine/rehearse.js) the hero's own arms go through a string of cuts, planned, aimed and posed as a
   fight has them, so that the first real one isn't slow; and the arms, the blade in them and the pose are put back as they stood. It has to be the
   real thing: a browser gets quick at exactly what it has seen, and with made-up paths for the planner the first cut of a fight was as slow as ever. */
import * as THREE from 'three';
import { G, player, isGunner } from '../../state.js';
import { FORM_OF } from '../../data/poses.js';
import { heldGrip } from '../helpers.js';
import { heldBlade } from '../animation.js';
import { anglePattern } from '../jedi/cutaim.js';
import { saberPose, swingPose, steerCut, applySaberPose } from './saber.js';

const STRING = [[0, 'mid', 'left'], [180, 'mid', 'right'], [90, 'high', 'forward'], [225, 'low', 'right']], MOMENTS = [0.03, 0.12, 0.25, 0.4, 0.6, 0.8, 1];
const nodesOf = (R, held) => [...Object.values(R), ...[R.armR, R.armL].flatMap(a => [a.sh, a.el, a.wr]), held.node, held.root, held.off && held.off.node, held.off && held.off.root].filter(o => o && o.isObject3D);

export function practiseSwings(rounds){
  const R = player.rig, held = isGunner() || !R ? null : heldBlade(); if (!held) return;
  const form = FORM_OF[G.stance] || 'niman', grip = heldGrip(), ahead = new THREE.Vector3();
  const nodes = nodesOf(R, held).map(o => [o, o.position.clone(), o.rotation.clone()]), pose = {}, quick = [R.armR.quick, R.armL.quick];
  for (const [k, v] of Object.entries(saberPose)) pose[k] = v && v.isVector3 ? v.clone() : v;
  try {
    for (let n = 0; n < rounds * STRING.length; n++){
      const [ang, h, dir] = STRING[n % STRING.length];
      const sw = { t: 0, at: G.gt, applied: false, step: n % 3, dur: 0.42, flowCut: false, pat: anglePattern(ang, h), dir, h, cutPitch: 0.2, flick: false, back: false, riposte: false, ripLine: false };   // (as jedi/combat.js makes one)
      for (const k of MOMENTS){
        sw.t = k * sw.dur; swingPose(R, held, grip, form, sw);
        R.chest.localToWorld(ahead.set(0.1, 0.1, 2.4)); steerCut(R, grip, sw, ahead, 0.2, 0.075, 0.13);
        applySaberPose(R, held, true);
      }
    }
  } finally {
    for (const k of Object.keys(saberPose)) if (pose[k] && pose[k].isVector3) saberPose[k].copy(pose[k]); else saberPose[k] = pose[k];
    for (const [o, p, r] of nodes){ o.position.copy(p); o.rotation.copy(r); }   // (by its angles: a hilt turned right over is told from one turned back by them)
    [R.armR.quick, R.armL.quick] = quick;
  }
}
