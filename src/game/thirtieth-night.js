// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE THIRTIETH NIGHT, played (data/thirtieth-night.js has the mission, the words and the lenses). The ground is the farmhouse eight years
// on (world/arenas/farmhouse.js `later`), with the cell under the academy behind it while that is played (world/arenas/vael-cell.js):
//   sitwith    the cell: the lamp, some water, and 'vaeltells', the two of you sat down
//   guardhim   the lights are out and they come down the passage. He says which door before it opens
//   farmdoor   the road up to the house, its door, the lamp on the table and the wall you wrote on
//   farmwall   round the back: the other row of marks, and 'farmask', where you are asked (`wall`)

import * as THREE from 'three';
import { G, shared, player, solids, keys } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase, bladeLit } from '../player/holster.js';
import { sitRig } from '../player/anim/sit.js';
import { headTo } from '../player/anim/kneel.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { keepDark, fadeTo } from '../world/doorway.js';
import { solidsChanged } from '../world/collision.js';
import { FARM } from '../world/arenas/farmhouse.js';
import { CELL } from '../world/arenas/vael-cell.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall, workFill, workHeld } from './handwork.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { answer } from './choices.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { THIRTY_ID, HUD, WORDS, WHERE, WATCH, GUARD, STEPS, MARKS, TELLS, WALL } from '../data/thirtieth-night.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindThirtieth(api){ API = { ...API, ...api }; }
const TAG = 'thirty', VAEL = 'MASTER VAEL', SCENES = ['vaeltells', 'farmask'], KINDS = ['sitwith', 'guardhim', 'farmdoor', 'farmwall'], A = { x: 0, y: 0, z: 0, yaw: 0 };
const FRESH = () => ({ on: false, i: -1, st: '', t: 0, k: 0, said: {}, vael: null, mark: null, markAt: null, lamp: null, lit: 0, want: 0, at: null, strip: null, power: true, cup: 0, wave: 0, called: false, sent: 0, dark: 0, door: 0, swing: 0, counted: 0, comm: null });
let N = FRESH(), cap = null;
export const thirtiethState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, smooth = (k) => k * k * (3 - 2 * k);
function setMark(at, size = 0.7){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0.06, API.color(), size)) : null; }
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); };
function caption(words){ if (cap) cap.remove(); cap = null; if (!words) return; cap = document.body.appendChild(document.createElement('div')); cap.id = 'homeplace'; for (const s of words) cap.appendChild(document.createElement('div')).textContent = s; }
function stand(x, z, yaw){ const p = playerPos(); p.set(x, 0, z); player.vy = 0; player.grounded = true; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.faceYaw = player.group.rotation.y = G.yaw = yaw; G.pitch = 0.02; }

