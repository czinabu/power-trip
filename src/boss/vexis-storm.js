// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS LAST STORM (Darth Vexis, once, at the last of his bar) — he puts his blade away and pours it all from both hands. You catch
// it on your blade and walk into it, step by step, until it turns back on him: the block and the parry his lightning taught you.
//   GUARD UP, square to him: you walk into it, slowly. Stand still and it slides you back; no guard and it drives you back and burns
//   A SURGE (the parry tell): press your guard as it lands, or Force Push into it, and it gives ground. Taken on a held guard, you do
//   CLOSE ENOUGH, and it goes back into him. He is on his knees, and the fight waits for your last blow (boss/last-blow.js)
// Nobody is stuck in it: after `most` s he has nothing left and lies open, and the fight goes on.
//
// Where: in the Sith hall, on the floor before his throne, and you face him down the middle of it (a staged shot of him covers the
// step there); anywhere else at the end of a clear stretch of floor from where you stand. No floor for it, or a hero who fights
// with a gun: his last stand, as before (boss/vexis.js). The numbers are data/bosses.js VEXIS.moves.lastStorm.
//
// CO-OP: the host's move, on one hero (whoever he is on, if they carry a saber). That hero's own browser runs the walk, and tells the
// host when they are through ('lst'); everyone sees it ('ls', through hooks.fin). A partner's blows on him meanwhile count for a
// third of themselves: he can be finished that way too, only slowly.

import * as THREE from 'three';
import { G, shared, player, keys, isGunner } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { VEXIS } from '../data/bosses.js';
import { players } from '../player/players.js';
import { playerPos, fwd } from '../player/helpers.js';
import { hurtPlayer } from '../player/damage.js';
import { spotBlocked, spotInHazard, groundAt } from '../world/collision.js';
import { LIGHTNING, offArmOut, swordArm, handAt, swordHandAt, vanish, flash } from './vexis.js';
import { sweepLane } from './vexis-room.js';
import { bladeOut, bladeBack } from './vexis-blade.js';
import { lookBack } from './look-back.js';
import { seatOf } from './duo.js';
import { killCam, killBeat, stageCam, stagedOn, killCamOn, lensSees } from '../engine/killcam.js';
import { resetCameraRig } from '../engine/camera.js';
import { inputKeys, pad, padMove } from '../engine/gamepad.js';
import { heroBladeAt } from '../fx/mood-light.js';
import { tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { floater, screenFlash } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { gust } from '../fx/wind.js';
import { settleHero } from '../game/blocking.js';
import { storyBeat } from '../game/story.js';
import { partnerHero } from '../net/partner.js';
import { hooks, coopRun } from '../net/run.js';
import { net, on, send } from '../net/session.js';
import { S } from '../audio/sfx.js';
import { DREAD } from '../audio/dread.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';

const c = VEXIS.moves.lastStorm;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const r2 = n => Math.round(n * 100) / 100;

/* the storm going on, on this screen, or null
     e: him (or the puppet of him) · seat: whose storm it is · mine: this screen's own hero's · host: this screen runs him
     x, z: where he stands · ux, uz: the way from the hero to him · gap: how far apart it begins · t: s since he went up in smoke
     at: 'gone' | 'wind' | 'pour' | 'back' | 'spent' · age: s of that
   and the walk, on that hero's screen:
     s: m from him along the line · lim: how far off it they may be · caught: it is on their blade · free: s since the cut back to them, in which
     it doesn't bite yet · slip: s with no guard up · kick: m still to be won (+) or lost (-) · next: s to the next surge · told: its tell
     has shown · still: s they haven't been walking · way: s they have, with nothing lost · in: they are through */
let T = null;
const arcs = [];

/* ---------------- WHERE ---------------- */
const saberHero = p => p.here && !p.down && !p.away && (p.local ? !isGunner() : partnerHero(p.slot ?? 0) === 'jedi');
// the hero it is on: the one he is on, or whoever of the others has a blade to catch it with
const heroForIt = (C) => C.hero && saberHero(C.hero) ? C.hero : players.find(saberHero) || null;
// is there a clear strip of floor from (x, z) along (ux, uz), m of it, on the level? (what his lightning brought down may lie on it: it goes, sweepLane)
function clearRun(x, z, ux, uz, m){
  const hx = shared.arenaHalf - 1.4, hz = (shared.arenaHalfZ || shared.arenaHalf) - 1.4, y = groundAt(x, z, 1.2);
  for (let d = 0; d <= m; d += 0.8){
    const px = x + ux * d, pz = z + uz * d;
    if (Math.abs(px) > hx || Math.abs(pz) > hz || spotBlocked(px, pz, d < 1 ? 0.5 : c.lane, true) || spotInHazard(px, pz, 0.6) || Math.abs(groundAt(px, pz, 1.2) - y) > 0.12) return false;
  }
  return true;
}
/* the line it is poured along, or null: { x, z (his end), hx, hz (theirs), gap, move (the hero is set at the head of it) } */
function laneFor(e, p){
  const A = shared.throneFloor;   // the hall: the floor before his throne, whatever has come down on it
  if (A) return { x: A.x, z: A.z, hx: A.x, hz: A.z + c.gap, gap: c.gap, move: true };
  const h = p.pos, q = e.group.position;
  const from = (x, z, move) => {
    const a0 = Math.atan2(q.x - x, q.z - z);
    for (const m of [c.gap, (c.gap + c.least) / 2, c.least]) for (let i = 0; i < 24; i++){
      const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12), ux = Math.sin(a), uz = Math.cos(a);
      if (clearRun(x, z, ux, uz, m + 1)) return { x: x + ux * m, z: z + uz * m, hx: x, hz: z, gap: m, move };
    }
    return null;
  };
  let L = from(h.x, h.z, false);
  // hemmed in where they stand: the nearest floor that has room for it, and they are set at the head of that
  for (let r = 2; r <= c.reach && !L; r += 2) for (let i = 0; i < 12 && !L; i++) L = from(h.x + Math.sin(i * Math.PI / 6) * r, h.z + Math.cos(i * Math.PI / 6) * r, true);
  return L;
}

