// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BATTALION GROWS (data/battalion-grows.js has the words and the places): two things that happen in the middle of a mission's own
// objectives, in the Jedi's story only.
//
//   THE PENS   the east block's door opens on clones as well as children. They walk out with empty hands; once there is a rifle for
//              two of them those two are your squad, and the rest go down the line of children as it runs for the ship, a hand each
//   JAKKU      a crate in the Republic cruiser, there to be opened on F. Left shut, the crew have it open by the time you leave
//
// Co-op: the host's. Where each of them stands is told ('grows', game/story-wire.js); every screen walks its own men beside the line it draws.

import * as THREE from 'three';
import { G, solids } from '../state.js';
import { clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { kitCrate, loneHelmet } from '../world/find-props.js';
import { toon } from '../world/ink.js';
import { makeFlag, updateFrontProps } from '../fx/front-props.js';
import { S as SFX } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { storyHero } from '../data/campaign.js';
import { BLOCK as B, FREED, CRATE as C, PAINTS, LINES } from '../data/battalion-grows.js';
import { joins } from '../allies/kit.js';
import { mate, bringMate } from '../allies/company.js';
import { noteGuests } from '../allies/squad.js';
import { castBody, stepBody, dropBody, unarm } from './bodies.js';
import { reachFor } from './shoulder.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, commsBusy } from './story.js';
import { storyWords } from './choices.js';
import { missionState, missionLine } from './mission.js';
import { tell, onTold, follows } from './story-wire.js';

const ID = 'grows', CALL = 'oldcrate';
// block: 0 shut · 1 they are out, and nobody has a rifle · 2 two of them are your squad. crate: 0 not seen · 1 there · 2 open
const FRESH = () => ({ id: '', i: -1, s: null, block: 0, t: 0, men: null, asked: 0, crate: 0, ct: 0, at: null, box: null, tellT: 0 });
const R = FRESH(), _p = new THREE.Vector3();
export const growsState = () => R;
const tale = () => G.mode === 'play' && G.mission && G.chapter >= 0 && storyHero() === 'jedi';
const say = (L, o) => comms(L.map(([who, s]) => ({ who, say: s })), { brisk: true, next: true, ...o });   // (ahead of any line a fight is still holding back: story.js)

export function clearGrows(){ dropMen(); dropCrate(); Object.assign(R, FRESH()); }
function dropMen(){ if (R.men) for (const m of R.men) if (m.F){ reachFor(m.F.g, m.side, null, 0); dropBody(m.F); } R.men = null; }

/* ---------- the pens ---------- */
const NAMES = [FREED[0].name, FREED[1].name];
const panel = (M) => { const c = M.s && M.s.cons && M.s.cons[B.k]; return c ? [c.x, c.z] : M.def.objectives[B.i].consoles[B.k].at; };
// begin: out of the door · else where they have got to by now (a retry further in, a guest who was late)
function menOut([x, z], begin){
  R.men = B.spots.map(([dx, dz], i) => {
    if (!begin && i < B.stay) return { i, F: null };
    const at = begin ? [x + B.door[0], z + B.door[1]] : [(i % 2 ? 2.4 : -2.4), -29 + (i >> 1)], d = FREED[i] || FREED[1], F = castBody({ ...d, ranged: true, variant: i === 0 ? 4 : i % 4 }, at[0], at[1], 0);
    F.name = NAMES[i] || ''; unarm(F); F.g.visible = !begin;
    return { i, F, side: i % 2 ? -1 : 1, to: [x + dx, z + dz], wait: begin ? i * B.every : 0, k: 0 };
  });
}
function walkTo(m, x, z, v, dt){
  const p = m.F.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), s = Math.min(d, v * dt);
  if (d > 0.02){ p.x += dx / d * s; p.z += dz / d * s; } return d > 0.12 ? Math.atan2(dx, dz) : null;
}
function stepMen(dt, M){
  const L = M.i === B.i + 1 ? missionLine() : null, talk = R.block === 1;
  for (const m of R.men){
    if (!m.F) continue; const g = m.F.g; let kid = null, face = null;
    if ((m.wait -= dt) > 0) continue; if (!g.visible){ g.visible = true; SFX.knock(g.position, 'armor', 0.3); }
    if (m.i >= B.stay && M.i > B.i){
      kid = L && L.kids[Math.min(B.walk[m.i - B.stay], L.kids.length - 1)];
      if (!kid || kid.d >= L.len){ if (m.held || M.i > B.i + 1){ reachFor(g, m.side, null, 0); dropBody(m.F); m.F = null; continue; } kid = null; }   // (aboard, with whoever had his hand)
      if (kid && kid.m.visible){
        const q = kid.m.position, yaw = kid.m.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw); m.held = true;
        const go = walkTo(m, q.x + c * B.beside * -m.side, q.z - s * B.beside * -m.side, m.near ? 6 : 5, dt); face = m.near && kid.down <= 0 ? yaw : go ?? yaw; m.near = Math.hypot(g.position.x - q.x, g.position.z - q.z) < 1.1;
      } else face = walkTo(m, (m.i % 2 ? 2.4 : -2.4), -29 + (m.i >> 1), 4.6, dt) ?? 0;
    } else face = walkTo(m, m.to[0], m.to[1], 2.6, dt);
    const h = nearHero(g.position.x, g.position.z).pos;
    stepBody(m.F, dt, face != null ? { face, rate: 9 } : { look: h, talk: talk && m.i === 0 && commsBusy() });
    m.k = clamp(m.k + (kid && m.near && !(kid.down > 0) ? dt * 3 : -dt * 4), 0, 1);
    if (m.k > 0 && kid){ g.updateMatrixWorld(true); const hand = _p.copy(g.position).lerp(kid.m.position, 0.52); hand.y = g.position.y + 0.88; reachFor(g, m.side, hand, m.k); reachFor(kid.m, -m.side, hand, m.k * 0.9); } else reachFor(g, m.side, null, 0);
  }
}
function speak(){ R.asked = R.t || 0.1; say(storyWords(B.lines, true)); showBanner(...B.banner(joins('lothal')), 3.4); }
function arm(){
  R.block = 2; R.tellT = 0;
  const h = nearHero(0, 0).pos;
  FREED.slice(0, B.stay).forEach((d, i) => { const m = R.men && R.men[i], p = m && m.F ? m.F.g.position : null, a = bringMate(d, p ? p.x : h.x + (i ? 2 : -2), p ? p.z : h.z + 1.5, p ? m.F.g.rotation.y : 0); if (a) a.hand = null; if (m && m.F){ dropBody(m.F); m.F = null; } });
}
function pens(dt, M){
  if (!follows()){
    const fresh = M.s !== R.s; R.s = M.s;
    if (M.i > B.i){ if (R.block === 1 && !R.asked) speak(); if (R.block < 2 || fresh && !mate(NAMES[0])){ if (M.i === B.i + 1 && !R.men) menOut([0, 0], false); arm(); } }
    else {
      if (fresh && R.block){ dropMen(); R.block = 0; }   // (this objective again, from its start)
      const c = M.s && M.s.cons && M.s.cons[B.k]; if (!R.block && c && c.done){ R.block = 1; R.t = 0; R.tellT = 0; menOut(panel(M), true); }
      if (R.block === 1){
        R.t += dt;
        if (!R.asked && R.t > 1.6 && !commsBusy()) speak();
        if (R.asked && R.t > R.asked + B.armed && !commsBusy() || R.t > B.last) arm();   // (once they have been heard out)
      }
    }
  }
  if (R.men) stepMen(dt, M);
}

