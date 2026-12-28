// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AFTER YOU: the clones find the Jedi (data/after-you.js has the words, the lenses and the places; the ground is world/arenas/sallow.js).
// Two kinds of objective, and the two moving fronts of data/front.js between them:
//
//   REACH   the landing with nobody on it: three things to look at, and the last is a door. What is behind it is a scene in your hands
//           (game/in-hand.js). As it closes the men take the sea wall and two of them you (muster)
//   RAMPS   the landing is yours: back to the ramp, where the children go aboard, and the ship goes
//
// The lamps, the prints, the doll and the ship's own lights are drawn by every screen for itself, out of where the mission is.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { clamp, V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { shared } from '../state.js';
import { sallowLamps } from '../world/arenas/sallow.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian } from '../enemies/civilian.js';
import { bladeUnlit, toggleBlade } from '../player/holster.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { allies } from '../allies/squad.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, commsBusy, dropComms } from './story.js';
import { reachFor, youReach } from './shoulder.js';
import { castBody, stepBody, dropBody, unarm } from './bodies.js';
import { SEARCH as Q, YARD, RAMP, HELM, SEXTON } from '../data/after-you.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff, lift(){}, gone(){}, muster(){} };
export function bindAfterYou(api){ API = { ...API, ...api }; }
const TAG = 'afteryou', FRESH = () => ({ on: false, k: 0, st: '', t: 0, mark: null, lit: 0, want: null, things: null, ship: null });
let N = FRESH();
export const afterYouState = () => N;
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt);
const frame = (D) => ({ x: D.at.x, y: groundAt(D.at.x, D.at.z, 1), z: D.at.z, yaw: D.at.yaw });

/* ---------- the landing, and nobody on it ---------- */
export const REACH_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.15 * N.k, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.k = 0; N.st = 'go'; N.t = 0; beacon(); },
  update(o, s, dt){
    if (N.st === 'over') return true;
    N.t += dt;
    if (N.st === 'scene'){ if (inHand() !== 'doorkeepers' && N.t > 0.5) N.st = 'over'; return false; }
    const g = Q.signs[N.k], [x, z] = g.at, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    setObjectiveHud({ kicker: API.kick(), title: Q.hud.title, status: g.hud + (d > 6 ? ' · ' + Math.round(d) + ' M' : ''), frac: N.k / Q.signs.length });
    if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const id = 'reach' + N.k; if (N.t > 0.4) offerWork({ id, x, z, r: Q.near, kind: 'call', what: g.word });
    if (!takeCall(id)) return false;
    if (g.word === 'knock') for (const t of [0, 0.2, 0.42]) setTimeout(() => SFX.knock(V3(x, 1.3, z), g.sound || 'wood', 0.6), t * 1000);
    if (g.say){ dropComms(TAG); comms(g.say, { now: true, brisk: true, tag: TAG }); }
    if (N.mark){ API.unmark(N.mark); N.mark = null; }
    N.t = 0;
    if (++N.k < Q.signs.length){ beacon(); return false; }
    N.k = Q.signs.length - 1; N.st = 'scene'; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('doorkeepers')){ N.lit = 1; API.muster(); N.st = 'over'; }
    return false;
  },
};
function beacon(){ const [x, z] = Q.signs[N.k].at; N.mark = API.mark(makeBeacon(x, z, groundAt(x, z, 1), API.color(), 1.5)); }

/* ---------- the landing, taken ---------- */
export const RAMPS_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'back'; N.t = 0; const { x, z } = RAMP.at; N.mark = API.mark(makeBeacon(x, z, groundAt(x, z, 1), API.color(), 1.8)); },
  update(o, s, dt){
    if (N.st === 'gone') return true;
    N.t += dt;
    if (N.st === 'ramp'){ if (inHand() !== 'sixteen' && N.t > 0.5) N.st = 'gone'; return false; }
    const { x, z } = RAMP.at, h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    setObjectiveHud({ kicker: API.kick(), title: RAMP.hud.title, status: RAMP.hud.status + (d > 6 ? ' · ' + Math.round(d) + ' M' : ''), frac: null });
    pulseMarker(N.mark, dt, G.gt); if (d > RAMP.near) return false;
    API.unmark(N.mark); N.mark = null; N.st = 'ramp'; N.t = 0; dropComms(TAG); setObjectiveHud(null);
    if (!playInHand('sixteen')){ API.gone(); N.st = 'gone'; }
    return false;
  },
};

