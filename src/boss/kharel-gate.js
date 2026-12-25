// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GATE OPENS (Darth Kharel, once, at the last of his bar) — he opens the gate again, to have the whole floor through it with him.
//   THE DRAG    everything on the floor slides toward it: you, the stones, his own Choir. Walk against it, and dash or jump as it
//               draws a breath. Dragged to its mouth, it burns and throws you back out
//   THE CHAINS  three of them hold him to this side. Break them, with whatever you fight with, and each one that goes, it drags him a
//               third of the way in and takes a share of what is left of his bar
//   THE END     the last of them: it has him off his feet, his blade goes into the floor, and he hangs on there on his knees with it
//               open behind him. The last blow is yours (boss/last-blow.js), and it takes him
// Nobody is stuck in it: after `most` s he can't hold it open, he lies open himself, and the fight goes on.
//
// Where: in the gate's own room, the great ring at the end of it; anywhere else he tears one open where there is a clear run of floor.
// Where there is none, his last stand, as before (boss/vexis.js). The numbers are data/kharel-gate.js.
//
// CO-OP: the host's move. Each browser drags its own hero, and tells the host what they do to the chains ('kgh'); everyone sees them go
// ('kg', through hooks.fin).

import * as THREE from 'three';
import { G, shared, player, enemies, bolts } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { GATE as c } from '../data/kharel-gate.js';
import { CLEAR } from '../data/stand-clear.js';
import { scene } from '../engine/renderer.js';
import { players, huntable } from '../player/players.js';
import { playerPos, fwd } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { throwHero } from '../player/thrown.js';
import { fireBolt } from '../enemies/bolts.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { navLineClear, navRoute } from '../enemies/nav.js';
import { spotBlocked, spotInHazard, groundAt } from '../world/collision.js';
import { turnTo, hudSay } from './finale.js';
import { offArmOut, swordArm, handAt, swordHandAt, vanish } from './vexis.js';
import { cutClear } from './stand-clear.js';
import { killCam, stageCam, stagedOn, killCamKind, lensSees } from '../engine/killcam.js';
import { tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { floater, screenFlash } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { gust } from '../fx/wind.js';
import { storyBeat } from '../game/story.js';
import { hooks } from '../net/run.js';
import { net as link, on, send } from '../net/session.js';
import { S } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';

const VIOLET = 0xb46bff, PALE = 0xe8d8ff;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const r2 = n => Math.round(n * 100) / 100;

/* the gate he has open, on this screen, or null
     e: him (or the puppet of him) · host: this screen runs him · at: 'gone' | 'wind' | 'pull' | 'taken' | 'spent' | 'hung' (he is on his knees
     before it, beaten) · age: s of that · x, z: where he stood as it began · gx, gz, gy, r: the middle of its mouth, and how wide · ux, uz: the
     way to it · dist: m from him to it · chains: [{ x, z, y, hp (0..1), gone, whip: s since it went }] · k: how far open it is (drawn)
     breath: 0..1 of the breath it is drawing · next: s to the next, told: its warning has shown · done: he went down in it */
let T = null;

/* ---------------- WHERE ---------------- */
const inBounds = (x, z, m) => Math.abs(x) < shared.arenaHalf - m && Math.abs(z) < (shared.arenaHalfZ || shared.arenaHalf) - m;
const openAt = (x, z, y, m) => inBounds(x, z, 1 + m) && !spotBlocked(x, z, m, true) && !spotInHazard(x, z, m) && Math.abs(groundAt(x, z, y + 0.6) - y) < 0.4;
// a chain is let into the floor somewhere you can get to
function anchors(x, z, ux, uz, y, from){
  const a0 = Math.atan2(-ux, -uz), out = [];
  for (const round of c.round) for (const give of c.give){
    let got = null;
    for (const r of c.out){
      const a = a0 + round + give, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      if (openAt(px, pz, y, 0.8) && (navLineClear(from.x, from.z, px, pz, 0, 0.6) || navRoute(from.x, from.z, px, pz, 0))){ got = { x: px, z: pz }; break; }
    }
    if (got){ out.push(got); break; }
  }
  return out.length === c.round.length ? out : null;
}
function floorFor(e, from){
  const R = c.room;
  if (shared.gateWards && shared.gateWards.length){   // the gate's own room: the ring at the end of it
    const y = groundAt(R.him[0], R.him[1], 2), at = anchors(R.him[0], R.him[1], 0, -1, 0, from);
    if (at) return { x: R.him[0], z: R.him[1], y, gx: R.x, gz: R.z, gy: R.y, r: R.r, room: 1, at };
  }
  const q = e.group.position, V = c.tear, y = groundAt(q.x, q.z, q.y + 1), away = Math.atan2(q.x - from.x, q.z - from.z);
  for (let ring = 0; ring <= V.reach; ring += 3.5) for (let k = 0; k < (ring ? 8 : 1); k++){
    const x = q.x + Math.sin(k * Math.PI / 4) * ring, z = q.z + Math.cos(k * Math.PI / 4) * ring;
    if (!openAt(x, z, y, 1)) continue;
    for (const run of V.run) for (let i = 0; i < 16; i++){
      const a = away + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8), ux = Math.sin(a), uz = Math.cos(a);
      let ok = inBounds(x + ux * run, z + uz * run, 0.4);
      for (let d = 1; d <= run && ok; d += 1) ok = openAt(x + ux * d, z + uz * d, y, d > run - 1 ? 0.3 : V.lane);
      const at = ok && anchors(x, z, ux, uz, y, from);
      if (at) return { x, z, y, gx: x + ux * run, gz: z + uz * run, gy: y + V.y, r: V.r, room: 0, at };
    }
  }
  return null;
}
let found = null;   // (kept for the instant it is asked: he asks whether there is floor for it, then starts it)

