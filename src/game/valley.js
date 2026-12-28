// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE VALLEY OUTSIDE THE TEMPLE: what only Tython has (data/zone-tython.js has the words and the places, world/zones/tython-plan.js the
// ground, game/zone-quests.js runs its two side quests as any zone's). Everything here answers to what this hero has done:
//
//   · THE YOUNG GROVE: whoever has come home (HOME, read off the hero's profile) stands at an empty ring with a seedling until you help
//     them plant it. Every tree has a name and something to say, and the whole wood grows a little with each new one.
//   · THE MEADOW'S BEAST (a quest's `wild` step): a greathorn gone wild with an old blade in its side. Calm it (the Jedi's open hand) or
//     let it charge the standing rocks, and while it stands there pull the blade out; or put it down. How it ended stays: calmed,
//     the herd comes down to graze by the temple and Tavi learns to calm beasts; killed, the meadow is empty but for a cairn.
//   · THE RIDGE: a Force storm hangs over it until the quest there is done. Then it lifts, the packs stay home (data `quiet`),
//     and the younglings are let out to play below the stair.
//   · THE DOORKEEPERS' YARD: the clones' camp by the stair, for a Jedi (game/clone-yard.js).
//   · THE OLD SHIP: a Tho Yor, over its tower of rock past the north cliffs.
//
// CO-OP: each player's valley is their own profile's: their grove, their herd, their sky. The two quests are the party's (the host keeps
// them), so how the beast ended is the same for everyone who was there.
// Nothing here is a foe: the herd and the children are figures moved along by this file, drawn only when a hero is near.

import * as THREE from 'three';
import { G, shared, enemies } from '../state.js';
import { ZONE_WORLDS } from '../data/worlds.js';
import { THO_YOR } from '../data/zone-tython.js';
import { BEAST_TYPES as BEASTS } from '../data/beasts.js';
import { FOLK_LOOKS, folkFigure } from '../data/temple-folk.js';
import { thoYor, towerRock, groveTree, oldBlade, cairn, stormCloud, burnt, moons } from '../world/zones/tython-look.js';
import { buildBeast } from '../beasts/model.js';
import { posture } from '../beasts/pose.js';
import { mind, wrong, POSES } from '../beasts/brain.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { navRoute } from '../enemies/nav.js';
import { heroFigure, stepFigure } from './cast.js';
import { slim } from '../player/model/slim.js';
import { settleCloth } from '../player/model/cloth.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { localPlayer } from '../player/players.js';
import { zoneMemo, noteZone } from './profile.js';
import { restoredOf } from './hub-growth.js';
import { threlHome, groupsHome } from './hoth-home.js';
import { apprenticeTaken, apprenticeName } from '../allies/apprentice.js';
import { EXTRAS, WILD_STEP, zoneQuest, nearestHero, QUEST_TUNE } from './zone-quests.js';
import { startYard, updateYard, yardNow } from './clone-yard.js';
import { comms } from './story.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { motes } from '../fx/ink.js';
import { thunder } from '../audio/director.js';
import { S } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { qualityLevel } from '../engine/quality.js';

const KEY = 'tython';
export const VALLEY_TUNE = {
  reach: 2.6,            // m: close enough to a ring, a tree or a grazing beast for F
  pull: 4.6,             // m: close enough to the wild greathorn's side to take hold of the blade
  grow: 2.6,             // s a tree takes to come up
  wood: 0.09,            // how much bigger every tree is for each one planted
  herd: 150,             // m: past this the herd isn't drawn or moved
  walk: 1.1, trek: 5,    // m/s the herd grazes about at, and comes down the valley at
  storm: [-134, 82, -112], // where the storm over the ridge hangs
  burnt: [[-126, -70, 24], [-106, -48, 14], [-140, -58, 17], [-118, -35, 12], [-98, -77, 15], [-156, -80, 14], [-112, -94, 14], [-124, -20, 10]],   // [x, z, r] the ground it has burnt: green again once it lifts
};
// who has come home, off this hero's own profile (data/zone-tython.js grove `when`)
const HOME = {
  home: (h) => restoredOf(h).includes('home'), light: (h) => restoredOf(h).includes('light'), hall: (h) => restoredOf(h).includes('hall'),
  apprentice: (h) => apprenticeTaken(h), threl: (h) => threlHome(h), guard: (h) => groupsHome(h) > 0,
};
const V = { on: false, life: null, pal: null, root: null, t: 0, level: null };
const memo = () => zoneMemo(KEY), did = (id) => !!(memo().quests || {})[id], deed = (id) => !!(memo().deeds || {})[id];
const planted = (id) => !!(memo().trees || {})[id];
export const valleyDeed = (how) => deed('meadow:' + how);   // 'calmed' | 'killed' (allies/apprentice.js: what the Padawan learned from it)