/* ---------- the two scenes ---------- */
// one of a scene's people: walk him from where he is to a spot of its frame, in s
const go = (F, A, [x, z], t) => { if (!F) return; const p = inFrame(A, x, 0, z, _p), g = F.g; F.walk = { x0: g.position.x, z0: g.position.z, x1: p.x, z1: p.z, k: 0, t }; };
const put = (who, A, [x, z], yaw) => { const p = inFrame(A, x, 0, z, _p); return castBody(who, p.x, p.z, A.yaw + yaw); };
const set = (F, A, [x, z], yaw) => { if (!F) return; const p = inFrame(A, x, 0, z, _p); F.walk = null; F.g.position.set(p.x, groundAt(p.x, p.z, A.y + 1), p.z); F.g.rotation.y = A.yaw + yaw; };
const eyes = (F) => F.g.position;
const low = (m) => ({ x: m.position.x, y: m.position.y - 0.7, z: m.position.z });   // (a child's face)
const child = (seed) => { const m = makeEvacuee('youngling', seed); m.rotation.order = 'YXZ'; scene.add(m); return { m, an: {}, at: 0 }; };
// the two who are at your side stay out of a scene that has them in it
function twins(on, names){ for (const a of allies) if (names.includes(a.def.name)){ a.group.visible = !on; } }

sceneBook('doorkeepers', (_, S) => {
  const D = YARD, A = frame(D), men = D.men.map(m => ({ F: put(m.t, A, m.from, Math.atan2(-m.from[0], 4.5 - m.from[1])), m }));
  let helm = put(HELM, A, D.sexton.from, 0), bare = null, H = null, kid = null, ship = null, door = false;
  const him = () => bare || helm;
  helm.g.visible = false;
  return {
    D, A, ready: true, armed: true,
    begin(){ if (S.mine && !player.holstered && !bladeUnlit()) toggleBlade(); },
    act(what, late){
      const now = late < 0.4;
      if (what === 'lamps'){ N.want = 1; if (now) for (let i = 0; i < 4; i++) setTimeout(() => sfx(160 + i * 30, 0.12, 'square', 0.03, 90), i * 130); }
      if (what === 'come' || what === 'lamps') men.forEach(({ F, m }, i) => { if (!F.gone && (what === 'come' || i > 1)){ F.gone = true; go(F, A, m.to, 1.5 + i * 0.12); if (now) setTimeout(() => SFX.knock(F.g.position, 'armor', 0.35), 300 + i * 140); } });
      if (what === 'lit' && S.mine && (player.holstered || bladeUnlit())) toggleBlade();
      if (what === 'out'){ helm.g.visible = true; go(helm, A, D.sexton.to, 1.1); if (now) SFX.knock(helm.g.position, 'wood', 0.5); }
      if (what === 'helm' && !bare){ const p = helm.g.position; bare = castBody(SEXTON, p.x, p.z, helm.g.rotation.y); dropBody(helm); helm = null; unarm(bare); if (now) SFX.knock(p, 'armor', 0.4); }
      if (what === 'child' && !H){ H = put('HINGE', A, D.hinge.from, 0); unarm(H); go(H, A, D.hinge.to, 1.5); kid = child(2); }
      if (what === 'down' && S.mine && !player.holstered && !bladeUnlit()) toggleBlade();
      if (what === 'aside'){ set(him(), A, D.sexton.aside, 0.2); door = true; }
      if (what === 'ship'){ ship = lights(); if (now){ sfx(46, 2.6, 'sawtooth', 0.05, 70); sfx(92, 2.4, 'sine', 0.04, 60); } }
      if (what === 'face'){ door = false; reachFor(him().g, 1, null, 0); set(him(), A, D.sexton.to, 0); }
    },
    step(dt){
      const me = inFrame(A, D.you[0], -0.1, D.you[2], _q).clone(), away = ship ? inFrame(A, 2, 3, 40).clone() : null;   // (a look is at somebody's feet: enemies/upper.js takes it from there up)
      for (const { F } of men) stepBody(F, dt, { look: away || me });
      if (helm) stepBody(helm, dt, { look: me, talk: S.speaker === SEXTON });
      if (bare) stepBody(bare, dt, { look: S.shot === 'child' && kid ? low(kid.m) : away && S.shot === 'sky' ? away : me, talk: S.speaker === SEXTON });
      if (door && bare) reachFor(bare.g, 1, inFrame(A, ...D.sexton.hold, _p), 1);
      if (H){ const g = H.g; stepBody(H, dt, { look: away && S.shot === 'sky' ? away : S.shot === 'child' ? low(kid.m) : me, talk: S.speaker === 'HINGE' });
        // her hand is in his: she is wherever he is, half a step behind
        const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), k = kid.m; _p.set(g.position.x - 0.5 * c + 0.06 * s, 0, g.position.z + 0.5 * s + 0.06 * c); k.position.set(_p.x, groundAt(_p.x, _p.z, A.y + 1), _p.z); k.rotation.y = g.rotation.y; animateCivilian(k, kid.an, dt);
        const hand = _p.set(0.27 - 0.5, 0.86, 0.1); g.localToWorld(hand); reachFor(g, -1, hand, 1); reachFor(k, 1, hand, 0.9); }
      if (ship) ship.step(dt);
    },
    end(){
      N.lit = N.want = 1; for (const { F } of men) dropBody(F); if (door && bare) reachFor(bare.g, 1, null, 0); if (helm) dropBody(helm); if (bare) dropBody(bare); if (H){ reachFor(H.g, -1, null, 0); dropBody(H); } if (kid) scene.remove(kid.m); if (ship) ship.drop();
    },
    done(){ API.muster(); },
  };
});
// a ship a long way out over the water, coming in: its lamps, and the glow under them
function lights(){
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.5, 8, 6), mats = [0xffffff, 0xff4a38, 0xbfe0ff].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false }));
  for (const [x, y, k] of [[-3.4, 0, 0], [3.4, 0, 0], [0, 2.6, 1], [-1.1, -0.5, 2], [1.1, -0.5, 2]]){ const m = new THREE.Mesh(geo, mats[k]); m.position.set(x, y, 0); g.add(m); }
  g.position.set(9, 27, 92); scene.add(g); let t = 0;
  return { step(dt){ t += dt; g.position.set(9 - t * 0.8, 27 - t * 1.6, 92 - t * 7); g.children[2].visible = t % 1 < 0.5; }, drop(){ scene.remove(g); geo.dispose(); mats.forEach(m => m.dispose()); } };
}

