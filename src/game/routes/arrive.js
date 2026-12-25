// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A WAY IN: the first time in an objective (or a wave) a hero comes down among foes off their own route, the foes there are
// caught looking the wrong way (data/routes.js ARRIVE). A guard who hasn't noticed anyone is left as he is, and a boss, a
// champion or a duellist with a name of their own is never caught out. Co-op: once for each hero, and the host's foes are
// the real ones, so a guest's arrival is sent to the host.

import { G, player, enemies } from '../../state.js';
import { V3 } from '../../utils.js';
import { ARRIVE } from '../../data/routes.js';
import { missionState } from '../mission.js';
import { unaware } from '../../enemies/patrol.js';
import { groundRing, inkSprite } from '../../fx/ink.js';
import { callout } from '../../fx/floaters.js';
import { S } from '../../audio/sfx.js';
import { net, on, send, connected } from '../../net/session.js';
import { tutEvent } from '../tutor-bus.js';

const done = new Map();   // who → the objective or wave they last did it in
const place = () => { const M = missionState(); return G.mission ? 'm' + M.i : 'w' + G.levelIdx + ':' + (G.endless ? G.endlessWave : G.wave); };
export function resetArrive(){ done.clear(); }

const steady = (e) => e.dead || e.converted || e.hyper || e.champion || e.fin || e.finId || e.warbringer || e.yielding || (e.t && e.t.boss) || e.state === 'spawn' || e.state === 'spared' || unaware(e);
const near = (x, z) => enemies.filter(e => !steady(e) && Math.hypot(e.group.position.x - x, e.group.position.z - z) < ARRIVE.r);
function startle(x, z){
  for (const e of near(x, z)){
    if (e.net) continue;
    e.state = 'stagger'; e.st = ARRIVE.stun; e.stumble = 0.15; e.flash = 0.1;
    const g = e.group.position;
    inkSprite({ pos: V3(g.x, g.y + 2.35, g.z), shape: 'star', points: 5, sharp: 0.3, color: 0xffe27a, size: [0.16, 0.42], life: 0.3, steps: 3 });
  }
}
/* this browser's hero has just come down at (x, z) off their route. color: their own · o.say: what it's called, if not
   that they were seen too late · o.least: how many foes it takes (a squad's crossfire: game/routes/posts.js) */
export function arrive(x, z, color, o = {}){
  const key = place(), n = near(x, z).length;
  if (n < (o.least || 1) || done.get('me') === key || player.downed) return false;
  done.set('me', key);
  if (G.coopGuest){ if (net.role === 'guest' && connected()) send({ t: 'rarr', x: +x.toFixed(1), z: +z.toFixed(1) }); }
  else startle(x, z);
  const p = V3(x, player.group.position.y, z), hex = parseInt(color.slice(1), 16);
  groundRing(V3(x, p.y + 0.08, z), hex, ARRIVE.r * 0.6, 0.35, 0.8);
  callout(p, o.say || ARRIVE.say, color, 'key');
  if (S.reward) S.reward(1);
  tutEvent('arrive');
  return true;
}
on('rarr', (m) => {
  if (net.role !== 'host' || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return;
  const key = place();
  if (done.get(m.from) === key) return;
  done.set(m.from, key);
  startle(m.x, m.z);
});
