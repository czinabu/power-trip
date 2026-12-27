// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NOBODY ANSWERS (data/no-answer.js has the words, the lenses and the numbers): THE HUNT in the ARC trooper's story, with the
// Captain gone from the channel. Two pieces:
//
//   the reports   each camp taken (a capture objective with `report`): F, and you tell the Captain, and nothing comes back.
//                 It costs nothing to leave it: Vant says it for you
//   LOOSE         a kind of its own, LOOSE_KIND, after the Marshal gets away: his ship goes up off the head of the canyon and
//                 the Captain is on his knees where it was. A scene in your hands (game/in-hand.js)
//
// The Captain is drawn by every screen for itself, out of where the mission is; the scene goes out by itself.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, commsBusy, dropComms } from './story.js';
import { roomFor } from './clearing.js';
import { reachFor, shoulderOf, youReach } from './shoulder.js';
import { castBody, stepBody, dropBody, bind, unarm, squadAt, letGo } from './bodies.js';
import { flyOff } from './ramp.js';
import { NO_ANSWER as D } from '../data/no-answer.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff, state: () => null };
export function bindNoAnswer(api){ API = { ...API, ...api }; }
const TAG = 'noanswer', FRESH = () => ({ k: 0, r: null, last: false, st: 'off', t: 0, C: null, free: false, mark: null, at: null });
let N = FRESH();
export const noAnswerState = () => N;
const lines = (q, o) => comms(q, { brisk: true, tag: TAG, ...o });

/* ---------- the reports (host) ---------- */
function reports(o, dt, live){
  const s = API.state(), k = s && s.k || 0, n = o.posts.length;
  if (k > N.k){ N.k = k; if (k >= n){ if (!N.last){ N.last = true; N.r = null; dropComms(TAG); lines(D.last); } return; } const [x, z] = o.posts[k - 1].at; N.r = { k, x, z, t: 0, st: 'ask', L: D.camps[k - 1] }; }
  const R = N.r; if (!R || !R.L || !live) return; R.t += dt;
  if (R.st === 'ask'){
    const id = 'report' + R.k; if (R.t > 0.8) offerWork({ id, x: R.x, z: R.z, r: D.reach, kind: 'call', what: 'report' });
    if (takeCall(id)){ R.st = 'said'; R.t = 0; R.after = R.L.then; lines(R.L.you, { now: true }); sfx(1500, 0.05, 'square', 0.03, 1500, 'ui'); }
    else if (R.t > D.wait && !commsBusy()){ R.st = 'said'; R.t = 0; R.after = R.L.late; lines(R.L.alone); }
  } else if (R.st === 'said'){ if (R.t > 0.6 && !commsBusy()){ R.st = 'quiet'; R.t = 0; hush(D.quiet - 0.4, 0.45); static_(); } }
  else if (R.st === 'quiet' && R.t > D.quiet){ if (R.after) lines(R.after); N.r = null; }
}
// an open channel, and nobody on it
function static_(){ for (let i = 0; i < 5; i++) setTimeout(() => sfx(2600 + Math.random() * 1800, 0.05 + Math.random() * 0.06, 'square', 0.006, 1800, 'ui'), i * 380 + Math.random() * 200); }