sceneBook('sixteen', (_, S) => {
  const D = RAMP, A = frame(D), K = D.kids; A.y = groundAt(A.x, A.z, 1);
  const X = { sex: put(SEXTON, A, D.sexton, -2.2), wick: put('WICK', A, D.wick, 1.2), needle: put('NEEDLE', A, D.needle, -1.7), hinge: put('HINGE', A, [-0.55, K.first - K.n * K.gap - 0.2], 0) }; unarm(X.hinge); unarm(X.sex);
  const kids = Array.from({ length: K.n + 1 }, (_, i) => { const k = child(i === K.n ? 2 : i + 3); k.d = K.first - i * K.gap; k.x = (i % 2 ? 0.22 : -0.22); return k; }), last = kids[K.n];
  let walk = false, k = 0, want = 0, gun = null, gone = false;
  const rag = tooka(); rag.scale.setScalar(1.1); rag.position.set(0.17, 0.62, 0.2); rag.rotation.set(-0.5, 0.5, 0.3); last.m.add(rag);
  last.d = K.first - K.n * K.gap - 0.1; last.x = -0.05; last.wait = true;
  twins(true, ['HINGE', 'WICK']);
  const lie = (d) => d < K.lip ? groundAt(A.x, A.z + d, A.y + 1) : A.y + K.y[0] + (K.y[1] - K.y[0]) * Math.min(1, (d - K.lip) / (K.top - K.lip));
  const place = (q) => { inFrame(A, q.x * (q.d > K.lip ? 0.6 : 1), 0, q.d, _p); q.m.position.set(_p.x, lie(q.d), _p.z); q.m.rotation.y = A.yaw; q.m.visible = q.d < K.top; };
  kids.forEach(place);
  return {
    D, A, ready: true,
    begin(){ N.ship = 1; if (S.mine && !player.holstered && !bladeUnlit()) toggleBlade(); },
    act(what, late){
      const now = late < 0.4;
      if (what === 'file') walk = true;
      if (what === 'sixteen'){ last.wait = false; go(X.hinge, A, D.hinge, 1.8); }
      if (what === 'rifle' && X.needle && X.wick){ X.swap = 1.5; }
      if (what === 'close'){ set(X.hinge, A, [3.0, -2.4], -0.6); set(X.sex, A, D.hands.sexton, -Math.PI / 2); X.near = true; if (S.mine) S.stand(...D.hands.you); }
      if (what === 'offer') want = 0.6;
      if (what === 'taken'){ want = 1; if (now) SFX.knock(X.sex.g.position, 'armor', 0.35); }
      if (what === 'lift' && !gone){ gone = true; want = 0; for (const q of kids) q.m.visible = false; if (S.mine) S.stand(-2.4, null, -2.2, 0.4); set(X.sex, A, [-1.2, -2.6], 0.2); set(X.hinge, A, [2.4, -1.4], -0.2); set(X.wick, A, [3.8, -2.2], -0.3); set(X.needle, A, [4.9, -1.7], -0.4); API.lift(); }
    },
    step(dt){
      const me = X.near ? inFrame(A, D.hands.you[0], 0, D.hands.you[2]).clone() : inFrame(A, D.you[0], 0.2, D.you[2]).clone(), up = shared.refugeShip ? { x: shared.refugeShip.group.position.x, y: shared.refugeShip.group.position.y + 1, z: shared.refugeShip.group.position.z } : me;
      if (walk && !gone) for (const q of kids) if (!q.wait && q.d < K.top && (q.d += K.speed * dt) >= K.top) q.m.visible = false;   // (aboard)
      for (const q of kids) if (!gone && q.d < K.top){ place(q); animateCivilian(q.m, q.an, dt); }
      const quiet = S.shot === 'file' || S.shot === 'last';
      stepBody(X.sex, dt, { look: gone ? up : quiet ? low(last.m) : S.shot === 'wick' ? eyes(X.wick) : me, talk: S.speaker === SEXTON });
      stepBody(X.hinge, dt, { look: gone ? up : low(last.m), talk: S.speaker === 'HINGE' });
      stepBody(X.wick, dt, { look: gone ? up : S.shot === 'wick' ? eyes(X.needle) : me, talk: S.speaker === 'WICK', face: gone ? null : A.yaw + Math.atan2(D.needle[0] - D.wick[0], D.needle[1] - D.wick[1]) });
      stepBody(X.needle, dt, { look: gone ? up : eyes(X.wick), talk: S.speaker === 'NEEDLE' });
      if (X.swap > 0 && (X.swap -= dt) <= 0) hand();
      k = ease(k, want, dt, 2.2, 3); const g = X.sex.g;
      if (k > 0.03){ inFrame(A, (D.hands.you[0] + D.hands.sexton[0]) / 2, 1.2, 0, _p); reachFor(g, -1, _p, k); if (S.mine) youReach(want === 1 ? _p : null, { lean: 0.06 }); }
      else { reachFor(g, -1, null, 0); if (S.mine && X.near) player.touch = null; }
    },
    end(){
      player.touch = null; reachFor(X.sex.g, -1, null, 0); if (gun) gun.parent.remove(gun); for (const F of Object.values(X)) if (F && F.g) dropBody(F); for (const q of kids) scene.remove(q.m); twins(false, ['HINGE', 'WICK']);
      if (!gone) API.gone();
    },
  };
  // his rifle, across her back
  function hand(){ const r = X.wick.g.userData.rifle; if (!r || gun) return; const c = r.clone(); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); gun = new THREE.Group(); const box = new THREE.Box3().setFromObject(c), l = box.getSize(_p); if (l.x > l.z) c.rotation.y = -Math.PI / 2; c.updateMatrixWorld(); new THREE.Box3().setFromObject(c).getCenter(_p); c.position.sub(_p); gun.add(c);
    unarm(X.wick); gun.position.set(0, 1.62, -0.27); gun.rotation.set(-Math.PI / 2, -0.6, 0, 'ZXY'); X.needle.g.add(gun); SFX.knock(X.needle.g.position, 'armor', 0.35); }
});

