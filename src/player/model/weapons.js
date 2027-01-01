// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WEAPON MODELS — a registry of hand-held gear, each mounted on a named rig socket (rig.js) with its own grip.
//   hold   — which pose family the weapon wants (saber-1h, pistol, rifle-2h). animation.js still picks poses by
//            hero/weapon today; this tag is where per-weapon holds plug in when that's reworked.
//   socket — default mount (handR / handL / back / hipL / hipR)
//   grip   — position + rotation of the weapon in the socket: change this to change how it's held
//            (the lightsaber also has a regular/reverse grip preference, see applySaberGrip)
//   build  — returns { group, ...hooks } built in the current render style
// Adding a weapon type = one entry here + mounting it in mountLoadout().

import { offGrip } from '../../data/forms.js';
import { offSaberOf } from '../../data/saber-parts.js';
import * as THREE from 'three';
import { addGear, hasGear } from './gear.js';
import { loft, plate, block, ngon, chamfer } from './shapes.js';
import { glow, glow as GLOW } from '../../engine/renderer.js';
import { carriedLight } from '../../fx/lights.js';
import { bladeCoreGeo, bladeGlowGeo, bladeGlowMat, bladeCoreMat } from '../../fx/blade-glow.js';
import { startHandoff } from '../anim/handoff.js';
import { buildHilt } from './hilt.js';
import { HAND_SCALE } from './proportion.js';
import { BODY } from './body.js';

const glowMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
/* THE FIST — where a closed hand holds what it grips, in the wrist joint's frame (the right hand; the left mirrors x): the
   hollow the curled fingers close round, below the palm and to its inner side (model/jedi.js hand). Every hand-held
   weapon mounts its grip HERE, not on the wrist joint, so a hilt or a blaster's grip passes through the fingers, and
   anything that turns it (the pose's aim, a flourish, a blade kept out of the body) turns it about the fist. */
export const FIST = [-0.035, -0.1, 0];
// the new body's own hand (model/body.js) is longer and closes further down: its hollow, off the palm in
// the curl of the fingers, solved with them (model/jedi.js CLOSED.grip)
if (BODY.on && BODY.data?.fingers) FIST.splice(0, 3, -0.054 * HAND_SCALE, -0.142 * HAND_SCALE, 0);
export const fistAt = (side = 1) => [FIST[0] * side, FIST[1], FIST[2]];
/* A HILT IN THE FIST runs across the hand, through the curled fingers: the regular blade leaves the thumb side (the hand's
   +z) leaning a little on toward the knuckles, as a hammer grip holds a sword, and the reverse blade leaves the little
   finger's side. (The saber's built blade runs down its root's −y, flipped for the regular grip: see applySaberGrip.) */
export const HILT_TURN = [-1.31, 0, 0];
/* A SABER in the new body's hand slants with the knuckles in the hollow of the fingers. Solved with the closed hand
   (model/jedi.js CLOSED.hilt); the left hand mirrors both */
export const SABER_FIST = [...FIST];
if (BODY.on && BODY.data?.fingers){ SABER_FIST.splice(0, 3, -0.056 * HAND_SCALE, -0.147 * HAND_SCALE, 0); hiltAlong(0.33, 0.24, -0.91); }
function hiltAlong(x, y, z){   // HILT_TURN, leaned the shortest way until the hilt runs along (x, y, z)
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...HILT_TURN)), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
  const e = new THREE.Euler().setFromQuaternion(q.premultiply(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(x, y, z).normalize())));
  HILT_TURN.splice(0, 3, e.x, e.y, e.z);
}
function endForEnd(r){ const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)).multiply(new THREE.Quaternion(1, 0, 0, 0))); return [e.x, e.y, e.z]; }
export const saberFistAt = (side = 1) => [SABER_FIST[0] * side, SABER_FIST[1], SABER_FIST[2]];
export const hiltTurn = (side = 1) => [HILT_TURN[0], HILT_TURN[1] * side, HILT_TURN[2] * side];
export const SABER_LIGHT = 8, DARK_LIGHT = 6;   // the blade PointLights at full, in a dark arena (scaled by glow.light)

/* THE MANDO's BLASTERS row (data/beskar-forge.js): what his pistols and his long guns are made of. Each names what stands in
   for the guns' own materials (a styles.js key, or one of the pistols' roles); what it leaves out stays as it was. */
const GUN_FINISH = {
  bone: { gunMetal: { c: 0xe3d6b8, m: 0, r: 0.8 }, gunDark: { c: 0x3b2a1d, m: 0, r: 0.8 }, steel: { c: 0xcdbf9f, m: 0, r: 0.7 }, wood: { c: 0x6e4a2d }, brass: { c: 0x9a6b3a } },
  night: { gunMetal: { c: 0x1f2d50, m: 0.8, r: 0.28 }, gunDark: { c: 0x10141f }, steel: { c: 0x3f62b0, m: 0.8, r: 0.25 }, wood: { c: 0x11131b }, brass: { c: 0xa9bbdc, m: 0.8 } },
  gilded: { gunMetal: { c: 0xdcae4e, m: 0.8, r: 0.3 }, gunDark: { c: 0x17171b }, steel: { c: 0x1f2026, m: 0.7 }, wood: { c: 0x2b1614 }, brass: { c: 0xf0c869, m: 0.8 } },
  heirloom: { gunMetal: { c: 0x97a1ad, m: 0.75, r: 0.34 }, gunDark: { c: 0x7e2622, m: 0.2, r: 0.35 }, steel: { c: 0xa3adb9, m: 0.75, r: 0.34 }, wood: { c: 0x8a2c25 }, brass: { c: 0xdcae4e, m: 0.8 } },
};
const gunMats = (S, finish) => Object.fromEntries(Object.entries(GUN_FINISH[finish] || {}).map(([k, o]) => [k, S.mat(k === 'wood' ? 'leather' : k === 'gunDark' ? 'gunDark' : 'gunMetal', o)]));

