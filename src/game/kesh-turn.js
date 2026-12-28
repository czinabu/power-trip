// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TELLING THEM IT IS OVER (data/kesh-quests.js TURN), on Kesh alone. A clone who still obeys, beaten, does not fall: with no officer left near
// him he goes to his knees and puts his rifle down. F beside him says it is over, and he takes his helmet off, gets up and walks home to the
// fires. Leave him and he makes up his own mind; strike him down and he is dead, and it is on you (game/alignment.js has the light and the dark).
//
// The host decides who kneels, as with any foe. Who walks home is each screen's own: whoever it sees let go, it sends off (a crowd's body in
// place of the foe's: fx/crowd.js), so nothing about it has to be sent.

import * as THREE from 'three';
import { G, enemies, shared } from '../state.js';
import { SWAY } from '../enemies/ways/turned.js';
import { TIPS } from '../enemies/ways/kit.js';
import { gaveUp } from './alignment.js';
import { groundAt } from '../world/collision.js';
import { navRoute } from '../enemies/nav.js';
import { bark } from '../fx/barks.js';
import { playerPos } from '../player/helpers.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { TURN as T } from '../data/kesh-quests.js';

const H = { on: false, C: null, root: null, body: null, cell: null, men: [], n: 0 };
export const homeward = () => H.men.map(m => ({ x: m.x, z: m.z }));   // (tests)
export function startTurn(root, body, cell){ TIPS.turned = T.tip; Object.assign(H, { on: true, C: null, root, body, cell, men: [] }); }
export function stopTurn(){ delete TIPS.turned; H.on = false; H.men = []; H.C = null; H.root = null; }

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const line = (e, L) => bark(e.group, L[H.n++ % L.length], { color: '#cfe6ff' });
// whether he will hear it: no officer, nor whoever took over from one, still up near him
const alone = (e) => !enemies.some(o => o !== e && !o.dead && (o.t.officer || o.wayLead) && o.state !== 'yield' && flat(o.group.position, e.group.position) < T.officer);
const word = { at: T.at, time: T.time, yields: () => true, knelt(e){ line(e, T.knelt); }, fell(){}, bound(){} };
function kneel(e){
  if (e.yielded || !alone(e) || e.t.heavy || e.t.officer || e.wayLead) return false;
  if (e.wm){ e.wm = ''; e.wa = 0; } e.wayBusy = false; e.waySpot = null; e.dmgRule = null;
  e.hp = Math.max(1, Math.min(e.hp, e.maxHp * T.at)); e.wanted = word; gaveUp(e); return e.yielded === true;
}
SWAY.fall = (e, how) => H.on && G.zone === 'kesh' && !how.fin && how.dmg < 900 && kneel(e);

/* once a frame (game/kesh.js) */
export function updateTurn(dt){
  if (!H.on) return; const me = playerPos();
  for (const e of enemies) if (e.state === 'spared' && e.way === 'turned' && !e.sentHome){
    e.sentHome = true; const p = e.group.position; line(e, T.home); e.group.visible = false; if (!e.net){ e.st = 0; e.leaves = true; }
    if (H.men.length < T.walk.most) H.men.push({ x: p.x, z: p.z, yaw: e.group.rotation.y, wait: 1.5, way: navRoute(p.x, p.z, 0, 12, 0, 60000) || [], i: 0, went: 0, ph: 0, slot: -1 });
  }
  if (!H.men.length){ if (H.C) H.C.group.visible = false; return; }
  if (!H.C){ H.C = crowdOf(null, T.walk.most, { body: H.body, id: 'kesh1', clips: FOLK_CLIPS, cell: H.cell }); H.root.add(H.C.group); }
  const C = H.C; C.group.visible = true; C.step(dt);
  for (let k = H.men.length - 1; k >= 0; k--){
    const m = H.men[k]; if (m.slot < 0) for (m.slot = 0; H.men.some(o => o !== m && o.slot === m.slot); m.slot++);
    const to = m.way[m.i];
    if ((m.wait -= dt) <= 0 && to){
      const d = Math.hypot(to[0] - m.x, to[1] - m.z), v = Math.min(d, T.walk.pace * dt); if (d < 0.5) m.i++;
      else { m.x += (to[0] - m.x) / d * v; m.z += (to[1] - m.z) / d * v; m.went += v; m.ph += v / C.look.strides.walk; const w = Math.atan2(to[0] - m.x, to[1] - m.z) - m.yaw; m.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); }
    }
    const off = Math.hypot(m.x - me.x, m.z - me.z);
    if ((!to && m.wait < -3) || off > 48 || (m.went > T.walk.far && off > 14)){ C.hide(m.slot); H.men.splice(k, 1); continue; }   // (home, or out of sight)
    C.set(m.slot, m.x, groundAt(m.x, m.z, 1), m.z, m.yaw, m.wait > 0 || !to ? 'stand' : 'walk', m.ph);
  }
  C.flush();
}