// whose it is, and where (kept for the instant it is asked: he asks whether there is floor for it, then starts it)
let found = null;
function floorFor(e, C){ const p = heroForIt(C); return found = { t: G.gt, p, L: p ? laneFor(e, p) : null }; }

/* ---------------- HIS SIDE (the host, or a solo fight) ---------------- */
const net1 = (e, s, extra) => { if (hooks.fin) hooks.fin({ k: 'ls', n: e.nid, s, ...extra }); };
function stage(at){ T.at = at; T.age = 0; }
export const lastStorm = {
  id: 'lastStorm', once: true,
  // (he never reaches for it himself: it is what the blow that takes him to its share of his bar brings on, boss/finale.js lastMoves)
  can: () => false,
  able: (e, C) => !!floorFor(e, C).L,
  start(e, C, M){
    const { p, L } = found && found.t === G.gt ? found : floorFor(e, C); found = null;
    if (!L){ M.none = true; return; }
    e.hyper = true; M.hero = p;
    vanish(e, true);
    const m = { h: seatOf(p), x: r2(L.x), z: r2(L.z), hx: r2(L.hx), hz: r2(L.hz), g: r2(L.gap), m: L.move ? 1 : 0 };
    begin(e, m, true); net1(e, 'on', m);
  },
  update(e, C, M, dt){
    if (M.none || !T || T.e !== e) return true;
    const g = e.group, p = M.hero;
    const there = T.at !== 'gone' || T.t > c.smoke;
    if (there){ g.position.x = T.x; g.position.z = T.z; g.rotation.y = Math.atan2(-T.ux, -T.uz); }
    if (T.at === 'gone' && there){ vanish(e, false); S.roar(g.position); appear(); net1(e, 'up'); }
    else if (T.at === 'wind' && T.age > c.wind){ pourOn(); net1(e, 'pour'); }
    else if (T.at === 'pour'){
      if (!p.here || p.down || p.away) return true;   // (fallen in it, or gone: it has done what it was for)
      if (T.in){ turnBack(); net1(e, 'back'); }
      else if (T.age > c.most){ spent(e); net1(e, 'spent'); }
    }
    else if (T.at === 'back' && T.age > c.back){ e.hp = 1; T.done = true; net1(e, 'done'); return true; }   // (and he goes down on his knees: boss/finale.js DEFEAT)
    else if (T.at === 'spent'){ M.open = true; if (T.age > c.open) return true; }
    return false;
  },
  end(e){
    e.kneel = 0;
    if (!T || T.e !== e || T.done) return;
    if (e.hp <= 1) T.done = true;   // (his partners' blows brought him down in the middle of it: his hands are empty when he falls)
    net1(e, T.done ? 'done' : 'off');
    if (!T.done) over();
  },
};
function spent(e){ e.hyper = false; e.openUntil = G.gt + c.open; tired(); }
// what a blow on him is worth while it runs (boss/finale.js look.damage): his partners' slow him down, they don't end it for you
export const stormArmour = (dmg) => T && T.host && (T.at === 'gone' || T.at === 'back') ? null : T && T.at !== 'spent' ? dmg / 3 : dmg;
// a guest who carried it is through
on('lst', (m) => { if (T && T.host && T.at === 'pour' && T.seat === m.from) T.in = true; });