/* ---------------- HIS SIDE (the host, or a solo fight) ---------------- */
const net = (e, s, extra) => { if (hooks.fin) hooks.fin({ k: 'kg', n: e.nid, s, ...extra }); };
export const openGate = {
  id: 'openGate', once: true, alone: true,   // (alone: nobody else is sent in while it runs, game/mission.js)
  // (he never reaches for it himself: it is what the blow that takes him to its share of his bar brings on, boss/finale.js lastMoves)
  can: () => false,
  able: (e, C) => { found = { t: G.gt, L: floorFor(e, C.hero.pos) }; return !!found.L; },
  start(e, C, M){
    const L = found && found.t === G.gt ? found.L : floorFor(e, C.hero.pos); found = null;
    if (!L){ M.none = true; return; }
    e.hyper = true; M.hp = e.hp; M.shot = c.shot.first; M.n = 0;
    vanish(e, true);
    const m = { x: r2(L.x), z: r2(L.z), y: r2(L.y), gx: r2(L.gx), gz: r2(L.gz), gy: r2(L.gy), r: L.r, m: L.room, c: L.at.map(p => [r2(p.x), r2(p.z)]) };
    begin(e, m, true); net(e, 'on', m);
    sweepFoes(e);
  },
  update(e, C, M, dt){
    if (M.none || !T || T.e !== e) return true;
    const g = e.group, t = T.age;
    if (T.at === 'gone'){ if (t > c.smoke){ g.position.set(T.x, T.y, T.z); g.rotation.y = Math.atan2(-T.ux, -T.uz); vanish(e, false); appear(); net(e, 'up'); } return false; }
    if (T.at !== 'spent') stand(g, dt);
    if (T.at === 'wind'){
      turnTo(e, { tx: -T.ux, tz: -T.uz }, dt, 9); e.hpFloor = Math.min(M.hp, e.hp);
      if (t >= c.wind){ stage('pull'); net(e, 'pull'); }
      return false;
    }
    if (T.at === 'pull'){
      const left = T.chains.filter(q => !q.gone).length;
      e.hpFloor = share(M, left);
      turnTo(e, C, dt, 3);
      if (players.every(p => !p.here || p.down)) return true;   // (nobody left standing in it)
      if (!left){ e.hp = Math.min(e.hp, share(M, 0)); taken(); net(e, 'taken'); return false; }
      if (t > c.most){ spent(); net(e, 'spent'); return false; }
      e.hp = Math.min(e.hp, share(M, left));
      shoot(e, C, M, dt);
      if ((T.tick = (T.tick || 0) - dt) <= 0){ T.tick = 0.2; net(e, 'k', { h: T.chains.map(q => q.gone ? 0 : r2(q.hp)), m: T.word }); }
      return false;
    }
    if (T.at === 'taken'){
      e.hpFloor = 2; e.hp = Math.max(2, Math.min(e.hp, share(M, 0) * (1 - ss(0.2, c.taken, t))));
      if (t < c.taken) return false;
      e.hp = 1; T.done = true; net(e, 'done'); return true;   // (and he is on his knees: boss/finale.js DEFEAT)
    }
    M.open = true;
    return t > c.spent;
  },
  end(e){
    e.kneel = 0; e.legMode = null;
    if (!T || T.e !== e) return;
    e.hpFloor = 1;
    if (T.done){ hang(); return; }
    net(e, 'off'); gateDrop();
  },
};
const share = (M, left) => Math.max(2, Math.ceil(M.hp * (left + 1) / (c.round.length + 2)));
// how far he has been dragged by now: a third of the way for each chain that has gone
const along = () => (T.dist - c.stand) * T.chains.filter(q => q.gone).length / T.chains.length;
function stand(g, dt){
  const want = along(); T.s += clamp(want - T.s, 0, (T.dist - c.stand) / T.chains.length / c.slide * dt);
  g.position.x = T.x + T.ux * T.s; g.position.z = T.z + T.uz * T.s;
}
// what a blow on him is worth while it runs (his look's damage)
export const gateArmour = (dmg) => !T || !T.host || T.at === 'spent' || T.at === 'hung' ? dmg : T.at === 'pull' ? dmg * c.part : null;
// a few bolts from his sword hand, at each hero in turn
const _p = new THREE.Vector3(), _d = new THREE.Vector3();
function shoot(e, C, M, dt){
  const q = c.shot;
  M.shot -= dt;
  if (M.shot < q.tell && !M.told){ M.told = true; tellFx('parry', e.group.position, 2, q.tell); }
  if (M.shot > 0) return;
  const live = players.filter(huntable); if (!live.length) return;
  const h = live[(M.turn || 0) % live.length];
  swordHandAt(e, _p); _d.set(h.pos.x, h.pos.y + 1.2, h.pos.z).sub(_p).normalize();
  fireBolt(_p.clone(), _d, q.speed, q.dmg * e.fin.def.dmg, false, false, e);
  burst(_p, 0xff2a36, 4, 5, 2, 0.6); T.cast = 0.25;
  if (++M.n < q.n) M.shot = q.gap; else { M.n = 0; M.shot = q.every; M.told = false; M.turn = (M.turn || 0) + 1; }
}
// his Choir are the first of it to go: nobody is left on the floor but the two of you, and yours. (In the sandbox you put them there: they stay)
function sweepFoes(e){
  clearShots();
  if (G.sandbox) return;
  G.spawnQueue.length = 0;
  for (const o of enemies) if (o !== e && !o.dead && !o.converted){
    o.dead = true; o.state = 'fade'; o.st = 1; hideIndicators(o); T.swept.push(o);
    burst(V3(o.group.position.x, 1.4, o.group.position.z), VIOLET, 12, 6, 4, 0.8);
  }
}
function clearShots(){ for (let i = bolts.length - 1; i >= 0; i--) if (!bolts[i].friendly){ scene.remove(bolts[i].mesh); bolts.splice(i, 1); } }

