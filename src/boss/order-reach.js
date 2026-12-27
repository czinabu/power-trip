// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ORDER REACHES YOU (data/order-reach.js has the words and the numbers): the end of the Marshal's last order
// (boss/marshal-order.js) in the ARC trooper's story. The objective on your screen is his, your aim goes round to your own men, and
// the only button offered is FIRE. Leave it alone and it runs out of words.
//
//   reachFits()          this fight is the one: his story's last chapter, and a trooper on their feet to give it to
//   reachBegin(e, men, done)   on a trooper's own screen. men(): who there is to aim at · done(): they said no
//   reachFrame(dt)       every frame of it · reachDrop()   it is over, or the fight is
//   reachOn()            the gun isn't yours: every press but the camera, the feet and the menus comes here (engine/input.js) · reachPress(b)
//   standRound(men)      the host: what the squad does meanwhile
//
// Each trooper of a party has it on their own screen, in their own time; the host waits for all of them (marshal-order.js).

import * as THREE from 'three';
import { G, shared, player, isTrooper } from '../state.js';
import { V3, clamp } from '../utils.js';
import { REACH as D } from '../data/order-reach.js';
import { MARSHAL_BOSS } from '../data/bosses.js';
import { CAPTAIN } from '../data/allies.js';
import { storyHero } from '../data/campaign.js';
import { chapterAt } from '../game/campaign.js';
import { comms, dropComms } from '../game/story.js';
import { shoulderOf, reachFor } from '../game/shoulder.js';
import { mate } from '../allies/company.js';
import { handWalk } from '../allies/squad.js';
import { players } from '../player/players.js';
import { playerPos } from '../player/helpers.js';
import { offView } from './look-back.js';
import { fireBolt } from '../enemies/bolts.js';
import { inputKeys } from '../engine/gamepad.js';
import { bark } from '../fx/barks.js';
import { burst } from '../fx/particles.js';
import { S, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';

const TAG = 'reach', flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), ss = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/* e: him · t: s of it · k: words gone (and how far through the next) · still: s since a shot · shots · man: who it has you aim at ·
   no: s since you said it (-1: you haven't) · hand: how far the Captain's hand is up */
let R = null;
export const reachFits = () => G.chapter >= 0 && storyHero() === 'trooper' && (chapterAt(G.chapter) || {}).id === 'exegol' && players.some(p => p.here && !p.down && p.trooper);
export const reachMine = () => isTrooper() && !player.downed;
export const reachOn = () => !!R && R.no < 0 && G.mode === 'play';
export const reachState = () => R;

export function reachBegin(e, men, done){
  reachDrop(); R = { e, men, done, t: 0, k: 0, still: 9, shots: 0, man: null, no: -1, hand: 0, hinted: 0, shown: -1, over: false };
  player.firing = player.trigHeld = false; player.zoom = false; shared.heldPace = D.walk; document.body.classList.add('ordered'); paint();
  hush(6, 0.25, true); sfx(70, 1.2, 'sawtooth', 0.05, 40); S.zap(playerPos()); G.shake = Math.max(G.shake, 0.4);
}
// a press: what it wanted
export function reachPress(b){
  if (!R || R.no >= 0 || b !== 0 || R.t < D.deaf) return;
  const last = Math.floor(R.k); R.shots++; R.still = 0; R.k = Math.max(0, last - D.back); R.man = null;
  shot(); if (R.shots === 1 || R.shots % 3 === 0){ dropComms(TAG); comms(R.shots === 1 ? D.hint : D.again, { now: true, brisk: true, front: true, tag: TAG }); }
}
// it goes off, and wide: his arm is still his own as far as that
function shot(){
  const p = playerPos(), m = R.last, from = V3(p.x + Math.sin(G.yaw) * 0.7, p.y + 1.55, p.z + Math.cos(G.yaw) * 0.7), a = Math.atan2(m ? m.group.position.x - p.x : Math.sin(G.yaw), m ? m.group.position.z - p.z : Math.cos(G.yaw)) + D.wide * (R.shots % 2 ? 1 : -1);
  fireBolt(from, V3(Math.sin(a), 0.02, Math.cos(a)).normalize(), 60, 0, true); G.shake = Math.max(G.shake, 0.5); burst(from, MARSHAL_BOSS.signalColor, 10, 5, 3, 0.4); S.zap(p);
  if (m) bark(m.group, D.mark[(R.shots - 1) % D.mark.length], { who: m.name, color: '#bfe8ff' });
}
function pick(){
  const p = playerPos(); let best = null, top = 1e9;
  for (const a of R.men()) if (a.group && a.name !== CAPTAIN.name && a !== R.last){ const d = flat(a.group.position, p); if (d < top){ top = d; best = a; } }
  return best || R.last;
}
const _p = new THREE.Vector3();
export function reachFrame(dt){
  if (!R || !(dt > 0)) return;
  R.t += dt; R.still += dt;
  const C = mate(CAPTAIN.name), p = playerPos();
  if (R.no < 0){
    if (player.downed) return void finish();
    if (!R.man) R.man = R.last = pick();
    player.blockHeld = R.t > 0.8;   // (his rifle comes up)
    // round to them, against whatever your own hand is doing
    if (R.man) G.yaw += clamp(offView(R.man.group.position), -1.2, 1.2) * Math.min(1, dt * D.drag * ss(R.t / 1.4)); G.pitch += (0.02 - G.pitch) * Math.min(1, dt * 1.5);
    const by = players.some(q => !q.local && q.here && !q.down && flat(q.pos, p) < D.near) ? D.with : 1, was = Math.floor(R.k);
    if (R.t > D.first && R.still > D.quiet) R.k = Math.min(D.words.length, R.k + dt * by / D.per);
    if (R.t > D.most) R.k = D.words.length;
    if (Math.floor(R.k) > was) gone(Math.floor(R.k));
    if (Math.random() < dt * 9) burst(V3(p.x, p.y + 2.1, p.z), MARSHAL_BOSS.signalColor, 1, 2, 2, 0.5);
    G.shake = Math.max(G.shake, 0.06 * (1 - R.k / D.words.length));
    if (R.k >= D.words.length) no();
  } else {
    R.no += dt; if (R.no > 0.35) G.yaw += offView(R.e.group.position) * Math.min(1, dt * 5);
    if (R.no > D.after && !R.over){ R.over = true; finish(); return; }
  }
  if (C && C.group){ const on = (R.k >= D.hand || R.no >= 0) && flat(C.group.position, p) < 1.7; R.hand = clamp(R.hand + (on ? dt * 2.6 : -dt * 3), 0, 1); if (R.hand > 0.9 && !R.felt){ R.felt = true; S.knock(p, 'armor', 0.35); } reachFor(C.group, 1, shoulderOf('you', -1, _p), R.hand); }
  paint();
}
function gone(n){ sfx(240 - n * 34, 0.5, 'sine', 0.09, 60); sfx(1700, 0.06, 'square', 0.02, 500, 'ui'); hush(3, 0.25 + n * 0.12, true); }
function no(){
  R.no = 0; shared.heldPace = 1; player.blockHeld = false; document.body.classList.add('ordered-no'); hush(0); S.boom(playerPos(), 0.6);
  G.slowmo = Math.min(G.slowmo, 0.5); G.slowmoT = Math.max(G.slowmoT, 0.35); dropComms(TAG); comms(D.end, { now: true, brisk: true, front: true, tag: TAG });
}
function finish(){ const f = R.done; reachDrop(); if (f) f(); }
export function reachDrop(){
  if (!R) return; const C = mate(CAPTAIN.name); if (C && C.group) reachFor(C.group, 1, null, 0);
  if (R.no < 0) player.blockHeld = false;
  R = null; shared.heldPace = null; document.body.classList.remove('ordered', 'ordered-no'); hush(0);
}

