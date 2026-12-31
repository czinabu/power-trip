// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST PAGE (data/remainder.js has every word and number; docs/level-design.md, "The last page"): the last mission of the war, aboard Auditor
// Marrow's own ship. It is one quest that begins by itself as you land (game/zone-quests.js `mission`), in five steps of its own:
//
//   rdock    off her dock and through the shutter       rguard   the Purge, outside her room
//   rhall    through the eight stacks, which move       rdesk    her desk, what she says, and the choice
//                                                       rout     back the way you came: with the ship burning behind you, or with the book in your coat
//
//   · WHO HELPS: whoever you have set free (GIFTS, two worlds to a door) is standing there, and has done something about it. Where nobody is, you do it by
//     yourself. The host's war says who (co-op), and nothing is ever shut to a hero who has nobody.
//   · A STACK CANNOT CRUSH YOU: the way through takes you with it, a carriage you are standing on carries you, and none closes with somebody in it.
//   · THE FIRE is never near enough to burn you: it keeps behind the last of you, and holds you off like a wall if you turn round.
//
// CO-OP: the host keeps it. How it stands goes out as `lpg` once a second, what happens once as `lpgw`, and what a guest does comes back as `lpgf`. The clock
// of the hall goes with the watch's (game/kheldar-watch.js). Each screen plays the scenes for itself; the host makes the choice.

