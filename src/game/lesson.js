// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LESSON FOR TAVI, played on the mat of the temple's training wing with your own hands: your guard, your dodge, your blade, the
// Force (data/tavi-lessons.js has the six of them, the words and the numbers; allies/tavi-lessons.js is what Tavi does with
// them afterwards). You are in play the whole time, and it is Tavi who comes at you, waits for you or runs from you:
//
//   guard   three cuts, blocked or parried        dodge   three cuts that find nobody there
//   still   three cuts that stop short, with your blade out and you not moving
//   both    the practice post, cut in the same moment as Tavi       lift   three stones, F held, the two of you
//   tag     Tavi, caught three times
//
// Nothing here can hurt you, a miss is only done again, and walking off the mat calls it off. The Tavi in it is the one at the post
// (allies/apprentice.js lends the figure and takes it back).

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { V3, rand, dampAngle } from '../utils.js';
import { playerPos, dashSafe, fwd } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { bladeUnlit, holstered } from '../player/holster.js';
import { attachHeroAlly, stepHeroAlly, heroCut } from '../allies/hero-ally.js';
import { lendFigure, returnFigure, apprenticeName } from '../allies/apprentice.js';
import { learn } from '../allies/tavi-lessons.js';
import { LESSON, DRILL as D, DRILL_WORDS as W, PATH_NAME } from '../data/tavi-lessons.js';
import { groundAt } from '../world/collision.js';
import { inkify } from '../world/ink.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { clashSparks } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { knockSound } from '../audio/knock.js';
import { event } from '../audio/events.js';
import { showBanner } from '../ui/banners.js';
import { inputKeys } from '../engine/gamepad.js';
import { offerWork, takeCall, workFill, workHeld } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { setObjectiveHud } from './objectives.js';
import { upToast } from './upgrades.js';

const TAG = 'lesson', WORK = 'tavi-lift';
const L = { on: false, def: null, a: null, n: 0, st: '', t: 0, props: [] };
export const lessonOn = () => L.on;
export const lessonState = () => L;   // (tests)
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const PATS = ['right', 'left', 'diagL', 'diagR', 'riseR'];
const go = (st) => { L.st = st; L.t = 0; };

export function startLesson(id){
  const def = LESSON[id], F = !L.on && def && G.hub && G.mode === 'play' && lendFigure();
  if (!F) return false;
  const a = { group: F.group, mv: V3(0, 0, 0), t: F.t, name: apprenticeName('jedi') };
  attachHeroAlly(a, F.S, () => { L.landed = true; }); F.S.state.easy = false;
  Object.assign(L, { on: true, def, a, n: 0, props: [], face: F.group.rotation.y, swing: null, swungAt: -9, cutAt: -9, stood: null, landed: false, stirred: false, best: 0, side: 1, dirAt: 0, dir: 0,
    far: Math.max(D.r, Math.hypot(playerPos().x - D.at[0], playerPos().z - D.at[1]) + D.slack) });
  shared.lesson = true; go('open');
  comms(def.open.map(([who, say]) => ({ who, say })), { now: true, brisk: true, tag: TAG });
  if (def.drill === 'both') post(); if (def.drill === 'lift') stones();
  return true;
}
function stop(){
  dropComms(TAG); setObjectiveHud(null); player.touch = null; shared.lesson = false;
  for (const o of L.props){ scene.remove(o); o.traverse(m => { if (m.isMesh){ m.geometry.dispose(); m.material.dispose(); } }); }
  if (L.a) L.a.hb = null;
  Object.assign(L, { on: false, def: null, a: null, props: [], st: '' }); returnFigure();
}
export function clearLesson(){ if (L.on) stop(); }
function finish(){
  const def = L.def; learn(def.id); stop();
  upToast('TAVI LEARNED ' + def.name, 'In a fight, Tavi ' + def.does + '.', 'mast'); if (SFX.reward) SFX.reward(2);
}