/* ---------------- ON EVERY SCREEN ---------------- */
export const stormPours = () => !!T && (T.at === 'pour' || T.at === 'back' || (T.at === 'wind' && T.age > c.wind * 0.45));
const seated = () => players.find(p => seatOf(p) === T.seat) || players[0];
function begin(e, m, host){
  stormDrop();
  const dx = m.x - m.hx, dz = m.z - m.hz, d = Math.hypot(dx, dz) || 1;
  T = { e, host, seat: m.h, mine: m.h === (net.slot || 0), x: m.x, z: m.z, hx: m.hx, hz: m.hz, ux: dx / d, uz: dz / d, gap: m.g, move: !!m.m, t: 0, at: 'gone', age: 0,
    s: m.g, lim: 0, caught: false, free: 0, slip: 9, kick: 0, next: c.surge[0] + c.first, told: false, swell: 0, tick: 0, still: 0, way: 0, in: false };
  sweepLane(T.x, T.z, T.hx - T.ux * 1.5, T.hz - T.uz * 1.5, c.lane + 0.7);
  while (arcs.length < 2) arcs.push(LIGHTNING.make(3));
  MUSIC.bossBeat(c.smoke + c.wind);   // (the score drops out under it, as it does when he is on his knee)
}
// out of the smoke at the end of the floor, his blade gone from his hand; and the hero it is for faces him
function appear(){
  stage('wind');
  bladeOut(T.e, true); DREAD.gather(T.e.group.position, c.wind);
  if (!T.mine) return;
  player.stormMove = 0; hold(playerPos());
  if (stageCam('storm', T.e, hisShot())) setHero();
  else if (T.move){ T.dip = true; dip(setHero); }
  else lookBack(T.e.group.position);
}
// the hero, square to him at the head of the line, whatever they were in the middle of
function setHero(){
  const pp = playerPos();
  T.dip = false;
  if (T.move){ T.s = T.gap; T.lim = 0; }
  pp.x = T.x - T.ux * T.s; pp.z = T.z - T.uz * T.s;
  settleHero(); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.thrown = null;
  G.yaw = player.faceYaw = Math.atan2(T.ux, T.uz); G.pitch = 0.1;
  resetCameraRig();
}
function pourOn(){ stage('pour'); T.free = 0; hush(0); S.arc(T.e.group.position); if (T.host) storyBeat('storm'); }
/* IT GOES BACK INTO HIM: from the blade it was caught on, up both arms and through him */
function turnBack(){
  stage('back');
  const g = T.e.group, at = V3(g.position.x, 1.8 * g.scale.y, g.position.z);
  S.zap(g.position); S.stun(g.position); DREAD.back(g.position);
  burst(at, VEXIS.caughtColor, 34, 12, 5, 1.1); spawnGroundShock(V3(g.position.x, 0.1, g.position.z), VEXIS.caughtColor, 5, 0.5, 0.9);
  G.shake = Math.max(G.shake, 0.8); G.hitstop = Math.max(G.hitstop, 0.12);
  if (!T.mine) return;
  prompt(null);
  screenFlash('radial-gradient(ellipse at center, rgba(190,232,255,.3), transparent 60%)', 0.6, 0.45);
  // (the two of them side-on, and he goes down in the same shot: stormBeaten)
  if (!killCam('turned', T.e) && !coopRun.live){ G.slowmo = Math.min(G.slowmo, 0.5); G.slowmoT = Math.max(G.slowmoT, 0.55); }
}
// ...or it doesn't, and he has nothing left
function tired(){
  const p = T.e.group.position;
  stage('spent'); letGo(); hideArcs();
  floater(V3(p.x, p.y + 3.3, p.z), 'SPENT', '#ffe27a'); S.stun(p);
}
// the hero it held is their own again
function letGo(){
  if (T && T.mine){ if (T.braced) player.blockHeld = false; player.stormMove = undefined; }
  prompt(null);
}
const hideArcs = () => { for (const a of arcs) a.visible = false; };
// broken off, or he is spent and up again: his blade is back in his hand
function over(){ const e = T.e; stormBeaten(); bladeBack(e); }
// he is on his knees, with nothing in his hands
export function stormBeaten(){
  letGo(); hideArcs();
  if (T && T.mine && T.done){ stands = true; player.stormMove = 0; killBeat(); }
  if (T) T.e.upperMode = null;
  T = null;
}
// (they were walking into it: with the key still down they'd walk on through him, so they stand there until they let go of it, or
// the shot of his fall is over)
let stands = false;
function standsStill(){
  if (!stands || (killCamOn() && (['w', 'a', 's', 'd'].some(k => keys[k]) || Math.hypot(padMove.x, padMove.y) > 0.3))) return;
  walksFree();
}
function walksFree(){ stands = false; player.stormMove = undefined; }
export function stormDrop(){ if (T) T.done = false; stormBeaten(); walksFree(); for (const a of arcs) LIGHTNING.drop(a); arcs.length = 0; }