export function startValley(key, Z){
  startYard(key);   // the clones' camp by the stair (game/clone-yard.js)
  V.on = false; V.root = null; if (key !== KEY) return;
  Object.assign(V, { on: true, life: Z.life, pal: ZONE_WORLDS.zoTython.pal, t: 0, level: shared.arenaLevel, trees: [], plants: [], herd: [], kids: [], cairn: null, wild: null, blade: null, storm: null, near: null, going: false });
  const g = V.root = new THREE.Group(); g.name = 'valley'; g.userData.noBake = true; shared.arenaGroup.add(g);
  V.ship = thoYor(V.pal); V.ship.position.set(THO_YOR.x, THO_YOR.y, THO_YOR.z); g.add(V.ship);
  V.ship.scale.setScalar(THO_YOR.k); const rock = towerRock(V.pal, 62, THO_YOR.y - 46 * THO_YOR.k * 0.92); rock.position.set(THO_YOR.x, 0, THO_YOR.z); g.add(rock);
  if (!did('ridge')){ V.storm = { g: stormCloud(V.pal), k: 1, t: 4, bolt: null, flash: 0 }; V.storm.g.position.set(...VALLEY_TUNE.storm); g.add(V.storm.g); V.storm.floor = burnt(V.pal, VALLEY_TUNE.burnt); g.add(V.storm.floor); }
  const sky = moons(), k = shared.skyR * 0.9 / 558; sky.scale.setScalar(k); g.add(sky);   // (just inside the dome, past the last mountain)
  startGrove(); startHerd(); startKids();
}

/* ---------------- people and beasts moved along by this file ---------------- */
function person(kind, seed, x, z, face = 0){
  const L = FOLK_LOOKS[kind], target = heroFigure(folkFigure(kind, seed)); slim(target, { wears: L.as === 'mando' ? 'mando' : null });
  const F = { g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, child: (L.scale || 1) < 0.8, walk: null, talk: false, look: null, t: seed * 3.7, gest: 0, turn: 0, sort: 'town', seed };
  F.g.scale.setScalar(F.scale); F.g.position.set(x, groundAt(x, z, 3), z); F.g.rotation.y = face; V.root.add(F.g);
  stepFigure(F, 0); target.vis.updateWorldMatrix(true, true); settleCloth(target, 1);
  return F;
}
const far = () => QUEST_TUNE.show[qualityLevel()] || QUEST_TUNE.show.medium;
const off = (o, p) => Math.hypot(o.x - p.x, o.z - p.z);
let builtNow = false;   // (one figure a frame at most: each is a hitch of its own)
// p: { x, z, kind, seed, face, F }: there and moving only while a hero is near. True while it is shown
function shown(p, me, dt, step = true){
  const d = off(p, me), show = d < far();
  if (!p.F){ if (!show || builtNow) return false; builtNow = true; p.F = person(p.kind, p.seed || 0, p.x, p.z, p.face || 0); }
  p.F.g.visible = show;
  if (show && step && dt > 0 && d < (QUEST_TUNE.live[qualityLevel()] || 26)) stepFigure(p.F, dt);
  return show;
}
function gone(p){ if (p.F && p.F.g.parent) p.F.g.parent.remove(p.F.g); p.F = null; }