/* ---------- what stands on the mat for it ---------- */
function add(g, x, z){ g.position.set(D.at[0] + x, groundAt(D.at[0] + x, D.at[1] + z, 2), D.at[1] + z); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(g); L.props.push(g); return g; }
function post(){
  const g = new THREE.Group(), wood = () => new THREE.MeshStandardMaterial({ color: 0x9a7446, roughness: 0.9 }), rope = () => new THREE.MeshStandardMaterial({ color: 0xd8c49a, roughness: 1 });
  const put = (geo, mat, y, turn) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; if (turn) m.rotation.z = Math.PI / 2; inkify(m, 0.014); g.add(m); };
  put(new THREE.CylinderGeometry(0.13, 0.15, 2.1, 10), wood(), 1.05); put(new THREE.CylinderGeometry(0.075, 0.075, 1.2, 8), wood(), 1.55, true);
  for (const y of [0.95, 1.2, 1.8]) put(new THREE.CylinderGeometry(0.175, 0.175, 0.16, 10), rope(), y);
  put(new THREE.CylinderGeometry(0.5, 0.55, 0.12, 14), wood(), 0.06); add(g, 0, 0);
}
function stones(){
  for (let i = 0; i < 3; i++){
    const r = 0.42 + i * 0.16, m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), new THREE.MeshStandardMaterial({ color: 0x8c8a84, roughness: 0.95, flatShading: true })), g = new THREE.Group();
    m.scale.set(1.15, 0.8, 1); m.position.y = r * 0.72; m.rotation.y = i * 1.7; inkify(m, 0.016); g.add(m); add(g, (i - 1) * 2.3, -0.6);
  }
}

/* ---------- Tavi's body ---------- */
// walk to (x, z), eyes on `at`; how far is left
function walk(dt, x, z, at, pace = D.pace){
  const a = L.a, p = a.group.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), v = d > 0.08 ? Math.min(pace, d * 6) : 0;
  a.mv.x += ((d ? dx / d : 0) * v - a.mv.x) * Math.min(1, dt * 10); a.mv.z += ((d ? dz / d : 0) * v - a.mv.z) * Math.min(1, dt * 10);
  p.x += a.mv.x * dt; p.z += a.mv.z * dt;
  L.face = Math.atan2(at.x - p.x, at.z - p.z); return d;
}
const stay = (dt, at) => walk(dt, L.a.group.position.x, L.a.group.position.z, at);
const shout = (t) => bark(L.a.group, t, { who: L.a.name, color: '#bfe8ff' });
function point(){
  const def = L.def, good = def.good[Math.min(L.n, def.good.length - 1)], p = L.a.group.position;
  L.n++; if (SFX.reward) SFX.reward(0); floater(V3(p.x, p.y + 2.2, p.z), L.n + ' / ' + def.need, '#7bffae', 'key'); shout(good);
  go(L.n >= def.need ? 'close0' : 'rest');
}
let missAt = -9;
function miss(){ if (G.gt - missAt > 3 || G.gt < missAt){ missAt = G.gt; comms([{ who: 'YOU', say: L.def.bad }], { now: true, brisk: true, tag: TAG }); } go('rest'); }

/* ---------- a cut of Tavi's, as it lands (guard, dodge, still, both) ----------
   (counted once Tavi has been drawn: while their body is posed, `player` is Tavi, player/stand-in.js) */
function land(){
  if (!L.on || L.st !== 'cut') return;
  const k = L.def.drill, p = L.a.group.position, pp = playerPos(), near = flat(p, pp) < D.near + 1.1;
  if (k === 'both'){ L.cutAt = G.gt; hitPost(p); return; }
  if (k === 'still'){ if (!L.stirred && near) point(); else miss(); return; }
  if (k === 'dodge'){
    if (dashSafe() || (G.gt - (player.dashStartT ?? -9) < 0.75 && G.gt >= player.dashStartT)) return point();
    if (near) hurtPlayer(D.dmg, p.clone(), false, true); player.hp = Math.max(player.hp, 20); return miss();
  }
  const r = near ? hurtPlayer(D.dmg, p.clone(), false, true, false, { noClash: true }) : 'none';
  player.hp = Math.max(player.hp, 20);
  if (r === 'blocked' || r === 'parried') point(); else miss();
}
function hitPost(from){
  const g = L.props[0]; if (!g) return; const at = V3(g.position.x, g.position.y + 1.45, g.position.z);
  knockSound('hull', at, 0.45, L.n % 3); burst(at, 0xd8c49a, 8, 4, 2, 0.5); clashSparks(at, 0xffe9b0, 4); g.userData.rock = 1; g.userData.way = Math.atan2(at.x - from.x, at.z - from.z);
}