/* ---------------- ON EVERY SCREEN ---------------- */
function stage(at){ T.at = at; T.age = 0; }
function begin(e, m, host){
  gateDrop();
  const dx = m.gx - m.x, dz = m.gz - m.z, dist = Math.hypot(dx, dz) || 1;
  T = { e, host, at: 'gone', age: 0, x: m.x, z: m.z, y: m.y, gx: m.gx, gz: m.gz, gy: m.gy, r: m.r, room: !!m.m, ux: dx / dist, uz: dz / dist, dist, s: 0, k: 0, breath: 0,
    next: c.first, told: false, cast: 0, jolt: 0, burnt: 0, done: false, swept: [], word: 0,
    chains: m.c.map(([x, z]) => ({ x, z, y: groundAt(x, z, m.y + 0.7), hp: 1, shown: 1, hit: 0, gone: false, whip: 0 })) };
  MUSIC.bossBeat(c.smoke + c.wind);   // (the score drops out under it)
  hudSay('THE GATE OPENS');
}
function appear(){
  stage('wind');
  const e = T.e;
  S.roar(e.group.position); S.windup(e.group.position, true);
  if (T.host) storyBeat('drag');
  for (const q of T.chains){ spawnGroundShock(V3(q.x, q.y + 0.1, q.z), VIOLET, 2.2, 0.4, 0.8); burst(V3(q.x, q.y + 0.4, q.z), VIOLET, 14, 6, 4, 0.8); }
  cutClear(e, CLEAR.turn, () => stageCam('turn', e, hisShot(e)), 'low');
}
function opens(){
  T.open = true; shared.blasted = blasted;
  const at = V3(T.gx, T.gy, T.gz);
  burst(at, VIOLET, 40, 16, 6, 1.2); spawnGroundShock(V3(T.gx, T.y + 0.1, T.gz), VIOLET, T.r + 3, 0.6, 1);
  S.boom(at, 1.3); hush(0); G.shake = Math.max(G.shake, 0.9);
  screenFlash('radial-gradient(ellipse at center, rgba(180,107,255,.2), transparent 60%)', 0.6, 0.5);
}
/* ONE OF THEM GOES: it whips back, and he goes a third of the way in */
function snap(q){
  if (q.gone) return;
  q.gone = true; q.hp = 0; q.whip = 0; T.jolt = 1;
  const g = T.e.group, n = T.chains.filter(o => o.gone).length;
  burst(V3(q.x, q.y + 1, q.z), PALE, 26, 11, 5, 1); spawnGroundShock(V3(q.x, q.y + 0.1, q.z), PALE, 3.4, 0.4, 0.8);
  floater(V3(q.x, q.y + 2.2, q.z), 'CHAIN BROKEN', '#7bffae', 'key');
  S.clash ? S.clash(V3(q.x, 1, q.z)) : S.slam(V3(q.x, 1, q.z)); S.slam(g.position); S.reward(1);
  if (n < T.chains.length) S.roar(g.position);
  G.shake = Math.max(G.shake, 0.55); G.hitstop = Math.max(G.hitstop, 0.07);
}
/* ALL OF THEM: it has him */
function taken(){
  for (const q of T.chains) snap(q);
  stage('taken'); hudSay('IT HAS HIM');
  clearShots();
  S.stun(T.e.group.position);
  G.slowmo = Math.min(G.slowmo, 0.6); G.slowmoT = Math.max(G.slowmoT, 0.4);
  player.camKickT = null;   // (a bolt that found you as the last one went doesn't cost you the sight of it: engine/killcam.js)
  cutClear(T.e, CLEAR.turn, () => stageCam('torn', T.e, endShot(T.e)), 'low');
}
// ...or not in time: he can't hold it open any longer
function spent(){
  const e = T.e, p = e.group.position;
  stage('spent'); hudSay(null);
  if (T.host){ e.hyper = false; e.openUntil = G.gt + c.spent; }
  floater(V3(p.x, p.y + 3.4, p.z), 'SPENT', '#ffe27a'); S.stun(p); S.boom(V3(T.gx, T.gy, T.gz), 0.7);
}
// he is on his knees at the mouth of it, and it stays open behind him until the end of him
function hang(){ stage('hung'); T.done = true; T.e.upperMode = null; if (!T.host) T.e.legMode = null; }
export function gateDrop(){
  if (T){ if (!T.host && T.at !== 'hung'){ T.e.legMode = null; T.e.upperMode = null; T.e.kneel = 0; } T.e.group.rotation.x = 0; if (T.at !== 'hung') hudSay(null); }
  T = null; shared.blasted = null; dropArt();
}

