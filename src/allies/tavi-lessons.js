// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT TAVI DOES WITH WHAT YOU TAUGHT THEM (data/tavi-lessons.js has the lessons, the words and the numbers). Each lesson learned
// at the temple (game/lesson.js) is one thing Tavi does unasked in a fight, at the moment it is about:
//
//   back     a blow is coming at you from behind: Tavi is there, and it meets their blade (player/damage.js asks: guard)
//   both     a foe's guard breaks near you: Tavi cuts with you
//   hold     you would have fallen: you don't, once a level (player/damage.js asks: fall)
//   mercy    one of the rank and file is nearly done: Tavi talks him into giving up
//   slip     you dodged a blow: Tavi strikes whoever threw it (player/damage.js tells: dodged)
//   shadow   somebody far off is aiming at you: Tavi is behind him
//
// allies/apprentice.js runs it every frame with the Tavi who is on the field, so it works wherever Tavi comes along: every
// solo mode but training. player/damage.js reaches it through shared.tavi (null while Tavi isn't with you).

import { G, player, enemies, shared } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos, fwd, maxHp } from '../player/helpers.js';
import { bark } from '../fx/barks.js';
import { floater, screenFlash } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { clashFlash, clashSparks } from '../fx/ink.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { S } from '../audio/sfx.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { damageEnemy, spareEnemy, flinchEnemy } from '../enemies/damage.js';
import { panics } from '../enemies/burning.js';
import { unaware } from '../enemies/patrol.js';
import { navOpenAt } from '../enemies/nav.js';
import { segBlockedBySolids, groundAt } from '../world/collision.js';
import { SQUAD } from '../data/allies.js';
import { LESSONS, LESSON, HELP, TRIAL_LESSONS, TAVI_PATH } from '../data/tavi-lessons.js';
import { apprenticeOf, saveProfile } from '../game/profile.js';
import { isFodder } from './squad.js';
import { heroCut, heroDeflect, heroCast } from './hero-ally.js';

/* ---------- what they know ---------- */
export const lessonsKnown = () => apprenticeOf('jedi').lessons ||= [];
export const knows = (id) => lessonsKnown().includes(id);
// how many they can have been taught by now: one a stage, and all of them once they're a Knight
export const lessonRoom = () => { const s = apprenticeOf('jedi').stage || 0; return s >= 3 ? LESSONS.length : s + 1; };
export const canLearn = () => lessonsKnown().length < lessonRoom();
export const readyForTrial = () => lessonsKnown().length >= TRIAL_LESSONS;
export function learn(id){ if (!LESSON[id] || knows(id)) return false; lessonsKnown().push(id); saveProfile(); return true; }

// the path they walk: the first one two lessons agree on, or the one you were on when you took them (`st.path`), or none yet
export function taviPath(){
  const n = {}; let at = null;
  for (const id of lessonsKnown()){ const p = LESSON[id] && LESSON[id].path; n[p] = (n[p] || 0) + 1; if (n[p] === TAVI_PATH.turn && !at) at = p; }
  return at || apprenticeOf('jedi').path || null;
}

/* ---------- in the fight ---------- */
const T = { a: null, next: {}, held: null, used: {}, leap: null };
export const lessonsNow = () => T;   // (tests)
// a level starts: everybody has had a rest
export function restLessons(){ T.a = null; T.next = {}; T.held = null; T.used = {}; T.leap = null; shared.tavi = null; }

const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const free = () => { const a = T.a; return !!a && a.state !== 'down' && !a.hand && !a.held && !(a.turnT > G.gt) && !(a.dazeT > G.gt) && !G.calm && !shared.handsFull; };
const ready = (id) => free() && knows(id) && G.gt >= (T.next[id] || 0) && flat(T.a.group.position, playerPos()) < LESSON[id].reach;
const live = (e) => !!e && !e.dead && !e.converted && !e.net && e.hp > 0 && e.state !== 'spawn' && e.state !== 'yield' && !e.yielding && enemies.includes(e);
const lost = (e) => !!e.hyper || !!e.ward || !!(e.fin && e.fin.over);   // (nobody should be near it: boss/finale.js)
const scale = () => (SQUAD.dmg[G.diff] || 1) * (player.up.squadDmg || 1);
function did(id, sure = true){
  const L = LESSON[id], a = T.a, p = a.group.position;
  T.next[id] = G.gt + L.rest; T.used[id] = (T.used[id] || 0) + 1;
  floater(V3(p.x, p.y + 2.3 * a.t.scale, p.z), L.tag, '#ffe9a8', 'key');
  if (sure || Math.random() < 0.6) bark(a.group, L.call[(Math.random() * L.call.length) | 0], { who: a.name, color: '#bfe8ff' });
}
// somewhere they can stand, `off` m from q the way (ux, uz) goes, on their own level and with nothing in the way
function spot(q, ux, uz, off, sight = true){
  const x = q.x + ux * off, z = q.z + uz * off, p = T.a.group.position;
  if (!navOpenAt(x, z, 0) || Math.abs(groundAt(x, z, q.y + 1) - q.y) > 0.8) return null;
  if (sight && (Math.abs(q.y - p.y) > 1.2 || segBlockedBySolids(p.x, p.z, x, z))) return null;
  return { x, z };
}
/* A LEAP: there in a moment, whatever they were doing, and `then` as they land. The squad only draws them meanwhile
   (allies/squad.js a.hand), and nothing hurts them */