/* ---------- the six of them ---------- */
const DRILLS = {
  // Tavi comes at you from one side and then another; you are to meet it, or be gone, or not move at all
  cuts(dt){
    const pp = playerPos(), a = L.a, k = L.def.drill, off = k === 'still' ? D.stops : D.near;
    if (L.st === 'come'){
      if (L.ang == null){ const f = Math.atan2(fwd().x, fwd().z); L.ang = k === 'guard' ? f + L.side * rand(0, 0.55) : Math.atan2(a.group.position.x - pp.x, a.group.position.z - pp.z) + L.side * 0.5; L.side = -L.side; }
      const d = walk(dt, pp.x + Math.sin(L.ang) * off, pp.z + Math.cos(L.ang) * off, pp);
      const out = k === 'still' && !(bladeUnlit() || holstered());
      if ((d < 0.45 || L.t > 3 && flat(a.group.position, pp) < off + 0.9) && !out){ L.ang = null; L.stood = { x: pp.x, z: pp.z }; L.stirred = false; shout(W.shout[L.n % W.shout.length]); event('whirl', a.group.position.clone().setY(1.3), { k: 1.5 }); go('tell'); }
    } else if (L.st === 'tell' || L.st === 'cut'){
      if (k === 'still' && (flat(pp, L.stood) > D.still || player.blockHeld || player.atkT > 0 || !(bladeUnlit() || holstered()))) L.stirred = true;
      if (L.st === 'tell'){
        if (k === 'still') stay(dt, pp); else { const dx = a.group.position.x - pp.x, dz = a.group.position.z - pp.z, d = Math.hypot(dx, dz) || 1; walk(dt, pp.x + dx / d * off, pp.z + dz / d * off, pp); }
        if (L.t > D.tell){ heroCut(a, 0, PATS[(Math.random() * PATS.length) | 0]); go('cut'); }
      } else { stay(dt, pp); if (L.t > 1.2) miss(); }
    }
  },
  // the post between you, and Tavi has the count
  both(dt){
    const g = L.props[0].position, pp = playerPos(), a = L.a, me = Math.atan2(pp.x - g.x, pp.z - g.z);
    const s = player.atkT > 0 && player.swing; if (s && s !== L.swing){ L.swing = s; if (flat(pp, g) < 3.3){ L.swungAt = G.gt; if (L.st !== 'cut') hitPost(pp); } }
    if (L.st === 'come'){
      const d = walk(dt, g.x - Math.sin(me - 0.5) * 1.6, g.z - Math.cos(me - 0.5) * 1.6, g);
      if (d < 0.4 && flat(pp, g) < 3.3){ go('tell'); L.wait = rand(0.7, 1.6); L.swungAt = -9; }
    } else if (L.st === 'tell'){ stay(dt, g); if (L.t > L.wait){ shout(W.now); SFX.uiHover(); heroCut(a, L.n === 2 ? 2 : 0, L.n % 2 ? 'left' : 'right'); L.callAt = G.gt; L.cutAt = -9; go('cut'); } }
    else if (L.st === 'cut'){
      stay(dt, g);
      if (L.swungAt >= L.callAt - 0.12 && L.swungAt <= L.callAt + D.beat + 0.25){ if (L.cutAt > 0){ hitPost(pp); G.hitstop = Math.max(G.hitstop, 0.06); point(); } }
      else if (L.t > 1.1) miss();
    }
  },
  // three stones, each heavier than the last
  lift(dt){
    const g = L.props[L.n]; if (!g) return; const x = g.position.x, z = g.position.z, pp = playerPos();
    walk(dt, x + (pp.x > x ? -1 : 1) * 1.5, z + 1.1, g.position);
    offerWork({ id: WORK, x, z, r: 3.4, kind: 'hold', what: 'liftwith', time: D.lifts[L.n], own: true });
    const f = workFill(WORK), held = workHeld(WORK); L.best = held ? Math.max(L.best, f) : L.best;
    if (held && !L.held){ event('whirl', V3(x, 1, z), { k: 0.5 }); L.a.hb.S.state.castT = 0; }
    L.held = held; const P = L.a.hb.S.state, hand = V3(x, 1 + f, z); P.touch = held ? { left: hand, look: hand, lean: 0.12, elbow: 0.4 } : null; player.touch = held ? { left: hand.clone(), look: hand, lean: 0.1, elbow: 0.4 } : null;
    if (!held && L.best > 0.4 && f < 0.1){ L.best = 0; comms([{ who: 'TAVI', say: L.def.bad }], { now: true, brisk: true, tag: TAG }); }
    g.children[0].rotation.y += dt * f * 0.9; lift(g, f + (held ? Math.sin(G.gt * 23) * 0.015 : 0));
    if (takeCall(WORK)){ L.best = 0; P.touch = player.touch = null; g.userData.up = 1; burst(V3(x, 1.4, z), 0x9ad0ff, 14, 5, 3, 0.7); SFX.push(g.position); point(); }
  },
  // Tavi has the whole mat, and a head start
  tag(dt){
    const pp = playerPos(), a = L.a, p = a.group.position, away = Math.atan2(p.x - pp.x, p.z - pp.z), d = flat(p, pp);
    if (L.st === 'come') go('run');
    if (L.st !== 'run') return;
    const cx = D.at[0], cz = D.at[1], out = Math.hypot(p.x - cx, p.z - cz), R = 7.2;
    if ((L.dirAt -= dt) <= 0){ L.dirAt = rand(0.45, 0.9); L.dir = rand(-0.75, 0.75); }
    let an = away + L.dir;
    if (out > R - 1.5){ const home = Math.atan2(cx - p.x, cz - p.z), turn = Math.atan2(Math.sin(home - an), Math.cos(home - an)); an += turn * Math.min(1, (out - R + 2.2) / 2.2) * 0.8; }   // (round the edge of it, not off it)
    const v = d < 7 ? D.run : D.run * 0.35; walk(dt, p.x + Math.sin(an) * 3, p.z + Math.cos(an) * 3, { x: p.x + Math.sin(an) * 3, z: p.z + Math.cos(an) * 3 }, v);
    if (d < 7) L.t = Math.min(L.t, 99);
    if (d < D.catch && L.t > 0.5){
      burst(V3(p.x, 1.1, p.z), 0x8fa6c8, 14, 5, 3, 0.7); SFX.whoosh(p); point();
      if (L.st === 'rest'){ const b = Math.atan2(cx - pp.x, cz - pp.z) + rand(-0.8, 0.8); p.x = cx + Math.sin(b) * 5.5; p.z = cz + Math.cos(b) * 5.5; burst(V3(p.x, 1.1, p.z), 0x8fa6c8, 14, 5, 3, 0.7); a.mv.set(0, 0, 0); }   // (and gone again)
    }
  },
};
DRILLS.guard = DRILLS.dodge = DRILLS.still = DRILLS.cuts;
function lift(g, k){ const r = g.children[0]; if (r.userData.y == null) r.userData.y = r.position.y; r.position.y = r.userData.y + k * 1.5; }

