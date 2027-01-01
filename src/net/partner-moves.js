// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A PARTNER'S STEPS, DASHES, FLIPS AND LANDINGS, seen from here: the dust their boots throw up, the air they press out of the way. Their
   browser says what they did and where (fx/dash-fx.js notes it as it draws yours), with every pose for a quarter of a second, so one lost
   message loses nothing; each thing carries a count, and is drawn once. Looks only: nothing here knows about damage or safety. */

import * as THREE from 'three';
import { SAID, theirFx, theirAir } from '../fx/dash-fx.js';

const SAY = 250, SLIDES = 90;   // ms: how long each thing is told again, and how long after its last puff a boot still counts as sliding
const DASH = 0.44, FLIP = 0.72;   // s the air streams past them

// what goes out with the pose (net/partner-fx.js fxOut)
export function movesOut(o){
  const now = performance.now(), L = SAID.list.filter(e => now - e.at < SAY);
  if (L.length) o.mv = L.map(e => e.m);
  if (now - SAID.slid < SLIDES) o.sk = 1;
}

/* every frame: `live` what they last said (or null), `g` where their puppet stands, `mate` the puppet, `vel` how they go */
const _low = new THREE.Vector3(), _a = new THREE.Vector3();
export function stepMoves(st, dt, live, g, mate, vel){
  const M = st.moves || (st.moves = { seen: 0, fl: null, slid: { slid: 0 }, who: { y: 0, color: 0xffffff, gunner: false } }), mv = live && Array.isArray(live.mv) ? live.mv : null;
  if (mv && mv.length && mv[mv.length - 1][0] < M.seen - 8) M.seen = 0;   // (their page opened again: it counts from the start)
  if (!live || !vel || !(dt > 0)){ M.fl = null; return; }
  const blade = mate && mate.blade; M.who.gunner = !blade; M.who.color = blade ? blade.glow.material.color.getHex() : 0xffffff;
  if (mv) for (const m of mv){
    if (!(m[0] > M.seen) || !m.every((x, i) => i === 1 || Number.isFinite(x))) continue;
    M.seen = m[0]; if (Math.hypot(m[2] - g.position.x, m[4] - g.position.z) > 12) continue;   // (not where they are: a door, a jump between places)
    if (m[1] === 'a' || m[1] === 'p' && m[7] > 0) M.fl = { far: m[1] === 'a' || m[7] === 1, evade: m[7] === 2, t: 0, dur: m[7] === 2 ? FLIP : DASH };
    theirFx(M.who, m, vel);
  }
  if (M.fl && (M.fl.t += dt) >= M.fl.dur) M.fl = null;
  let slid = null;
  if (live.sk && mate && mate.rig){ slid = _low.setFromMatrixPosition(mate.rig.legL.ank.matrixWorld); _a.setFromMatrixPosition(mate.rig.legR.ank.matrixWorld); if (_a.y < slid.y) slid.copy(_a); slid.y = g.position.y; }
  if (M.fl || slid) theirAir(M.who, M.slid, dt, M.fl, g.position, slid, vel);
}
