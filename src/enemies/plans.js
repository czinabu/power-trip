// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* GROUP PLANS (data/plans.js: what each is, and every number). Whoever runs the foes runs this, once a frame, before they
   think: one group for each hero, of the ones after him, and one plan at a time for it.

     updatePlans     who is in each group, what it is up to, and how bold it is
     planCalled      the caller's arm has been up long enough (enemies/tactics.js updateOrder)
     planOn          is a plan being called or carried out against this hero? (the officer keeps his own orders for after)
     planBear        the way round to come at him, for a blade given its turn (tactics.js assignApproach)
     planSide        ...and for one still waiting for it (enemies/ai.js, the ring)
     ringMul, gapMul how near they wait, and how soon the next steps in (ai.js, director.js) · e.closeIn: the gunners (firing.js)
     drawPlans       every screen, after the foes are posed: the shout, the kneeling, from its letter alone (e.pl)

   A foe with a part to play is moved by the same fields as one of a side with its own way of fighting (enemies/ways.js):
   e.waySpot where it is sent, e.wayBusy no turn and no blow of its own, e.wayHold it holds its fire. Those sides never
   plan (e.way), so the two never meet. */

import { G, enemies, player } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { PLANS, CALLS } from '../data/plans.js';
import { FOE_COST } from '../data/lineups.js';
import { players, huntable } from '../player/players.js';
import { maxHp } from '../player/helpers.js';
import { squadIn } from '../allies/squad.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { S as SFX } from '../audio/sfx.js';
import { foeTipToast } from '../game/upgrades.js';
import { segBlockedTall } from '../world/collision.js';
import { duelOf, roomOf } from './bubble.js';
import { breakLine, routed } from './rout.js';
import { inLine } from './line.js';
import { supportHeading } from './group-pressure.js';
import { tacticsRamp, lineTrooper } from './tactics.js';
import { at, span, flat, wrap, bearing, heroOf, lost, able, send, release, leaveOpen, clearSpot, busy } from './ways/kit.js';

const groups = new Map();   // hero → what the ones after him are up to
const fresh = () => ({ cd: span(PLANS.first), P: null, last: '', top: 0, seen: new WeakSet(), fell: false, away: 0, back: 0, push: false, L: [] });
let clock = 0;

/* ---------- who ---------- */
const plays = (e) => !e.way && !e.net && !e.dead && !e.converted && !e.champion && !e.warbringer && !e.fin && !e.finId && !e.boss && !e.named && !e.t.beast && !e.t.bomber
  && !e.raid && !e.saddle && !e.swept && !e.dummy && !e.aiHold && !e.sparring && !e.rooted && !e.hand && !e.civHunt && !e.hyper && !e.pick && !e.t.kit && !inLine(e)
  && !(e.patrol && !e.patrol.alert) && !e.calm && !routed(e) && !(e.panicT > G.gt) && !(e.aweT > G.gt) && e.state !== 'spawn' && !OUT[e.state];
const OUT = { ragdoll: 1, fade: 1, yield: 1, spared: 1, held: 1, grasped: 1 };
const DOWN = { stagger: 1, knockdown: 1, getup: 1, ragdoll: 1, stasis: 1, grasped: 1, fade: 1, yield: 1, spared: 1, held: 1, lock: 0 };
const after = (e, h) => heroOf(e) === h && flat(e.group.position, h.pos) < PLANS.near && (!e.goal || flat(e.group.position, h.pos) <= e.goal.aggro);
const cost = (e) => (FOE_COST[e.type] || 1) * (e.elite ? 1.3 : 1);
const gun = (e) => lineTrooper(e.t) && !e.t.fly;
const duellist = (e) => !!e.ff;
const big = (e) => (e.t.heavy || (e.t.shield && !e.shieldBroken)) && !e.t.ranged;
const blade = (e) => !e.t.ranged && !duellist(e) && !big(e);
const at0 = (e) => e.group.position;