export const WEAPON_MODELS = {
  saber: {
    hold: 'saber-1h', socket: 'handR', grip: { pos: SABER_FIST, rot: HILT_TURN },
    // hilt: the saber builder's parts (look.jedi.hilt: model/hilt.js), so every saber the hero carries is the one they built
    build(S, hilt){
      const g = new THREE.Group(), root = new THREE.Group(); g.add(root);   // root flips for the regular grip (see applySaberGrip)
      const pieces = buildHilt(S, root, hilt);
      root.userData.pommel = pieces.pommel; root.userData.pieces = pieces;
      const glow = new THREE.Mesh(bladeGlowGeo(0.085, 0.06, 1.6), bladeGlowMat(0x33bbff, 0.45));
      const blade = new THREE.Mesh(bladeCoreGeo(0.034, 0.022, 1.55), bladeCoreMat(glow.material));   // (the blade's look: fx/blade-glow.js)
      blade.position.y = 0.95;
      glow.position.y = 0.95;
      glow.userData.saberTrail = { hilt: -1 };   // its streak (fx/trail.js) follows this glow, emitter end down
      const light = carriedLight(new THREE.PointLight(0x44bbff, SABER_LIGHT * GLOW.light, 9)); light.position.y = 0.9;
      root.add(blade, glow, light);
      /* THE SABER STAFF (data/forms.js staff): the hilt runs on past the pommel to a second emitter, STAFF.end below the
         fist, and a second blade leaves it the other way. The off hand closes on the hilt at STAFF.off. The second
         blade and its glow are children of the first, so they light, retract, re-ignite, smear and hide with it
         (fx/trail.js setBladeLen keeps them on their emitter as the length changes). Hidden until setSaberStaff. */
      const staff = new THREE.Group(); staff.visible = false; root.add(staff);
      S.add(loft([
        { y:-STAFF.end - 0.01, w:0.062, d:0.062 }, { y:-STAFF.end + 0.02, w:0.082, d:0.082 }, { y:-STAFF.end + 0.05, w:0.068, d:0.068 },
        { y:-0.2, w:0.064, d:0.064 }, { y:-0.18, w:0.078, d:0.078 }, { y:-0.16, w:0.07, d:0.07 },
      ], ngon(8, Math.PI/8)), 'hilt', staff);   // (from the grip's end down: the pommel goes while the staff is out)
      for (let i = 0; i < 4; i++) S.add(block(0.072, 0.012, 0.072, 0.4), 'leather', staff, [0, -STAFF.off - 0.05 + i*0.03, 0], [0,0,0], { outline: false });   // the off hand's wrap
      S.add(block(0.022, 0.035, 0.03, 0.3), 'gunDark', staff, [0, -STAFF.end + 0.1, -0.038], [0,0,0], { outline: false });   // its own activator
      S.add(block(0.09, 0.02, 0.09, 0.4), 'accent', staff, [0, -0.17, 0], [0,0,0], { outline: false });   // the coupling at the middle
      const blade2 = new THREE.Mesh(blade.geometry, blade.material), glow2 = new THREE.Mesh(glow.geometry, glow.material);
      blade2.rotation.x = glow2.rotation.x = Math.PI;
      blade.add(blade2); glow.add(glow2);
      blade2.visible = glow2.visible = false;
      glow2.userData.saberTrail = { hilt: -1 };   // flipped, so its local -y is still the end at its emitter
      /* THE CROSSGUARD (data/saber-parts.js): a short blade out of each of its vents, for show like the emitter itself. Both
         of a pair hang on the main blade's core (whose width never changes), so they light, retract and hide with it */
      const sides = !hilt || hilt.emitter !== 'crossguard' ? [] : [-1, 1].map(sx => {
        const b = new THREE.Mesh(bladeCoreGeo(0.017, 0.013, SIDE.long), blade.material), g2 = new THREE.Mesh(bladeGlowGeo(0.044, 0.034, SIDE.long + 0.04), glow.material);
        b.rotation.z = g2.rotation.z = -sx * Math.PI / 2; blade.add(b, g2);
        return { sx, blade: b, glow: g2 };
      });
      const staffParts = { hilt: staff, blade2, glow2, sides };
      root.userData.staffParts = staffParts;
      fitStaffBlades(blade, glow, staffParts, 1);
      return { group: g, bladeRoot: root, blade, glow, light, staff: staffParts };
    },
  },

  /* THE SIDEARMS — one mount per hand holding three looks, only the drawn one shown (setPistolLook): the Mando's
     BLASTER PISTOL (long barrel, silver muzzle sleeve, brass rail, wooden grip), his DUAL BLASTERS (polished steel,
     slotted barrel with brass inlays, open sculpted grip) and the trooper's DC-17 (a boxy slab slide with a side
     window and three slats, a straight tapered grip). All three keep the muzzle near z 0.38 (mando/weapons.js MUZZLES). */
  pistol: {
    hold: 'pistol', socket: 'handR', grip: { pos: FIST, rot: [1.15, 0, 0] },   // pre-tilted so the raised aim pose points at the reticle
    build(S, finish){
      const g = new THREE.Group(), M = gunMats(S, finish);
      const looks = { blaster: new THREE.Group(), duals: new THREE.Group(), dc17: new THREE.Group() };
      for (const k in looks){ looks[k].visible = k === 'blaster'; g.add(looks[k]); }
      const emitter = (par, col, z) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.03, 8), new THREE.MeshBasicMaterial({ color: col }));
        e.rotation.x = Math.PI/2; e.position.set(0, 0.115, z); par.add(e); };
      const brass = S.mat('accent', { c: 0xc8a24a }), steel = S.mat('gunMetal', { c: 0xc4c9d2 }), wood = S.mat('leather', { c: 0x5a3a22 });
      // BLASTER PISTOL (the Mando's single)
      { const b = looks.blaster;
        if (!addGear(S, 'pistol-blaster', b, { brass, steel, wood, ...M })){
          S.add(block(0.046, 0.15, 0.06, 0.3), wood, b, [0, -0.02, 0], [0.34, 0, 0]);                      // the wooden grip
          S.add(block(0.05, 0.075, 0.2, 0.3), 'gunDark', b, [0, 0.085, 0.07]);                             // the frame
          S.add(block(0.058, 0.04, 0.17, 0.3), 'gunMetal', b, [0, 0.14, 0.09]);                            // the slide
          S.add(loft([{ y:-0.15, w:0.04, d:0.04 }, { y:0.15, w:0.04, d:0.04 }], ngon(8)), 'gunDark', b, [0, 0.115, 0.22], [Math.PI/2, 0, 0]);   // the barrel
          S.add(loft([{ y:-0.05, w:0.058, d:0.058 }, { y:0.05, w:0.068, d:0.068 }], ngon(8)), steel, b, [0, 0.115, 0.34], [Math.PI/2, 0, 0]);     // the silver muzzle sleeve
          S.add(block(0.008, 0.012, 0.26, 0.2), brass, b, [0.03, 0.095, 0.17], [0,0,0], { outline: false });   // the brass rail…
          S.add(block(0.008, 0.012, 0.26, 0.2), brass, b, [-0.03, 0.095, 0.17], [0,0,0], { outline: false });
          S.add(block(0.024, 0.04, 0.036, 0.2), 'gunDark', b, [0, 0.175, 0.0]);                            // the rear sight
          const loop = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 14), brass); loop.rotation.y = Math.PI/2; loop.position.set(0, 0.035, 0.06); b.add(loop);   // the round trigger loop
        }
        emitter(b, 0xffb84a, 0.4); }
      // DUAL BLASTERS (the Mando's pair)
      { const d = looks.duals;
        if (!addGear(S, 'pistol-duals', d, { brass, steel, ...M })){
          S.add(block(0.044, 0.15, 0.016, 0.3), 'gunMetal', d, [0, -0.02, -0.026], [0.34, 0, 0]);          // the open grip: its rear strap…
          S.add(block(0.044, 0.15, 0.016, 0.3), 'gunMetal', d, [0, -0.02, 0.026], [0.34, 0, 0]);           // …and front strap, a gap between
          S.add(block(0.062, 0.022, 0.08, 0.3), steel, d, [0, -0.1, -0.03], [0.34, 0, 0]);                 // the flared butt
          S.add(block(0.05, 0.07, 0.15, 0.3), 'gunMetal', d, [0, 0.07, 0.02]);                             // the body
          S.add(loft([{ y:-0.2, w:0.05, d:0.05 }, { y:0.2, w:0.046, d:0.046 }], ngon(10)), steel, d, [0, 0.115, 0.2], [Math.PI/2, 0, 0]);    // the long barrel
          for (const z of [0.2, 0.3]) S.add(block(0.052, 0.012, 0.07, 0.2), brass, d, [0, 0.142, z], [0,0,0], { outline: false });             // its brass inlays
          S.add(loft([{ y:-0.03, w:0.046, d:0.046 }, { y:0.03, w:0.07, d:0.07 }], ngon(10)), steel, d, [0, 0.115, 0.37], [Math.PI/2, 0, 0]);   // the flared muzzle
          for (let i = 0; i < 3; i++) S.add(loft([{ y:-0.004, w:0.066, d:0.066 }, { y:0.004, w:0.066, d:0.066 }], ngon(10)), 'gunDark', d, [0, 0.115, -0.04 - i*0.014], [Math.PI/2, 0, 0], { outline: false });   // the ribbed rear cap
          S.add(block(0.01, 0.04, 0.026, 0.2), steel, d, [0, 0.055, 0.05], [0.5, 0, 0], { outline: false });  // the trigger spur
        }
        emitter(d, 0xffb84a, 0.4); }
      // DC-17 (the trooper's)
      { const t = looks.dc17;
        if (!addGear(S, 'pistol-dc17', t)){
          S.add(block(0.05, 0.15, 0.062, 0.3), 'gunDark', t, [0, -0.02, 0], [0.34, 0, 0]);                 // the straight grip
          S.add(block(0.06, 0.022, 0.07, 0.3), 'accent', t, [0, -0.1, -0.03], [0.34, 0, 0]);               // the flared magazine base
          S.add(block(0.052, 0.08, 0.27, 0.3), 'gunMetal', t, [0, 0.1, 0.12]);                             // the slab slide
          S.add(block(0.062, 0.014, 0.3, 0.3), 'gunDark', t, [0, 0.055, 0.13]);                            // the lower rail
          for (const sx of [-1, 1]){
            S.add(block(0.006, 0.026, 0.1, 0.1), 'gunDark', t, [0.027*sx, 0.115, 0.1], [0,0,0], { outline: false });                          // the recessed side window
            for (let i = 0; i < 3; i++) S.add(block(0.006, 0.05, 0.012, 0.1), 'gunDark', t, [0.027*sx, 0.1, 0.17 + i*0.035], [0.5, 0, 0], { outline: false });   // the three slats
          }
          S.add(loft([{ y:-0.05, w:0.034, d:0.034 }, { y:0.05, w:0.03, d:0.03 }], ngon(8)), 'gunMetal', t, [0, 0.105, 0.3], [Math.PI/2, 0, 0]);   // the barrel stub
          S.add(loft([{ y:-0.02, w:0.03, d:0.03 }, { y:0.02, w:0.03, d:0.03 }], ngon(8)), 'gunDark', t, [0, 0.105, -0.04], [Math.PI/2, 0, 0]);   // the rear rod…
          S.add(loft([{ y:-0.008, w:0.06, d:0.06 }, { y:0.008, w:0.06, d:0.06 }], ngon(10)), 'gunMetal', t, [0, 0.105, -0.07], [Math.PI/2, 0, 0]);   // …and its disc
          S.add(block(0.052, 0.012, 0.16, 0.2), 'gunDark', t, [0, 0.15, 0.1], [0,0,0], { outline: false });  // the ribbed top plate
        }
        emitter(t, 0x6ab8ff, 0.38); }
      g.userData.looks = looks;
      return { group: g, looks };
    },
  },

  disruptor: {
    hold: 'rifle-2h', socket: 'handR', grip: { pos: FIST, rot: [1.15, 0, 0] }, muzzle: [0, 0.11, 0.96],
    build(S, finish){
      const g = new THREE.Group();
      if (!addGear(S, 'disruptor', g, gunMats(S, finish))){
        S.add(block(0.06, 0.1, 0.18, 0.3), 'gunDark', g, [0, 0.06, -0.14]);
        S.add(block(0.07, 0.1, 0.52, 0.3), 'gunMetal', g, [0, 0.1, 0.16]);
        S.add(loft([{ y:-0.3, w:0.048, d:0.048 }, { y:0.3, w:0.04, d:0.04 }], ngon(6)), 'gunMetal', g, [0, 0.11, 0.56], [Math.PI/2, 0, 0]);
        for (const sx of [-1, 1]) S.add(loft([{ y:0, w:0.03, d:0.03 }, { y:0.16, w:0.002, d:0.002 }], ngon(4)), 'gunMetal', g, [0.028*sx, 0.11, 0.82], [Math.PI/2, 0, 0]);
        S.add(loft([{ y:-0.1, w:0.06, d:0.06 }, { y:0.1, w:0.06, d:0.06 }], ngon(8, Math.PI/8)), 'gunDark', g, [0, 0.185, 0.16], [Math.PI/2, 0, 0]);
        S.add(block(0.05, 0.12, 0.06, 0.3), 'gunDark', g, [0, 0, 0.04], [0.3, 0, 0]);
      }
      const prongGlow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), glowMat(0x7fe0ff, 0)); prongGlow.position.set(0, 0.11, 0.92); g.add(prongGlow);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8), new THREE.MeshBasicMaterial({ color: 0x66ddff }));
      lens.rotation.x = Math.PI/2; lens.position.set(0, 0.185, 0.055); g.add(lens);
      return { group: g, prongGlow };
    },
  },

  // PULSE CARBINE — a compact shouldered carbine: boxy receiver, short shrouded barrel, a power cell under the grip,
  // folding stock and a reflex sight. Muzzle at z 0.74 (muzzle below).
  carbine: {
    hold: 'rifle-2h', socket: 'handR', grip: { pos: FIST, rot: [1.15, 0, 0] }, muzzle: [0, 0.11, 0.76],
    build(S, finish){
      const g = new THREE.Group();
      if (!addGear(S, 'carbine', g, gunMats(S, finish))){
        S.add(block(0.05, 0.08, 0.26, 0.3), 'gunDark', g, [0, 0.07, -0.2]);                     // stock
        S.add(block(0.07, 0.11, 0.36, 0.3), 'gunMetal', g, [0, 0.1, 0.12]);                    // receiver
        S.add(loft([{ y:-0.15, w:0.07, d:0.07 }, { y:0.15, w:0.066, d:0.066 }], ngon(8, Math.PI/8)), 'gunDark', g, [0, 0.11, 0.44], [Math.PI/2, 0, 0]);   // barrel shroud
        for (let i = 0; i < 3; i++) S.add(block(0.074, 0.012, 0.03, 0.2), 'gunMetal', g, [0, 0.148, 0.36 + i*0.07], [0,0,0], { outline: false });   // vent slots
        S.add(loft([{ y:-0.06, w:0.036, d:0.036 }, { y:0.06, w:0.032, d:0.032 }], ngon(6)), 'gunMetal', g, [0, 0.11, 0.66], [Math.PI/2, 0, 0]);     // muzzle
        S.add(block(0.05, 0.13, 0.07, 0.3), 'gunDark', g, [0, -0.02, 0.2], [-0.12, 0, 0]);      // power cell
        S.add(block(0.04, 0.05, 0.08, 0.2), 'gunDark', g, [0, 0.185, 0.08]);                    // reflex sight
        S.add(block(0.05, 0.12, 0.06, 0.3), 'gunDark', g, [0, 0, 0.0], [0.3, 0, 0]);            // grip
        S.add(block(0.074, 0.02, 0.06, 0.2), 'accent', g, [0, 0.1, -0.02], [0,0,0], { outline: false });
      }
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: 0x8fe8ff })); cell.position.set(0, -0.06, 0.205); g.add(cell);
      return { group: g };
    },
  },

  // DC-15A BLASTER RIFLE — the clone trooper's: a long slim barrel in a vented shroud, a boxy receiver with the power
  // pack slotted in its left side, a scope riding the top, a skeletal stock and a white grip panel. Muzzle at z 0.95.
  dc15: {
    hold: 'rifle-2h', socket: 'handR', grip: { pos: FIST, rot: [1.15, 0, 0] }, muzzle: [0, 0.11, 0.97],
    // rifle: the ARMORY LOCKER's build (data/trooper-locker.js): { stock, finish, mark } (mark: the legion colour)
    build(S, rifle = {}){
      const g = new THREE.Group();
      // (the stock is each module's own, below: the bare regular rifle (or the locker's stock on it), the Auto Barrel's skeletal frame, the Marksman's finned stock)
      if (!addGear(S, 'dc15', g)){
        S.add(loft([{ y:-0.17, w:0.07, d:0.1 }, { y:0.17, w:0.066, d:0.095 }], chamfer(0.35)), 'gunMetal', g, [0, 0.1, 0.08], [Math.PI/2, 0, 0]);
        S.add(block(0.072, 0.03, 0.3, 0.3), 'gunDark', g, [0, 0.145, 0.08]);                     // its top rail
        S.add(block(0.05, 0.12, 0.06, 0.3), 'gunDark', g, [0, 0, 0.0], [0.3, 0, 0]);            // grip
        S.add(block(0.012, 0.05, 0.04, 0.2), 'gunDark', g, [0, 0.03, 0.06], [0, 0, 0], { outline: false });   // trigger guard
        // the power pack slotted in the left side, its cell lit
        S.add(block(0.05, 0.06, 0.14, 0.3), 'gunDark', g, [-0.055, 0.085, 0.1]);
        // the barrel shroud (a long vented tube) and the barrel inside it to the muzzle
        S.add(loft([{ y:-0.22, w:0.062, d:0.062 }, { y:0.22, w:0.056, d:0.056 }], ngon(10)), 'gunDark', g, [0, 0.11, 0.47], [Math.PI/2, 0, 0]);
        for (let i = 0; i < 6; i++) S.add(block(0.064, 0.012, 0.022, 0.2), 'gunMetal', g, [0, 0.142, 0.32 + i*0.055], [0, 0, 0], { outline: false });   // the vents
        S.add(loft([{ y:-0.13, w:0.03, d:0.03 }, { y:0.13, w:0.028, d:0.028 }], ngon(8)), 'gunMetal', g, [0, 0.11, 0.82], [Math.PI/2, 0, 0]);
        S.add(loft([{ y:-0.025, w:0.044, d:0.044 }, { y:0.025, w:0.04, d:0.04 }], ngon(8)), 'gunDark', g, [0, 0.11, 0.93], [Math.PI/2, 0, 0]);   // the flash hider
        // the front sight
        S.add(block(0.012, 0.035, 0.02, 0.2), 'gunDark', g, [0, 0.15, 0.68], [0, 0, 0], { outline: false });
      }
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.025, 0.08), new THREE.MeshBasicMaterial({ color: 0x8fe8ff })); cell.position.set(-0.081, 0.085, 0.1); g.add(cell);
      // THE MODULES (data/trooper.js RIFLE_MODS): each fitted module is a set of parts of its own; setRifleMod shows one
      const lit = (w, h, d, col, pos, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col })); m.position.set(...pos); par.add(m); return m; };
      const mods = { burst: new THREE.Group(), auto: new THREE.Group(), marksman: new THREE.Group() };
      for (const k in mods){ mods[k].visible = k === 'burst'; g.add(mods[k]); }
      // the skeletal stock, the Auto Barrel's: a frame, its butt plate and the struts back to the receiver
      if (!hasGear('dc15-auto')){ const a = mods.auto;
        S.add(block(0.04, 0.13, 0.04, 0.3), 'gunDark', a, [0, 0.05, -0.32]);
        for (const y of [0.1, 0.0]) S.add(block(0.022, 0.022, 0.24, 0.3), 'gunDark', a, [0, y, -0.2], [y ? 0.06 : -0.1, 0, 0]); }
      // BURST (stock): the short scope on the top rail, offset left, with its lens
      { const b = mods.burst;
        if (!addGear(S, 'dc15-burst', b)){
          S.add(loft([{ y:-0.09, w:0.04, d:0.04 }, { y:0.07, w:0.04, d:0.04 }, { y:0.09, w:0.05, d:0.05 }], ngon(8)), 'gunDark', b, [-0.02, 0.19, 0.12], [Math.PI/2, 0, 0]);
          for (const z of [0.07, 0.17]) S.add(block(0.02, 0.03, 0.02, 0.2), 'gunDark', b, [-0.012, 0.165, z], [0, 0, 0], { outline: false });
        }
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 8), new THREE.MeshBasicMaterial({ color: 0x66ddff }));
        lens.rotation.x = Math.PI/2; lens.position.set(-0.02, 0.19, 0.216); b.add(lens);
        // the regular DC-15 has no stock: a short butt block and the carry sling hung under it (or the locker's stock)
        if (!dc15Stock(S, b, rifle.stock) && !addGear(S, 'dc15-butt', b)) S.add(block(0.04, 0.09, 0.1, 0.3), 'gunDark', b, [0, 0.07, -0.2]);
        if (!addGear(S, 'dc15-sling', b)){
          S.add(block(0.008, 0.012, 0.52, 0.2), 'leather', b, [0.034, 0.03, 0.04], [0.03, 0, 0], { outline: false });
          S.add(block(0.034, 0.012, 0.01, 0.2), 'leather', b, [0.02, 0.03, -0.2], [0,0,0], { outline: false });
        } }
      // AUTO BARREL: a fat finned heat sink over the front of the barrel, a drum cell slung under the receiver (its
      // charge ring lit), a foregrip, and an open reflex sight in place of the scope
      { const a = mods.auto;
        if (!addGear(S, 'dc15-auto', a)){
          S.add(loft([{ y:-0.13, w:0.09, d:0.09 }, { y:0.13, w:0.084, d:0.084 }], ngon(10)), 'gunMetal', a, [0, 0.11, 0.76], [Math.PI/2, 0, 0]);
          for (let i = 0; i < 5; i++) S.add(loft([{ y:-0.006, w:0.12, d:0.12 }, { y:0.006, w:0.12, d:0.12 }], ngon(10)), 'gunDark', a, [0, 0.11, 0.66 + i*0.05], [Math.PI/2, 0, 0], { outline: false });   // the cooling fins
          S.add(loft([{ y:-0.045, w:0.13, d:0.13 }, { y:0.045, w:0.13, d:0.13 }], ngon(12)), 'gunDark', a, [0, -0.01, 0.2], [0, 0, Math.PI/2]);   // the drum cell
          S.add(block(0.03, 0.1, 0.035, 0.3), 'gunDark', a, [0, 0.03, 0.5], [-0.25, 0, 0]);   // the foregrip
          S.add(block(0.05, 0.016, 0.06, 0.2), 'gunDark', a, [0, 0.165, 0.1]);   // the reflex sight: its base…
          S.add(block(0.05, 0.05, 0.008, 0.2), 'gunDark', a, [0, 0.19, 0.12], [0, 0, 0], { outline: false });   // …its frame
        }
        for (const sx of [-1, 1]){ const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 4, 16), new THREE.MeshBasicMaterial({ color: 0xffb84a }));
          ring.rotation.y = Math.PI/2; ring.position.set(0.047 * sx, -0.01, 0.2); a.add(ring); }   // its charge rings, lit
        lit(0.03, 0.03, 0.004, 0xffb84a, [0, 0.19, 0.124], a); }
      // MARKSMAN SCOPE (the DC-15's sniper configuration): a long barrel to a boxy muzzle brake, a scope hung UNDER
      // the barrel with a lit lens, a short open sight on top, and a finned stock with a cheek rest
      { const m = mods.marksman;
        if (!addGear(S, 'dc15-marksman', m)){
          S.add(block(0.03, 0.04, 0.05, 0.2), 'gunDark', m, [-0.01, 0.185, 0.1]);   // the top sight
          S.add(block(0.012, 0.03, 0.02, 0.2), 'gunMetal', m, [-0.01, 0.21, 0.1], [0,0,0], { outline: false });
          S.add(loft([{ y:-0.1, w:0.056, d:0.056 }, { y:0.1, w:0.056, d:0.056 }], ngon(10)), 'gunDark', m, [0, 0.03, 0.55], [Math.PI/2, 0, 0]);   // the scope tube under the barrel
          S.add(loft([{ y:-0.02, w:0.07, d:0.07 }, { y:0.02, w:0.07, d:0.07 }], ngon(10)), 'gunMetal', m, [0, 0.03, 0.66], [Math.PI/2, 0, 0]);    // its objective bell
          S.add(block(0.03, 0.05, 0.03, 0.2), 'gunMetal', m, [0, 0.07, 0.5], [0,0,0], { outline: false });   // its mount
          S.add(loft([{ y:-0.1, w:0.026, d:0.026 }, { y:0.1, w:0.024, d:0.024 }], ngon(8)), 'gunMetal', m, [0, 0.11, 1.05], [Math.PI/2, 0, 0]);   // the barrel extension
          S.add(block(0.06, 0.04, 0.07, 0.3), 'gunDark', m, [0, 0.11, 1.17]);   // the boxy muzzle brake…
          for (const sx of [-1, 1]) S.add(block(0.006, 0.026, 0.05, 0.1), 'gunMetal', m, [0.031 * sx, 0.11, 1.17], [0, 0, 0], { outline: false });   // …its ports
          S.add(block(0.036, 0.1, 0.22, 0.3), 'gunDark', m, [0, 0.09, -0.27]);   // the stock body
          S.add(block(0.045, 0.05, 0.14, 0.3), 'gunMetal', m, [0, 0.15, -0.24]);   // the cheek rest
          S.add(block(0.012, 0.15, 0.13, 0.3), 'gunMetal', m, [0, 0.18, -0.4], [-0.45, 0, 0]);   // the stock's rear fin
        }
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 10), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
        lens.rotation.x = Math.PI/2; lens.position.set(0, 0.03, 0.685); m.add(lens);
      }
      dc15Finish(S, g, rifle.finish, rifle.mark);
      return { group: g, mods };
    },
  },

  // HEAVY REPEATER — a squat, heavy gun: a fat receiver with heat-sink fins, a drum cell slung underneath, a carry
  // handle, and a three-barrel cluster that SPINS with the spin-up (the `spinner` hook, turned in anim). Muzzle at z 0.86.
  repeater: {
    hold: 'rifle-2h', socket: 'handR', grip: { pos: FIST, rot: [1.15, 0, 0] }, muzzle: [0, 0.1, 0.88],
    build(S, finish){
      const g = new THREE.Group(), M = gunMats(S, finish);
      const spinner = new THREE.Group(); spinner.position.set(0, 0.1, 0.36); g.add(spinner);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.17, 10), new THREE.MeshBasicMaterial({ color: 0xff8a4a }));
      drum.rotation.z = Math.PI/2; drum.position.set(0, -0.04, 0.16); g.add(drum);
      if (!addGear(S, 'repeater-barrels', spinner, M)){
        for (let i = 0; i < 3; i++){
          const a = i * Math.PI * 2 / 3;
          S.add(loft([{ y:0, w:0.03, d:0.03 }, { y:0.5, w:0.028, d:0.028 }], ngon(6)), 'gunMetal', spinner, [Math.cos(a)*0.032, Math.sin(a)*0.032, 0], [Math.PI/2, 0, 0]);
        }
        S.add(loft([{ y:-0.02, w:0.1, d:0.1 }, { y:0.02, w:0.1, d:0.1 }], ngon(8, Math.PI/8)), 'gunDark', spinner, [0, 0, 0.42], [Math.PI/2, 0, 0]);   // barrel clamp
      }
      if (!addGear(S, 'repeater', g, M)){
        S.add(block(0.09, 0.14, 0.42, 0.3), 'gunMetal', g, [0, 0.1, 0.1]);                     // receiver
        for (let i = 0; i < 4; i++) S.add(block(0.12, 0.012, 0.03, 0.2), 'gunDark', g, [0, 0.1 + (i - 1.5)*0.032, 0.36], [0,0,0], { outline: false });   // heat fins
        S.add(block(0.06, 0.09, 0.2, 0.3), 'gunDark', g, [0, 0.08, -0.2]);                      // short butt
        S.add(loft([{ y:-0.08, w:0.12, d:0.12 }, { y:0.08, w:0.12, d:0.12 }], ngon(10)), 'gunDark', g, [0, -0.04, 0.16], [0, 0, Math.PI/2]);   // drum cell
        S.add(block(0.03, 0.03, 0.22, 0.2), 'gunDark', g, [0, 0.215, 0.1]);                     // carry handle
        for (const z of [0.0, 0.2]) S.add(block(0.03, 0.06, 0.03, 0.2), 'gunDark', g, [0, 0.185, z]);
        S.add(block(0.05, 0.12, 0.06, 0.3), 'gunDark', g, [0, 0, -0.02], [0.3, 0, 0]);          // grip
        S.add(block(0.094, 0.02, 0.08, 0.2), 'accent', g, [0, 0.172, -0.06], [0,0,0], { outline: false });
      }
      return { group: g, spinner, drum };
    },
  },

  darksaber: {
    hold: 'saber-1h', socket: 'handR', grip: { pos: SABER_FIST, rot: endForEnd(HILT_TURN) },   // (its blade runs up +y: the hilt turned end for end)
    build(S){
      const g = new THREE.Group(), black = S.mat('gunDark', { c: 0x0c0d11 }), plum = S.mat('gunDark', { c: 0x2a2030 });
      if (!addGear(S, 'darksaber', g, { black, plum })){
        S.add(loft([{ y:-0.14, w:0.07, d:0.07 }, { y:0.12, w:0.082, d:0.082 }, { y:0.14, w:0.07, d:0.07 }], ngon(8, Math.PI/8)), black, g);
        S.add(block(0.06, 0.05, 0.06, 0.4), plum, g, [0, -0.16, 0]);
      }
      const blade = new THREE.Mesh(plate([[-0.035,0],[0.035,0],[0.04,1.1],[0,1.2],[-0.04,1.1]], 0.02, 0), new THREE.MeshBasicMaterial({ color: 0x07060c }));
      blade.position.y = 0.12;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.012), glowMat(0xe7dcff, 0.9)); edge.position.y = 0.72;
      edge.userData.saberTrail = { hilt: -1, dark: 1 };   // the ink streak (fx/trail.js)
      g.userData.trailAlways = true;   // thrown (attached to the scene on its own), it streaks the whole flight
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.3, 0.02), glowMat(0x9a5cff, 0.5)); glow.position.y = 0.72;   // (a stronger aura round the dark blade, in step with fx/blade-glow.js)
      const light = carriedLight(new THREE.PointLight(0x9a6cff, DARK_LIGHT * glow.light, 7)); light.position.y = 0.7;
      g.add(glow, edge, blade, light);
      return { group: g, light, blades: [glow, edge, blade] };
    },
  },
};

