// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RETURN TO JEDHA, FOR SOMEBODY WHO WALKED AWAY (words, places and beats: data/jedha-six.js). The seals, the dais and the duel are the
// mission's own; here are Ilsa on the steps before them, and the window after.
//
//   jedhasteps   up to Ilsa · scene jedhaagain        jedhawindow   up to the open gate · scene jedhawindow
//
// Co-op: the host walks up and it goes over by itself (game/in-hand.js). smoke:jedha-six

import * as THREE from 'three';
import { G, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { allies } from '../allies/squad.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { comms, dropComms, commsBusy } from './story.js';
import { shareChapter } from './chapter-wire.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { castBody, stepBody, dropBody } from './bodies.js';
import { crossOver } from './side-trade.js';
import { JEDHA_ID, ILSA, KNIGHT, HUD, STEPS, AGAIN, WINDOW } from '../data/jedha-six.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindJedhaSix(api){ API = { ...API, ...api }; }
const TAG = 'jedhasix', SCENES = ['jedhaagain', 'jedhawindow'], KINDS = ['jedhasteps', 'jedhawindow'], _p = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, said: false, mark: null, her: null, light: null });
let N = FRESH();
export const jedhaSixState = () => N;
const inD = (D, [x, z, yaw = 0]) => { inFrame(D.at, x, 0, z, _p); return [_p.x, _p.z, D.at.yaw + yaw]; };
const hide = (on, names) => { for (const a of allies) if (names.includes(a.def.name)) a.group.visible = !on; };
function setMark(at){ if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 1.4), API.color(), 1.4)) : null; }
// Ilsa on the steps, with her back to you until you say her number
const waiting = (on) => { if (on && !N.her){ const [x, z] = inD(AGAIN, AGAIN.her.from); N.her = castBody(ILSA, x, z, Math.PI); } if (!on && N.her){ dropBody(N.her); N.her = null; } };
// the lit window, a long way up on the other side of the gate
function light(on){
  if (!on){ if (N.light){ scene.remove(N.light); N.light.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); N.light = null; } return; }
  if (N.light) return; const g = new THREE.Group(), mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.4), mat(0xffc878, 0)); g.add(pane, ...[[0.55, 0.3], [1.3, 0.12]].map(([r, k]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat(0xff9a40, 0)); m.userData.k = k; return m; }));
  g.traverse(o => { o.userData.noBake = o.userData.noOutline = o.userData.passThrough = true; }); const D = WINDOW; inFrame(D.at, D.light[0], D.light[1], D.light[2], g.position); g.renderOrder = 5; scene.add(g); N.light = g; g.userData.t = 0;
}

/* ---------- every frame ---------- */
const share = shareChapter('jedhasix', { N: () => N, keys: ['st'] });
export function updateJedhaSix(dt, def, i){
  if (!def || def.id !== JEDHA_ID) return; if (!N.on){ N.on = true; crossOver(); }   // (gone on with from a run that never made the trade: it is made by now)
  if (dt > 0) share(dt, def, i); waiting(i === 0 && N.st === 'on' && !inHand()); if (!(dt > 0)) return; if (N.her) stepBody(N.her, dt, {});
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.1, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; waiting(false); if (!playInHand(id)) N.t = 1; }
const through = (dt) => { N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st !== 'scene') return null; if (N.t > 0.4) N.st = 'over'; return false; };
const walkUp = (D, hud, id, near, first) => kind({
  begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.said = false; atEase(); setMark([D.at.x, D.at.z]); },
  update(o, s, dt){
    const r = through(dt); if (r !== null) return r; if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: hud, status: '', frac: null });
    if (first && !N.said && N.t > 1){ N.said = true; comms(first, { now: true, brisk: true, tag: TAG }); }
    const h = playerPos(); if (player.grounded && !commsBusy() && N.t > 1.2 && Math.hypot(h.x - D.at.x, h.z - D.at.z) < near) staged(id); return false;
  },
});
export const JEDHASTEPS_KIND = walkUp(AGAIN, HUD.steps, 'jedhaagain', STEPS.near, STEPS.begin), JEDHAWINDOW_KIND = walkUp(WINDOW, HUD.window, 'jedhawindow', WINDOW.near, null);