/* ---------- where everything is, part by part ---------- */
const dropVael = () => { if (N.vael) dropFigure(N.vael); N.vael = null; };
function vaelSits(){
  if (N.vael) return N.vael; const B = CELL.bench, F = makeFigure(VAEL, B.x, B.z + 0.1, 0.35, { scene: true, empty: true }); if (!F) return null;
  if (F.target.saberHand) F.target.saberHand.visible = false; F.busy = true; N.vael = F; return F;
}
function lampAt(at){ N.at = at; const F = shared.farm; if (F && at) F.lamp.g.position.set(...at); }
function shutDoor(on){ const q = shared.farm && shared.farm.shut; if (!q) return; const i = solids.indexOf(q); if (on === i >= 0) return; if (on) solids.push(q); else solids.splice(i, 1); solidsChanged(); }
function place(i){
  const F = shared.farm; if (!F || !F.cell) return; const inCell = i < 2; F.cell.show(inCell); N.k = 0;
  if (inCell){ vaelSits(); lampAt(CELL.lamp); N.power = i === 0; N.want = i ? 1 : 0; F.cell.lights(i === 0, i === 1); N.door = 0; shutDoor(true); }
  else { dropVael(); N.power = false; F.chalk.set(30); F.marks.set(27); lampAt(STEPS.down); if (i === 2){ N.want = N.lit = 0; N.door = 0; shutDoor(true); } else { N.want = N.lit = 1; N.door = 1; shutDoor(false); } }
}
export function updateThirtieth(dt, def, i){
  const F = shared.farm; if (!def || def.id !== THIRTY_ID || !F || !F.cell) return;
  if (!N.on){ N.on = true; N.lamp = holdPoolLight(0xffb060, 0, 18); N.strip = holdPoolLight(0xffd8b0, 0, 26); }
  if (N.i !== i){ N.i = i; if (!inHand()) place(i); }
  if (!(dt > 0)) return; const h = playerPos(), t = G.gt, cell = i < 2 && N.st !== 'gone';
  // the lens stays in whichever room you are in
  const R = CELL.room, H = CELL.hall; shared.room = cell ? h.z < R.z + R.hz ? { x: R.x, z: R.z + 0.2, hx: R.hx - 0.3, hz: R.hz - 0.1 } : { x: H.x, z: H.z, hx: H.hx - 0.3, hz: H.hz - 0.3 } : Math.abs(h.x) < FARM.hx && Math.abs(h.z) < FARM.hz ? { hx: FARM.hx - 0.3, hz: FARM.hz - 0.3 } : null;
  N.lit += clamp(N.want - N.lit, -dt * 4, dt * 1.6); const k = clamp(N.lit, 0, 1) * (1 + Math.sin(t * 11.3) * 0.035 + Math.sin(t * 27.1) * 0.025); F.lamp.set(k);
  if (N.lamp && N.at){ N.lamp.position.set(N.at[0], N.at[1] + 0.75, N.at[2] + (cell ? 0.5 : 0)); N.lamp.intensity = (cell ? 15 : 22) * k; }
  if (N.strip && !cell && i === 2){   // the moon, on the front of it; and inside, what the lamp throws on the wall you wrote on
    const inside = shared.room != null; N.strip.color.setHex(inside ? 0xffb868 : 0x86a8e0); if (inside) N.strip.position.set(FARM.chalk.x + 1.2, 2.6, -FARM.hz + 3.2); else N.strip.position.set(FARM.door.x + 3, 4.6, FARM.hz + 5.5); N.strip.intensity = inside ? 11 * k : 34;
  } else if (N.strip){ const lit = cell && N.power; N.strip.color.setHex(cell ? N.power ? 0xffd8b0 : 0xff4a28 : 0x86a8e0); N.strip.position.set(cell ? clamp(h.x, -7, 7) : MARKS[0] + 0.6, cell ? 3.3 : 3.6, cell ? H.z + 0.6 : MARKS[2] - 3.4); N.strip.intensity = lit ? 26 : cell ? 7 + 2 * Math.sin(t * 5) : i === 3 ? 13 : 0; }
  N.swing += clamp(N.door - N.swing, -dt * 1.1, dt * 0.75); F.door.rotation.y = smooth(clamp(N.swing, 0, 1)) * 1.75;
  if (N.vael && cell) stepVael(dt);
}
function stepVael(dt){
  const F = N.vael, h = playerPos(), R = F.target && F.target.rig, down = player.sit ? 1.55 : 1.9; F.talk = commsSpeaker() === VAEL; F.look = V3(h.x, down, h.z); stepFigure(F, dt); F.g.position.y = 0; if (!R) return;   // (the ground under him is the bench, as far as the walls know)
  sitRig(R, F.target.vis, CELL.bench.h, 1, { size: F.g.scale.x || 1, lean: 0.12 });
  if (h.z < CELL.hall.z || F.talk) headTo(R, V3(h.x, down, h.z), 0.9); else R.head.rotation.x = 0.28;
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.2, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; atEase(); if (!playInHand(id)) N.t = 1; }
const sceneOver = () => { if (N.st !== 'scene') return false; if (!inHand() && N.t > 0.4) N.st = 'over'; return true; };
// one thing to do: true once it is done
function job(id, q, dt, eye){
  setMark(q.at, 0.55); setObjectiveHud({ title: q.hud, status: '', frac: null }); offerWork({ id, x: q.at[0], z: q.at[1], r: q.r, kind: q.kind, what: q.what, time: q.time });
  const held = q.kind === 'hold' && workHeld(id); player.touch = held && eye ? { at: V3(...eye), look: V3(...eye), lean: 0.1, elbow: 0.4 } : null; if (held && eye){ const p = playerPos(); player.faceYaw = Math.atan2(eye[0] - p.x, eye[2] - p.z); }
  if (q.what === 'lightlamp') N.want = held ? 0.08 + 0.12 * Math.max(0, Math.sin(N.t * 23)) : 0;
  if (!takeCall(id)) return false; player.touch = null; setMark(null); return true;
}
const lamped = () => { N.want = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); };

