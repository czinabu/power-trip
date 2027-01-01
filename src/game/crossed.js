// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE CHAPTERS OF A CROSSED STORY SHARE (data/campaign-six.js `wall: away`): a chapter there is a mission the other side already has, with
// a part or two of its own round it. Such a part is nearly always the same thing, a place to walk up to and people who are waiting at it, so it is one
// kind here, and a chapter only says where, who and what they say (data/spearhead-six.js and on).
//
//   crossedPart(kind, D, hooks)   an objective: the way up to D.at, then D's scene (its id is the kind's own)
//     D: at, near, you, out, gap, shots, beats, then (game/in-hand.js) · hud: the words over the way up · first: what is said on it
//        who: { key: [name, x, z, yaw, armed] } the people in the scene, in its frame (their places in the squad are hidden while it plays)
//        kids: { id: [x, z, yaw] } who of the nine is there, facing back at you · beatsFor: (story) => beats, for one whose words go by what was chosen
//        choice, ways, default: a question asked in it (data/campaign-six.js SIX_CHOICES), on the beat with `act: 'ask', wait: 'answer'`
//     hooks: { told(D) => D, for one told to a save where somebody in it is dead, begin(X, api), act(what, late, X, api), step(dt, X, api), look(X, api), end(X, api), frame(dt, def, i), clear() }, all of them optional
//
// Co-op: the host walks up and it goes over by itself (game/in-hand.js).

import * as THREE from 'three';
import { G, keys, player, shared } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { groundAt } from '../world/collision.js';
import { allies } from '../allies/squad.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { comms, dropComms, commsBusy } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { castBody, stepBody, dropBody, unarm } from './bodies.js';
import { NINE } from '../data/the-nine.js';
import { animateCivilian } from '../enemies/civilian.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { crossOver } from './side-trade.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindCrossed(api){ API = { ...API, ...api }; }
const TAG = 'crossed', STILL = 0.0009, PARTS = new Map(), MISSIONS = new Map(), _p = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, said: false, mark: null });
let N = FRESH();
export const crossedState = () => N;
export const CROSSED_KINDS = {};
export const crossedMission = (id, to = 'light') => MISSIONS.set(id, to);   // (which side whoever plays it has gone over to)
// a place in a scene's frame, on the ground of the world: [x, z, yaw]
export const inD = (D, [x, z, yaw = 0]) => { inFrame(D.at, x, 0, z, _p); return [_p.x, _p.z, D.at.yaw + yaw]; };
export const spotIn = (D, x, y, z) => inFrame({ ...D.at, y: groundAt(D.at.x, D.at.z, 1.4) }, x, y, z, new THREE.Vector3());
function setMark(at){ if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 1.4), API.color(), 1.4)) : null; }
const hide = (on, names) => { for (const a of allies) if (names.includes(a.def.name)) a.group.visible = !on; };

// one of the nine in a scene: stood where the scene has them, looking at you, and gone with it
function castKid(id, at, D){
  const K = NINE.find(k => k.id === id), m = nineChild(K), [x, z, yaw] = inD(D, [at[0], at[1], at[2] ?? Math.PI]), way = (G.story || {}).bex; m.position.set(x, groundAt(x, z, 1.4), z); m.rotation.y = yaw; scene.add(m);
  if (id === 'bex' && way === 'taught') nineEyes(m); if (id === 'dov' && way !== 'taught') nineHands(m); return { m, name: K.name, anim: {}, yaw };
}
function stepKid(q, dt, h, talk){
  const p = q.m.position, a = Math.atan2(h.x - p.x, h.z - p.z) - q.m.rotation.y; q.m.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 5); animateCivilian(q.m, q.anim, dt, false, STILL); q.m.userData.talk = talk;
}

