// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DROWNED HOLOCRON's own plan (data/recuts.js; the world is Tipoca City on Kamino): dry decks over a hall the sea took.

import * as THREE from 'three';
import { V3 } from '../../../utils.js';
import { shared, solids } from '../../../state.js';
import { spawnBarrel } from '../../hazards.js';
import { spot } from '../../spots.js';
import { roundBlock } from '../../shapes.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE DROWNED DECKS (half-size 38). The hall's floor is under water. What is dry is a set of decks 0.9 m up, and the
   causeways between them:
     · the PAD (south), the CROSSING in the middle, and the three STACK DECKS: west, east and north;
     · straight causeways from the crossing to each, 4.4 m wide, and two long ways round: pad to west, east to north;
     · the WATER everywhere else. You can wade it, and so can they, but when the sea comes in it slows whoever is in it,
       and nobody on a deck. */
export function buildDrownedDecks(L){
  const pal = L.pal || {}, S = CUT_SPOTS.holocron, Y = S.top;
  const wall = mat(pal.wall ?? 0xd8dee4, 0.45, 0.2), wallD = mat(pal.wallD ?? 0x8a98a6, 0.5, 0.3), metal = mat(pal.metal ?? 0x9aa6b2, 0.45, 0.5), metalD = mat(pal.metalD ?? 0x3e4852, 0.6, 0.45);
  const glass = mat(pal.glass ?? 0x9ad8f0, 0.1, 0.1, { transparent: true, opacity: 0.4 }), crate = mat(pal.crate ?? 0x6a7480, 0.8), gold = mat(pal.gold ?? 0xc8a050, 0.4, 0.6); crate.userData.dressSet = 'cargo';
  const lamp = glow(pal.lamp ?? 0xd8f0ff), screen = glow(pal.screen ?? 0x6ad8ff), sea = mat(pal.sea ?? 0x2a4a5a, 0.05, 0.6, { transparent: true, opacity: 0.72 });
  const { K, R, H, terrace, stairs, group } = recutKit(L, 199), kids = group.children;
  const at = shared.anchors = { ring: null, walls: [], windows: [], gate: [], pods: [], low: null, stacks: [], drill: [], drillMarks: [], city: [], ribs: [], lamps: [], sea: [] };

  // ---- the WATER over the floor ----
  { const m = picture(K.deco(new THREE.PlaneGeometry(H * 2 + 6, H * 2 + 6), sea, 0, 0.1, 0, -Math.PI / 2)); m.receiveShadow = false; at.sea.push(m); }
  for (const [x, z] of [[-14, -12], [14, 14], [16, -16], [-14, 18]]) spot('surf', x, 0, z, 0.8);

  // ---- the DECKS and CAUSEWAYS: pale plate, a dark skirt, a lit line under the lip ----
  const deck = (x0, x1, z0, z1, lit = 'nsew') => {
    terrace(x0, x1, z0, z1, Y, metal);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    picture(K.deco(new THREE.BoxGeometry(hx * 2 + 0.16, 0.2, hz * 2 + 0.16), wallD, cx, Y - 0.115, cz));
    for (const [k, w, d, x, z] of [['n', hx * 2, 0.05, cx, z0 - 0.09], ['s', hx * 2, 0.05, cx, z1 + 0.09], ['w', 0.05, hz * 2, x0 - 0.09, cz], ['e', 0.05, hz * 2, x1 + 0.09, cz]]) if (lit.includes(k)) picture(K.deco(new THREE.BoxGeometry(w - 0.3 > 0 ? w : 0.05, 0.07, d), screen, x, Y - 0.32, z));
  };
  deck(-8.5, 8.5, -34, -19); deck(-6.5, 6.5, -6.5, 6.5);
  deck(-33, -20, -5.5, 9.5); deck(20, 33, -5.5, 9.5); deck(-8.5, 8.5, 18.5, 32);
  deck(-2.2, 2.2, -19, -6.5, 'we'); deck(-2.2, 2.2, 6.5, 18.5, 'we'); deck(-20, -6.5, -0.2, 4.2, 'ns'); deck(6.5, 20, -0.2, 4.2, 'ns');
  deck(-28.6, -24.4, -28.6, -5.5, 'we'); deck(-24.4, -8.5, -28.6, -24.4, 'ns');
  deck(24.4, 28.6, 9.5, 27.6, 'we'); deck(8.5, 24.4, 23.4, 27.6, 'ns');
  // one step down to the water from every deck, on the side they come from
  for (const [x, z, dx, dz] of [[-6.5, -4.6, -1, 0], [6.5, -4.6, 1, 0], [-6.5, 5.2, -1, 0], [6.5, 5.6, 1, 0], [8.5, -23, 1, 0], [8.5, -31, 1, 0], [-8.5, -21, -1, 0], [-20, 7.6, 1, 0], [-20, -3.6, 1, 0], [-28, 9.5, 0, 1], [20, 7.6, -1, 0], [20, -3.6, -1, 0], [28, -5.5, 0, -1], [-8.5, 21, -1, 0], [-8.5, 29, -1, 0], [8.5, 20.6, 1, 0], [-24.4, -14, 1, 0], [24.4, 16, -1, 0]]) stairs(x, z, dx, dz, 1.5, Y, 0, metalD);

  // ---- the PAD ----
  at.ring = picture(K.deco(new THREE.RingGeometry(5.2, 5.6, 32), lamp, S.pad[0], Y + 0.02, S.pad[1], -Math.PI / 2));
  const on = (x, z, hx, hz, h, m) => K.box(x, z, hx, hz, h, m, { y: Y });
  on(-6.6, -21, 1.2, 0.8, 1.55, crate); on(6.4, -20.6, 1.2, 0.8, 1.55, crate); on(-6.4, -32, 1.1, 1.1, 1.1, crate); on(6.6, -28.4, 0.9, 1.2, 1.55, crate);

  // ---- the CROSSING: a pod still lit at its middle, low walls to fight from ----
  const pod = (x, z, y = 0) => {
    const n0 = kids.length;
    const g = K.column(x, z, 0.95, 3.4 + y, glass, { seg: 12, taper: 1 }), b = K.deco(new THREE.CylinderGeometry(1.15, 1.15, 0.45, 12), metalD, x, 0.22, z), t = K.deco(new THREE.CylinderGeometry(1.1, 1.1, 0.5, 12), metalD, x, 3.6, z);
    const l = picture(K.deco(new THREE.CylinderGeometry(0.06, 0.06, 6, 5), metalD, x, 6.8, z));
    if (y){ g.geometry.dispose(); g.geometry = new THREE.CylinderGeometry(0.95, 0.95, 3.4, 14); g.position.y = 1.7 + y; b.position.y += y; t.position.y += y; l.position.y += y; solids.push({ x, z, r: 1.1, h: 3.85 + y }); } else at.pods.push(kids.slice(n0));
    spot('tank', x, 1.7 + y, z);
  };
  pod(0, 2, Y);
  on(-4, -3.6, 1.6, 0.4, 1.55, wallD); on(4.2, 5.2, 1.6, 0.4, 1.1, wallD);

  // ---- the three STACKS: a tall gold cabinet behind its console ----
  const stack = (x, z, dx, dz) => {
    const bx = x + dx * 3.6, bz = z + dz * 3.6, hx = dx ? 0.7 : 1.9, hz = dx ? 1.9 : 0.7, ry = Math.atan2(-dx, -dz);
    const m = on(bx, bz, hx, hz, 3.6, gold); m.geometry.dispose(); m.geometry = roundBlock(hx, 3.6, hz, { r: 0.2, batter: 0.02, lip: 0.06, seg: 2 }).translate(0, -1.8, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (R() < 0.8){ const u = -1.4 + i * 0.56, o = 0.73; picture(K.deco(new THREE.PlaneGeometry(0.4, 0.34), R() < 0.6 ? screen : lamp, bx - dx * o + (dx ? 0 : u), Y + 0.8 + j * 0.52, bz - dz * o + (dx ? u : 0), 0, ry, 0)); }
    picture(K.deco(new THREE.TorusGeometry(0.85, 0.08, 6, 26), gold, bx, Y + 4.6, bz, 0, ry, 0)); picture(K.deco(new THREE.OctahedronGeometry(0.34, 0), screen, bx, Y + 4.6, bz)); spot('console', x, Y + 1.3, z);
  };
  stack(S.stacks[0][0], S.stacks[0][1], -1, 0); stack(S.stacks[1][0], S.stacks[1][1], 1, 0); stack(S.stacks[2][0], S.stacks[2][1], 0, 1);
  for (const [x, z, hx, hz, h] of [[-22.2, 7.6, 0.4, 1.3, 1.55], [-23, -3.8, 1.5, 0.4, 1.55], [-31, -3.8, 1.2, 0.8, 1.1], [22.4, 7.6, 1.3, 0.4, 1.55], [23, -3.8, 1.5, 0.4, 1.55], [31.4, 7.8, 0.8, 0.8, 1.1], [-5.6, 20.6, 1.5, 0.4, 1.55], [5.6, 21.4, 0.4, 1.4, 1.55], [-6.8, 30, 0.8, 0.8, 1.1]]) on(x, z, hx, hz, h, h > 1.2 ? wallD : crate);

  // ---- in the WATER: rows of drowned pods, what floated loose ----
  for (const [x, z] of [[-15, -8], [-11, -15], [-17, -17], [12, -9], [17, -10], [13, -17], [20, -18], [-14, 10], [-19, 16], [-13, 23], [13, 9.5], [18, 15], [14, 18.6], [30, -14], [-33, 17]]) pod(x, z);
  for (const [x, z, a] of [[-11, -9.6, 1], [22, -26, 0], [-21, 24, 1], [12, 31, 0], [-34, -14, 0], [33, 20, 0]]) K.box(x, z, a ? 1.9 : 0.8, a ? 0.8 : 1.9, 1.5, crate);
  for (const [x, z] of [[18, -23], [-24, 20], [-16, -21]]) spawnBarrel(V3(x, 0, z));

  // ---- the HALL round it: its long walls past the edge, hoops overhead, lamps on the decks ----
  for (const sx of [-1, 1]){
    const n0 = kids.length; picture(K.deco(new THREE.BoxGeometry(1, 9, H * 2), wall, sx * (H + 0.6), 4.5, 0));
    for (let z = -32; z <= 32; z += 8) picture(K.deco(new THREE.CircleGeometry(0.7, 16), screen, sx * (H + 0.05), 4.2, z, 0, -sx * Math.PI / 2, 0));
    at.city.push({ side: sx, parts: kids.slice(n0) });
  }
  at.city.push({ side: 0, parts: [picture(K.deco(new THREE.BoxGeometry(H * 2 + 2, 9, 1), wall, 0, 4.5, H + 0.6))] });
  for (let z = -12; z <= 34; z += 11.5) at.ribs.push(picture(K.deco(new THREE.BoxGeometry(H * 2 - 4, 0.5, 0.7), wallD, 0, 9.5, z)));
  for (const [x, z] of [[-7.8, -19.8], [7.8, -33.2], [-19, 5], [19, -1], [-3, 17.6], [3, -18], [-29.4, -18], [29.4, 22]]){
    K.column(x, z, 0.14, 4.4, metalD, { wallKick: false, seg: 6, taper: 1 }); at.lamps.push(K.deco(new THREE.SphereGeometry(0.24, 8, 6), lamp, x, 4.55, z));
  }
}
