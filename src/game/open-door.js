// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN DOOR (data/open-door.js has the words, the lenses, the places and what a lost stretch costs; the ground is
// world/arenas/longwater.js). The two battles are moving fronts (game/front.js) and the walker is Hoth's (game/walker.js). What is here:
//
//   THE PORT   a stretch held is a ship away, and its men go to the ones still fighting · the families walking up to the others
//   THE ROLL   who has been lost, by name, and whoever leads each stretch: they stand at its flag, and one left cut off too long is gone
//   TONE       every man with a chip stops, and Wick has a rifle on you: a scene in your hands (game/in-hand.js)
//   ROLL       the names read, and whose a dead General's lightsaber is
//
// The host decides who is lost and which ships are up, and says so ('port', game/story-wire.js); every screen draws the rest for itself.
// It is kept in G.story as it happens (fallen, roll, and 'lost' under each leader's key), so the words of the story pick by it; falling and
// trying an objective again puts back what stood when it began. At the end each Jedi's own profile keeps it, for the wall at home.

import * as THREE from 'three';
import { G, player, shared } from '../state.js';
import { clamp } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { patchSolids } from '../enemies/nav.js';
import { PORT } from '../world/arenas/longwater.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { loneHelmet } from '../world/find-props.js';
import { animateCivilian } from '../enemies/civilian.js';
import { bladeUnlit, toggleBlade } from '../player/holster.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { showBanner } from '../ui/banners.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { allies } from '../allies/squad.js';
import { startCall } from '../allies/battalion.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, dropComms } from './story.js';
import { castBody, stepBody, dropBody, unarm, visor } from './bodies.js';
import { drawBlade } from './cast.js';
import { frontSec, frontMore } from './front.js';
import { answer } from './choices.js';
import { sceneChoice, settleChoice, askInScene } from './campaign.js';
import { groupVote } from './group-choice.js';
import { profileOf, saveProfile } from './profile.js';
import { tell, onTold, follows } from './story-wire.js';
import { LOSS, LOSS_WORDS, rollOfNames, SHIPS, OPENS, TONE, ROLL, SEXTON, HINGE, WICK, NEEDLE, HOLLIS, SERA } from '../data/open-door.js';
import { SAYS, TONE_SIX, KNIGHT } from '../data/door-six.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff, muster(){} };
export function bindOpenDoor(api){ API = { ...API, ...api }; }
const TAG = 'opendoor', WIRE = 'port', HOLD = 0, TONES = 1, CHARGE = 2, WALKER = 3, ROLLS = 4;   // (the objectives, in their order)
const FRESH = () => ({ on: false, i: -1, t: 0, st: '', mark: null, gone: [false, false, false], seen: false, sec: [], leads: [], files: null, set: null, cut: false, humT: 0, tellT: 0, told: 0, row: null });
let N = FRESH(), SIX = false;   // (SIX: played by somebody who walked away from the other side, with their own words: data/door-six.js)
export const openDoorState = () => N;
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
const say = (L, o) => comms(L.map(([who, s]) => ({ who: who === 'CMD' ? cmd() : who, say: s })), { brisk: true, next: true, tag: TAG, ...o });

