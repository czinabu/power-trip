// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ENEMY'S PILOTS (flight/fight.js), Kiru Gate's open-space ones. Only a couple press the attack at once; the rest circle
   wide and take a shot when one lines up. One that is out in front of you swings round for your flank instead of meeting you
   nose to nose. Get behind it and it runs, weaving, at about your speed; hold your guns on it and it breaks across your view.
   They have weight, and none flashes past, so a person can keep one in the crosshair. Numbers: PILOT in data/dogfight.js.
   A new manoeuvre sets `des`, the way it wants to go: never its heading. Nothing here draws. */

import * as THREE from 'three';
import { PILOT as P } from '../data/dogfight.js';

const V = () => new THREE.Vector3(), to = V(), hdg = V(), des = V(), pt = V(), side = V(), prev = V(), acc = V(), ax = V(), UP = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion();
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random;

export const newPilot = (T, kind, pos, vel, hp) => ({ T, kind, pos: pos.clone(), vel: vel.clone(), up: new THREE.Vector3(0, 1, 0), hp, max: hp, dead: false, t: R() * 9, seed: R() * 9,
  om: V(), rollV: 0, eye: V().copy(vel).normalize().negate(), aimT: 0, tailT: 5, tailMax: P.tail.time[0] + R() * P.tail.time[1], spd: T.speed, side: R() < 0.5 ? -1 : 1, alt: (R() - 0.5) * 120,
  state: 'engage', stateT: 0, breakCD: 0, breakDir: V(), turned: false, attacker: false, roleT: 0, fireT: 1 + R(), burst: 0, burstT: 0, hurt: '', fleeT: 0, gun: 0, flyby: false });

/* who presses you now: aces always, and as many others as the wave allows, taking turns */
export function takeRoles(foes, W, dt){
  let n = 0, aces = 0; for (const F of foes){ if (F.T.ace) aces++; else if (F.attacker) n++; }
  const most = Math.max(1, W.attackers - (aces ? 1 : 0)), waiting = foes.some(F => !F.attacker);
  for (const F of foes){
    if (F.T.ace) F.attacker = true;
    else if (F.attacker){ F.roleT -= dt; if (F.roleT <= 0 && waiting && F.state !== 'break'){ F.attacker = false; n--; } }
    else if (n < most){ F.attacker = true; F.roleT = (9 + R() * 6) * W.calm; n++; }
  }
}
const acrossOf = (a) => { side.crossVectors(UP, a); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); return side.normalize(); };

/* one pilot, one step. You: { pos, vel, fwd, firing, shown } · W: the wave · avoid(pos, hdg, spd, r, des): bends des round what is in the way, returns how near it is 0..1
   fire(F): one shot leaves now */
