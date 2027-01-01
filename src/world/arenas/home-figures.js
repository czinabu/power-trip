// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY'S PEOPLE AT HOME: how each of data/home-folk.js is built and what they are doing there. world/arenas/tython-folk.js
// stands them among the hub's own people, and steps them.
//
//   homePeople(P)       a place as entries for tython-folk.js: who lives there, and whoever is with them
//   homeSlowly(p, n)    the body of one, a piece at a time (engine/slowly.js)
//   homePose(f, dt)     what they are doing, over the figure's own step. f: { F, p, seed, near }. Hands follow what they hold,
//                       and their eyes come to you when you are near enough to talk to (f.eyes: a point, f.notice 0..1)

import * as THREE from 'three';
import { G } from '../../state.js';
import { CAST } from '../../data/cast.js';
import { KINDS } from '../../data/home-folk.js';
import { castSlowly, drawBlade } from '../../game/cast.js';
import { sitTrooper } from '../../game/seated.js';
import { reachFor } from '../../game/shoulder.js';
import { bind } from '../../game/bodies.js';
import { bucketMesh, ownHelm, knuckles, LAND, TAPS } from '../../game/rook.js';
import { KNOCK } from '../../data/rook.js';
import { slim } from '../../player/model/slim.js';
import { sitRig } from '../../player/anim/sit.js';
import { handTo } from '../../player/anim/touch.js';
import { headTo } from '../../player/anim/kneel.js';
import { toonUnique, inkify } from '../ink.js';
import { looseThing } from '../find-props.js';
import { knockSound, anvil } from '../../audio/knock.js';
import { sparks } from '../../fx/ink.js';
import { NINE } from '../../data/the-nine.js';
import { nineChild, nineEyes, nineHands } from '../../game/the-nine.js';
import { animateCivilian } from '../../enemies/civilian.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3();

export function homePeople(P){
  if (P.gone) return withThem(P);
  return [{ home: P, who: P.who, kind: P.kind, seed: P.seed, x: P.at[0], z: P.at[1], toward: P.face, does: P.does || 'stand', high: P.high || 0, hand: P.hand || 1.1, wears: P.wears, cuffs: P.cuffs, empty: P.empty, nine: P.nine, mark: P.mark, name: P.name,
    ...(P.does === 'drill' ? { drill: 1.7 } : {}), ...(P.does === 'kneel' ? { kneel: true } : {}) }, ...withThem(P)];
}
const withThem = (P) => (P.with || []).map(q => ({ hand: 1.1, ...q, does: q.does || (q.hammer ? 'hammer' : q.kneel || q.drill ? undefined : 'stand'), beside: P.id }));

