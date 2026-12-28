// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE BUYER'S STAR DESTROYER, seen from outside (the chapter's opening: game/film-warship.js; dead in the sky over Jedha after:
   game/quiet-sets.js `hers`): world/craft/capital.js's own ship, 1 m long at scale 1, nose along +z, its light painted on.

     warshipMesh({ sun, dark, haze, hazed, lit }) → a group
       sun: [x, y, z] the light comes from · dark: the share of its colour the shaded side keeps
       haze, hazed: the colour the air over it leans it to, and how far · lit: its ports and burners are on */

import * as THREE from 'three';
import { destroyer, portGeo } from './capital.js';
import { flameMat } from './index.js';

const ROLES = { hull: 0x9aa0a8, dark: 0x5c626c, seam: 0x4c5058, deep: 0x22252a, trim: 0x7a8088 };
let made = null;
const _c = new THREE.Color(), _n = new THREE.Vector3();
export function warshipMesh({ sun = [0.3, 1, 0.25], dark = 0.3, haze = 0x2c3c64, hazed = 0, lit = true } = {}){
  if (!made){ const Y = destroyer(); made = { ...Y.bake(ROLES, 0x9ad8ff), ports: portGeo(Y.ports) }; }
  const g = new THREE.Group(), geo = made.geo.clone(), c = geo.attributes.color, n = geo.attributes.normal, S = new THREE.Vector3(...sun).normalize(), H = new THREE.Color(haze);
  for (let i = 0; i < c.count; i++){ _c.setRGB(c.getX(i), c.getY(i), c.getZ(i)).multiplyScalar(dark + (1 - dark) * Math.max(0, _n.set(n.getX(i), n.getY(i), n.getZ(i)).dot(S))).lerp(H, hazed); c.setXYZ(i, _c.r, _c.g, _c.b); }
  const add = (q, m) => { const o = new THREE.Mesh(q, m); o.frustumCulled = false; o.userData.passThrough = o.userData.noBake = true; g.add(o); return o; };
  add(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  if (lit){ add(made.eng, flameMat).userData.keepGeo = true; add(made.ports, new THREE.MeshBasicMaterial({ color: 0xd8ecff, fog: false, toneMapped: false })).userData.keepGeo = true; }
  const out = new THREE.Group(); g.scale.setScalar(1 / 240); out.add(g); return out;
}