/* a frame of it, on every screen (boss/kharel-finale.js) */
export function gateFrame(e, dt){
  if (!T || T.e !== e) return;
  T.age += dt; T.jolt = Math.max(0, T.jolt - dt * 2); T.cast = Math.max(0, T.cast - dt);
  const g = e.group;
  for (const o of T.swept){ const p = o.group.position, dx = T.gx - p.x, dz = T.gz - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(d, 16 * dt); p.x += dx / d * v; p.z += dz / d * v; }
  if (T.at === 'gone') return;
  if (!T.host && T.at !== 'hung'){ e.upperMode = 'off'; e.legMode = 'off'; if (T.at === 'wind' && T.age > c.wind) stage('pull'); }
  if (T.at === 'wind' && !T.open && T.age >= c.open) opens();
  if (T.at !== 'hung') pose(e, dt);
  const want = T.at === 'wind' ? 0.12 * ss(0.3, c.open, T.age) + (T.open ? 0.88 * ss(c.open, c.open + 0.35, T.age) : 0) : T.at === 'spent' ? 1 - ss(0, 0.5, T.age) : 1;
  T.k = T.shut ? Math.max(0, T.k - dt * 2.2) : want;
  // the breath it draws
  if (T.at === 'pull'){
    T.next -= dt;
    if (T.next < c.tell && !T.told){ T.told = true; tellFx('dodge', playerPos(), 1.8, c.tell); S.windup(V3(T.gx, 2, T.gz), true); }
    if (T.next < -c.dur){ T.next = rand(...c.gust); T.told = false; }
    T.breath = T.next < 0 ? Math.sin(Math.min(1, -T.next / c.dur) * Math.PI) : 0;
    drag(dt); strikes(dt);
    const left = T.chains.filter(q => !q.gone).length;
    if (left !== T.said){ T.said = left; hudSay('BREAK HIS CHAINS · ' + left + ' LEFT'); }
  } else T.breath = 0;
  draw(e, g, dt);
}
// his body: a hand up to it as it opens; braced against his own chains, casting; off his feet and clawing at the floor; spent, on a knee
function pose(e, dt){
  const g = e.group, t = T.age, j = T.jolt;
  if (T.at === 'wind'){ const k = ss(0, 0.8, t); offArmOut(e, 0.35 * k, 1.5 * k, dt, 9); swordArm(e, 0.35 * k, dt); g.rotation.x = -0.14 * k; }
  else if (T.at === 'pull'){
    const cast = T.cast > 0 ? 1 : 0;
    offArmOut(e, 0.45, 1.2 - 0.6 * j, dt, 10); swordArm(e, cast ? -1.5 : 0.2 + 0.6 * j, dt, cast ? 22 : 8);
    g.rotation.x = 0.2 + 0.3 * j + 0.03 * Math.sin(G.gt * 11) + 0.1 * T.breath; e.kneel = 0.18 + 0.3 * j; e.legMode = 'off';   // (leaning into it: it has him by the back)
  } else if (T.at === 'taken'){
    const k = ss(0, 0.3, t), down = ss(0.5, c.taken * 0.8, t);
    e.legMode = 'off'; e.kneel = 0.4 * k + 0.6 * down; e.kneelOne = e.kneel * ss(0.35, 0.6, t); g.rotation.x = 0.55 * k * (1 - down) + 0.15 * down;
    swordArm(e, -0.9 * k + 0.7 * down, dt, 12); offArmOut(e, 0.9 * k * (1 - 0.6 * down), 0.3 * (1 - down), dt, 10);
    if (Math.random() < dt * 40 * (1 - down)) burst(V3(g.position.x, g.position.y + 0.15, g.position.z), 0xffb070, 3, 6, 2, 0.6);   // (the blade in the floor)
  } else if (T.at === 'spent'){ e.kneel = 0.7 * ss(0, 0.4, t) * (1 - ss(c.spent - 0.5, c.spent, t)); e.legMode = 'off'; g.rotation.x = 0.3 * e.kneel; swordArm(e, 0.5, dt); offArmOut(e, 0.1, 0, dt); }
}

/* ---------------- THE DRAG (this screen's own hero) ---------------- */
function drag(dt){
  const pp = playerPos();
  if (player.downed || !player.group || G.mode !== 'play' || stagedOn() || player.thrown) return;
  const dx = T.gx - pp.x, dz = T.gz - pp.z, d = Math.hypot(dx, dz) || 1, grace = ss(0, 0.8, T.age);
  if (!(player.dashT > 0)){
    const v = (c.drag * (1 + (c.near - 1) * clamp(1 - d / 20, 0, 1)) + c.pull * T.breath * (player.grounded ? 1 : 0.35)) * grace * dt;
    pp.x += dx / d * v; pp.z += dz / d * v;
    if (Math.random() < dt * (10 + 30 * T.breath)) burst(V3(pp.x + rand(-0.3, 0.3), pp.y + 0.08, pp.z + rand(-0.3, 0.3)), 0x9a9288, 1, 2, 0.8, 0.8);
  }
  G.shake = Math.max(G.shake, 0.05 + 0.22 * T.breath);
  if ((T.wind = (T.wind || 0) - dt) <= 0){ T.wind = 0.3; gust(V3(pp.x, 1.2, pp.z), 8, 9 + 9 * T.breath, 0.45, { x: dx / d, y: 0.05, z: dz / d }); }
  // its mouth: it burns, and throws you back out
  T.burnt = Math.max(0, T.burnt - dt);
  if (d < c.mouth.r && T.burnt <= 0){
    T.burnt = 1.2;
    hurtPlayer(c.mouth.dmg, V3(T.gx, pp.y, T.gz), false, false, false, { by: T.e, blast: true, unblockable: true });
    burst(V3(pp.x, pp.y + 1.2, pp.z), VIOLET, 24, 10, 4, 0.9); S.zap(pp);
    throwHero(-T.ux, -T.uz, c.mouth.throw);
  }
}