/* SABER GRIP — a player preference: 'regular' (blade out of the thumb side) or 'reverse' (Shien reverse grip, blade
   out of the pinky side along the forearm). Visual only: swing reach and damage don't depend on the blade mesh.
   The animated node (player.saberHand) is untouched; only the hilt+blade root inside it flips. The saber's built
   orientation (root unrotated) runs the blade back up the forearm, i.e. it IS the reverse grip, so 'regular' is
   the flipped one. Checked in game: regular points the blade away from the elbow, reverse back toward it.
   A switch mid-game turns the hilt over in the fingers (anim/saber.js eases the root to `gripTo`); a fresh model
   starts in its grip. */
let saberGrip = 'regular';
/* THE SABER STAFF'S HILT, in the saber root's space (the fist at 0, the main blade's emitter at +0.17): where the far
   emitter sits (below the fist) and where the off hand closes on the hilt. anim/saber.js and jedi/bladehit.js read
   these, so the blade the eye sees is the blade that cuts. */
export const STAFF = { end: 0.56, off: 0.34 };
// keep the staff's second blade on its emitter for a main blade of length s (the main blade centres on 0.17 + 0.78 s
// and the glow on 0.15 + 0.8 s, both starting just past the hilt; the second pair mirrors them past the far emitter, and
// sits in its parent's scaled space)
const SIDE = { long: 0.17, x: 0.142, y: 0.121 };   // the crossguard's blades: their length, and where the vents' mouths are
export function fitStaffBlades(blade, glow, sp, s){
  if (!sp) return;
  s = Math.max(0.02, s);
  for (const q of sp.sides || []){
    const l = Math.min(1, s * 1.4);
    for (const m of [q.blade, q.glow]){ m.position.set(q.sx * (SIDE.x + SIDE.long / 2 * l), (SIDE.y - blade.position.y) / s, 0); m.scale.set(1 / s, l, 1); }
  }
  sp.blade2.position.y = (-(STAFF.end + 0.03 + 0.78 * s) - (0.17 + 0.78 * s)) / s;
  sp.glow2.position.y = (-(STAFF.end + 0.01 + 0.8 * s) - (0.15 + 0.8 * s)) / s;
}
// show or put away the staff (the long hilt and the second blade) on a hero's saber. A model built later takes the
// last state set (mountLoadout), like the grip.
let staffOn = false;
export function setSaberStaff(hero, on, remember = true){
  on = !!on;
  if (remember) staffOn = on;
  const root = hero && hero.saberBladeRoot, sp = root && root.userData.staffParts;
  if (!sp) return;
  sp.hilt.visible = sp.blade2.visible = sp.glow2.visible = on;
  if (root.userData.pommel) root.userData.pommel.visible = !on;   // (the staff's long hilt runs on where the pommel was)
  const P = root.userData.pieces; if (P && P.staffFit) P.staffFit(on);
  root.userData.staff = on;
}
export const saberIsStaff = (hero) => !!(hero && hero.saberBladeRoot && hero.saberBladeRoot.userData.staff);

