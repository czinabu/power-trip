// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE PURGE HUNTS IN PAIRS (data/ways.js purge). One pair at a time on each hero:
     CLOSE   the two of them run round to the hero's two sides, opposite each other
     PLANT   both stop dead: a red line from each, through the hero and out the far side (the lancer's lunge,
             enemies/tactics.js, with its own numbers: e.lungeK), and everybody else holds their blows
     RUN     they come down the lines at once. Nobody there, and they meet in the middle
   Knock one out of it before it goes and the other loses its nerve. Their officer falls: they go wild instead of running.
   A brute or a shield trooper of theirs goes for the hero's front as they set out (front.js), and his fall unnerves them both.
   Modes: v in front · c closing · p planted (then running) · n lost its nerve · x they have run into each other · w wild */

import { G } from '../../state.js';
import { V3 } from '../../utils.js';
import { WAYS } from '../../data/ways.js';
import { diffTellMul } from '../../data/difficulty.js';
import { tellFx } from '../../fx/tells.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { duelOf } from '../bubble.js';
import { damageEnemy } from '../damage.js';
import { endLunge } from '../tactics.js';
import { span, flat, wrap, bearing, lost, able, aside, going, mode, busy, send, release, open, leaveOpen, clearSpot, teach } from './kit.js';
import { ringMark } from './marks.js';
import { pickFront, putFront, letFront, beaten, enterFront, poseFront, bulk, shielded } from './front.js';

const P = WAYS.purge;
// who goes, and how gladly: metres of a longer way round a sword is worth over a rifle
const GOES = { grunt: 0, lancer: 1, blaster: 5 };
// how far out one can stand at your side, on this bearing (0: nowhere). Both ends of a line through you: is there room?
const sideAt = (hp, a) => P.side.find(r => clearSpot(hp.x + Math.sin(a) * r, hp.z + Math.cos(a) * r, hp)) || 0;
const axisOk = (hp, a) => !!sideAt(hp, a) && !!sideAt(hp, a + Math.PI);
const TRY = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35];

function pickPair(hp, list, f){
  const C = [];
  for (const e of list){
    if (GOES[e.type] == null || !able(e) || e === f) continue;
    const d = flat(e.group.position, hp);
    if (d < P.reach) C.push({ e, d, b: bearing(e.group.position, hp), w: d + GOES[e.type] + aside(e, 6) });
  }
  if (C.length < 2) return null;
  C.sort((a, b) => a.w - b.w); C.length = Math.min(C.length, 6);
  const pairs = [];
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++){
    // the line through the hero that has each of them going round the same amount, the short way
    const a = C[i], b = C[j], diff = wrap(b.b - a.b), s = diff >= 0 ? 1 : -1, half = (Math.PI - Math.abs(diff)) / 2;
    pairs.push({ a: a.e, b: b.e, s, axis: a.b - s * half, cost: half * 2 * P.side[0] + Math.abs(a.d - P.side[0]) + Math.abs(b.d - P.side[0]) + a.w - a.d + b.w - b.d });
  }
  pairs.sort((a, b) => a.cost - b.cost);
  // (somebody holds the hero's front: from him, the two sides, each of them the nearer one)
  if (f) for (const o of pairs.slice(0, 3)) for (const off of TRY){
    let axis = bearing(f.group.position, hp) + Math.PI / 2 + off;
    if (!axisOk(hp, axis)) continue;
    const ba = bearing(o.a.group.position, hp), bb = bearing(o.b.group.position, hp);
    if (Math.abs(wrap(axis - ba)) + Math.abs(wrap(axis + Math.PI - bb)) > Math.abs(wrap(axis + Math.PI - ba)) + Math.abs(wrap(axis - bb))) axis += Math.PI;
    return { a: o.a, b: o.b, s: Math.sign(wrap(ba - axis)) || 1, axis };
  }
  for (const o of pairs.slice(0, 3)) for (const off of TRY) if (axisOk(hp, o.axis + off)) return { a: o.a, b: o.b, s: o.s, axis: o.axis + off };
  return null;
}
// one of the big ones who is at your front already, with a blow of his own on the way: he goes on with it, and is the one they go by
const inFace = (list, hp) => list.find(e => bulk(e) && !e.wayBusy && (e.state === 'windup' || e.state === 'strike') && flat(e.group.position, hp) < P.front.fight + 1);
const twoOf = (H, fn) => { fn(H.a, H.b); fn(H.b, H.a); };
// the pause before the next pair. (Their officer fell with one still out: hardly any, or those gone wild would never hunt)
function pause(S, cd){ S.H = null; S.cd = G.gt < (S.wild || 0) ? P.wild.next : cd; S.wild = 0; }
function letGo(S, cd){
  letFront(S.H.f);
  twoOf(S.H, (e) => { if (lost(e)) return; if (e.wayBusy) release(e); if (e.wm === 'c' || e.wm === 'p') mode(e, ''); e.lungeK = null; });
  pause(S, cd);
}
const start = (S, H) => {
  S.H = Object.assign(H, { st: 'close', t: 0, bad: 0 });
  twoOf(H, (e, o) => { busy(e); mode(e, 'c', o.nid); });
};