/* ---------- who is lost, as the story has it ---------- */
const KEYS = ['fallen', 'roll', 'sexton', 'needle', 'wick', 'hollis'];
let LOG = [];   // what stood as each objective began
const bits = () => Object.fromEntries(KEYS.filter(k => G.story && G.story[k] != null).map(k => [k, G.story[k]]));
function keep(b){ const s = { ...(G.story || {}) }; for (const k of KEYS) delete s[k]; G.story = { ...s, ...b }; }
export const lost = (key) => !!(G.story && G.story[key] === 'lost');
export const fallen = () => (G.story && G.story.fallen) || [];
export const cmd = () => lost('sexton') ? HINGE : SEXTON;
const chips = () => answer('chips') || 'stand';
function count(more){
  const b = { ...bits(), ...more }; b.roll = rollOfNames((b.fallen || []).length, ['sexton', 'needle', 'wick', 'hollis'].filter(k => b[k] === 'lost').length); keep(b); N.tellT = 0;
}
function mark(i, fresh){   // an objective begins: remember how things stood, or put them back
  if (!i){ LOG = []; keep({ roll: 'whole' }); } else if (fresh && LOG[i]) keep(LOG[i]);
  LOG[i] = bits(); N.sec = [0, 1, 2].map(() => ({ k: -1, top: 0, out: 0, warned: false }));
}
function watch(dt, phase){
  for (let j = 0; j < 3; j++){
    const f = frontSec(j), s = N.sec[j]; if (!f) continue;
    if (s.k < 0) s.k = s.top = f.k;
    if (f.k < s.k){
      const L = LOSS.names[j].filter(n => !fallen().includes(n)).slice(0, LOSS.falls[phase]);
      if (L.length){ count({ fallen: [...fallen(), ...L] }); say([['CMD', LOSS_WORDS.men(L.map(low))]]); }
    }
    s.k = f.k; s.top = Math.max(s.top, f.k);
    const who = LOSS.leads[phase][j]; if (f.k >= s.top || lost(who.key)){ s.out = 0; s.warned = false; continue; }
    const [x, z] = f.stand, h = nearHero(x, z).pos;
    s.out = Math.max(0, s.out + (Math.hypot(h.x - x, h.z - z) < LOSS.near ? -3 * dt : dt));
    if (!s.warned && s.out > LOSS.time - LOSS.warn){ s.warned = true; const w = LOSS_WORDS.warn(who.who, f.name); showBanner(w[0], w[1], 3.4, { kicker: f.name }); SFX.uiDeny(); }
    if (s.out > LOSS.time){ count({ [who.key]: 'lost' }); const w = LOSS_WORDS.gone(who.who); showBanner(w[0], w[1], 3.4, { kicker: f.name }); SFX.uiDeny(); }
  }
}
const low = (n) => n[0] + n.slice(1).toLowerCase();

/* ---------- the ships ---------- */
function lift(j, quiet){ if (!PORT.lift(j, quiet)) return; patchSolids(PORT.ships[j].solids); if (!quiet){ const s = PORT.ships[j]; if (s){ sfx(44, 3.4, 'sawtooth', 0.05, 82); sfx(88, 3, 'sine', 0.05, 150); } } }
function away(j){   // (every screen: its men go to the next ones)
  if (N.gone[j]) return; N.gone[j] = true; lift(j, false);
  if (N.i === HOLD) for (let k = 0; k < 3; k++) if (!N.gone[k]) frontMore(k, SHIPS.more / 2);
}
function ships(){
  for (const j of [0, 2]){ const f = frontSec(j); if (f && f.k >= 2 && !N.gone[j]){
    away(j); N.tellT = 0; const left = N.gone.filter(g => !g).length, w = SHIPS.up(SHIPS.names[j], left); showBanner(w[0], w[1], 3.4, { kicker: f.name }); SFX.reward(3); const l = SHIPS.lines[2 - left]; if (l) say(l); } }
}
/* the families, one after another up to whatever is still there */
const way = (j) => { const s = PORT.ships[j], x = s.x0, z = s.z0; return j === 1 ? [[10, 60.4], [2.6, 56.8], [0, 57.6], [0, 60.9]] : [[x + (j ? -15 : 15), z - 8.5], [x + (j ? -7 : 7), z - 6], [x, z - 3]]; };
function files(dt, i){
  if (!N.files){ let seed = 3; N.files = PORT.ships.map((_, j) => { const P = way(j), L = P.reduce((n, p, k) => k ? n + Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]) : 0, 0);
    return { P, L, who: Array.from({ length: SHIPS.file.n }, (_, k) => { const m = makeEvacuee(k % 2 ? 'youngling' : 'archivist', seed++); m.userData.noBake = true; scene.add(m); return { m, an: {}, d: k * SHIPS.file.gap }; }) }; }); }
  N.files.forEach((f, j) => { for (const w of f.who){
    if (N.gone[j] || i > TONES || i === TONES && j === 1){ w.m.visible = false; continue; }
    w.d = (w.d + SHIPS.file.speed * dt) % Math.max(f.L, SHIPS.file.n * SHIPS.file.gap); let d = w.d, k = 1; w.m.visible = d < f.L - 0.05; if (!w.m.visible) continue;
    for (; k < f.P.length - 1; k++){ const l = Math.hypot(f.P[k][0] - f.P[k - 1][0], f.P[k][1] - f.P[k - 1][1]); if (d <= l) break; d -= l; }
    const [ax, az] = f.P[k - 1], [bx, bz] = f.P[k], l = Math.hypot(bx - ax, bz - az), x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l;
    w.m.position.set(x, onRamp(z, j) ?? groundAt(x, z, 1.2), z); w.m.rotation.y = Math.atan2(bx - ax, bz - az); animateCivilian(w.m, w.an, dt);
  } });
}
const onRamp = (z, j = 1) => j === 1 && z > 57.9 ? 0.32 + 0.376 * Math.min(3, z - 57.9) : null;