/* ---------- Jakku ---------- */
function dropCrate(){ const b = R.box; if (!b) return; if (b.mk) removeMarker(b.mk); scene.remove(b.g); if (b.flag) b.flag.remove(); const i = solids.indexOf(b.solid); if (i >= 0) solids.splice(i, 1); R.box = null; }
function putCrate(){
  const [x, z] = R.at, y = groundAt(x, z, 1), K = kitCrate(0xf2f4f8) || plain(), b = R.box = { ...K, g: K.g, x, z, y, k: 0, mk: null, flag: null };
  K.g.position.set(x, y, z); K.g.rotation.y = Math.atan2(R.from[0] - x, R.from[1] - z); scene.add(K.g);
  // white armour, never worn: three helmets looking up out of it
  for (let i = 0; i < 3; i++){ const h = loneHelmet('trooper', 'phase2', { plate: 0xf2f4f8, mark: 0xf2f4f8, visor: 0x07090c }); if (!h) break; h.scale.setScalar(0.8); h.position.set((i - 1) * 0.31, 0.03, 0.02); h.rotation.set(-0.55, (i - 1) * 0.3, 0); K.load.add(h); }
  b.solid = { x, z, hx: 0.75, hz: 0.6, h: 0.8, box: true }; solids.push(b.solid);
}
function plain(){ const g = new THREE.Group(), load = new THREE.Group(), lid = new THREE.Group(), q = (w, h, d, y, to) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(0x5a6068)); m.position.y = y; to.add(m); return m; }; q(1.4, 0.55, 0.8, 0.28, g); q(1.4, 0.12, 0.8, 0.06, lid).position.z = 0.4; lid.position.set(0, 0.55, -0.4); load.position.y = 0.4; g.add(load, lid); g.userData.noBake = true; return { g, load, open(k){ lid.rotation.x = -1.95 * k; } }; }
function openCrate(quiet){
  R.crate = 2; R.tellT = 0; if (follows()) return;
  if (!quiet){ say(C.open, {}); showBanner(...C.banner, 3.4); }
}
function crate(dt, M){
  if (!follows()){
    if (M.i === C.i){
      const c = M.s && M.s.cons && M.s.cons[C.k];
      if (!R.at && c){ R.from = [c.x, c.z]; R.at = [c.x + C.off[0], c.z + C.off[1]]; }
      if (!R.crate && c && c.done && (R.ct += dt) > C.wait && !commsBusy()){ R.crate = 1; R.tellT = 0; say(C.seen); }
    } else if (M.i > C.i && !R.at){ const at = M.def.objectives[C.i].consoles[C.k].at; R.from = at; R.at = [at[0] + C.off[0], at[1] + C.off[1]]; R.crate = 2; }
    if (R.crate === 1){
      offerWork({ id: CALL, x: R.at[0], z: R.at[1], r: C.r, kind: 'call', what: CALL });
      if (M.i > C.i) R.late = (R.late || 0) + dt;
      if (takeCall(CALL) || R.late > C.last && !commsBusy()) openCrate();
    }
    if (M.i > C.i && !R.crate) R.crate = 1;
  }
  if (!R.at) return; if (!R.box) putCrate(); const b = R.box;
  if (R.crate === 1 && !b.mk) b.mk = makeBeacon(b.x, b.z, b.y, 0xf2f4f8, 1);
  if (R.crate === 2 && b.mk){ removeMarker(b.mk); b.mk = null; }
  if (b.mk) pulseMarker(b.mk, dt, G.gt);
  if (R.crate === 2 && b.k < 1){ if (!b.k) SFX.knock(b.g.position, 'armor', 0.6); b.k = Math.min(1, b.k + dt * 1.6); b.open(b.k * b.k * (3 - 2 * b.k)); }
  if (R.crate === 2 && b.k >= 1 && !b.flag){ b.flag = makeFlag(PAINTS[0].cloth, LINES[0].line, 'door'); b.flag.group.position.set(b.x + 1.3, b.y - 0.1, b.z - 0.3); }
  if (b.flag) updateFrontProps(dt);
}

