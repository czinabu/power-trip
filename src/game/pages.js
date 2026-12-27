// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NAMES IN THE LEDGER (data/pages.js): you have carried it out, and before anybody asks you what should become of it, it is
// open in front of you. Down on one knee, three leaves of it, and the fire coming in from the edges (game/in-hand.js plays it;
// the book is world/ledger-book.js). It comes once the vault's closing words are over, before the choice's card
// (game/campaign.js BEFORE_CHOICE), in the Jedi's story only.

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, findClearSpawn } from '../world/collision.js';
import { sightClear } from '../world/camblock.js';
import { sparks } from '../fx/ink.js';
import { sfx } from '../audio/sfx.js';
import { buildLedger } from '../world/ledger-book.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { BEFORE_CHOICE } from './campaign.js';
import { OPEN as D } from '../data/pages.js';

const ID = 'pages', _p = new THREE.Vector3(), _q = new THREE.Vector3();
let seen = -1;   // (the close it has been read in: once each time you come to it)

// near where he stands, on open ground, turned so that every lens has room
function frame(){
  const me = playerPos(); let best = null, n0 = -1;
  for (const [dx, dz] of [[0, 0], [0, 2.5], [0, -2.5], [2, 0], [-2, 0]]) for (let k = 0; k < 8; k++){
    const c = findClearSpawn(me.x + dx, me.z + dz, 1.4), A = { x: c.x, z: c.z, y: groundAt(c.x, c.z, me.y + 1), yaw: G.yaw + Math.PI + k * Math.PI / 4 }; let n = 0;
    if (Math.abs(A.y - me.y) > 1.2) continue;
    inFrame(A, 0, 0.8, 0.5, _q);
    for (const s of Object.values(D.shots)){ inFrame(A, ...s.from, _p); if (sightClear(_q.x, _q.y, _q.z, _p.x, _p.y, _p.z) >= 0.98) n++; }
    for (const [x, , z] of [D.you, ...D.party]){ inFrame(A, x, 0, z, _p); if (Math.abs(groundAt(_p.x, _p.z, A.y + 1) - A.y) < 0.3) n++; }
    if (n > n0){ n0 = n; best = A; }
  }
  return [best.x, best.y, best.z, best.yaw].map(v => Math.round(v * 1000) / 1000);
}
sceneBook(ID, ([x, y, z, yaw], S) => {
  const A = { x, y, z, yaw }, B = buildLedger(D.spreads); let n = 0, emberT = 0;
  const stone = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.72), new THREE.MeshStandardMaterial({ color: 0x5c5048, roughness: 1 })); stone.castShadow = stone.receiveShadow = true;
  inFrame(A, 0, 0.13, 0, stone.position); stone.rotation.y = yaw + 0.12; scene.add(stone);
  inFrame(A, ...D.at, B.group.position); B.group.rotation.y = yaw; scene.add(B.group); B.burn(D.burn[0], true);
  const glow = new THREE.PointLight(0xff8a3c, 3.2, 5, 1.8); inFrame(A, 0, 0.75, -0.1, glow.position); if (!S.light) scene.add(glow);
  return {
    D, A,
    begin(){ seen = shared.askN; },
    act(what, late){
      if (what === 'kneel' && S.me) player.kneel = S.slot ? {} : { reach: 1 };
      if (what === 'turn'){ n++; B.turn(n, late); B.burn(D.burn[n]); if (late < 0.5) sfx(420, 0.22, 'triangle', 0.02, 160); }
      if (what === 'burn') B.burn(D.burn[3]);
    },
    step(dt){
      B.step(dt); glow.intensity = 3 + Math.sin(S.t * 11) * 0.5 + Math.sin(S.t * 23) * 0.35;
      if ((emberT -= dt) <= 0){ emberT = 0.35; S.at((Math.random() - 0.5) * 0.7, 0.42, (Math.random() < 0.5 ? -1 : 1) * 0.24, _p); sparks(_p, 0xff9a40, 1, 0.8, { life: 0.9, size: 0.12 }); }
      if (S.me && !player.kneel) player.kneel = S.slot ? {} : { reach: 1 };
    },
    end(){ B.dispose(); scene.remove(stone, glow); stone.geometry.dispose(); stone.material.dispose(); glow.dispose(); },
  };
});
// true for as long as the card has to wait for it
BEFORE_CHOICE.ledger = () => inHand() === ID || seen !== shared.askN && playInHand(ID, frame());
