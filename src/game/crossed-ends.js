// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW IT ENDS FOR A SIX WHO WALKED AWAY (the places, the words and the lenses: data/crossed-ends.js). Both are the farmhouse's ground
// (world/arenas/farmhouse.js): the cell that stands behind it, and the outside of its back wall. smoke:crossed-ends
//
//   cellnight   light the lamp, sit down · scene cellnight        wallname   round the back, where Vael is (game/crossed.js)

import * as THREE from 'three';
import { G, player, shared, solids } from '../state.js';
import { V3, clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { solidsChanged } from '../world/collision.js';
import { sfx } from '../audio/sfx.js';
import { FARM } from '../world/arenas/farmhouse.js';
import { CELL } from '../world/arenas/vael-cell.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workHeld, workAny } from './handwork.js';
import { shareChapter } from './chapter-wire.js';
import { comms, commsBusy, commsSpeaker, dropComms } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { castBody, stepBody, dropBody } from './bodies.js';
import { STEPS } from '../data/thirtieth-night.js';
import { END_IDS, NIGHT, NAME } from '../data/crossed-ends.js';
import { CROSSED_KINDS, crossedMission, crossedPart, inD } from './crossed.js';

const TAG = 'crossend', FRESH = () => ({ on: false, st: '', t: 0, k: 0, said: false, him: null, lit: 0, want: 0, a: null, b: null, mark: null });
let N = FRESH(), API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindEnds(api){ API = { ...API, ...api }; }
export const endsState = () => N;
for (const id of Object.values(END_IDS)) crossedMission(id);
function setMark(at){ if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0.06, API.color(), 0.55)) : null; if (N.mark) N.mark.userData.at = at; }
function doorShut(on){ const q = shared.farm && shared.farm.shut; if (!q) return; const i = solids.indexOf(q); if (on === i >= 0) return; if (on) solids.push(q); else solids.splice(i, 1); solidsChanged(); }

/* ---------- every frame ---------- */
const share = shareChapter('ends', { N: () => N, keys: ['st', 'want'] });
export function updateEnds(dt, def){
  const F = shared.farm, cell = def && def.id === END_IDS.vael; if (!def || !(cell || def.id === END_IDS.ended) || !F || !F.cell) return;
  if (!N.on){
    N.on = true; F.cell.show(cell); F.chalk.set(30); if (F.marks) F.marks.set(27); doorShut(true); F.lamp.g.position.set(...(cell ? NIGHT.lamp : FARM.lamp)); N.a = holdPoolLight(0xffb060, 0, 18); N.b = holdPoolLight(cell ? 0xffd8b0 : 0x86a8e0, 0, 26);
    if (cell){ F.cell.lights(true); N.him = castBody('DARTH VEXIS', ...NIGHT.him); if (N.him && N.him.g.userData.saber) N.him.g.userData.saber.visible = false; } else N.want = N.lit = 1;
  }
  const h = playerPos(), R = CELL.room, H = CELL.hall; if (cell) shared.room = h.z < R.z + R.hz ? { x: R.x, z: R.z + 0.2, hx: R.hx - 0.3, hz: R.hz - 0.1 } : { x: H.x, z: H.z, hx: H.hx - 0.3, hz: H.hz - 0.3 };
  if (!(dt > 0)) return; if (cell) share(dt, def, 0); N.lit += clamp(N.want - N.lit, -dt * 4, dt * 1.6); const k = clamp(N.lit, 0, 1) * (1 + Math.sin(G.gt * 11.3) * 0.035 + Math.sin(G.gt * 27.1) * 0.025), at = cell ? NIGHT.lamp : FARM.lamp; F.lamp.set(k);
  if (N.a){ N.a.position.set(at[0], at[1] + 0.75, at[2] + (cell ? 0.5 : 0)); N.a.intensity = (cell ? 15 : 22) * k; }
  // (the passage's own light; or what there is of the moon on the back of the house)
  if (N.b){ if (cell) N.b.position.set(clamp(h.x, -7, 7), 3.3, H.z + 0.6); else N.b.position.set(NAME.at.x - 1.6, 4.2, NAME.at.z - 2.6); N.b.intensity = cell ? 20 : 26; }
  if (N.him){ const talk = commsSpeaker() === 'DARTH VEXIS'; stepBody(N.him, dt, { knees: 1, still: true, look: h.z < R.z + R.hz + 1 ? V3(h.x, player.sit ? 1.55 : 1.95, h.z) : null, talk }); }
}