/* ---------- once a frame, every screen (main.js), on the fight's own clock ---------- */
export function updateGrows(dt){
  const M = missionState(), id = tale() && M.def ? M.def.id : ''; if (id !== R.id || R.i > M.i){ clearGrows(); R.id = id; if (id === B.on) noteGuests(FREED); }   // (who they are, for the host's to be drawn as on a guest's screen)
  if (id !== B.on && id !== C.on || !(dt > 0)) return; R.i = M.i;
  if (id === B.on) pens(dt, M); else crate(dt, M);
  if (!follows() && (R.tellT -= dt) <= 0){ R.tellT = 1.2; tell(ID, [id, R.block, R.crate, R.at, R.from]); }
}
onTold(ID, ([id, block, box, at, from]) => {
  if (id !== R.id) return; const M = missionState();
  if (id === B.on && block !== R.block){
    if (!block) dropMen(); else if (!R.men && block === 1) menOut(panel(M), true); else if (!R.men && M.i === B.i + 1) menOut([0, 0], false);
    if (block === 2 && R.men) for (const m of R.men) if (m.i < B.stay && m.F){ dropBody(m.F); m.F = null; }
    R.block = block;
  }
  if (id === C.on){ if (at && !R.at){ R.at = at; R.from = from; } R.crate = box; }
});