/* a frame of it, on every screen (boss/vexis-finale.js), after his own move or his puppet's snapshot */
// how it looks: m its two arcs swing out to the sides, and up · how thick they are, more in a surge, and going back into him
const LOOK = { bow: 2.8, over: 0.8, width: 0.5, swell: 0.8, back: 0.32 };
const _l = new THREE.Vector3(), _r = new THREE.Vector3(), _to = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Vector3();
export function stormFrame(e, dt){
  standsStill();
  if (!T || T.e !== e) return;
  T.t += dt; T.age += dt;
  const g = e.group, t = T.age;
  if (T.at === 'gone') return;
  if (!T.host){ e.upperMode = 'off'; e.legMode = T.at === 'spent' ? 'off' : null; }   // (his arms aren't in the host's word on him: they are posed here)
  pose(e, T.host ? dt : 1);
  handAt(e, _l); swordHandAt(e, _r);
  if (T.mine && T.at !== 'spent') walk(dt);
  if (!T || T.at === 'spent'){ hideArcs(); return; }
  if (T.at === 'wind'){
    hideArcs();
    if (!T.quiet && t > c.wind - 0.3){ T.quiet = true; hush(0.4, 0.07, true); }   // (a breath, and then it comes)
    // it gathers: strands from hand to hand, and up out of the floor to them
    const k = ss(0, c.wind, t);
    if (Math.random() < dt * (10 + 22 * k)) flash(_l, _r, VEXIS.lightningColor, 0.09, 0.25 + 0.3 * k, 0.25 + 0.3 * k);
    if (Math.random() < dt * 14 * k){ const a = rand(0, 6.28), r = rand(1.4, 3.4); flash(V3(g.position.x + Math.sin(a) * r, 0.1, g.position.z + Math.cos(a) * r), Math.random() < 0.5 ? _l : _r, VEXIS.lightningColor, 0.1, 0.5, 0.4); }
    return;
  }
  // the two of them, from his hands to the blade that catches them (or to the hero who has no guard up); and back
  const p = seated(), back = T.at === 'back', caught = T.mine ? T.caught : true;
  const won = 1 - clamp((Math.hypot(p.pos.x - T.x, p.pos.z - T.z) - c.turn) / (T.gap - c.turn), 0, 1);   // (how far into it they have come)
  if (!(caught && p.local && heroBladeAt(_to))) _to.set(p.pos.x + T.ux * (caught ? 0.6 : 0.1), p.pos.y + (caught ? 1.45 : 1.1), p.pos.z + T.uz * (caught ? 0.6 : 0.1));
  const swell = back ? Math.max(0, 1 - t / c.back) : T.swell;
  arcs.forEach((a, i) => {
    // each swings out to its own side and over on its way across, so he is seen between the two of them
    const h = i ? _r : _l, s = i ? -1 : 1, wide = LOOK.bow * (1 - 0.45 * won) * (1 + 0.25 * Math.sin(G.gt * (7 + i * 2)));
    _o.set(T.uz * s * wide, LOOK.over * (1 - 0.6 * won), -T.ux * s * wide);
    LIGHTNING.color(a, back || caught ? VEXIS.caughtColor : VEXIS.lightningColor);
    if (back) LIGHTNING.draw(a, _to, _b.set(g.position.x, (i ? 1.75 : 1.3) * g.scale.y, g.position.z), 0.14 + 0.1 * swell, LOOK.back, _o.multiplyScalar(0.2));
    else { const near = 1 - 0.5 * won; LIGHTNING.draw(a, h, _to, (0.4 + 0.3 * swell) * near, (LOOK.width + LOOK.swell * swell) * near, _o); }   // (shorter, it knots up: finer, then)
  });
  // home again: it runs all over him, out along his arms and down into the floor
  if (back) for (let n = 0; n < 2; n++) if (Math.random() < dt * 34){ const on = (o) => o.set(g.position.x + rand(-0.45, 0.45), rand(0.3, 2.1) * g.scale.y, g.position.z + rand(-0.45, 0.45)); flash(on(_b), n ? on(_o) : _o.copy(Math.random() < 0.5 ? _l : _r), VEXIS.caughtColor, 0.09, 0.3, 0.4); }
  // the nearer they are the more of it runs back along the way it came
  if (!back && caught && Math.random() < dt * 20 * won) flash(_to, _b.lerpVectors(_to, Math.random() < 0.5 ? _l : _r, rand(0.3, 1)), VEXIS.caughtColor, 0.1, 0.5, 0.35 + 0.4 * won);
  if (Math.random() < dt * 18) burst(_to, back || caught ? VEXIS.caughtColor : VEXIS.lightningColor, 1, 6, 2, 0.5);
  // what gets past the blade: strands off it into the floor to either side of them, and dust going back along it
  if (Math.random() < dt * 9){ const s = Math.random() < 0.5 ? 1 : -1, b = rand(0.5, 2.6); flash(_to, V3(p.pos.x + T.uz * s * rand(0.8, 1.9) - T.ux * b, 0.05, p.pos.z - T.ux * s * rand(0.8, 1.9) - T.uz * b), back ? VEXIS.caughtColor : VEXIS.lightningColor, 0.12, 0.5, 0.45); }
  if ((T.wind = (T.wind || 0) - dt) <= 0){ T.wind = 0.28; gust(V3(p.pos.x + T.ux, 1.2, p.pos.z + T.uz), 7, 13, 0.4, { x: -T.ux, y: 0.1, z: -T.uz }); }
  G.shake = Math.max(G.shake, (back ? 0.5 * swell : 0.12 + 0.12 * won + 0.25 * swell) * (T.mine ? 1 : 0.4));
  if ((T.zap = (T.zap || 0) - dt) <= 0){ T.zap = 0.2; S.zap(_to); }
}
// his body: the arms come up from his sides and out at the hero; thrown wide and back as it comes home; hanging, on a knee, with nothing left
function pose(e, dt){
  const g = e.group, t = T.age;
  if (T.at === 'wind'){ const k = ss(0, c.wind * 0.7, t), out = ss(c.wind * 0.8, c.wind, t); offArmOut(e, 0.35 * k + 0.65 * out, 0.75 * k * (1 - out), dt); swordArm(e, -(0.5 + 1.35 * k) * (1 - out) - 1.5 * out, dt, 14); g.rotation.x = -0.1 * k * (1 - out) + 0.08 * out; }
  else if (T.at === 'pour'){ offArmOut(e, 1, 0.04, dt); swordArm(e, -1.5, dt, 14); g.rotation.x = 0.08 + 0.015 * Math.sin(G.gt * 37); }
  else if (T.at === 'back'){ const k = ss(0, 0.12, t); offArmOut(e, 0.5, 0.75 + 0.1 * Math.sin(G.gt * 50), dt); swordArm(e, -2.3 + 0.12 * Math.sin(G.gt * 47), dt, 20); g.rotation.x = -0.32 * k + 0.05 * Math.sin(G.gt * 60) * k; g.rotation.z = 0.05 * Math.sin(G.gt * 43) * k; }
  else if (T.at === 'spent'){ e.kneel = 0.6 * ss(0, 0.4, t) * (1 - ss(c.open - 0.4, c.open, t)); e.legMode = 'off'; offArmOut(e, 0.1, 0, dt); swordArm(e, 0.2, dt); g.rotation.x = 0.2 * e.kneel; }
}