import * as THREE from 'three';
import { G, enemies, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { players, targetable } from '../player/players.js';
import { startRide, endRide } from '../player/ride.js';
import { allies } from '../allies/squad.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { DRILL } from '../data/factions.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { groundAt, segBlockedTall } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { motes, puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { setMood } from '../world/atmosphere.js';
import { ZONES } from '../data/zones.js';
import { WAR_BY } from '../data/marrow.js';
import { CALLS, CHALK, CLOCK, DESK, DESKS, DOCK, DOCK_POST, FOES, GIFTS, HALL, KEY, OFFICE, OUT, POST, POSTS, QUEST, ROPE, ROUND, ROWS, RUN, SHELVES, SHUTTER, SPEAKER, STACK, STACKS, TASKS, WIDE, gapOf, helpers, resetClock, standAt } from '../data/remainder.js';
import { bookShow, chalked, doorAt, lampsAt, poseDoor, stepRemainder } from '../world/zones/remainder-sets.js';
import { deskLay } from '../world/zones/remainder-kit.js';
import { castOf, stepFigure } from './cast.js';
import { placed, soon } from './soon.js';
import { offerWork, takeCall } from './handwork.js';
import { BODY, EXTRAS, STEPS, beginQuest, questStep } from './zone-quests.js';
import { startWatch } from './kheldar-watch.js';
import { makePosts } from './posts.js';
import { freeWorlds, warEnds } from './war.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';
import { startFire, stepFire } from './remainder-fire.js';
import { atHerDesk, endPlay, lastPicture, meet, noOne, theCard } from './remainder-film.js';

const PI = Math.PI, REACH = 2.8, HANG = 2.9;
const R = { on: false, level: null, root: null, t: 0, free: [], men: [], step: null, mode: 'in', modeT: 0, door: {}, to: ROWS.map(() => 0), held: ROWS.map(() => 0), asked: ROWS.map(() => 0), said: {}, sent: 0, talk: null };
const host = () => net.role !== 'guest' || !connected(), mySlot = () => net.status === 'connected' ? net.slot : 0;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const kind = () => R.step && R.step.kind;
const free = (z) => R.free.includes(z), help = (door) => helpers(R.free, door);
const heroes = () => players.filter(P => P.local ? player.hp > 0 && !player.downed : targetable(P)).map(P => P.pos);   // (on their feet)
const everybody = () => players.filter(P => P.local || P.here).map(P => P.pos);
const say = (z, line, now = false) => comms({ who: WAR_BY[z].by, say: line }, { now });
const ship = (line) => comms({ who: SPEAKER, say: line }, { now: true });
function all(k, o = {}){ HEAR[k](o); if (net.role === 'host' && connected()) send({ ...o, t: 'lpgw', k }); }
const act = (k, o = {}) => { if (host()) DO[k](mySlot(), o); else send({ ...o, t: 'lpgf', k }); };
const once = (id, f) => { if (R.said[id]) return; R.said[id] = true; f(); };
export const remainderNow = () => ({ on: R.on, t: CLOCK.t, open: CLOCK.open, k: CLOCK.k.slice(), to: R.to.slice(), held: R.held.slice(), fell: CLOCK.fell.slice(), free: R.free.slice(), mode: R.mode, step: kind(), doors: { ...R.door }, at: Object.fromEntries(['shutter', 'chalk', 'hers'].map(d => [d, doorAt(d)])), dark: !!R.dark, fire: R.fire, posts: WATCH.now(), gaps: ROWS.map(r => ({ ...gapOf(r.i), z: r.z })), men: R.men.map(m => ({ id: m.z, x: m.at[0], z: m.at[1], up: !!m.F })), wave: R.wave, ride: player.ride ? player.ride.kind : null });   // (tests)

/* ---------------- the hall ---------------- */
const HALLWAY = { BEATS: [], WATCH: { rest: 60, cap: {}, cool: 1, word: 0, drain: 1, reach: 0, range: 0, clear: 0, drop: 0 }, kicker: 'THE REMAINDER', beam: () => CLOCK.t, setBeam: (v) => { if (Math.abs(v - CLOCK.t) > 0.12) CLOCK.t = v; }, teachWhen: () => R.on && R.mode === 'in' && playerPos().z < 104 && playerPos().z > HALL.z0 && !free('jakku'), teach: { jedi: () => STACKS } };
const was = ROWS.map(() => ({ x: 0, move: false })), O = {};
const top = (p) => p.y > STACK.h - 0.7 && p.y < STACK.h + 0.5, over = (p, r) => Math.abs(p.z - r.z) < STACK.deep + 0.3;
function rolling(){
  const me = playerPos(), T = CLOCK.t, n = Math.floor(T / ROUND), call = T - n * ROUND > STACK.hold;
  for (const r of ROWS){
    const g = gapOf(r.i, CLOCK, O), w = was[r.i], dx = g.x - w.x; w.x = g.x;
    if (Math.abs(dx) < 3) for (const p of [me, ...allies.filter(a => !a.net).map(a => a.group.position)]){   // (further than that is a clock put right)
      if (!over(p, r) || p === me && (player.ride || !(player.hp > 0))) continue; if (top(p)){ if (p !== me || player.vy < 0.5) p.x = clamp(p.x + dx, -WIDE + 1, WIDE - 1); } else if (p.y < STACK.h - 1 && Math.abs(p.x - g.x) < g.w + 1.4) p.x = clamp(p.x + dx, g.x - g.w + 0.6, g.x + g.w - 0.6); }
    if (g.move !== w.move){ w.move = g.move; const d = Math.abs(me.z - r.z); if (d < 40){ const v = 0.1 * (1 - d / 40); sfx(g.move ? 90 : 60, g.move ? 1.6 : 0.4, 'sawtooth', v, g.move ? 55 : 34); if (!g.move){ SFX.land(v * 4); puff(V3(g.x, 0.1, r.z), 0xb8b0a0, 1.2, 0.5); } } }
  }
  if (host() && call !== R.calling){ R.calling = call; if (call && CLOCK.open == null && R.mode === 'in' && heroes().some(p => p.z < HALL.z1 + 20 && p.z > HALL.z0)) ship(CALLS[n % CALLS.length].replace('{w}', ZONES[ROWS[(n * 3 + 1) % ROWS.length].id].place)); }
}
/* the wheel on the end of a stack that has been shut, for whoever is behind it */
const shutBefore = () => { if (R.mode !== 'carry') return null; const me = playerPos(); return ROWS.find(r => CLOCK.k[r.i] > 0.9 && me.z < r.z && r.z - me.z < STACK.deep + 5 && Math.abs(me.x) < 9) || null; };

/* ---------------- who is there to help, and what they have done ---------------- */
const dressOf = (z) => { const W = WAR_BY[z], q = W.giver && ZONES[z].life.quests.find(q => q.id === W.giver); return W.clone ? BODY.clone({ hair: 0x2a2420 }) : q ? { kind: 'hero', as: 'jedi', look: { jedi: q.giver.look } } : BODY.dress[W.dress]; };
const stand = (F, x, z, yaw) => { F.g.position.set(x, groundAt(x, z, 2), z); F.g.rotation.y = yaw; R.root.add(F.g); return F; };
const SLEEPER = 'A GUARD OF THE COUNT';
/* where each of them is once you are on your way out, if you have not run past them yet: by the shuttle */
const BY_SHUTTLE = [[9, 158.4, 2.6], [11.6, 157.4, 2.8], [14.2, 156.8, 3], [6.8, 160.6, 2.3], [16.8, 156.8, 3.2], [19.4, 157.2, 3.4], [22, 158.2, 3.6], [5.6, 163.4, 2]];
function cast(dt){
  const me = playerPos();
  R.men.forEach((m, i) => {
    if (R.mode === 'burn' || R.mode === 'carry'){
      const d = Math.min(99, ...heroes().map(p => Math.hypot(p.x - m.at[0], p.z - m.at[1])));
      if (!m.out && !m.home && d < 11 && host()){ m.out = true; say(m.z, GIFTS[m.z].out, true); }
      if (!m.home && m.at[1] < DOCK.z0 + 2 && (m.passed ||= d < 13 || heroes().every(p => p.z > m.at[1] + 6)) && d > 26 || R.mode === 'burn' && !m.home && m.at[1] < R.fire + 14){ m.home = true; const [x, z, yaw] = BY_SHUTTLE[i]; m.at = [x, z, yaw]; if (m.F) stand(m.F, x, z, yaw); }
    }
    const [x, z, yaw] = m.at, d = Math.hypot(x - me.x, z - me.z); if (!m.F){ if (!soon(m, () => placed(WAR_BY[m.z].by, dressOf(m.z), R.root, x, 0, z, yaw), d, 46)) return; stand(m.F, x, z, yaw); }
    m.F.g.visible = d < 54; if (!m.F.g.visible) return; m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === WAR_BY[m.z].by; m.F.look = d < 8 ? { x: me.x, z: me.z } : { x: x + Math.sin(yaw) * 4, z: z + Math.cos(yaw) * 4 }; if (d < 32) stepFigure(m.F, dt);
  });
  for (const s of R.asleep){ const d = Math.hypot(s.x - me.x, s.z - me.z); if (!s.F){ if (!soon(s, () => placed(SLEEPER, castOf(SLEEPER), R.root, s.x, 0, s.z, s.yaw), d, 40)) continue; stand(s.F, s.x, s.z, s.yaw); s.F.g.visible = true; stepFigure(s.F, 0); s.F.g.rotation.set(-PI / 2, 0, s.yaw); s.F.g.position.y = 0.2; } if ((s.t -= dt) < 0 && d < 24){ s.t = 2.6; floater(V3(s.x, 1.1, s.z), 'z z z', '#cfe6ff'); } }
}
/* the clerks at their desks, who do not look up; and four hundred droids who were hired to push, or as many of them as fit */
const clerks = () => deskLay.filter((_, i) => i % ({ low: 4, medium: 3, high: 2 }[qualityLevel()] || 3) === 0);
const pushers = () => ROWS.flatMap(r => [-1, 1].flatMap(s => [0, 1, 2].map(j => ({ x: s * (STACK.gap + 1.4 + j * 1.5), z: r.z + STACK.deep + 1, yaw: PI, s, row: r.i })))).filter((_, i) => qualityLevel() !== 'low' || i % 3 === 0);
function crowds(){
  const at = clerks(), looks = 3; R.rows = Array.from({ length: looks }, (_, i) => { const L = at.filter((_, j) => j % looks === i), C = crowdOf(null, Math.max(1, L.length), { body: () => buildCivilian('townsfolk', i), id: 'clerks' + i, clips: FOLK_CLIPS, cell: [0.034, 0.028] }); L.forEach((_, j) => C.tone(j, 0xb8c0bc)); R.root.add(C.group); return { C, at: L }; });
  R.droids = null; if (free('jakku')){ const L = pushers(), C = crowdOf(null, L.length, { body: () => { const g = buildEnemyMesh({ ...ENEMY_TYPES.blaster, ...DRILL.blaster }, { seed: 3, wear: 0.4 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); return g; }, id: 'jakku-rank', clips: FOLK_CLIPS, cell: [0.05, 0.036] }); R.root.add(C.group); R.droids = { C, at: L }; }
}
function crowd(dt){
  const out = R.mode !== 'in', me = playerPos(), near = me.z > 60; for (const { C, at } of R.rows){ C.group.visible = near && !out; if (!C.group.visible) continue; C.step(dt); at.forEach((d, i) => { C.set(i, d.x, 0, d.z + 1.02, PI, R.loud ? 'cower' : 'sit', R.t * 0.6 + i * 1.7 + d.x, 0.98); }); C.flush(); }
  const D = R.droids; if (!D) return; const here = R.mode !== 'burn' || R.fire < HALL.z0; D.C.group.visible = here; if (!here) return; D.C.step(dt); D.at.forEach((d, i) => { const g = gapOf(d.row, CLOCK, O), wait = CLOCK.open == null; D.C.set(i, d.x + g.x, out && (R.mode !== 'carry' || CLOCK.k[d.row] > 0.5) && d.z < (R.mode === 'carry' ? 1e9 : R.fire + 46) ? -90 : 0, d.z, wait ? PI : 0, !wait && Math.abs(me.z - d.z) < 14 ? 'look' : g.move ? 'walk' : 'stand', R.t * 0.8 + i * 0.37, 1); }); D.C.flush();
}

/* ---------------- the guard ---------------- */
const LIST = []; const WATCH = makePosts({ list: LIST, tune: POST, y: () => 0, on: (p, x, z, m) => x > p.in[0] + m && x < p.in[2] - m && z > p.in[1] + m && z < p.in[3] - m, live: () => R.mode === 'in', open: (p) => !(p.soup && free('tessaril')) && !(p.id === 'dock' && free('kesh')) });
function sendMen(list, at, tier, wide = 9){
  const w = G.waveTotal, H = heroes()[0] || playerPos(); G.waveTotal = tier; const out = list.map((type, i) => { const x = at[0] + (i - (list.length - 1) / 2) * wide / Math.max(1, list.length - 1) * 2, z = at[1] + (i % 2) * 2.6; spawnEnemy(type, V3(x, 0, z), { pack: 'r' + R.t.toFixed(0), packN: list.length }); const e = enemies[enemies.length - 1]; e.zq = QUEST; e.group.position.set(x, 0, z); e.group.rotation.y = Math.atan2(H.x - x, H.z - z); return e; }); G.waveTotal = w; return out;
}
const left = () => enemies.filter(e => e.zq === QUEST && !e.dead);
/* THE STORM (Vell): her lamps go out, and nobody of theirs can see */
const blind = (e) => { if (e.dead) return; const g = e.group; e.patrol = { pts: [[g.position.x, g.position.z]], k: 0, dir: 1, wait: 0, pause: 1, spd: 1.4, face: g.rotation.y, sweep: 1.2, period: 5, look: null, alert: false }; e.hpDark = e.hp; if (e.aimLine) e.aimLine.visible = false; if (e.state === 'windup' || e.state === 'recover' || e.state === 'order'){ e.state = 'chase'; e.st = 0; } };
const sight = (e) => { if (e.patrol && !e.patrol.alert){ e.patrol.alert = true; e.patrol.look = null; if (e.state === 'recover') e.state = 'chase'; } };
function storm(dt){
  const D = FOES.dark, dark = free('vell') && kind() === 'rguard' && R.wave > 0 && !R.beaten && ((R.t - R.darkT) % D.every + D.every) % D.every > D.every - D.last;
  if (host()){ if (dark !== !!R.dark){ all('dark', { v: dark }); for (const e of left()) if (dark) blind(e); else sight(e); } else if (dark) for (const e of left()) if (e.hp < e.hpDark - 0.01) sight(e); }
  R.darkK = clamp((R.darkK || 0) + (R.dark ? dt / 0.5 : -dt / 0.8), 0, 1); mood();
}
/* the light of the place: as it is, out, or on fire */
function mood(){
  const d = smooth(R.darkK || 0), f = smooth(R.fireK || 0), k = Math.max(d, f); if (k < 0.004){ if (R.mooded){ R.mooded = false; setMood(null); lampsAt(1); } return; } R.mooded = true; lampsAt(1 - d * 0.94 - f * 0.4);
  setMood({ k: 1, fill: (1 - 0.72 * d) * (1 - 0.2 * f), sun: (1 - 0.8 * d) * (1 - 0.5 * f), sky: 1 - 0.3 * d, rim: 1 + 0.6 * d + 0.5 * f, fog: f > d ? 0x5a2a16 : 0x0a1420, nearTo: 1, farTo: 1 - 0.3 * k });
}

/* ---------------- the doors ---------------- */
const doorTo = (id) => { if (!R.door[id]) all('door', { id }); };
function doors(dt){
  for (const id of ['shutter', 'chalk', 'hers']){ const k = doorAt(id), want = R.door[id] ? 1 : 0; if (k !== want) poseDoor(id, clamp(k + (want > k ? 1 : -1) * dt / (id === 'chalk' ? 0.7 : 1.7), 0, 1)); }
  if (!host() || kind() !== 'rdock') return; const H = heroes(); if (!R.door.shutter && free('kheldar') && H.some(p => p.z < DOCK.z0 + 15)) once('kheldar', () => { say('kheldar', GIFTS.kheldar.say, true); doorTo('shutter'); });
  if (free('vorran') && H.some(p => p.z < DOCK.z0 + 22)) once('vorran', () => say('vorran', GIFTS.vorran.say));
}
const atDoor = (d) => Math.abs(playerPos().x - d.x) < d.w + 2 && playerPos().z > DOCK.z0 && playerPos().z < DOCK.z0 + 5;
function byHand(){   // (F, held)
  if (!R.on || player.downed || G.cutscene) return; const k = kind();
  if (k === 'rdock'){
    if (!R.door.shutter && !free('kheldar')){ if (takeCall('rm:shutter')) act('lift'); else offerWork({ id: 'rm:shutter', kind: 'hold', x: SHUTTER.x, z: DOCK.z0 + 1.8, r: 4.2, y: 0, what: 'rmshutter', time: 3.4, own: true }); }
    if (!R.door.chalk && free('vorran')){ if (takeCall('rm:chalk')) act('chalk'); else offerWork({ id: 'rm:chalk', kind: 'hold', x: CHALK.x, z: DOCK.z0 + 1.6, r: 2.8, y: 0, what: 'rmcut', time: 1.6, own: true }); }
  }
  const r = shutBefore(); if (r){ const id = 'rm:wheel' + r.i; if (takeCall(id)) act('wheel', { i: r.i }); else offerWork({ id, kind: 'hold', x: 0, z: r.z - STACK.deep - 1.4, r: 6, y: 0, what: 'rmwheel', time: OUT.wheel, own: true }); }
}

/* ---------------- the rope (Thane) ---------------- */
const LEN = Math.hypot(ROPE.b[2] - ROPE.top[2], ROPE.b[1] - ROPE.top[1]), along = (k, v) => v.set(ROPE.a[0], ROPE.top[1] + (ROPE.b[1] - ROPE.top[1]) * k - Math.sin(k * PI) * 2.6, ROPE.top[2] + (ROPE.b[2] - ROPE.top[2]) * k), P = V3();
function takeRope(){
  const p = playerPos(), x0 = p.x, y0 = p.y, z0 = p.z; startRide({ kind: 'line', s: 0, v: 4, dx: 0, dz: -1, sway: 0, swayV: 0, line: V3(...ROPE.a), jump(m){ if (m.t > ROPE.lift) endRide('jump'); return true; },
    off(m, why){ ropeFrom(0); if (why === 'jump'){ player.vy = 3; player.moveVel.set(0, 0, -m.v * 0.7); return; } player.moveVel.set(0, 0, why === 'done' ? -2 : 0); SFX.land(0.25); },
    step(m, dt, pp){ if (m.t < ROPE.lift){ const k = smooth(m.t / ROPE.lift), q = smooth(m.t / 0.4); along(0, P); m.line.copy(P); pp.set(x0 + (P.x - x0) * q, y0 + (P.y - HANG - y0) * k, z0 + (P.z - z0) * k); return false; }
      m.v = Math.max(4, Math.min(ROPE.speed, 4 + Math.sqrt(26 * Math.max(0, LEN - m.s - 1)), m.v + 9 * dt)); m.s += m.v * dt; const k = Math.min(1, m.s / LEN); along(k, P); m.line.copy(P); m.swayV += ((0.2 * m.v / ROPE.speed - m.sway) * 60 - m.swayV * 7) * dt; m.sway += m.swayV * dt; pp.set(P.x, Math.max(0.02, P.y - HANG), P.z); ropeFrom(m.s - 0.4); return k >= 1; } });
  sfx(900, 0.07, 'square', 0.05, 500); SFX.dash();
}
/* what is behind you of it is left out while you hang on it: it would run through the middle of the picture */
const UP = ROPE.top[1], ropeFrom = (s) => { const q = R.rope && R.rope.geometry; if (q) q.setDrawRange(s > 0 ? Math.floor(Math.min(1, (UP + s) / (UP + LEN)) * 160) * 30 : 0, Infinity); };
function rope(){ const N = 60, pts = Array.from({ length: N + 1 }, (_, i) => along(i / N, V3())); pts.unshift(V3(ROPE.a[0], 0, ROPE.a[2])); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.02), 160, 0.045, 5), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xc8b080 })); m.castShadow = false; m.frustumCulled = false; m.name = 'remainder-rope'; m.userData.noBake = true; R.root.add(m); R.rope = m; }