/* ---------------- THE CHAINS, STRUCK (this screen's own hero) ----------------
   They aren't foes, so nothing that looks for one finds them: what this hero throws at them is looked for here. */
const swinging = () => player.atkT > 0 || player.meleeT > 0 || player.palmT > 0 || player.darkT > 0 || player.stabT > 0 || player.kickT > 0;
let lastSwing = 0;
function strikes(dt){
  T.word = Math.max(0, (T.word || 0) - c.pace * dt);   // (how much of it was dealt in the last second or so: `pace` caps it)
  if (player.downed || G.mode !== 'play') return;
  const pp = playerPos(), now = swinging() ? Math.max(player.atkT || 0, player.meleeT || 0, player.palmT || 0, player.darkT || 0, player.stabT || 0, player.kickT || 0) : 0;
  const fresh = now > lastSwing + 0.05; lastSwing = now;   // (a new one: its clock has gone back up)
  if (fresh) T.swing = 0.14;                                // (and it lands a moment into it)
  const lands = T.swing > 0 && (T.swing -= dt) <= 0, f = fwd();
  T.chains.forEach((q, i) => {
    if (q.gone) return;
    const dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz) || 1;
    if (lands && d < (player.stabT > 0 ? c.spear : c.reach) && (d < 1.4 || (dx * f.x + dz * f.z) / d > 0.2) && Math.abs(pp.y - q.y) < 2.2) deal(i, c.swing);
    for (const s of [shared.saberProj, shared.offProj, shared.darkProj]) if (s && flat(s.mesh.position, q) < 1.5 && G.gt > (q.thrown || 0)){ q.thrown = G.gt + 0.45; deal(i, c.swing); }
  });
  for (const b of bolts) if (b.friendly && !b.ghost && !b.chained){
    const p = b.mesh.position, m = b.speed * dt;
    for (let i = 0; i < T.chains.length && !b.chained; i++){
      const q = T.chains[i]; if (q.gone) continue;
      // how near it its step this frame came
      const k = clamp((p.x - q.x) * b.dir.x + (p.z - q.z) * b.dir.z, 0, m), bx = p.x - b.dir.x * k, bz = p.z - b.dir.z * k, by = p.y - b.dir.y * k - q.y;
      if (Math.hypot(bx - q.x, bz - q.z) < c.near2 && by > -0.3 && by < 2.8){ b.chained = true; b.life = 0; deal(i, clamp(b.dmg * c.bolt, ...c.shot1)); }
    }
  }
}
function deal(i, n){
  n = Math.min(n, Math.max(0, c.pace * 1.2 - T.word)); if (n <= 0) return;
  T.word += n;
  sparks(T.chains[i]);
  if (T.host) worn(i, n); else send({ t: 'kgh', i, d: r2(n) });
}
function sparks(q){ q.hit = 1; burst(V3(q.x, q.y + rand(0.6, 1.5), q.z), 0xffe0a0, 9, 8, 3, 0.6); S.deflect(V3(q.x, 1, q.z)); }
function worn(i, n){
  const q = T && T.chains[i]; if (!q || q.gone || T.at !== 'pull') return;
  q.hp = Math.max(0, q.hp - n / c.hp);
  if (q.hp <= 0){ snap(q); net(T.e, 'k', { h: T.chains.map(o => o.gone ? 0 : r2(o.hp)) }); }
}
on('kgh', (m) => { if (T && T.host && link.role === 'host' && m.i >= 0 && m.i < T.chains.length && m.d > 0) worn(m.i | 0, Math.min(+m.d, c.shot1[1])); });
// a blast by one of them (player/trooper/abilities.js, player/mando/gadgets.js)
function blasted(p, r){ if (T && T.at === 'pull') T.chains.forEach((q, i) => { if (!q.gone && flat(p, q) < r){ T.word = 0; deal(i, c.push); } }); }
// a Force Push at one of them (boss/finale.js finalePush)
export function gatePush(f){
  if (!T || T.at !== 'pull') return false;
  const pp = playerPos(); let hit = -1, near = 9;
  T.chains.forEach((q, i) => { const dx = q.x - pp.x, dz = q.z - pp.z, d = Math.hypot(dx, dz) || 1; if (!q.gone && d < near && (dx * f.x + dz * f.z) / d > 0.75){ near = d; hit = i; } });
  if (hit < 0) return false;
  T.word = 0; deal(hit, c.push);
  return true;
}

/* ---------------- THE LOOK OF IT ----------------
   the gate's mouth (a turning spiral of light with the dark in the middle of it), what flies into it, and the chains */