/* ---------- sit up with him ---------- */
const ACTS = {
  lit: lamped,
  cup(){ N.cup = 1; const c = shared.farm.cell.cup; c.visible = false; SFX.knock(V3(...CELL.jug), 'metal', 0.25); },
  give(){ const c = shared.farm.cell.cup, B = CELL.bench; c.visible = true; c.position.set(B.x + 0.75, B.h + 0.06, B.z + 0.1); SFX.knock(V3(B.x, 0.6, B.z), 'wood', 0.2); },
};
export const SIT_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'sit'; N.t = 0; N.k = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); if (N.t > 0.8) once('start', WORDS.start); const q = WATCH[N.k]; if (N.t < 0.6) return false;
    if (N.k > 0 && q.act !== 'cup' && q.act !== 'give' && commsBusy()){ setMark(null); setObjectiveHud(null); return false; }   // (he is talking: nobody is asked to sit down over it)
    if (!job('sw' + N.k, q, dt, q.what === 'lightlamp' ? [CELL.lamp[0], CELL.lamp[1] + 0.3, CELL.lamp[2]] : null)) return false;
    if (q.act === 'sit'){ staged('vaeltells'); return false; } if (ACTS[q.act]) ACTS[q.act](); if (q.say) say(q.say); N.k++; return false;
  },
});
sceneBook('vaeltells', (_, S) => {
  const D = TELLS, v = vaelSits(); if (!v) return null; const size = player.group.scale.x || 1; N.want = 1;
  return { D, A,
    act(what, late){ if (what === 'dark'){ N.power = false; shared.farm.cell.lights(false, true); if (late < 0.5){ sfx(120, 0.9, 'sawtooth', 0.05, 30); sfx(60, 1.4, 'sine', 0.05, 24); } } },
    step(){ v.talk = S.speaker === VAEL; if (!S.mine) return; player.sit = { high: CELL.crate.h, now: true, lean: 0.14, size }; player.touch = { look: S.shot === 'lamp' ? V3(CELL.lamp[0], CELL.lamp[1] + 0.2, CELL.lamp[2]) : V3(CELL.bench.x, 1.55, CELL.bench.z), lean: 0 }; },
    end(){ player.sit = player.touch = null; player._sit = 0; N.power = false; shared.farm.cell.lights(false, true); } };
});