/* ---------- whoever leads each stretch, at its flag (every screen's own) ---------- */
const POSTS = [[-45, -26.6], [-34, 1], [45, -26.6]];   // (while the walker is up)
function leads(dt, i){
  const phase = i === HOLD ? 0 : 1, show = i === HOLD || i === CHARGE || i === WALKER, L = N.leads, on = new Set();
  if (show) LOSS.leads[phase].forEach(({ who, key }, j) => { const f = frontSec(j); if (!lost(key)) on.add(who), put(who, i === WALKER ? POSTS[j] : f ? [f.stand[0] + 1.5, f.stand[1] + 0.4] : null); });
  if (i === HOLD && chips() === 'stand'){ const f = frontSec(1); on.add(WICK); put(WICK, f ? [f.stand[0] - 1.7, f.stand[1] - 0.2] : null); }
  for (const q of [...L]) if (!on.has(q.who)){ dropBody(q.F); L.splice(L.indexOf(q), 1); }
  for (const q of L){
    const g = q.F.g.position; let face = Math.PI;
    if (q.to){ const dx = q.to[0] - g.x, dz = q.to[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 5.4 * dt); if (d > 60){ g.x = q.to[0]; g.z = q.to[1]; } else if (d > 0.03){ g.x += dx / d * v; g.z += dz / d * v; if (d > 0.3) face = Math.atan2(dx, dz); } }
    if (q.F.kind === 'foe') stepBody(q.F, dt, { face, rate: 7 }); else { q.F.g.rotation.y = face; g.y = groundAt(g.x, g.z, 2.5); stepBody(q.F, dt, {}); }
  }
  function put(who, at){ let q = L.find(o => o.who === who); if (!q && at){ const F = castBody(who, at[0], at[1], Math.PI); if (!F) return; q = { who, F }; L.push(q); } if (q && at) q.to = at; }
}
function twins(on, names){ for (const a of allies) if (names.includes(a.def.name)) a.group.visible = !on; }

/* ============================================================
   THE TONE
   ============================================================ */
