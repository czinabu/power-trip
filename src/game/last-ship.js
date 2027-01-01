// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL SHUTS THE DOOR (data/last-ship.js has the places, the lenses and the words; world/last-door.js is the hangar): the last
// objective of the Ember Academy in the Jedi's story, and a kind of its own, LAST_KIND.
//
//   RUN     the overseer has gone. Down the lane with Vael beside you to the last ship, which is through a blast door
//   DOOR    a scene in your hands (game/in-hand.js). Darth Vexis comes out of the smoke, Vael brings the door down from his side
//           of it, and you catch it. HOLD F holds it up: it sinks when you don't, and never quite far enough while he is still
//           talking. Then he asks you to let go, and it falls when you do (or when you can't hold it any longer)
//   UNDER   what can be seen under the last hand's breadth of it: two blades, and then one
//   BOARD   the children go up into the ship, and you after them; it is away with you in its hatch (game/endings.js liftAway)
//
// Co-op: the host's hands hold it, and the guests stand behind him in the bay; how high it hangs goes out with the scene's clock.

import * as THREE from 'three';
import { G, player, enemies } from '../state.js';
import { clamp, V3 } from '../utils.js';
import { scene, camera } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { offerWork, workHeld } from './handwork.js';
import { commsBusy } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { liftAway } from './endings.js';
import { squadAt, letGo } from './bodies.js';
import { handWalk } from '../allies/squad.js';
import { fadeTo, liftFade } from '../world/doorway.js';
import { bringMate, standMate, sendOff } from '../allies/company.js';
import { heroCut } from '../allies/hero-ally.js';
import { animateCivilian } from '../enemies/civilian.js';
import { lastDoor, doorAt } from '../world/last-door.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { makeHaze } from '../fx/haze.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { VAEL_FIGHTS } from '../data/campaign-jedi.js';
import { DOOR as D } from '../data/last-ship.js';

let API = { mark: (m) => m, unmark(){}, dropKids(){}, kick: () => '', color: () => 0xffffff };
export function bindLastShip(api){ API = { ...API, ...api }; }
const ID = 'door', VAEL = VAEL_FIGHTS.name, FRAME = { x: D.at[0], y: 0, z: D.at[1], yaw: 0 }, _p = new THREE.Vector3(), _q = new THREE.Vector3();
const spotOf = ([x, z]) => ({ x: D.at[0] + x, z: D.at[1] + z });

export const LAST_KIND = {
  cue: 'chase',
  music: () => ({ urgency: 0.8, danger: true, focus: true }),
  begin(o, s){ API.dropKids(); const p = spotOf(D.go.spot); s.t = 0; s.phase = 'run'; s.mark = API.mark(makeBeacon(p.x, p.z, 0, API.color(), 2.2)); doorAt(D.h); },
  update(o, s, dt){
    if (s.phase === 'over') return true;
    if (s.phase === 'door'){ if (inHand() !== ID) away(o, s); return false; }
    s.t += dt; pulseMarker(s.mark, dt, G.gt); setObjectiveHud({ kicker: API.kick(), title: o.title, status: D.hud.status, warn: true });
    const p = spotOf(D.go.spot), h = nearHero(p.x, p.z).pos; if (Math.hypot(h.x - p.x, h.z - p.z) > D.go.r && s.t < D.go.by) return false;
    API.unmark(s.mark); sweep(); s.phase = 'door';
    if (!lastDoor() || !playInHand(ID)) away(o, s);
    return false;
  },
};
export const lastShipSpot = () => { const p = spotOf(D.go.spot); return [p.x, p.z]; };
const away = (o, s) => { s.phase = 'over'; liftAway(o); };
// whatever was still after you is behind the door now, or was never quite there
function sweep(){
  for (const e of [...enemies]){ if (!e.dead && e.group) burst(V3(e.group.position.x, 1.2, e.group.position.z), 0x4a3a34, 12, 4, 3, 0.9); removeEnemy(e); }
  enemies.length = 0; G.spawnQueue.length = 0;
}

// how high the ramp is, `in` m from the door (the gunship's: world/arenas/outpost.js)
const lie = (far) => clamp((far - 4.2) * 0.376, 0, 1.2);
const glowBlade = (c) => { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 1.25, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), halo = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.3, 4, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); core.position.y = halo.position.y = 0.72; g.add(core, halo); g.visible = false; scene.add(g); return g; };
const dropGlow = (g) => { scene.remove(g); g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); };

