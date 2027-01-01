// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE QUIET SCENE AN ACT (data/quiet.js has the words and the lenses, game/quiet-sets.js what is on the table): the last thing a
// chapter's close shows before the upgrade page (game/flow.js 'chapterdone'), once everything else has been said and chosen.
//
//   OUT    the screen goes dark, unless a walk through a door has left it dark already
//   PLAY   its place is built under the black, empty (the chapter's own map again, or that hero's ship), and it is a scene in your
//          hands (game/in-hand.js) that comes up out of the black and goes down into it again
// and it stays dark after: the chapter's page and the road on come up over that, as they do past a doorway (world/doorway.js).
//
// HOLD F goes past the rest of it. It comes once a chapter: seen, it isn't played again when the run is picked up at that close
// (G.quietDone, kept with the run: game/saves.js).
//
// Co-op: every screen builds the place and plays all of it, the host's hero in the seat and everybody else stood by. A guest's
// own page waits for it (quietAhead: game/aftermath.js). If the host goes, or never comes to it, the guest goes on alone.

import * as THREE from 'three';
import { G, shared, player, enemies, bolts, orbs } from '../state.js';
import { scene } from '../engine/renderer.js';
import { clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { connected } from '../net/session.js';
import { buildArena } from '../world/arena.js';
import { groundAt } from '../world/collision.js';
import { fadeTo, fadedOut, keepDark, stayDark, doorDark } from '../world/doorway.js';
import { toon, inkify } from '../world/ink.js';
import { looseThing } from '../world/find-props.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { qualityLevel } from '../engine/quality.js';
import { MUSIC } from '../audio/music.js';
import { clearSquad } from '../allies/squad.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { LEVELS } from '../data/levels.js';
import { MISSIONS } from '../data/missions.js';
import { missionById } from '../data/arcade.js';
import { HERO_SHIPS } from '../data/hero-ships.js';
import { CHILDREN } from '../data/roll-call.js';
import { folkFigure } from '../data/temple-folk.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { sitRig } from '../player/anim/sit.js';
import { handTo } from '../player/anim/touch.js';
import { headTo } from '../player/anim/kneel.js';
import { heroFigure, makeFigure, stepFigure, dropFigure, joinCast } from './cast.js';
import { unarm } from './bodies.js';
import { reachFor } from './shoulder.js';
import { sitTrooper } from './seated.js';
import { answer, choose } from './choices.js';
import { saveAtClose } from './autosave.js';
import { endMission } from './mission.js';
import { clearSet } from './onset.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, handState, clearInHand } from './in-hand.js';
import { tell, onTold, follows as led } from './story-wire.js';
import { themeFor } from '../data/worlds.js';
import { clearComms } from './story.js';
import { SETS } from './quiet-sets.js';
import { QUIET, QUIET_CFG as CFG, NELL_LOOK } from '../data/quiet.js';

export const OUT = 1, PLAY = 2;
const ID = 'quiet';
const FRESH = () => ({ st: 0, t: 0, n: 0, key: null, D: null, A: null, room: null, C: null, alone: false, up: false, down: false, heard: 0 });
const Q = FRESH();
let waited = 0, waitCh = -1;   // a guest: how long its own page has been held for one that hasn't come
const follows = () => led() && connected() && !Q.alone;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const quietOn = () => Q.st > 0;

/* ---------- which one ---------- */
const here = () => G.chapter >= 0 ? chapterOrder(G.actTwo)[G.chapter] : null;
// this chapter's, if it has one: [story, chapter, how the choices it turns on were answered, outermost first, with dots between]
function due(){
  const c = here(), story = storyHero(), q = c && QUIET[story] && QUIET[story][c.id]; if (!q || G.quietDone === G.chapter) return null;
  const said = []; let at = q; while (at.by){ const a = answer(at.by) || ''; said.push(a); at = take(at, a); }
  const b = at.beats.find(b => b.by); if (b) said.push(answer(b.by) || ''); return [story, c.id, said.join('.')];
}
const take = (q, way) => q[way] || q[Object.keys(q).find(k => k !== 'by')];
function read([story, id, ways]){
  const said = String(ways || '').split('.'); let q = QUIET[story][id]; while (q.by) q = take(q, said.shift()); const way = said[0];
  return { ...q, beats: q.beats.map(b => b.by ? b[way] || b.else : b).filter(Boolean) };
}
// game/flow.js: the close has nothing else left to show. True for as long as it has to wait
export function quietFirst(){
  if (Q.st) return true;
  const key = !G.coopGuest && due(); if (!key) return false;
  start(key); return Q.st > 0;
}
function start(key){
  Object.assign(Q, FRESH(), { st: OUT, key, D: read(key) });
  if (!fadedOut() && !doorDark()) fadeTo(1, CFG.out); clearComms(); G.calm = true; MUSIC.quiet(2.4); tell(ID, key);
}

/* ---------- its place ---------- */
function level(){
  if (Q.D.place === 'ship') return night(Object.values(HERO_SHIPS).find(s => s.wing.level.layout === Q.D.layout).wing.level);
  if (Q.D.place === 'map') return night(typeof Q.D.map === 'number' ? LEVELS[Q.D.map] : missionById(Q.D.map).level);
  const c = here(), def = c.kind === 'waves' ? null : missionById(c.mission) || MISSIONS.refuge; return night({ ...(def ? def.level : LEVELS[c.level]), ...c.arena });
}
// a place with the light nearly gone out of it, so that what is lit is what is on the table (one of each: a painted world is made once)
const NIGHTS = new Map(), blue = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0x5a78b8), k).getHex();
function night(L){
  const T = themeFor(L), l = T && T.light; if (l && Q.D.under) return { ...L, theme: skyOf(T) }; if (!l || Q.D.dim === false) return L;
  if (!NIGHTS.has(T)) NIGHTS.set(T, { ...T, light: { ...l, sun: blue(l.sun, 0.7), sunI: l.sunI * CFG.sun, hemiSky: blue(l.hemiSky, 0.4), hemiGround: blue(l.hemiGround, 0.3), fill: l.fill * CFG.fill } });
  return { ...L, theme: NIGHTS.get(T) };
}
// ...and a place known by day, under the sky of another mission's night (and the war over it has gone)
function skyOf(T){
  const id = Q.D.under; if (!NIGHTS.has(id)){ const N = themeFor(missionById(id).level); NIGHTS.set(id, { ...T, warfront: null, sky: N.sky, light: { ...N.light, sunI: N.light.sunI * 0.62, fill: N.light.fill * 0.72 }, grade: N.grade, fog: N.fog, fogStart: N.fogStart, fogEnd: N.fogEnd, haze: N.haze, outer: N.outer }); }
  return NIGHTS.get(id);
}
function build(){
  for (const e of enemies) removeEnemy(e); enemies.length = 0; G.spawnQueue.length = 0;
  for (const b of bolts) scene.remove(b.mesh); bolts.length = 0; for (const o of orbs) scene.remove(o.mesh); orbs.length = 0;
  clearSquad(); endMission(); clearSet();
  keepDark(true); buildArena({ ...level(), waves: [], hazards: {}, story: true, quiet: true }); shared.opening.stop();
  const [x, z, yaw] = Q.D.at; Q.room = shared.arenaGroup; Q.A = { x, y: groundAt(x, z, 2.5), z, yaw };
  playerPos().set(x, Q.A.y, z); Q.C = kit(); Q.C.set = SETS[Q.D.set](Q.C); caption(Q.D.where);
}
let cap = null;
function caption(words){
  if (cap) cap.remove(); cap = null; if (!words) return;
  cap = document.body.appendChild(document.createElement('div')); cap.id = 'homeplace'; for (const s of words) cap.appendChild(document.createElement('div')).textContent = s;
}
// it is over, however it ended. dark: the black stays (the rest of the close comes up over it)
function close(dark){
  if (!Q.st) return; const C = Q.C, left = Q.D.leaves || {}; Q.C = null; if (C) C.drop(); caption(null); keepDark(false);
  if (dark){ for (const id in left) choose(id, left[id]); G.quietDone = G.chapter; stayDark(); if (!led()) tell(ID, 0); saveAtClose(); }
  G.calm = false; Object.assign(Q, FRESH()); player.sit = player.touch = null;
}
export function clearQuiet(){ if (Q.st){ if (inHand() === ID) clearInHand(); close(false); } waited = 0; }