/* ---------------- THE WALK (on the hero's own screen) ----------------
   How far they are from him is kept here (T.s), not left to their legs: the same steps for every form and pace */
function walk(dt){
  const pp = playerPos(), e = T.e;
  if (player.downed || G.mode !== 'play'){ player.stormMove = undefined; prompt(null); return; }   // (they fell in it)
  const side = (pp.x - T.x) * T.uz - (pp.z - T.z) * T.ux;   // (m off the line)
  if (T.dip){ player.stormMove = 0; return; }   // (the screen is going dark over the step across the hall)
  if (T.at !== 'pour'){
    // held where they are while his hands come up, and (their guard with them) while it goes back into him
    player.stormMove = 0; player.moveVel.set(0, 0, 0); place(pp, side, dt);
    if (T.at === 'back'){ if (!player.blockHeld) T.braced = player.blockHeld = true; T.caught = true; }
    return;
  }
  const f = fwd(), square = f.x * T.ux + f.z * T.uz > 0.25;
  if (!stagedOn()) T.free += dt;   // (the shot of him is still up: it hasn't reached them)
  const guard = player.blockHeld && square && player.grounded && !(player.atkT > 0) && !(player.dashT > 0) && !shared.saberProj;
  T.slip = guard ? 0 : T.slip + dt;
  T.caught = T.slip < c.slip;   // (let go to be pressed again: it holds that long)
  const safe = T.free < c.grace;   // (they have only just been set before it)
  // walking into it: the way they press, not how fast their form steps
  player.stormMove = 0.5;
  const push = player.moveVel.x * T.ux + player.moveVel.z * T.uz;
  const ds = !T.caught ? safe ? 0 : c.broken : push > 0.3 ? -c.walk : push < -0.3 ? c.broken * 0.6 : safe ? 0 : c.hold;
  T.still = push > 0.3 && T.caught ? 0 : T.still + dt;
  surge(e, pp, dt, guard, safe);
  if (!T) return;
  const give = clamp(T.kick, -c.step / 0.22 * dt, c.step / 0.22 * dt); T.kick -= give;
  T.s = clamp(T.s + ds * dt - give, c.turn, T.gap + 1);
  place(pp, side, dt);
  player.stam = Math.max(player.stam, 30);   // (nobody's guard breaks here: it is the one thing they are asked to do)
  // the fry on a hero with nothing in its way
  if (!T.caught && !safe && (T.tick -= dt) <= 0){ T.tick = c.tick; hurtPlayer(c.dmg, e.group.position, false, false, false, { by: e, blast: true, unblockable: true }); if (!T) return; }
  if (ds > 0 && Math.random() < dt * 24) burst(V3(pp.x + rand(-0.3, 0.3), pp.y + 0.08, pp.z + rand(-0.3, 0.3)), 0x9a9288, 1, 2, 0.8, 0.8);
  if (!(T.caught && T.still < 0.8)) T.way = 0; else if (!stagedOn()) T.way += dt;
  prompt(T.way > 1.8 ? null : 'on');   // (up until they have the way of it, and whenever they lose it)
  if (T.s <= c.turn + 0.02 && !T.in){
    T.in = true;
    if (!T.host) send({ t: 'lst' });
  }
}
// they are on the line from here: how far along it they stand now, and how far off it
function hold(pp){
  const dx = T.x - pp.x, dz = T.z - pp.z;
  T.s = clamp(dx * T.ux + dz * T.uz, c.turn + 3, T.gap + 1); T.lim = Math.abs(dz * T.ux - dx * T.uz);
}
// on it, T.s m from him: brought in to it if they stood off it, then drifting back to the middle
function place(pp, side, dt){
  T.lim = Math.max(c.lane * 0.8, T.lim - 7 * dt);
  const w = clamp(side, -T.lim, T.lim) * Math.exp(-1.2 * dt);
  pp.x = T.x - T.ux * T.s + T.uz * w; pp.z = T.z - T.uz * T.s - T.ux * w;
}
// it surges: a white flash first (the parry tell), then it doubles
function surge(e, pp, dt, guard, safe){
  T.next -= dt;
  T.swell = Math.max(0, T.swell - dt * 3.4);
  if (!T.told && T.next < c.surgeTell){ T.told = true; tellFx('parry', pp, 1.6, c.surgeTell); }
  if (T.next > 0) return;
  T.next = rand(...c.surge); T.told = false; T.swell = 1;
  S.zap(pp); G.shake = Math.max(G.shake, 0.4);
  if (guard && player.parryT > 0){ player.parryT = 0; gain('TURNED ASIDE'); }
  else if (T.caught){ T.kick = -c.step; floater(playerPos(), 'SURGE', '#cc99ff'); }
  else if (!safe){ T.kick = -c.step; hurtPlayer(c.dmg * 2.5, e.group.position, false, false, false, { by: e, blast: true, unblockable: true }); }
}
function gain(word){
  const pp = playerPos();
  T.kick = c.step; floater(pp, word, '#ffd24a');
  S.saberHit(pp, 1); burst(V3(pp.x + T.ux * 0.7, pp.y + 1.5, pp.z + T.uz * 0.7), VEXIS.caughtColor, 16, 10, 3, 0.8);
  spawnGroundShock(V3(pp.x, 0.1, pp.z), VEXIS.caughtColor, 2.6, 0.3, 0.7);
}
// a Force Push into it, from the hero it is on (boss/finale.js finalePush): it gives as a parry makes it
export function stormPush(f){
  if (!T || !T.mine || T.at !== 'pour' || f.x * T.ux + f.z * T.uz < 0.5) return false;
  gain('PUSHED BACK!'); T.next = Math.max(T.next, 0.8); T.told = false;
  return true;
}