/* ---------------- THE YOUNG GROVE ---------------- */
const spot = (T) => [V.life.grove.at[0] + T.at[0], V.life.grove.at[1] + T.at[1]];
const mine = () => V.life.grove.trees.filter(T => !T.for || T.for.includes(G.hero));
export const groveNow = () => mine().map(T => ({ id: T.id, planted: planted(T.id), home: !T.when || !!HOME[T.when](G.hero) }));   // (tests)
const grownTo = () => 0.75 + mine().filter(T => planted(T.id)).length * VALLEY_TUNE.wood;
function startGrove(){ for (const T of mine()){ const [x, z] = spot(T); if (planted(T.id)) sprout(T, true); else if (!T.when || HOME[T.when](G.hero)) V.plants.push({ T, x, z, kind: T.folk, seed: T.seed || 0, px: x, pz: z + 1.9 }); } }
function sprout(T, old){
  const [x, z] = spot(T), n = V.life.grove.trees.indexOf(T), g = groveTree(V.pal, n + 1, T.id === 'you' ? 1.25 : 1, { ribbon: T.id === 'younglings', iron: T.id === 'rin' });
  g.position.set(x, 0, z); V.root.add(g); V.trees.push({ T, x, z, g, k: old ? 1 : 0 });
}
function plant(P){
  noteZone(KEY, 'trees', P.T.id); V.plants.splice(V.plants.indexOf(P), 1); sprout(P.T);
  burst(V3(P.x, 0.4, P.z), 0x8c6a48, 16, 3, 3, 0.7); motes(V3(P.x, 0.8, P.z), 0xb8e08c, 20, 1.3); S.reward && S.reward(1);
  const n = mine().filter(T => planted(T.id)).length;
  showBanner(P.T.name, n < 2 ? 'The first tree in the grove. Whoever comes home after you plants the next.' : P.T.line, 3.4, { kicker: 'PLANTED' });
  if (P.F){ P.F.talk = false; P.stay = true; V.kids.push({ stand: true, x: P.F.g.position.x, z: P.F.g.position.z, F: P.F, look: P }); }   // (they stay by it for the rest of this visit)
}
function grove(me, dt){
  const want = grownTo();
  for (const t of V.trees){
    if (t.k < 1) t.k = Math.min(1, t.k + dt / VALLEY_TUNE.grow);
    const e = 1 - (1 - t.k) ** 3; t.size = (t.size || want) + (want - (t.size || want)) * Math.min(1, dt * 0.8);
    t.g.userData.top.scale.setScalar(Math.max(0.02, e * t.size)); t.g.rotation.z = Math.sin(V.t * 0.9 + t.x) * 0.012;
  }
  for (const P of V.plants) if (P.kind){ const q = P.F || {}; const s = { ...P, x: P.px, z: P.pz, face: Math.PI, F: P.F }; shown(s, me, 0, false); P.F = s.F; if (P.F && P.F.g.visible){ P.F.look = off({ x: P.px, z: P.pz }, me) < 9 ? { x: me.x, z: me.z } : { x: P.x, z: P.z }; P.talkT = Math.max(0, (P.talkT || 0) - dt); P.F.talk = P.talkT > 0; if (dt > 0 && q) stepFigure(P.F, dt); } }
}

