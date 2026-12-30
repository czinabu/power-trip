// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OTHER DOOR, played (data/other-door.js has the mission, the words and the lenses; the place is
// world/arenas/recuts/other-door.js, and hands over what moves in it as shared.other). Three objectives of its own:
//   under     north through the undercroft, with the Jedi's story going on over your head
//   daybook   the lamp in the last stacks, and the book under it: a scene in your hands (game/in-hand.js), 'daybook'
//   seven     back to the gate, and who has come to stand watch over it: 'seven'
// Between the last two is a duel that hands whoever kept the lamp over at the last breath (`yields`, game/mission.js) to a scene of its own,
// 'lamplight', and the chapter's choice is answered in it (ui/two-ways.js), so the close has no card left to ask it with.

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { buildLedger } from '../world/ledger-book.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel, onHeels } from './kneeling.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { OTHER_ID, ABOVE, HUD, WORDS, BOOK, DESK, AFTER, SEVEN } from '../data/other-door.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, set: () => false };
export function bindOtherDoor(api){ API = { ...API, ...api }; }
const TAG = 'other', P = CUT_SPOTS.other, _p = new THREE.Vector3();
const FRESH = () => ({ on: false, st: '', t: 0, above: 0, due: 0, wait: 0, gone: false, set: 0, burning: 0, light: null, fire: null, mark: null, markAt: null, told: false, took: null });
let N = FRESH();
export const otherState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); };
function setMark(at){
  if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = null;
  if (at) N.mark = API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.6), API.color(), 1.5));
}
// something heavy came down, up there
function boom(k){
  G.shake = Math.max(G.shake, k * 0.5); sfx(46, 0.9, 'sine', 0.08 * k, 28); SFX.heavy(V3(playerPos().x, 7, playerPos().z));
  const h = playerPos(); for (let i = 0; i < 3; i++) burst(V3(h.x + (Math.random() - 0.5) * 12, 7, h.z - 3 - Math.random() * 9), 0x8a7f90, 9, 1.6, -1, 1.4);
}

/* ---------- every frame of the mission: the gate, the seals on it, the lamp and the fire ---------- */
export function updateOtherDoor(dt, def, i){
  const O = shared.other; if (!def || def.id !== OTHER_ID || !O) return;
  if (!N.on){ N.on = true; if (i > 3){ N.burning = 1; N.gone = true; O.lamp.g.visible = O.book.visible = false; } }
  let set = 0; O.seals.forEach((m, k) => { const on = API.set(k); if (on) set++; if (on && !m.visible){ m.visible = true; sparks(m.position, 0xff5a3a, 12, 4, { life: 0.5, size: 0.2 }); sfx(120, 0.6, 'sawtooth', 0.05, 52); } });
  N.set += (set / 3 - N.set) * Math.min(1, dt * 1.5);
  const a = 0.75 + 0.25 * Math.sin(G.gt * 1.7);   // (it goes from violet to a sullen red, and quiet)
  O.gate.violet.color.setRGB(0.42 * a + 0.4 * N.set, 0.24 * a * (1 - N.set * 0.8), a * (1 - N.set * 0.86)); O.gate.heart.opacity = 0.55 * a * (1 - N.set * 0.75);
  const h = playerPos(), near = h.z < -6;
  if (near && !N.gone && !N.light && (N.light = holdPoolLight(0xffc878, 0, 13))) N.light.position.set(O.lamp.x, O.lamp.y + 0.25, O.lamp.z);
  if (N.light) N.light.intensity = 6.5 * (0.93 + 0.07 * Math.sin(G.gt * 9.3) * Math.sin(G.gt * 5.1));
  if (N.burning && O.fires.length){
    N.burning = Math.min(1, N.burning + dt * 0.35);
    for (const g of O.fires){ g.visible = true; for (const q of g.children){ const k = N.burning * (0.82 + 0.18 * Math.sin(G.gt * 8 + q.userData.ph)); q.scale.set(0.8 + 0.2 * k, Math.max(0.01, k), 0.8 + 0.2 * k); } }
    if (!N.fire && (N.fire = holdPoolLight(0xff7a30, 0, 24))) N.fire.position.set(-10, 6, -33);
    if (N.fire) N.fire.intensity = 9 * N.burning * (0.85 + 0.15 * Math.sin(G.gt * 11));
  }
}
const WAY = [0, 13.5];   // the way into the chamber
const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
export const UNDER_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'under'; N.t = 0; N.above = 0; setMark(WAY); },
  update(o, s, dt){
    N.t += dt; if (N.mark) pulseMarker(N.mark, dt, G.gt); const z = playerPos().z;
    // (each in its turn: run through as fast as you like, and nobody up there is cut short. The way ahead waits a little for the last of it)
    const next = ABOVE[N.above], due = next && z < next.z; N.due = due ? N.due + dt : 0;
    if (due && N.t > 1.2 && (!commsBusy() || N.due > 5)){ N.above++; N.due = 0; boom(next.boom); say(next.lines, { now: false }); }
    const in_ = z < WAY[1] + 2.5 && N.t > 1.5; if (in_) N.wait += dt;
    setObjectiveHud({ title: o.title, status: HUD.under, frac: null });
    return in_ && (!ABOVE[N.above] && !commsBusy() || N.wait > 14);
  },
});
// up to a place, and then a scene there
const walkTo = (id, at, r, hud, on) => spotKind({
  begin(o, s){ s.on = true; N.st = 'walk'; N.t = 0; setMark(at); if (on) on(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.st === 'scene'){ if (inHand() !== id && N.t > 0.4) N.st = 'over'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt);
    setObjectiveHud({ title: o.title, status: hud, frac: null });
    if (id === 'daybook' && !N.told && playerPos().z < P.stacks[1] - 1.5){ N.told = true; say(WORDS.lamp); }
    if (far(at) > r || N.t < 0.8) return false;
    setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.st = 'over';
    return false;
  },
});
const HER = [SEVEN.at.x, SEVEN.at.z - 1.6];
export const DAYBOOK_KIND = walkTo('daybook', [P.desk[0], P.desk[1] + 1.8], 3.2, HUD.book);
export const SEVEN_KIND = walkTo('seven', HER, 4.2, HUD.back, () => { if (!N.burning) N.burning = 0.05; });