/* ---------------- F ---------------- */
EXTRAS.push({
  pick(){
    if (!R.on || G.zone !== KEY || player.ride) return null; const me = playerPos(); let out = null, bd = REACH; if (me.y > 3.4) return null;
    const near = (x, z, r, f) => { const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const m of R.men) near(m.at[0], m.at[1], REACH, () => ({ words: 'TALK · ' + WAR_BY[m.z].by, tap(){ const L = GIFTS[m.z].small, line = L[m.n++ % L.length]; m.talkT = 2 + line.length * 0.05; comms({ who: WAR_BY[m.z].by, say: line }, { now: true, talk: true, remote: true }); } }));
    if (R.rope && R.rope.visible) near(ROPE.a[0], ROPE.a[2], 2.6, () => ({ words: 'TAKE THE ROPE', tap: takeRope }));
    if (R.mode === 'in'){ for (const r of ROWS){ const [x, z] = standAt(r.i); near(x, z + 0.8, REACH, () => ({ words: 'READ · ' + ZONES[r.id].place, tap: () => read(r.id) })); }
      if (kind() === 'rdesk' && !R.talk && me.z < OFFICE.z1) near(DESK.x, DESK.z + 2, DESK.reach, () => ({ words: 'HER DESK', tap: () => act('desk') })); }
    return out;
  },
  marks: () => R.on && G.zone === KEY ? ROWS.filter(r => (zoneMemo(KEY).looks || {})[r.id]).map(r => ({ x: standAt(r.i)[0], z: standAt(r.i)[1], kind: 'spot', label: ZONES[r.id].place })) : [],
});
function read(id){ const first = noteZone(KEY, 'looks', id), [t, l] = SHELVES[id]; if (first){ SFX.reward && SFX.reward(1); const [x, z] = standAt(ROWS.findIndex(r => r.id === id)); motes(V3(x, 1.3, z), 0xffe0a0, 14, 1); } showBanner(t, l, 8, { kicker: first ? 'FOUND' : 'THE REMAINDER' }); }

