// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE YEAR LATER: the end of the ARC trooper's story, which you walk into (data/docks.js has the words, the lenses and who is there). It
// stands where the other stories have their last look at the hero (game/campaign.js campaignWon), in front of the same card, as
// the Mandalorian's way home (game/homecoming.js) and the Jedi's morning on the steps (game/dawn.js) do.
//
//   CUT    the last picture of the spire stops, and the order comes over it once more, thinner every time. The yards are built under
//          it, and the shift's horn goes over the end of it
//   WALK   down the docks, in your armour, past whoever is there
//   DOOR   the last scene in your hands (game/in-hand.js): your brother, or his helmet, and the big door
//   DONE   the story's last card comes up over it, and the results after
//
// HOLD F goes on to the next of them. Nothing here waits for ever.
//
// Co-op: every screen builds the morning for itself and plays all of it, the host's hero at the door and everybody else stood
// round it. The scene is the host's; how far he is in the rest is told ('docks', game/story-wire.js). If he goes, a guest
// finishes it alone.

import * as THREE from 'three';
import { G, shared, player, enemies, keys } from '../state.js';
import { scene } from '../engine/renderer.js';
import { clamp, V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { connected } from '../net/session.js';
import { buildArena } from '../world/arena.js';
import { groundAt } from '../world/collision.js';
import { freezePicture, cutTo } from '../world/doorway.js';
import { clearSquad } from '../allies/squad.js';
import { dropFinale, dropFinalePuppet } from '../boss/finale.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { MARSHAL_BOSS } from '../data/bosses.js';
import { puff } from '../fx/ink.js';
import { MUSIC } from '../audio/music.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { spendF } from '../engine/input.js';
import { moveOnHint, moveOnWords } from '../ui/moveon.js';
import { storyHero } from '../data/campaign.js';
import { interactReady } from './interact.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame, lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { getUp } from './revive.js';
import { answer } from './choices.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { castBody, stepBody, dropBody, unarm, turnBody } from './bodies.js';
import { shoulderOf, reachFor } from './shoulder.js';
import { tell, onTold, follows as led } from './story-wire.js';
import { DOCKS as D, DOCKS_LEVEL } from '../data/docks.js';

export const CUT = 1, WALK = 2, DOOR = 3, DONE = 4;
const ID = 'docks', TAG = 'docks', SKIP = 1.0;
const FRESH = () => ({ st: 0, t: 0, then: null, room: null, A: null, way: 'home', cut: null, mk: null, skipT: 0, tellT: 0, born: 0, alone: false, there: 0, C: null, said: null, held: false });
const H = FRESH();
let W = null;   // a guest: the host's last word, { s, at }
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const follows = () => led() && connected() && !H.alone;
const at = (x, y, z, out = _p) => inFrame(H.A, x, y, z, out);

/* ---------- it begins (game/campaign.js campaignWon) ----------
   then: the story's last card. False when it isn't this story's to tell */
export function docks(then){
  if (H.st || G.mode !== 'play' || storyHero() !== D.story) return false;
  Object.assign(H, FRESH(), { st: CUT, then, way: answer(D.choice) === 'ended' ? 'ended' : 'home', born: performance.now(), room: shared.arenaGroup });
  if (player.downed) getUp(player.downed, 'home');
  G.spawnQueue.length = 0; G.calm = true; G.slowmo = 1; G.slowmoT = 0;
  H.cut = { kept: freezePicture(), t: 0, at: performance.now(), n: 0, k: 0, built: 0 };
  return true;
}
const over = () => G.mode === 'menu' || G.hub || H.st > CUT && shared.arenaGroup !== H.room;
export function clearDocks(){
  W = null; if (!H.st) return;
  shared.heldPace = 0; if (H.mk) removeMarker(H.mk); if (H.C) H.C.drop();
  if (H.held){ player.touch = null; freeHero(); } cutTo(); moveOnHint(null); dropComms(TAG); G.calm = false; caption(false); Object.assign(H, FRESH());
}
function go(st){
  if (H.mk){ removeMarker(H.mk); H.mk = null; }
  Object.assign(H, { st, t: 0, skipT: 0, tellT: 0 });
  shared.heldPace = st === WALK ? D.walk.pace : 0;
  if (st === WALK){ caption(true); H.said = new Set(); }
  if (st === DOOR) dropComms(TAG);
  if (st === DONE){ moveOnHint(null); hold(); const f = H.then; H.then = null; if (f) f(); }
}
// the picture it ends on, and it stays up for as long as the last pages do
function hold(){
  if (H.held) return; H.held = true; const s = D.scenes[H.way].shots.out, S = { t: 1, shotT: 0, shotD: 1 };
  holdHero((camera) => lensTo(camera, H.A, s, S), { ride: true, ease: true });
  stand(0, 0, Math.PI); player.touch = null; if (H.C) H.C.set('open', 9);
}

/* ---------- the cut ---------- */
function cut(dt){
  const c = H.cut, C = D.cut; c.n++; c.t = Math.max(c.t + dt, (performance.now() - c.at) / 1000);   // (building it takes a second, and the voice goes on)
  while (c.k < C.hits.length && c.t >= C.hits[c.k]) order(1 - c.k++ * 0.34);
  if (!c.built){ if (c.n > 2 && c.k >= C.hits.length){ build(); c.built = c.n; } return; }
  if (H.C) H.C.step(dt);   // (drawn a few times under the picture first)
  if (c.n - c.built >= C.frames && (c.t >= C.third || !c.kept)){ cutTo(); horn(1); go(WALK); }
}
// the thing that calls, further off each time · and what calls now
function order(v){ sfx(92, 0.6, 'sawtooth', 0.05 * v, 60); sfx(1900 - 500 * (1 - v), 0.16, 'square', 0.02 * v, 900, 'ui'); }
function horn(v){ sfx(174, 1.5, 'sawtooth', 0.05 * v, 172); sfx(220, 1.5, 'triangle', 0.09 * v, 218); sfx(87, 1.6, 'sine', 0.12 * v, 86); }
function build(){
  for (const e of enemies) removeEnemy(e); enemies.length = 0; if (G.coopGuest) dropFinalePuppet(); else dropFinale();
  clearSquad(); buildArena(DOCKS_LEVEL); shared.opening.stop(); H.room = shared.arenaGroup;
  const x = D.door.x, hull = hullFace(x), z = hull - D.door.off; H.A = { x, y: groundAt(x, z, 1), z, yaw: Math.PI, hull };
  H.C = company();
  if (player.hp > 0){ const p = playerPos(), k = led() ? 1 : 0; at(-k * 1.6, 0, D.walk.from + k, _q); p.copy(_q); p.y = groundAt(p.x, p.z, 1); face(H.A.yaw + Math.PI); }
}
// how far down the yard the freighter's side is
const _ray = new THREE.Raycaster();
function hullFace(x){
  _ray.set(new THREE.Vector3(x, 2.9, -6), new THREE.Vector3(0, 0, 1)); _ray.far = 24; shared.arenaGroup.updateMatrixWorld(true); const h = _ray.intersectObject(shared.arenaGroup, true).find(q => q.object.visible && q.object.isMesh && !q.object.material.transparent && Math.abs(q.face ? q.face.normal.z : 1) > 0.3);
  return h ? h.point.z : 4.6;
}
function face(yaw){ player.vy = 0; player.grounded = true; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.faceYaw = player.group.rotation.y = G.yaw = yaw; G.pitch = -0.04; }
function stand(x, z, yaw){ if (!(player.hp > 0)) return; at(x, 0, z, _q); const p = playerPos(); p.set(_q.x, groundAt(_q.x, _q.z, H.A.y + 1), _q.z); face(H.A.yaw + yaw); }

/* ---------- who is there, and the door ---------- */
function bigDoor(){
  const g = new THREE.Group(), { wide: w, high: h } = D.door, M = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.35 });
  const box = (sx, sy, sz, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const frame = M(0x4c5c68), stripe = M(0xe4a83c), leaf = M(0x7c8c94), rib = M(0x5c6c74);
  for (const s of [-1, 1]) box(0.5, h + 0.5, 0.7, s * (w / 2 + 0.25), h / 2 + 0.25, 0.05, frame);
  box(w + 1, 0.55, 0.7, 0, h + 0.27, 0.05, frame); box(w + 0.6, 0.16, 0.74, 0, h + 0.02, 0.06, stripe);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffe2b0, toneMapped: false })); glow.position.set(0, h / 2, -0.05); glow.visible = false; g.add(glow);
  const leaves = [-1, 1].map(s => { const L = new THREE.Group(), put = (o) => { g.remove(o); L.add(o); }; put(box(w / 2, h, 0.16, 0, h / 2, 0.18, leaf)); for (const y of [0.7, 1.5, 2.3, 3.1]) put(box(w / 2 - 0.2, 0.12, 0.1, 0, y, 0.3, rib)); put(box(0.12, 1.1, 0.12, -s * (w / 4 - 0.25), 1.5, 0.34, stripe)); L.position.x = s * w / 4; g.add(L); return L; });
  at(0, 0, -D.door.off + 0.2, _p); g.position.copy(_p); g.rotation.y = H.A.yaw; g.userData.noBake = true; scene.add(g);
  let k = 0, on = false;
  return { g, open(now){ on = true; if (now) k = 1; }, step(dt){ if (on) k = Math.min(1, k + dt / 2.4); const e = smooth(k); leaves.forEach((L, i) => { L.position.x = (i ? 1 : -1) * (w / 4 + e * w * 0.49); L.scale.x = 1 - 0.94 * e; }); glow.visible = k > 0; },
    drop(){ scene.remove(g); g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); } };
}
function company(){
  const folk = [], home = H.way === 'home', door = bigDoor(), put = (who, [x, z], yaw) => { at(x, 0, z, _q); return castBody(who, _q.x, _q.z, yaw == null ? H.A.yaw + Math.atan2(-x * 0.5, D.walk.from - z) : H.A.yaw + yaw); };
  for (const q of D.walk.folk){ const say = q[answer(q.by)]; if (say == null) continue; const F = put(q.who, q.at); if (F){ unarm(F); folk.push({ F, q, say, who: q.who, x: F.g.position.x, z: F.g.position.z }); } }
  for (const [who, p] of D.walk.crew){ const F = put(who, p, 0.6 + p[0]); if (F){ unarm(F); folk.push({ F, q: { r: 0 }, say: null, who, x: F.g.position.x, z: F.g.position.z, busy: true }); } }
  const him = put(home ? D.him.home : 'SGT. VANT', D.him.at[H.way], Math.PI); if (him) unarm(him);
  let helm = null; if (!home){ const B = castBody({ ...MARSHAL_BOSS.dress }, H.A.x, H.A.z, H.A.yaw), h = B && B.g.userData.head;
    if (h){ at(...D.peg, _p); helm = new THREE.Group(); const c = h.clone(true); c.position.set(0, 0, 0); c.rotation.set(0.12, 0, 0); helm.add(c); helm.position.copy(_p); helm.rotation.y = H.A.yaw; scene.add(helm);
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4c5c68, metalness: 0.5, roughness: 0.5 })); peg.position.set(0, 0.02, -0.12); helm.add(peg); } if (B) dropBody(B); }
  let mode = '', look = null;
  return {
    folk, him, helm, door, get mode(){ return mode; },
    set(m, late = 0){ mode = m; if (m === 'open') door.open(late > 3); },
    look(p){ look = p; },
    step(dt){
      door.step(dt); const me = playerPos();
      for (const q of folk){ const near = !q.busy && Math.hypot(me.x - q.x, me.z - q.z) < 9; stepBody(q.F, dt, { look: near ? me : null, talk: commsSay(q.who), face: near ? Math.atan2(me.x - q.x, me.z - q.z) : null, rate: 3 }); }
      if (him && !S) stepBody(him, dt, { look: null, face: H.A.yaw + Math.PI });
      if (him && S) stepBody(him, dt, { look: look || null, face: H.A.yaw + (mode === 'meet' ? (home ? 1.25 : 2.3) : Math.PI), rate: 4, talk: S.speaker === (home ? 'YOUR BROTHER' : 'SGT. VANT') });
    },
    drop(){ for (const q of folk) dropBody(q.F); dropBody(him); if (helm) scene.remove(helm); door.drop(); },
  };
}
let S = null, saying = null;   // S: the scene at the door, while it is on (its speaker)
const commsSay = (who) => !!saying && saying.who === who && G.gt < saying.till;