/* ---------- the thirtieth night ---------- */
CROSSED_KINDS.cellnight = {
  cue: 'calm', music: () => ({ urgency: 0.1, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.k = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (N.st === 'scene'){ if (!inHand() && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); if (N.t > 1 && !N.said){ N.said = true; comms(NIGHT.start, { now: true, brisk: true, tag: TAG }); }
    const q = NIGHT.jobs[N.k], id = 'cell' + N.k; if (N.k && commsBusy()){ if (N.mark) setMark(null); setObjectiveHud(null); player.touch = null; return false; }
    if (!N.mark || N.mark.userData.at !== q.at) setMark(q.at); setObjectiveHud({ title: q.hud, status: '', frac: null }); offerWork({ id, x: q.at[0], z: q.at[1], r: q.r, kind: q.kind, what: q.what, time: q.time, trouble: false });
    const held = q.kind === 'hold' && workHeld(id); player.touch = held && q.eye ? { at: V3(...q.eye), look: V3(...q.eye), lean: 0.1, elbow: 0.4 } : null; if (q.what === 'lightlamp') N.want = workAny(id) ? 0.08 + 0.12 * Math.max(0, Math.sin(N.t * 23)) : 0;
    if (!takeCall(id)) return false; player.touch = null; setMark(null);
    if (q.what === 'lightlamp'){ N.want = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); }
    if (q.say) comms(q.say, { now: true, brisk: true, tag: TAG }); N.k++; N.t = 0.5;
    if (N.k >= NIGHT.jobs.length){ setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; atEase(); if (!playInHand('cellnight')) N.t = 1; } return false;
  },
};
sceneBook('cellnight', (_, S) => {
  const D = NIGHT, size = player.group.scale.x || 1; N.want = 1;
  return { D, A: { x: 0, y: 0, z: 0, yaw: 0 },
    step(){ if (!S.mine) return; player.sit = { high: CELL.crate.h, now: true, lean: 0.14, size }; player.touch = { look: S.shot === 'lamp' ? V3(D.lamp[0], D.lamp[1] + 0.2, D.lamp[2]) : V3(D.him[0], 1.6, D.him[1]), lean: 0 }; },
    end(){ player.sit = player.touch = null; player._sit = 0; } };
});

/* ---------- the other side of the wall: the book lies open on a crate, and he writes in it ---------- */
let book = null; const wood = { color: 0x6e5238, roughness: 0.9 };
function dropBook(){ if (!book) return; scene.remove(book); book.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); book = null; }
crossedPart('wallname', NAME, {
  frame(dt, def){
    if (!def || def.id !== END_IDS.ended || book) return; const g = book = new THREE.Group(), box = (w, y, d, c, x, cy, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, y, d), new THREE.MeshStandardMaterial({ ...wood, color: c })); m.position.set(x, cy, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    box(0.75, 0.85, 0.6, 0x6e5238, 0, 0.425, 0); box(0.62, 0.03, 0.42, 0x3a2418, 0, 0.865, 0); for (const s of [-1, 1]) box(0.28, 0.03, 0.38, 0xe4d8b8, s * 0.145, 0.89, 0).rotation.z = s * -0.06;
    for (let r = 0; r < 7; r++) for (const s of [-1, 1]) if (s < 0 || r < 5) box(0.19, 0.004, 0.012, 0x3a3028, s * 0.145, 0.909, -0.14 + r * 0.045);
    box(0.24, 0.005, 0.01, 0x7a1c14, 0.145, 0.912, 0.04); g.userData.line = box(0.1, 0.005, 0.014, 0x201812, 0.105, 0.912, 0.1); g.userData.line.visible = false;
    const [x, z] = inD(NAME, NAME.crate); g.position.set(x, 0, z); g.rotation.y = Math.PI; g.traverse(o => { o.userData.noBake = true; }); scene.add(g);
  },
  act(what, late, X, api){ if (what === 'write'){ api.write = 0; if (late < 0.5) sfx(2400, 0.5, 'triangle', 0.008, 1800); } },
  step(dt, X, api){ if (api.write == null || !book) return; api.write += dt; const L = book.userData.line; L.visible = api.write > 0.7; L.scale.x = Math.min(1, Math.max(0.05, (api.write - 0.7) / 0.9)); },
  clear: dropBook,
});

export function clearEnds(){
  dropBook(); if (!N.on) return; if (inHand() === 'cellnight') clearInHand(); dropComms(TAG); setMark(null); if (N.him) dropBody(N.him); for (const l of [N.a, N.b]) if (l) releasePoolLight(l);
  N = FRESH(); shared.room = null; player.touch = player.sit = null;
}
export function skipEnds(k){ if (k !== 'cellnight') return false; if (inHand() === k) clearInHand(); dropComms(TAG); setMark(null); player.touch = player.sit = null; N.st = 'over'; return true; }
export const endsSpot = () => { const q = NIGHT.jobs[N.k]; return q && N.st === 'on' ? q.at : null; };