const art = { group: null };
function spiral(){
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const x = cv.getContext('2d'); x.translate(n / 2, n / 2); x.lineCap = 'round';
  for (let arm = 0; arm < 7; arm++) for (let i = 0; i < 46; i++){
    const k = i / 46, r = n * (0.1 + 0.37 * k), a = arm / 7 * Math.PI * 2 + k * 2.6;
    x.strokeStyle = arm % 3 ? `rgba(180,107,255,${0.15 + 0.75 * k})` : `rgba(236,220,255,${0.1 + 0.85 * k})`; x.lineWidth = 2 + 7 * k;
    x.beginPath(); x.arc(0, 0, r, a, a + 0.12); x.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const LINKS = 26, STONES = 34, STREAKS = 40;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
const glowMat = (color, opacity, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
function makeArt(){
  const g = art.group = new THREE.Group(), r = T.r;
  art.gate = new THREE.Group(); art.gate.position.set(T.gx, T.gy, T.gz); art.gate.rotation.y = Math.atan2(-T.ux, -T.uz);
  art.dark = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x07030f, transparent: true, opacity: 0.94, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  const map = spiral();
  art.turn = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), glowMat(0xffffff, i ? 0.5 : 0.95, { map, blending: THREE.AdditiveBlending })); m.position.z = 0.08 + i * 0.1; m.scale.setScalar(i ? 0.72 : 1); return m; });
  art.rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), glowMat(PALE, 1));
  art.rim.position.z = 0.1; art.dark.renderOrder = 2; art.turn.forEach((m, i) => { m.renderOrder = 3 + i; }); art.rim.renderOrder = 5;
  art.gate.add(art.dark, ...art.turn, art.rim); art.rim.visible = !T.room;
  // the light it throws along the floor, to him and past him
  art.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), glowMat(VIOLET, 0.16, { blending: THREE.AdditiveBlending }));
  art.floor.position.set(T.gx - T.ux * r * 0.8, T.y + 0.05, T.gz - T.uz * r * 0.8); art.floor.scale.setScalar(r * 1.3);
  // the links, and the three spikes that hold them
  art.links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.2, 0.06, 5, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), LINKS * T.chains.length);
  art.links.frustumCulled = false; art.links.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  art.pins = T.chains.map(q => {
    const p = new THREE.Group(), away = Math.atan2(q.x - T.x, q.z - T.z);
    const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x4a4658, roughness: 0.5, metalness: 0.5 }));
    spike.position.y = 0.75; spike.rotation.set(0.32, 0, 0);
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 6, 14), new THREE.MeshBasicMaterial({ color: VIOLET, toneMapped: false })); head.position.set(0, 1.55, 0.22);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.12, 40).rotateX(-Math.PI / 2), glowMat(VIOLET, 0.9)); ring.position.y = 0.06;
    const left = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), glowMat(VIOLET, 0.35)); left.position.y = 0.05;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 11, 8, 1, true), glowMat(VIOLET, 0.16, { blending: THREE.AdditiveBlending })); shaft.position.y = 7.2;
    p.add(spike, head, ring, left, shaft); p.position.set(q.x, q.y, q.z); p.rotation.y = away; p.userData = { head, left, shaft, ring };
    return p;
  });
  // stones off the floor, tumbling into it, and streaks of light over it
  art.stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: 0x6c6878, roughness: 0.95 }), STONES);
  art.streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 1), glowMat(0xc9a2ff, 0.55, { blending: THREE.AdditiveBlending }), STREAKS);
  for (const m of [art.stones, art.streaks]){ m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  art.bits = [...Array(STONES + STREAKS)].map((_, i) => fresh({ stone: i < STONES }, true));
  g.add(art.gate, art.floor, art.links, ...art.pins, art.stones, art.streaks);
  scene.add(g);
}
function fresh(b, any){
  const a = Math.atan2(-T.ux, -T.uz) + rand(-1.25, 1.25), r = any ? rand(3, 24) : rand(13, 24);
  b.x = T.gx + Math.sin(a) * r; b.z = T.gz + Math.cos(a) * r; b.y = b.stone ? rand(0.1, 0.4) : rand(0.3, 4); b.v = rand(3, 6) * (b.stone ? 0.6 : 1.7); b.s = b.stone ? rand(0.4, 1.25) : rand(0.7, 2.4); b.spin = rand(-5, 5); b.a = rand(0, 6);
  return b;
}
function dropArt(){
  if (!art.group) return;
  scene.remove(art.group);
  art.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material){ if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); });
  art.group = null;
}
const LIT = new THREE.Color(0xc58cff), HIT = new THREE.Color(0xffffff), DULL = new THREE.Color(0x6a5a86), _c = new THREE.Color();
function draw(e, g, dt){
  if (!art.group) makeArt();
  const k = T.k, live = k > 0.02, B = T.breath;
  art.gate.visible = art.floor.visible = live;
  if (live){
    const w = T.r * (0.25 + 0.75 * k) * (1 + 0.015 * Math.sin(G.gt * 6) + 0.05 * B);
    art.gate.scale.set(w, w, 1);
    art.turn[0].rotation.z -= dt * (1.1 + 2.6 * B); art.turn[1].rotation.z -= dt * (2.1 + 3.6 * B);
    art.turn[0].material.opacity = 0.95 * k; art.turn[1].material.opacity = (0.5 + 0.4 * B) * k; art.dark.material.opacity = 0.94 * k; art.rim.material.opacity = k;
    art.floor.material.opacity = (0.05 + 0.05 * B) * k;
  }
  // what flies into it
  const sp = T.at === 'pull' || T.at === 'taken' ? 1 + 1.6 * B : T.at === 'hung' ? 0.6 : T.open ? 0.8 : 0;
  art.bits.forEach((b, i) => {
    const dx = T.gx - b.x, dy = T.gy * 0.8 - b.y, dz = T.gz - b.z, d = Math.hypot(dx, dz) || 1, v = b.v * sp * (1 + 6 / (d + 1.5)) * dt;
    b.x += dx / d * v; b.z += dz / d * v; if (d < 9) b.y += dy / d * v; b.a += b.spin * dt * sp;
    if (d < 0.8) fresh(b);
    const s = b.s * k * clamp(d / 2, 0, 1);
    _a.set(b.x, T.y + b.y, b.z);
    if (b.stone){ _q.setFromAxisAngle(_b.set(0.5, 0.7, 0.5), b.a); _m.compose(_a, _q, _s.setScalar(s)); art.stones.setMatrixAt(i, _m); }
    else { _q.setFromUnitVectors(Z, _b.set(dx, d < 9 ? dy : 0, dz).normalize()); _m.compose(_a, _q, _s.set(1, 1, Math.max(0.001, s * (0.6 + sp * 0.6)))); art.streaks.setMatrixAt(i - STONES, _m); }
  });
  art.stones.instanceMatrix.needsUpdate = art.streaks.instanceMatrix.needsUpdate = true;
  // the chains: from his back and his sides to the spikes, shaking as they take the strain
  const up = T.at === 'wind' ? ss(0.1, 0.6, T.age) : T.at === 'spent' ? 1 - ss(0.2, 0.7, T.age) : 1, sc = g.scale.y;
  T.chains.forEach((q, ci) => {
    const pin = art.pins[ci], u = pin.userData;
    q.hit = Math.max(0, q.hit - dt * 5); q.shown += (q.hp - q.shown) * Math.min(1, dt * 12); if (q.gone) q.whip += dt;
    const fade = q.gone ? 1 - ss(0.1, 0.6, q.whip) : up;
    pin.visible = fade > 0.02 && T.at !== 'hung'; pin.scale.y = Math.max(0.01, fade);
    u.head.material.color.copy(LIT).lerp(HIT, q.hit); u.left.scale.setScalar(Math.max(0.001, q.shown)); u.shaft.material.opacity = 0.13 + 0.05 * Math.sin(G.gt * 5 + ci) + 0.3 * q.hit;
    // (broken, its free end flies back to him)
    const wh = q.gone ? ss(0, 0.45, q.whip) : 0;
    _a.set(q.x, q.y + 1.5 * fade, q.z); _b.set(g.position.x, g.position.y + 1.25 * sc, g.position.z);
    const len = _a.distanceTo(_b), used = q.gone && wh >= 1 || T.at === 'hung' ? 0 : LINKS;
    _d.subVectors(_b, _a).normalize(); _q2.setFromUnitVectors(Z, _d);
    for (let i = 0; i < LINKS; i++){
      const f = (i + 0.5) / LINKS, ff = wh + (1 - wh) * f, on = i < used && f < up + 0.02;
      const sway = Math.sin(f * Math.PI) * ((0.05 + 0.09 * B + 0.25 * q.hit) * Math.sin(G.gt * 31 + i * 1.7 + ci) + (q.gone ? 1.6 * wh * Math.sin(f * 7 + q.whip * 18) : 0));
      _p.lerpVectors(_a, _b, ff); _p.y += sway - Math.sin(f * Math.PI) * (T.at === 'wind' ? 0.5 * (1 - up) : 0.06);
      _q.setFromAxisAngle(Z, i % 2 ? Math.PI / 2 : 0).premultiply(_q2);
      _q.multiply(TURN);
      _m.compose(_p, _q, _s.set(1, on ? Math.max(1, len * (1 - wh) / LINKS / 0.34) : 0, 1).multiplyScalar(on ? 1 : 0)); art.links.setMatrixAt(ci * LINKS + i, _m);
      art.links.setColorAt(ci * LINKS + i, _c.copy(DULL).lerp(LIT, 0.55 + 0.45 * Math.sin(G.gt * 8 - f * 9)).lerp(HIT, q.hit * 0.8));
    }
  });
  art.links.instanceMatrix.needsUpdate = true; if (art.links.instanceColor) art.links.instanceColor.needsUpdate = true;
  if (T.open && T.at !== 'hung') e.group.visible = true;
}
const TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);   // (a link's long way along the chain)