/* ---------- the walk ---------- */
function walk(dt){
  const [x0, z0] = D.walk.to; at(x0, 0, z0, _p); const x = _p.x, z = _p.z;
  if (!H.mk) H.mk = makeBeacon(x, z, H.A.y, D.color, 1.2);
  const me = playerPos(), h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z); H.mk.userData.beam.visible = Math.hypot(me.x - x, me.z - z) > 7; pulseMarker(H.mk, dt, G.gt);
  if (!led() || H.alone) for (const q of H.C.folk){
    if (!q.say || H.said.has(q)) continue;
    const far = Math.hypot(me.x - q.x, me.z - q.z); q.due = q.due ? far < D.walk.wait : far < q.q.r;   // (whoever you went past while somebody else was talking says it to your back)
    if (!q.due || commsBusy()) continue;
    H.said.add(q); saying = { who: q.who, till: G.gt + 5 }; comms([{ who: q.who, say: q.say }], { brisk: true, tag: TAG });
  }
  const here = d < D.walk.reach; if (here) H.there += dt;
  const owed = H.C.folk.some(q => q.q.must && q.say && !H.said.has(q)) || commsBusy();   // (somebody is still telling you something: it waits, but not for long)
  if (!follows() && (here && (!owed || H.there > D.walk.hear) || H.t > D.walk.by[connected() ? 1 : 0])) begin();
}
function begin(){ go(DOOR); if (!playInHand(ID)) go(DONE); }

