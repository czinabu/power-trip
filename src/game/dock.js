// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CHOICE ON THE DOCK (data/dock.js has the places, the lenses and the words): Ilsa Venn, beaten in front of her ship at the end
// of the long chase, in the Jedi's story. She doesn't fall in the fight. The duel hands her over at its last breath
// (game/mission.js), and it is a scene in your hands (game/in-hand.js): she is on her knees, your blade is still lit, and
//
//   STRIKE HER DOWN   a press of it        ·        SPARE HER   hold F: it goes out, and there is a hand where it was
//
// The answer is the story's choice about her (game/campaign.js sceneChoice), so the chapter's close has no card left to ask it with.
// It waits for as long as you like. Co-op: everyone picks on their cards first (game/group-choice.js), over the same picture, and
// what the party said is what the host's hands do.

import * as THREE from 'three';
import { G, shared, player, enemies } from '../state.js';
import { scene } from '../engine/renderer.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { sceneChoice, settleChoice, askInScene } from './campaign.js';
import { groupVote } from './group-choice.js';
import { answer } from './choices.js';
import { inFrame } from './beats.js';
import { clearComms } from './story.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel, onHeels } from './kneeling.js';
import { handTo } from '../player/anim/touch.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { toggleBlade, bladeUnlit, wakeBlade } from '../player/holster.js';
import { buildSaberModel } from '../player/model/index.js';
import { inkify } from '../world/ink.js';
import { askTwo, dropTwo } from '../ui/two-ways.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { DOCK as D } from '../data/dock.js';
import { ILSA_FIGHTS } from '../data/campaign-jedi.js';
import { bringMate } from '../allies/company.js';

const ID = 'dock', _p = new THREE.Vector3(), smooth = (k) => k * k * (3 - 2 * k);
// is her fate still to be settled, here, by this fight?
export const dockDue = () => !!sceneChoice(D.choice);
// the duel is won: she is out of it, and the picture is ours. False: it can't be played (the chapter's close asks instead)
export function playDock(){
  for (const e of [...enemies]) removeEnemy(e);
  enemies.length = 0; G.spawnQueue.length = 0;
  return playInHand(ID);
}
export const dockOn = () => inHand() === ID;