/* ---------- the book ---------- */
const frameOf = (at) => ({ x: at.x, y: 0, z: at.z, yaw: at.yaw });
// something carried down at the side, in the left hand
function inTheHand(rig, m, y){ rig.sockets.handL.add(m); m.position.set(0, y, 0.02); m.rotation.set(0, 0, 0); m.scale.setScalar(0.72); m.visible = true; }
const openBook = (A) => { const B = buildLedger(DESK.spreads, BOOK); B.group.position.set(A.x, DESK.h + 0.09, A.z); B.group.rotation.y = A.yaw; B.group.scale.setScalar(DESK.scale); scene.add(B.group); B.burn(0.004, true); return B; };
sceneBook('daybook', (_, S) => {
  const D = DESK, A = frameOf(D.at), O = shared.other; if (!O) return null;
  const B = openBook(A), him = makeFigure('THE LAMPLIGHTER', ...at2(A, D.lamplighter), 0, { scene: true }); let n = -1, faced = 0;
  if (him) him.g.visible = false; B.group.visible = false;
  return {
    D, A,
    act(what, late){
      if (what === 'turn'){ n++; if (!n){ O.book.visible = false; B.group.visible = true; } else B.turn(n, late); if (late < 0.5) sfx(420, 0.22, 'triangle', 0.02, 160); }
      if (what === 'come' && him){ him.g.visible = true; him.g.rotation.y = Math.PI; const [x1, z1] = at2(A, [0.5, null, 8.6]); him.walk = { x0: him.g.position.x, z0: him.g.position.z, x1, z1, k: 0, t: 2.4 }; }
      if (what === 'turned') faced = 1;
    },
    step(dt){
      B.step(dt); if (him && him.g.visible){ him.talk = S.speaker === 'THE LAMPLIGHTER'; him.look = playerPos(); stepFigure(him, dt); }
      if (S.mine) player.touch = faced ? { look: inFrame(A, 0.5, 1.9, 8, _p).clone() } : { at: inFrame(A, 0.3, D.h + 0.1, 0.42, _p).clone(), look: inFrame(A, 0, D.h, 0, new THREE.Vector3()), lean: 0.2, elbow: 0.3 };
    },
    end(){ B.dispose(); dropFigure(him); O.book.visible = true; player.touch = null; },
  };
});
const at2 = (A, [x, , z]) => { const q = inFrame(A, x, 0, z, _p); return [q.x, q.z]; };

