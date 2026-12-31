// THE HERO NOBODY SEES: only his face's joints, at the places the game gives them (src/player/model/jedi.js faceJoints), so that the game's own acting, speech and blinks have something to move. ../stage.js reads them off and moves hers
import * as THREE from 'three'; import { MUSCLES } from '/src/player/model/face.js';
const at = (p, to) => { const g = new THREE.Group(); g.position.set(...p); to.add(g); return g; }, rest = (g, r) => { g.userData.rest = r; return g; };
window.__puppet = () => {
  const head = new THREE.Group(), h = at([0, 0, 0], head), jaw = at([0, .06, .03], h), J = { jaw }, muscles = {}, arm = side => ({ side, sh: new THREE.Group(), el: new THREE.Group() });
  for (const [s, x] of [['R', 1], ['L', -1]]){ J['lid' + s] = at([.0405 * x, .0975, .1115], h); J['lid' + s].userData.roll = [-.21, .26]; J['brow' + s] = rest(at([.043 * x, .128, .142], h), { x: .043 * x, y: .128, z: 0, side: x }); }
  for (const [n, [on, p]] of Object.entries(MUSCLES)){ const q = on === 'jaw' ? p.map((v, i) => v - [0, .06, .03][i]) : p; J[n] = muscles[n] = rest(at(q, on === 'jaw' ? jaw : h), { x: q[0], y: q[1], z: q[2] }); }
  h.userData = { faceJoints: J, muscles, jaw, brows: [J.browL, J.browR], lids: [J.lidL, J.lidR] }; return { cloth: [], headBy: 1, rig: { head, chest: new THREE.Group(), torso: new THREE.Group(), hips: new THREE.Group(), armR: arm(1), armL: arm(-1) } };
};