/* ---------- a part in it ---------- */
function part(e, role, o){ e.groupPart = Object.assign({ role }, o); }
// back to its own business
function let_(e){
  if (!e.groupPart) return;
  e.groupPart = null; e.closeIn = 0;
  if (e.pl === 'k') e.pl = '';
  if (e.wayBusy || e.waySpot) release(e);
  e.wayHold = false;
}
// somewhere to stand by (x, z), as near to it as there is room: nothing, and it stays as it is
function stand(e, x, z, hp, o){
  if (clearSpot(x, z, hp, 0.8)){ send(e, x, z, o); return true; }
  for (const k of [0.8, 0.6]){ const qx = hp.x + (x - hp.x) * k, qz = hp.z + (z - hp.z) * k; if (flat({ x: qx, z: qz }, hp) > 4 && clearSpot(qx, qz, hp, 0.8)){ send(e, qx, qz, o); return true; } }
  e.waySpot = null;
  return false;
}
// a spot `d` metres further off from him than it is now, behind something if there is anything
function awaySpot(e, hp, d){
  const p = at0(e), b = bearing(p, hp), r = flat(p, hp) + d;
  // (beside the others, never on top of one: each where he is, or is on his way to)
  const mates = enemies.filter(o => o !== e && !o.dead && !o.converted && !o.t.fly).map(o => o.groupPart && o.groupPart.to || o.firing || at0(o));
  let best = null, bs = Infinity;
  for (const a of [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2]) for (const q of [r, r - 2]){
    const x = hp.x + Math.sin(b + a) * q, z = hp.z + Math.cos(b + a) * q, open = clearSpot(x, z, hp, 0.8), hid = !open && clearSpot(x, z, { x, y: hp.y, z }, 0.8) && !!segBlockedTall(x, z, hp.x, hp.z, hp.y + 1.45);
    if (!open && !hid) continue;
    const s = Math.abs(a) * 2 + (r - q) * 0.5 - (hid ? 1.5 : 0) + (mates.some(m => flat(m, { x, z }) < PLANS.back.apart) ? 4 : 0);
    if (s < bs){ bs = s; best = { x, z }; }
  }
  return best;
}

// where they can stand round a duel: the places nearest to his way out, away from the duellist, one more than there are of them
const ringSpot = (m, a, R) => ({ x: m.x + Math.sin(a) * R, z: m.z + Math.cos(a) * R });
function places(d, hp, n){
  const K = PLANS.cordon, m = { x: (d.x + hp.x) / 2, y: hp.y, z: (d.z + hp.z) / 2 }, mid = wrap(bearing(d, hp) + Math.PI), out = [];
  for (let i = 0; i < 9 && out.length < Math.min(n, 6) + 1; i++){
    const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * K.step, q = ringSpot(m, mid + off, K.ring);
    if (clearSpot(q.x, q.z, m, 0.8)) out.push(off);
  }
  return out.sort((a, b) => a - b).map(o => mid + o);
}

/* ---------- which ---------- */
function fits(S, h, L){
  const D = duelOf(h), hp = h.pos;
  if (roomOf(h)) return null;
  const key = D && D.foe || L.find(e => duellist(e) && e.token && flat(at0(e), hp) < PLANS.cordon.duel);
  const others = L.filter(e => e !== key && !duellist(e) && !e.t.fly);
  if (key){
    if (!L.includes(key) || !duellist(key) || flat(at0(key), hp) > PLANS.cordon.duel || others.length < 2) return null;   // (somebody with a name has him, or nobody to stand round it)
    return places(at0(key), hp, others.length).length > 2 ? { id: 'cordon', key: [key], w: 'c' } : null;
  }
  if (L.some(duellist)) return null;   // (a duellist on his way: the duel comes first)
  const out = [], lead = L.filter(big).filter(e => able(e)).sort((a, b) => cost(b) - cost(a) || flat(at0(a), hp) - flat(at0(b), hp))[0];
  if (lead && others.length >= 3) out.push({ id: 'wedge', key: [lead], w: 'w' });
  const K = PLANS.pin, guns = L.filter(gun), post = guns.filter(e => able(e, true) && flat(at0(e), hp) > K.near && flat(at0(e), hp) < K.keep[1] && !segBlockedTall(at0(e).x, at0(e).z, hp.x, hp.z, hp.y + 1.35));
  const close = (e) => flat(at0(e), hp) < K.keep[0] ? 1 : 0;
  if (post.length >= K.guns && L.some(blade)) out.push({ id: 'pin', key: post.sort((a, b) => close(a) - close(b) || flat(at0(a), hp) - flat(at0(b), hp)).slice(0, K.guns), w: 'p' });
  if (guns.length >= PLANS.hold.least && L.every(e => gun(e) || e.t.officer || e.t.fly || e.t.sniper || e.t.grenade)) out.push({ id: 'hold', key: [], w: 'h' });
  return out.find(p => p.id !== S.last) || out[0] || null;   // (in that order, but not the same one twice running if another would do)
}