/* ---------- on one knee by the desk, and what becomes of the names ---------- */
sceneBook('lamplight', (_, S) => {
  const D = AFTER, A = frameOf(D.at), O = shared.other, ch = sceneChoice(D.choice), W = ch && twoWays(ch, D.ways); if (!O) return null;
  const him = makeFigure('THE LAMPLIGHTER', ...at2(A, D.lamplighter), A.yaw + D.lamplighter[3], { scene: true }), B = openBook(A); let st = '', up = 0, said = null, burn = 0, lamp = false, held = false;
  B.turn(1, 9); O.book.visible = false; if (him && him.target.saberHand) him.target.saberHand.visible = false;
  return {
    D, A, get noSkip(){ return st === 'ask' || held; },   // (F still down from the answer goes past nothing)
    skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what, late){
      if (what === 'fire'){ N.burning = Math.max(N.burning, 0.05); if (late < 1) boom(1); }
      if (what === 'ask') st = 'ask';
      if (what === 'take'){ st = 'take'; B.group.visible = false; if (late < 0.6) sfx(300, 0.2, 'triangle', 0.03, 140); }
      if (what === 'burn'){ st = 'burn'; burn = 1; B.burn(0.6); if (late < 0.6) sfx(180, 1.2, 'sawtooth', 0.02, 90); }
      if (what === 'go'){ st = 'go'; up = 1; if (him){ him.target.vis.position.y = 0; const [x1, z1] = at2(A, [D.stair[0], null, D.stair[1]]); him.walk = { x0: him.g.position.x, z0: him.g.position.z, x1, z1, k: 0, t: 5 }; inTheHand(him.target.rig, O.lamp.g, -0.62); lamp = true; } }
    },
    wait(){
      if (said) return false;
      if (!ch){ give(answer(D.choice) || 'took'); return false; }
      const k = askTwo(W, 1 / 60); if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); }
      return !said;
    },
    step(dt){
      B.step(dt); held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null;
      if (him){ him.busy = !up; him.talk = S.speaker === 'THE LAMPLIGHTER'; him.look = up ? null : playerPos(); stepFigure(him, dt); if (!up){ kneel(him); onHeels(him); him.target.rig.head.rotation.x = st === 'burn' ? 0.1 : -0.25; } }
      if (lamp && N.light) O.lamp.g.getWorldPosition(N.light.position);   // (it goes with whoever kept it)
      if (burn && Math.random() < dt * 14) sparks(inFrame(A, (Math.random() - 0.5) * 0.8, D.h || 1.3, (Math.random() - 0.5) * 0.5, _p), 0xff9a40, 1, 0.9, { life: 0.9, size: 0.12 });
      if (S.mine){ const eye = inFrame(A, D.lamplighter[0], 1.2, D.lamplighter[2], new THREE.Vector3()); player.touch = st === 'take' ? { at: inFrame(A, 0.1, 1.2, 0.25, _p).clone(), look: inFrame(A, 0, 1.2, 0, new THREE.Vector3()), lean: 0.2, elbow: 0.3 } : { look: st === 'burn' ? inFrame(A, 0, 1.2, 0, new THREE.Vector3()) : eye }; }
    },
    end(){ dropTwo(); shared.sceneAsk = null; B.dispose(); dropFigure(him); player.touch = null; if (!said && ch){ settleChoice(ch, 'took'); said = 'took'; } N.took = said || answer(D.choice); O.book.visible = O.lamp.g.visible = false; if (N.light){ releasePoolLight(N.light); N.light = null; } N.gone = true; },
  };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});

/* ---------- at the gate ---------- */
sceneBook('seven', (_, S) => {
  const A = frameOf(SEVEN.at), key = answer('daybook') || 'took', D = { ...SEVEN, beats: [...SEVEN.open, ...SEVEN.mid[key], ...SEVEN.close] };
  const [hx, , hz] = SEVEN.her, her = makeFigure('ILSA VENN', ...at2(A, [hx, null, hz]), A.yaw, { scene: true }), bk = key === 'took' && player.rig && shared.other && shared.other.book;
  if (bk){ inTheHand(player.rig, bk, -0.3); bk.rotation.z = Math.PI / 2; }   // (what she asks about)
  return {
    D, A,
    step(dt){ if (her){ her.talk = S.speaker === 'ILSA VENN'; her.look = playerPos(); stepFigure(her, dt); } if (S.mine) player.touch = { look: inFrame(A, hx, 1.9, hz, _p).clone() }; },
    end(){ dropFigure(her); if (bk) bk.removeFromParent(); player.touch = null; },
  };
});

const SCENES = ['daybook', 'lamplight', 'seven'];
export function clearOtherDoor(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); for (const l of [N.light, N.fire]) if (l) releasePoolLight(l); N = FRESH(); player.touch = null;
}
export function skipOtherDoor(kind){
  if (!['under', 'daybook', 'seven'].includes(kind)) return false;
  if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); N.st = 'over'; return true;
}
export const otherSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const otherDoorApi = { state: otherState };   // tests (window.GAME.otherDoor)