/* ---------- at the door ---------- */
sceneBook(ID, (_, s) => {
  const C = H.C, X = D.scenes[H.way]; if (H.st < WALK || H.st === DONE || !C) return null;
  if (H.st !== DOOR) go(DOOR); S = s; let k = 0, want = 0;
  return {
    D: X, A: H.A,
    begin(){ C.set('meet'); },
    act(what, late){
      if (what === 'horn' && late < 0.4) horn(0.5);
      if (what === 'front'){ C.set('stack'); if (s.mine) s.stand(0, null, 0, Math.PI); const g = C.him && C.him.g; if (g){ at(-0.42, 0, 0.9, _q); g.position.set(_q.x, groundAt(_q.x, _q.z, H.A.y + 1), _q.z); g.rotation.y = H.A.yaw + Math.PI; } }
      if (what === 'hand'){ want = 1; if (late < 0.4) setTimeout(() => SFX.knock(playerPos(), 'armor', 0.4), 400); }
      if (what === 'open'){ C.set('open', late); if (late < 0.4){ sfx(62, 1.8, 'sawtooth', 0.09, 44); at(0, 0.3, -D.door.off + 0.6, _q); puff(V3(_q.x, _q.y, _q.z), { r: 1.4, n: 8, life: 0.8 }); MUSIC.unlockSting(); } }
    },
    step(dt){
      const me = s.mine || !s.doer ? playerPos() : (s.doer.group || player.group).position; C.look(C.mode === 'meet' ? { x: me.x, y: me.y, z: me.z } : null);
      if (s.mine && C.mode === 'meet') player.touch = { look: H.way === 'home' && C.him ? _q.copy(C.him.g.position).setY(C.him.g.position.y + 2.1).clone() : at(...D.peg, _q).clone() }; else if (s.mine) player.touch = null;
      k = clamp(k + (want ? dt * 2.2 : -dt * 2), 0, 1); if (C.him){ shoulderOf(s.mine || !s.doer ? 'you' : s.doer.group || 'you', -1, _p); reachFor(C.him.g, -1, _p, k); }
    },
    end(){ S = null; player.touch = null; C.look(null); if (H.st === DOOR) C.set('open', 9); },
    after(){ if (H.st === DOOR) go(DONE); },   // (and it holds on to the picture, for the last card to come up over)
  };
});