/* ---------------- STRUCK DOWN: IT TAKES HIM ----------------
   his look's defeatPose, every frame he is on his knees: once the blow has landed it has him up off the floor and in, and it shuts */
export function gateTakes(e, L){
  if (!T || T.e !== e || T.at !== 'hung') return;
  if (L.stage !== 'fell') return;
  const k = ss(c.takes.at, c.takes.at + c.takes.over, L.t), W = L.fall;
  if (!T.has && L.t > c.takes.at){ T.has = true; S.boom(e.group.position, 1); hush(0); G.shake = Math.max(G.shake, 0.5); }
  if (T.host && W && k > 0){
    if (!T.from) T.from = { x: W.px, z: W.pz };
    W.px = T.from.x + (T.gx - T.from.x) * k * k; W.pz = T.from.z + (T.gz - T.from.z) * k * k;
  }
  if (k >= 1 && !T.shut){
    T.shut = true;
    burst(V3(T.gx, T.y + 1.6, T.gz), PALE, 36, 13, 6, 1.1); spawnGroundShock(V3(T.gx, T.y + 0.1, T.gz), VIOLET, 6, 0.6, 0.9); S.slam(V3(T.gx, 1, T.gz));
  }
  if (T.shut) e.group.visible = false;
}

/* ---------------- THE SHOTS ---------------- */
const _l = new THREE.Vector3();
// low, before him, his hand up and the gate coming open over his head
function hisShot(e){
  const V = c.view, x = T.x, z = T.z, y = T.y, top = 1.7 * e.group.scale.y, a0 = Math.atan2(-T.ux, -T.uz), tall = T.room ? 0.5 : 0;
  let best = null;
  for (const o of [0.45, -0.45, 0.7, -0.7, 0.2, -0.2, 1]) for (const b of V.back) for (const s of V.side) if (!best){
    const a = a0 + o, ux = Math.sin(a), uz = Math.cos(a);
    _l.set(x + ux * b + uz * s, V.up + 0.2, z + uz * b - ux * s);
    if (players.some(p => p.here && Math.hypot(p.pos.x - _l.x, p.pos.z - _l.z) < 1.2)) continue;
    if (lensSees(_l, x, y + top, z) && lensSees(_l, x, y + top + 1.2, z)) best = { ux, uz, b, s };
  }
  return (k, a, KC) => {
    if (!best || !T || T.at === 'taken') return false;
    const b = best.b - V.in * ss(0, 1, k);
    KC.lens.set(x + best.ux * b + best.uz * best.s, V.up + 0.2, z + best.uz * b - best.ux * best.s);
    KC.look.set(x, y + V.look[0] + (V.look[1] + tall - V.look[0]) * ss(0.1, 0.7, k), z); KC.fov = V.fov;
    return true;
  };
}
// a hero between the lens and what it looks at, or close up at the edge of it
function inPicture(p, l, x, z){
  const d = flat(p, l), to = Math.hypot(x - l.x, z - l.z);
  return d < 1.4 || (d < to + 1 && ((p.x - l.x) * (x - l.x) + (p.z - l.z) * (z - l.z)) / (d * to) > 0.68);
}
// side-on to the way he goes, the gate at one edge of the picture and him coming to it, on through his fall
function endShot(e){
  const V = c.end, m = T.dist - c.stand * 1.4, mx = T.x + T.ux * m, mz = T.z + T.uz * m, y = T.y, pp = player.group.position;
  const theirs = (pp.x - T.x) * T.uz - (pp.z - T.z) * T.ux >= 0 ? 1 : -1;   // (from the side the hero is on: he has his face to them)
  let best = null;
  for (const lean of [0.35, 0, 0.7]) for (const off of V.off) for (const s of [theirs, -theirs]) if (!best){
    const sx = T.uz * s, sz = -T.ux * s;
    _l.set(mx + sx * off * Math.cos(lean) - T.ux * off * Math.sin(lean), y + V.up, mz + sz * off * Math.cos(lean) - T.uz * off * Math.sin(lean));
    if (inBounds(_l.x, _l.z, 0.5) && !players.some(p => p.here && inPicture(p.pos, _l, mx, mz)) && lensSees(_l, mx, y + 1.6, mz) && lensSees(_l, T.gx - T.ux, y + 2, T.gz - T.uz)) best = _l.clone();
  }
  return (k, a, KC) => {
    if (!best || !(T ? T.at === 'taken' || T.at === 'hung' : false)) return false;
    const q = e.group.position;
    KC.lens.copy(best);
    KC.look.set(q.x * 0.6 + mx * 0.4 + T.ux * 0.8, y + V.look - 0.4 * (e.kneel || 0) * ss(0.5, 1, k), q.z * 0.6 + mz * 0.4 + T.uz * 0.8); KC.fov = V.fov;
    return true;
  };
}
// is the shot of it still up as he goes down? Then he goes down in it (his look's `fall`: boss/finale.js)
export const itsFall = () => stagedOn() && killCamKind() === 'torn';