export function crossedPart(kind, part, hooks = {}){
  const D = part;
  PARTS.set(kind, { D, hooks });
  CROSSED_KINDS[kind] = {
    cue: 'calm', music: () => ({ urgency: 0.1, danger: false, focus: true }),
    begin(o, s){ s.on = true; N.st = 'on'; N.t = 0; N.said = false; atEase(); setMark([D.at.x, D.at.z]); },
    update(o, s, dt){
      N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; }
      if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: D.hud, status: '', frac: null });
      if (D.first && !N.said && N.t > 1){ N.said = true; comms(D.first, { now: true, brisk: true, tag: TAG }); }
      const h = playerPos(); if (!player.grounded || commsBusy() || N.t < 1.2 || Math.hypot(h.x - D.at.x, h.z - D.at.z) > D.near) return false;
      setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(kind)) N.t = 1; return false;
    },
  };
  sceneBook(kind, (_, S) => {
    const D0 = hooks.told ? hooks.told(part) : part, D = D0.beatsFor ? { ...D0, beats: D0.beatsFor(G.story || {}) } : D0, kids = Object.entries(part.kids || {}).map(([id, at]) => castKid(id, at, part));
    const A = { ...D.at, y: groundAt(D.at.x, D.at.z, 1.4) }, X = {}, names = Object.values(D.who).map(w => w[0]), ch = D.choice && sceneChoice(D.choice), W = ch && twoWays(ch, D.ways); let st = '', said = null, held = false;
    atEase(); hide(true, names); for (const k in D.who){ const [name, x, z, yaw = 0, armed] = D.who[k], [px, pz, py] = inD(D, [x, z, yaw]); X[k] = castBody(name, px, pz, py); if (X[k] && armed === false) unarm(X[k]); }
    const api = { S, D, A, X, at: (k) => X[k] && X[k].g.position, go: {}, look: {} }; if (hooks.begin) hooks.begin(X, api);
    const give = (key) => { said = api.said = key; st = 'said'; held = keys.f; if (D.then && D.then[key]) S.branch(key); };
    return { D, A, get noSkip(){ return st === 'ask' || held; }, skipTo: (Q) => !D.choice || said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
      act(what, late){ if (what === 'ask') st = 'ask'; else if (hooks.act) hooks.act(what, late, X, api); },
      wait(){ if (said) return false; if (!ch){ give(D.default); return false; } const w = askTwo(W, 1 / 60); if (w){ settleChoice(ch, D.ways[w]); give(D.ways[w]); } return !said; },
      step(dt){
        held = held && keys.f; if (D.choice) shared.sceneAsk = st === 'ask' && !said ? D.choice : null;
        const h = playerPos(), me = V3(h.x, h.y + 1.65, h.z), k0 = Object.keys(X).find(k => X[k] && D.who[k][0] === S.speaker), sp = k0 && X[k0].g.position;
        const kid = kids.find(q => q.name === S.speaker); for (const q of kids) stepKid(q, dt, h, q === kid);
        for (const k in X) if (X[k]){
          const F = X[k], p = F.g.position, to = api.go[k]; let face;
          if (to){ const [tx, tz] = inD(D, to), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = Math.min(d, (to[3] || 1.6) * dt); if (d > 0.05){ p.x += dx / d * v; p.z += dz / d * v; face = Math.atan2(dx, dz); } else delete api.go[k]; }
          stepBody(F, dt, { ...(face != null ? { face, rate: 7 } : {}), look: api.look[k] || (sp && sp !== p ? V3(sp.x, h.y + 1.6, sp.z) : me), talk: k === k0 });
        }
        if (hooks.step) hooks.step(dt, X, api);
        if (S.mine) player.touch = (hooks.touch && hooks.touch(X, api)) || { look: api.look.you || (sp ? V3(sp.x, h.y + 1.65, sp.z) : kid ? V3(kid.m.position.x, h.y + 1.05, kid.m.position.z) : spotIn(D, 0, 1.7, 4)) };
      },
      end(){ if (D.choice){ dropTwo(); shared.sceneAsk = null; if (!said && ch){ settleChoice(ch, D.default); said = api.said = D.default; } } player.touch = null; if (hooks.end) hooks.end(X, api); for (const k in X) if (X[k]) dropBody(X[k]); for (const q of kids) scene.remove(q.m); hide(false, names); } };
  });
}

export function updateCrossed(dt, def, i){
  if (!def || !MISSIONS.has(def.id)) return; if (!N.on){ N.on = true; crossOver(MISSIONS.get(def.id)); }   // (gone on with from a run that never made the trade: it is made by now)
  for (const { hooks } of PARTS.values()) if (hooks.frame) hooks.frame(dt, def, i);
}
export function clearCrossed(){ if (!N.on) return; if (PARTS.has(inHand())) clearInHand(); dropComms(TAG); setMark(null); for (const { hooks } of PARTS.values()) if (hooks.clear) hooks.clear(); N = FRESH(); player.touch = null; }
export function skipCrossed(k){ if (!PARTS.has(k)) return false; if (inHand() === k) clearInHand(); dropComms(TAG); setMark(null); player.touch = null; N.st = 'over'; return true; }
export const crossedSpot = (o) => { const P = PARTS.get(o.kind); return P && [P.D.at.x, P.D.at.z]; };
export const crossedApi = { state: crossedState, parts: PARTS };   // tests (window.GAME.crossed)