/* JAR'KAI (data/forms.js jarkai): a second saber in the off hand. It is the same saber model, mounted on the left hand
   with no light of its own (a light added or hidden recompiles every material: the main blade's light is enough),
   and its blade and glow SHARE the main saber's materials, so it burns the form's colour without being told. Every frame
   syncOffSaber follows the main blade's length (ignite, retract, the smear), a shoto's a share of it (offLen), and its grip, and hides it whenever the main
   one is away (holstered, thrown). anim/saber.js aims it (saberPose.offBlade); jedi/bladehit.js cuts with it. */
let dualOn = false;
function mountOffSaber(R, S, player, hilt){
  const w = WEAPON_MODELS.saber.build(S, hilt);
  w.light.parent.remove(w.light);
  w.blade.material = player.blade.blade.material;
  w.glow.material = player.blade.glow.material;
  for (const q of w.staff.sides){ q.blade.material = w.blade.material; q.glow.material = w.glow.material; }
  w.group.position.set(...saberFistAt(-1));
  w.group.rotation.set(...hiltTurn(-1));
  w.group.userData.weapon = { id: 'saberOff', hold: 'saber-1h' };
  w.group.userData.restQ = w.group.quaternion.clone();
  w.group.userData.restP = w.group.position.clone();
  w.group.visible = false;
  R.sockets.handL.add(w.group);
  player.offSaber = { node: w.group, root: w.bladeRoot, blade: w.blade, glow: w.glow, staff: w.staff, kind: offSaberOf(hilt && hilt.off), join: false };
  fitOffBlade(player.offSaber, 1);
}
/* its blade as a share of the main one's: the SHOTO or the full length (data/saber-parts.js OFF_SABERS), the workbench's pick.
   (`join`: the pair locking end to end into the staff, whose two blades are twins) */