/* ---------- calling it ---------- */
function call(S, h, L, plan){
  const free = L.filter(e => able(e, true) && !e.token && !e.t.fly && !(plan.id === 'cordon' && plan.key.includes(e)));
  const boss = free.find(e => e.t.officer) || free.sort((a, b) => (a.onAlly ? 1 : 0) - (b.onAlly ? 1 : 0) || cost(b) - cost(a) || flat(at0(a), h.pos) - flat(at0(b), h.pos))[0];
  if (!boss) return false;
  S.P = Object.assign(plan, { st: 'call', t: 0, by: boss, hp: boss.hp });
  if (boss.aimLine) boss.aimLine.visible = false;
  boss.plan = null; boss.troop = null; boss.volley = false; boss.burstLeft = 0; boss.appr = null;
  boss.state = 'order'; boss.order = 'plan'; boss.st = PLANS.tell;
  G.orderBusy = G.gt + PLANS.tell + 1.2;
  say(boss, plan.w);
  return true;
}
// the letter every screen reads its shout from (a co-op guest's too: net/foes.js)
export function say(e, w, t = 1){ e.pl = ''; e.plWas = ''; e.pl = w; e.plT = t; }
export const planOn = (h) => { const S = groups.get(h); return !!(S && (S.P || S.back > 0)); };
export function planCalled(e){
  const S = groups.get(heroOf(e)), P = S && S.P;
  if (!P || P.by !== e || P.st !== 'call') return;
  P.st = 'on'; P.t = 0; P.hurt = new Map(P.key.map(k => [k, k.hp]));
  const h = heroOf(e);
  START[P.id](S, P, h, S.L.filter(o => !lost(o)));
}

/* ---------- ending it ---------- */
const allGo = (S) => { for (const e of enemies) if (e.groupPart && e.groupPart.S === S) let_(e); };   // (also one who has gone too far off to count)
function end(S){
  allGo(S);
  if (S.P){ S.last = S.P.id; S.P = null; }
  S.cd = Math.max(S.cd, span(PLANS.rest) / clamp(tacticsRamp(), PLANS.ramp[0], PLANS.ramp[1]));
}
// the foe it hung on is beaten: whoever was with it stands open, and then they all give ground, once
function broken(S, h, who, words = 'THEIR PLAN BREAKS'){
  const P = S.P, p = P.key[0] ? at0(P.key[0]) : who[0] && at0(who[0]);
  if (p) floater(V3(p.x, (p.y || 0) + 2.6, p.z), words, '#ffe27a');
  end(S); S.broke = (S.broke || 0) + 1;
  for (const e of who) stop(e, PLANS.open);
  if (!S.fell) fallBack(S, h, PLANS.open);
}
// it stops where it is, wide open: off its feet's business, not off its feet
function stop(e, secs){
  if (lost(e) || e.converted || e.t.heavy || !(e.state === 'chase' || e.state === 'recover' || e.state === 'windup')) return;
  busy(e); release(e);
  e.group.userData.bodyMat && (e.group.userData.bodyMat.emissiveIntensity = 0);
  e.state = 'recover'; e.st = secs; e.wayRest = G.gt + secs;
  leaveOpen(e, secs);
}
function fallBack(S, h, wait = 0){
  S.fell = true; S.back = wait + PLANS.back.time; S.wait = wait; S.cd = Math.min(S.cd, S.back);   // (and then a new one, from whoever is left)
}
function fallingBack(S, dt, h, L){
  if (S.wait > 0){ if ((S.wait -= dt) > 0){ S.back -= dt; return; } const c = L.filter(e => !duellist(e) && able(e, true)).sort((a, b) => (b.t.officer ? 9 : cost(b)) - (a.t.officer ? 9 : cost(a)))[0]; if (c && L.length > 1) say(c, 'b'); }
  S.back -= dt;
  for (const e of L){
    if (duellist(e) || e.t.fly || e.t.sniper) continue;
    if (!e.groupPart && able(e, true) && S.back > 0.6){
      const to = awaySpot(e, h.pos, PLANS.back.dist);
      if (!to) continue;
      busy(e); part(e, 'back', { S }); send(e, to.x, to.z, { pace: PLANS.back.pace, near: 0.6, round: false, face: false });
    }
  }
  if (S.back <= 0){ S.back = 0; allGo(S); }
}

