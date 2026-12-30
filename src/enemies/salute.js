// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A DUELLIST'S FLOURISH: an Inquisitor, a form master or a boss lights its blade the way its form does (data/salutes.js, the hero's
// own, put on its body by enemies/form-poses.js), on the way into its ready stance:
//   · in its entrance, as it draws (game/duel-draw.js)
//   · in a fight, answering yours: light your blade with a flourish and the nearest duellist squared up to you, out of reach, gives
//     you its own back. It stands its ground for that second; a blow, a guard, a step or you closing in ends it on that frame
// e.salute ({ S, t, form, ... }) is its clock, run by enemies/foestance.js updateStance, on the host and on a guest's puppet alike.
// Looks only, but for the standing still (enemies/ai.js). Settings · IGNITE FLOURISH · SHORT has none of it.

import * as THREE from 'three';
import { G, enemies } from '../state.js';
import { SALUTE, SALUTES, FOE_SALUTE } from '../data/salutes.js';
import { saluteShape } from '../player/anim/salute.js';
import { readyGuard, onFoe } from './form-poses.js';
import { S as SFX } from '../audio/sfx.js';
import { players } from '../player/players.js';
import { net, on, send } from '../net/session.js';

const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Quaternion();
const _i = new THREE.Matrix4(), _up = new THREE.Vector3(), _q = new THREE.Quaternion();
const smooth = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// which of its form's a duellist has: always the same for a name
const own = (name, n) => { const w = FOE_SALUTE.whose[name]; if (w < n) return w; let h = 7; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % n; };
export const hasSalute = form => G.igniteShow && !!SALUTES[form] && !!readyGuard(form);
/* it begins. e: a foe, or a scene's stand-in · lit: its blade is out already */
export function startFoeSalute(e, form, name, lit = false){
  const all = SALUTES[form], u = e.group.userData, h = e.hold;
  if (!all || !u.saber || !u.offArm) return null;
  const v = own(name, all.length), chest = u.offHome || u.offArm.parent;
  chest.updateWorldMatrix(true, false); _i.copy(chest.matrixWorld).invert();
  const way = n => { n.updateWorldMatrix(true, false); return DOWN.clone().transformDirection(n.matrixWorld).transformDirection(_i); };
  const held = h && h.k > 0.02 && h.own;   // (in its stance already: where that has the blade, which is off again at this point of the frame)
  const from = held ? h.blade.clone() : way(u.saber), fromO = held && h.offBlade.lengthSq() ? h.offBlade.clone() : u.offSaber && u.offSaber.visible ? way(u.offSaber) : from.clone();
  const was = held ? { hand: h.hand.clone(), pole: h.pole.clone(), off: h.off.clone(), offPole: h.offPole.clone(), twist: h.twist, lean: h.lean } : null;   // (from a stance: the arms set off from there)
  return e.salute = { S: all[v], v, form, t: 0, lit, from, fromO, was, m: {}, air: 0, out: {} };
}
// its pose this frame, or null once it is over (or cut off: `stop`)
export function salutePose(e, u, dt, stop){
  const L = e.salute, S = L.S;
  if (e.hp < L.hp) stop = true;   // (hurt)
  if ((L.wait = (L.wait || 0) - dt) > 0){ if (stop || !stands(e)) e.salute = null; return null; }
  if (L.ask){ const w = L; e.salute = null; if (!startFoeSalute(e, w.form, w.name, true)) return null; e.salute.play = true; e.salute.hp = w.hp; return salutePose(e, u, dt, stop); }   // (its turn to answer: from however it stands now)
  L.t += dt * (L.m.on && L.m.on.rate || 1);
  if (stop || L.t >= S.dur || L.form !== (e.ff || L.form) || (L.play && !stands(e))){ e.salute = null; return null; }
  if (S.air && L.t >= S.air[L.air]){ L.air++; SFX.swing(L.form, e.group.position); }
  const chest = u.offHome || u.offArm.parent, G0 = readyGuard(L.form); _up.copy(UP).transformDirection(_i.copy(chest.matrixWorld).invert());
  const k = smooth(L.t / SALUTE.settle), P = onFoe(L.form, saluteShape(S, L.t, G0, L.m, L.from, L.fromO, _up, L.lit), smooth(L.t / S.dur), L.out);
  if (k < 1){   // (however its hilt hung or was held, turned over into where the flourish has got to)
    const turn = (key, dir, from) => { const q = L[key] || (L[key] = new THREE.Quaternion().setFromUnitVectors(dir, from)); dir.applyQuaternion(_q.copy(ONE).slerp(q, 1 - k)).normalize(); };
    turn('q', P.blade, L.from); if (P.offBlade) turn('qo', P.offBlade, L.fromO);
    const w = L.was; if (w){ P.hand.lerp(w.hand, 1 - k); P.pole.lerp(w.pole, 1 - k).normalize(); P.off.lerp(w.off, 1 - k); P.offPole.lerp(w.offPole, 1 - k).normalize(); P.twist += (w.twist - P.twist) * (1 - k); P.lean += (w.lean - P.lean) * (1 - k); }
  }
  return P;
}

/* ANSWERING YOURS */
// nothing else to do but stand there: in its stance, on its feet, and nobody near it
function stands(e){
  return e.state === 'chase' && !e.dead && !e.converted && !e.disarm && !e.winded && !(e.dodgeT > 0) && !(e.stunT > 0) && !(e.flinch > 0) && !(e.skipT > 0) && (e.net || nearestHero(e) > FOE_SALUTE.stop);
}
const nearestHero = e => { let d = 99; for (const { pos: p, here } of players) if (here && p) d = Math.min(d, Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z)); return d; };
// a foe in the middle of one stands its ground (enemies/ai.js)
export const saluting = e => !!(e.salute && (e.salute.play || e.salute.ask));

// a hero at `p` has begun theirs: the nearest duellist who can, does
export function answerSalute(p){
  if (net.role === 'guest'){ send({ t: 'sal', x: +p.x.toFixed(1), z: +p.z.toFixed(1) }); return; }
  let best = null, bd = FOE_SALUTE.far;
  for (const e of enemies){
    const u = e.group.userData, d = Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z);
    if (d >= bd || d < FOE_SALUTE.near || !e.dp || !e.dp.lock || !e.ff || !hasSalute(e.ff) || !u.saber || !u.saber.visible || e.allyTgt || e.dummy || e.aiHold || e.way || e.wayBusy || e.salute || G.gt - (e.salutedAt ?? -999) < FOE_SALUTE.again || !stands(e)) continue;
    best = e; bd = d;
  }
  if (!best) return;
  ask(best); if (net.role === 'host') send({ t: 'fsal', n: best.nid });
}
function ask(e){ e.salutedAt = G.gt; e.salute = { ask: true, form: e.ff, name: e.fin || e.look ? 'boss' : e.callName || e.nid || '', wait: FOE_SALUTE.wait, t: 0, hp: e.hp }; }
on('sal', m => { if (net.role === 'host' && G.mode === 'play') answerSalute({ x: +m.x || 0, z: +m.z || 0 }); });
on('fsal', m => { const e = net.role === 'guest' && enemies.find(o => o.net && o.nid === m.n); if (e && e.ff && hasSalute(e.ff)) ask(e); });