/* ---------- the scenes ---------- */
sceneBook('jedhaagain', (_, S) => {
  const D = AGAIN, A = { ...D.at, y: groundAt(D.at.x, D.at.z, 1.4) }, [x, z] = inD(D, D.her.from), F = castBody(ILSA, x, z, D.at.yaw); atEase(); hide(true, [ILSA, KNIGHT]); let to = null, turned = false, beside = false;
  return { D, A,
    act(what, late){ if (what === 'turn'){ turned = true; if (late < 0.5) sfx(420, 0.12, 'triangle', 0.02, 380); } if (what === 'beside'){ beside = true; to = inD(D, D.her.beside); } },
    step(dt){
      const h = playerPos(), up = V3(A.x, A.y + 2.6, A.z - 14);
      if (F){ const g = F.g.position; if (to){ const dx = to[0] - g.x, dz = to[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 1.5 * dt); if (d > 0.04){ g.x += dx / d * v; g.z += dz / d * v; } else to = null; }
        stepBody(F, dt, { look: turned && !beside ? V3(h.x, h.y + 1.7, h.z) : up, talk: S.speaker === ILSA }); }
      if (S.mine) player.touch = { look: beside ? up : F ? V3(F.g.position.x, h.y + 1.62, F.g.position.z) : up };
    },
    end(){ player.touch = null; if (F) dropBody(F); hide(false, [ILSA, KNIGHT]); } };
});
sceneBook('jedhawindow', (_, S) => {
  const D = WINDOW, A = { ...D.at, y: groundAt(D.at.x, D.at.z, 1.4) }, X = {}, who = { her: ILSA, knight: KNIGHT }; atEase(); hide(true, [ILSA, KNIGHT]); let up = false;
  for (const k in who){ const [x, z] = inD(D, D.who[k]); X[k] = castBody(who[k], x, z, D.at.yaw); }
  return { D, A,
    act(what, late){ if (what === 'light'){ up = true; light(true); if (late < 0.5) SFX.uiHover(); } },
    step(dt){
      const h = playerPos(), at = Object.keys(X).find(k => X[k] && who[k] === S.speaker), sp = at && X[at].g.position, high = inFrame(A, D.light[0], D.light[1], D.light[2], new THREE.Vector3());
      for (const k in X) if (X[k]){ const p = X[k].g.position; stepBody(X[k], dt, { look: up && !sp && S.speaker !== 'YOU' ? high : sp && sp !== p ? V3(sp.x, h.y + 1.65, sp.z) : V3(h.x, h.y + 1.65, h.z), talk: at === k }); }
      if (S.mine) player.touch = { look: sp ? V3(sp.x, h.y + 1.65, sp.z) : high };
      if (N.light){ const L = N.light, k = Math.min(1, (L.userData.t += dt) / 1.6) * (0.9 + 0.1 * Math.sin(G.gt * 7.3) * Math.sin(G.gt * 3.1)); L.children.forEach((m, j) => { m.material.opacity = j ? m.userData.k * k : k; }); L.lookAt(h.x, h.y + 2, h.z); }
    },
    end(){ player.touch = null; for (const k in X) if (X[k]) dropBody(X[k]); hide(false, [ILSA, KNIGHT]); } };
});

export function clearJedhaSix(){ if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); waiting(false); light(false); N = FRESH(); player.touch = null; }
export function skipJedhaSix(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); waiting(false); player.touch = null; N.st = 'over'; return true; }
export const jedhaSixSpot = (o) => { const D = o.kind === 'jedhasteps' ? AGAIN : WINDOW; return [D.at.x, D.at.z]; };
export const jedhaSixApi = { state: jedhaSixState };   // tests (window.GAME.jedhaSix)