const toneFrame = (c) => { const a = TONE.at[c], y = groundAt(a.x, a.z + Math.cos(a.yaw) * 2.4, 0.6); return { x: a.x, y: y + (a.up || 0) / 2, z: a.z, yaw: a.yaw, ground: y, up: a.up || 0 }; };
function spotFor(F, A, x, z, yaw, y = null){ inFrame(A, x, 0, z, _p); F.g.position.set(_p.x, y ?? groundAt(_p.x, _p.z, A.ground + 1), _p.z); F.g.rotation.y = A.yaw + yaw; F.at = null; }
// everybody with a chip, stood where the sound has left them
function raiseSet(){
  if (N.set) return N.set;
  const c = chips(), A = toneFrame(c), body = (who, x, z, yaw) => { inFrame(A, x, 0, z, _p); return castBody(who, _p.x, _p.z, A.yaw + yaw); };
  const look = [0xa8482e, 0x46587c, 0x7c4f86, 0x8f7a3a, 0x3f7f86, 0x5c6066];
  const X = N.set = { c, A, wick: body(WICK, 0, 0, Math.PI), men: TONE.frozen[c].map(([x, z, yaw], i) => body({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: look[i % 6], door: true, variant: i % 4 }, x, z, yaw)), kin: [], red: 0, want: 1, turn: 0, cmd: body(cmd(), ...TONE.cmd[0], Math.PI), gun: null, knight: SIX ? body(KNIGHT, ...TONE_SIX.knight) : null };
  if (X.wick && A.up) X.wick.g.position.y = A.ground + A.up;
  if (c === 'keep') X.kin = TONE.families.map(([x, z], i) => { const m = makeEvacuee(i === 1 ? 'archivist' : 'youngling', 21 + i); inFrame(A, x, 0, z, _p); m.position.set(_p.x, onRamp(_p.z) ?? A.ground, _p.z); m.rotation.y = A.yaw; scene.add(m); return { m, an: {} }; });
  if (cmd() === HINGE) twins(true, [HINGE]); if (SIX) twins(true, [KNIGHT]);
  return X;
}
function dropSet(){ const X = N.set; if (!X) return; N.set = null; for (const F of [X.wick, X.cmd, X.knight, ...X.men]) if (F) dropBody(F); for (const k of X.kin) scene.remove(k.m); if (X.gun) scene.remove(X.gun); twins(false, [HINGE, KNIGHT]); }
function stepSet(dt, S = null){
  const X = N.set; if (!X) return; const { A } = X; X.red = clamp(X.red + (X.want - X.red) * Math.min(1, dt * (X.want ? 3 : 1.4)), 0, 1);
  const flick = X.want ? X.red : X.red * (Math.sin(G.gt * 47) > -0.3 ? 1 : 0.25), me = S ? inFrame(A, 0, 0, X.z ?? TONE.you[2], _q).clone().setY(A.ground) : null;
  for (const F of X.men) if (F){ visor(F.g, flick); stepBody(F, dt, { face: F.g.rotation.y, bow: X.want ? 0.22 : 0, look: X.want ? null : me }); }
  const W = X.wick; if (W){ visor(W.g, flick); const high = A.up && !X.down; if (high) W.g.position.y = A.ground + A.up; stepBody(W, dt, { still: high, face: A.yaw + (X.turn ? 0 : Math.PI), rate: 3.4, look: X.turn ? me : null, bow: X.turn ? 0 : 0.2, aim: X.turn && X.want ? 0.42 : 0, talk: !!S && S.speaker === WICK }); }
  if (X.cmd){ const g = X.cmd.g; if (X.go){ inFrame(A, ...[TONE.cmd[1][0], 0, TONE.cmd[1][1]], _p); const dx = _p.x - g.position.x, dz = _p.z - g.position.z, d = Math.hypot(dx, dz), v = Math.min(d, 2.2 * dt); if (d > 0.05){ g.position.x += dx / d * v; g.position.z += dz / d * v; } }
    stepBody(X.cmd, dt, { look: me && !X.sky ? me : null, face: Math.atan2((me ? me.x : A.x) - g.position.x, (me ? me.z : A.z) - g.position.z), talk: !!S && S.speaker === cmd() }); }
  if (X.knight) stepBody(X.knight, dt, { look: X.wick && !X.sky ? X.wick.g.position : null, face: A.yaw + Math.PI, talk: !!S && S.speaker === KNIGHT });
  for (const k of X.kin) if (k.m.visible) animateCivilian(k.m, k.an, dt * 0.4);
}
export const TONE_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.3, danger: true, focus: true }),
  begin(o, s){ s.on = true; N.st = 'quiet'; },
  update(o, s, dt){
    if (N.st === 'over') return true;
    if (N.st === 'scene'){ if (inHand() !== 'thetone' && N.t > 0.5) N.st = 'over'; return false; }
    const c = chips(), a = TONE.at[c], fz = a.z + Math.cos(a.yaw) * 4, h = nearHero(a.x, fz).pos, d = Math.hypot(h.x - a.x, h.z - fz);
    if (N.st === 'quiet'){ if (N.t < TONE.first) return false; N.st = 'walk'; const b = TONE.banner[c]; showBanner(b[0], b[1], 4, { kicker: TONE.hud.title }); say(TONE.line[c]); N.mark = API.mark(makeBeacon(a.x, fz, groundAt(a.x, fz, 1), API.color(), 1.6)); }
    setObjectiveHud({ kicker: API.kick(), title: TONE.hud.title, status: TONE.hud[c] + (d > 6 ? ' · ' + Math.round(d) + ' M' : ''), frac: null, warn: true });
    if (N.mark) pulseMarker(N.mark, dt, G.gt);
    if (d > TONE.near || N.t < TONE.first + 2.2) return false;
    if (N.mark) API.unmark(N.mark); N.mark = null; N.st = 'scene'; N.t = 0; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('thetone')){ N.cut = true; away(1); N.st = 'over'; API.muster(); }
    return false;
  },
};
sceneBook('thetone', (_, S) => {
  const X = raiseSet(), { A, c } = X, D = SIX ? { ...TONE, shots: { ...TONE.shots, ...TONE_SIX.shots }, beats: TONE_SIX.beats(cmd()) } : { ...TONE, beats: TONE.beats(cmd(), c) }; X.z = TONE.you[2];
  let st = '', far = 0, was = TONE.you[2];
  return {
    D, A, ready: true, armed: true,
    begin(){ if (S.mine && (player.holstered || bladeUnlit())) toggleBlade(); },
    act(what, late){
      const now = late < 0.5;
      if (what === 'turn'){ X.turn = 1; if (now && X.wick) SFX.knock(X.wick.g.position, 'armor', 0.5); }
      if (what === 'down'){ if (S.mine && !player.holstered && !bladeUnlit()) toggleBlade(); st = 'walk'; }
      if (what === 'here'){ st = 'here'; X.z = TONE.to; if (S.mine) S.stand(0, null, TONE.to, Math.PI); }
      if (what === 'cut'){ X.want = 0; N.cut = true; if (now) sfx(220, 0.5, 'sine', 0.05, 40); }
      if (what === 'took'){ unarm(X.wick); gun(true); if (now) SFX.knock(X.wick.g.position, 'armor', 0.45); }
      if (what === 'wake'){ X.go = true; settle(); }
      if (what === 'lift'){ X.sky = true; for (const k of X.kin) k.m.visible = false; away(1); }
      if (what === 'back'){ X.sky = false; gun(false); unarm(X.wick, false); if (now) SFX.knock(X.wick.g.position, 'armor', 0.45); }
      if (what === 'call'){ if (S.mine && (player.holstered || bladeUnlit())) toggleBlade(); if (now) event('horn', inFrame(A, 0, 1.6, 2, _p).clone(), {}); }
    },
    step(dt){
      if (st === 'walk'){
        far = Math.max(far, S.fill); const z = X.z = TONE.you[2] + (TONE.to - TONE.you[2]) * far;
        if (S.mine){ S.stand(0, null, z, Math.PI); const v = dt > 0 ? clamp((was - z) / dt, 0, 2.4) : 0, y = A.yaw + Math.PI; player.moveVel.set(Math.sin(y) * v, 0, Math.cos(y) * v); } was = z;
      }
      stepSet(dt, S);
    },
    end(){ player.touch = null; if (S.mine) player.moveVel.set(0, 0, 0); N.cut = true; away(1); dropSet(); },
    done(){ API.muster(); },
  };
  // off the ramp, before it goes up with them on it: the same picture, a few steps out from the ship
  function settle(){
    if (!A.up || X.down) return; X.down = true; A.z -= 5.2; A.y = A.ground = groundAt(A.x, A.z, 1);
    spotFor(X.wick, A, 0, 0, 0); X.men.forEach((F, i) => { const [x, z, yaw] = TONE.frozen.keep[i]; spotFor(F, A, x, z - 0.6, yaw); }); if (X.cmd) spotFor(X.cmd, A, ...TONE.cmd[0], Math.PI); if (X.gun) hang();
    if (S.mine) S.stand(0, null, TONE.to, Math.PI); S.slot && S.me && S.stand(TONE.party[S.slot - 1][0], null, TONE.party[S.slot - 1][2] - 2, Math.PI);
  }
  // his rifle, minded
  function gun(on){
    if (!on){ if (X.gun){ scene.remove(X.gun); X.gun = null; } if (S.mine) player.touch = null; return; }
    const r = X.wick && X.wick.g.userData.rifle; if (!r || X.gun) return; const q = r.clone(); q.visible = true; q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); q.scale.setScalar(1); X.gun = new THREE.Group(); X.gun.userData.noBake = true; const box = new THREE.Box3().setFromObject(q); box.getCenter(_p); q.position.sub(_p); X.gun.add(q); scene.add(X.gun); hang();
  }
  function hang(){ inFrame(A, -0.42, 1.12, TONE.to - 0.42, _p); X.gun.position.copy(_p); X.gun.rotation.set(-Math.PI / 2 + 0.12, A.yaw, 0, 'YXZ'); if (S.mine) player.touch = { left: _p.clone(), look: inFrame(A, 0, 1.7, 0, _q).clone(), lean: 0.03, elbow: 0.35 }; }
});