/* ---------- the bodies ---------- */
// her hammer, and theirs: a square head on a long handle, up out of the fist
function hammer(){
  const g = new THREE.Group(), head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), toonUnique(0x5a6068)), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.46, 8), toonUnique(0x5a3e2a));
  head.position.y = 0.3; shaft.position.y = 0.09; inkify(head, 0.008); g.add(head, shaft); return g;
}
function pen(){ const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.16, 6), toonUnique(0x7a2a1c)), g = new THREE.Group(); m.position.set(0, -0.09, 0.03); m.rotation.x = -0.5; g.add(m); return g; }
// one of the nine (data/the-nine.js): a child on the crowd's body, not the story cast's, so it steps itself
function nineFigure(p, n){
  const g = nineChild(NINE.find(K => K.id === p.nine)), st = {}, F = { g, kind: 'child', name: p.name, scale: 1, t: n };
  if (p.mark === 'eyes') nineEyes(g); if (p.mark === 'hands') nineHands(g);
  F.step = (dt, yaw) => {   // (round to whoever comes near, as far as anybody would standing there, and back)
    const to = F.look ? Math.atan2(F.look.x - g.position.x, F.look.z - g.position.z) : yaw, off = clamp(Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)), -1.3, 1.3), d = yaw + off - g.rotation.y;
    g.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3.4); g.userData.talk = F.talk; animateCivilian(g, st, dt);
  };
  return F;
}
export function* homeSlowly(p, n){
  if (p.nine) return nineFigure(p, n);
  const def = p.who ? CAST[p.who] : KINDS[p.kind] && KINDS[p.kind][(p.seed || 0) % KINDS[p.kind].length]; if (!def) return null;
  const F = yield* castSlowly(p.who || '', def, { empty: true, unslung: true }); if (!F) return null;
  F.t = n * 2.3 + 1; F.atEase = true; F.seed = n; F.g.scale.setScalar(F.scale);
  if (F.kind === 'hero'){
    const R = F.target.rig; F.sort = p.kind || p.who; F.film = false;
    if (!def.saber || p.does !== 'drill') slim(F.target, { wears: def.as === 'jedi' ? null : def.as });
    if (R.back && p.does === 'sit') R.back.scale.setScalar(0.001);   // (nobody sits down with a jetpack on)
    if (p.does === 'drill' && def.saber) drawBlade(F.target, true);
    if (p.wears){ const h = p.wears === 'own' ? ownHelm() : bucketMesh(), own = p.wears === 'own'; h.position.set(0, own ? 0.12 : 0.13, 0); h.rotation.set(own ? 0.02 : 0.05, own ? 0 : 0.08, own ? 0 : 0.06); h.scale.setScalar(own ? 1.16 : 1.2); R.head.add(h); }
    const tool = p.does === 'hammer' ? hammer() : p.does === 'write' ? pen() : p.does === 'work' ? looseThing('find-wrench', 1) : null;
    if (tool){ tool.position.set(0, -0.08, 0.03); if (p.does === 'hammer') tool.rotation.set(1.35, 0, 0); if (p.does === 'work'){ tool.position.set(0, -0.09, 0.12); tool.rotation.set(0, -Math.PI / 2, 0); } R.armR.wr.add(tool); }
  } else if (p.cuffs) bind(F);
  if (p.empty && F.g.userData.shield) F.g.userData.shield.visible = false;
  F.busy = !!p.does && p.does !== 'stand' || !!p.drill || !!p.kneel;   // (the whole body is what they are doing: game/cast-idle.js)
  F.lay = F.kind === 'hero' && p.does && !['stand', 'drill', 'kneel'].includes(p.does) ? (dt) => lay(F, p, dt) : null;
  return F;
}

