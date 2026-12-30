// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Every overlay a foe owns outside its body: the mid-boss health bar (spawn.js), the duelist's posture bar (duel.js),
// the marksman's laser sight (specials.js) and the lancer's lunge line (tactics.js). They live in the scene, not on
// the body, so removing the body alone leaves them behind. Anything that kills or clears a foe goes through here.

import { scene } from '../engine/renderer.js';
import { manGone } from '../speeder/war-skiff.js';
import { breakTrail } from '../fx/trails.js';
import { cleanupDuel } from './duel.js';
import { cleanupTactics, dropLungeLine } from './tactics.js';
import { cleanupGear } from './beskar.js';
import { settleDisarm } from './disarm.js';

// the moment a foe dies: nothing it was showing stays up while the body ragdolls and fades
export function hideIndicators(e){
  if (e.hpBar) e.hpBar.visible = false;
  if (e.postBar) e.postBar.visible = false;
  if (e.formTag) e.formTag.visible = false;
  if (e.aimLine) e.aimLine.visible = false;
  dropLungeLine(e);
  cleanupGear(e);
  settleDisarm(e);   // a hilt Makashi sent flying lands and stays down (disarm.js)
}
// take a foe off the field: its body and every overlay it owns (the caller drops it from `enemies`)
export function removeEnemy(e){
  scene.remove(e.group);
  stripEnemy(e);
}
// everything of its own but the body, which may be left lying (enemies/fallen.js)
export function stripEnemy(e){
  if (e.saddle && e.saddle.bike) e.saddle.bike.drop();   // (and the speeder under him: speeder/riders.js)
  if (e.raid && e.raid.deck){ manGone(e); e.raid = null; }   // (one of a war skiff's crew: speeder/war-skiff.js)
  if (e.raid){ e.raid.b.drop(); breakTrail(e.raid.who); e.raid = null; }   // (or in open country: speeder/raiders.js)
  cleanupDuel(e); cleanupTactics(e); cleanupGear(e);
  if (e.aimLine){ scene.remove(e.aimLine); e.aimLine.material.dispose(); e.aimLine = null; }
  if (e.hpBar){ scene.remove(e.hpBar); e.hpBar = null; e.hpBarFill = null; }
}
