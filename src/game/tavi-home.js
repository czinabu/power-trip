// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI'S FAMILY (data/tavi-home.js has the farm, the words, the lenses and the tune; game/mission.js plays it like any side
// mission). This is what is said on the hill, the tune coming off whichever mast still stands, the door once the Collector is down
// (a scene in your hands: game/in-hand.js, asked for by game/tavi-meet.js taviWaits), and the transmitter that stays at Tavi's
// post afterwards. Alone only, as Tavi is.

import * as THREE from 'three';
import { G, player, shared } from '../state.js';
import { scene } from '../engine/renderer.js';
import { rand } from '../utils.js';
import { play } from '../audio/engine.js';
import { groundAt } from '../world/collision.js';
import { inkify } from '../world/ink.js';
import { playerPos } from '../player/helpers.js';
import { handTo } from '../player/anim/touch.js';
import { headTo } from '../player/anim/kneel.js';
import { S as SFX } from '../audio/sfx.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { CAST } from '../data/cast.js';
import { wearLook } from '../allies/apprentice-wear.js';
import { hear } from './hear.js';
import { comms, commsBusy } from './story.js';
import { missionState, missionId } from './mission.js';
import { apprenticeNow, taviStage, setUp } from '../allies/apprentice.js';
import { apprenticeOf } from './profile.js';
import { APPRENTICES } from '../data/apprentices.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { TAVI_HOME, HOME_ID, HOME_DOOR, HOME_WORDS, HOME_HUM, HOME_SET, TUNE, HUM } from '../data/tavi-home.js';

const ID = 'tavihome', v3 = () => new THREE.Vector3(), ease = (k) => k * k * (3 - 2 * k), near = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));

// a part of the tune in somebody's voice, from where they are, `wait` s from now: how long it lasts
export function sing(part, who, pos, wait = 0, far = 30){
  const V = HUM[who], p = { x: pos.x, y: pos.y, z: pos.z }; let t = wait;
  for (const [f, gap, d] of TUNE[part]){ t += gap; play({ type: V.type, f: f * V.mul, g: V.g, at: t, a: V.band ? 0.02 : 0.07, hold: d * 0.45, d: d * 0.75, jit: V.band ? 0.012 : 0.004, pos: p, far, verb: 0.25, pri: 2, filt: { type: V.band ? 'bandpass' : 'lowpass', f: V.f } }); }
  return t - wait + 1;
}
// the transmitter: a field set small enough to hold (hand), or what Tavi makes of one, on a crate
export function setProp(hand = false){
  const g = new THREE.Group(), M = (c, r = 0.7, m = 0.2) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const lamp = new THREE.MeshBasicMaterial({ color: hand ? 0xffc868 : 0x4a3a28 }), y = hand ? 0 : 0.72;
  if (!hand){ box(0.9, 0.7, 0.6, M(0x7a5c3e, 0.95, 0), 0, 0.35, 0); box(0.96, 0.06, 0.66, M(0x5c4430, 0.95, 0), 0, 0.7, 0); }
  const k = hand ? 0.6 : 1; box(0.5 * k, 0.32 * k, 0.24 * k, M(0x93a088), 0, y + 0.17 * k, 0); box(0.2 * k, 0.2 * k, 0.03, M(0x2a2e34), -0.11 * k, y + 0.17 * k, 0.12 * k);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035 * k, 10, 8), lamp); eye.position.set(0.13 * k, y + 0.23 * k, 0.13 * k); g.add(eye);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, (hand ? 0.4 : 0.75) * k, 6), M(0xb4bcc6, 0.4, 0.8)); rod.position.set(0.19 * k, y + (hand ? 0.5 : 0.66) * k, 0); rod.rotation.z = -0.12; g.add(rod);
  if (!hand){ box(0.16, 0.12, 0.16, M(0xc9a24a, 0.4, 0.8), 0.33, 0.79, 0.12); const c = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14), M(0x9c3a34)); c.position.set(-0.34, 0.75, 0.16); c.rotation.x = Math.PI / 2; g.add(c); }
  g.traverse(o => { if (o.isMesh) o.userData.noBake = true; }); const parts = g.children.filter(o => o.isMesh && o !== eye); for (const m of parts) inkify(m, 0.005);
  g.userData.lit = (on) => lamp.color.setHex(on ? 0xffd078 : 0x4a3a28); return g;
}