/* ---------- nobody comes in ---------- */
function thump(side){ const x = GUARD.from[side] > 0 ? CELL.ends : -CELL.ends; SFX.heavy(V3(x, 1.2, CELL.hall.z)); G.shake = Math.max(G.shake, 0.12); const q = shared.farm.cell.doors.find(d => d.s === Math.sign(x)); if (q) q.l.material.color.setHex(0xffe0a0); }
export const GUARD_KIND = kind({
  cue: 'battle', music: () => ({ urgency: 0.45 + 0.1 * Math.min(4, hostilesAlive()), danger: true, focus: true }),
  begin(o, s){ s.on = true; N.st = 'guard'; N.t = 0; N.wave = 0; N.called = false; N.gapT = GUARD.first; setMark(null); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; const up = hostilesAlive() + G.spawnQueue.length, W = GUARD.waves; if (N.t > 0.5) once('dark', WORDS.dark);
    if (N.st === 'after'){ setObjectiveHud({ title: HUD.last, status: '', frac: 1 }); return N.t > 1 && !commsBusy() && player.grounded; }
    N.gapT -= dt; setObjectiveHud({ title: o.title, status: up ? '' : HUD.last, frac: N.wave / W.length, warn: up > 0 });
    if (N.wave >= W.length){ if (!up && N.gapT < -1.5){ N.st = 'after'; N.t = 0; atEase(); once('over', WORDS.over); } return false; }
    if (up > (N.wave === 3 ? 0 : 1) || N.gapT > 0) return false; const w = W[N.wave], sides = ['left', 'right'].filter(q => w[q]);
    if (!N.called){ N.called = true; N.gapT = GUARD.lead; say([{ who: VAEL, say: w.call }]); return false; }
    for (const q of sides){ let n = 0; thump(q); API.send(w[q], () => ({ x: GUARD.from[q] - Math.sign(GUARD.from[q]) * (n % 2) * 0.9, z: CELL.hall.z + (n++ - 1) * 1.6 })); }
    N.wave++; N.called = false; N.gapT = GUARD.lead + 1.4; return false;
  },
});

/* ---------- the farmhouse ---------- */
export const FARMROAD_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'black'; N.t = 0; setMark(null); setObjectiveHud(null); atEase(); keepDark(true); caption(WHERE.road); },
  update(o, s, dt){
    N.t += dt; const R = STEPS.road; if (N.st === 'over') return true;
    if (N.st === 'black'){ if (N.t < 0.2) return false; if (!N.said.stood){ N.said.stood = true; stand(...R.from); atEase(); } if (N.t < WHERE.secs) return false; keepDark(false); fadeTo(0, 1.3); setTimeout(() => caption(null), 900); N.st = 'road'; N.t = 0; return false; }
    pulse(dt); if (N.t > 1.6) once('road', WORDS.road);
    if (N.st === 'road'){
      if (far(R.door) > 5){ setMark(R.door); setObjectiveHud({ title: HUD.door, status: '', frac: null }); return false; }
      if (job('fdoor', { at: R.door, r: R.r, kind: 'hold', what: 'forcedoor', time: 1.4, hud: HUD.force }, dt, [FARM.door.x + 0.5, 1.4, FARM.hz + 0.2])){ N.door = 1; shutDoor(false); SFX.heavy(V3(FARM.door.x, 1.2, FARM.hz)); N.st = 'lamp'; N.t = 0; } return false;
    }
    if (N.st === 'lamp'){ if (Math.abs(playerPos().z) < FARM.hz - 0.4) once('inside', WORDS.inside); const L = STEPS.lamp; if (job('flamp', { ...L, kind: 'hold', what: 'lightlamp', time: 2.2, hud: HUD.relight }, dt, [STEPS.down[0], STEPS.down[1] + 0.3, STEPS.down[2]])){ lamped(); say(WORDS.relight); N.st = 'wall'; N.t = 0; } return false; }
    if (N.st === 'wall'){ if (commsBusy() || N.t < 0.8){ setMark(null); return false; } if (job('fwall', { ...STEPS.wall, kind: 'call', what: 'lookwall', hud: HUD.wall }, dt)){ say(WORDS.wall); N.st = 'told'; N.t = 0; } return false; }
    setObjectiveHud(null); return N.t > 1 && !commsBusy();
  },
});
export const BACK_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'round'; N.t = 0; N.k = 0; N.counted = 0; keepDark(false); caption(null); atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); const at = STEPS.round;
    if (N.st === 'round'){ setMark(at); setObjectiveHud({ title: HUD.round, status: '', frac: null }); if (far(at) < 4 && playerPos().z < -FARM.hz) { N.st = 'count'; N.t = 0; } return false; }
    if (playerPos().z > MARKS[2] - 1.8 && bladeLit()) atEase();   // (this close a lit blade would cut the wall: nobody counts chalk like that)
    if (commsBusy() && N.k){ setMark(null); player.touch = null; setObjectiveHud(null); return false; }
    const C = STEPS.counts[N.k]; if (!C){ if (N.t > 0.6) staged('farmask'); return false; }
    const id = 'count' + N.k, f = workFill(id), n = C.from + (C.to - C.from) * f, x = C.x + 0.55 - 1.1 * f, done = job(id, { at: C.at || (C.at = [C.x, MARKS[2] - STEPS.off]), r: 1.15, kind: 'hold', what: 'countmarks', time: STEPS.time, hud: HUD.count }, dt, [x, 2.05, MARKS[2] - 0.04]);
    if (workHeld(id) && Math.floor(n) > N.counted){ N.counted = Math.floor(n); sfx(300 + 6 * N.counted, 0.05, 'triangle', 0.02, 260); }
    setObjectiveHud({ title: HUD.count, status: String(N.counted || ''), frac: null });
    if (done){ N.counted = C.to; say(WORDS.counts[N.k]); N.k++; N.t = 0; } return false;
  },
});