// a blow that only rocks one of them doesn't call it off (a squad's stray bolts would never let a pair set out): the two wait
// for it. Knocked down, thrown or taken hold of, and it is off
const rocked = (e) => !lost(e) && !e.converted && !e.flee && e.state === 'stagger';
function closing(dt, hp, S){
  const H = S.H, { a, b, f } = H, ra = rocked(a), rb = rocked(b);
  if (f){
    if (beaten(f, H.held)){   // the one they were counting on: neither will go
      twoOf(H, (e) => { if (!lost(e) && going(e)){ open(e, P.nerve); mode(e, 'n', 0, P.nerve); } });
      return letGo(S, span(P.every));
    }
    // (there, he fights: the next turn is his, and until the two of them plant that is one blow like any other)
    const d = flat(f.group.position, hp), k = P.front.at / (d || 1);
    if (d < P.front.fight || !f.fronts){ if (f.fronts){ letFront(f); mode(f, 'v', 0, 1.6); } f.wayNext = G.gt + 0.5; }
    else send(f, hp.x + (f.group.position.x - hp.x) * k, hp.z + (f.group.position.z - hp.z) * k, { pace: P.front.pace, near: 0.35, round: false, face: false });
  }
  if ((!going(a) && !ra) || (!going(b) && !rb)) return letGo(S, P.again);
  if (ra || rb){ if ((H.rocked = (H.rocked || 0) + dt) > P.rocked) letGo(S, P.again); return; }
  H.t += dt;
  if (axisOk(hp, H.axis)) H.bad = 0;
  else if ((H.bad += dt) > 0.25){   // (the hero has moved: a wall where one of them was to stand. They keep coming while they look for another)
    const off = TRY.find(o => axisOk(hp, H.axis + o));
    if (off != null){ H.axis += off; H.bad = 0; } else if (H.bad > P.patient) return letGo(S, P.again);
  }
  const put = (e, ang, turn) => { const r = sideAt(hp, ang) || P.side[0]; send(e, hp.x + Math.sin(ang) * r, hp.z + Math.cos(ang) * r, { pace: P.pace, near: 0.6, round: true, face: true, turn }); };
  put(a, H.axis, -H.s); put(b, H.axis + Math.PI, H.s);
  const pa = a.group.position, pb = b.group.position, da = flat(pa, hp), db = flat(pb, hp);
  const apart = Math.abs(wrap(bearing(pa, hp) - bearing(pb, hp))), inBand = Math.min(da, db) > P.band[0] && Math.max(da, db) < P.band[1];
  const there = flat(pa, a.waySpot) < P.near && flat(pb, b.waySpot) < P.near;
  if (there || (inBand && (apart > P.square || (H.t > P.closeT && apart > P.loose)))) plant(S);
  else if (H.t > P.closeT) letGo(S, P.again);
}
function plant(S){
  const H = S.H, K = { ...P.charge, tell: P.charge.tell * diffTellMul() };
  H.st = 'run'; H.t = 0; letFront(H.f);
  twoOf(H, (e, o) => {
    e.waySpot = null; e.mv && (e.mv.x = e.mv.z = 0);
    e.lungeK = K; e.lungeDir = { x: 0, z: 1 }; e.lungeHit = false; e.lungeLocked = false; e.lungeLen = 0;
    e.state = 'lungewind'; e.st = K.tell;
    mode(e, 'p', o.nid);
    tellFx('parry', e.group.position, 2.6);
  });
}
const RUNS = { lungewind: 1, lunge: 1 };
const crashTime = 1.4;
function running(dt, S){
  const H = S.H, { a, b } = H;
  H.t += dt;
  const A = !lost(a) && RUNS[a.state], B = !lost(b) && RUNS[b.state];
  if (A && B){
    if (a.state === 'lunge' && b.state === 'lunge' && !a.lungeLand && !b.lungeLand && meet(H)) return crash(S);
    if (H.t > 4) return letGo(S, span(P.every));   // (never: a hitch, a frozen one)
    return;
  }
  // one of them was knocked out of it before it went: the other won't go alone
  const left = A ? a : B ? b : null;
  if (left && left.state === 'lungewind'){
    endLunge(left); left.lungeK = null; left.wayBusy = false;
    open(left, P.nerve); mode(left, 'n', 0, P.nerve);
    S.H.a = S.H.b = left === a ? b : a;
    return letGo(S, span(P.every));
  }
  if (!left) letGo(S, span(P.every));
}
// have they met, some time in this frame's step? (each comes at the other at twice the speed of a charge)
function meet(H){
  const p = H.a.group.position, q = H.b.group.position, x = q.x - p.x, z = q.z - p.z, X = H.rx ?? x, Z = H.rz ?? z;
  H.rx = x; H.rz = z;
  const dx = x - X, dz = z - Z, l = dx * dx + dz * dz, k = l > 1e-6 ? Math.min(1, Math.max(0, -(X * dx + Z * dz) / l)) : 1;
  return Math.hypot(X + dx * k, Z + dz * k) < P.crash.r;
}
function crash(S){
  const { a, b } = S.H;
  twoOf(S.H, (e, o) => {
    endLunge(e); e.lungeK = null;
    open(e, P.crash.open, true); mode(e, 'x', o.nid, crashTime);
  });
  pause(S, span(P.every));
  for (const [e, o] of [[a, b], [b, a]]){
    const p = e.group.position, d = V3(p.x - o.group.position.x, 0, p.z - o.group.position.z);
    if (d.lengthSq() < 1e-4) d.set(0, 0, 1);
    damageEnemy(e, e.maxHp * P.crash.hurt, d.normalize(), 6, false, false, { launch: false });
  }
}

