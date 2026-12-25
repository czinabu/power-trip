// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FINAL BOSS'S FREE (left) ARM, posed over the AI's. His body's own pose puts that arm back at his side every frame
// (enemies/upper.js), so how far it has come is kept here (userData.armOut), and once a move is done with it armRest lets it
// down again.

const damp = (a, b, dt, r) => a + (b - a) * (1 - Math.exp(-r * dt));
const layArm = (u, O) => { u.offArm.rotation.x = O.x; u.offArm.rotation.z = O.z; if (u.elbowOff) u.elbowOff.rotation.x = O.el; };
// out at the hero, palm open: k 0 → at rest, 1 → fully out. lift raises it over the head. r: how quickly
export function offArmOut(e, k, lift = 0, dt = 1 / 60, r = 14){
  const u = e.group.userData, a = u.offArm, el = u.elbowOff;
  if (!a) return;
  const O = u.armOut || (u.armOut = { x: a.rotation.x, z: a.rotation.z, el: el ? el.rotation.x : 0 });
  O.x = damp(O.x, -1.45 * k - lift * 1.3, dt, r); O.z = damp(O.z, -0.12 * k - lift * 0.25, dt, r); O.el = damp(O.el, 0, dt, r);
  O.held = true; layArm(u, O);
}
// every frame, before his move has its say: the arm stays where the move left it, or comes back down to his own pose
export function armRest(e, dt){
  const u = e.group.userData, O = u.armOut, a = u.offArm, el = u.elbowOff;
  if (!O || !a) return;
  if (!O.held){
    const x = a.rotation.x, z = a.rotation.z, b = el ? el.rotation.x : 0;
    O.x = damp(O.x, x, dt, 9); O.z = damp(O.z, z, dt, 9); O.el = damp(O.el, b, dt, 9);
    if (Math.abs(O.x - x) + Math.abs(O.z - z) + Math.abs(O.el - b) < 0.02){ u.armOut = null; return; }
  }
  O.held = false; layArm(u, O);
}
