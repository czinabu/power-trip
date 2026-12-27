// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOEVER HAS TO DO WITH THAT ONE (data/returns.js gate-vault and gate-yard; the engine: game/returns.js): one of an objective's three
// consoles belongs to somebody you spared, or somebody you didn't.
//
//   cuffs   he is walked in with his wrists bound, and undoes it himself while you keep them off him
//   echo    what the stone kept of him stands in front of it, and it goes quiet when he does
//   post    the last of his guards have it, and it is yours when they are gone
//
// You can always do it yourself, first or instead.

import * as THREE from 'three';
import { enemies } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { groundAt } from '../../world/collision.js';
import { nearHero } from '../objectives.js';
import { castBody, stepBody, dropBody } from '../bodies.js';
import { reachFor } from '../shoulder.js';
import { motes, groundRing } from '../../fx/ink.js';
import { burst } from '../../fx/particles.js';
import { floater } from '../../fx/floaters.js';
import { S as SFX } from '../../audio/sfx.js';
import { inHand } from '../in-hand.js';
import { mate } from '../../allies/company.js';
import { damageEnemy } from '../../enemies/damage.js';
import { namedDress } from '../../data/named-looks.js';
import { commsSpeaker } from '../story.js';

const BAND = 0xffb04a, _p = new THREE.Vector3(), con = (A) => { const s = A.API.state(); return s && s.cons && s.cons[A.W.con]; };
const doneNow = (A, host) => { const c = host && A.on ? con(A) : null; return host ? (A.past || !!(c && c.done)) : !!A.isDone; };

/* ---------- in cuffs ---------- */
// where d m along the path is, and which way it goes there
function along(P, d){
  for (let i = 0; i < P.length - 1; i++){ const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az); if (d <= l || i === P.length - 2){ const t = clamp(d / l, 0, 1); return [ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az)]; } d -= l; }
}
const length = (P) => P.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
// his wrists held together in front of him in two bands of light, and out to the stone as he works (k: 0..1)
function wrists(F, k, t){
  if (!F.bands){
    const G3 = F.bands = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: BAND, toneMapped: false }); G3.userData.noBake = true;
    for (const q of [-1, 1]){ const m = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 6, 16), mat); m.position.x = 0.1 * q; G3.add(m); }
    G3.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.03), mat)); F.g.add(G3);
  }
  const y = 1.08 + 0.26 * k + Math.sin(t * 2.2) * 0.02 * k, z = 0.5 + 0.12 * k;
  for (const q of [-1, 1]) reachFor(F.g, q, F.g.localToWorld(_p.set(0.1 * q, y, z)), 1);
  F.bands.position.set(0, y, z - 0.1);
}
export const CUFFS = {
  begin(A){
    const W = A.W; A.len = length(W.path); A.d = 0; A.k = 0;
    const put = (who, o) => { const [x, z, yaw] = along(W.path, 0), F = castBody(who, x, z, yaw, o); if (F) F.g.userData.noBake = true; return F; };
    A.F = put(W.who, { empty: true }); if (A.F && A.F.g.userData.shield) A.F.g.userData.shield.visible = false;   // (whatever he fought with is not coming with him)
    A.B = mate(W.by) ? null : put(W.by);   // (he may be walking beside you already)
  },
  step(A, dt, host){
    const W = A.W, F = A.F; if (!F) return false; const at = A.d >= A.len - 0.01, hide = !!inHand();
    A.d = Math.min(A.len, A.d + W.pace * dt); const c = con(A), done = A.isDone = doneNow(A, host);
    const go = (B, d, side) => { if (!B) return; const g = B.g, [x, z, yaw] = along(W.path, clamp(d, 0, A.len)), tx = x + Math.cos(yaw) * side, tz = z - Math.sin(yaw) * side; g.visible = !hide; g.position.x = tx; g.position.z = tz; g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 7); };
    if (!at && A.past && host){ const h = nearHero(F.g.position.x, F.g.position.z).pos; if (Math.hypot(h.x - F.g.position.x, h.z - F.g.position.z) > 20) return false; }
    if (!at){ go(F, A.d, 0); go(A.B, A.d - W.gap, 0.55); for (const B of [F, A.B]) if (B){ B.walking = true; stepBody(B, dt, { talk: commsSpeaker() === B.name }); } wrists(F, 0, A.t); return; }
    // there: his hands to it, and the other one watching the room
    const s = A.stone || (c ? A.stone = { x: c.x, z: c.z, y: (c.def.y || 0) } : null), p = F.g.position, me = nearHero(p.x, p.z).pos, clear = !enemies.some(e => !e.dead && !e.converted && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < W.keep);
    if (host) A.hold = !clear; const work = !done && !A.hold && (host ? A.on : true); A.k += ((work ? 1 : 0) - A.k) * Math.min(1, dt * 4);
    F.walking = false; if (A.B) A.B.walking = false; const end = W.path.at(-1), to = s || { x: end[0] + Math.sin(along(W.path, A.len)[2]), z: end[1] + Math.cos(along(W.path, A.len)[2]), y: 0 };
    F.g.visible = !hide; stepBody(F, dt, { look: done ? me : { x: to.x, y: p.y, z: to.z }, talk: commsSpeaker() === W.who }); if (A.B){ A.B.g.visible = !hide; stepBody(A.B, dt, { look: done ? me : { x: p.x, y: p.y, z: p.z }, talk: commsSpeaker() === W.by }); }
    wrists(F, A.k, A.t);
    if (work && A.k > 0.6 && !hide){ if (Math.random() < dt * 16){ F.g.localToWorld(_p.set(0, 1.35, 0.8)); motes(V3(_p.x, _p.y - 0.4, _p.z), W.look, 1, 0.25, { h: 0.6 }); } if (Math.random() < dt * 9) motes(V3(to.x, (to.y || 0) + 0.3, to.z), W.look, 1, 0.6, { h: 1.6 }); }
    if (!host) return; if (A.past){ A.left = (A.left || 0) + dt; if (Math.hypot(me.x - p.x, me.z - p.z) > 20 || A.left > 40) return false; }   // (his part is done: he is led off once nobody is by him)
    if (work && c){ if (!A.began){ A.began = true; A.say(W.work); } const o = A.API.objective(); c.prog = Math.min(o.time, c.prog + dt * o.time / W.secs); }
    if (done && !A.fin){ A.fin = true; if (A.began) A.close(); }
  },
  snap: (A) => [Math.round(A.d * 10) / 10, A.isDone ? 1 : 0, A.hold ? 1 : 0, A.stone ? A.stone.x : null, A.stone ? A.stone.z : null, A.stone ? A.stone.y : 0],
  sync(A, [d, done, hold, x, z, y]){ if (Math.abs(A.d - d) > 1.5) A.d = d; A.isDone = !!done; A.hold = !!hold; if (x != null) A.stone = { x, z, y }; },
  end(A){ for (const B of [A.F, A.B]) if (B){ for (const q of [-1, 1]) reachFor(B.g, q, null, 0); dropBody(B); } },
};