/* ---------- on the hill, and at home ---------- */
const T = { run: -1, i: -1, k: 0, next: 0, begun: false, held: -1, set: null, sung: 0 };
const say = (lines) => comms(lines.map(([who, line]) => ({ who, say: line })), { next: true, brisk: true });
export function updateTaviHome(dt){
  home(dt); if (G.mode !== 'play' || G.paused || missionId() !== HOME_ID) return;
  const M = missionState();
  if (T.run !== M.run) Object.assign(T, { run: M.run, i: -1, k: 0, next: HOME_HUM.first, held: -1 });
  if (!M.o || !M.s) return;
  if (T.i !== M.i){ T.i = M.i; if (M.i === 1) T.held = 9; }
  if (M.i === 0){
    if (!T.begun){ T.begun = true; say(HOME_WORDS.start); }
    const k = M.s.k || 0; if (k > T.k){ T.k = k; if (HOME_WORDS.mast[k - 1]) say(HOME_WORDS.mast[k - 1]); T.next = 4; }
    const m = CUT_SPOTS.home.masts[k]; if (m && (T.next -= dt) <= 0){ const at = { x: m[0], y: 5.4, z: m[1] }; sing('first', 'mast', at, 0, HOME_HUM.far); sing('rest', 'mast', at, 3.1, HOME_HUM.far); T.next = 7 + rand(...HOME_HUM.every); }
  }
  if (T.held > 0 && M.i === 1 && (T.held -= dt) <= 0){ if (commsBusy()) T.held = 1; else say(HOME_WORDS.hold); }
}
// the set at Tavi's post: lit, and now and then somebody at the other end
function home(dt){
  const here = G.hub && G.mode === 'play' && G.hubWing === 'training' && G.hubId === 'temple' && setUp();
  if (T.set && (!here || !T.set.parent || T.set.parent !== shared.arenaGroup)){ if (T.set.parent) T.set.parent.remove(T.set); T.set.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); T.set = null; }
  if (!here || !shared.arenaGroup) return;
  const [x, z] = HOME_SET.at;
  if (!T.set){ T.set = setProp(); T.set.userData.lit(true); T.set.position.set(x, groundAt(x, z, 2), z); T.set.rotation.y = HOME_SET.face; shared.arenaGroup.add(T.set); T.sung = 4; }
  T.set.visible = inHand() !== 'tavi';
  const p = playerPos(); if (!G.calm && Math.hypot(p.x - x, p.z - z) < HOME_SET.near && (T.sung -= dt) <= 0){ sing(Math.random() < 0.5 ? 'rest' : 'first', 'set', { x, y: 1, z }, 0, 16); T.sung = rand(...HOME_SET.every); }
}

