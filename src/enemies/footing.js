// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT IS UNDER A FOE WHO IS NOT ON THE GROUND (`e.high`: somebody posted up on a deck, game/vorran.js). A body knocked down, thrown or killed
// comes to rest at 0 everywhere else; up there it comes to rest on the deck, unless it has gone over the edge of it, and then it goes all the way.
import { groundAt } from '../world/collision.js';

/* y: where its feet were before this frame's fall (so a long frame never puts it through the floor) */
export const underfoot = (e, y = e.group.position.y) => e.high ? groundAt(e.group.position.x, e.group.position.z, Math.max(y, e.group.position.y) + 0.3) : 0;