/* ---------------- the steps ---------------- */
const mark = (x, z) => [{ x, z, kind: 'obj' }], base = { end(){ R.step = null; }, guest(){} };
STEPS.rdock = { ...base, begin(s){ R.step = s; },
  step(){ if (R.t > 1.6) for (const z of help('dock')) once('dock:' + z, () => say(z, GIFTS[z].say)); return heroes().some(p => p.z < DOCK.z0 - 2.4); },
  words: (s) => atDoor(CHALK) && free('vorran') && !R.door.chalk ? 'CUT THE PLATE OUT' : !R.door.shutter && atDoor(SHUTTER) ? 'GET THE SHUTTER UP' : s.task, marks: () => mark(free('vorran') && !R.door.shutter ? CHALK.x : 0, DOCK.z0 + 1.5) };
STEPS.rhall = { ...base, begin(s){ R.step = s; R.openT = 0; },
  step(){ const H = heroes(); if (H.some(p => p.z < 112)){ if (free('jakku')) once('jakku', () => { say('jakku', GIFTS.jakku.say, true); all('open', { t: CLOCK.t }); }); if (free('thane')) once('thane', () => say('thane', GIFTS.thane.say)); if (free('tessaril')) once('tessaril', () => say('tessaril', GIFTS.tessaril.say)); }
    return H.some(p => p.z < HALL.z0 - 1.5); },
  words(s){ const me = playerPos(), n = ROWS.filter(r => me.z < r.z).length; return s.task + ' · ' + n + ' / ' + ROWS.length; },
  marks(){ const z = playerPos().z, r = ROWS.find(r => r.z < z); if (!r || z > DESKS.z0) return mark(0, z > DESKS.z0 ? DESKS.z0 : HALL.z0 - 6); return mark(gapOf(r.i, CLOCK, O).x, r.z); } };
