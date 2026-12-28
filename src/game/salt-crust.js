// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE LAST TRAIL (a quest's `spring` step: game/zone-quests.js, data/zone-orvane.js). The pirates' whole fleet comes down the trail you laid
   (game/salt-trail.js laidPath), nose to tail, by the very way you took. At the edge of the thin salt they stop and look. Ride out on it and they
   come after you, and each goes through where the crust is thinnest. Wait too long at the edge yourself, and they lose patience.
     Their guns can be shot off the deck, but the wheelmen hang on: no skiff is lost any other way than down.
   Two players: the host flies them and says which have gone (the quest's own `got`); each screen breaks its own salt. The holes stay for good in
   the profile of whoever did it, and in a party they are the host's. */

import { G, shared } from '../state.js';
import { CRUST, onThinSalt } from '../data/zone-orvane.js';
import { WARSKIFF } from '../data/raiders.js';
import { sendSkiff, skiffsUp, loseSkiff } from '../speeder/war-skiff.js';
import { layThinSalt, dropThinSalt, breakPit, holeAt, pitsOpen, updateThinSalt } from '../world/zones/thin-salt.js';
import { laidPath } from './salt-trail.js';
import { playerPos } from '../player/helpers.js';
import { D, riding } from '../speeder/state.js';
import { burst } from '../fx/particles.js';
import { groundRing } from '../fx/ink.js';
import { showBanner } from '../ui/banners.js';
import { S, sfx } from '../audio/sfx.js';
import { V3, clamp } from '../utils.js';

const F = WARSKIFF.fleet, C = { on: false, step: null, fleet: [], path: [], n: 0, creak: 0, lured: false, t: 0 };
export function startCrust(key, broken){ C.on = key === 'orvane'; C.step = null; C.fleet = []; if (C.on) layThinSalt(broken ? CRUST.pits.map((_, k) => k) : []); else dropThinSalt(); }

/* a guest's salt is the host's: the same holes, or none */
export const crustHoles = () => C.on ? pitsOpen() : null;
export function crustAs(list){ if (!C.on || !Array.isArray(list)) return; const have = pitsOpen(); if (have.length === list.length && list.every(k => have.includes(k))) return; if (have.some(k => !list.includes(k))) layThinSalt(list); else for (const k of list) breakPit(k, true); }
/* the fleet, n of them (the host, or a solo hero). They come from as far back as the trail goes */
export function startSpring(s, n, host){
  if (C.step === s) return; Object.assign(C, { step: s, n, fleet: [], lured: false, t: 0 }); if (!host) return;
  let P = laidPath(); if (P.length < 8) P = [[22, 118], [70, 170], [140, 230], [180, 280]]; C.path = P;
  const [x, z] = P[0], [bx, bz] = P[Math.min(4, P.length - 1)], l = Math.hypot(bx - x, bz - z) || 1, ux = (bx - x) / l, uz = (bz - z) / l;
  const was = G.waveTotal; G.waveTotal = 2;   // (as tough as any out on the flats)
  for (let k = 0; k < n; k++){ const back = 6 + k * F.gap, e = sendSkiff(x - ux * back, z - uz * back, Math.atan2(ux, uz), { route: (W, hp, dt) => route(W, hp, k), men: 3 }); C.fleet.push({ W: e[0].raid.deck, k, i: 0, gone: false }); }
  G.waveTotal = was; G.shake = Math.max(G.shake, 0.3); S.boom(V3(x, 1, z), 0.7);
}
export function stopSpring(){ C.step = null; for (const f of C.fleet) if (!f.gone && !f.W.gone && f.W.home === shared.arenaGroup) loseSkiff(f.W); C.fleet = []; }
// where one of them makes for, and how fast
function route(W, hp, k){
  const f = C.fleet[k]; if (!f) return [W.x, W.z, 1]; const P = C.path, end = P.length - 1;
  while (f.i < end && Math.hypot(P[f.i][0] - W.x, P[f.i][1] - W.z) < 7) f.i++;
  if (f.i < end && !onThinSalt(W.x, W.z, 9)){   // down the trail, a length behind the one in front
    const o = C.fleet[k - 1], near = o && !o.gone && Math.hypot(o.W.x - W.x, o.W.z - W.z) < F.gap; return [P[f.i][0], P[f.i][1], near ? F.v * 0.55 : F.v]; }
  f.there = true; f.i = end;
  if (C.lured && C.t > k * 1.6){ const [x, z] = CRUST.pits[k]; return [x, z, F.chase]; }
  // at the edge, side by side, turning to look
  const a = Math.atan2(P[end][1] - CRUST.z, P[end][0] - CRUST.x) + (k - (C.n - 1) / 2) * 0.4, x = CRUST.x + Math.cos(a) * (CRUST.a + 13), z = CRUST.z + Math.sin(a) * (CRUST.b + 13), d = Math.hypot(x - W.x, z - W.z); return [x, z, clamp(d * 1.4, 0.6, F.v)];
}
/* once a frame, on the screen that keeps the quest. H: every hero. got: which have gone, added to here. True: all of them */
export function updateSpring(dt, H, got){
  if (!C.fleet.length) return false;
  if (!C.lured){ if (C.fleet[0].there && (C.t += dt) > 1 && (H.some(h => onThinSalt(h.x, h.z)) || C.t > F.wait * 4)){ C.lured = true; C.t = 0; } } else C.t += dt;
  for (const f of C.fleet){
    if (f.gone) continue; const W = f.W, [x, z] = CRUST.pits[f.k];
    if (W.gone || Math.hypot(W.x - x, W.z - z) < 4.5 || C.lured && C.t > 16 + f.k * 2){ f.gone = true; if (!got.includes(f.k)) got.push(f.k); crustGoes(f.k); return true; }
  }
  return false;
}
export const springDone = () => C.fleet.length > 0 && C.fleet.every(f => f.gone);
export const springLeft = () => C.n - pitsOpen().filter(k => k < C.n).length;
export const springCome = () => skiffsUp().some(W => onThinSalt(W.x, W.z, 26));
/* one of them goes through, on this screen */
export function crustGoes(k){
  if (!breakPit(k)) return; const [x, z] = CRUST.pits[k], at = V3(x, 0.5, z), q = playerPos(), d = Math.hypot(q.x - x, q.z - z);
  const W = skiffsUp().filter(W => W.route || W.net).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (W && Math.hypot(W.x - x, W.z - z) < 30) loseSkiff(W, true);
  groundRing(at, 0xb4604a, 24, 0.9, 0.8); S.boom(at, 1.4); G.shake = Math.max(G.shake, clamp(1.1 - d * 0.012, 0.2, 1)); if (d < 60){ G.slowmo = 0.45; G.slowmoT = Math.max(G.slowmoT || 0, 0.7); }
}
// and all that is left of it, once they are gone
export function crustEnd(){ CRUST.pits.forEach((_, k) => crustGoes(k)); }

/* once a frame, on every screen */
export function updateCrust(dt){
  if (!C.on) return; updateThinSalt(dt); const p = playerPos(), V = D.free, on = riding() && V, v = on ? Math.hypot(V.vx, V.vz) : 0;
  // it talks under a speeder
  if (v > 8 && V.y < 0.4 && onThinSalt(p.x, p.z) && (C.creak -= dt * v) <= 0){ C.creak = 9 + Math.random() * 9; sfx(150 + Math.random() * 160, 0.09, 'square', 0.02, 60); S.pin(V3(p.x, 0, p.z)); burst(V3(p.x - V.vx * 0.05, 0.15, p.z - V.vz * 0.05), 0xc87a66, 5, 3, 2, 0.8); }
  // nobody stands over a hole: whoever comes down on one is put out at its rim
  const k = holeAt(p.x, p.z); if (k == null || p.y > 1.6 || G.cutscene) return;
  const [x, z, r] = CRUST.pits[k], dx = p.x - x || 0.01, dz = p.z - z, d = Math.hypot(dx, dz), to = Math.min(r + 1.5, d + dt * 14); p.x = x + dx / d * to; p.z = z + dz / d * to; if (on){ V.x = p.x; V.z = p.z; }
}
