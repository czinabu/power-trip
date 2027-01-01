// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE DRILL FIRES BY NUMBERS (data/ways.js drill). They all step on the same beat. Then, for each hero:
     FORM     the line droids march to their places: a rank across the hero's front
     LEVEL    every rifle comes up at once
     COUNT    they fire one after another down the line, then back up it, then down again, each time quicker. A droid's eyes
              flare, with its number, a beat before its shot
     RELOAD   rifles down, all of them, and they stand open
   A shield trooper of theirs stands before the middle of it (front.js), and counts as one of the rank: put him down and it breaks.
   Put one of the rank down, or out of line, and the count breaks: the rest jitter where they stand, then close ranks and
   start over from one. The one with the antenna falls: every droid near it shuts down, and boots again a moment later.
   Modes: v the shield in front · f forming · a levelled (a: its place in the line) · g its eyes flaring (a: the number called) · r reloading ·
   j the count broken · o shut down · q booting */

import { G, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { WAYS } from '../../data/ways.js';
import { diffTellMul } from '../../data/difficulty.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, sparks } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { playerPos } from '../../player/helpers.js';
import { paceOf } from '../../game/twists/kit.js';
import { duelOf } from '../bubble.js';
import { fireAt } from '../fire.js';
import { at, span, flat, bearing, lost, able, aside, going, mode, busy, take, ours, send, release, open, leaveOpen, clearSpot, posture, face, facing, teach } from './kit.js';
import { ringMark, discMark, stripMark, threadMark } from './marks.js';
import { pickFront, putFront, letFront, openFront, beaten, keepFront, enterFront, poseFront, shielded } from './front.js';
import { onMe } from '../damage.js';

const P = WAYS.drill, R = P.rank, O = P.off, CYC = P.beat.step + P.beat.halt;
const line = (e) => e.t.ranged && !e.t.fly && !e.t.sniper && !e.t.grenade && !e.t.officer && !e.t.heavy;
const stepping = () => (G.gt % CYC) < P.beat.step;

/* ---------- the rank ---------- */
const TRY = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3], AWAY = [R.at, R.at - 2.5, R.at + 3];
// a line across the hero's front, on the side these droids are on, with a place for each of them. In a cluttered room there
// may be no room for that anywhere: then the longest line there is room for
function placeRank(hp, m){
  let sx = 0, sz = 0, best = null;
  for (const e of m){ const b = bearing(e.group.position, hp); sx += Math.sin(b); sz += Math.cos(b); }
  const b = Math.atan2(sx, sz), n = m.length;
  for (const d of AWAY) for (const off of TRY){
    const a = b + off, cx = hp.x + Math.sin(a) * d, cz = hp.z + Math.cos(a) * d, px = Math.cos(a), pz = -Math.sin(a), row = [];
    for (let i = -1; i <= n; i++){   // (and one place more at either end)
      const k = (i - (n - 1) / 2) * R.gap, x = cx + px * k, z = cz + pz * k;
      row.push(clearSpot(x, z, hp, 0.7) ? { x, z } : null);
    }
    for (const s of [1, 0, 2]){ const spots = row.slice(s, s + n); if (spots.every(Boolean)) return { spots, px, pz }; }
    let run = [];
    for (const c of row){ run = c ? [...run, c] : []; if (run.length >= R.min && run.length > (best ? best.spots.length : 0)) best = { spots: run, px, pz }; }
  }
  return best;
}
const stand = (e) => { if (lost(e)) return; if (e.wayBusy) release(e); mode(e, ''); };   // out of the rank, back to its own business
// each droid its place, so that no two have to cross (no room for all of them: the nearest)
function assign(K, pl, hp){
  K.m.sort((a, b) => flat(a.group.position, hp) - flat(b.group.position, hp));
  for (const e of K.m.splice(pl.spots.length)) stand(e);
  K.m.sort((a, b) => (a.group.position.x * pl.px + a.group.position.z * pl.pz) - (b.group.position.x * pl.px + b.group.position.z * pl.pz));
  K.m.forEach((e, i) => send(e, pl.spots[i].x, pl.spots[i].z, { pace: 1.4, near: 0.3, round: false, face: true }));
}
function shieldIn(hp, list){ const w = pickFront(list, hp, P.front.reach, 1, shielded)[0]; if (w) putFront(w); return w || null; }
function form(S, hp, list){
  const C = list.filter(e => line(e) && able(e, true) && flat(e.group.position, hp) < R.reach).sort((a, b) => flat(a.group.position, hp) + aside(a, 6) - flat(b.group.position, hp) - aside(b, 6)).slice(0, R.most);
  if (C.length < R.min) return false;
  const pl = placeRank(hp, C);
  if (!pl) return false;
  C.length = pl.spots.length;
  S.K = { st: 'form', t: 0, again: 0.5, m: C };
  S.K.w = shieldIn(hp, list);
  for (const e of C){ busy(e); mode(e, 'f'); }
  assign(S.K, pl, hp);
  return true;
}
const there = (e, r) => e.waySpot && flat(e.group.position, e.waySpot) < r;
function disband(S, cd){ letFront(S.K.w); for (const e of S.K.m) if (!lost(e)){ if (e.wayBusy) release(e); if (e.wm === 'f' || e.wm === 'a' || e.wm === 'g') mode(e, ''); } S.K = null; S.cd = cd; }
// the shield before the middle of them. False: he has been put out of it
function shield(K, hp){
  const w = K.w;
  if (!w || !w.fronts) return true;
  if (beaten(w, true)){ letFront(w); return false; }
  let x = 0, z = 0; for (const e of K.m){ const q = e.waySpot || e.group.position; x += q.x / K.m.length; z += q.z / K.m.length; }
  keepFront(w, { x, z }, hp, P.front.at, P.front);
  return true;
}
function forming(dt, hero, S, list){
  const K = S.K, hp = hero.pos;
  if (!K.w) K.w = shieldIn(hp, list);
  shield(K, hp);
  K.t += dt;
  for (let i = K.m.length - 1; i >= 0; i--) if (!going(K.m[i]) || !K.m[i].waySpot) stand(K.m.splice(i, 1)[0]);   // (no place any more: set alight, or taken for something else)
  if (K.m.length < R.min) return disband(S, 1.5);
  if ((K.again -= dt) <= 0){   // (the hero has moved: another place for it)
    K.again = 0.5;
    if (K.m.some(e => { const d = flat(e.waySpot, hp); return d < 6 || d > R.at + 6 || !clearSpot(e.waySpot.x, e.waySpot.z, hp, 0.5); })){ const pl = placeRank(hp, K.m); if (pl) assign(K, pl, hp); else return disband(S, 1.5); }
  }
  const all = K.m.every(e => there(e, R.near));
  if (!all && K.t < R.form) return;
  const in_ = K.m.filter(e => there(e, all ? R.near : 1.6));
  if (in_.length < R.min) return disband(S, 1.5);
  for (const e of K.m) if (!in_.includes(e)) stand(e);
  K.m = in_;
  K.st = 'count'; K.t = 0; K.n = 0; K.pass = 0; K.i = 0; K.wait = R.present * diffTellMul(); K.flare = false;
  K.hp = K.m.map(e => e.hp);
  K.m.forEach((e, i) => { take(e); mode(e, 'a', i + 1); });
}
function counting(dt, hero, S){
  const K = S.K, n = K.m.length;
  const bad = K.m.findIndex((e, i) => !ours(e) || K.hp[i] - e.hp >= e.maxHp * R.breakAt);
  if (bad >= 0 || !shield(K, hero.pos)) return broken(S, bad);
  for (const e of K.m) face(e, hero.pos, dt, 3);
  const e = K.m[K.pass % 2 ? n - 1 - K.i : K.i];
  K.wait -= dt;
  if (!K.flare && K.wait <= R.flash){ K.flare = true; mode(e, 'g', K.n + 1); }
  if (K.wait > 0) return;
  // ahead of where the hero is running, by more of it each time down the line
  const v = paceOf(hero), p = e.group.position, T = flat(p, hero.pos) / (e.t.boltSpeed || 21) * (R.lead[K.pass] ?? 1);
  e.shotAt = G.gt;
  fireAt(e, V3(hero.pos.x + v.x * T, hero.pos.y, hero.pos.z + v.z * T), 0, !!duelOf(hero), R.dmg);
  mode(e, 'a', K.m.indexOf(e) + 1);
  K.flare = false; K.n++;
  if (++K.i >= n){ K.i = 0; K.pass++; }
  const passes = at(R.passes);
  if (K.pass >= passes.length || (K.i === 0 && K.n + n > R.shots)){   // the last of them: they reload together
    letFront(K.w);
    for (const o of K.m){ open(o, R.reload); mode(o, 'r', 0, R.reload); }
    S.K = null; S.cd = R.reload + span(R.every);
    return;
  }
  K.wait += passes[K.pass];
}
function broken(S, bad){
  const K = S.K, J = at(R.jitter);
  openFront(K.w, J);
  K.m.forEach((e, i) => {
    if (lost(e)) return;
    if (i === bad && e.state !== 'sig'){ release(e); mode(e, ''); return; }
    open(e, J, true); mode(e, 'j', 0, J);
  });
  S.K = null; S.cd = J + R.again;
}