/* ---------- every frame, every screen (main.js), on real time ---------- */
export function updateDocks(raw){
  if (!H.st) return;
  if (over()) return clearDocks();
  const dt = H.st < DONE && (G.paused || G.skillSelect) ? 0 : raw; if (!(dt > 0)) return;
  H.t += dt; if (H.st < DONE) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);
  if (H.st === CUT){ MUSIC.quiet(1); return cut(dt); }
  if (led() && !H.alone && (!connected() || performance.now() - (W ? W.at : H.born) > D.lost * 1000)) H.alone = true;
  H.C.step(dt);
  if (H.st === WALK){
    if (follows()){ if (W && W.s === DONE) return go(DONE); } else if (skipHeld(dt)) return begin();
    walk(dt);
  }
  if (H.st === DOOR && !inHand() && !follows()) return go(DONE);   // (however it ended)
  if (H.st === DOOR && follows() && W && W.s === DONE && !inHand()) return go(DONE);
  if (!led() && (H.tellT -= dt) <= 0){ H.tellT = 1; tell('docks', H.st); }
}
onTold('docks', (s) => { W = { s, at: performance.now() }; });
function skipHeld(dt){
  if (keys.f && !interactReady()) H.skipT += dt; else H.skipT = 0;
  if (H.skipT < SKIP) return false;
  spendF(); return true;
}

/* ---------- for the HUD, by way of the calm (game/aftermath.js) ---------- */
export const docksHud = () => H.st === WALK ? { title: D.hud.title, status: D.hud.to[H.way] + (follows() ? '' : ' · ' + moveOnWords(H.skipT / SKIP)) } : null;
export function docksTarget(){ if (H.st !== WALK) return null; const [x, z] = D.walk.to; return at(x, 0, z, _q); }
// where it is, and when, the way a scene has it (styles/helm-view.css)
let cap = null;
function caption(on){
  if (cap) cap.remove(); cap = null; if (!on) return;
  cap = document.body.appendChild(document.createElement('div')); cap.id = 'homeplace'; for (const s of D.where) cap.appendChild(document.createElement('div')).textContent = s;
}
// tests and pictures (window.GAME.docks)
export const docksApi = { state: () => H, start: docks, go, begin, clear: clearDocks, CUT, WALK, DOOR, DONE, data: D };