STEPS.rguard = { ...base, begin(s){ R.step = s; R.wave = 0; R.waveT = 0.6; R.beaten = false; },
  step(dt){
    if (left().length > (R.wave >= FOES.purge.length ? 0 : 1)){ R.waveT = 1.4; return false; } if ((R.waveT -= dt) > 0) return false;
    if (R.wave < FOES.purge.length){ if (!R.wave){ R.darkT = R.t - 4; if (free('vell')) say('vell', GIFTS.vell.say, true); } sendMen(FOES.purge[R.wave], FOES.purgeAt, FOES.tier || 3); R.wave++; all('wave', { n: R.wave }); return false; }
    R.beaten = true; doorTo('hers'); return true;
  },
  words: (s) => R.dark ? 'THE LAMPS ARE OUT. THEY CANNOT SEE YOU' : s.task, marks: () => mark(0, OFFICE.z1 + 6) };
STEPS.rdesk = { ...base, begin(s){ R.step = s; R.talk = null; }, step: () => R.mode === 'burn' || R.mode === 'carry', words: (s) => R.talk && !host() ? 'THE HOST IS CHOOSING' : s.task, marks: () => mark(DESK.x, DESK.z + 3) };
STEPS.rout = { ...base, begin(s){ R.step = s; R.homeT = 0; R.chase = 0; R.shutT = 0; },
  step(dt){
    if (R.talk) return false; const H = heroes(); if (!H.length) return false; if (R.mode === 'carry') closing(dt, H);
    const home = H.filter(p => p.z > OUT.home); if (home.length) R.homeT += dt; if (!(home.length === H.length || R.homeT > 14)) return false;
    all('end', { how: R.mode, free: R.free }); return true;
  },
  guest(){}, words: () => R.mode === 'carry' ? (shutBefore() ? 'IT IS SHUT. WIND IT OPEN' : TASKS.carry) : TASKS.burn, marks: () => mark(0, OUT.home) };