/* ---------------- THE HERD ---------------- */
const BULL = [5, 90];   // (where the bull itself grazes, once it is calmed)
const HORN = () => BEASTS.greathorn;
function cow(x, z, size, spots){ return { x, z, size, spots, yaw: Math.random() * 6, g: null, to: null, wait: Math.random() * 5, path: null, eat: true, speed: 0 }; }
function startHerd(){
  const H = V.life.herd;
  if (deed('meadow:killed')){ putCairn(); return; }
  const at = deed('meadow:calmed') ? H.home : H.wild, big = [0.86, 0.94, 0.8, 0.62];
  at.forEach(([x, z], i) => V.herd.push(cow(x, z, big[i % 4], [x, z])));
  if (deed('meadow:calmed')) V.herd.push(cow(...BULL, 1, BULL));   // (the bull itself, a scar where the blade was)
}
function putCairn(){ V.cairn = cairn(V.pal); V.cairn.position.set(-98, 0, 62); V.root.add(V.cairn); }
// the way there for something its size, round the trees and rocks; straight if none is found
function send(c, x, z, trek){ c.spots = [x, z]; c.trek = trek; c.to = { x, z }; const r = navRoute(c.x, c.z, x, z, 1, 30000); c.path = r && r.length ? r.map(q => [q[0], q[1]]) : null; c.wait = 0; }
function herd(me, dt){
  if (!(dt > 0)) return;
  for (let i = V.herd.length - 1; i >= 0; i--){
    const c = V.herd[i], d = off(c, me), show = d < VALLEY_TUNE.herd;
    if (!show && !c.trek){ if (c.g) c.g.visible = false; continue; }
    if (!c.g){ if (builtNow) continue; builtNow = true; c.g = buildBeast(HORN(), { size: c.size }); c.g.position.set(c.x, groundAt(c.x, c.z, 3), c.z); c.g.rotation.y = c.yaw; c.g.traverse(o => { o.userData.passThrough = true; }); V.root.add(c.g); }
    c.g.visible = show;
    if (c.to){
      const [tx, tz] = c.path && c.path.length ? c.path[0] : [c.to.x, c.to.z], dx = tx - c.x, dz = tz - c.z, l = Math.hypot(dx, dz), want = c.trek ? VALLEY_TUNE.trek : VALLEY_TUNE.walk;
      if (l < 0.8){ if (c.path && c.path.length) c.path.shift(); else { c.to = null; c.trek = false; c.wait = 4 + Math.random() * 8; if (c.leaves){ V.root.remove(c.g); V.herd.splice(i, 1); continue; } } }
      else { const a = Math.atan2(dx, dz), t = Math.atan2(Math.sin(a - c.yaw), Math.cos(a - c.yaw)); c.yaw += Math.max(-1.6 * dt, Math.min(1.6 * dt, t)); c.speed += (want * Math.max(0.15, Math.cos(t)) - c.speed) * Math.min(1, dt * 2); }
    } else { c.speed *= Math.max(0, 1 - dt * 3); if ((c.wait -= dt) <= 0){ const a = Math.random() * 6.28; c.to = { x: c.spots[0] + Math.cos(a) * 3.4, z: c.spots[1] + Math.sin(a) * 3.4 }; c.path = null; c.eat = Math.random() < 0.75; } }
    c.x += Math.sin(c.yaw) * c.speed * dt; c.z += Math.cos(c.yaw) * c.speed * dt;
    // a body, not a picture: a hero who walks into one is walked round its side
    const r = HORN().k.r * c.size + 0.5; if (d < r && d > 0.01 && me.y < 2){ me.x += (me.x - c.x) / d * (r - d); me.z += (me.z - c.z) / d * (r - d); }
    c.g.position.set(c.x, groundAt(c.x, c.z, 3), c.z); c.g.rotation.y = c.yaw;
    if (show) posture(c.g, dt, c.to ? POSES.easy : d < 7 ? POSES.look : c.eat ? POSES.eat : POSES.easy, 4, (x, z, y) => groundAt(x, z, (y || 0) + 0.8));
  }
}

/* ---------------- THE CHILDREN, once the valley is safe ---------------- */
function startKids(){
  if (!did('ridge')) return;
  const C = V.life.children; for (const q of C.loops) V.kids.push({ kind: 'youngling', seed: q.seed, x: C.loop[0][0], z: C.loop[0][1], run: q }); for (const q of C.sits) V.kids.push({ kind: 'youngling', seed: q.seed, x: q.at[0], z: q.at[1], face: q.face, sit: true });
}
function along(pts, s){ let L = 0; const n = pts.length, seg = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); L += l; return l; }); s = ((s % L) + L) % L; for (let i = 0; i < n; i++){ if (s <= seg[i]){ const p = pts[i], q = pts[(i + 1) % n], t = s / seg[i]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Math.atan2(q[0] - p[0], q[1] - p[1])]; } s -= seg[i]; } return [...pts[0], 0]; }
function kids(me, dt){
  for (const k of V.kids){
    if (k.stand){ if (dt > 0 && off(k, me) < far()){ k.F.look = { x: k.look.x, z: k.look.z }; stepFigure(k.F, dt); } continue; }
    if (k.run){
      const [x, z, yaw] = along(V.life.children.loop, V.t * k.run.speed + k.run.lead); k.x = x; k.z = z;
      if (!shown(k, me, 0, false)) continue;
      const g = k.F.g; g.position.x = x; g.position.z = z; g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 7); k.F.walking = true; if (dt > 0){ k.F.ph = (k.F.ph || 0) + dt * 6; stepFigure(k.F, dt); }
    } else { if (k.F) k.F.look = off(k, me) < 7 ? { x: me.x, z: me.z } : { x: V.kids[0].x, z: V.kids[0].z }; shown(k, me, dt); }
  }
}

