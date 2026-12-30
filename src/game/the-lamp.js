// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAMP: the prologue of CROSSED OUT, played (data/the-lamp.js has the nights, the words and the lenses; the house is
// world/arenas/farmhouse.js, and hands over what moves in it as shared.farm). One objective, `lamp`, holds all of it, so nothing is
// called out between one night and the next: it goes dark, and it is another night.
//
//   dark    the black, with which night it is on it · scene   a scene in your hands (game/in-hand.js)
//   do      what there is to do, one thing after another · out   the light going, into the next · title   the end of it
//
// A child has nothing to fight with: shared.child leaves the walk, the look and F, and nothing else
// (engine/input.js), for as long as you are Six at twelve (game/tavi-trial.js dressAs).

import { G, shared, player, sixRun } from '../state.js';
import { clamp, V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { syncHolster } from '../player/holster.js';
import { sitRig } from '../player/anim/sit.js';
import { headTo } from '../player/anim/kneel.js';
import { handTo } from '../player/anim/touch.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { keepDark, fadeTo } from '../world/doorway.js';
import { FARM } from '../world/arenas/farmhouse.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workFill, workHeld } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { comms, commsBusy, dropComms } from './story.js';
import { castBody, stepBody, dropBody } from './bodies.js';
import { LAMP_ID, LAMP_CFG as CFG, LAMP_WHO, LAMP_TITLE, LAMP_SCENES as SC, SPOTS, NIGHTS } from '../data/the-lamp.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindLamp(api){ API = { ...API, ...api }; }
const TAG = 'lamp', FRESH = () => ({ on: false, i: -1, k: 0, st: '', t: 0, asked: false, chalk: 0, lit: 0, want: 0, cover: 0, dying: 0, down: 0, near: null, low: 1, patrol: -1, door: 0, swing: 0, mark: null, light: null, beam: null });
let N = FRESH();
export const lampState = () => N;
const night = () => NIGHTS[N.i], smooth = (k) => k * k * (3 - 2 * k), A = { x: 0, y: 0, z: 0, yaw: 0 };
const say = (lines) => comms(lines.map(l => ({ who: l.who, say: l.say })), { now: true, brisk: true, tag: TAG });

/* ---------- the words over the black ---------- */
let cap = null;
function caption(words, title = false){
  if (cap) cap.remove(); cap = null; if (!words) return;
  cap = document.body.appendChild(document.createElement('div')); cap.id = title ? 'lamptitle' : 'homeplace'; for (const s of words) cap.appendChild(document.createElement('div')).textContent = s;
}
function stand(x, z, yaw){ const p = playerPos(); p.set(x, 0, z); player.vy = 0; player.grounded = true; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.faceYaw = player.group.rotation.y = G.yaw = yaw; G.pitch = 0.02; }

/* ---------- one night after another ---------- */
const go = (st) => { N.st = st; N.t = 0; };
function open(i){
  N.i = i; N.k = 0; N.asked = false; N.patrol = -1; N.cover = N.dying = 0; N.door = N.swing = 0; dropMark();
  if (i >= NIGHTS.length){ go('title'); caption(sixRun() ? LAMP_TITLE.slice(0, 1) : LAMP_TITLE, true); return; }
  const n = night(); keepDark(true); setObjectiveHud(null); caption(n.where || null);
  N.chalk = n.count ? n.count[0] : n.n - 1; N.want = N.lit = n.lit || n.count ? 1 : 0;
  const [x, z, yaw] = n.from || [FARM.bed.x - 1.5, FARM.bed.z + 1.2, 0]; stand(x, z, yaw); go('dark');
}
const dropMark = () => { if (N.mark) API.unmark(N.mark); N.mark = null; };
function lift(){ keepDark(false); fadeTo(0, CFG.up); N.capT = 1.6; }
function scene(id){ go('scene'); setObjectiveHud(null); dropMark(); N.scene = id; if (!playInHand(id, N.i)) N.scene = null; }
// a step is done: what comes of it
function done(st){
  if (st.act && ACTS[st.act]) ACTS[st.act]();
  if (st.say) say(st.say);
  N.k++; N.asked = false; N.t = 0; dropMark();
  if (st.act === 'sleep'){ go('out'); setObjectiveHud(null); fadeTo(1, CFG.out); }
  else if (st.scene) scene(st.scene);
}
const at = (k) => V3(...SPOTS[k].eye);
const steps = (n, gap, x, z) => { for (let i = 0; i < n; i++) setTimeout(() => { if (N.on){ SFX.knock(V3(x, 0.1, z - i * 0.5), 'wood', 0.16); sfx(70, 0.09, 'sine', 0.05, 48); } }, i * gap * 1000); };
const ACTS = {
  lit(){ N.want = night().glow || 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); },
  marked(){ N.chalk = night().n; },
  steps(){ steps(4, 0.55, 4.2, 12); },
  patrol(){ N.patrol = 0; sfx(48, 5.5, 'sawtooth', 0.045, 74); sfx(96, 5.5, 'sine', 0.035, 60); },
  covered(){ N.cover = 1; N.gone = 0; },
  dies(){ N.dying = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); },
  dead(){ N.want = 0; },
};