export const offLen = (hero) => { const O = hero && hero.offSaber; return !O || O.join ? 1 : O.kind.len; };
// the off blade for a main blade of length s, kept on its emitter as fx/trail.js setBladeLen keeps the main one
function fitOffBlade(O, s){
  s = Math.max(0.02, s * (O.join ? 1 : O.kind.len));
  O.blade.scale.y = O.glow.scale.y = s;
  O.blade.position.y = 0.17 + 0.78 * s; O.glow.position.y = 0.15 + 0.8 * s;
  if (O.staff.sides.length) fitStaffBlades(O.blade, O.glow, O.staff, s);
}
// show or put away the off-hand saber. A model built later takes the last state set (mountLoadout), like the staff.
export function setSaberDual(hero, on, remember = true){
  on = !!on;
  if (remember) dualOn = on;
  if (!hero) return;
  if (hero.saberBladeRoot) hero.saberBladeRoot.userData.dual = on;
  if (hero.offSaber) hero.offSaber.node.visible = on;
}
export const saberIsDual = (hero) => !!(hero && hero.saberBladeRoot && hero.saberBladeRoot.userData.dual && hero.offSaber);
// how a hilt hangs on the belt (rig socket `belt`, at the left hip): upside down, clipped on by the pommel, the emitter down and tipped a touch forward and out (player/holster.js, game/cast.js)
export const ON_BELT = { pos: [0, -0.15, 0.01], rot: [Math.PI - 0.25, 0, 0.18] };
// ...and where Jar'Kai's second one does, while the first is on the belt: the right hip
const OFF_BELT = { pos: [0.45, -0.15, 0.05], rot: [Math.PI - 0.25, 0, -0.18] };
// keep the off saber in step with the main one (call each frame after the blade FX and the holster have run)
export function syncOffSaber(hero, allowed = true){
  const O = hero && hero.offSaber, B = hero && hero.blade;
  if (!O || !B) return;
  const on = allowed && !!(hero.saberBladeRoot && hero.saberBladeRoot.userData.dual);
  // the main hilt clipped to the belt (put out, holstered, a duel's entrance): the off hilt clips on at the other hip
  const M = hero.saberHand, belt = hero.rig && hero.rig.sockets && hero.rig.sockets.belt, belted = !!(M && belt && M.parent === belt);
  const away = !!hero.offAway || !M || (M.scale.x < 0.01 && !hero.mainAway) || (!belted && M.parent !== M.userData.hand && !!M.userData.hand);
  O.node.visible = on && !away;
  if (O.node.visible && belted){
    if (O.node.parent !== belt){ const from = O.node.parent, p = O.node.position.clone(), q = O.node.quaternion.clone(); belt.add(O.node); O.node.position.set(...OFF_BELT.pos); O.node.rotation.set(...OFF_BELT.rot); if (hero.reach) startHandoff(O.node, from, p, q); }
    O.blade.visible = O.glow.visible = false;
    return;
  }
  if (O.node.parent !== hero.rig?.sockets?.handL && hero.rig?.sockets?.handL){   // (back from the belt: into the off hand)
    const from = O.node.parent, p = O.node.position.clone(), q = O.node.quaternion.clone();
    hero.rig.sockets.handL.add(O.node); O.node.position.set(...saberFistAt(-1)); O.node.quaternion.copy(O.node.userData.restQ);
    if (from && (hero.reach || hero._reachHold)) startHandoff(O.node, from, p, q);   // (the off hand took it off the belt with the reach: anim/handoff.js)
  }
  if (!O.node.visible) return;
  const out = hero.offLit ?? 1;   // (lit a beat after the first: player/holster.js stepSecond)
  O.blade.visible = B.blade.visible && out > 0; O.glow.visible = B.glow.visible && out > 0;
  O.blade.scale.copy(B.blade.scale); O.glow.scale.copy(B.glow.scale);
  fitOffBlade(O, B.blade.scale.y * (1 - Math.pow(1 - out, 3)));
  // the off hand's own grip (data/forms.js DUAL_GRIPS); anim/saber.js turns the hilt over to it
  const to = offGrip('jarkai') === 'reverse' ? 0 : Math.PI;
  if (O.root.userData.gripTo === undefined) O.root.rotation.x = to;
  O.root.userData.gripTo = to;
}
export function applySaberGrip(player, grip, instant = false){
  saberGrip = grip === 'reverse' ? 'reverse' : 'regular';
  const root = player.saberBladeRoot;
  if (!root) return;
  root.userData.gripTo = saberGrip === 'reverse' ? 0 : Math.PI;
  if (instant) root.rotation.x = root.userData.gripTo;
  const O = player.offSaber;   // Jar'Kai's off saber: its own grip
  if (O){ O.root.userData.gripTo = offGrip('jarkai') === 'reverse' ? 0 : Math.PI; if (instant) O.root.rotation.x = O.root.userData.gripTo; }
}