/* ---------------- THE STORM over the ridge ---------------- */
const STORM_K = 1.6;   // (how much bigger than its model it hangs)
function bolt(){
  const P = [], y = VALLEY_TUNE.storm[1] / STORM_K; let x = (Math.random() - 0.5) * 44, z = (Math.random() - 0.5) * 34, a = null;
  for (let i = 0; i <= 9; i++){ const q = [x, -i / 9 * y, z]; if (a) P.push(...a, ...q); a = q; x += (Math.random() - 0.5) * 7; z += (Math.random() - 0.5) * 7; }
  const g = new THREE.Group(); for (const o of [0, 0.16, -0.16]){ const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v, i) => i % 3 === 0 ? v + o : v), 3)); g.add(new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: 0xe4d8ff, fog: false, transparent: true, opacity: o ? 0.6 : 1 }))); }
  return g;
}
function storm(me, dt){
  const s = V.storm; if (!s) return;
  if (did('ridge')) s.k -= dt / 9;   // (it breaks up as the ridge is put right)
  if (s.bolt && (s.flash -= dt) <= 0){ s.bolt.traverse(o => { if (o.geometry){ o.geometry.dispose(); o.material.dispose(); } }); s.g.remove(s.bolt); s.bolt = null; }
  s.floor.material.opacity = Math.max(0, Math.min(1, s.k));
  if (s.k <= 0){ V.root.remove(s.g, s.floor); V.storm = null; return; }
  s.g.rotation.y += dt * 0.02; s.g.scale.setScalar(STORM_K * (0.25 + 0.75 * Math.min(1, s.k))); s.g.position.y = VALLEY_TUNE.storm[1] + (1 - Math.min(1, s.k)) * 60;
  if (s.k >= 1 && (s.t -= dt) <= 0){ s.t = 5 + Math.random() * 8; s.bolt = bolt(); s.flash = 0.16; s.g.add(s.bolt); if (Math.hypot(me.x - VALLEY_TUNE.storm[0], me.z - VALLEY_TUNE.storm[2]) < 150) thunder(); }
}

/* ---------------- THE MEADOW'S BEAST ---------------- */
// the step's beast on this screen: the host's own foe, or on a guest's screen the greathorn the host is showing there
function wildOne(){
  const q = zoneQuest(); if (!q || q.id !== 'meadow' || q.i !== 0) return null;
  const at = V.life.quests.find(o => o.id === 'meadow').steps[0].at;
  return enemies.find(e => !e.dead && e.t.body === 'horn' && (e.zq === 'meadow' || (G.coopGuest && Math.hypot(e.group.position.x - at[0], e.group.position.z - at[1]) < 60))) || null;
}
const doing = (e) => G.coopGuest ? (e.bw || {}).do : e.b && e.b.do;
const still = (e) => (e.sootheT || 0) > G.gt || doing(e) === 'daze' || doing(e) === 'reel';
function beast(me, dt){
  const e = V.wild = wildOne();
  if (!e){ if (V.blade && V.blade.parent) V.blade.parent.remove(V.blade); V.blade = null; return; }
  if (!V.blade || V.blade.userData.on !== e){ const b = V.blade = oldBlade(V.pal), c = e.group.userData.chest || e.group.userData.hips; b.userData.on = e; b.position.set(0.62, 0.25, -0.35); b.rotation.set(-0.25, 0, -1.05); c.add(b); }
  // in pain, it goes for anybody on the path (once calmed it lets them be, for as long as that lasts: beasts/wilds.js)
  if (!G.coopGuest && !(e.sootheT > G.gt) && doing(e) === 'graze'){ const h = nearestHero(e.group.position, 26); if (h){ mind(e); wrong(e, 'hero', h); } }
}
WILD_STEP.pulled = (e) => {   // (the host's: the blade is out)
  if (!e || e.dead) return; const p = e.group.position; V.last = { x: p.x, z: p.z, yaw: e.group.rotation.y };
  removeEnemy(e); const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
};
// how it ended, on every screen in the party (game/zone-quests.js)
WILD_STEP.ended = (how) => {
  if (!V.on) return;
  const e = V.wild, p = e ? e.group.position : null, at = V.last || (p ? { x: p.x, z: p.z, yaw: e.group.rotation.y } : { x: -114, z: 60, yaw: 0 }); V.last = null;
  if (how === 'calmed'){
    const c = cow(at.x, at.z, 1, [at.x, at.z]); c.yaw = at.yaw; c.wait = 3; V.herd.push(c); V.herdIn = 7;
    motes(V3(at.x, 1.6, at.z), 0x9fd8ff, 34, 2.4); burst(V3(at.x, 1.8, at.z), 0xb8ac98, 14, 4, 4, 0.8);
    showBanner('THE BLADE COMES FREE', 'It could finish you now. It lowers its head instead.', 3.2, { kicker: 'GREATHORN MEADOW' });
  } else {
    showBanner('IT IS STILL', 'The rest of the herd stops grazing, and looks at you.', 3.2, { kicker: 'GREATHORN MEADOW' });
    V.herdOut = 5; V.cairnIn = 8;
  }
};
// what follows once the thanks are said
function after(dt){
  if (V.herdIn > 0 && (V.herdIn -= dt) <= 0){
    const H = V.life.herd.home; V.herd.forEach((c, i) => { const [x, z] = H[i] || BULL; send(c, x, z, true); });
    comms({ who: 'A YOUNG KNIGHT', say: 'They are going down to the temple. All of them. It is leading them.' }, { remote: true });
    if (G.hero === 'jedi' && apprenticeTaken('jedi')) setTimeout(() => { if (V.on && G.zone === KEY) showBanner(apprenticeName('jedi') + ' WAS WATCHING', 'Your Padawan has learned to calm a beast, and will do it beside you in any fight.', 3.6, { kicker: 'LEARNED FROM YOU' }); }, 5200);
  }
  if (V.herdOut > 0 && (V.herdOut -= dt) <= 0) for (const c of V.herd){ c.leaves = true; send(c, -180, c.z, true); }
  if (V.cairnIn > 0 && (V.cairnIn -= dt) <= 0) putCairn();
}