export const LAMP_KIND = {
  cue: 'calm',
  music: () => ({ urgency: N.patrol >= 0 && N.cover < 1 ? 0.35 : 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; open(0); },
  update(o, s, dt){
    N.t += dt; const n = night();
    if (N.st === 'over') return true;
    if (N.st === 'title'){ if (N.t < CFG.end) return false; go('over'); return true; }   // (it stays black: the results come up over it)
    if (N.st === 'dark'){
      if (N.t < (n.where ? CFG.card : 0.5)) return false;
      if (n.count) scene('lamp-count'); else if (n.scene) scene(n.scene); else { lift(); go('do'); }
      return false;
    }
    if (N.st === 'scene'){
      if (inHand() === N.scene && N.scene) return false;
      const was = N.scene; N.scene = null;
      if (n.count || was === n.after){ open(N.i + 1); return false; }
      go('do'); return false;
    }
    if (N.st === 'out'){ if (N.t > CFG.out + 0.25 && !commsBusy()) open(N.i + 1); return false; }
    // what there is to do
    const st = n.steps[N.k];
    if (!st){ if (N.t > 1.6 && !commsBusy()) scene(n.after); return false; }
    if (N.t < (st.wait || CFG.gap)) { if (st.wait && st.from && !N.asked){ N.asked = true; ACTS[st.from](); } setObjectiveHud(null); return false; }
    if (st.from && !N.asked){ N.asked = true; ACTS[st.from](); }
    const P = SPOTS[st.at], [x, z] = P.at, id = TAG + N.i + '.' + N.k;
    if (!N.mark) N.mark = API.mark(makeBeacon(x, z, 0.06, API.color(), 0.55));
    pulseMarker(N.mark, dt, G.gt);
    setObjectiveHud({ kicker: 'NIGHT ' + n.n, title: st.hud, status: '', frac: null });
    offerWork({ id, x, z, r: P.r, kind: st.kind, what: st.what, time: st.time });
    // a hand to it, and what it is doing to it
    const held = st.kind === 'hold' && workHeld(id), f = st.kind === 'hold' ? workFill(id) : 0;
    if (held){ const e = at(st.at), p = playerPos(); player.faceYaw = Math.atan2(e.x - p.x, e.z - p.z); if (st.at === 'wall'){ const [cx, cy] = strokeAt(n.n - 1, f); e.set(cx, cy, -FARM.hz + 0.06); } player.touch = { at: e, look: e, lean: 0.1, elbow: 0.4 }; }
    else player.touch = null;
    if (st.what === 'markwall') N.chalk = n.n - 1 + f;
    if (st.what === 'lightlamp' && !N.dying) N.want = held ? 0.08 + 0.12 * Math.max(0, Math.sin(N.t * 23)) : 0;
    if (st.what === 'coverlamp') N.cover = f;
    if (takeCall(id)){ player.touch = null; done(st); }
    return false;
  },
};
// where stroke i is on the wall, f of the way down it (world/arenas/farmhouse.js chalkWall draws them)
function strokeAt(i, f){ const C = FARM.chalk, g = Math.floor(i / 5), q = i % 5, X = 40 + g % 5 * 196 + (q < 4 ? q * 34 : -20 + 148 * f), Y = 30 + Math.floor(g / 5) * 220 + (q < 4 ? 146 * f : 128 - 102 * f); return [C.x - C.w / 2 + X / 1024 * C.w, C.y + C.h / 2 - Y / 452 * C.h]; }

/* ---------- every frame of the mission: the lamp and what it lights, the door, the wall ---------- */
export function updateLamp(dt, def){
  if (!def || def.id !== LAMP_ID || !shared.farm) return;
  if (!N.on){ N.on = true; document.body.classList.add('child'); keepDark(true); if (shared.opening) shared.opening.stop(); N.light = holdPoolLight(CFG.light.color, 0, CFG.light.reach); N.beam = holdPoolLight(CFG.moon.color, 0, 16); }
  shared.heldPace = CFG.pace; if (!player.stowed || !player.unlit){ player.unlit = player.stowed = true; player.holstered = false; player.reach = null; syncHolster(); }
  if (player.saberHand) player.saberHand.scale.setScalar(0.001);
  if (cap && cap.id === 'homeplace' && N.capT > 0 && (N.capT -= dt) <= 0) caption(null);
  const F = shared.farm, n = night() || {}, t = G.gt;
  if (N.dying > 0){ N.dying -= dt * 0.75; N.want = N.dying > 0.62 ? 0.7 : N.dying > 0 ? 0.4 * N.dying + 0.1 * Math.sin(t * 31) : 0; if (N.dying <= 0){ N.dying = 0; sfx(300, 0.4, 'sine', 0.03, 90); } }
  if (N.cover >= 1 && N.patrol >= 0){ N.gone += dt; if (N.gone > 1.4){ N.cover = 0; N.patrol = -1; } }
  N.lit += clamp(N.want - N.lit, -dt * 4, dt * 1.6);
  const flick = 1 + Math.sin(t * 11.3) * 0.035 + Math.sin(t * 27.1) * 0.025, k = clamp(N.lit, 0, 1);
  F.lamp.set(k * flick * (1 - N.cover * 0.75));
  const at = N.down || FARM.lamp, by = N.near || at; F.lamp.g.position.set(...at);   // (in the window, or on the table)
  if (N.light){ const [x, y, z] = by; N.light.position.set(x, y + 0.6, z - (N.down ? 0 : 0.2)); N.light.intensity = CFG.light.I * (N.down ? 0.75 : 1) * N.low * k * flick * (1 - N.cover * 0.93); }
  // the moon through the window, or a searchlight going over the house
  if (N.beam){
    if (N.patrol >= 0){ N.patrol += dt; const u = (N.patrol * 0.34) % 1; N.beam.color.setHex(0xe8f2ff); N.beam.position.set(10 - u * 17, 2.6, FARM.hz + 1.6); N.beam.intensity = 40 * Math.sin(u * Math.PI) ** 2; }
    else { N.beam.color.setHex(CFG.moon.color); N.beam.position.set(FARM.window.x - 0.5, 2.6, 2.6); N.beam.intensity = CFG.moon.I * (1 - 0.6 * k); }
  }
  F.chalk.set(N.chalk); F.who.visible = !!n.gate;
  N.swing += clamp(N.door - N.swing, -dt * 1.1, dt * 0.75); F.door.rotation.y = smooth(clamp(N.swing, 0, 1)) * 1.75;
}

/* ---------- the scenes ---------- */
const legs = (F, pts, speed) => { F.route = pts.map(p => [...p]); F.pace = speed; };
function stride(F){ if (!F.route || F.walk && F.walk.k < 1) return; const q = F.route.shift(); if (!q){ F.route = null; F.walk = null; return; } const p = F.g.position, d = Math.hypot(q[0] - p.x, q[1] - p.z); F.walk = { x0: p.x, z0: p.z, x1: q[0], z1: q[1], k: 0, t: Math.max(0.2, d / F.pace) }; }
const plant = (F, x, z, yaw) => { F.route = F.walk = null; F.g.position.set(x, 0, z); if (yaw != null) F.g.rotation.y = yaw; };
const face = (F, x, z, dt) => { if (F.walk) return; const p = F.g.position, d = Math.atan2(x - p.x, z - p.z) - F.g.rotation.y; F.g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 5); };