/* ============================================================
   THE ROLL
   ============================================================ */
const rollFrame = () => ({ x: ROLL.at.x, y: groundAt(ROLL.at.x, ROLL.at.z, 1), z: ROLL.at.z, yaw: ROLL.at.yaw });
export const rollArg = () => ({ names: fallen(), sexton: lost('sexton'), needle: lost('needle'), wick: lost('wick'), hollis: lost('hollis'), sera: answer('sera') === 'struck', chips: chips() });
// a helmet for every one of them, by the dyke
function layRow(){
  const L = [...fallen().map((n, i) => [n, i]), ...['sexton', 'wick', 'hollis'].filter(lost).map(k => [k, -1])].slice(0, ROLL.row.most), n = L.length; if (N.row && N.row.n === n) return; clearRow(); N.row = { n, g: new THREE.Group() };
  const A = rollFrame(), paint = [0xa8482e, 0x46587c, 0x7c4f86, 0x8f7a3a, 0x3f7f86, 0x5c6066];
  L.forEach(([who], i) => { const h = loneHelmet('trooper', 'phase2', { plate: 0xe4e7ea, mark: paint[i % 6], visor: 0x07090c }); if (!h) return; inFrame(A, (i - (n - 1) / 2) * ROLL.row.gap, 0, 0, _p); h.position.set(_p.x, A.y + ROLL.row.high + 0.01, _p.z); h.rotation.y = A.yaw + Math.sin(i * 7) * 0.14; h.userData.who = who; N.row.g.add(h); });
  // (on a plank off the wall and two boxes, clear of the grass)
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e5238, roughness: 1 }), part = (w, h, d, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); inFrame(A, x, y, 0, m.position); m.rotation.y = A.yaw; m.castShadow = m.receiveShadow = true; N.row.g.add(m); }, w = Math.max(1.6, n * ROLL.row.gap + 0.3), hi = ROLL.row.high;
  if (n){ part(w, 0.06, 0.52, 0, hi - 0.03); for (const s of [-1, 1]) part(0.5, hi - 0.06, 0.44, s * (w / 2 - 0.4), (hi - 0.06) / 2); }
  scene.add(N.row.g);
}
function clearRow(){ if (N.row){ scene.remove(N.row.g); N.row = null; } }
export const ROLL_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'back'; const { x, z } = ROLL.at; N.mark = API.mark(makeBeacon(x, z + 2, groundAt(x, z + 2, 1), API.color(), 1.6)); },
  update(o, s, dt){
    if (N.st === 'read') return true;
    if (N.st === 'roll'){ if (inHand() !== 'theroll' && N.t > 0.5) N.st = 'read'; return false; }
    const { x, z } = ROLL.at, h = nearHero(x, z + 2).pos, d = Math.hypot(h.x - x, h.z - z - 2);
    setObjectiveHud({ kicker: API.kick(), title: ROLL.hud.title, status: ROLL.hud.status + (d > 6 ? ' · ' + Math.round(d) + ' M' : ''), frac: null });
    if (N.mark) pulseMarker(N.mark, dt, G.gt); if (d > ROLL.near) return false;
    if (N.mark) API.unmark(N.mark); N.mark = null; N.st = 'roll'; N.t = 0; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('theroll', rollArg())) N.st = 'read';
    return false;
  },
};
sceneBook('theroll', (q, S) => {
  q = q || rollArg(); const A = rollFrame(), beats = ROLL.beats(q), D = { ...ROLL, beats, then: ROLL.then(q) }, ch = sceneChoice(ROLL.choice), W = ch && twoWays(ch, ROLL.ways);
  const who = { cmd: q.sexton ? HINGE : SEXTON, wick: q.wick ? null : WICK, needle: q.needle ? null : NEEDLE, hinge: q.sexton ? null : HINGE, sera: q.sera ? null : SERA }, X = {};
  for (const k in who) if (who[k]){ const [x, z] = ROLL.stand[k]; inFrame(A, x, 0, z, _p); X[k] = castBody(who[k], _p.x, _p.z, A.yaw + Math.atan2(-x, 2 - z)); } unarm(X.cmd); if (X.hinge) unarm(X.hinge);
  const hilt = new THREE.Group(); { const cyl = (r, h, c, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.6 })); m.position.y = y; m.castShadow = true; hilt.add(m); }; cyl(0.019, 0.22, 0x8c9096, 0); cyl(0.024, 0.06, 0x2a2622, -0.06); cyl(0.024, 0.04, 0xc9a24a, 0.11); hilt.rotation.z = 1.35; hilt.visible = false; hilt.userData.noBake = true; scene.add(hilt); }
  const light = new THREE.PointLight(0x5ad2ff, 0, 7, 1.7); scene.add(light); inFrame(A, 2.7, 1.9, 0.1, light.position);
  let said = null, asked = false, st = '', lit = false; const at = new THREE.Vector3(), to = new THREE.Vector3(); inFrame(A, 0.24, 1.3, 1.45, at); to.copy(at); twins(true, [HINGE, SERA, WICK]);
  const give = (k) => { said = k; st = 'said'; S.branch(k); };
  return {
    D, A, ready: true, get noSkip(){ return st === 'ask'; },
    skipTo: (P) => said ? null : P.beats[beats.length - 1].t0 + 0.01,   // (as far as the question, and no further)
    begin(){ if (S.mine && !player.holstered && !bladeUnlit()) toggleBlade(); },
    act(what, late){
      if (what === 'offer'){ hilt.visible = true; }
      if (what === 'ask') st = 'ask';
      if (what === 'sera') inFrame(A, 2.55, 1.35, -0.1, to);
      if (what === 'light'){ hilt.visible = false; lit = true; if (X.sera && X.sera.target) drawBlade(X.sera.target, true); light.intensity = 5; if (late < 0.5) SFX.ignite('ataru', light.position); }
      if (what === 'his') inFrame(A, 0.62, 1.32, q.sexton ? 0.2 : -0.55, to);
      if (what === 'took'){ hilt.visible = false; if (late < 0.5) SFX.knock(X.cmd.g.position, 'armor', 0.35); }
    },
    wait(){
      if (said) return false;
      if (!ch){ give(answer(ROLL.choice) || 'his'); return false; }
      if (groupVote()){ if (!asked){ asked = true; askInScene(ch, give); } }
      else { const k = askTwo(W, 1 / 60); if (k){ settleChoice(ch, ROLL.ways[k]); give(ROLL.ways[k]); } }
      return !said;
    },
    step(dt){
      shareAsk(st === 'ask' && !said ? ROLL.choice : null);
      at.lerp(to, Math.min(1, dt * 2.6)); hilt.position.copy(at);
      const me = inFrame(A, 0, 0, ROLL.you[2], _q).clone(), row = inFrame(A, 0, -1.4, 0, _p).clone(), down = S.shot === 'row';
      for (const k in X) if (X[k]) stepBody(X[k], dt, { look: down ? row : S.shot === 'wick' && k === 'needle' && X.wick ? X.wick.g.position : S.shot === 'wick' && k === 'wick' && X.needle ? X.needle.g.position : me, talk: S.speaker === who[k] });
      if (S.mine) player.touch = hilt.visible && (st === 'ask' || st === '') ? { at: at.clone(), look: inFrame(A, 0.75, 1.7, -1.25, _p).clone(), lean: 0.03, elbow: 0.4 } : { look: down ? row : inFrame(A, 0.75, 1.7, -1.25, _p).clone() };
    },
    end(){ dropTwo(); shareAsk(null); player.touch = null; if (lit && X.sera && X.sera.target) drawBlade(X.sera.target, false); for (const k in X) if (X[k]) dropBody(X[k]); scene.remove(hilt, light); light.dispose(); twins(false, [HINGE, SERA, WICK]); },
    after(){ record(); },
  };
});
function shareAsk(id){ shared.sceneAsk = id; }
// each Jedi's own: the wall at home is painted from it (game/clone-yard.js)
function record(){
  if (G.hero !== 'jedi' || G.chapter < 0 || SIX) return; const p = profileOf('jedi'), B = p.battalion ||= {}, q = rollArg();
  B.wall = [...LOSS.first, ...q.names, ...(q.hollis ? ['HOLLIS'] : []), ...(q.needle ? ['NEEDLE'] : []), ...(q.wick ? ['WICK'] : []), ...(q.sexton ? ['SEXTON'] : [])];
  B.gone = { sexton: q.sexton, needle: q.needle, wick: q.wick, hollis: q.hollis }; saveProfile();
}