/* ---------- every screen, every frame ---------- */
export function updateAfterYou(dt, def, i){
  const o = def.objectives[i]; if (!def.sallow || !o) return;
  if (!N.on){ N.on = true; N.lit = i > 0 ? 1 : 0; N.want = null; if (i === 0) N.things = tracks(); if (shared.refugeShip && shared.refugeShip.hatch) shared.refugeShip.hatch.material.userData.ownGlow = true; }
  if (i > 0 && N.things){ scene.remove(N.things); N.things = null; }
  if (i > 0 && !N.want) N.want = 1;
  if (N.want != null && N.lit < 1) N.lit = Math.min(1, N.lit + dt * 1.6);
  sallowLamps(N.lit > 0 && N.lit < 0.8 && Math.sin(N.lit * 40) < 0 ? N.lit * 0.4 : N.lit);   // (they catch, and flicker, before they hold)
  // the ship has been cold since yesterday, and somebody goes aboard ahead of the children to wake it
  const sh = shared.refugeShip, want = o.kind === 'ramps' ? 1 : 0; N.warm = ease(N.warm ?? want, want, dt, 0.5);
  if (sh && sh.ramp.rotation.x < -0.3){ sh.glow.color.setHex(0x10161c).lerp(_c.setHex(0x8ad0ff), N.warm); sh.hatch.material.color.setHex(0x12161c).lerp(_c.setHex(0xffd8a0), N.warm); }
}
const _c = new THREE.Color();
// the prints, small ones and boots, and the rag tooka one of them dropped
function tracks(){
  const g = new THREE.Group(), P = Q.prints, geo = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), spots = [];
  for (let i = 0; i < P.length - 1; i++){ const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
    for (let d = 0, n = 0; d < l; d += 0.42, n++) for (const [off, s] of [[0, 0.62], [0.45, 0.58], [-0.95, 1], [1.4, 1]]) if (s < 1 || n % 2 === 0){ const side = (n % (s < 1 ? 2 : 4) ? 1 : -1) * 0.1 * (s < 1 ? 0.7 : 1.3); spots.push([ax + dx * d - dz * (off + side), az + dz * d + dx * (off + side), Math.atan2(dx, dz), s]); } }
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x141c20, transparent: true, opacity: 0.5, depthWrite: false }), spots.length), o = new THREE.Object3D();
  spots.forEach(([x, z, yaw, s], i) => { o.position.set(x, groundAt(x, z, 1) + 0.03, z); o.rotation.y = yaw; o.scale.set(0.075 * s, 1, 0.17 * s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; g.add(m);
  const T = tooka(); T.position.set(Q.doll[0], groundAt(Q.doll[0], Q.doll[1], 1), Q.doll[1]); T.rotation.set(0, 0.7, 0.5); T.scale.setScalar(1.35); g.add(T); scene.add(g); return g;
}
// a rag tooka, much carried
function tooka(){
  const rag = new THREE.MeshStandardMaterial({ color: 0xb8804a, roughness: 1 }), pale = new THREE.MeshStandardMaterial({ color: 0xe4d4b4, roughness: 1 }), dark = new THREE.MeshBasicMaterial({ color: 0x18140f }), T = new THREE.Group(), add = (geo, mat, x, y, z, r = 0, s = [1, 1, 1]) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.z = r; q.scale.set(...s); q.castShadow = true; T.add(q); };
  add(new THREE.SphereGeometry(0.13, 10, 8), rag, 0, 0.12, 0, 0, [1, 0.85, 1.35]); add(new THREE.SphereGeometry(0.11, 10, 8), rag, 0, 0.17, 0.2, 0, [1.25, 0.9, 0.9]); add(new THREE.SphereGeometry(0.06, 8, 6), pale, 0, 0.14, 0.29, 0, [1.2, 0.7, 0.6]);
  for (const s of [-1, 1]){ add(new THREE.ConeGeometry(0.055, 0.15, 6), rag, s * 0.1, 0.28, 0.19, -s * 0.45); add(new THREE.SphereGeometry(0.016, 6, 5), dark, s * 0.055, 0.2, 0.295); add(new THREE.CapsuleGeometry(0.035, 0.12, 3, 6), rag, s * 0.13, 0.05, 0.08, s * 1.2); } add(new THREE.CapsuleGeometry(0.028, 0.24, 3, 6), pale, 0.08, 0.07, -0.24, 1.1);
  return T;
}
export function clearAfterYou(){
  if (inHand() === 'doorkeepers' || inHand() === 'sixteen') clearInHand();
  dropComms(TAG); if (N.mark) API.unmark(N.mark); if (N.things) scene.remove(N.things); N = FRESH();
}
export function skipAfterYou(kind){
  if (kind !== 'reach' && kind !== 'ramps') return false;
  const was = inHand(); if (was === 'doorkeepers' || was === 'sixteen') clearInHand(); if (kind === 'reach') API.muster(); else API.gone();
  N.st = 'done'; N.want = 1; dropComms(TAG); return true;
}
export const afterYouSpot = (o) => o.kind === 'reach' ? Q.signs[N.k].at : [RAMP.at.x, RAMP.at.z];
export const afterYouFrac = (o) => o.kind === 'reach' ? N.k / Q.signs.length : N.st === 'ramp' ? 0.5 : 0;