// THE JEDI, going
sceneBook('lamp-left', (_, S) => {
  const D = SC.left, K = D.marks, F = castBody(LAMP_WHO.jedi, ...K.him, Math.PI / 2); let gone = false;
  return { D, A, ready: true, begin: lift,
    act(what, late){
      if (what === 'go'){ N.door = 1; legs(F, [K.way, K.door], D.pace); if (late < 0.4) SFX.knock(V3(FARM.door.x, 1.4, FARM.hz), 'wood', 0.35); setTimeout(() => { if (N.on && inHand() === 'lamp-left') legs(F, [K.door, K.out, K.away], D.pace); }, 2100); }
      if (what === 'gone'){ gone = true; F.g.visible = false; N.door = 0; if (late < 0.4) setTimeout(() => SFX.knock(V3(FARM.door.x, 1.4, FARM.hz), 'wood', 0.6), 700); }
    },
    step(dt){ const p = playerPos(); stride(F); if (!gone && !F.walk && !F.route) face(F, p.x, p.z, dt); stepBody(F, dt, { look: S.shot === 'lamp' ? { x: FARM.lamp[0], y: FARM.lamp[1] - 2, z: FARM.lamp[2] } : F.walk ? null : { x: p.x, y: p.y - 0.4, z: p.z }, talk: S.speaker === LAMP_WHO.jedi });
      if (S.mine) player.touch = { look: S.shot === 'lamp' ? V3(...FARM.lamp) : gone || F.walk ? V3(FARM.door.x, 1.4, 5) : V3(F.g.position.x, 2.3, F.g.position.z) }; },
    end(){ player.touch = null; dropBody(F); N.door = N.swing = 0; },
  };
});
// out of the window
sceneBook('lamp-look', (_, S) => ({ D: SC.look, A, ready: true, step(){ N.low = S.shot === 'you' ? 0.22 : 0.6; if (S.mine) player.touch = { look: V3(4.4, 1.9, 15) }; }, end(){ player.touch = null; N.low = 1; } }));
// the strokes going up, night after night
sceneBook('lamp-count', (i, S) => {
  const [a, b] = NIGHTS[i].count, said = NIGHTS[i].say, C = FARM.chalk, secs = 1.6 + said.length * 2.6, n = b - a; let gone = false;
  const beats = [{ shot: 'wall', for: 1.4 }, ...said.map(l => ({ ...l, shot: 'wall', for: 2.6 })), { shot: 'wall', for: 1.2 }];
  const mid = C.x - C.w / 2 + (b > 20 ? 1.9 : 1.15);
  return { A, ready: true, D: { gap: 0, you: [5.5, null, 2, 2.6], out: [4.6, -2.7, 0], beats, shots: { wall: { from: [mid + 0.8, C.y - 0.1, -FARM.hz + (b > 20 ? 3.4 : 2.9)], to: [mid + 0.1, C.y + 0.12, -FARM.hz], fov: 40, push: 0.2 } } }, begin(){ N.near = [mid + 1.5, 1.6, -FARM.hz + 2.6]; N.low = 0.55; lift(); },
    step(){ const u = clamp((S.t - 0.7) / secs, 0, 1) * n, w = Math.floor(u), f = clamp((u - w) * 2.2, 0, 1); N.chalk = Math.min(b, a + w + f); N.want = 0.55 + 0.45 * Math.abs(Math.cos(u * Math.PI)); if (!gone && S.t > secs + 0.9){ gone = true; fadeTo(1, 0.9); } },   // (the lamp down and up again: a night each)
    end(){ N.chalk = b; N.near = null; N.low = 1; }, };
});
// THE THIRTIETH NIGHT
sceneBook('lamp-thirty', (_, S) => {
  const D = SC.thirty, H = D.marks, F = castBody(LAMP_WHO.him, ...H.door, Math.PI), [hx, hz, hy] = FARM.chairs[D.seat], [yx, yz, yy] = FARM.chairs[D.yourSeat], look = V3(), size = player.group.scale.x || 1;
  let sat = false, both = false, inside = false, lampK = 0, k = 0; F.g.visible = false;
  const R = F.target && F.target.rig;
  return { D, A, ready: true,
    act(what, late){
      const now = late < 0.4;
      if (what === 'steps' && now) steps(5, 0.34, FARM.door.x, 12);
      if (what === 'open'){ N.door = 1; F.g.visible = true; if (now) SFX.knock(V3(FARM.door.x, 1.4, FARM.hz), 'wood', 0.3); }
      if (what === 'in'){ inside = true; F.g.visible = true; legs(F, [H.in], D.pace); }
      if (what === 'tolamp'){ N.door = 0; plant(F, ...H.near); legs(F, [H.lamp], D.pace); if (S.mine) S.stand(H.aside[0], null, H.aside[1], -0.7); }
      if (what === 'relight'){ F.route = F.walk = null; plant(F, ...H.lamp); lampK = 1; setTimeout(() => { if (N.on){ N.want = 1; sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.6, 'sine', 0.03, 180); } }, now ? 1300 : 0); }
      if (what === 'sit'){ sat = true; lampK = 0; N.want = 1; N.down = [H.down[0], FARM.table.h, H.down[1]]; if (S.mine) S.stand(H.byTable[0], null, H.byTable[1], -2.4); plant(F, hx, hz, hy); F.busy = true; if (now) sfx(120, 0.12, 'square', 0.02, 90); }
      if (what === 'both'){ both = true; if (S.mine) S.stand(yx, null, yz, yy); }
      if (what === 'black'){ keepDark(true); }
    },
    step(dt){
      stride(F); const p = playerPos(), lamp = FARM.lamp; k = clamp(k + (lampK ? dt * 1.6 : -dt * 2), 0, 1);
      const him = F.g.position, his = { x: p.x, y: p.y - (both ? 0.8 : 0.4), z: p.z };
      if (!sat && !F.walk && !F.route) face(F, lampK ? lamp[0] : p.x, lampK ? lamp[2] : p.z, dt);
      F.lay = sat && R ? () => { sitRig(R, F.target.vis, FARM.seat, 1, { size: F.scale, lean: 0.06 }); headTo(R, look.set(p.x, p.y + (both ? 1.58 : 1.9), p.z), 1); } : k > 0 && R ? () => { handTo(R, 1, look.set(lamp[0] - 0.05, lamp[1] + 0.3, lamp[2] - 0.1), smooth(k), 0.4); } : null;
      stepBody(F, dt, { look: lampK ? { x: lamp[0], y: lamp[1] - 2, z: lamp[2] } : his, talk: S.speaker === LAMP_WHO.him });
      if (!S.mine) return;
      player.sit = both ? { high: FARM.seat, now: true, lean: 0.12, size } : null;
      player.touch = { look: V3(inside || F.g.visible ? him.x : FARM.door.x, sat ? 1.9 : 2.5, him.z), lean: 0 };
      if (!both && !F.walk){ const d = Math.atan2(him.x - p.x, him.z - p.z); player.faceYaw = player.group.rotation.y += Math.atan2(Math.sin(d - player.group.rotation.y), Math.cos(d - player.group.rotation.y)) * Math.min(1, dt * 3); }
    },
    end(played){ player.sit = player.touch = null; player._sit = 0; dropBody(F); N.door = N.swing = 0; N.down = 0; if (played) keepDark(true); },
  };
});