function leap(to, face, then, gone = false){
  const a = T.a, p = a.group.position, from = { x: p.x, z: p.z }, dur = gone ? 0.12 : Math.min(0.3, 0.1 + flat(from, to) * 0.022);
  let t = 0, done = false; const c = a.t.eye;
  burst(V3(p.x, p.y + 1, p.z), gone ? 0x8fa6c8 : c, 8, 4, 2, 0.5);
  T.leap = a.hand = (_, dt) => {
    t += dt; const k = Math.min(1, t / dur), e = 1 - (1 - k) * (1 - k);
    if (!done){ p.x = from.x + (to.x - from.x) * e; p.z = from.z + (to.z - from.z) * e; p.y = groundAt(p.x, p.z, p.y + 1) + (gone ? 0 : Math.sin(k * Math.PI) * 0.55); }
    a.lastX = p.x; a.lastZ = p.z;
    const at = face(), yaw = Math.atan2(at.x - p.x, at.z - p.z); a.group.rotation.y = yaw;
    if (k >= 1 && !done){ done = true; if (gone) burst(V3(p.x, p.y + 1, p.z), 0x8fa6c8, 8, 4, 2, 0.5); then(); }
    if (t > dur + 0.42) letGo();
    return { face: yaw, aim: { x: at.x, y: p.y + 1.3, z: at.z }, still: true };
  };
}
function letGo(){ if (T.a && T.a.hand === T.leap) T.a.hand = null; T.leap = null; }
// a blow of theirs on somebody. On a boss, or anyone with a name, it helps and no more (HELP)
function strike(e, mul, knock){
  if (!live(e)) return;
  const a = T.a, p = a.group.position, q = e.group.position, d = flat(p, q) || 1, dir = V3((q.x - p.x) / d, 0, (q.z - p.z) / d), small = isFodder(e);
  heroCut(a, 2, 'forward');
  const n = a.role.dmg * mul * scale();
  damageEnemy(e, small ? n : Math.min(n, e.maxHp * HELP.most), dir, small ? knock : 2, false, false, small ? { ally: true, by: a } : { ally: true, by: a, keep: HELP.keep, launch: false });
  S.saberCut(V3(q.x, q.y + 1.2, q.z), 0.9, null, e);
}

/* A BLOW FROM BEHIND (player/damage.js): is Tavi there for it? */
function guard(from, by){
  if (!ready('back') || (by && lost(by))) return false;
  const pp = playerPos(), dx = from.x - pp.x, dz = from.z - pp.z, d = Math.hypot(dx, dz) || 1, f = fwd();
  if ((dx * f.x + dz * f.z) / d > -0.15) return false;   // (you can see that one)
  const to = spot(pp, dx / d, dz / d, Math.min(0.9, d * 0.5)); if (!to) return false;
  const at = V3(pp.x + dx / d * 1.3, pp.y + 1.35, pp.z + dz / d * 1.3), src = { x: from.x, z: from.z };
  const a = T.a; a.group.position.x = to.x; a.group.position.z = to.z;   // (it is landing now: they were on their way)
  leap(to, () => src, () => {}); heroDeflect(a, V3(src.x, pp.y + 1.4, src.z));
  clashFlash(at, a.t.eye, true); clashSparks(at, 0xffe9b0, 8); S.clash(at, false, by && by.form); G.shake = Math.max(G.shake, 0.25);
  if (by && live(by) && isFodder(by)) flinchEnemy(by, V3(dx / d, 0, dz / d), 0.9);
  did('back'); return true;
}
/* YOU WERE GONE BEFORE IT LANDED */
function dodged(by){
  if (!live(by) || !ready('slip') || lost(by)) return;
  const q = by.group.position, y = by.group.rotation.y, to = spot(q, -Math.sin(y), -Math.cos(y), bodyRadius(by) + 1); if (!to) return;
  did('slip'); leap(to, () => q, () => strike(by, LESSON.slip.hit, 7));
}
/* YOU WOULD HAVE FALLEN. True: you haven't */
function fall(){
  const a = T.a, L = LESSON.hold;
  if (!a || a.state === 'down' || !knows('hold') || G.training || G.sandboxGod) return false;
  const now = G.endless ? Math.floor((G.waveTotal || 0) / L.waves) : 0; if (T.held === now) return false;
  T.held = now;
  rise(L); letGo();
  const pp = playerPos(), f = fwd(), to = spot(pp, -f.x, -f.z, 1.5, false) || { x: a.group.position.x, z: a.group.position.z };
  did('hold'); leap(to, () => pp, () => heroCast(a, 'push'), true);
  return true;
}
// back up, and everyone round you thrown off you (also the trial's: game/tavi-trial.js)
export function rise(L){
  const pp = playerPos(); player.hp = Math.max(1, maxHp() * L.back);
  G.hitstop = Math.max(G.hitstop, 0.18); G.slowmo = 0.3; G.slowmoT = 0.9; G.shake = Math.max(G.shake, 0.9);
  screenFlash('radial-gradient(ellipse at center, rgba(190,230,255,.6), rgba(120,190,255,.2) 50%, transparent 75%)', 0.9, 0.6);
  spawnGroundShock(V3(pp.x, pp.y + 0.1, pp.z), 0x9ad0ff, L.throw, 0.6, 0.7); burst(V3(pp.x, pp.y + 1.2, pp.z), 0xbfe8ff, 26, 10, 5); S.repulse(pp);
  for (const e of enemies){
    if (!live(e) || lost(e)) continue;
    const q = e.group.position, d = flat(q, pp); if (d > L.throw) continue;
    const dir = V3((q.x - pp.x) / (d || 1), 0, (q.z - pp.z) / (d || 1));
    if (isFodder(e)) damageEnemy(e, 6, dir, 20, false, false, { ally: true }); else flinchEnemy(e, dir, 1.1);
  }
}
const HOOK = { guard, dodged, fall };