/* ---------- what they are doing ---------- */
// a point `out` m in front of them, `side` to their right as they stand, `up` off the floor, in the world
function reach(F, side, up, out, to){ const y = F.g.rotation.y, s = Math.sin(y), c = Math.cos(y), p = F.g.position; return to.set(p.x + s * out - c * side, p.y + up, p.z + c * out + s * side); }
const BLOW = 1.5;   // s from one blow of a hammer to the next
function lay(F, p, dt){
  const R = F.target.rig, t = G.gt + F.seed * 0.7, s = F.scale;
  if (p.does === 'sit') sitRig(R, F.target.vis, p.high, 1, { size: s, lean: 0.08 + Math.sin(t * 0.5) * 0.015 });
  if (p.does === 'hammer'){
    // up slowly, and down in no time: the head of it lands on the anvil as the hand comes level with it
    const k = t % BLOW / BLOW, up = k < 0.62 ? smooth(k / 0.62) : k < 0.72 ? 1 - smooth((k - 0.62) / 0.1) : 0, hit = Math.floor(t / BLOW);
    R.torso.rotation.x = 0.36 - up * 0.28; R.torso.rotation.y = -0.16 * up; R.chest.rotation.x = 0.06;
    handTo(R, 1, reach(F, 0.24 + up * 0.06, p.hand - 0.04 + up * 0.62, 0.42 - up * 0.2, _a), 1, 0.6); handTo(R, -1, reach(F, -0.2, p.hand - 0.1, 0.44, _b), 1, 0.5);
    R.armR.wr.rotation.x = 0.35 - up * 0.75; F.grip = { L: 0.7, R: 1 };
    if (k > 0.72 && F.hit !== hit){ if (F.hit != null && F.heard){ reach(F, 0.05, p.hand - 0.1, 0.72, _a); anvil(_a, 0.32); sparks(_a.clone(), 0xffc070, 7, 4); } F.hit = hit; }
  }
  if (p.does === 'write'){
    const w = t % 7 < 4.6, x = 0.02 + (w ? (t % 7) / 4.6 * 0.16 : 0.16);   // (a line, and then a look at it. The lean first: a hand is put where it goes from the body as it stands)
    R.torso.rotation.x = 0.26;
    handTo(R, 1, reach(F, x + 0.06, p.hand + (w ? Math.sin(t * 19) * 0.004 : 0.06), 0.58 + Math.sin(t * 13) * (w ? 0.008 : 0), _a), 1, 0.4); handTo(R, -1, reach(F, -0.3, p.hand - 0.02, 0.46, _b), 1, 0.4); F.grip = { L: 0.3, R: 0.75 };
  }
  if (p.does === 'work'){
    const w = Math.sin(t * 2.1), on = t % 9 < 6 ? 1 : 0.2;   // (a quarter turn, and back for another)
    R.torso.rotation.x = 0.13;
    handTo(R, 1, reach(F, 0.12 + w * 0.05 * on, p.hand + 0.02 + Math.cos(t * 2.1) * 0.05 * on, 0.52, _a), 1, 0.7); handTo(R, -1, reach(F, -0.2, p.hand - 0.05, 0.54, _b), 1, 0.7); F.grip = { L: 0.6, R: 0.95 };
  }
  if (p.does === 'knock') knocking(F, R, t);
  // their eyes: on what they are at, and on you
  const k = F.notice || 0; if (p.does === 'sit' && !(k > 0)) return;
  if (p.does !== 'sit' && p.does !== 'knock') headTo(R, reach(F, 0, p.does === 'work' ? p.hand : 1.0, 0.75, _e), 1);
  if (k > 0 && F.eyes) headTo(R, F.eyes, smooth(k));
}
// three knocks on what is on his own head, every so often. He never gets tired of it
function knocking(F, R, t){
  const u = t % 8 - 1, on = smooth((u + 0.4) / 0.35) * (1 - smooth((u - TAPS - 0.35) / 0.4)); if (on <= 0){ F.taps = 0; F.grip = null; return; }
  const far = u < 0 ? 1 : u > TAPS + 0.3 ? 1 : knuckles(u); R.head.updateWorldMatrix(true, false); R.head.localToWorld(_a.set(0.27 + far * 0.13, 0.2, 0.07)); handTo(R, 1, _a, on, 1); F.grip = { L: 0.45, R: 1 };
  const n = Math.floor((u - LAND) / KNOCK.gap) + 1; if (u >= LAND && n > (F.taps || 0) && n <= KNOCK.n){ if (F.heard) knockSound(F.tin ? 'tin' : 'helm', _a.clone(), 0.3, n - 1); F.taps = n; }
}
// a trooper's body has no such hook: its legs and hands, after its own step
export function homeTrooper(F, p, dt){
  const g = F.g, floor = F.floor;
  if (p.does === 'sit'){ sitTrooper(F, dt, { high: p.high, floor, lean: 0.12, look: F.notice > 0.5 ? F.eyes : null }); g.updateMatrixWorld(true); if (!p.cuffs) for (const s of [-1, 1]) reachFor(g, s, reach(F, 0.17 * s, p.high + 0.22, 0.36, _a), 1); }
  if (p.does === 'write'){ const t = G.gt; if (g.userData.chest) g.userData.chest.rotation.x += 0.12; g.updateMatrixWorld(true); reachFor(g, 1, reach(F, 0.1 + (t % 6) / 6 * 0.12, p.hand + Math.sin(t * 17) * 0.004, 0.5, _a), 1); reachFor(g, -1, reach(F, -0.28, p.hand - 0.03, 0.46, _b), 1); }
}