/* ---------- away with it ---------- */
export function clearLamp(){
  if (!N.on) return; const id = inHand(); if (id && id.startsWith('lamp-')) clearInHand();
  dropMark(); dropComms(TAG); caption(null); releasePoolLight(N.light); releasePoolLight(N.beam); N = FRESH();
  shared.heldPace = 0; document.body.classList.remove('child'); player.touch = player.sit = null;
  player.unlit = player.stowed = false; if (player.saberHand) player.saberHand.scale.setScalar(1); syncHolster(); keepDark(false); fadeTo(0, 0.5);
}
export function skipLamp(kind){ if (kind !== 'lamp') return false; const id = inHand(); if (id && id.startsWith('lamp-')) clearInHand(); dropMark(); dropComms(TAG); caption(null); keepDark(false); fadeTo(0, 0.3); N.st = 'over'; return true; }
export const lampFrac = () => clamp(N.i / NIGHTS.length, 0, 1);
export const lampSpot = () => null;
// tests and pictures (window.GAME.lamp)
export const lampApi = { state: lampState, open: (n) => { const i = NIGHTS.findIndex(q => q.n === n); if (i >= 0){ if (inHand()) clearInHand(); dropComms(TAG); open(i); } }, nights: NIGHTS, spots: SPOTS, scenes: SC, house: FARM };