/* ---------- who is in it, and what is on the table ---------- */
const NELL = { kind: 'hero', as: 'jedi', look: { jedi: NELL_LOOK } };
function somebody(who){
  if (who === 'TAVI'){ const F = makeFigure('TAVI, EIGHT', Q.A.x, Q.A.z, 0, { scene: true }); F.name = who; return F; }   // (data/cast.js: Tavi before the temple)
  if (who !== 'PELL' && who !== 'NELL') return makeFigure(who, Q.A.x, Q.A.z, 0, { scene: true, unslung: true });
  const P = CHILDREN.pell, target = heroFigure(who === 'PELL' ? { ...folkFigure('pupil', 0), look: { jedi: P.look } } : NELL), k = who === 'PELL' ? 0.62 * P.size : 0.66;
  if (target.saberHand) target.saberHand.visible = false;
  const F = { name: who, g: target.group, target, kind: 'hero', own: true, scale: k, walk: null, talk: false, look: null, t: 3, gest: 0, turn: 0, sort: 'pupil', seed: 1, child: true, film: true };
  F.g.scale.setScalar(k); scene.add(F.g); return joinCast(F);
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = new THREE.Vector3();
const EASE = 6, REACH = 2.6;   // per second: a hand after what it is holding · and out to it, or back
function person(x, z, yaw, high){
  const P = { x, z, yaw, high, lean: 0.1, eyes: null, hands: [[-1, null, 0, null], [1, null, 0, null]], hand(side, where){ const h = P.hands[side < 0 ? 0 : 1]; h[1] = where; } };
  return P;
}
// where each of its hands is this frame, in the world: at(side) → [point, how far there]
function stepHands(P, dt){
  let far = 0;
  for (const h of P.hands){
    const to = h[1] || P.rest && P.rest[h[0] < 0 ? 0 : 1];
    if (to){ const q = to(); if (h[1]) far = Math.max(far, Math.hypot(q[0] - P.x, q[2] - P.z)); inFrame(Q.A, ...q, _v); if (!h[3]) h[3] = _v.clone(); else if (h[2] <= 0) h[3].copy(_v); else h[3].lerp(_v, Math.min(1, dt * EASE * 2.5)); }
    h[2] = clamp(h[2] + (to ? dt * REACH : -dt * REACH), 0, 1);
  }
  P.lean += (clamp(0.1 + (far - 0.56) * 1.3, 0.1, 0.5) - P.lean) * Math.min(1, dt * 4);   // (as far over as it takes to get to it)
}
const gripOf = (P) => ({ L: P.hands[0][1] ? 0.62 : 0.35, R: P.hands[1][1] ? 0.62 : 0.35 });   // (closed on what they hold)
const eyeOf = (rig, g, s, out) => { if (rig && rig.head){ rig.head.updateWorldMatrix(true, false); rig.head.getWorldPosition(out); out.y += 0.16 * s; } else g.localToWorld(out.set(0, 1.78, 0.05)); return out; };
function kit(){
  const g = new THREE.Group(), D = Q.D, [tx, tz, tyaw] = D.them, [yx, , yz, yyaw] = D.you || [-tx, null, 0, -tyaw], tweens = [], lights = []; g.position.set(Q.A.x, Q.A.y, Q.A.z); g.rotation.y = Q.A.yaw; g.userData.noBake = true; scene.add(g);
  const F = somebody(D.with), them = person(tx, tz, tyaw, D.high), you = person(yx, yz, yyaw, D.stand ? 0 : D.sit); if (F && F.kind === 'foe') unarm(F);
  if (F && F.kind === 'foe' && D.high > 0) them.rest = [-1, 1].map(s => () => { const S = Math.sin(them.yaw), K = Math.cos(them.yaw), f = 0.36; return [them.x + S * f - K * 0.17 * s, them.high + 0.2, them.z + K * f + S * 0.17 * s]; });   // (a trooper's hands know only a rifle: on their knees, then)
  if (F){ F.busy = true; if (F.kind === 'hero') F.lay = () => { F.grip = gripOf(them); layHero(F.target.rig, F.target.vis, them, F.scale, 1); }; }
  const backs = [player.rig, F && F.target && F.target.rig].map(r => r && r.back).filter(b => b && b.scale.x > 0.5); for (const b of backs) b.scale.setScalar(0.001);   // (nobody sits down to eat with a jetpack on)
  const mesh = (geo, color, x, y, z, bare, to) => { const m = new THREE.Mesh(geo, bare ? new THREE.MeshBasicMaterial({ color, toneMapped: false }) : toon(color)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = !bare; if (!bare) inkify(m, 0.006); (to || g).add(m); return m; };
  const C = {
    g, scene, F, them, you, S: null, t: 0, yaw: Q.A.yaw, low: qualityLevel() === 'low', at: (x, y, z) => inFrame(Q.A, x, y, z).clone(),
    get asking(){ const T = handState(), b = T.P && T.P.beats[T.i]; return b && b.ask && T.t < b.t1 - 0.02 ? b.ask : null; },
    add(o, x = 0, y = 0, z = 0){ o.position.set(x, y, z); o.traverse(m => { m.userData.noBake = true; }); g.add(o); return o; },
    box: (w, h, d, c, x, y, z, ry = 0, bare = false, to = null) => { const m = mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, bare, to); m.rotation.y = ry; return m; },
    cyl: (r0, r1, h, c, x, y, z, to = null) => mesh(new THREE.CylinderGeometry(r0, r1, h, 18), c, x, y, z, false, to),
    gear(id, k){ const o = looseThing(id, k); if (o) g.add(o); return o; },
    light(color, k, far, x, y, z){ const l = holdPoolLight(color, k, far); if (l){ inFrame(Q.A, x, y, z, l.position); lights.push(l); } return l; },
    move(o, to, secs, { rot = null, late = 0, wait = 0, then = null } = {}){ for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].o === o) tweens.splice(i, 1); const w = { o, to, secs, rot, then, t: late - wait, from: null }; tweens.push(w); if (w.t >= secs) tween(w, 0); },
    mouth(who){ const P = C[who], [rig, body, s] = bodyOf(who); if (!body) return [P.x, 1.4, P.z]; eyeOf(rig, body, s, _w); g.updateMatrixWorld(true); g.worldToLocal(_w); return [_w.x + Math.sin(P.yaw) * 0.19 * s, _w.y - 0.27 * s, _w.z + Math.cos(P.yaw) * 0.19 * s]; },
    seat(who, [x, , z], high){ const P = C[who]; Object.assign(P, { x, z, high }); P.yaw = who === 'them' ? 0.35 : -0.35; if (who === 'them') place(); else if (C.S && C.S.mine) C.S.stand(x, null, z, P.yaw); },
    step(dt){
      C.t += dt; for (const w of [...tweens]) tween(w, dt); if (C.set) C.set.step(dt);
      stepHands(them, dt); stepHands(you, dt); const [mr, mb, ms] = bodyOf('you');
      if (F){
        if (them.eyes) inFrame(Q.A, ...them.eyes(), _h); else if (mb) eyeOf(mr, mb, ms, _h);
        them.look = (them.look || _h.clone()).lerp(_h, Math.min(1, dt * EASE)); F.talk = !!C.S && C.S.speaker === D.with;
        if (F.kind === 'hero'){ F.look = null; stepFigure(F, dt); } else clone(F, dt);
      }
      if (you.eyes) inFrame(Q.A, ...you.eyes(), _h); else if (F) eyeOf(F.target && F.target.rig, F.g, F.scale, _h);
      you.look = (you.look || _h.clone()).lerp(_h, Math.min(1, dt * EASE));
      if (C.S && C.S.mine){ const [L, R] = you.hands; player.sit = you.high > 0 ? { high: you.high, now: true, lean: you.lean } : null; player.touch = { ...(R[1] ? { at: R[3] } : {}), ...(L[1] ? { left: L[3] } : {}), look: you.look, lean: 0, elbow: 0.35 }; player.grip = gripOf(you); }
      else if (mr) layHero(mr, bodyOf('you')[3], you, 1, 1);   // (on a guest's screen: the host's hero, in the same seat)
    },
    drop(){ if (C.set && C.set.drop) C.set.drop(); if (F) dropFigure(F); for (const l of lights) releasePoolLight(l); for (const b of backs) b.scale.setScalar(1); scene.remove(g); g.traverse(m => { if (m.isMesh && !m.userData.keepGeo) m.geometry.dispose(); }); },
  };
  function bodyOf(who){
    if (who === 'them') return [F && F.target && F.target.rig, F && F.g, F ? F.scale : 1, F && F.target && F.target.vis];
    const d = C.S && !C.S.mine ? C.S.doer : player; return d && d.group ? [d.rig, d.group, 1, d.vis] : [null, null, 1, null];
  }
  function tween(w, dt){
    w.t += dt; if (w.t < 0) return; if (!w.from){ w.from = w.o.position.clone(); w.r = w.o.rotation.z; }
    const k = smooth(w.t / w.secs), p = typeof w.to === 'function' ? w.to() : w.to; w.o.position.set(w.from.x + (p[0] - w.from.x) * k, w.from.y + (p[1] - w.from.y) * k + Math.sin(k * Math.PI) * 0.05, w.from.z + (p[2] - w.from.z) * k); if (w.rot != null) w.o.rotation.z = w.r + (w.rot - w.r) * k;
    if (w.t >= w.secs){ const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); if (w.then) w.then(); }
  }
  function place(){ if (!F) return; const p = inFrame(Q.A, them.x, 0, them.z, _v); F.g.position.set(p.x, groundAt(p.x, p.z, Q.A.y + 0.6), p.z); F.g.rotation.y = Q.A.yaw + them.yaw; them.floor = F.g.position.y; }
  // one of the trooper models, sat down (game/seated.js), a hand on each thing they hold
  function clone(F, dt){
    const g = F.g, L = them.look; F.look = L && { x: L.x, y: L.y - 1.4, z: L.z };   // (a trooper looks at whoever stands there, by their feet: enemies/upper.js)
    F.atEase = them.high <= 0 && !them.hands.some(h => h[1]); stepFigure(F, dt); g.rotation.y = Q.A.yaw + them.yaw;
    if (them.high > 0) sitTrooper(F, dt, { high: them.high, floor: them.floor, lean: them.lean, look: them.look });
    g.updateMatrixWorld(true); for (const h of them.hands) if (h[3]) reachFor(g, h[0], h[3], smooth(h[2]));
  }
  // anybody built like a hero: sat down, a hand on each thing they hold, and their eyes
  function layHero(R, vis, P, s, k){
    if (!R || !R.hips) return; if (P.high > 0) sitRig(R, vis, P.high, k, { size: s, lean: P.lean });
    for (const h of P.hands) if (h[3] && h[2] > 0) handTo(R, h[0], h[3], smooth(h[2]), 0.35);
    if (P.look) headTo(R, P.look, 1);
  }
  place(); return C;
}

