// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SQUAD LEFT BEHIND TOOK THE STAIRS: in a place with floors one over another (the decks of Vorran, the wrecks of Jakku), once you have been standing
// up there for a moment, whoever of yours is on another floor comes up behind you. makeStrays(): one zone's, called once a frame with whether to hold it.

import { G, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { allies } from '../allies/squad.js';
import { groundAt, segBlockedTall } from '../world/collision.js';

export function makeStrays({ from = 6, wait = 2.2, skip = () => false } = {}){
  let t = 0;
  return (dt, hold) => {
    const me = playerPos(); if (hold || player.ride || !player.grounded || me.y < from || G.coopGuest){ t = 0; return; }
    const lost = allies.filter(a => !a.net && a.state !== 'down' && Math.abs(a.group.position.y - me.y) > 3.5 && (!a.ord || a.ord.kind === 'follow') && !skip(a, me)); if (!lost.length){ t = 0; return; } if ((t += dt) < wait) return; t = 0;
    lost.forEach((a, i) => { for (let k = 0; k < 14; k++){ const c = G.yaw + Math.PI + (k % 2 ? 1 : -1) * ((k >> 1) * 0.42 + i * 0.3), r = 2.6 + (k % 3) * 0.9, x = me.x + Math.sin(c) * r, z = me.z + Math.cos(c) * r; if (Math.abs(groundAt(x, z, me.y + 0.4) - me.y) > 0.3 || segBlockedTall(me.x, me.z, x, z, me.y + 1.2) || allies.some(b => b !== a && Math.hypot(b.group.position.x - x, b.group.position.z - z) < 1.1 && Math.abs(b.group.position.y - me.y) < 2)) continue; a.group.position.set(x, me.y, z); a.mv.x = a.mv.z = 0; a.legs = null; a.rt = null; break; } });
  };
}