/* ---------------- F ---------------- */
EXTRAS.push({
  pick(){
    if (!V.on || G.zone !== KEY) return null;
    const me = playerPos(), T = VALLEY_TUNE, e = V.wild;
    if (e && still(e) && off(e.group.position, me) < T.pull) return { words: 'PULL THE BLADE OUT', tap: () => WILD_STEP.pull() };
    let best = null, bd = T.reach; const see = (o, r) => { const d = off(o, me); if (d < Math.min(bd, r)){ bd = d; best = r; return true; } return false; };
    let out = null;
    for (const P of V.plants) if (see(P, T.reach)) out = { words: P.T.kind || P.T.id === 'you' ? 'PLANT YOUR TREE' : 'HELP PLANT IT', tap: () => { if (P.kind && !P.asked){ P.asked = true; P.talkT = 4; comms({ who: P.T.who, say: P.T.say }, { remote: true, front: true }); setTimeout(() => { if (V.on && V.plants.includes(P)) plant(P); }, 1500); } else if (!P.kind) plant(P); } };
    for (const t of V.trees) if (t.k >= 1 && see(t, 2.1)) out = { words: t.T.name, tap: () => showBanner(t.T.name, t.T.line, 3.4, { kicker: 'THE YOUNG GROVE' }) };
    if (deed('meadow:calmed')) for (const c of V.herd) if (!c.trek && see(c, 3.4)) out = { words: 'HOLD OUT A HAND', tap: () => { S.beast({ t: HORN(), group: c.g }, 'calm'); motes(V3(c.x, 1.7, c.z), 0x9fd8ff, 14, 1.2); c.to = null; c.wait = 6; c.eat = false; floater(V3(c.x, 2.8, c.z), 'IT KNOWS YOU', '#9fd8ff'); } };
    return out;
  },
  marks: () => V.on && G.zone === KEY && V.plants.length ? V.plants.map(P => ({ x: P.x, z: P.z, kind: 'spot', label: P.T.id === 'you' ? 'AN EMPTY RING' : P.T.who })) : [],
});

/* once a frame (game/zone.js) */
export function updateValley(dt){
  if (!V.on || !G.zone || shared.arenaLevel !== V.level) return;
  const me = playerPos(); V.t += dt; builtNow = false;
  V.ship.position.y = THO_YOR.y + Math.sin(V.t * 0.25) * 1.2; V.ship.rotation.y = 0.5 + V.t * 0.012;
  if (did('ridge') && !V.kids.some(k => k.run)) startKids();   // (let out as soon as the warden has heard)
  beast(me, dt); after(dt); grove(me, dt); herd(me, dt); kids(me, dt); storm(me, dt); updateYard(dt);
}
export const valleyNow = () => ({ yard: yardNow(), on: V.on, storm: !!V.storm, kids: (V.kids || []).filter(k => k.run || k.sit).length, herd: (V.herd || []).map(c => ({ x: c.x, z: c.z, trek: !!c.trek })), plants: (V.plants || []).map(P => ({ id: P.T.id, x: P.x, z: P.z })), trees: (V.trees || []).map(t => t.T.id), wild: !!V.wild, still: !!(V.wild && still(V.wild)), cairn: !!V.cairn });   // (tests)