/* ---------- the four ---------- */
// in behind the one in front: no blow of its own on the way
function fallIn(S, o){ if (!able(o, true)) return false; part(o, 'behind', { S }); if (!o.t.ranged) busy(o); return true; }
const down = (e) => lost(e) || e.converted || !!DOWN[e.state];
const START = {
  pin(S, P, h){
    for (const e of P.key) part(e, 'gun', { S });
    const g = P.key.filter(e => !lost(e)), b = Math.atan2(g.reduce((n, e) => n + Math.sin(bearing(at0(e), h.pos)), 0), g.reduce((n, e) => n + Math.cos(bearing(at0(e), h.pos)), 0));
    P.b = b;
    // each blade to the side of him it is on already, one a side if there are two
    let k = 0;
    for (const e of S.L.filter(o => blade(o) || big(o)).sort((x, y) => flat(at0(x), h.pos) - flat(at0(y), h.pos))){
      const off = wrap(bearing(at0(e), h.pos) - b), side = P.side ? (k % 2 ? -P.side : P.side) : (P.side = Math.sign(off) || (Math.random() < 0.5 ? 1 : -1));
      part(e, 'round', { S, side }); k++;
      if (e.token) e.appr = { bear: wrap(b + side * PLANS.pin.side), t: 0 };
    }
  },
  wedge(S, P, h, L){ P.go = 0; P.free = 0; part(P.key[0], 'lead', { S }); for (const o of L) if (blade(o) || big(o)) if (o !== P.key[0]) fallIn(S, o); },
  cordon(S, P, h, L){
    if (lost(P.key[0])) return;
    const K = PLANS.cordon, d = at0(P.key[0]), hp = h.pos, m = { x: (d.x + hp.x) / 2, y: hp.y, z: (d.z + hp.z) / 2 };
    P.m = m;
    const spots = places(d, hp, L.filter(e => e !== P.key[0] && !duellist(e) && !e.t.fly).length), gap = Math.max(1, Math.min(spots.length - 2, 1 + Math.floor(Math.random() * (spots.length - 2))));
    P.gap = spots.splice(gap, 1)[0]; P.posts = spots;
    // each to the free place nearest to him, so that nobody has to cross anybody
    for (const a of spots){ const q = ringSpot(m, a, K.ring), e = L.filter(o => o !== P.key[0] && !o.groupPart && !duellist(o) && !o.t.fly).sort((x, y) => flat(at0(x), q) - flat(at0(y), q))[0]; if (e) part(e, 'post', { S, a }); }
  },
  hold(S, P){ P.n = 0; P.turn = 0; const g = S.L.filter(gun).sort((a, b) => at0(a).x - at0(b).x); g.forEach((e, i) => part(e, 'half', { S, half: i % 2 })); },
};
const RUN = {
  pin(S, P, h, dt, L){
    const K = PLANS.pin;
    // one of the two down, or his own bolt sent home: the blades on their way are caught in the open
    if (P.key.some(e => down(e) || P.hurt.get(e) - e.hp > e.maxHp * K.hurt)) return broken(S, h, L.filter(e => e.groupPart && e.groupPart.role === 'round'));
    if (P.key.some(e => !e.groupPart)) return end(S);   // (one of them has other business now: frightened, or gone after another hero)
    for (const e of P.key){
      const p = at0(e);
      if (!e.waySpot) send(e, p.x, p.z, { pace: 0, near: 0.5, round: false, face: false });
      e.pl = 'k'; e.plT = 0;
      if (flat(p, h.pos) < K.keep[0] * 0.7 || flat(p, h.pos) > K.keep[1] * 1.25 || segBlockedTall(p.x, p.z, h.pos.x, h.pos.z, h.pos.y + 1.35)) e.groupPart.lost = (e.groupPart.lost || 0) + dt; else e.groupPart.lost = 0;
    }
    if (P.key.some(e => e.groupPart && e.groupPart.lost > 1.2)) return end(S);   // (he has gone where they can't see him: nothing broken, nothing left of it)
    if (!L.some(e => e.groupPart && e.groupPart.role === 'round')) return end(S);
    // the other guns leave the firing to those two
    for (const e of L) if (gun(e) && !e.groupPart) e.wayHold = true;
  },
  wedge(S, P, h, dt, L){
    const K = PLANS.wedge, e = P.key[0], g = e.group, p = at0(e), hp = h.pos, d = flat(p, hp);
    const follow = L.filter(o => o !== e && o.groupPart && o.groupPart.role === 'behind');
    const behind = !lost(e) && d < K.reach && Math.abs(wrap(bearing(hp, p) - g.rotation.y)) > K.round;
    if (lost(e) || e.state === 'stagger' || (DOWN[e.state] && e.state !== 'getup') || (e.t.shield && e.shieldBroken) || behind && P.t > 0.8)
      return broken(S, h, L.filter(o => o !== e && !duellist(o)), behind && !lost(e) ? 'BEHIND HIM' : undefined);
    if (P.free > 0){   // he has swung: everybody takes turns for a while
      if ((P.free -= dt) <= 0) P.go = 0;
      for (const o of follow) let_(o);
      return;
    }
    P.go += dt; e.wayPace = K.push;
    if (e.state === 'strike' || P.go > K.walk && e.state !== 'windup'){ P.free = K.after; return; }
    // the rest in his lee, two and two, and the guns wider and further back
    const b = bearing(p, hp), ux = Math.sin(b), uz = Math.cos(b), row = { b: 0, g: 0 };
    for (const o of L){
      if (o === e || duellist(o) || o.t.fly || o.t.sniper || o.t.officer) continue;
      if (!o.groupPart && !fallIn(S, o)) continue;
      if (o.groupPart.role !== 'behind') continue;
      const guns = o.t.ranged, i = guns ? row.g++ : row.b++, side = i % 2 ? -1 : 1, back = (guns ? K.guns : K.back) + Math.floor(i / 2) * K.row, wide = guns ? K.wide : K.apart;
      const x = p.x + ux * back + uz * side * wide, z = p.z + uz * back - ux * side * wide;
      if (!stand(o, x, z, hp, { pace: flat(at0(o), { x, z }) > 2.5 ? 1.15 : 0.8, near: 0.45, round: false, face: false }) && !guns) send(o, p.x + ux * 1.7, p.z + uz * 1.7, { pace: 1, near: 0.5, round: false, face: false });   // (no room: right at his back)
    }
  },
  cordon(S, P, h, dt, L){
    const K = PLANS.cordon, e = P.key[0], hp = h.pos;
    if (lost(e) || e.converted || e.state === 'ragdoll' || e.state === 'yield'){
      const p = at0(e); end(S);
      if (breakLine(p, e, K.radius, { time: K.nerve, quit: false })){ floater(V3(p.x, (p.y || 0) + 2.6, p.z), 'THEY LOSE THEIR NERVE', '#ffe27a'); S.fell = true; }
      return;
    }
    // the ring's middle goes slowly after the duel
    { const q = at0(e), dx = (q.x + hp.x) / 2 - P.m.x, dz = (q.z + hp.z) / 2 - P.m.z, l = Math.hypot(dx, dz); if (l > 0.05){ const s = Math.min(l, K.drift * dt) / l; P.m.x += dx * s; P.m.z += dz * s; } }
    let n = 0, near = null, nd = Infinity, held = L.filter(o => o.groupPart && o.groupPart.role === 'post').length;
    for (const o of L){
      // (one knocked off his feet, or late to it, takes a place nobody has)
      if (!o.groupPart && o !== e && !duellist(o) && !o.t.fly && P.posts.length > held && able(o, true)){ const a = P.posts.find(a => !L.some(q => q.groupPart && q.groupPart.a === a)); if (a != null){ part(o, 'post', { S, a }); held++; } }
      if (!o.groupPart || o.groupPart.role !== 'post') continue;
      n++;
      const R = o.t.ranged ? K.guns : K.ring, x = P.m.x + Math.sin(o.groupPart.a) * R, z = P.m.z + Math.cos(o.groupPart.a) * R;
      if (!o.t.ranged && !o.wayBusy && able(o, true)) busy(o);
      const o2 = { pace: flat(at0(o), { x, z }) > 3 ? 1 : 0.6, near: 0.6, round: flat(at0(o), { x, z }) > 6, face: false };
      // (nowhere to stand there any more: the next place round that nobody has, or one place fewer, and he is one of the others again)
      if (stand(o, x, z, P.m, o2)) o.groupPart.shut = 0;
      else if ((o.groupPart.shut = (o.groupPart.shut || 0) + dt) < K.shut){ const p = at0(o); send(o, p.x, p.z, o2); }   // (the duel moves on: his place may open again. Till then he stands where he is)
      else {
        const a0 = o.groupPart.a, a = [1, -1, 2, -2, 3, -3].map(i => a0 + i * K.step).find(a => Math.abs(wrap(a - P.gap)) > K.step * 0.7 && !P.posts.some(b => Math.abs(wrap(b - a)) < K.step * 0.7) && clearSpot(ringSpot(P.m, a, R).x, ringSpot(P.m, a, R).z, P.m, 0.8));
        P.posts = P.posts.filter(b => b !== a0);
        if (a == null){ let_(o); continue; }
        P.posts.push(o.groupPart.a = a); o.groupPart.shut = 0; const q = ringSpot(P.m, a, R); send(o, q.x, q.z, o2);
      }
      if (down(o)) continue;
      const d = flat(at0(o), hp); if (d < nd){ nd = d; near = o; }
    }
    if (!n || P.posts.length < 2) return end(S);   // (the duel has gone in among walls, with no room round it: one man is no ring)
    // on his way out of it: into one of them, or through
    if (P.t > 1 && flat(hp, P.m) > K.ring - K.out){
      if (near && nd < K.guard){ const blade1 = !near.t.ranged; end(S); if (blade1){ near.tokenRest = 0; S.first = near; S.firstT = 3; } }
      else { floater(V3(hp.x, hp.y + 2.4, hp.z), 'THROUGH THE GAP', '#ffe27a'); end(S); }
    }
  },
  hold(S, P, h, dt, L){
    const K = PLANS.hold, hp = h.pos, half = L.filter(e => e.groupPart && e.groupPart.role === 'half');
    if (half.length < 2) return end(S);
    if (L.some(e => blade(e) || big(e) || duellist(e))) return end(S);   // (company: they have better to do)
    const move = half.filter(e => e.groupPart.half === P.n % 2);
    if (P.turn === 0) P.on = new Map(move.map(e => [e, e.hp]));
    const hit = [...P.on].some(([e, was]) => e.dead || !lost(e) && was - e.hp > e.maxHp * K.hurt);   // (brought down as he ran, or as good as)
    const caught = hit || P.turn > 0.3 && move.some(e => flat(at0(e), hp) < K.rush || down(e));
    if (caught) return broken(S, h, move.filter(e => !lost(e)), 'CAUGHT MOVING');
    P.turn += dt;
    for (const e of half){
      if (e.groupPart.half !== P.n % 2){ if (e.groupPart.to){ e.groupPart.to = null; e.waySpot = null; } continue; }
      e.wayHold = true;   // (on the move, he can't shoot)
      if (!e.groupPart.to && able(e, true)){ const to = awaySpot(e, hp, Math.min(K.back, Math.max(0, e.t.range * 0.92 - flat(at0(e), hp)))); e.groupPart.to = to || at0(e).clone(); send(e, e.groupPart.to.x, e.groupPart.to.z, { pace: K.pace, near: 0.6, round: false, face: false }); if (e.state === 'windup'){ if (e.aimLine) e.aimLine.visible = false; e.state = 'chase'; e.st = 0; e.group.rotation.x = 0; e.group.userData.bodyMat.emissiveIntensity = 0; } }
    }
    if (P.turn > K.turn){ P.turn = 0; if (++P.n > K.swaps) end(S); }
  },
};

