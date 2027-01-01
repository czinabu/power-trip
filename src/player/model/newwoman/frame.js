// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HERO UNDER HER IS HER SIZE. Her legs are as long as his, but her trunk and her arms are shorter, and the game works every blade, throw and hold out on
// him, unseen. So while she is the one who is seen, his trunk is drawn in to hers, and all that hangs on his chest with it: then his hands are where hers reach, and
// what he holds is where she holds it. What is in his hands keeps its size. His joints turn as they always did, so nothing else in the game has to know.

import { DIM } from '../rig.js';

/* how much further out than on the old hero a blade across her back hangs, for what she wears over her clothes (holster.js) */
export const HER_BACK = { none: -0.05, hood: 0.025, down: 0.08, up: 0.1 };

/* R: the hero's rig; bones: her joints at rest, at: where each is among them (by name); root: hers, whose `visible` says who is seen. Gives back how big his chest is beside what it was */
export function herFrame(R, bones, at, root){
  const high = n => { let y = 0; for (let b = bones[at(n)]; b && b !== root; b = b.parent) y += b.position.y; return y; }, long = n => bones[at(n)].position.length();
  const arm = (long('forearm.L') + long('hand.L')) / (DIM.upper + DIM.fore), trunk = (high('upperarm.L') - DIM.shY * arm - DIM.hipY) / (DIM.torsoY + DIM.chestY);
  const hers = on => { R.waist.scale.setScalar(on ? trunk : 1); R.chest.scale.setScalar(on ? arm / trunk : 1); for (const A of [R.armL, R.armR]) A.wr.scale.setScalar(on ? 1 / arm : 1); };
  let seen = root.visible; hers(seen); Object.defineProperty(root, 'visible', { get: () => seen, set: on => { if (on !== seen) hers(seen = on); } }); return arm;
}