/* ---------- the door ---------- */
sceneBook(ID, (id, S) => {
  const [ax, az, ayaw] = HOME_DOOR.at, A = { x: ax, y: groundAt(ax, az, 3.4), z: az, yaw: ayaw }, n = Math.max(1, taviStage()), k = APPRENTICES.jedi.stages[n].look.scale;
  const D = { ...HOME_DOOR, shots: Object.fromEntries(Object.entries(HOME_DOOR.shots).map(([key, s]) => [key, s.up ? { ...s, from: up(s.from, k), to: up(s.to, k) } : s])) };
  const at = (x, y, z) => S.at(x, y, z, v3()), figure = (name, x, z, yaw, look) => { const p = inFrame(A, x, 0, z, v3()), F = makeFigure(name, p.x, p.z, ayaw + yaw, { scene: true, look }); if (F) F.g.position.y = A.y; return F; };
  const her = figure('SORREL WREN', 0.1, -2.7, 0), joss = figure('JOSS WREN', 0, -1.7, 0), tavi = figure('TAVI, ' + n, D.tavi[0], D.tavi[1], Math.PI, wearLook('jedi', CAST['TAVI, ' + n].look));
  if (!her || !joss || !tavi){ for (const F of [her, joss, tavi]) dropFigure(F); return null; }
  tavi.name = 'TAVI';
  const door = shared.arenaGroup && shared.arenaGroup.userData.door, ally = apprenticeNow().ally, all = [her, joss, tavi], eyes = new Map(); let st = 'far', swing = 0, opened = false, hold = 0, humT = 0, herT = 0, arm = 0, hers = 0;
  const top = (F) => { const h = F.target.rig.head.getWorldPosition(v3()); h.y += 0.1; return h; };
  // round somebody they are face to face with: a hand on each side of their back, one a little higher
  const round = (R, who, y, s) => { const o = who.g.position, c = Math.cos(who.g.rotation.y), si = Math.sin(who.g.rotation.y); for (const side of [1, -1]) handTo(R, side, v3().set(o.x + side * 0.17 * c - 0.12 * si, A.y + y + side * 0.07, o.z - side * 0.17 * si - 0.12 * c), ease(s), 0.9); };
  tavi.lay = () => { if (arm > 0) round(tavi.target.rig, her, 1.74, arm); const e = eyes.get(tavi); if (e) headTo(tavi.target.rig, arm > 0.5 ? S.at(-0.45, 1.6, -0.5, v3()) : e, 1); };
  her.lay = () => { if (st === 'beside') handTo(her.target.rig, -1, S.at(D.beside[0] - 0.02, 1.72 * k + 0.08, D.beside[1] - 0.1, v3()), 1, 0.6); else if (hers > 0) round(her.target.rig, tavi, 1.82 * k / 0.94, hers); const e = eyes.get(her); if (e) headTo(her.target.rig, hers > 0.5 && st === 'go' ? S.at(0.55, 1.5, 1.0, v3()) : e, 1); };
  joss.lay = () => { const e = eyes.get(joss); if (e) headTo(joss.target.rig, e, 1); };
  const walk = (F, x, z, t, late) => { const a = F.g.position, b = at(x, 0, z); F.walk = { x0: a.x, z0: a.z, x1: b.x, z1: b.z, k: Math.min(0.99, late / t), t }; };
  return {
    D, A,
    begin(){ if (ally){ ally.hand = () => ({ still: true }); ally.group.visible = false; } for (const F of all) for (let i = 0; i < 20; i++) stepFigure(F, 1 / 30); },
    act(what, late){
      if (what === 'open'){ opened = true; if (late < 0.6) SFX.whoosh(playerPos()); }
      if (what === 'out') walk(her, 0, 0, 1.4, late);
      if (what === 'hum' && late < 0.6) humT = sing('first', 'tavi', top(tavi));
      if (what === 'answer' && late < 0.6) herT = sing('rest', 'sorrel', top(her));
      if (what === 'first') walk(joss, D.joss[0], D.joss[1], 1.6, late);
      if (what === 'stuck'){ st = 'stuck'; if (S.me && !S.slot) S.stand(D.by[0], null, D.by[1], D.by[2]); }
      if (what === 'nudge'){ st = 'nudge'; hold = 0; if (late < 0.6) SFX.uiHover(); }
      if (what === 'go'){ st = 'go'; walk(tavi, D.close[0], D.close[1], 1.5, late); }
      if (what === 'beside'){ st = 'beside'; arm = hers = 0; const p = at(D.beside[0], 0, D.beside[1]); tavi.walk = null; tavi.g.position.set(p.x, tavi.g.position.y, p.z); tavi.g.rotation.y = ayaw - 0.15; }
      if (what === 'who') S.branch((apprenticeOf('jedi').days || {}).knight ? 'knight' : 'still');
    },
    step(dt){
      hold += dt; if (opened && swing < 1){ swing = Math.min(1, swing + dt / 1.1); if (door) door.open(ease(swing)); } humT -= dt; herT -= dt; if (ally && ally.group) ally.group.visible = false;
      const mine = S.doer, me = mine && mine.group ? mine.group.position : at(1, 0, 3.5), yours = v3().set(me.x, me.y + 2.12, me.z), h = top(her), t = top(tavi);
      const inArms = st === 'go' && !tavi.walk; arm = near(arm, inArms ? 1 : 0, dt * 2.2); hers = near(hers, inArms && arm > 0.2 ? 1 : 0, dt * 2);
      const look = (F, to) => { const e = eyes.get(F); if (e) e.lerp(to, Math.min(1, dt * 5)); else eyes.set(F, to.clone()); };
      look(her, st === 'beside' && S.speaker !== 'TAVI' ? yours : t); look(joss, S.speaker === 'YOU' ? yours : t);
      look(tavi, st === 'stuck' || S.shot === 'you' ? yours : S.speaker === 'JOSS WREN' || S.speaker === 'TAVI' && S.shot === 'pair' ? top(joss) : humT > 0 ? at(0, 1.2, 1.2) : h);
      for (const F of all){ F.talk = S.speaker === F.name; F.busy = F === tavi && arm > 0; hear(F.target, F.name); stepFigure(F, dt); }
      if (humT > 0) tavi.g.userData.talk = true; if (herT > 0) her.g.userData.talk = true;
      if (S.mine) player.touch = st === 'nudge' ? { at: v3().copy(tavi.g.position).add(at(-0.2, 2.02 * k, 0.02).sub(at(0, 0, 0))), look: t, elbow: 0.3, lean: 0.08 } : { look: S.speaker === 'JOSS WREN' ? top(joss) : S.speaker === 'SORREL WREN' || herT > 0 ? h : t };
    },
    end(){ player.touch = null; if (door) door.open(1); for (const F of all) dropFigure(F); if (ally && ally.group){ ally.group.visible = true; ally.hand = null; const p = at(-0.2, 0, 4.2); ally.group.position.set(p.x, A.y, p.z); } },
  };
});
const up = ([x, y, z], k) => [x, y + (k - 0.94) * 2.0, z];

// tests and pictures (window.GAME.taviHome)
export const taviHomeApi = { def: TAVI_HOME, play: () => playInHand(ID, 'home'), id: ID, state: T, get set(){ return T.set; } };