/* ---------- once a frame ---------- */
export function updatePlans(dt){
  if (G.gt < clock - 1) groups.clear();   // (a new run's clock)
  clock = G.gt;
  let any = false;
  for (const e of enemies){
    if (e.plT > 0 && (e.plT -= dt) <= 0) e.pl = '';
    if (e.way || e.net) continue;
    any = true;
    if (e.wayHold) e.wayHold = false; if (e.wayPace) e.wayPace = 1; e.closeIn = 0;
    if (e.groupPart && (!plays(e) || groups.get(heroOf(e)) !== e.groupPart.S)) let_(e);
  }
  if (!any){ groups.clear(); return; }
  if (!(dt > 0)) return;
  for (const h of groups.keys()) if (!players.includes(h)) groups.delete(h);
  for (const h of players){
    let S = groups.get(h);
    const L = [];
    for (const e of enemies) if (!e.way && !e.t.beast && plays(e) && after(e, h)) L.push(e);
    if (!L.length && !S) continue;
    if (!S) groups.set(h, S = fresh());
    step(S, h, L, dt);
  }
}
function step(S, h, L, dt){
  S.L = L;
  if (S.firstT > 0 && (S.firstT -= dt) <= 0) S.first = null;
  // which group it is: enough new faces, or nobody for a while, and it is another
  let news = 0;
  for (const e of L) if (!S.seen.has(e)){ S.seen.add(e); news++; }
  S.news = (S.news || 0) + news;
  if (S.news >= PLANS.back.fresh){ S.fell = false; S.top = L.length; S.news = 0; }
  S.top = Math.max(S.top, L.length);
  const live = huntable(h) && G.mode === 'play' && !G.cutscene;
  S.push = live && bold(h, L);
  if (S.push) for (const e of L) if (e.t.ranged) e.closeIn = PLANS.push.guns;
  if (!live){ if (S.P || S.back){ S.back = 0; end(S); } return; }
  if (S.P){
    const P = S.P;
    P.t += dt;
    if (P.st === 'call'){
      const e = P.by;
      // hit with his arm up: it never starts
      if (lost(e) || e.state !== 'order' || e.hp < P.hp - 0.5){
        if (!lost(e) && e.state === 'order'){ e.state = 'recover'; e.st = 0.5; e.group.userData.bodyMat.emissiveIntensity = 0; }
        if (!lost(e)) floater(V3(at0(e).x, at0(e).y + 2.6, at0(e).z), 'ORDER CUT OFF', '#9fe6ff');
        S.P = null; S.cd = PLANS.cutOff;
      }
      return;
    }
    if (P.t > PLANS.most) return end(S);
    RUN[P.id](S, P, h, dt, L);
    if (S.P && !(S.back > 0)) few(S, h, L);
    return;
  }
  if (S.back > 0) return fallingBack(S, dt, h, L);
  if (few(S, h, L)) return;
  if (L.length < PLANS.least){ S.cd = Math.max(S.cd, 0.5); return; }
  if ((S.cd -= dt) > 0 || (G.orderBusy || 0) > G.gt) return;
  const plan = fits(S, h, L);
  if (!plan || !call(S, h, L, plan)) S.cd = PLANS.again;
}
// a third of them left
function few(S, h, L){
  const B = PLANS.back;
  if (S.fell || S.top < B.from || !L.length || L.length > S.top * B.left || G.spawnQueue && G.spawnQueue.length || duelOf(h)) return false;
  if (S.P) end(S);
  fallBack(S, h, 0.3);   // (nobody stands open for this: that is only for beating the one a plan hangs on)
  return true;
}
function bold(h, L){
  const W = PLANS.weight, hp = h.pos;
  if (L.length < PLANS.least) return false;
  if (h.local && player.hp < maxHp() * at(W.hurt)) return true;
  let side = squadIn(hp.x, hp.z, PLANS.near) * W.mate, n = 0;
  for (const o of players) if (huntable(o) && flat(o.pos, hp) < PLANS.near) side += W.hero;
  for (const e of L) n += cost(e);
  return n > side * at(W.over);
}