/* ---------- or what is left of him ---------- */
// a body with nothing in it: you see the room through him
function ghostly(e){ if (!e || e.ghostly) return; e.ghostly = true; e.group.traverse(m => { if (!m.isMesh || !m.material) return; const thin = (q) => { const c = q.clone(); c.transparent = true; c.opacity = Math.min(c.opacity, 1) * 0.62; return c; }; m.material = Array.isArray(m.material) ? m.material.map(thin) : thin(m.material); m.castShadow = false; }); }
export const ECHO = {
  call: false,
  step(A, dt, host){
    const W = A.W, [x, z] = W.at;
    if (!host){ const e = A.nid && enemies.find(q => q.nid === A.nid); if (e){ ghostly(e); wisp(e, dt); } return; }
    if (!A.e){
      if (doneNow(A, true)) return false; const h = nearHero(x, z).pos; if (Math.hypot(h.x - x, h.z - z) > W.near && A.t < 24) return;
      const e = A.e = A.API.named({ ...W.foe, at: W.at }, W.at); if (!e) return false; A.nid = e.nid; A.say(W.call, { front: true }); const y = e.group.position.y = groundAt(x, z, 4);
      ghostly(e); burst(V3(x, y + 1, z), W.foe.tint, 26, 7, 5, 1); groundRing(V3(x, y + 0.1, z), W.foe.tint, 5, 0.6, 0.9); return;
    }
    const e = A.e, c = con(A);
    if (e.dead || !enemies.includes(e)){ if (c && !c.done && A.on){ c.prog = A.API.objective().time; quiet(c, W.foe.tint); } A.close(); return false; }
    wisp(e, dt); if (doneNow(A, true)) damageEnemy(e, 99999, V3(0, 0, 1), 2, false, true);   // (the stone has let go of him)
  },
  snap: (A) => A.nid || 0,
  sync(A, n){ A.nid = n; },
};
function wisp(e, dt){ if (Math.random() < dt * 12){ const p = e.group.position; motes(V3(p.x, p.y + 0.2, p.z), 0xb46bff, 1, 0.5, { h: 2 }); } }
function quiet(c, color){ const y = (c.def.y || 0) + 1.2; burst(V3(c.x, y, c.z), color, 20, 6, 4, 0.9); SFX.reward && SFX.reward(1); }

/* ---------- or who he left behind ---------- */
export const POST = {
  begin(A, host){
    if (!host) return; const W = A.W, [x, z] = W.at;
    A.men = W.as.map((t, k) => { const a = k / W.as.length * Math.PI * 2 + 0.6, e = A.API.spawn(t, x + Math.sin(a) * 3, z + Math.cos(a) * 3, { named: true, dress: namedDress(W.name) }); if (e){ e.callName = W.name; } return e; }).filter(Boolean);
  },
  step(A, dt, host){
    if (!host) return; const c = con(A); if (A.past || doneNow(A, true)) return false;
    if (A.men.every(e => e.dead || !enemies.includes(e))){ if (c && !c.done){ c.prog = A.API.objective().time; quiet(c, 0xffa040); floater(V3(c.x, (c.def.y || 0) + 2.4, c.z), 'THEIRS NO MORE', '#ffd27a'); } A.close(); return false; }
  },
};