/* ---------- the scene ---------- */
sceneBook(ID, (key, S) => {
  if (Q.st !== PLAY || !Q.C || !key || key.join() !== Q.key.join()) return null;   // (a guest whose place isn't built yet: the host's next word tries again)
  const C = Q.C, D = Q.D, first = D.beats[0].shot; C.S = S;
  return {
    D: { gap: CFG.gap, shots: D.shots, beats: [{ shot: first, for: CFG.black }, ...D.beats], you: D.you || [-D.them[0], null, 0, -D.them[2]], party: D.party, out: [0, 1.6, Math.PI] }, A: Q.A, ready: false,
    begin(){ for (let i = 0; i < 40; i++) C.step(1 / 30); C.t = 0; },   // (sat down, and what they hold in their hands, before there is anything to see)
    act(what, late){ C.set.act(what, late); },
    step(dt){
      C.step(dt); const T = handState(), end = T.P ? T.P.end : 1e9;
      if (!Q.up && S.t > CFG.black - 0.2){ Q.up = true; keepDark(false); fadeTo(0, CFG.up); }
      if (Q.up && S.t > CFG.black + 3.4) caption(null);
      if (!Q.down && S.t > end - CFG.away){ Q.down = true; fadeTo(1, CFG.away * 0.9); }
    },
    end(){ C.S = null; }, after(){ close(true); },
  };
});