/* ---------------- THE SHOT OF HIM ----------------
   Low, before him on the line, looking up at him as his hands fill: with the hall, that is the throne over his head */
const HIS = { back: [6.6, 5.4, 4.4], side: [1.3, -1.3, 0.5, -0.5], up: 0.7, look: [1.5, 2.3], fov: 48, in: 0.7 };
function hisShot(){
  const q = T.e.group.position, at = V3(T.x, 0, T.z), top = 1.7 * T.e.group.scale.y;
  let best = null;
  for (const b of HIS.back) for (const s of HIS.side) if (!best){
    _b.set(at.x - T.ux * b + T.uz * s, HIS.up, at.z - T.uz * b - T.ux * s);
    if (b < T.gap - 1 && lensSees(_b, at.x, top, at.z) && lensSees(_b, at.x, top + 1.4, at.z)) best = { b, s };
  }
  return (k, a, KC) => {
    if (!best || !T) return false;
    const b = best.b - HIS.in * ss(0, 1, k);
    KC.lens.set(at.x - T.ux * b + T.uz * best.s, HIS.up, at.z - T.uz * b - T.ux * best.s);
    KC.look.set(q.x, HIS.look[0] + (HIS.look[1] - HIS.look[0]) * ss(0, 0.8, k), q.z); KC.fov = HIS.fov;
    return true;
  };
}
// with no room (or no wish) for the shot, the dark closes over the step across the hall
let veil = null;
function dip(then){
  if (!veil){ veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:3;transition:opacity .18s'; document.body.appendChild(veil); }
  veil.style.opacity = '1';
  setTimeout(() => { if (T && T.mine) then(); veil.style.opacity = '0'; }, 200);
}

/* ---------------- THE PROMPT ---------------- */
let el = null, shown = null;
function prompt(what){
  el = el || document.getElementById('stormp');
  if (!el) return;
  const key = what ? what + (pad.active ? 'p' : '') : null;
  if (key === shown) return;
  shown = key;
  if (what) el.innerHTML = '<div class="lbw-o"><small>HOLD</small><kbd>' + inputKeys('RMB') + '</kbd><span>WALK INTO IT</span></div>';
  el.classList.toggle('on', !!what);
}

/* ---------------- CO-OP: a partner's screen (boss/finale.js finaleNet) ---------------- */
export function stormNet(m, e){
  if (m.k !== 'ls' || !e) return;
  if (m.s === 'on') begin(e, m, false);
  else if (!T || T.e !== e) return;
  else if (m.s === 'up') appear();
  else if (m.s === 'pour') pourOn();
  else if (m.s === 'back') turnBack();
  else if (m.s === 'spent') tired();
  else if (m.s === 'done') T.done = true;
  else if (m.s === 'off') over();
}
// tests and the scripted heroes (tools/): how it stands
export const stormInfo = () => T && { at: T.at, t: T.age, s: T.s, gap: T.gap, x: T.x, z: T.z, ux: T.ux, uz: T.uz, mine: T.mine, caught: !!T.caught, next: T.next, told: T.told, in: !!T.in };