/* ---------- every screen, every frame ---------- */
export function updateOpenDoor(dt, def, i){
  if (!def.longwater || !def.objectives[i]) return; SIX = !!def.ahead; i -= def.ahead || 0;   // (ahead: how many parts of its own it has before the dyke)
  if (i < 0 || i > ROLLS){ if (i > ROLLS) return; if (dt > 0){ PORT.step(dt); files(dt, HOLD); } return; }
  const host = !follows(), fresh = !N.on;
  if (fresh){ N.on = true; for (const j of [0, 1, 2]) if (i > (j === 1 ? TONES : HOLD)){ N.gone[j] = true; lift(j, true); } }
  if (N.i !== i){ N.i = i; N.t = 0; N.told = 0; if (host) mark(i, fresh); if (i > HOLD) for (const j of [0, 2]) away(j); if (i > TONES) away(1); if (i !== TONES) dropSet(); if (i <= WALKER) clearRow(); N.tellT = 0; }
  if (!(dt > 0)) return; N.t += dt; PORT.step(dt); files(dt, i); leads(dt, i);
  if (host){
    if (i === HOLD || i === CHARGE) watch(dt, i === CHARGE ? 1 : 0);
    if (i === HOLD){ ships(); if (!N.told && N.t > 9){ N.told = 1; say(SIX ? SAYS.opens : OPENS.chips[chips()], { next: false }); } }
    if (i === CHARGE && !N.told && N.t > 1.2){ N.told = 1; startCall('with'); const W = !SIX && answer('sera') === 'struck' ? OPENS.noSera : OPENS; say(lost('sexton') ? W.alone : SIX ? SAYS.charge : W.charge); }
    if ((N.tellT -= dt) <= 0){ N.tellT = 1.2; tell(WIRE, [i, N.gone, bits(), N.cut]); }
  }
  // the sound, and who it stops
  if (i === TONES && N.t > TONE.first && !N.cut){
    if (!N.set) raiseSet(); if ((N.humT -= dt) <= 0){ N.humT = 0.95; sfx(58, 1.25, 'sine', 0.085, 58); sfx(87.5, 1.25, 'triangle', 0.028, 87); }
  }
  if (N.set && inHand() !== 'thetone'){ if (N.cut) dropSet(); else stepSet(dt); }
  if (i > WALKER) layRow();
}
onTold(WIRE, ([i, gone, b, cut]) => { if (!N.on) return; keep(b); N.cut = N.cut || cut; gone.forEach((g, j) => { if (g) away(j); }); });

export function clearOpenDoor(){
  SIX = false;   if (inHand() === 'thetone' || inHand() === 'theroll') clearInHand();
  dropComms(TAG); if (N.mark) API.unmark(N.mark); dropSet(); clearRow(); for (const q of N.leads) dropBody(q.F); if (N.files) for (const f of N.files) for (const w of f.who) scene.remove(w.m); N = FRESH();
}
export function skipOpenDoor(kind){
  if (kind !== 'tone' && kind !== 'roll') return false;
  if (inHand() === 'thetone' || inHand() === 'theroll') clearInHand();
  if (kind === 'tone'){ N.cut = true; away(1); dropSet(); API.muster(); } else record();
  N.st = 'done'; dropComms(TAG); return true;
}
export const openDoorSpot = (o) => { if (o.kind === 'roll') return [ROLL.at.x, ROLL.at.z]; const a = TONE.at[chips()]; return [a.x, a.z]; };
export const openDoorFrac = () => N.st === 'scene' || N.st === 'roll' ? 0.5 : 0;