/* ---------- every frame, every screen (main.js), on real time ---------- */
export function updateQuiet(raw){
  if (!Q.st) return;
  if (G.mode !== 'play' || G.hub || !(G.chapter >= 0) || Q.st === PLAY && shared.arenaGroup !== Q.room) return clearQuiet();
  const dt = G.paused || G.skillSelect ? 0 : raw; if (!(dt > 0)) return;
  Q.t += Math.min(dt, 0.1); shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);
  if (Q.st === OUT){
    if (Q.t < CFG.out + 0.1 || ++Q.n < 3) return;
    try { build(); } catch(e){ reportError(e); return close(true); }   // (one that can't be built is one that isn't played)
    Object.assign(Q, { st: PLAY, t: 0 });
  }
  if (inHand() === ID) return;
  if (follows() && Q.t < CFG.lost) return;   // (it starts with the host's)
  if (led()) Q.alone = true;
  if (Q.n++ > 40 || !playInHand(ID, Q.key) && !inHand() && led()) close(true);
}

/* ---------- co-op ---------- */
onTold(ID, (key) => {
  if (!key){ if (Q.st && inHand() !== ID) close(true); else G.quietDone = G.chapter; return; }   // (the host is past it)
  if (!Q.st && G.mode === 'play' && QUIET[key[0]] && QUIET[key[0]][key[1]]){ G.quietDone = null; start(key); }   // (said once, as it begins: seen here before or not, this is a chapter played again)
});
// a guest's own upgrade page waits for it, but not for ever (game/aftermath.js)
export function quietAhead(dt){
  if (Q.st) return true; if (waitCh !== G.chapter){ waitCh = G.chapter; waited = 0; }
  return !!due() && connected() && (waited += dt) < CFG.wait;
}
// tests and pictures (window.GAME.quiet)
export const quietApi = { state: () => Q, data: QUIET, cfg: CFG, start: quietFirst, clear: clearQuiet, due };