/* ---------- on the screen ---------- */
const el = () => document.getElementById('orderedp');
function paint(){
  const box = el(); if (!box || !R) return; const n = Math.floor(R.k), key = n + (R.no >= 0 ? 'n' : '') + inputKeys('LMB');
  if (key !== R.shown){
    R.shown = key;
    box.innerHTML = '<div class="or-k">' + D.kicker + '</div><div class="or-t">' + D.title + '</div><div class="or-p"><kbd>' + inputKeys('LMB') + '</kbd>' + D.press + '</div><div class="or-w">'
      + D.words.map((w, i) => '<span class="' + (i < n ? 'gone' : '') + '">' + w + '</span>').join(' ') + '</div><div class="or-no">' + D.no + '</div>';
  }
  const s = box.querySelectorAll('.or-w span')[n]; if (s) s.style.opacity = String(1 - 0.75 * (R.k - n));
}

/* ---------- the host: the squad, meanwhile ---------- */
// round whoever it has: in front of him with their guns down, and the Captain at his back
export function standRound(men){
  const who = players.filter(p => p.here && !p.down && p.trooper); let i = 0;
  for (const a of men){
    if (a.name === CAPTAIN.name) continue; const w = who[i % who.length] || players[0], b = [0.42, -0.42, 1.05, -1.05][(i / who.length | 0) % 4]; let base = null; i++;
    a.hand = (m, h) => { const q = m.group.position, p = w.pos; if (base == null) base = Math.atan2(q.x - p.x, q.z - p.z); const c = facing(who, w, men) + b, x = p.x + Math.sin(c) * 3.2, z = p.z + Math.cos(c) * 3.2, d = Math.hypot(x - q.x, z - q.z), f = Math.atan2(p.x - q.x, p.z - q.z); if (d > 0.5) handWalk(m, x, z, 2.6, h, true); m.group.rotation.y = f; return { face: f, still: d <= 0.5 }; };
  }
  const C = mate(CAPTAIN.name);
  if (C) C.hand = (m, h) => { const w = who[0] || players[0], p = w.pos, q = m.group.position, c = facing(who, w, men), x = p.x - Math.sin(c) * 0.95 - Math.cos(c) * 0.12, z = p.z - Math.cos(c) * 0.95 + Math.sin(c) * 0.12, d = Math.hypot(x - q.x, z - q.z), f = d > 0.6 ? Math.atan2(x - q.x, z - q.z) : Math.atan2(p.x - q.x, p.z - q.z); if (d > 0.2) handWalk(m, x, z, 5.5, h, true); m.group.rotation.y = f; return { face: f, still: d <= 0.2 }; };
}
const DIR = new WeakMap();
// which side of him they stand on: where most of them already were, once and for all
function facing(who, w, men){
  let c = DIR.get(w); if (c && G.gt - c.t < 60) return c.a;
  let x = 0, z = 0; for (const a of men) if (a.name !== CAPTAIN.name){ const q = a.group.position, d = flat(q, w.pos) || 1; x += (q.x - w.pos.x) / d; z += (q.z - w.pos.z) / d; }
  c = { a: Math.hypot(x, z) > 0.2 ? Math.atan2(x, z) : w.local ? G.yaw : 0, t: G.gt }; DIR.set(w, c); return c.a;
}
export const standDown = (men) => { for (const a of men) a.hand = null; const C = mate(CAPTAIN.name); if (C) C.hand = null; };
