// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// MEETING TAVI (data/tavi-meet.js has the words, the lenses and the places): the child at the foot of the ramp in Act I, and the same
// child in a cell on Tessaril when you come back for them. Each comes at the end of an objective marked `tavi`, before anything
// that objective does as it ends: the transport doesn't lift until Tavi is on it (game/mission.js asks taviWaits). Nobody asks
// anything in the middle of a fight: whoever is still standing is beaten first (game/mopup.js).
//
// Co-op: a scene in your hands (game/in-hand.js), so every screen plays it, with the host's hero in it and the others stood by.

import * as THREE from 'three';
import { G, player, enemies } from '../state.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { toon, inkify } from '../world/ink.js';
import { storyHero } from '../data/campaign.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { sitRig } from '../player/anim/sit.js';
import { handTo } from '../player/anim/touch.js';
import { headTo } from '../player/anim/kneel.js';
import { S as SFX } from '../audio/sfx.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { squadAt, letGo } from './bodies.js';
import { clearComms } from './story.js';
import { hear } from './hear.js';
import { TAVI_MEET } from '../data/tavi-meet.js';

const ID = 'tavimeet', OTHER = { home: 'tavihome' },   // (OTHER: scenes of their own that wait the same way: game/tavi-home.js)
  v3 = () => new THREE.Vector3(), ease = (k) => k * k * (3 - 2 * k), near = (v, to, by) => v + Math.max(-by, Math.min(by, to - v));

// the host, as an objective is done: true for as long as it has to wait. s: the objective's own state (a retry has a new one).
// clear: asked every frame until the field is (true: it is)
export function taviWaits(o, s, clear){
  const D = o && (TAVI_MEET[o.tavi] || OTHER[o.tavi]), id = o && OTHER[o.tavi] || ID; if (!D || s.tavi === 'met') return false;
  if (!s.tavi){
    if (G.hero !== 'jedi' || D.story && !(G.chapter >= 0 && storyHero() === 'jedi')){ s.tavi = 'met'; return false; }
    s.tavi = 'clear';
  }
  if (s.tavi === 'clear'){
    if (!clear()) return true;
    s.tavi = 'on';
    for (const e of [...enemies]) removeEnemy(e); enemies.length = 0; G.spawnQueue.length = 0; clearComms();   // (a guard who never saw you, a beast: nobody walks into a goodbye)
    if (!playInHand(id, o.tavi)){ s.tavi = 'met'; return false; }
  }
  if (inHand() === id) return true;
  s.tavi = 'met'; return false;
}

sceneBook(ID, (id, S) => {
  const D = TAVI_MEET[id]; if (!D) return null;
  const [ax, az, ayaw] = D.at, A = { x: ax, y: groundAt(ax, az, 1.5), z: az, yaw: ayaw };
  const F = makeFigure('TAVI, EIGHT', ax, az, ayaw + (id === 'ramp' ? Math.PI : 0), { scene: true }); if (!F) return null;
  F.name = 'TAVI';
  const props = [], add = (m, x, y, z) => { S.at(x, y, z, m.position); m.rotation.y = A.yaw; m.userData.noBake = true; scene.add(m); props.push(m); return m; };
  let posted = [], sit = D.sit ? 1 : 0, seated = !!D.sit, hold = 0, held = false, reach = 0, offered = false, saw = !D.sit, eyes = null;
  const eyeOf = (out) => { const h = F.target.rig.head; h.getWorldPosition(out); out.y += 0.12; return out; };
  // (where the two hands meet: lower while Tavi is sat down)
  const meet = () => S.at(0.04, 1.28 - 0.2 * sit, id === 'cell' ? 1.05 - 0.27 * sit : 0.66, v3());
  F.lay = (dt) => {
    const R = F.target.rig; if (sit > 0) sitRig(R, F.target.vis, D.sit, ease(sit), { size: F.scale, lean: 0.22 });
    if (reach > 0) handTo(R, 1, meet(), ease(reach), 0.35);
    if (eyes) headTo(R, eyes, 1);
  };
  return {
    D, A,
    begin(){
      if (!S.follows) posted = squadAt(A, D.squad, 0, 0, () => false);
      if (D.sit){ const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, D.sit, 0.5), toon(0x4a4e58)); m.castShadow = m.receiveShadow = true; inkify(m, 0.006); add(m, 0, D.sit / 2, -0.08); }
      if (D.door){ const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.9), new THREE.MeshBasicMaterial({ color: 0x54402a })); add(m, 0, 1.96, -1.24); }
      for (let i = 0; i < 20; i++) stepFigure(F, 1 / 30);
    },
    act(what, late){
      if (what === 'turn'){ F.turning = A.yaw; }
      if (what === 'kneel' && S.me) player.kneel = {};
      if (what === 'see') saw = true;
      if (what === 'offer') offered = true;
      if (what === 'shake' || what === 'up'){ held = offered = true; hold = 0; if (late < 0.6) SFX.uiHover(); if (what === 'up'){ seated = false; if (S.me) player.kneel = null; } }
      if (what === 'loose') held = offered = false;
      if (what === 'go'){ held = offered = false; if (S.me) player.kneel = null; const a = F.g.position, b = S.at(D.go.to[0], 0, D.go.to[1], v3()); F.walk = { x0: a.x, z0: a.z, x1: b.x, z1: b.z, k: Math.min(0.99, late / D.go.secs), t: D.go.secs }; }
    },
    step(dt){
      const mine = S.doer, at = mine && mine.group ? mine.group.position : S.at(0, 0, 1.4, v3()), low = mine === player && player.kneel ? 1.62 : 2.12;
      const to = saw ? v3().set(at.x, at.y + low, at.z) : S.at(0.35, 0.3, 1.0, v3()); eyes = F.walk ? null : (eyes || to.clone()).lerp(to, Math.min(1, dt * 5));
      if (F.turning != null){ const g = F.g, off = Math.atan2(Math.sin(F.turning - g.rotation.y), Math.cos(F.turning - g.rotation.y)); g.rotation.y += off * Math.min(1, dt * 4); if (Math.abs(off) > 1) eyes = null; }
      sit = near(sit, seated ? 1 : 0, dt * 1.6); reach = near(reach, held || offered && S.fill >= 1 ? 1 : 0, dt * 3); hold += dt;
      F.talk = S.speaker === 'TAVI'; F.busy = !F.walk && sit > 0; hear(F.target, 'TAVI'); F.grip = { L: 0.4, R: reach > 0.5 ? 0.6 : 0.4 }; stepFigure(F, dt);
      if (D.sit){ const p = S.at(0, 0, 0.5 * (1 - ease(sit)), v3()); F.g.position.x = p.x; F.g.position.z = p.z; }   // (up, and a step out from the box)
      if (S.mine){ const h = eyeOf(v3()); if (F.walk || S.shot === 'off') player.touch = { look: h }; else { const p = meet(); if (held) p.y += Math.sin(hold * 9) * 0.03 * Math.max(0, 1 - hold); player.touch = held || offered ? { at: p, look: h, elbow: 0.35, lean: 0.12 } : { look: h }; } }
    },
    end(){ letGo(posted); player.touch = null; dropFigure(F); for (const m of props){ scene.remove(m); m.traverse(o => { if (o.isMesh){ o.geometry.dispose(); } }); } },
  };
});

// tests and pictures (window.GAME.taviMeet)
export const taviMeetApi = { data: TAVI_MEET, play: (id) => playInHand(ID, id), id: ID };