/* ---------- drawn on every screen ---------- */
const SPLIT = ['SPLIT! TAKE ITS OTHER SIDE!', 'BOTH SIDES!', 'BOX THEM IN!', 'GO ROUND! ON MY MARK!'];
let line = 0, wildAt = -9;
export const purge = {
  radius: P.wild.radius,
  fresh: () => ({ cd: P.first, H: null }),
  update(dt, hero, list, S, may){
    const hp = hero.pos;
    for (const e of list) if (e.wildT > 0){
      e.wildT -= dt; e.wayPace = P.wild.pace; leaveOpen(e, 0.1);
      if (e.wildT <= 0){ if (e.wm === 'w') mode(e, ''); } else if (!e.wm) mode(e, 'w');
    }
    if (S.H){
      if (S.H.st === 'close') closing(dt, hp, S); else running(dt, S);
      if (S.H && S.H.st === 'run') for (const e of list) if (e !== S.H.a && e !== S.H.b && flat(e.group.position, hp) < P.hold) e.wayHold = true;
      return;
    }
    let n = 0;
    for (const e of list) if (GOES[e.type] != null && flat(e.group.position, hp) < P.reach) n++;
    if (n < 2 || !may || duelOf(hero)){ S.cd = Math.max(S.cd, 1); return; }
    if ((S.cd -= dt) > 0) return;
    const f = inFace(list, hp) || pickFront(list, hp, P.front.reach)[0], H = pickPair(hp, list, f);
    if (H){ H.f = f; if (f){ H.held = shielded(f); if (able(f)) putFront(f); else mode(f, 'v', 0, 1.6); } start(S, H); } else S.cd = 0.6;
  },
  // NO RETREAT: they come on wide open, and hunt at once
  leader(e, near, all){
    for (const o of near) o.wildT = P.wild.time;
    for (const S of all){ S.cd = Math.min(S.cd, P.wild.next); S.wild = S.H ? G.gt + P.wild.time : 0; }
    return true;
  },
  enter(e, m, was){
    const g = e.group, p = g.position;
    if (m === 'v') enterFront(e, P);
    else if (m === 'c'){
      teach('purge');
      if (!(e.wa > e.nid)){ bark(g, SPLIT[line++ % SPLIT.length], { color: P.css }); event('radio', p); }   // (one of the two calls it)
    } else if (m === 'p'){ groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 2.2, 0.4, 0.9); event('whirl', p); }
    else if (m === 'n') floater(V3(p.x, p.y + 2.3, p.z), 'LOSES ITS NERVE', '#ffe27a');
    else if (m === 'x'){
      burst(V3(p.x, p.y + 1.3, p.z), 0xffd9a0, 12, 8, 4);
      if (!(e.wa > e.nid)){ floater(V3(p.x, p.y + 2.5, p.z), 'THEY RUN INTO EACH OTHER', '#ffe27a', 'key'); groundRing(V3(p.x, p.y + 0.06, p.z), 0xffe27a, 3.4, 0.4, 0.9); SFX.reward(1); SFX.knock(p, 'armor', 1.2, 0.75); event('fallen', p); G.shake = Math.max(G.shake, 0.35); }
    } else if (m === 'w' && was !== 'c' && was !== 'p' && G.gt - wildAt > 3){
      wildAt = G.gt; bark(g, 'NO RETREAT!', { color: P.css }); floater(V3(p.x, p.y + 2.5, p.z), 'THEY GO WILD', '#ffe27a'); SFX.cry(e);
    }
  },
  pose(e, m, dt, t){
    if (!m) return;
    if (m === 'v') return poseFront(e, P);
    const u = e.group.userData, p = e.group.position;
    // eyes and plates lit red: hunting (a slow beat), wild (a fast one)
    if ((m === 'c' || m === 'w') && u.bodyMat && !(e.flash > 0)){ u.bodyMat.emissive.setHex(P.col); u.bodyMat.emissiveIntensity = Math.max(u.bodyMat.emissiveIntensity, 0.22 + 0.2 * Math.sin(t * (m === 'w' ? 16 : 9))); }
    if (m === 'c' || (m === 'p' && e.state !== 'lunge')) ringMark(p, 1 + 0.12 * Math.sin(t * 14), P.col);   // (the two of them: who is coming round)
  },
};