export function mountWeapon(R, S, id, socket, opts){
  const def = WEAPON_MODELS[id];
  const w = def.build(S, opts);
  w.group.position.set(...def.grip.pos);
  if ((socket || def.socket) === 'handL') w.group.position.x *= -1;   // (the left fist: FIST mirrored)
  w.group.rotation.set(...def.grip.rot);
  w.group.userData.weapon = { id, hold: def.hold };
  w.group.userData.restQ = w.group.quaternion.clone();   // the mount grip, for poses that hand the weapon back
  w.group.userData.restP = w.group.position.clone();   // (and where the fist holds it: FIST, mirrored in the left hand)
  R.sockets[socket || def.socket].add(w.group);
  return w;
}

// the current loadout for both heroes, wired to the hooks the game already uses (player.saberHand, player.pistols, …)
export function mountLoadout(R, S, player, hilt, rifle, guns){
  const saber = mountWeapon(R, S, 'saber', null, hilt);
  player.saberHand = saber.group;
  player.saberPivot = R.armR.sh;
  player.blade = { blade: saber.blade, glow: saber.glow, light: saber.light };
  player.saberBladeRoot = saber.bladeRoot;
  player.blade.staff = saber.staff;
  applySaberGrip(player, saberGrip, true);
  setSaberStaff(player, staffOn, false);
  mountOffSaber(R, S, player, hilt);
  setSaberDual(player, dualOn, false);
  player.offSaber.node.visible = false;   // (shown by syncOffSaber on the hero you play, by the gear on a partner, by the stance preview: never on a cutscene's actor)

  player.pistols = { L: mountWeapon(R, S, 'pistol', 'handL', guns && guns.finish).group, R: mountWeapon(R, S, 'pistol', 'handR', guns && guns.finish).group };

  mountLongGuns(R, S, player, rifle, guns);

  const dark = mountWeapon(R, S, 'darksaber');
  dark.group.visible = false;
  player.darksaberMesh = dark.group; player.darkLight = dark.light; player.darkBlades = dark.blades;
}