/* ---------------- CO-OP: a partner's screen (boss/finale.js finaleNet) ---------------- */
export function gateNet(m, e){
  if (m.k !== 'kg' || !e) return;
  if (m.s === 'on'){ begin(e, m, false); return; }
  if (!T || T.e !== e) return;
  if (m.s === 'up') appear();
  else if (m.s === 'pull'){ if (T.at !== 'pull') stage('pull'); }
  else if (m.s === 'k') heard(m.h);
  else if (m.s === 'taken') taken();
  else if (m.s === 'spent') spent();
  else if (m.s === 'done') hang();
  else if (m.s === 'off') gateDrop();
}
function heard(h){ (h || []).forEach((v, i) => { const q = T.chains[i]; if (!q || q.gone) return; if (v <= 0) snap(q); else { if (v < q.hp - 0.01 && q.hit < 0.2) q.hit = 0.6; q.hp = v; } }); }
// ...and for one who comes in in the middle of it, or takes the fight over (his look's state and arrive)
export const gateState = () => T && T.at !== 'gone' && T.at !== 'spent' ? { at: T.at, x: r2(T.x), z: r2(T.z), y: r2(T.y), gx: r2(T.gx), gz: r2(T.gz), gy: r2(T.gy), r: T.r, m: T.room ? 1 : 0, c: T.chains.map(q => [r2(q.x), r2(q.z)]), h: T.chains.map(q => q.gone ? 0 : r2(q.hp)) } : null;
export function gateArrive(st, e){
  if (!st || !st.c || !e.net) return;   // (whoever takes the fight over has him make it again: boss/finale.js floorOf)
  begin(e, st, false); T.open = true; T.k = 1; stage(st.at === 'wind' ? 'pull' : st.at);
  st.h.forEach((v, i) => { const q = T.chains[i]; q.hp = q.shown = v; if (v <= 0){ q.gone = true; q.whip = 9; } });
}
// (he is on a knee already as the last blow takes hold of him: he goes on from there, boss/last-blow.js)
export function gateBeaten(e){ if (T && T.e === e && T.at === 'hung' && shared.lastBlow){ shared.lastBlow.age = 0.5; e.kneel = 1; e.kneelOne = 0.6; e.legMode = 'off'; } }
// tests and the scripted heroes (tools/): how it stands
export const gateInfo = () => T && { at: T.at, t: T.age, open: !!T.open, x: T.x, z: T.z, gx: T.gx, gz: T.gz, ux: T.ux, uz: T.uz, dist: T.dist, s: T.s, breath: T.breath, next: T.next, has: !!T.has, shut: !!T.shut, room: T.room,
  chains: T.chains.map(q => ({ x: q.x, z: q.z, hp: q.hp, gone: q.gone })) };
gateInfo.now = () => T;   // (the thing itself: tools/smoke/coop-kharel.mjs holds it up)