sceneBook(ID, (_, S) => {
  const C = D.scene, A = D.at, ch = sceneChoice(D.choice), W = ch && Object.fromEntries(Object.entries(D.ways).map(([k, v]) => [k, ch.options.find(o => o.key === v).label]));
  const at = inFrame(A, ...D.her).clone(), ilsa = makeFigure('ILSA VENN', at.x, at.z, A.yaw, { scene: true }), hilt = new THREE.Group(), book = new THREE.Group();
  if (ilsa && ilsa.target.saberHand) ilsa.target.saberHand.visible = false;   // (it is on the ground)
  let reach = 0, st = 'down', up = 0, fall = 0, asked = false, said = null, flash = 0;
  // her saber, out of reach; and what she came back for, if there was a book left to come back for
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.4, metalness: 0.7 })), r = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x8a1a22, roughness: 0.5 }));
    r.position.y = 0.08; m.add(r); m.rotation.z = Math.PI / 2; m.castShadow = true; inkify(m, 0.008); hilt.add(m); inFrame(A, ...D.hilt, hilt.position); hilt.rotation.y = 0.7; scene.add(hilt); }
  if (answer('ledger') === 'saved'){
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.58), new THREE.MeshStandardMaterial({ color: 0x5c1f1a, roughness: 0.85 })), leaves = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.55), new THREE.MeshStandardMaterial({ color: 0xd9c79a, roughness: 1 }));
    leaves.position.x = 0.02; cover.castShadow = true; inkify(cover, 0.01); book.add(cover, leaves); inFrame(A, ...D.book, book.position); book.rotation.y = 0.5; scene.add(book); }
  const light = new THREE.PointLight(0x9fd0ff, 0, 7, 1.6); inFrame(A, 0.1, 1.3, 0.9, light.position); scene.add(light);
  return {
    D: C, A, armed: true, get noSkip(){ return st === 'ask'; },
    // F held before she has been answered goes as far as the question, and no further
    skipTo: (P) => said ? null : P.beats[C.beats.length - 1].t0 + 0.01,
    begin(){ clearComms(); if (S.me) wakeBlade(); hush(2, 0.25, true); },
    act(what, late){
      if (what === 'down'){ inFrame(A, 0, 0.1, 0, _p); burst(_p, 0xb8a080, 14, 3, 1.5, 0.7); sfx(70, 0.3, 'sine', 0.06, 45); }
      if (what === 'ask'){ st = 'ask'; }
      if (what === 'off'){ st = 'off'; if (S.me && !bladeUnlit()) toggleBlade(); }
      if (what === 'hand'){ st = 'hand'; if (S.mine) S.stand(D.scene.you[0], null, D.near, Math.PI); }
      if (what === 'up'){ st = 'up'; up = 1; }
      if (what === 'strike'){ st = 'strike'; flash = late > 0.6 ? 0 : 1; if (late < 0.6){ SFX.swing('strong'); } }
      if (what === 'after'){ st = 'after'; fall = 1; if (S.me && !bladeUnlit()) toggleBlade(); }
    },
    // the answer: yours alone, or everybody's
    wait(){
      if (said) return false;
      if (!ch) { give(D.ways.spare); return false; }
      if (groupVote()){ if (!asked){ asked = true; askInScene(ch, give); } }
      else { const k = S.me ? askTwo(W, 1 / 60) : null; if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); } }
      return !said;
    },
    step(dt){
      shared.sceneAsk = st === 'ask' && !said ? D.choice : null;   // (a guest's card may come up over it: game/campaign.js setOwnChoice)
      if (ilsa){
        ilsa.busy = up < 1; const me = S.doer, eye = me && (me.group ? me.group.position : me.pos); ilsa.talk = S.speaker === 'ILSA VENN'; ilsa.look = null;
        if (up >= 1 && eye) ilsa.look = { x: eye.x, z: eye.z };
        stepFigure(ilsa, dt);
        const R = ilsa.target.rig;
        if (up < 1 && !fall){ kneel(ilsa); onHeels(ilsa); R.head.rotation.x = S.i < 1 || st === 'off' ? 0.3 : -0.3; reach += ((st === 'hand' ? 1 : 0) - reach) * Math.min(1, dt * 5); if (reach > 0.02) handTo(R, 1, inFrame(A, ...D.clasp, _p), reach); }
        else if (fall){ ilsa.g.rotation.order = 'YXZ'; ilsa.g.rotation.x = -Math.PI / 2; ilsa.g.position.y = A.y + 0.2; ilsa.target.vis.position.y = 0; R.head.rotation.set(0, 0.5, 0); }
        else ilsa.target.vis.position.y = 0;
      }
      if (S.mine){
        const face = inFrame(A, 0, up ? 1.95 : 1.25, 0, _p).clone();
        const [cx, cy, cz] = D.clasp; player.touch = st === 'hand' ? { left: inFrame(A, cx, cy + 0.03, cz + 0.05).clone(), look: face, lean: 0.24, elbow: 0.3 } : st === 'off' || up || fall ? { look: face } : { at: inFrame(A, ...D.point).clone(), left: inFrame(A, ...D.low).clone(), look: face, lean: 0.02, elbow: 0.4 };
      }
      if (flash > 0){ flash = Math.max(0, flash - dt * 1.6); light.intensity = 7 * smooth(Math.min(1, flash * 1.4)); if (flash < 0.75 && fall === 0 && st === 'strike' && !light.userData.hit){ light.userData.hit = true; SFX.saberHit(light.position, 1.4); sparks(light.position, 0xdfe8ff, 16, 6, { life: 0.4, size: 0.25 }); hush(1.6, 0.05, true); } }
      else light.intensity = 0;
    },
    // she walks back with you; or she is still lying there, and so is it (gone with the place)
    end(played){
      dropTwo(); shared.sceneAsk = null; player.touch = null; hush(0); scene.remove(light); light.dispose();
      const stays = played && said === D.ways.strike && ilsa && shared.arenaGroup;
      if (stays){ shared.arenaGroup.add(ilsa.g, hilt); scene.remove(book); }
      else { dropFigure(ilsa); scene.remove(hilt); scene.remove(book); if (played && said === D.ways.spare && !S.follows) bringMate(ILSA_FIGHTS, at.x + 0.9, at.z - 0.6, A.yaw).hand = null; }
      for (const g of stays ? [book] : [hilt, book]) g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } });
    },
  };
  function give(key){ said = key; st = 'said'; S.branch(key); }
});
