// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SQUAD POSITIONS, THE SQUAD'S SIDE: what a squadmate does once the ARC trooper has sent him to one (data/routes.js POST has
// the numbers, world/routes.js puts them on a map, game/routes/posts.js is the trooper's end of it: the blue figures and the
// tap that sends a man). He runs there, up a mast on a line if that's where it is, and goes down on one knee; behind
// something low he's up to shoot and down again.
//
// What it's worth: there he's hit half as hard and reaches further, and each kind has a thing of its own. OVERWATCH sees
// over what they hide behind, and hits harder. The GUN LINE's fire pins whoever it lands on. A big foe shot from the FLANK
// turns on him, so its back is the hero's (allies/squad.js updateFocus). And two of them make a CROSSFIRE: a foe both can
// shoot takes more from everyone (enemies/damage.js). He stays till he's told otherwise, or whoever sent him has moved on
// and there's nobody left there to shoot at.
//
// The host's browser runs all this, from allies/squad.js; a guest's puppets are posed from what it is sent (wire, unwire).

import * as THREE from 'three';
import { G, enemies, shared } from '../state.js';
import { V3, clamp, dampAngle } from '../utils.js';
import { POST, LINE } from '../data/routes.js';
import { sweepSolids, segBlockedTall } from '../world/collision.js';
import { toon } from '../world/ink.js';
import { scene } from '../engine/renderer.js';
import { puff } from '../fx/ink.js';
import { S } from '../audio/sfx.js';
import { event } from '../audio/events.js';

const EDGE = LINE.half + 0.45, UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const standing = (a) => a.state !== 'down';

export const aimed = { post: null, man: null };   // the position under this trooper's crosshair, and who would go (game/routes/posts.js sets it; allies/squad.js squadOrder)
export const posts = () => shared.routes ? shared.routes.posts : [];
// the position he's been sent to, and whether he is on it (one of the squad, or a guest's puppet of one)
export const postOf = (a) => a.net ? posts()[a.netPost] || null : a.ord.kind === 'post' ? a.ord.p : null;
export const onPost = (a) => standing(a) && (a.net ? !!a.netOn : !!a.on && a.ord.kind === 'post');
export const postName = (a) => { const p = postOf(a); return p ? POST.kinds[p.kind].name : ''; };

/* who goes: a gunner on his feet, nothing better to do, the likeliest for this kind of place and the nearest */
export function bestFor(p, list){
  const who = POST.kinds[p.kind].who;
  let best = null, bs = 1e9;
  for (const a of list){
    if (!standing(a) || a.role.melee || a.role.noFire || a.turnT > G.gt || a.dazeT > G.gt || (a.ord.kind === 'hold' && a.ord.back)) continue;
    if (p.kind === 'high' && (a.hb || a.def.hero)) continue;   // (one in the hero's own body has no pose for the line: allies/hero-ally.js)
    const k = who.indexOf((a.spec || a.def).role), at = postOf(a);
    const busy = at ? (at.stop === p.stop ? 60 : 30) : (a.net ? a.netKind : a.ord.kind) === 'revive' ? 90 : 0;
    const s = (k < 0 ? 2 : k) * 7 + flat(a.group.position, p) * 0.35 + busy;
    if (s < bs){ bs = s; best = a; }
  }
  return best;
}
export function station(a, p, partner){
  a.ord = { kind: 'post', p, partner }; a.prevOrd = null; a.fire = a.eng = null; a.flank = 0; a.on = false; a.idleT = 0;
}
// his order goes: everything of a position with it (a new map, a squad put back round the hero)
export function unstation(a){ a.up = null; a.on = false; a.rise = a.kneelOne = a.legsOff = a.raise = 0; line(a, false); }

/* ---------- getting there ---------- */
const mastAt = (q, r = 2.6) => shared.routes ? shared.routes.masts.find(m => flat(m, q) < r) || null : null;
// the side of a mast facing q
const sideOf = (m, q) => { const dx = q.x - m.x, dz = q.z - m.z; return Math.abs(dx) >= Math.abs(dz) ? { x: Math.sign(dx) || 1, z: 0 } : { x: 0, z: Math.sign(dz) }; };
// where he's making for (allies/squad.js wantSpot): his place, or the foot of its mast on the side he comes from
export function stationSpot(a){
  const o = a.ord, p = o.p, m = p.kind === 'high' && shared.routes.masts[p.mast];
  if (!m) return { x: p.x, z: p.z, r: 0.4, chase: true, run: POST.run };
  if (!o.u) o.u = sideOf(m, a.group.position);
  return { x: m.x + o.u.x * POST.foot, z: m.z + o.u.z * POST.foot, r: 0.4, chase: true, run: POST.run };
}
/* what a position does with him this frame: 'line' (on a line up or down a mast: nothing else moves or poses him) · 'set' (he's
   there, and stays put) · null (his own feet). gone: he's wanted elsewhere (a hero is down) · to: where that is, or the hero */