// every frame (main.js, before the hands' work is counted)
export function updateLesson(dt){
  if (!L.on) return;
  if (!G.hub || G.mode !== 'play' || G.hubWing !== 'training' || !L.a.group.parent) return stop();
  if (G.paused || G.skillSelect || G.cutscene || !(dt > 0)) return;
  const a = L.a, def = L.def, pp = playerPos(); L.t += dt;
  if (Math.hypot(pp.x - D.at[0], pp.z - D.at[1]) > L.far){ stop(); showBanner(W.off, W.offSub, 2.4); return; }
  a.group.position.y = groundAt(a.group.position.x, a.group.position.z, a.group.position.y + 1);
  const home = { x: D.at[0] + (def.drill === 'tag' ? 4 : 0), z: D.at[1] + (def.drill === 'both' ? 2.2 : 0) };
  if (L.st === 'open'){ walk(dt, home.x, home.z, pp); if (!commsBusy() || L.t > 14) go('come'); }
  else if (L.st === 'rest'){ stay(dt, pp); if (L.t > D.rest) go('come'); }
  else if (L.st === 'close0'){ stay(dt, pp); if (L.t > 1.1){ comms(def.close.map(([who, say]) => ({ who, say })), { now: true, brisk: true, tag: TAG }); go('close'); } }
  else if (L.st === 'close'){ stay(dt, pp); if (!commsBusy() || L.t > 16) return finish(); }
  else DRILLS[def.drill](dt);
  if (!L.on) return;
  for (const g of L.props){
    const u = g.userData; if (u.rock > 0){ u.rock = Math.max(0, u.rock - dt * 2.4); const s = Math.sin(u.rock * 22) * u.rock * 0.09; g.rotation.set(Math.cos(u.way) * s, 0, -Math.sin(u.way) * s); }
    if (u.up){ u.up = Math.max(0.55, u.up - dt * 0.4); lift(g, u.up + Math.sin(G.gt * 1.6 + g.position.x) * 0.05); }
  }
  a.group.rotation.y = dampAngle(a.group.rotation.y, L.face, 12, dt);
  stepHeroAlly(a, dt, { e: null, face: L.face, still: true });
  if (L.landed){ L.landed = false; land(); if (!L.on) return; }
  const live = L.st !== 'open' && !L.st.startsWith('close');
  setObjectiveHud({ kicker: W.kicker, title: live ? def.how : def.name, status: live ? L.n + ' / ' + def.need + ' · ' + inputKeys(def.key, 'jedi') : PATH_NAME[def.path], frac: live ? L.n / def.need : null });
}