/* THE DC-15's STOCK and FINISH, as the ARMORY LOCKER built them (data/trooper-locker.js). Looks only. */
// the regular rifle's stock, fitted in the locker in place of its butt block; false for the butt block as issued
function dc15Stock(S, g, stock){
  if (stock !== 'skeletal' && addGear(S, 'dc15-stock-' + stock, g, stock === 'carved' ? { wood: S.mat('leather', { c: 0x6a3d22, r: 0.55 }), steel: S.mat('gunMetal', { c: 0xb9a06a, m: 0.6 }) } : {})) return true;   // (Blender's: model/gear.js)
  if (stock === 'full'){
    // a solid stock from the receiver back, a rubber butt pad on its end
    S.add(loft([{ y:-0.15, w:0.045, d:0.1 }, { y:0.13, w:0.05, d:0.075 }], chamfer(0.35)), 'gunDark', g, [0, 0.07, -0.2], [Math.PI/2 + 0.08, 0, 0]);
    S.add(block(0.05, 0.135, 0.03, 0.3), 'gunMetal', g, [0, 0.05, -0.355]);
    return true;
  }
  if (stock === 'folded'){
    // a skeletal frame folded forward down the right side of the receiver, its butt plate by the power pack's front
    for (const y of [0.11, 0.05]) S.add(block(0.018, 0.018, 0.26, 0.3), 'gunDark', g, [0.052, y, 0.04]);
    S.add(block(0.03, 0.1, 0.03, 0.3), 'gunDark', g, [0.056, 0.08, 0.18]);
    S.add(block(0.03, 0.03, 0.03, 0.3), 'gunMetal', g, [0.045, 0.08, -0.09]);   // the hinge
    return true;
  }
  return false;
}
const FINISH = { desert: 0xb89d6e, snow: 0xe4e7ea, gilded: 0xd4a640 };
// the long ladders' finishes (Blender's: tools/blender/gear/prizes.py): what each of a finish's paints is
const heat = (c) => ({ c, m: 0.65, r: 0.35 }), paint = (c) => ({ c, m: 0.05, r: 0.8 });
const FINISH_PAINTS = {
  shark: { skin: paint(0x5d7488), belly: paint(0xd8dcd8), mouth: paint(0xb3242a), teeth: paint(0xf6f5ee), eye: paint(0x0c0d10) },
  scorched: { h0: heat(0x35549c), h1: heat(0x5a4596), h2: heat(0x8a4a6a), h3: heat(0xa8623a), h4: heat(0xc79544), h5: heat(0x9c9484) },
  gate: { stone: paint(0x1f1b28), lit: { c: 0xb46bff, e: 0xb46bff, ei: 1.1 } },
  scavenged: { tape: paint(0x8d8674), hazard: paint(0xd9a324), black: paint(0x17171a), droid: paint(0xc3a67c), red: paint(0x8c2b22) },
};
function dc15Finish(S, g, finish, mark){
  const paints = FINISH_PAINTS[finish];
  if (paints){ addGear(S, 'dc15-finish-' + finish, g, Object.fromEntries(Object.entries(paints).map(([k, o]) => [k, S.mat('gunMetal', o)]))); return; }
  if (finish === 'legion'){
    const m = S.mat('gunMetal', { c: mark ?? 0x2f7fd6 });
    for (const z of [0.34, 0.6]) S.add(loft([{ y:-0.018, w:0.068, d:0.068 }, { y:0.018, w:0.066, d:0.066 }], ngon(10)), m, g, [0, 0.11, z], [Math.PI/2, 0, 0], { outline: false });
    S.add(block(0.076, 0.022, 0.06, 0.2), m, g, [0, 0.12, -0.03], [0, 0, 0], { outline: false });   // a band round the back of the receiver
  } else if (FINISH[finish]){
    const m = S.mat('gunMetal', { c: FINISH[finish], m: 0.1, r: 0.85 });
    // a wrap over the shroud's rear half and panels down the receiver's flanks
    S.add(loft([{ y:-0.1, w:0.068, d:0.068 }, { y:0.1, w:0.064, d:0.064 }], ngon(10)), m, g, [0, 0.11, 0.37], [Math.PI/2, 0, 0], { outline: false });
    for (const sx of [-1, 1]) S.add(block(0.006, 0.05, 0.2, 0.2), m, g, [0.038 * sx, 0.1, 0.12], [0, 0, 0], { outline: false });
  }
}