/* ---------- what the rest of the AI asks ---------- */
const pushing = (h) => { const S = groups.get(h); return !!(S && S.push); };
export const ringMul = (e, h) => !e.way && pushing(h) ? PLANS.push.ring : 1;
export const gapMul = (h) => { const S = groups.get(h), P = S && S.P; return pushing(h) ? PLANS.push.gap : P && P.st === 'on' ? PLANS.gap : 1; };
export const steppingIn = (e) => { if (e.wayNext > G.gt) return true; const S = groups.get(heroOf(e)), P = S && S.P; return !!(S && (S.first === e || P && P.id === 'wedge' && P.st === 'on' && !(P.free > 0) && P.key[0] === e)); };   // (whoever leads the others in has the next turn; the one whose way out he took: its turn is next)
export function planBear(e){ const p = e.groupPart; return p && p.role === 'round' && p.S.P ? wrap(p.S.P.b + p.side * PLANS.pin.side) : null; }
export function planSide(e, h){
  const b = planBear(e);
  return b == null || !h.pos ? null : supportHeading({ angle: b, current: bearing(at0(e), h.pos), time: G.gt, phase: e.nid || 0 });
}

/* ---------- on every screen ---------- */
const KNEELS = { chase: 1, windup: 1, recover: 1, strike: 1 };
let barkN = 0;
export function drawPlans(dt){
  for (const e of enemies){
    if (e.way) continue;
    const w = e.dead || e.converted ? '' : e.pl || '';
    if (w !== (e.plWas || '')){ e.plWas = w; if (CALLS[w]) shout(e, w); }
    const want = w === 'k' && KNEELS[e.state] ? 1 : 0;
    if (!want && !e.plKnee) continue;
    e.plKnee = clamp((e.plKnee || 0) + clamp(want - (e.plKnee || 0), -dt * 6, dt * 5), 0, 1);
    e.kneelOne = e.plKnee;
    if (e.plKnee > 0.02) e.legMode = 'off'; else { e.plKnee = 0; e.kneelOne = 0; e.legMode = null; }
  }
}
function shout(e, w){
  const C = CALLS[w], g = e.group, p = g.position;
  bark(g, C.say[barkN++ % C.say.length], { color: '#ffc040' });   // (over its head, and it follows it: fx/barks.js)
  if (C.arm === false) return;
  spawnGroundShock(p, 0xffc040, 3, 0.45, 0.55);
  SFX.order(V3(p.x, p.y + 1.8, p.z));   // a two-note whistle
  const seen = G.seenTypes || (G.seenTypes = {}), k = 'call:' + (C.key || w);
  if (seen[k]) return;
  seen[k] = true;
  if (G.mode === 'play' && !G.training) foeTipToast(...C.tip);
}
// the wire (net/foes.js)
export const planSent = (e) => e.way ? '' : e.pl || '';
export function planHeard(e, s){ if (!e.way) e.pl = /^[a-z]$/.test(s || '') ? s : ''; }

export function resetPlans(){ groups.clear(); }
export const planNow = (h = players[0]) => { const S = groups.get(h); return S ? { id: S.P ? S.P.id : '', st: S.P ? S.P.st : '', by: S.P && S.P.by, key: S.P ? S.P.key : [], push: S.push, back: S.back, fell: S.fell, broke: S.broke || 0, cd: S.cd, S } : null; };   // tests
// the foe to go for, for a scripted player who knows how each plan is beaten (tools/group-sim): the caller with his arm up, the one it hangs on, one of those falling back
export function planTarget(live, h = players[0]){
  const S = groups.get(h), P = S && S.P, near = (L) => L.filter(e => live.includes(e)).sort((a, b) => flat(at0(a), h.pos) - flat(at0(b), h.pos))[0] || null;
  if (!P) return null;
  return P.st === 'call' ? (h.local && G.hero === 'jedi' && flat(at0(P.by), h.pos) > 5 ? null : P.by) : P.id === 'hold' ? near(S.L.filter(e => e.groupPart && e.groupPart.half === P.n % 2)) : near(P.key);
}