/* ---------- where the ship was ---------- */
export const LOOSE_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o){ const [x, z] = o.at; N.st = 'go'; N.t = 0; N.mark = API.mark(makeBeacon(x, z, groundAt(x, z, 6), API.color(), 1.6)); lines(D.say, { now: true }); },
  update(o, s, dt){
    if (N.st === 'over') return true;
    N.t += dt; if (N.st === 'scene'){ if (!inHand() && N.t > 0.5) N.st = 'over'; return false; }
    const [x, z] = o.at, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    setObjectiveHud({ kicker: API.kick(), title: D.hud.title, as: D.hud.title, status: D.hud.status + ' · ' + Math.round(d) + ' M', frac: null });
    if (N.mark) pulseMarker(N.mark, dt, G.gt); if (d > D.near + 0.6) return false;
    if (N.mark){ API.unmark(N.mark); N.mark = null; } N.st = 'scene'; N.t = 0; dropComms(TAG); setObjectiveHud(null);
    const y = groundAt(x, z, 6), at = roomFor(D.loose, { x, y, z }, Math.atan2(h.x - x, h.z - z), { r: 1.2, from: [0, 1.4, 0.3] });
    if (!at || !playInHand('loose', at)){ N.free = true; N.st = 'over'; }
    return false;
  },
};
const ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt), _p = new THREE.Vector3(), _q = new THREE.Vector3();
// him, on every screen: on his knees with his hands behind him until somebody cuts him loose, and on his feet after it
function him(o, dt){
  const [x, z] = o.at; if (!N.C){ N.C = castBody('THE CAPTAIN', x, z, Math.PI); if (!N.C) return; if (N.free) unarm(N.C); else bind(N.C, 0xff5a3a, true); N.kneel = N.free ? 0 : 1; N.back = N.free ? 0 : 1; }
  if (inHand() === 'loose') return;
  const g = N.C.g, h = nearHero(g.position.x, g.position.z).pos; if (N.free) N.kneel = N.back = 0;
  stepBody(N.C, dt, N.free ? { look: h } : { knees: 1, kneel: 1, face: Math.atan2(h.x - g.position.x, h.z - g.position.z), rate: 1.5, bow: 0.3 }); hands(g, N.back);
}
function hands(g, k){ if (!(k > 0.02)){ reachFor(g, -1, null, 0); reachFor(g, 1, null, 0); return; } for (const s of [-1, 1]){ g.localToWorld(_p.set(0.1 * s, 1.05 + (g.userData.vis ? g.userData.vis.position.y : 0), -0.34)); reachFor(g, s, _p, k); } }
sceneBook('loose', (at, S) => {
  if (!at || !N.C) return null; const [x, y, z, yaw] = at, A = { x, y, z, yaw }, F = N.C, g = F.g; let k = 0, want = 0, st = '', posted = [], look = null, his = 0;
  g.position.set(x, y, z); g.rotation.y = yaw;
  return {
    D: D.loose, A, ready: true,
    begin(){ if (!S.follows) posted = squadAt(A, D.loose.squad, 0, 0, () => false); },
    act(what, late){
      const now = late < 0.4, p = g.position;
      if (what === 'cut') st = 'cut';
      if (what === 'free'){ st = 'free'; N.free = true; if (F.cuffs){ if (now){ sparks(V3(p.x, p.y + 1.1, p.z), 0xff8a5a, 12, 5); burst(V3(p.x, p.y + 1.1, p.z), 0xff5a3a, 8, 4, 2, 0.4); SFX.knock(p, 'armor', 0.4); } F.cuffs.visible = false; } player.touch = null; }
      if (what === 'offer') want = 0.55;
      if (what === 'rise'){ st = 'rise'; want = 1; if (now) SFX.knock(p, 'armor', 0.4); }
      if (what === 'away'){ st = 'away'; look = inFrame(A, 5, 1.2, -3).clone(); if (now) hush(2.2, 0.35); }
    },
    step(dt){
      N.back = ease(N.back, st === '' || st === 'cut' ? 1 : 0, dt, 3, 1.6); N.kneel = ease(N.kneel, st === 'rise' || st === 'away' ? 0 : 1, dt, 3, 1.1);
      if (st === 'cut' && Math.random() < dt * 14 && S.fill > 0.05) sparks(V3(g.position.x, g.position.y + 0.95, g.position.z - 0.1), 0xffb070, 2, 3, { life: 0.25, size: 0.2 });
      const me = playerPos(), eye = look || { x: me.x, y: me.y, z: me.z }; stepBody(F, dt, { knees: N.kneel, kneel: N.kneel, face: yaw, look: st === '' ? null : eye, bow: st === '' ? 0.3 : st === 'away' ? 0.12 : 0, talk: S.speaker === 'THE CAPTAIN' });
      hands(g, N.back);
      k = ease(k, N.kneel < 0.05 && st !== 'cut' ? 0 : want, dt, 2.2, 1.8);
      if (st === 'cut' && S.mine) youReach(null, { left: inFrame(A, 0.18, 1.02, -0.02, _q).clone(), lean: 0.2, elbow: 0.3 });
      else if (k > 0.03){ his = k; if (S.mine) shoulderOf('you', -1, _q); else inFrame(A, 0.25, 1.9, 1.1, _q); shoulderOf(g, -1, _p); _p.lerp(_q, 0.5); _p.y -= 0.2; if (N.back < 0.05) reachFor(g, -1, _p, k); if (S.mine) youReach(null, { left: _p.clone(), lean: 0.1 * (1 - k * 0.6), elbow: 0.2 }); }
      else { if (his && N.back < 0.05){ reachFor(g, -1, null, 0); his = 0; } if (S.mine) player.touch = null; }
    },
    end(){ player.touch = null; N.free = true; N.back = N.kneel = 0; hands(g, 0); if (F.cuffs) F.cuffs.visible = false; hush(0); letGo(posted); },
  };
});

/* ---------- every screen, every frame ---------- */
export function updateNoAnswer(def, i, dt, live, guest){
  const o = def.objectives[i]; if (!o) return;
  if (o.report && !guest) reports(o, dt, live);
  if (o.kind !== 'loose'){ if (N.C) drop(); return; }
  if (!N.up){ N.up = true; if (!N.free) flyOff(o.at); }
  him(o, dt);
}
let left = null;
function drop(){ if (N.C){ const g = N.C.g; left = { x: g.position.x, z: g.position.z, yaw: g.rotation.y }; } dropBody(N.C); N.C = null; }
export const captainLeft = () => left;   // (where he was stood when this let go of him: game/corps.js goes on from there)
export function clearNoAnswer(){
  if (inHand() === 'loose') clearInHand(); dropComms(TAG); if (N.mark) API.unmark(N.mark); drop(); left = null; N = FRESH();
}
export const skipNoAnswer = () => { if (inHand() === 'loose') clearInHand(); N.free = true; };
export const looseSpot = (o) => o.at;
export const looseFrac = () => N.st === 'scene' ? 0.5 : N.st === 'over' ? 1 : 0;