/* ---------- shut down ---------- */
const TAKES = { chase: 1, recover: 1, windup: 1, strike: 1, stagger: 1, lungewind: 1, gear: 1, sig: 1, order: 1 };
function shut(e, dt){
  e.offT -= dt;
  if (e.offT <= 0){
    e.offT = 0;
    if (ours(e)){ if (e.wm === 'o'){ mode(e, 'q'); e.offT = -1; e.bootT = O.boot; } } else if (e.wm === 'o') mode(e, '');
    return;
  }
  if (e.state !== 'sig' && TAKES[e.state]) take(e);   // (knocked about while it is off: it goes back to standing there)
  if (e.state === 'sig'){ if (e.wm !== 'o') mode(e, 'o'); leaveOpen(e, e.offT); }
}
function boot(e, dt){
  if (!ours(e) || (e.bootT -= dt) <= 0){ e.offT = 0; release(e, 0.1); if (e.wm === 'q') mode(e, ''); }
}

/* ---------- drawn on every screen ---------- */
const CALL = ['FORM RANK.', 'BY THE NUMBERS.', 'RANK AND FILE. MOVE.'], LEVEL = ['LEVEL.', 'PRESENT.', 'TAKE AIM.'];
let calls = 0, saidAt = {}, stepWas = false;
const once = (k, gap = 1) => { if (saidAt[k] != null && G.gt - saidAt[k] < gap && G.gt >= saidAt[k]) return false; saidAt[k] = G.gt; return true; };
const near = (p) => { const q = playerPos(); return Math.max(0, 1 - Math.hypot(p.x - q.x, p.z - q.z) / 34); };
const caller = (e) => enemies.find(o => o.way === 'drill' && o.t.officer && !o.dead && !o.converted && o.wm !== 'o' && flat(o.group.position, e.group.position) < O.radius) || e;
const muzzle = V3(0, 0, 0), far = V3(0, 0, 0);
export const drill = {
  radius: O.radius,
  fresh: () => ({ cd: R.first, K: null }),
  update(dt, hero, list, S, may){
    const step = stepping();
    for (const e of list){
      if (e.offT > 0) shut(e, dt); else if (e.offT < 0) boot(e, dt);
      if (!e.t.fly) e.wayPace = step ? P.beat.pace : 0;
    }
    if (S.K){ if (S.K.st === 'form') forming(dt, hero, S, list); else counting(dt, hero, S); return; }
    if (!may || duelOf(hero) || list.length < R.min) return;
    if ((S.cd -= dt) > 0) return;
    if (!form(S, hero.pos, list)) S.cd = 0.8;
  },
  leader(e, close, all){
    for (const S of all) if (S.K) disband(S, O.time + 1); else S.cd = Math.max(S.cd, O.time + 1);
    for (const o of close) if (!o.t.fly && o !== e) o.offT = O.time + rand(0, 0.3);
    return true;
  },
  drop(e){ e.offT = 0; },
  enter(e, m, was){
    const g = e.group, p = g.position;
    if (m === 'v') enterFront(e, P);
    else if (m === 'f'){ if (once('f', 2)){ teach('drill'); bark(caller(e).group, CALL[calls++ % CALL.length], { color: P.css }); event('muster', caller(e).group.position); } }
    else if (m === 'a' && was !== 'g'){ if (once('a')){ bark(caller(e).group, LEVEL[calls % LEVEL.length], { color: P.css }); SFX.rankUp(V3(p.x, p.y + 1.5, p.z), onMe(e)); } groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 1.2, 0.35, 0.7); }
    else if (m === 'g'){ floater(V3(p.x, p.y + 2.35, p.z), 'NO. ' + e.wa, '#eafaff', 'minor'); SFX.count(V3(p.x, p.y + 1.5, p.z), e.wa, onMe(e)); burst(V3(p.x + Math.sin(g.rotation.y) * 0.25, p.y + 1.9 * g.scale.y, p.z + Math.cos(g.rotation.y) * 0.25), 0xffffff, 3, 2, 1, 0.5); }
    else if (m === 'r'){ if (once('r')){ bark(caller(e).group, 'RELOAD.', { color: P.css }); event('rifles', p); } }
    else if (m === 'j'){
      sparks(V3(p.x, p.y + 1.5, p.z), P.col, 5, 6, { life: 0.4 });
      if (once('j')){ floater(V3(p.x, p.y + 2.5, p.z), 'THE COUNT BREAKS', '#ffe27a', 'key'); SFX.reward(1); event('fade', p); event('flicker', p); }
    } else if (m === 'o'){
      sparks(V3(p.x, p.y + 1.8, p.z), P.col, 5, 5, { life: 0.4 });
      if (once('o', 2)){ floater(V3(p.x, p.y + 2.5, p.z), 'THEY SHUT DOWN', '#ffe27a', 'key'); SFX.reward(1); event('failing', p, { k: 0.8 }); }
    } else if (m === 'q'){ groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 1.3, 0.4, 0.7); if (once('q')) event('power', p, { k: 0.6 }); }
  },
  pose(e, m, dt, t){
    const u = e.group.userData, p = e.group.position, lit = u.bodyMat && !(e.flash > 0);
    if (m === 'v') poseFront(e, P);
    posture(e, { stoop: m === 'f' ? 0.45 : m === 'r' ? 0.6 : m === 'o' ? 1 : m === 'q' ? Math.max(0, 1 - t / O.boot) : 0, slack: m === 'o' ? 1 : 0 });
    if (u.eye) u.eye.visible = !(m === 'o' || (m === 'q' && Math.sin(t * 60) < 0));   // (its eyes are out)
    if (!lit) return;
    if (m === 'a' || m === 'g'){ u.bodyMat.emissive.setHex(P.col); u.bodyMat.emissiveIntensity = Math.max(u.bodyMat.emissiveIntensity, m === 'g' ? 1.6 : 0.22); }
    if (u.eye){ const s = m === 'g' ? 2.2 : 1; u.eye.scale.set(u.eyeBase.x * s, u.eyeBase.y * s, u.eyeBase.z); }
    if (m === 'j'){ e.group.rotation.y += Math.sin(G.gt * 47 + e.nid) * 0.09; if (Math.random() < dt * 8) sparks(V3(p.x, p.y + rand(1, 1.9), p.z), P.col, 2, 4, { life: 0.3, size: 0.4 }); }
    if (m === 'o' && Math.random() < dt * 2) sparks(V3(p.x, p.y + 1.7, p.z), P.col, 2, 3, { life: 0.3, size: 0.4 });
  },
  // the line under the rank, a pad under each in it, the sight of the one whose turn it is; and their one footfall
  frame(){
    let a = null, b = null, any = 0, walks = null, lv = false;
    for (const e of enemies){
      if (e.dead || e.converted || e.way !== 'drill') continue;
      if (e.legs && Math.hypot(e.legs.vx, e.legs.vz) > 1){ const k = near(e.group.position); if (k > any){ any = k; walks = e.group.position; } }
      if (e.wm !== 'a' && e.wm !== 'g') continue;
      lv = true;
      const p = e.group.position, up = e.wm === 'g', y = e.group.rotation.y, s = e.group.scale.y;
      ringMark(p, up ? 0.95 : 0.72, up ? 0xffffff : P.col);
      if (up){
        discMark(p, 0.8, P.col, 0.75);
        const h = facing(e, R.at + 8), d = h ? flat(h.pos, p) - 0.5 : R.at;
        muzzle.set(p.x + Math.sin(y) * 0.9, p.y + 1.42 * s, p.z + Math.cos(y) * 0.9); far.set(p.x + Math.sin(y) * d, (h ? h.pos.y : p.y) + 1.25, p.z + Math.cos(y) * d);
        if (d > 1.5) threadMark(muzzle, far, 0.022, 0x2aa8ff, 0.85);
      }
      if (!a){ a = b = e; continue; }
      // the two furthest apart are its ends
      const d = flat(a.group.position, b.group.position), da = flat(e.group.position, a.group.position), db = flat(e.group.position, b.group.position);
      if (da > d && da >= db) b = e; else if (db > d) a = e;
    }
    const step = stepping();
    if (!step && stepWas && walks) event('tramp', walks);   // (as the step comes down: at its start they are still standing)
    stepWas = step;
    if (lv && a !== b){
      const p = a.group.position, q = b.group.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
      stripMark(V3(p.x - dx / l * 0.9, p.y, p.z - dz / l * 0.9), V3(q.x + dx / l * 0.9, q.y, q.z + dz / l * 0.9), 0.2, P.col, 0.75 + 0.2 * Math.sin(G.gt * 8));
    }
  },
};
