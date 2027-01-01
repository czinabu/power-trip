// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NAMES IN THE LEDGER (data/pages.js): you have carried it out, and before anybody asks you what should become of it, it is
// open in front of you. Down on one knee, three leaves of it, and the fire coming in from the edges (game/in-hand.js plays it;
// the book is world/ledger-book.js). It comes once the vault's closing words are over, before the choice's card
// (game/campaign.js BEFORE_CHOICE), in the Jedi's story only. The knighting comes first (game/knighting.js), and Vael stands by for this.

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { sparks } from '../fx/ink.js';
import { sfx } from '../audio/sfx.js';
import { buildLedger } from '../world/ledger-book.js';
import { inFrame } from './beats.js';
import { roomFor } from './clearing.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { BEFORE_CHOICE } from './campaign.js';
import { knightFirst, vaelBy } from './knighting.js';
import { groundAt } from '../world/collision.js';
import { OPEN as D } from '../data/pages.js';

const ID = 'pages', _p = new THREE.Vector3();
let seen = -1;   // (the close it has been read in: once each time you come to it)

sceneBook(ID, ([x, y, z, yaw], S) => {
  const A = { x, y, z, yaw }, B = buildLedger(D.spreads); let n = 0, emberT = 0;
  const stone = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.72), new THREE.MeshStandardMaterial({ color: 0x5c5048, roughness: 1 })); stone.castShadow = stone.receiveShadow = true;
  inFrame(A, 0, 0.13, 0, stone.position); stone.rotation.y = yaw + 0.12; scene.add(stone);
  inFrame(A, ...D.at, B.group.position); B.group.rotation.y = yaw; scene.add(B.group); B.burn(D.burn[0], true);
  // he stands by, on whichever side there is floor for him
  const side = D.vael.find(([vx, vz]) => { inFrame(A, vx, 0, vz, _p); return Math.abs(groundAt(_p.x, _p.z, y + 0.6) - y) < 0.2; }), V = side && vaelBy(_p.x, y, _p.z, yaw + Math.atan2(-side[0], 1.1 - side[1]));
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
      if (V) V.step(dt); B.step(dt); glow.intensity = 3 + Math.sin(S.t * 11) * 0.5 + Math.sin(S.t * 23) * 0.35;
      if ((emberT -= dt) <= 0){ emberT = 0.35; S.at((Math.random() - 0.5) * 0.7, 0.42, (Math.random() < 0.5 ? -1 : 1) * 0.24, _p); sparks(_p, 0xff9a40, 1, 0.8, { life: 0.9, size: 0.12 }); }
      if (S.me && !player.kneel) player.kneel = S.slot ? {} : { reach: 1 };
    },
    end(){ if (V) V.end(); B.dispose(); scene.remove(stone, glow); stone.geometry.dispose(); stone.material.dispose(); glow.dispose(); },
  };
});
// true for as long as the card has to wait for it. Near where he stands, turned so that every lens has room; with no room anywhere,
// the card comes without it
BEFORE_CHOICE.ledger = () => {
  if (inHand() === ID || knightFirst()) return true;
  const at = seen !== shared.askN && roomFor(D, playerPos(), G.yaw + Math.PI);
  return !!at && playInHand(ID, at);
};