/* the stacks shut one after another, from her room toward the dock; whoever is standing by gives you a hand */
function closing(dt, H){
  R.shutT += dt; const first = Math.max(...H.map(p => p.z)), hands = R.free.length > 0;
  for (const r of ROWS){
    const at = OUT.grace + (r.z - DESK.z) / OUT.pace, i = r.i; if (R.shutT < at || R.asked[i] < 0){ R.to[i] = 0; continue; }
    const g = gapOf(i, CLOCK, O), inside = everybody().some(p => Math.abs(p.z - r.z) < STACK.deep + 1.2 && Math.abs(p.x - g.x) < g.w + 1 && p.y < STACK.h - 1), late = H.some(p => p.z < r.z && r.z - p.z < 26);
    if (R.held[i] > 0) R.held[i] -= dt; else if (late && hands && !R.asked[i]){ R.asked[i] = 1; R.held[i] = OUT.late; all('held', { i }); }
    R.to[i] = inside ? Math.min(CLOCK.k[i], OUT.prop) : R.held[i] > 0 ? OUT.prop : 1;
  }
  const hall = left().length; if (R.chase === 0 && first > -95 && hall < 1){ R.chase = 1; const z = -4; sendMen(FOES.chase[0], [18, z], 3, 5); }
  else if (R.chase === 1 && first > 100){ R.chase = 2; if (!free('kesh')) sendMen(FOES.chase[1], [0, 146], 3, 9); }
}

/* where you come round, if you fall aboard her: in front of the room you had got to, not all the way back on the dock */
const WAKE = [OFFICE.z1 + 7, HALL.z0 + 7, HALL.z1 + 8];
export function wakeAboard(){
  if (!R.on || R.mode === 'over') return null; const z = playerPos().z, out = R.mode !== 'in', L = WAKE.filter(w => out ? w <= z : w >= z).sort((a, b) => Math.abs(a - z) - Math.abs(b - z)); return z > HALL.z1 + 8 && !out || !L.length ? null : [0, L[0], out ? 0 : PI];
}