/* THE LONG GUNS — the disruptor, the pulse carbine, the heavy repeater and the trooper's DC-15 share ONE mount in the right hand
   (player.rifleMesh), holding all three models; only the drawn one shows (setLongGun). Every pose, the holster and the
   co-op pose sync keep working on player.rifleMesh whichever long gun it is. */
export const LONG_GUNS = ['disruptor', 'carbine', 'repeater', 'dc15'];   // (append only: co-op sends the index)
/* a gun with a model of its own where it otherwise borrows another's look (data/trooper.js GUN_LOOK): the trooper's
   DC-15 is held like the carbine but is its own rifle */
export const OWN_MODEL = { rifle: 'dc15' };
function mountLongGuns(R, S, player, rifle, guns){
  const def = WEAPON_MODELS.disruptor, mount = new THREE.Group();
  mount.position.set(...def.grip.pos); mount.rotation.set(...def.grip.rot);
  mount.userData.weapon = { id: 'long', hold: 'rifle-2h' };
  mount.userData.restQ = mount.quaternion.clone();
  mount.userData.restP = mount.position.clone();
  R.sockets[def.socket].add(mount);
  player.longGuns = {};
  for (const id of LONG_GUNS){
    const w = WEAPON_MODELS[id].build(S, id === 'dc15' ? rifle : guns && guns.finish);
    w.group.userData.muzzle = WEAPON_MODELS[id].muzzle;
    w.group.visible = id === 'disruptor';
    mount.add(w.group);
    player.longGuns[id] = w;
  }
  player.rifleMesh = mount; player.rifleProngGlow = player.longGuns.disruptor.prongGlow;
  player.repeaterSpin = player.longGuns.repeater.spinner;
  mount.userData.long = 'disruptor';
}
// show the long gun `id` on the mount (a sidearm or anything else leaves it as it was)
export function setLongGun(player, id){
  const m = player.rifleMesh;
  if (!m || !player.longGuns || !player.longGuns[id] || m.userData.long === id) return;
  for (const k of LONG_GUNS) player.longGuns[k].group.visible = k === id;
  m.userData.long = id;
}
// fit the DC-15's module `mod` (burst / auto / marksman): its parts show, the others go, and the muzzle moves with it
const DC15_MUZZLE = { burst: [0, 0.11, 0.97], auto: [0, 0.11, 0.97], marksman: [0, 0.11, 1.21] };
export const RIFLE_MOD_IDS = ['burst', 'auto', 'marksman'];   // (append only: co-op sends the index)
export function setRifleMod(player, mod){
  const w = player.longGuns && player.longGuns.dc15; if (!w || !w.mods) return;
  if (!w.mods[mod]) mod = 'burst';
  if (w.group.userData.mod === mod) return;
  for (const k in w.mods) w.mods[k].visible = k === mod;
  w.group.userData.mod = mod; w.group.userData.muzzle = DC15_MUZZLE[mod];
}
// which sidearm look shows on both pistol mounts: the Mando's blaster, his dual blasters, the trooper's DC-17
export const PISTOL_LOOK = { single: 'blaster', dual: 'duals', pistols: 'dc17' };
export function setPistolLook(player, weapon){
  const look = PISTOL_LOOK[weapon]; if (!look || !player.pistols) return;
  for (const h of [player.pistols.L, player.pistols.R]){
    const L = h.userData.looks; if (!L || h.userData.look === look) continue;
    for (const k in L) L[k].visible = k === look;
    h.userData.look = look;
  }
}
// the drawn long gun's muzzle point in the mount's space
export const longMuzzle = (player) => (player.longGuns && player.longGuns[player.rifleMesh.userData.long] || {}).group?.userData.muzzle || [0, 0.11, 0.96];