// a soldier who can be talked to: a person, on his feet, in the fight, and nobody a mission is about
const DEAF = { ragdoll: 1, fade: 1, grasped: 1, lock: 1, stasis: 1, spared: 1 };
const talkable = (e) => live(e) && isFodder(e) && panics(e) && !e.elite && !e.t.officer && !e.dummy && !e.wanted && !e.quarry && !DEAF[e.state] && !(e.way && e.way !== 'turned') && !(e.routT > G.gt) && !unaware(e);

/* EVERY FRAME (allies/apprentice.js), with whoever is on the field, or null */
export function updateLessons(a){
  if (T.a !== a){ if (T.a && T.a.hand === T.leap) T.a.hand = null; T.a = a; T.leap = null; }
  if (a) shared.tavi = HOOK; else if (shared.tavi === HOOK) shared.tavi = null;   // (Tavi's own trial has a hook of its own: game/tavi-trial.js)
  if (!a || G.paused) return;
  if (a.state === 'down'){ letGo(); return; }
  if (!free()) return;
  const p = a.group.position, pp = playerPos();
  // BOTH BLADES: a guard has just broken in front of you
  for (const e of enemies){
    const open = e.state === 'stagger', was = e.taviSaw; e.taviSaw = open;
    if (!open || was || !live(e) || !ready('both') || lost(e) || flat(e.group.position, pp) > 5) continue;
    const q = e.group.position, d = flat(q, pp) || 1, ux = (q.x - pp.x) / d, uz = (q.z - pp.z) / d, r = bodyRadius(e) + 1.05;
    const to = spot(q, uz, -ux, r) || spot(q, -uz, ux, r); if (!to) continue;
    did('both'); leap(to, () => q, () => strike(e, LESSON.both.hit, 6)); return;
  }
  if (G.gt < (T.look || 0) && T.look - G.gt < 1) return;
  T.look = G.gt + 0.35;
  // LET THEM GO
  if (ready('mercy')){
    const L = LESSON.mercy, e = enemies.find(o => talkable(o) && o.hp < o.maxHp * L.under && flat(o.group.position, p) < L.reach);
    if (e){ did('mercy'); bark(e.group, L.quit[(Math.random() * L.quit.length) | 0], { color: '#cfe6ff' }); spareEnemy(e); return; }
  }
  // OUT OF SIGHT
  if (ready('shadow')){
    const L = LESSON.shadow;
    for (const e of enemies){
      if (!live(e) || !isFodder(e) || !e.t.ranged || e.t.fly || e.dummy || e.state !== 'windup' || e.allyTgt || unaware(e)) continue;
      const q = e.group.position, far = flat(q, pp); if (far < L.far || far > L.reach + 6 || Math.abs(q.y - pp.y) > 2) continue;
      const to = spot(q, (q.x - pp.x) / far, (q.z - pp.z) / far, bodyRadius(e) + 1, false); if (!to) continue;
      did('shadow'); leap(to, () => q, () => strike(e, L.hit, 9), true); return;
    }
  }
}