/* ---------------- told to everyone ---------------- */
const SHUT = () => { sfx(150, 1.4, 'sawtooth', 0.09, 60); SFX.heavy(); };
const HEAR = {
  door({ id }){ R.door[id] = true; if (id === 'chalk'){ SFX.boom(V3(CHALK.x, 1, DOCK.z0), 0.6); G.shake = Math.max(G.shake, 0.4); for (let i = -2; i < 3; i++) puff(V3(CHALK.x + i, 0.3, DOCK.z0 - 3), 0xc8c0b0, 1.8, 0.8); } else SHUT(); },
  open({ t }){ CLOCK.open = t; sfx(80, 3, 'sawtooth', 0.12, 50); showBanner('THEY HAVE STOPPED PUSHING', 'All eight of them, in one line. You can see her door.', 3.4, { kicker: 'THE HALL OF FILES' }); },
  wave({ n }){ R.wave = n; R.darkT = n === 1 ? R.t - 4 : R.darkT; showBanner('THE PURGE', n === 1 ? 'They have been standing there the whole time.' : 'All of the rest of them.', 2.4, { kicker: 'THE READING ROOM' }); },
  dark({ v }){ R.dark = v; if (v){ sfx(300, 1, 'triangle', 0.08, 60); SFX.boom(V3(0, 20, -127), 0.4); } else sfx(200, 0.4, 'triangle', 0.05, 500); },
  held({ i }){ R.held[i] = OUT.late; sfx(110, 0.8, 'sawtooth', 0.1, 170); showBanner('', RUN.held, 2); },
  meet(){ R.talk = 'meet'; meet({ slot: mySlot(), done(){ R.talk = 'choose'; if (host()) theCard((how) => { warEnds(how); all('chosen', { how }); }); } }); },
  chosen({ how }){ R.talk = 'after'; endPlay(how, mySlot(), () => { R.talk = null; begin(how); }); if (!host()) warEnds(how); },
  end({ how, free }){ R.mode = 'over'; lastPicture(how, free); },
};
/* the way out begins */
function begin(k){
  R.mode = k; R.modeT = 0; G.yaw = player.faceYaw = 0; bookShow(false); R.loud = true; if (CLOCK.open == null) CLOCK.open = CLOCK.t; R.fire = OFFICE.z0; if (R.rope) R.rope.visible = false; if (k === 'burn') startFire(R.root); R.door.shutter = true; R.door.hers = true;
  if (host()) WATCH.empty(); if (host()) for (const e of enemies) if (e.zq === QUEST && !e.dead) e.zq = null; R.shutT = 0; R.line = 0;
}
const DO = {
  lift(){ if (!R.door.shutter){ doorTo('shutter'); sendMen(FOES.alarm.foes, [0, 116], FOES.alarm.tier, 7); ship('SOMEBODY HAS LIFTED THE SHUTTER WITH THEIR HANDS. THERE IS A BUTTON.'); } },
  chalk(){ doorTo('chalk'); }, wheel(s, { i }){ if (R.mode === 'carry' && ROWS[i]){ R.asked[i] = -1; R.to[i] = 0; R.sent = 0; } },
  desk(){ if (kind() === 'rdesk' && !R.talk) all('meet'); },
};
on('lpgw', (m) => { if (net.role === 'guest' && R.on && Object.hasOwn(HEAR, m.k)) HEAR[m.k](m); });
on('lpgf', (m) => { if (net.role === 'host' && R.on && Object.hasOwn(DO, m.k)) DO[m.k](m.from, m); });
function tell(dt){ if (net.role !== 'host' || !connected() || (R.sent -= dt) > 0) return; R.sent = R.mode === 'carry' ? 0.3 : 1; send({ t: 'lpg', f: R.free, d: Object.keys(R.door), o: CLOCK.open, m: R.mode, q: R.to, w: R.wave || 0 }); }
on('lpg', (d) => {
  if (net.role !== 'guest' || !R.on) return; if (d.f.join() !== R.free.join()){ R.free = d.f; people(); } for (const k of d.d) R.door[k] = true; CLOCK.open = d.o; R.wave = d.w; d.q.forEach((v, i) => { R.to[i] = v; });
  if ((d.m === 'burn' || d.m === 'carry') && R.mode === 'in' && !R.talk) begin(d.m);   // (somebody who came in late)
});