sceneBook(ID, (_, S) => {
  const L = lastDoor(); if (!L) return null;
  const C = D.scene, B = D.board, H = D.hold, V = C.vexis, host = !S.follows; let y = D.h, vy = 0, st = 'up', off = 0, said = false, strainT = 0, fellAt = 0, cut = 0, him = null, posted = [], went = 0, walked = 0, dark = false;
  const vex = makeFigure('DARTH VEXIS', ...(() => { const p = spotOf(V.from); return [p.x, p.z]; })(), 0, { scene: true });
  const blue = glowBlade(VAEL_FIGHTS.blade), red = glowBlade(0xff2a30);
  const haze = makeHaze({ x: FRAME.x, z: FRAME.z - 10.5, w: 15, h: 5.5, d: 8, n: 26, color: 0x2e2226, tint: 0x6a3020, op: 0.75 });
  const low = () => S.at(0, y + 0.02, 0, _q);
  const put = (p) => { const q = spotOf(p); return [q.x, q.z]; };
  return {
    D: C, A: FRAME, ready: true, over: () => !lastDoor(), get noSkip(){ return st === 'held'; },   // (F is on the door)
    begin(){ doorAt(D.h); API.dropKids(); if (host){ him = bringMate(VAEL_FIGHTS, ...put(C.vael), Math.PI); if (him && him.hb) him.hb.S.state.easy = true; posted = squadAt(FRAME, C.squad, 0, -2, () => false, him); } },
    act(what){
      if (what === 'come' && vex){ const [x1, z1] = put(V.to); vex.walk = { x0: vex.g.position.x, z0: vex.g.position.z, x1, z1, k: 0, t: V.secs }; SFX.ignite('dark', vex.g.position); }
      if (what === 'drop'){ st = 'falling'; if (him) heroCut(him, 0, 'right'); S.at(-2.6, 1.5, -0.9, _p); sparks(_p, 0xffd27a, 14, 8, { life: 0.4, size: 0.3 }); SFX.saberHit(_p, 1); sfx(90, 0.7, 'sawtooth', 0.05, 48); }
      if (what === 'catch'){ st = 'held'; y = Math.min(y, H.most); if (S.me && !S.slot) player.touch = {}; SFX.heavy(low().clone()); G.shake = Math.max(G.shake, 0.4); }
      if (what === 'fall'){ st = 'slit'; fellAt = S.t; if (S.mine) player.touch = null; if (him){ if (him.hb) him.hb.S.state.easy = false; standMate(him, ...put([-0.9, -2.9]), Math.PI); } if (vex){ vex.walk = null; const [x, z] = put([0.5, -5.2]); vex.g.position.set(x, 0, z); const w = vex.g.userData.weaponArm; if (w) w.visible = false; } }
      if (what === 'shut'){ st = 'shut'; blue.visible = red.visible = false; if (host) sendOff(VAEL); him = null; if (vex) vex.g.visible = false; }
      if (what === 'board'){ st = 'board'; y = 0; went = S.t; for (const a of posted) a.hand = (a, h) => { const p = a.group.position, up = p.z - FRAME.z > B.foot; handWalk(a, FRAME.x + (up ? 0 : p.x < FRAME.x ? -0.6 : 0.6), FRAME.z + (up ? B.hatch : B.foot + 0.3), 3.2, h, true); p.y = lie(p.z - FRAME.z); if (p.z - FRAME.z > B.hatch - 0.3) a.group.visible = false; return { still: false }; }; }
      if (what === 'dark'){ dark = true; fadeTo(1, 0.5, true); }
    },
    // he won't be done talking until his line is read; and then it is up to you
    wait(b, secs){
      if (b.wait === 'say') return commsBusy() && secs < 6;
      off = workHeld(ID) ? 0 : off + 1 / 60; said = true;
      return secs < H.most_s && !(off > H.quit);
    },
    step(dt){
      const holding = st === 'held';
      if (S.mine && holding){ const p = playerPos(); offerWork({ id: ID, x: p.x, z: p.z, r: 2, kind: 'hold', what: said ? 'letgo' : 'holdup', release: said, time: 99, show: S.fill, own: true }); }
      if (holding){
        if (host){ const on = S.me && workHeld(ID); y = clamp(y + (on ? H.up : -H.down * (y - H.least + 0.35)) * dt, H.least, H.most); S.fill = (y - H.least) / (H.most - H.least); }
        else y = H.least + S.fill * (H.most - H.least);
        if ((strainT -= dt) <= 0){ strainT = 0.16; sfx(52 + Math.random() * 14, 0.2, 'sawtooth', 0.03, 40); if (Math.random() < 0.6){ S.at((Math.random() - 0.5) * D.w, y + 0.05, -0.1, _p); sparks(_p, 0xffb45a, 2, 3, { life: 0.35, size: 0.18 }); } G.shake = Math.max(G.shake, 0.05); }
        if (S.me && !S.slot){ const s = Math.sin(S.t * 31) * 0.008; const T = player.touch || (player.touch = {}); T.at = S.at(0.55 + 0.34, Math.min(y, 2.75) - 0.06 + s, 0.62, T.at); T.left = S.at(0.55 - 0.34, Math.min(y, 2.75) - 0.06 - s, 0.62, T.left); T.lean = 0.16; T.elbow = 0.7; }
      } else if (st === 'falling'){ vy += 5 * dt; y = Math.max(H.most, y - vy * dt); }
      else if (st === 'slit'){
        vy += 14 * dt; if (y > H.slit){ y = Math.max(H.slit, y - vy * dt); if (y === H.slit){ vy = 0; SFX.slam(low().clone()); G.shake = Math.max(G.shake, 0.9); S.at(0, 0.3, 0, _p); burst(_p, 0x9aa4b0, 26, 6, 1.5, 0.8); } }
        under(S.t - fellAt, dt);
      } else if (st === 'shut' && y > 0){ vy += 10 * dt; y = Math.max(0, y - vy * dt); if (y === 0){ SFX.slam(low().clone()); G.shake = Math.max(G.shake, 1.1); } }
      doorAt(y);
      if (vex){ vex.look = _q.set(FRAME.x + C.vael[0], 1.6, FRAME.z + C.vael[1]).clone(); vex.talk = S.speaker === 'DARTH VEXIS'; stepFigure(vex, dt); }
      if (him && st !== 'slit'){ const f = S.shot === 'vael' || st === 'held' ? 0.18 : Math.PI; him.hand = () => ({ face: him.group.rotation.y, still: true }); const d = Math.atan2(Math.sin(f - him.group.rotation.y), Math.cos(f - him.group.rotation.y)); him.group.rotation.y += d * Math.min(1, dt * 5); }
      haze.step(dt, camera);
      if (st === 'board' || st === 'shut' && dark) goUp(S.t - went, dt);
      for (const k of L.kids) if (k.m.visible) animateCivilian(k.m, k.st, dt, false, st === 'up' ? k.cower * 0.5 : k.cower);
    },
    end(){ haze.dispose(); if (vex) dropFigure(vex); dropGlow(blue); dropGlow(red); if (host) sendOff(VAEL); doorAt(0); player.touch = null;
      for (const a of posted) a.group.visible = true; letGo(posted);
      if (S.me) player.moveVel.set(0, 0, 0); if (dark){ L.ship.group.visible = false; for (const k of L.kids) k.m.visible = false; liftFade(); } },   // (it has gone: game/endings.js has it now)
  };
  // up the ramp: the children nearest the hatch first, then you (and a party behind you)
  function goUp(t, dt){
    [...L.kids].sort((a, b) => b.m.position.z - a.m.position.z).forEach((k, n) => { if (k.go == null) k.go = B.kids[0] + n * B.kids[1]; });
    for (const k of L.kids){ if (!k.m.visible || t < k.go) continue; k.cower = 0; toward(k.m.position, L.x + clamp(k.m.position.x - L.x, -0.6, 0.6), B.kid * dt, k.m); if (k.m.position.z - FRAME.z > B.hatch - 0.2) k.m.visible = false; }
    if (!S.me) return; const p = playerPos(), lane = L.x + B.lanes[S.slot], v = t > B.you[0] + S.slot * B.you[1] && p.z - FRAME.z < B.hatch - 0.5 ? B.pace * Math.min(1, (walked += dt) * 2.5) : 0;
    const x = p.x, z = p.z; toward(p, lane, v * dt); const d = Math.atan2(lane - x, v ? 0.9 : 1) * (p.z - FRAME.z < B.foot ? 1 : 0) - player.group.rotation.y; player.faceYaw = player.group.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 4.5); G.yaw = player.faceYaw;
    if (dt > 0) player.moveVel.set((p.x - x) / dt, 0, (p.z - z) / dt);
  }
  // m nearer the hatch: across to its lane on the way to the foot of the ramp, then straight up it (g: turned the way it goes)
  function toward(p, x, m, g){ const dx = x - p.x, dz = Math.max(0.6, FRAME.z + B.foot - p.z), l = Math.hypot(dx, dz); p.x += dx / l * m; p.z += dz / l * m; p.y = lie(p.z - FRAME.z); if (g) g.rotation.y = Math.atan2(dx, dz); }
  // two blades in the smoke, low down, and the light they throw on the floor. His goes out
  function under(t, dt){
    const n = D.under.clash.filter(q => t > q).length, next = D.under.clash[n] ?? 9, u = Math.max(0, 1 - (next - t) / 0.32), over = t > D.under.out;
    const swing = (g, x, z, side, k) => { S.at(x, 0.55, z, g.position); const a = side * (0.5 + 1.05 * (n % 2 ? 1 - k : k)); g.rotation.set(0.35 * side, 0, a + Math.PI * (0.5 + 0.12 * side)); };
    blue.visible = !over && t > 0.15; red.visible = t > 0.15; swing(blue, -0.35 - 0.12 * Math.sin(t * 3), -3.0 - t * 0.12, 1, u); swing(red, 0.45 + 0.15 * Math.sin(t * 2.3), -3.5 + t * 0.04, -1, u);
    if (over){ S.at(0.35, 0.95, -3.3, red.position); red.rotation.set(0, 0, 2.65); }
    if (n > cut){ cut = n; S.at(0.05, 0.5, -3.2, _p); sparks(_p, 0xdfe8ff, 14, 7, { life: 0.35, size: 0.28 }); SFX.saberHit(_p, n % 3 ? 1 : 1.5); if (him) heroCut(him, n % 3, n % 2 ? 'left' : 'right'); }
    if (over && him){ const g = him.group; him.hand = () => ({ face: Math.PI, still: true }); g.rotation.x += (-1.42 - g.rotation.x) * Math.min(1, dt * 6); }
    if (over && cut < 99){ cut = 99; S.at(-0.35, 0.5, -3.2, _p); SFX.retract('niman', _p); }
  }
});
