// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WAR SKIFF of the speeder chase: a deck full of guns that rides ahead rolling charges into your way, then drops back
   beside you for a broadside, one and the other by turns. It has no health of its own: it is flown and fought by the men on it,
   and when the last of them is gone it goes with him. Shoot them, send their bolts back, pull them off it, or throw your
   speeder into its side, which rocks everybody aboard. */

import * as THREE from 'three';
import { G, shared, enemies } from '../state.js';
import { SKIFF, DRIVE, RIDE } from '../data/speeder.js';
import { ROAD, at, halfAt, kappa } from './road.js';
import { D, FIELD } from './state.js';
import { makeBike } from './bikes.js';
import { sendRider, layMine } from './riders.js';
import { heroesHere } from '../player/players.js';
import { damageEnemy } from '../enemies/damage.js';
import { clamp, rand, V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { explosion } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { S } from '../audio/sfx.js';

const _p = { x: 0, y: 0, z: 0, yaw: 0 }, _v = new THREE.Vector3();
export function launchSkiff(o = {}){
  dropSkiff();
  const Q = FIELD.deck = { b: makeBike('skiff'), x: 0, a: 62, vx: 0, va: 0, y: 0, roll: 0, side: 1, phase: 'ahead', t: 0, next: SKIFF.roll.first + 1.5, fires: false, gone: false, fall: 0, k: 0, crew: [], net: !!o.net,
    spot(S0, out){   // where a man stands on it just now
      _v.set(S0.x, SKIFF.deck, S0.a).applyEuler(Q.b.g.rotation).add(Q.b.g.position); out.x = _v.x; out.y = _v.y; out.z = _v.z; out.yaw = Q.b.g.rotation.y; return out; } };
  shared.arenaGroup.add(Q.b.g); place(Q, 0);
  Q.below = SKIFF.waves; if (!Q.net) relieve(Q);
  return Q;
}
function relieve(Q){ Q.below--; for (const [x, a] of SKIFF.crew){ const e = sendRider('hand', { x, a, bike: 'skiff' }); e.hp = e.maxHp = e.maxHp * SKIFF.hp * (1 + (heroesHere() - 1) * 0.5); Q.crew.push(e); } }
export function dropSkiff(){ const Q = FIELD.deck; if (Q) Q.b.drop(); FIELD.deck = null; }
const onDeck = Q => Q.crew.filter(e => !e.dead && e.saddle && enemies.includes(e)).length;
export const crewLeft = () => FIELD.deck ? onDeck(FIELD.deck) + FIELD.deck.below * SKIFF.crew.length : 0;
function place(Q, dt){
  at(Q.x, Q.a, 0, _p); const e = 1 - Math.exp(-4 * dt);
  Q.roll += (-Q.vx * 0.02 - kappa(ROAD.d + Q.a) * RIDE.bank * 0.4 + (Q.rock || 0) - Q.roll) * e; Q.rock = (Q.rock || 0) * Math.exp(-2.4 * dt);
  Q.b.g.position.set(_p.x, DRIVE.hover + 0.35 + Q.y + Math.sin(G.gt * 1.7) * 0.12, _p.z); Q.b.g.rotation.set(-Q.va * 0.006 + Q.fall * 0.25, _p.yaw + Q.vx * 0.012, Q.roll + Q.fall * 0.5 * Q.side); Q.b.step(G.gt, 0.6);
}
FIELD.skiff = (x, a, dir) => {
  const Q = FIELD.deck; if (!Q || Q.gone || Math.abs(a - Q.a) > SKIFF.long) return 0;
  const gap = (Q.x - x) * dir; if (gap < 0 || gap > SKIFF.half + DRIVE.body + 0.9) return 0;
  Q.rock = -dir * 0.32; Q.vx += dir * 6; S.heavy(); spawnHitSpark(V3(Q.b.g.position.x - dir * SKIFF.half, 1.2, Q.b.g.position.z), 0xffd090, 2);
  for (const e of Q.crew) if (!e.dead && e.saddle){ damageEnemy(e, SKIFF.bump, V3(dir, 0, 0), 0, false, false, { launch: false }); e.state = 'stagger'; e.st = 1; e.saddle.left = 0; }
  return 1;
};
// hull to hull: it is the heavier
function hull(Q){
  const dx = D.x - Q.x, need = SKIFF.half + DRIVE.body; if (!D.leap && Math.abs(D.a - Q.a) < SKIFF.long && Math.abs(dx) < need){ const s = Math.sign(dx) || 1; D.x = Q.x + s * need; if (D.vx * s < 0) D.vx = s * 2; }
}
FIELD.steps.push(dt => {
  const Q = FIELD.deck; if (!Q) return;
  Q.t += dt;
  if (Q.gone){   // nobody at the wheel
    Q.fall = Math.min(1.6, Q.fall + dt * 0.9); Q.y = Math.max(-0.7, Q.y - dt * Q.fall * 1.4); Q.va -= 10 * dt; Q.a += Q.va * dt; Q.x += Q.side * 5 * dt; place(Q, dt);
    const g = Q.b.g.position; if ((Q.next -= dt) <= 0 && Q.k < 5){ Q.k++; Q.next = 0.28; const p = V3(g.x + rand(-1.6, 1.6), 1.6, g.z + rand(-4, 4)); explosion(p, Q.k === 5 ? 6 : 3, Q.k === 5); S.boom(p, Q.k === 5 ? 1.3 : 0.8); burst(p, 0xff9a40, 16, 10, 7, 1.2); G.shake = Math.max(G.shake, Q.k === 5 ? 1 : 0.5); if (Q.k === 5) Q.b.body.visible = false; }
    if (Q.a < -55) dropSkiff();
    return;
  }
  if (Q.net){ if (Q.want){ const k = 1 - Math.exp(-12 * dt), x0 = Q.x; Q.x += (Q.want[0] - Q.x) * k; Q.a += (Q.want[1] - Q.a) * k; if (dt > 0) Q.vx += ((Q.x - x0) / dt - Q.vx) * k; } hull(Q); place(Q, dt); return; }
  if (!onDeck(Q)){
    if (!Q.below){ sinkSkiff(); return; }
    if (!Q.bare){ Q.bare = true; Q.phase = 'ahead'; Q.t = 0; Q.next = SKIFF.roll.first; Q.rock = 0.15 * Q.side; }   // (it pulls away while more of them come up)
    else if (Q.t > SKIFF.stay.ahead * 0.7){ Q.bare = false; relieve(Q); }
  }
  const half = halfAt(ROAD.d + Q.a) - SKIFF.half - 0.4; let tx, ta;
  if (Q.phase === 'ahead'){
    tx = Math.sin(Q.t * 0.6) * 5 + D.x * 0.3; ta = SKIFF.ahead; Q.fires = false;
    if (Math.abs(Q.a - ta) < 6 && (Q.next -= dt) <= 0){ Q.next = SKIFF.roll.every; const n = SKIFF.roll.n, c = Q.x + (D.x - Q.x) * 0.5; for (let i = 0; i < n; i++) layMine(clamp(c + (i - (n - 1) / 2) * 5.4 + rand(-0.6, 0.6), -half - 2, half + 2), ROAD.d + Q.a - SKIFF.long - 0.8 - (i % 2) * 2.2); }
    if (Q.t > SKIFF.stay.ahead + 2){ Q.phase = 'beside'; Q.t = 0; Q.side = D.x > 0 ? -1 : 1; }
  } else {
    tx = D.x + Q.side * SKIFF.abreast[0]; if (Math.abs(tx) > half) tx = clamp(tx, -half, half); ta = D.a + SKIFF.abreast[1]; Q.fires = Math.abs(Q.a - ta) < 7;
    if (Q.t > SKIFF.stay.beside + 2.5){ Q.phase = 'ahead'; Q.t = 0; Q.next = SKIFF.roll.first; }
  }
  Q.vx += (clamp((tx - Q.x) * 1.4, -SKIFF.side, SKIFF.side) - Q.vx) * (1 - Math.exp(-SKIFF.ease * dt)); Q.va += (clamp((ta - Q.a) * 0.9, -11, 13) - Q.va) * (1 - Math.exp(-SKIFF.ease * dt));
  Q.x += Q.vx * dt; Q.a += Q.va * dt;
  hull(Q);
  place(Q, dt);
});
export function sinkSkiff(){ const Q = FIELD.deck; if (!Q || Q.gone) return; Q.gone = true; Q.next = 0; Q.side = Math.sign(Q.x - D.x) || 1; S.boom(Q.b.g.position, 1); }
export const skiffSnap = () => { const Q = FIELD.deck; return Q ? [Math.round(Q.x * 100) / 100, Math.round(Q.a * 100) / 100, Q.gone ? 1 : 0] : undefined; };
export function skiffSync(w){
  const Q = FIELD.deck;
  if (!w){ if (Q && !Q.gone) dropSkiff(); return; }
  if (!Q){ if (!w[2]) launchSkiff({ net: true }).want = w; return; }
  Q.want = w; if (w[2]) sinkSkiff();
}