export function stationStep(a, dt, gone, to){
  const o = a.ord, p = o.kind === 'post' && !gone ? o.p : null, q = a.group.position;
  if (a.up) return onMast(a, dt, p, to);
  if (!p){ a.on = false; return null; }
  if (p.kind === 'high'){
    const w = stationSpot(a), m = shared.routes.masts[p.mast];
    a.on = false;
    if (Math.hypot(q.x - w.x, q.z - w.z) > 0.5 || a.kneelOne > 0.2) return null;
    a.up = { k: 'up', t: 0, m, u: o.u, p, x: q.x, y: q.y, z: q.z };
    event('hook', V3(m.x + o.u.x * LINE.half, m.h, m.z + o.u.z * LINE.half), { k: 0.55 });
    return onMast(a, 0, p, to);
  }
  const d = flat(q, p);
  a.on = d < (a.on ? 1 : 0.32);
  return a.on && flat(q, to) > 1 ? 'set' : null;   // (he makes room for a hero who walks over him)
}
function onMast(a, dt, p, to){
  const U = a.up, m = U.m, q = a.group.position, turn = (yaw) => { a.group.rotation.y = dampAngle(a.group.rotation.y, yaw, 12, dt); };
  U.t += dt; a.on = false;
  if (U.k === 'on'){
    if (p && p.mast === m.i){ q.set(p.x, m.h, p.z); a.on = true; return 'set'; }
    Object.assign(U, { k: 'down', t: 0, u: sideOf(m, to), x: q.x, y: q.y, z: q.z });
    event('hook', V3(q.x, q.y, q.z), { k: 0.4 });
  }
  const ex = m.x + U.u.x * EDGE, ez = m.z + U.u.z * EDGE;
  if (U.k === 'up'){   // up past the deck's edge, then in over it
    const k = U.t / POST.up, out = smooth(k / 0.15), rise = smooth((k - 0.08) / 0.76), inn = smooth((k - 0.8) / 0.2);
    q.set(mix(mix(U.x, ex, out), U.p.x, inn), mix(U.y, m.h + 0.35, rise) - 0.35 * inn, mix(mix(U.z, ez, out), U.p.z, inn));
    a.raise = k < 0.8 ? 1 : 0;
    turn(k < 0.8 ? Math.atan2(-U.u.x, -U.u.z) : U.p.face);   // (facing the mast, then the fight)
    line(a, k < 0.86);
    if (k >= 1){ U.k = 'on'; step(q); }
    return 'line';
  }
  const k = U.t / POST.down, out = smooth(k / 0.3), fall = clamp((k - 0.18) / 0.82, 0, 1);   // off the edge, and down the line
  q.set(mix(U.x, ex, out), mix(U.y + 0.2 * Math.sin(Math.PI * Math.min(1, k / 0.36)), 0, fall ** 1.6), mix(U.z, ez, out));
  a.raise = k > 0.15 && k < 0.92 ? 1 : 0;
  turn(Math.atan2(-U.u.x, -U.u.z));
  line(a, k > 0.2 && k < 1);
  if (k >= 1){ a.up = null; a.raise = 0; q.y = 0; step(q); return null; }
  return 'line';
}
const step = (q) => { S.land(0.25, { x: q.x, y: q.y, z: q.z }); puff(V3(q.x, q.y + 0.12, q.z), 0xb8a88e, 0.6, 0.3); };
// hit too often up there: he goes off the edge of it, and down where he can be got to
export function fallOff(a, dt){
  const U = a.up, q = a.group.position; if (!U) return;
  if (U.k !== 'fall'){ Object.assign(U, { k: 'fall', t: 0, u: U.k === 'on' ? { x: Math.sin(U.p.face), z: Math.cos(U.p.face) } : U.u, x: q.x, y: q.y, z: q.z }); a.on = false; a.rise = a.raise = a.kneelOne = 0; line(a, false); }
  U.t += dt;
  const out = Math.min(1, U.t / 0.5), n = Math.max(Math.abs(U.u.x), Math.abs(U.u.z));
  q.set(mix(U.x, U.m.x + U.u.x / n * (EDGE + 0.3), out), Math.max(0, U.y - 12 * U.t * U.t), mix(U.z, U.m.z + U.u.z / n * (EDGE + 0.3), out));
  if (q.y > 0) return;
  a.up = null; S.land(0.8, { x: q.x, y: 0, z: q.z }); puff(V3(q.x, 0.2, q.z), 0xb8a88e, 1, 0.45);
}
// his line, from his hands to the edge of the deck over him
let geo = null;
function line(a, on){
  if (!on){ if (a.line){ scene.remove(a.line); a.line = null; } return; }
  const q = a.group.position, m = mastAt(q); if (!m) return line(a, false);
  if (!a.line){
    geo = geo || new THREE.CylinderGeometry(0.03, 0.03, 1, 5);
    a.line = new THREE.Mesh(geo, toon(0x23262b)); a.line.userData.passThrough = a.line.userData.noBake = true; a.line.castShadow = false; scene.add(a.line);
  }
  const u = sideOf(m, q), sc = a.t.scale || 1;
  A.set(q.x - u.x * 0.26, q.y + 2.1 * sc, q.z - u.z * 0.26); B.set(m.x + u.x * LINE.half, m.h + 0.03, m.z + u.z * LINE.half).sub(A);
  const l = B.length();
  a.line.visible = l > 0.1 && B.y > -0.4;
  a.line.position.copy(A).addScaledVector(B, 0.5); a.line.quaternion.setFromUnitVectors(UP, B.divideScalar(l || 1)); a.line.scale.set(1, l, 1);
}