/* ---------- the outside of the wall ---------- */
sceneBook('farmask', (_, S) => {
  const D = WALL, ch = sceneChoice(D.choice), W = ch && twoWays(ch, D.ways); let st = '', said = null, held = false, where = 'wall', go = 0, out = 0;
  N.want = 1; lampAt(FARM.lamp);   // (in the window again, for the last of it)
  return { D, A, get noSkip(){ return st === 'ask' || held; }, skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what, late){
      if (what === 'ask') st = 'ask';
      if (what === 'gate'){ where = 'gate'; if (S.me) S.stand(...D.gate); }
      if (what === 'out') out = 0.001;   // (you took it with you)
      if (what === 'sill' && !N.comm){ const m = N.comm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.1), new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.5, roughness: 0.4, emissive: 0x401008 })); m.userData.noBake = true; m.position.set(...D.sill); shared.arenaGroup.add(m); }
      if (what === 'go') go = 0.001;
    },
    wait(){ if (said) return false; if (!ch){ give(answer(D.choice) || 'back'); return false; } const k = askTwo(W, 1 / 60); if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); } return !said; },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null; if (out && (out += dt) > 1.1){ out = 0; N.want = 0; sfx(300, 0.4, 'sine', 0.03, 90); } if (!S.mine) return;
      if (go){ go += dt; S.stand(D.gate[0], null, D.gate[2] + Math.min(5, go * 1.5), 0); }
      player.touch = { look: where === 'gate' ? V3(D.gate[0], 1.8, D.gate[2] + 12) : S.shot === 'you' && S.speaker !== 'YOU' ? V3(MARKS[0], 1.6, MARKS[2]) : V3(MARKS[0], 2.5, MARKS[2]) };
    },
    end(){ dropTwo(); shared.sceneAsk = null; player.touch = null; if (!said && ch){ settleChoice(ch, 'back'); said = 'back'; } } };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});

export function clearThirtieth(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropVael(); caption(null); if (N.lamp) releasePoolLight(N.lamp); if (N.strip) releasePoolLight(N.strip); if (N.comm && N.comm.parent) N.comm.parent.remove(N.comm);
  N = FRESH(); shared.room = null; player.touch = player.sit = null; keepDark(false); fadeTo(0, 0.4);
}
export function skipThirtieth(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); caption(null); keepDark(false); fadeTo(0, 0.3); player.touch = player.sit = null; N.st = 'over'; return true; }
export const thirtiethSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const thirtiethApi = { state: thirtiethState, spot: thirtiethSpot, place };   // tests (window.GAME.thirtieth)