export function flyPilot(F, You, W, dt, avoid, fire){
  const T = F.T, ace = T.ace ? 1 : 0; F.t += dt;
  to.copy(You.pos).sub(F.pos); const dist = to.length() || 1; to.multiplyScalar(1 / dist);
  if (F.vel.lengthSq() < 1) F.vel.copy(to).multiplyScalar(T.speed);
  hdg.copy(F.vel).normalize();
  const onMe = -to.dot(You.fwd), aspect = hdg.dot(to), pSpd = You.vel.length(), chased = onMe > 0.88 && dist < 600 && hdg.dot(You.fwd) > 0.2;   // onMe 1: your nose is dead on it · aspect 1: it points straight at you
  const match = () => lim(pSpd * 0.92, T.speed * 0.8, T.speed * 1.45);
  F.eye.lerp(You.fwd, 1 - Math.exp(-dt / P.see)); const seen = -to.dot(F.eye);
  let turn = T.turn * W.turn, spd = T.speed, can = false; F.stateT -= dt; F.breakCD -= dt;
  if (!F.hurt && !T.ace && F.hp <= F.max * P.hurt.at){ F.hurt = R() < P.hurt.charge ? 'charge' : 'run'; F.fleeT = P.hurt.run[0] + R() * P.hurt.run[1]; F.state = 'engage'; F.burst = 0; }
  if (F.hurt) F.fleeT -= dt;
  const tailed = F.tailT > 0 && seen > P.tail.cone && dist < P.tail.range && aspect < P.tail.going;
  if (tailed){ F.tailT -= dt; if (F.tailT <= 0) F.tailT = -P.tail.rest; } else if (F.tailT <= 0){ F.tailT += dt; if (F.tailT > 0) F.tailT = F.tailMax; } else F.tailT = Math.min(F.tailMax, F.tailT + dt * P.tail.back);
  F.aimT = onMe > 0.975 && dist < 620 && You.firing ? F.aimT + dt : Math.max(0, F.aimT - dt * 0.5);
  if (!F.hurt && F.state !== 'break' && F.breakCD <= 0 && F.aimT > P.nerve[ace] * W.calm){   // across your line of sight: a shot to lead, not a vanishing act
    F.state = 'break'; F.aimT = 0; F.stateT = (ace ? 0.8 + R() * 0.5 : 1.1 + R() * 0.7) / Math.max(0.7, W.calm * 0.7 + 0.3); F.turned = false;
    F.breakDir.crossVectors(to, hdg); if (F.breakDir.lengthSq() < 1e-4) F.breakDir.crossVectors(UP, hdg); F.breakDir.normalize(); if (R() < 0.5) F.breakDir.negate();
  }
  if (F.hurt === 'run' && F.fleeT > 0) des.copy(to).negate().addScaledVector(acrossOf(to), Math.sin(F.t * 2.2 + F.seed) * 0.45).normalize();
  else if (F.hurt === 'charge'){
    des.copy(You.pos).addScaledVector(You.vel, Math.min(1, dist / T.boltSpd)).sub(F.pos).normalize(); can = aspect > 0.95; spd = T.speed * 1.3;
    if (dist < 45 + P.hurt.peel * Math.max(0, F.vel.dot(to) - You.vel.dot(to))){ F.hurt = 'run'; F.fleeT = P.hurt.run[0] + R() * P.hurt.run[1]; }
  } else if (F.state === 'break'){
    des.copy(hdg).addScaledVector(F.breakDir, 1.4).normalize(); turn *= P.jink[ace]; spd = T.speed * 1.1;
    if (ace && !F.turned && F.stateT < 0.4){ F.breakDir.negate(); F.turned = true; }
    if (F.stateT <= 0){ F.state = 'engage'; F.breakCD = ((ace ? 1.4 : 2.6) + R() * 1.5) * W.calm; }
  } else if (F.state === 'extend'){ des.copy(hdg).addScaledVector(to, -0.6).normalize(); turn *= 0.6; spd = T.speed * 1.15; if (F.stateT <= 0) F.state = 'engage'; }
  else if (tailed){
    const [wide, rate] = P.weave[ace]; des.copy(to).negate().addScaledVector(acrossOf(to), Math.sin(F.t * rate + F.seed) * wide); des.y += Math.sin(F.t * rate * 0.63 + F.seed * 2) * wide * 0.6; des.normalize(); spd = match();
  } else if (F.attacker){
    if (seen > 0.35 && dist < 520){ side.crossVectors(F.eye, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); pt.copy(You.pos).addScaledVector(F.eye, -150).addScaledVector(side.normalize(), F.side * P.wide); pt.y += F.alt; }
    else pt.copy(You.pos).addScaledVector(You.vel, Math.min(1.2, dist / T.boltSpd));
    des.copy(pt).sub(F.pos).normalize(); can = aspect > 0.95; spd = chased ? match() : dist > 380 ? T.speed * 1.3 : T.speed;
    if (dist < P.near){ F.state = 'extend'; F.stateT = 0.8 + R() * 0.5; }
  } else {   // a wide circle round the fight, and a shot when one lines up
    pt.copy(F.pos).sub(You.pos); pt.y *= 0.4; if (pt.lengthSq() < 1) pt.set(1, 0, 0); pt.normalize(); side.crossVectors(UP, pt).multiplyScalar(F.side);
    des.copy(You.pos).addScaledVector(pt, 300).addScaledVector(side, 180); des.y += F.alt; des.sub(F.pos).normalize(); can = aspect > 0.985; if (chased) spd = match(); else if (dist > 700) spd = T.speed * 1.3;
  }
  if (F.hurt){ spd *= P.hurt.spd; turn *= P.hurt.turn; }
  if (F.hurt !== 'charge'){   // in front of you it keeps its distance, where you can follow; from beside you it goes round behind
    const K = P.keep, c = onMe, off = dist - K.soon * Math.max(0, F.vel.dot(to) - You.vel.dot(to) - K.calm);
    if (off < K.far && c > K.side){ const k = Math.min(1, (K.far - off) / (K.far - K.near)), k2 = Math.min(1, k * 2), r = k2 * (1 - Math.max(0, c));
      des.addScaledVector(to, -Math.max(0, des.dot(to)) * k2 - k * K.push).addScaledVector(You.fwd, -r).addScaledVector(to, -c * r).normalize(); turn *= 1 + 0.3 * k; }
  }
  if (dist > P.zone && aspect < 0.3){ des.lerp(to, Math.min(1, (dist - P.zone) / 250)).normalize(); }   // the fight stays round you
  let roll = P.roll[ace], lead = P.lead; if (avoid(F.pos, hdg, F.spd, T.r, des) > 0){ des.normalize(); turn *= 1.6; roll = P.dodge; lead = 8; }
  // the turn builds up, eases off and swings over into the next one
  const ang = Math.acos(lim(hdg.dot(des), -1, 1)); ax.crossVectors(hdg, des); if (ax.lengthSq() < 1e-8) ax.copy(F.up); F.om.lerp(ax.setLength(Math.min(turn, ang * lead)), 1 - Math.exp(-roll * dt));
  const w = F.om.length(); if (w > 1e-4) hdg.applyQuaternion(_q.setFromAxisAngle(ax.copy(F.om).multiplyScalar(1 / w), w * dt)).normalize();
  spd *= 1 - 0.22 * Math.min(1, ang / 1.3); F.spd += (spd - F.spd) * Math.min(1, 1.6 * dt);
  prev.copy(F.vel); F.vel.copy(hdg).multiplyScalar(F.spd); F.pos.addScaledVector(F.vel, dt);
  // it banks into the turn
  acc.copy(F.vel).sub(prev).multiplyScalar(1 / Math.max(dt, 1e-3)).addScaledVector(UP, 40); acc.addScaledVector(hdg, -acc.dot(hdg));
  F.up.addScaledVector(hdg, -F.up.dot(hdg)); if (F.up.lengthSq() < 1e-6) F.up.set(hdg.y, hdg.z, hdg.x); F.up.normalize();
  if (acc.lengthSq() > 1e-3){ const a = Math.atan2(side.crossVectors(F.up, acc).dot(hdg), F.up.dot(acc)), most = P.bank[ace]; F.rollV += (lim(a * 3.5, -most, most) - F.rollV) * (1 - Math.exp(-6 * dt)); F.up.applyAxisAngle(hdg, F.rollV * dt); }
  // the guns: a burst once begun is finished
  const ready = can && dist < P.reach && aspect > 0.5;
  if (F.burst > 0){ F.burstT -= dt; if (F.burstT <= 0){ F.burst--; F.burstT = T.gap; fire(F, dist); } }
  else { F.fireT -= dt; if (ready && F.fireT <= 0){ F.fireT = (T.fire[0] + R() * T.fire[1]) * W.fire * P.fire; F.burst = T.shots - 1; F.burstT = T.gap; fire(F, dist); } }
  return dist;
}