/* ---------- on it ---------- */
export const reachOf = (a) => a.role.range * (a.on ? POST.reach : 1);
const KNEE = 1, STOOD = 1.4;   // where his rifle is, over his feet
// has he a shot at q (a foe's feet)? Off a deck, over whatever is in between; on the floor, over what's low enough
export function sees(a, q){
  const p = a.group.position;
  return a.up ? !sweepSolids(p.x, p.y + KNEE, p.z, q.x, q.y + 1.25, q.z, 0.05) : !segBlockedTall(p.x, p.z, q.x, q.z, a.ord.p.low ? STOOD - 0.05 : KNEE - 0.05);
}
// behind something low he comes up for each shot at e, and goes down again after
export function riseTo(a, e, dt){
  if (!(a.on && a.ord.p && a.ord.p.low)){ a.rise = 0; return; }
  a.rise = e && (a.fireT < 0.3 || a.burstLeft > 0) ? 0.42 : Math.max(0, (a.rise || 0) - dt);
}
/* his legs: 'off' (down on one knee, or getting up off it: enemies/gait.js kneelOne) while a position has them, else null */
export function stationLegs(a, dt){
  const want = onPost(a) && !(a.rise > 0) && !a.hb, k = a.kneelOne || 0;
  if (!want && !k && !(a.legsOff > 0)) return null;
  a.kneelOne = want ? Math.min(1, k + dt * 5) : Math.max(0, k - dt * 6);
  a.legsOff = a.kneelOne > 0 ? 0.16 : a.legsOff - dt;
  return a.legsOff > 0 ? 'off' : null;
}
// is he done there? lead: whoever sent him
export function stationDone(a, dt, lead){
  const p = a.ord.p;
  if (!posts().includes(p)) return true;   // (another map)
  if (a.on || a.up) a.ord.t = 0;
  else if ((a.ord.t = (a.ord.t || 0) + dt) > POST.give) return true;   // (no way there)
  const far = flat(lead, p);
  if (far < POST.leave){ a.idleT = 0; return false; }
  const R = reachOf(a);
  a.idleT = enemies.some(e => !e.dead && !e.t.beast && !e.converted && flat(e.group.position, p) < R) ? 0 : (a.idleT || 0) + dt;
  return a.idleT > POST.quiet || far > POST.leave * 2;
}
/* THE CROSSFIRE: whoever two of them can both shoot (e.crossT, enemies/damage.js) */
let crossAt = 0;
export function updateStations(list){
  if (G.gt < crossAt && crossAt - G.gt < 1) return;
  crossAt = G.gt + 0.2;
  const on = list.filter(a => !a.net && onPost(a));
  if (on.length < 2) return;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn') continue;
    let n = 0;
    for (const a of on) if (flat(a.group.position, e.group.position) < reachOf(a) && sees(a, e.group.position) && ++n > 1) break;
    if (n > 1) e.crossT = G.gt + 0.35;
  }
}

/* ---------- co-op: what a guest's puppet needs of it, in one number (allies/squad.js squadSnap, syncNetSquad) ---------- */
export const wire = (a) => { const p = postOf(a); return (p ? p.i + 1 : 0) + (a.on ? 32 : 0) + (a.rise > 0 ? 64 : 0) + (a.line ? 128 : 0); };
export function unwire(a, n = 0){ a.netPost = (n & 31) - 1; a.netOn = !!(n & 32); a.rise = n & 64 ? 1 : 0; a.netLine = !!(n & 128); a.raise = a.netLine ? 1 : 0; }
export const puppetLine = (a) => line(a, a.netLine);