/* ---------------- once a frame ---------------- */
function wayOut(dt){
  if (R.mode !== 'burn' && R.mode !== 'carry' || R.talk) return; R.modeT += dt; const L = RUN[R.mode === 'burn' ? 'fire' : 'bell'], n = [2, 9, 17];
  if (host() && R.line < L.length && R.modeT > n[R.line]) ship(L[R.line++]);
  if (R.mode === 'carry'){ if ((R.bellT = (R.bellT || 0) - dt) < 0){ R.bellT = 1.9; sfx(660, 1.6, 'sine', 0.05, 640); sfx(1320, 1, 'sine', 0.02, 1300); } return; }
  R.fireK = Math.min(1, (R.fireK || 0) + dt / 5); const last = Math.min(OUT.home + 20, ...everybody().map(p => p.z)); R.fire = Math.max(R.fire, Math.min(R.fire + OUT.fire * dt, last - OUT.near));
  for (const r of ROWS) if (CLOCK.fell[r.i] == null && R.fire > r.z + 1.5) CLOCK.fell[r.i] = CLOCK.t; stepFire(dt, R.fire, R.t); mood();
  const me = playerPos(); if (me.z < R.fire + 5 && !player.ride) me.z = R.fire + 5;
}
function people(){
  for (const m of R.men) if (m.F) m.F.g.removeFromParent(); for (const s of R.asleep || []) if (s.F) s.F.g.removeFromParent(); if (R.droids) R.droids.C.group.removeFromParent(); for (const r of R.rows || []) r.C.group.removeFromParent();
  R.men = R.free.filter(z => GIFTS[z]).map(z => ({ z, at: GIFTS[z].at.slice(), F: null, n: 0, talkT: 0 })); chalked(free('vorran')); if (R.rope) R.rope.removeFromParent(); R.rope = null; if (free('thane')) rope(); crowds();
  R.asleep = free('tessaril') ? POSTS.filter(p => p.soup).flatMap((p, i) => p.at.map(([x, z], j) => ({ x, z, yaw: i * 2 + j * 1.9, t: j, F: null }))) : [];
}
export function startRemainder(key){
  if (R.on && R.mooded){ setMood(null); } R.on = false; R.root = null; R.men = []; R.rows = []; R.droids = null; R.asleep = []; R.rope = null; WATCH.stop(); noOne(); if (key !== KEY) return; startWatch(true, HALLWAY);
  Object.assign(R, { on: true, level: shared.arenaLevel, t: 0, free: freeWorlds(), step: null, mode: 'in', modeT: 0, door: {}, said: {}, sent: 0, talk: null, wave: 0, dark: false, darkK: 0, fireK: 0, fire: -999, mooded: false, loud: false, calling: false, beaten: false, begun: false }); R.to.fill(0); R.held.fill(0); R.asked.fill(0);
  R.root = new THREE.Group(); R.root.name = 'remainder-people'; R.root.userData.noBake = true; shared.arenaGroup.add(R.root); resetClock(); ROWS.forEach(r => { was[r.i].x = gapOf(r.i, CLOCK, O).x; was[r.i].move = false; }); stepRemainder();
  for (const d of ['shutter', 'chalk', 'hers']) poseDoor(d, 0); LIST.length = 0; if (!free('kesh')) LIST.push({ ...DOCK_POST, foes: free('orvane') ? FOES.dock.fewer : FOES.dock.foes, at: FOES.dock.at }); LIST.push(...POSTS); WATCH.start(); people();
}
const loud = () => enemies.some(e => !e.dead && Math.abs(e.group.position.z - 112) < 24 && !(e.patrol && !e.patrol.alert));
/* a squad on the wrong side of a stack finds its own way round */
function squad(dt){
  if (G.coopGuest || player.ride) return; const me = playerPos(); if ((R.squadT = (R.squadT || 0) - dt) > 0) return; R.squadT = 0.5;
  for (const a of allies){ if (a.net || a.state === 'down') continue; const p = a.group.position, off = Math.abs(p.z - me.z) > 9 && ROWS.some(r => (p.z - r.z) * (me.z - r.z) < 0) || Math.hypot(p.x - me.x, p.z - me.z) > 34; a.lostT = off ? (a.lostT || 0) + 0.5 : 0; if (a.lostT < 3 || !player.grounded || me.y > 3) continue;
    for (let k = 0; k < 12; k++){ const c = G.yaw + PI + (k % 2 ? 1 : -1) * ((k >> 1) * 0.45), x = me.x + Math.sin(c) * 2.8, z = me.z + Math.cos(c) * 2.8; if (Math.abs(x) > WIDE - 1 || groundAt(x, z, 1) > 0.3 && z > OFFICE.z1 || segBlockedTall(me.x, me.z, x, z, 1.2) || allies.some(b => b !== a && Math.hypot(b.group.position.x - x, b.group.position.z - z) < 1.1)) continue; p.set(x, groundAt(x, z, me.y + 1), z); a.vel && a.vel.set(0, 0, 0); a.lostT = 0; break; } }
}
export function updateRemainder(dt){
  if (!R.on || shared.arenaLevel !== R.level || !(dt > 0)) return; R.t += dt; CLOCK.t += dt; for (const r of ROWS){ const i = r.i, k = CLOCK.k[i], w = R.to[i]; if (k !== w){ CLOCK.k[i] = w > k ? Math.min(w, k + dt / OUT.shut) : Math.max(w, k - dt / 1.2); if (CLOCK.k[i] === 1 && k < 1){ SFX.land(0.8); SFX.boom(V3(0, 1, r.z), 0.4); G.shake = Math.max(G.shake, clamp(0.8 - Math.abs(playerPos().z - r.z) / 60, 0, 0.6)); } } }
  if (host() && !R.begun && R.t > 0.2 && !questStep(QUEST)){ R.begun = true; beginQuest(QUEST); }
  if (R.mode === 'in' && !R.talk && !G.cutscene && (kind() === 'rguard' || kind() === 'rdesk')) atHerDesk(dt, playerPos().z - DESK.z); rolling(); stepRemainder(); doors(dt); byHand(); storm(dt); wayOut(dt); if (!G.coopGuest) WATCH.update(dt); squad(dt); R.loud = R.mode !== 'in' || loud(); cast(dt); crowd(dt); tell(dt);
}
