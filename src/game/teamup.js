// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TEAM-UP FINISHERS (data/teamups.js has the moves and their numbers): what two heroes do together that neither can do
// alone. Every mode with a fight has them; the duel ring (a sparring duel, a boss duel's ring) never does.
//
//   THE OFFER    every few frames this screen looks for a partner in reach (online: net/partner.js partnerStand; solo:
//                the apprentice or a squadmate) and a setup the fight has earned (SETUP: a foe reeling, a real crowd, the
//                team hurt under fire...). It shows at the foot of the screen with a ring on the ground where it would
//                land, and stays good a moment after the setup slips (TEAMUP.hold). While a hero waits for the next one
//                nothing shows at all.
//   THE PRESS    one press, by either hero, is the go. Online a guest asks the host ('tu'), who checks that both heroes are
//                free and the foe still stands, and sends GO ('tug') to everyone.
//   THE MOVE     on GO every screen plays both halves. The caller squares up to the target for a breath; the partner's half
//                goes off from wherever they stand, and they keep full hold of their hero. Only a move that carries the
//                caller's own body (T.fly) holds the controls. The screen that owns the foes (the host in a shared fight,
//                the only one solo) lands what it does to them. A guest's own blows (the finisher) go to the host the
//                usual way (net/run.js queueHit).
// On a boss each move lands a capped share; a raid boss's sunder bar takes a chunk instead (boss/finale.js teamupSunder).

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player, enemies, shared, isGunner } from '../state.js';
import { V3, clamp } from '../utils.js';
import { TEAMUP, TEAMUPS, PAIRS, SOLO, pairKey } from '../data/teamups.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { castGesture } from '../player/jedi/force.js';
import { finishType, tryFinisher } from '../player/jedi/finisher.js';
import { damageEnemy, staggerEnemy, flinchEnemy } from '../enemies/damage.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { damageBoss, bossStagger } from '../boss/boss.js';
import { teamupSunder } from '../boss/finale.js';
import { allies, duelRingOn } from '../allies/squad.js';
import { apprenticeNow } from '../allies/apprentice.js';
import { segBlockedTall } from '../world/collision.js';
import { pvpOn } from './pvp-rules.js';
import { burst } from '../fx/particles.js';
import { floater, screenFlash } from '../fx/floaters.js';
import { explosion, sparks, groundRing, motes, puff } from '../fx/ink.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { bark } from '../fx/barks.js';
import { addTeamDome, updateTeamDomes, clearTeamDomes, teamDomeCount } from '../fx/team-dome.js';
import { pad, padKeys, inputKeys } from '../engine/gamepad.js';
import { S, sfx } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { partnerStand } from '../net/partner.js';
import { nameOf } from '../net/names.js';
import { net, on, send, connected } from '../net/session.js';
import { runKind } from '../net/foes.js';
import { deed } from './commendations.js';

const T = {
  cds: new Map(),     // slot -> when that hero is free for the next one, by the game clock (every screen hears every GO)
  checkT: 0,
  cand: null,         // the offer that is up: { k, mate, n, x, y, z, seen } (mate: a partner { slot, ... } or an ally; seen: when its setup last held)
  goneAt: -1e9,       // when the last offer went (performance.now): the key stays quiet a moment longer
  asked: -1e9,        // a guest's press on its way to the host (performance.now)
  note: null,         // a partner called one: { text, until }, where the offer would be
  runs: [],           // the moves playing on this screen
  faceUntil: -1e9,    // the caller squares up until then (player/animation.js reads player.teamFace)
  fly: null,          // the caller's own body on its way (VAULT DROP, PIN & FINISH): the one time the controls wait
  el: null, shown: '',
  done: 0,            // team-ups this hero has been part of (the smoke test reads it)
};
const cdLeft = (slot) => Math.max(0, (T.cds.get(slot) ?? -1e9) - G.gt);

/* ---------------- who's who ---------------- */
const mySlot = () => (connected() ? net.slot || 0 : 0);
const coop = () => connected() && net.status === 'connected';
// foes are shared (the host runs them: a survival run, the campaign, a mission, a zone) or each screen runs its own (the
// sandbox and training, even with friends in)
const sharedFight = () => !!G.coopGuest || (net.role === 'host' && coop() && !!runKind());
// is this screen the one that lands a move on the foes? The host in a shared fight; solo the only one; otherwise each of
// the two heroes on their own screen's foes
const owns = (role) => !coop() ? true : sharedFight() ? net.role === 'host' : role != null;

// can this hero be part of one at all right now?
function present(){
  if (G.mode !== 'play' || G.paused || G.skillSelect || G.cutscene || G.hub || G.noTeamups) return false;
  if (pvpOn() || G.duel || duelRingOn()) return false;   // the duel ring: one on one, always (a sparring or practice duel, a boss duel's ring)
  if (player.downed || G.zoneFallT > 0 || player.ride && player.ride.kind === 'bike') return false;   // (nor from the saddle: speeder/drive.js)
  return true;
}
// ...and call one: not from the middle of something that has hold of his whole body
const allowed = () => present() && !T.fly && !player.fin && !player.saberLock && !player.hang && !player.mantle && !player.ride && !player.leash && !player.slamming;
export const teamupBusy = () => G.mode === 'play' && !!T.fly;

const alive = (e) => !!e && !e.dead && !e.converted && e.state !== 'spawn' && e.state !== 'fade' && !e.sparring && e.ward !== 0;
const bossy = (e) => e === shared.boss || !!e.fin;
const tough = (e) => !!(e.t && (e.t.heavy || e.warbringer || e.champion)) || bossy(e);
const foes = () => { const l = enemies.filter(alive); if (shared.boss && shared.boss.hp > 0 && shared.boss.group) l.push(shared.boss); return l; };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const facing = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
// (an ally, solo, turns to whatever the hero picks: only a hero's own facing counts)
const faces = (P, p, cos) => !!P.ally || inFront(P.pos, P.yaw, p, cos);
const inFront = (from, yaw, p, cos) => { const f = facing(yaw), dx = p.x - from.x, dz = p.z - from.z, d = Math.hypot(dx, dz) || 1; return (dx * f.x + dz * f.z) / d > cos; };
// a foe the fight has opened up: reeling, or a big one nearly beaten
const reeling = (e) => e.state === 'stagger' || e.state === 'stunned' || e.state === 'vulnerable';
const worn = (e, share) => e.hp < (e.maxHp || e.hp) * share;
const ripe = (e) => reeling(e) || (tough(e) && worn(e, TEAMUP.worn));
const KEEP = 4;   // m: the foe already offered keeps the offer unless another is this much nearer
const nidOf = (e) => (e === shared.boss ? 'B' : e.nid);
const byNid = (n) => (n === 'B' ? shared.boss : n == null ? null : enemies.find(e => e.nid === n) || null);

// the hero who plays each part: a seat online (this one, or a partner's), or 'ally' solo
function partFor(k, mine, mate){
  const H = TEAMUPS[k].heroes;
  if (H[0] === H[1]) return mine.slot < mate.slot ? { a: mine, b: mate } : { a: mate, b: mine };
  return mine.hero === H[0] ? { a: mine, b: mate } : { a: mate, b: mine };
}

/* ---------------- THE SETUPS: is the move on, and at what? (A and B: { pos, yaw, hero }) ---------------- */
function crowdAt(list, p, r){ let n = 0, x = 0, z = 0; for (const e of list){ const q = e.group.position; if (flat(q, p) < r){ n++; x += q.x; z += q.z; } } return n ? { n, x: x / n, z: z / n } : null; }
function bestCrowd(list, from, maxD, minD, r, need){
  let best = null;
  for (const e of list){
    const q = e.group.position, d = flat(q, from);
    if (d > maxD || d < minD) continue;
    const c = crowdAt(list, q, r);
    if (c && c.n >= need && (!best || c.n > best.n || (c.n === best.n && d < best.d))) best = { ...c, d };
  }
  return best;
}
const SETUP = {
  lift(D, A, B, list, keep){
    let best = null, bd = 1e9;
    for (const e of list){
      if (bossy(e) || e.t.beast || !ripe(e)) continue;
      const q = e.group.position, d = flat(q, A.pos);
      if (d > D.reach || flat(q, B.pos) > D.far || !faces(A, q, 0.2)) continue;
      const w = d - (tough(e) ? 6 : 0) - (nidOf(e) === keep ? KEEP : 0);   // a big one first
      if (w < bd){ bd = w; best = e; }
    }
    return best && { n: nidOf(best), p: best.group.position };
  },
  vault(D, A, B, list){
    const c = bestCrowd(list.filter(e => !bossy(e)), B.pos, D.far, 6, D.crowd, D.min);
    return c && faces(B, c, 0.2) && !segBlockedTall(B.pos.x, B.pos.z, c.x, c.z, B.pos.y + D.height * 0.6) ? { n: null, p: { x: c.x, y: 0, z: c.z } } : null;
  },
  pin(D, A, B, list, keep){
    let best = null, bd = 1e9;
    for (const e of list){
      // a duellist (or a big blade foe) with some fight knocked out of him and his guard still up: a broken one is the Jedi's already
      if (bossy(e) || e.t.beast || !finishType(e) || !(e.dp || e.ff || tough(e)) || !worn(e, D.worn) || reeling(e) || e.finUntil > G.gt) continue;
      const q = e.group.position, d = flat(q, B.pos);
      if (d > D.far || flat(q, A.pos) > D.reach) continue;
      const w = d - (tough(e) ? 3 : 0) - (nidOf(e) === keep ? KEEP : 0);
      if (w < bd){ bd = w; best = e; }
    }
    return best && { n: nidOf(best), p: best.group.position };
  },
  barrier(D, A, B, list){
    if (player.hp > maxHp() * TEAMUP.hurt) return null;
    const mid = { x: (A.pos.x + B.pos.x) / 2, y: 0, z: (A.pos.z + B.pos.z) / 2 };
    const shooters = list.filter(e => e.t && e.t.ranged && flat(e.group.position, mid) < 40).length;
    return shooters >= D.shooters ? { n: null, p: mid } : null;
  },
  mark(D, A, B, list, keep){
    let seed = null, bd = 1e9;
    for (const e of list){
      const q = e.group.position, d = flat(q, A.pos);
      if (d > D.reach || flat(q, B.pos) > D.far || !(A.ally ? faces(B, q, 0.35) : faces(A, q, 0.35))) continue;
      const w = d - (nidOf(e) === keep ? KEEP : 0);
      if (w < bd){ bd = w; seed = e; }
    }
    if (!seed) return null;
    return marksAround(list, seed.group.position, D).length >= D.min ? { n: nidOf(seed), p: seed.group.position } : null;
  },
  sweep(D, A, B, list){
    const c = bestCrowd(list.filter(e => !bossy(e)), A.pos, D.reach, 3, D.crowd, D.min);
    return c && flat(c, B.pos) < D.far + D.crowd ? { n: null, p: { x: c.x, y: 0, z: c.z } } : null;
  },
  push(D, A, B, list){
    const mid = { x: (A.pos.x + B.pos.x) / 2, z: (A.pos.z + B.pos.z) / 2 };
    const c = bestCrowd(list, mid, D.range * 0.8, 1, 5, D.min);
    if (!c || !faces(A, c, 0) || !faces(B, c, 0)) return null;
    return { n: null, p: { x: c.x, y: 0, z: c.z } };
  },
  backs(D, A, B, list){
    const mid = { x: (A.pos.x + B.pos.x) / 2, y: 0, z: (A.pos.z + B.pos.z) / 2 };
    return list.filter(e => flat(e.group.position, mid) < D.ring).length >= D.min ? { n: null, p: mid } : null;
  },
  cross(D, A, B, list, keep){
    let best = null, bw = -1e9;
    for (const e of list){
      const q = e.group.position, da = flat(q, A.pos), db = flat(q, B.pos);
      if (!tough(e) || da > D.reach || db > D.far || da < 2 || db < 2 || !faces(A, q, 0) || !faces(B, q, 0)) continue;
      // caught between the two: from the foe, the two heroes stand on opposite sides
      const cos = ((A.pos.x - q.x) * (B.pos.x - q.x) + (A.pos.z - q.z) * (B.pos.z - q.z)) / (da * db);
      if (cos > D.flank) continue;
      const w = (nidOf(e) === keep ? KEEP : 0) - da - db;
      if (w > bw){ bw = w; best = e; }
    }
    return best && { n: nidOf(best), p: best.group.position };
  },
  barrage(D, A, B, list){
    const c = bestCrowd(list.filter(e => !bossy(e)), A.pos, D.reach, D.minD, D.crowd, D.min);
    return c && flat(c, B.pos) < D.far ? { n: null, p: { x: c.x, y: 0, z: c.z } } : null;
  },
};
// the marks a MARKED VOLLEY takes, nearest the seed first
function marksAround(list, p, D){
  return list.filter(e => flat(e.group.position, p) < D.spread).sort((a, b) => flat(a.group.position, p) - flat(b.group.position, p)).slice(0, D.marks);
}

function setupFor(k, A, B, keep){
  const D = TEAMUPS[k];
  if (D.calls && !(D.calls === 'a' ? A : B).me) return null;   // (the other hero's to call)
  if (flat(A.pos, B.pos) > D.gap) return null;
  const s = SETUP[k](D, A, B, foes(), keep);
  return s ? { k, n: s.n, x: +s.p.x.toFixed(2), y: +(s.p.y || 0).toFixed(2), z: +s.p.z.toFixed(2) } : null;
}

const meNow = () => ({ slot: mySlot(), hero: G.hero, pos: playerPos(), yaw: player.faceYaw ?? player.group.rotation.y, me: true, group: player.group });

// how far a partner may stand and still count as near (a flanking move wants them across the fight)
const reachFor = (h1, h2) => Math.max(TEAMUP.near, ...(PAIRS[pairKey(h1, h2)] || []).map(k => TEAMUPS[k].apart || 0));

// the offer already up goes first, so it doesn't swap under your thumb
const first = (list, was) => was && list.includes(was.k) ? [was.k, ...list.filter(k => k !== was.k)] : list;

/* what this hero could team up on right now: online with the nearest partner in reach, solo with an ally */
function findCandidate(was){
  const me = meNow(), keep = was ? was.n : undefined;
  if (cdLeft(me.slot)) return null;
  if (coop()){
    const mates = partnerStand().filter(P => !P.away && !cdLeft(P.slot) && flat(P.pos, me.pos) < reachFor(me.hero, P.hero)).sort((a, b) => flat(a.pos, me.pos) - flat(b.pos, me.pos));
    for (const P of mates){
      const mate = { slot: P.slot, hero: P.hero, pos: P.pos, yaw: P.yaw, name: P.name, group: P.group };
      for (const k of first(PAIRS[pairKey(me.hero, mate.hero)] || [], was)){
        const { a, b } = partFor(k, me, mate), s = setupFor(k, a, b, keep);
        if (s) return { ...s, mate };
      }
    }
    return null;
  }
  // solo: the hero's apprentice or a squadmate on their feet, near
  const app = apprenticeNow().ally;
  const near = allies.filter(a => a.state !== 'down' && !a.net && flat(a.group.position, me.pos) < TEAMUP.near);
  for (const o of SOLO[G.hero] || []){
    const pool = o.ally === 'apprentice' ? near.filter(a => a === app) : o.ally === 'squad' ? near.filter(a => a !== app) : near;
    for (const a of pool.sort((x, y) => flat(x.group.position, me.pos) - flat(y.group.position, me.pos))){
      const H = TEAMUPS[o.k].heroes, otherHero = H[0] === G.hero ? H[1] : H[0];
      const mate = { slot: -1, ally: a, hero: otherHero, pos: a.group.position, yaw: a.group.rotation.y, name: a.name || 'ALLY', group: a.group };
      const { a: A, b: B } = partFor(o.k, me, mate);
      const s = setupFor(o.k, A, B, keep);
      if (s) return { ...s, mate, solo: true };
    }
  }
  return null;
}

/* the offer that is up, kept steady: it follows its setup while that holds, stays a moment after it slips, and only then
   gives way to another */
function offerNow(){
  const now = performance.now(), was = T.cand, c = findCandidate(was);
  if (c && (!was || c.k === was.k || now - was.seen > TEAMUP.hold * 1000)) return { ...c, seen: now };
  if (was && !cdLeft(mySlot()) && now - was.seen < TEAMUP.hold * 1000 && (was.n == null || alive(byNid(was.n)) || !sharedFight() && coop())) return was;
  return c ? { ...c, seen: now } : null;
}

/* ---------------- THE PRESS ---------------- */
// true: the key was a team-up's (called, on its way, or a hair late), so it does nothing else
export function teamupPress(){
  if (!allowed()) return false;
  const now = performance.now(), c = T.cand;
  if (!c || now - T.asked < TEAMUP.grace * 1000) return teamupAnswerable();
  const me = meNow(), { a, b } = partFor(c.k, me, c.mate);
  if (c.solo){ start({ k: c.k, a: a.me ? 0 : -1, b: b.me ? 0 : -1, by: 0, n: c.n, x: c.x, y: c.y, z: c.z, ally: c.mate.ally, solo: true }); return true; }
  const o = { t: 'tu', k: c.k, a: a.slot, b: b.slot, by: me.slot, n: c.n, x: c.x, y: c.y, z: c.z };
  T.asked = now;
  if (net.role === 'host') referee(o); else send(o);
  return true;
}
on('tu', (m) => {
  const from = m.from || 0;
  if (net.role !== 'host' || !TEAMUPS[m.k] || (m.a !== from && m.b !== from) || m.a === m.b) return;
  referee({ k: m.k, a: m.a, b: m.b, by: from, n: m.n, x: +m.x || 0, y: +m.y || 0, z: +m.z || 0 });
});
// THE REFEREE (the host): both heroes here and free, and the foe still standing (else whoever is right beside where it stood)
function referee(o){
  const here = partnerStand(), fit = (slot) => !cdLeft(slot) && (slot === mySlot() ? present() : here.some(P => P.slot === slot && !P.away));
  if (pvpOn() || G.cutscene || !fit(o.a) || !fit(o.b)) return;
  let n = o.n;
  if (n != null && sharedFight() && !alive(byNid(n))){
    const e = nearestTo(o, 5, x => !bossy(x));
    if (!e) return;
    n = nidOf(e);
  }
  const go = { t: 'tug', k: o.k, a: o.a, b: o.b, by: o.by, n, x: o.x, y: o.y, z: o.z };
  send(go);
  start(go);
}
on('tug', (m) => { if (net.role !== 'host' && TEAMUPS[m.k]) start(m); });

/* ---------------- THE MOVE ---------------- */
// where a part's hero stands (and its body, for the effects), on this screen
function partOf(run, slot){
  if (slot === -1) return run.m.ally ? { pos: run.m.ally.group.position, group: run.m.ally.group, ally: run.m.ally } : null;
  if (slot === (run.m.solo ? 0 : mySlot())) return { pos: playerPos(), group: player.group, me: true };
  const P = partnerStand().find(q => q.slot === slot);
  return P ? { pos: P.pos, group: P.group } : null;
}

function start(m){
  const D = TEAMUPS[m.k];
  const me = m.solo ? 0 : mySlot();
  const role = m.a === me ? 'a' : m.b === me ? 'b' : null;
  const lead = m.by === me, now = performance.now();
  if (m.solo) T.cds.set(0, G.gt + TEAMUP.soloCd);
  else for (const s of [m.a, m.b]) T.cds.set(s, G.gt + TEAMUP.cd);
  if (role){
    T.done++; if (!m.solo) deed('team');
    if (T.cand) T.goneAt = now;
    T.cand = null; T.asked = -1e9;
  }
  if (lead){
    T.faceUntil = G.gt + TEAMUP.square;
    player.teamFace = Math.atan2(m.x - playerPos().x, m.z - playerPos().z);
  }
  const shared_ = sharedFight() || !coop();
  const run = { k: m.k, D, m, t: 0, role, lead, own: owns(role), fired: {}, mul: m.solo ? TEAMUP.soloMul : 1,
                at: V3(m.x, m.y || 0, m.z), seats: [m.a, m.b] };
  run.target = m.n == null ? null : shared_ ? byNid(m.n) : nearestTo(run.at, 5);
  if (run.target && lead) player.teamFace = Math.atan2(run.target.group.position.x - playerPos().x, run.target.group.position.z - playerPos().z);
  T.runs.push(run);
  // the partner hears whose call it was; the move's own name shows once, where it lands
  const pa = partOf(run, m.a), pb = partOf(run, m.b);
  if (role && !lead) T.note = { text: '<b>' + esc(nameOf(m.by)) + '</b> · ' + D.name, until: now + 1600 };
  if (pa) bark(pa.group, D.says[0]);
  if (pb) bark(pb.group, D.says[1]);
  if (role){ sfx(660, 0.12, 'triangle', 0.06, 990); sfx(990, 0.16, 'triangle', 0.04, 1480); }
  if (MOVES[m.k].start) MOVES[m.k].start(run, pa, pb);
}
// a payoff landing: everyone feels it, only the caller's clock dips (a partner's own fight never stutters for it)
function impact(run, shake, stop, slow = 1){
  G.shake = Math.max(G.shake, run.role ? shake : shake * 0.5);
  if (!run.lead) return;
  G.hitstop = Math.max(G.hitstop, stop);
  if (slow){ G.slowmo = Math.min(G.slowmo, TEAMUP.slowmo); G.slowmoT = Math.max(G.slowmoT, TEAMUP.slowT * slow); }
}
// this hero's half of the gesture, unless his hands are already busy with the fight
function gesture(kind, dur){
  if (isGunner()){ player.aiming = Math.max(player.aiming, dur); return; }
  if (!(player.atkT > 0) && !player.fin && !player.saberLock && !player.blockHeld) castGesture(kind, dur);
}
const nearestTo = (p, r, ok) => { let best = null, bd = r; for (const e of foes()){ if (ok && !ok(e)) continue; const d = flat(e.group.position, p); if (d < bd){ bd = d; best = e; } } return best; };

/* landing a blow from a team-up (the owner of the foes only): a boss takes a capped share, a raid boss's sunder bar a chunk */
function hit(run, e, dmg, dir, knock, opts){
  if (!alive(e) && e !== shared.boss) return;
  dmg *= run.mul * (player.up.dmg || 1);   // (grows with the hero's damage upgrades, as the rocket and the powers do)
  e.teamCd = Math.max(e.teamCd || 0, G.gt + 1);   // (the team strike doesn't stack on a team-up: game/teamstrike.js)
  if (e === shared.boss){ if (e.hp > 0){ damageBoss(Math.min(dmg, e.maxHp * TEAMUP.boss.cap)); if (opts && opts.stagger) bossStagger(); } return; }
  if (e.fin){ teamupSunder(e, TEAMUP.boss.sunder * run.mul); dmg = Math.min(dmg, e.maxHp * TEAMUP.boss.cap); }
  else if (e.champion || e.warbringer) dmg = Math.min(dmg, e.maxHp * TEAMUP.boss.cap * 2.5);
  damageEnemy(e, dmg, dir || null, knock || 0, !!(opts && opts.fin), false, opts && opts.slide ? { slide: true } : undefined);
}
const away = (from, e) => { const q = e.group.position, dx = q.x - from.x, dz = q.z - from.z, l = Math.hypot(dx, dz) || 1; return V3(dx / l, 0, dz / l); };

// a beat of the move at time `at` (s from the go), once
const once = (run, key, at, fn) => { if (run.t >= at && !run.fired[key]){ run.fired[key] = true; fn(); } };

const MOVES = {
  /* LIFT & LAUNCH — up it goes in the Force, and the rocket meets it in the air */
  lift: {
    start(run, pa){
      if (run.role) gesture('pull', run.D.hit);
      if (run.own && run.target && run.target !== shared.boss){ const e = run.target; e.state = 'stasis'; e.st = run.D.dur + 0.6; e.vel.set(0, 0, 0); }
      if (run.target) run.y0 = run.target.group.position.y;
    },
    step(run, dt, pa, pb){
      const e = run.target, D = run.D;
      if (e && alive(e)){
        const q = e.group.position;
        if (run.own && run.t < D.hit && e !== shared.boss){ e.state = 'stasis'; const k = clamp(run.t / (D.hit * 0.75), 0, 1); q.y = run.y0 + D.rise * (1 - (1 - k) ** 3); e.group.rotation.x = Math.sin(run.t * 5) * 0.12 * k; }
        if (Math.random() < 0.6) motes(q.clone().setY(q.y + 1.2), 0x8fd8ff, 2, 0.8, { life: 0.4 });
      }
      once(run, 'fire', D.hit - 0.45, () => {
        if (!pb) return;
        const from = pb.pos.clone().setY(pb.pos.y + 1.5);
        if (run.role === 'b'){ player.recoil = 0.35; G.shake = Math.max(G.shake, 0.3); }
        S.rocket();
        run.rocket = projectile(from, 0.1, 0xb8c2cc);
      });
      if (run.rocket){ const to = e && alive(e) ? e.group.position.clone().setY(e.group.position.y + 1.2) : run.at.clone().setY(2.5); fly(run.rocket, to, (run.t - (D.hit - 0.45)) / 0.45); }
      once(run, 'breath', D.hit - 0.25, () => event('breath', run.at, { secs: 0.3 }));
      once(run, 'hit', D.hit, () => {
        dropProjectile(run.rocket); run.rocket = null;
        const p = e && (alive(e) || e === shared.boss) ? e.group.position.clone().setY(e.group.position.y + 1.2) : run.at.clone().setY(2);
        explosion(p, D.splash, true); S.boom(p, 1.6); impact(run, 1.2, 0.1);
        floater(p, 'LIFT & LAUNCH', '#ffd24a');
        if (!run.own) return;
        if (e && alive(e)){ e.state = 'ragdoll'; e.st = 0; e.vel.set(0, 9, 0); hit(run, e, D.dmg, V3(0, 0, 0).add(away(pa ? pa.pos : p, e)), D.knock); if (!e.dead && e !== shared.boss){ e.state = 'ragdoll'; e.vel.y = Math.max(e.vel.y, 8); } }
        for (const o of foes()) if (o !== e && !bossy(o) && o.group.position.distanceTo(p) < D.splash + 1) hit(run, o, D.splashDmg, away(p, o), D.knock * 0.6);
      });
    },
  },

  /* VAULT DROP — the Mando's whipcord catches the Jedi's hand and slings them over the front rank: a plunging Force slam where they land */
  vault: {
    start(run, pa, pb){
      const D = run.D;
      if (run.role === 'a') gesture('pull', 0.4);
      if (run.role === 'b') T.fly = { s: playerPos().clone(), end: run.at.clone(), h: D.height, dur: D.hit, t: 0, slam: true };
      run.cord = cord(0xc8ccd0);
      sfx(900, 0.08, 'square', 0.05, 320);
      groundRing(V3(run.at.x, 0.1, run.at.z), 0xffd24a, 5.5, D.hit, 0.8);
    },
    step(run, dt, pa, pb){
      const D = run.D;
      stepCord(run.cord, pa, pb, run.t, D.cord);
      once(run, 'breath', D.hit - 0.3, () => event('breath', run.at, { secs: 0.35 }));
      once(run, 'slam', D.hit, () => {
        const p = V3(run.at.x, 0.1, run.at.z);
        spawnGroundShock(p, 0x8fd8ff, D.radius + 2, 0.6, 0.9); explosion(V3(p.x, 0.6, p.z), D.radius * 0.6, false);
        S.slam(p); S.boom(p, 1.3); impact(run, 1.4, 0.1);
        floater(V3(p.x, 2, p.z), 'VAULT DROP', '#ffd24a');
        if (!run.own) return;
        for (const e of foes()){
          const d = flat(e.group.position, p);
          if (d > D.radius) continue;
          hit(run, e, D.dmg * (1 - d / D.radius * 0.4), away(p, e), D.knock);
          if (!e.dead && !tough(e)){ e.state = 'knockdown'; e.st = 1.2; e.vel.set(away(p, e).x * 7, 6, away(p, e).z * 7); }
        }
      });
    },
  },

  /* PIN & FINISH — the trooper's fire pins a blade foe where it stands; the Jedi closes and finishes it */
  pin: {
    start(run){
      const e = run.target, D = run.D;
      if (run.role === 'a') gesture('push', D.dur);
      if (run.own && e && alive(e)){
        e.suppT = Math.max(e.suppT || 0, G.gt + D.pinT); e.fear = 0.35; e.fearAt = G.gt;
        staggerEnemy(e, 0, 0, 'PINNED'); e.st = Math.max(e.st || 0, D.pinT); e.stumble = 0;
        hit(run, e, D.dmg, V3(0, 0, 0), 0);
        if (!e.dead){ e.state = 'stagger'; e.st = Math.max(e.st || 0, D.pinT); }
      }
    },
    step(run, dt, pa, pb){
      const e = run.target, D = run.D;
      if (pa && e && alive(e) && run.t < D.hit + 0.3 && Math.random() < 0.45){
        const from = pa.pos.clone().setY(pa.pos.y + 1.4), to = e.group.position.clone().setY(e.group.position.y + 1.1 + (Math.random() - 0.5) * 0.6);
        tracer(from, to, run.m.solo ? 0x6fd0ff : 0x7fc0ff); if (Math.random() < 0.4) S.squadShot(from);
      }
      // the Jedi called it: in at a run while the fire holds him, and the form's finisher (a guest's reaches the host as its
      // own blows: net/run.js). The trooper called it: he's left reeling, and the finish is the Jedi's to take or leave
      if (run.role !== 'b' || !run.lead) return;
      once(run, 'close', D.hit - 0.24, () => {
        if (!e || !alive(e)) return;
        const pp = playerPos(), q = e.group.position, d = flat(pp, q), r = bodyRadius(e), k = d > r + 1.0 ? (d - r - 0.9) / d : 0;
        if (k) T.fly = { s: pp.clone(), end: V3(pp.x + (q.x - pp.x) * k, pp.y, pp.z + (q.z - pp.z) * k), h: 0, dur: 0.24, t: 0 };
        T.faceUntil = G.gt + 0.4; player.teamFace = Math.atan2(q.x - pp.x, q.z - pp.z);
      });
      once(run, 'fin', D.hit + 0.02, () => {
        if (!e || !alive(e)) return;
        const pp = playerPos(), q = e.group.position;
        T.fly = null; player.teamFace = player.faceYaw = Math.atan2(q.x - pp.x, q.z - pp.z);
        if (e.state !== 'stagger' && !e.net){ e.state = 'stagger'; e.st = Math.max(e.st || 0, 1); }
        if (!tryFinisher(e)) damageEnemy(e, D.dmg * 3 * run.mul, away(pp, e), 10, true);
        floater(q.clone().setY(q.y + 2.2), 'PIN & FINISH', '#ffd24a');
      });
    },
  },

  /* SHIELD DOME — the Jedi throws a barrier up over the trooper and the squad: every enemy bolt dies on it */
  barrier: {
    start(run){ if (run.role) gesture('push', 0.4); },
    step(run, dt, pa){
      const D = run.D;
      once(run, 'dome', D.hit, () => {
        addTeamDome(run.at.x, run.at.z, D.radius, D.life);
        groundRing(V3(run.at.x, 0.1, run.at.z), 0x7fd0ff, D.radius, 0.5, 1);
        if (pa) sparks(pa.pos.clone().setY(pa.pos.y + 1.4), 0x9fe0ff, 14, 10, { life: 0.3 });
        S.barrier(); S.push(pa ? pa.pos : run.at); G.shake = Math.max(G.shake, 0.5);
        screenFlash('radial-gradient(ellipse at center, rgba(120,210,255,.25), transparent 60%)', 0.45, 0.35);
        floater(V3(run.at.x, 2.5, run.at.z), 'SHIELD DOME', '#9fe0ff');
        if (!run.own) return;
        for (const e of foes()){   // (whatever stood inside is shoved out to the rim)
          const d = flat(e.group.position, run.at);
          if (d < D.radius && !bossy(e)){ const a = away(run.at, e); if (tough(e)) flinchEnemy(e, a, 0.8); else { e.state = 'knockdown'; e.st = 0.8; e.vel.set(a.x * 9, 4, a.z * 9); } }
        }
      });
    },
  },

  /* MARKED VOLLEY — the trooper marks up to four, the Mando's micro-rockets take every mark at once */
  mark: {
    start(run, pa){
      const D = run.D, seed = run.target;
      run.marks = marksAround(foes(), seed && alive(seed) ? seed.group.position : run.at, D);
      if (run.role) gesture('push', 0.6);
      for (const e of run.marks){ const q = e.group.position; groundRing(V3(q.x, 0.1, q.z), 0xff5a4a, 1.4, 0.9, 1); floater(q.clone().setY(q.y + 2.4), 'MARKED', '#ff8a7a'); }
      sfx(1400, 0.06, 'square', 0.03, 1700);
    },
    step(run, dt, pa, pb){
      const D = run.D, launch = D.hit - 0.5;
      once(run, 'fire', launch, () => {
        if (!pb) return;
        if (run.role === 'b'){ player.recoil = 0.3; G.shake = Math.max(G.shake, 0.25); }
        if (pb.ally){ run.volley = true; return; }   // solo, a squadmate's part: a volley of bolts, not rockets
        S.rocket();
        run.birds = run.marks.map((e, i) => ({ e, p: projectile(pb.pos.clone().setY(pb.pos.y + 1.9), 0.06, 0xd8e0e8), side: i % 2 ? 1 : -1, from: pb.pos.clone().setY(pb.pos.y + 1.9) }));
      });
      for (const b of run.birds || []){
        const k = clamp((run.t - launch) / 0.5, 0, 1), to = alive(b.e) || b.e === shared.boss ? b.e.group.position.clone().setY(b.e.group.position.y + 1.2) : b.p.position;
        const mid = b.from.clone().lerp(to, 0.5).add(V3(b.side * 2, 3, 0));
        b.p.position.copy(b.from).multiplyScalar((1 - k) * (1 - k)).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(to, k * k);
        if (Math.random() < 0.5) puff(b.p.position.clone(), 0x9a958f, 0.12, 0.25, V3(0, 0.5, 0), { op: 0.6 });
      }
      if (run.volley && pb && run.t < D.hit + 0.2 && Math.random() < 0.6){
        const e = run.marks[(Math.random() * run.marks.length) | 0];
        if (e && (alive(e) || e === shared.boss)){ tracer(pb.pos.clone().setY(pb.pos.y + 1.4), e.group.position.clone().setY(e.group.position.y + 1.2), 0x6fd0ff); S.squadShot(pb.pos); }
      }
      once(run, 'hit', D.hit, () => {
        for (const b of run.birds || []){ const p = b.p.position.clone(); dropProjectile(b.p); explosion(p, 1.6, false); burst(p, 0xffb04a, 6, 6, 3); }
        S.boom(run.at, 1.0); impact(run, 0.8, 0, 0.7);
        if (run.own) for (const e of run.marks) hit(run, e, D.dmg, away(pb ? pb.pos : run.at, e), 8);
        run.birds = null;
      });
    },
  },

  /* FIRE SWEEP — the trooper's frag flushes the crowd, the Mando's flamer sweeps it */
  sweep: {
    start(run, pa){
      const D = run.D;
      if (run.role) gesture('push', 0.6);
      if (pa){ run.frag = projectile(pa.pos.clone().setY(pa.pos.y + 1.6), 0.12, 0x56605a); run.fragFrom = pa.pos.clone().setY(pa.pos.y + 1.6); S.jump(); }
      groundRing(V3(run.at.x, 0.1, run.at.z), 0xff8a3a, D.radius, D.hit, 0.8);
    },
    step(run, dt, pa, pb){
      const D = run.D;
      if (run.frag){ const k = clamp(run.t / D.hit, 0, 1), to = V3(run.at.x, 0.3, run.at.z); run.frag.position.copy(run.fragFrom).lerp(to, k); run.frag.position.y += Math.sin(k * Math.PI) * 4; }
      once(run, 'boom', D.hit, () => {
        dropProjectile(run.frag); run.frag = null;
        const p = V3(run.at.x, 0.5, run.at.z);
        explosion(p, D.radius * 0.7, false); S.boom(p, 1.2); impact(run, 0.9, 0.05, 0);
        floater(V3(p.x, 2.2, p.z), 'FIRE SWEEP', '#ffb04a');
        if (run.own) for (const e of foes()){ const d = flat(e.group.position, p); if (d < D.radius) hit(run, e, D.dmg * (1 - d / D.radius * 0.4), away(p, e), D.knock); }
      });
      // the flame, from the Mando across the crowd
      if (run.t > D.hit && run.t < D.hit + D.burn && pb && pb.ally){   // solo, a squadmate's part: fire into the smoke
        if (Math.random() < 0.5) tracer(pb.pos.clone().setY(pb.pos.y + 1.4), V3(run.at.x + (Math.random() - 0.5) * D.radius, 1, run.at.z + (Math.random() - 0.5) * D.radius), 0x6fd0ff);
      } else if (run.t > D.hit && run.t < D.hit + D.burn && pb){
        const from = pb.pos.clone().setY(pb.pos.y + 1.3), to = V3(run.at.x, 0.8, run.at.z), sw = Math.sin((run.t - D.hit) / D.burn * Math.PI * 2) * 2.5;
        const side = V3(-(to.z - from.z), 0, to.x - from.x).normalize();
        for (let i = 0; i < 3; i++){ const k = Math.random(); burst(from.clone().lerp(to.clone().addScaledVector(side, sw), k), k < 0.5 ? 0xffd34a : 0xff7a2a, 1, 3, 2, 0.9); }
      }
      if (run.own && run.t > D.hit && run.t < D.hit + D.burn){
        const tick = D.burnDmg * dt / D.burn * run.mul * (player.up.dmg || 1);
        for (const e of foes()) if (!bossy(e) && flat(e.group.position, run.at) < D.radius && alive(e)) damageEnemy(e, tick, null, 0, false, true);
      }
    },
  },

  /* TWIN PUSH — two pushes as one wave: it floors anything in front, and even the big ones reel */
  push: {
    start(run){ if (run.role) gesture('push', run.D.hit + 0.2); },
    step(run, dt, pa, pb){
      const D = run.D;
      once(run, 'wave', D.hit, () => {
        const mid = pa && pb ? V3((pa.pos.x + pb.pos.x) / 2, 0, (pa.pos.z + pb.pos.z) / 2) : (pa || pb) ? (pa || pb).pos.clone() : run.at.clone();
        const dir = V3(run.at.x - mid.x, 0, run.at.z - mid.z).normalize();
        for (const q of [pa, pb]) if (q){ const p = q.pos.clone().setY(q.pos.y + 1.3); sparks(p, 0x8fd8ff, 14, 14, { dir, cone: 0.5, life: 0.35, grav: 0, stretch: 4 }); }
        spawnGroundShock(mid.clone().addScaledVector(dir, 3).setY(0.1), 0x8fd8ff, D.range * 0.6, 0.45, 0.8);
        S.push(mid); S.repulse(mid, true); impact(run, 1.0, 0.08);
        floater(mid.clone().setY(2.4), 'TWIN PUSH', '#bfe8ff');
        if (!run.own) return;
        for (const e of foes()){
          const q = e.group.position, dx = q.x - mid.x, dz = q.z - mid.z, d = Math.hypot(dx, dz);
          if (d > D.range || (d > 1 && (dx * dir.x + dz * dir.z) / d < D.cone)) continue;
          const kd = V3(dx / (d || 1), 0, dz / (d || 1));
          hit(run, e, D.dmg * (1 - d / D.range * 0.5), kd, D.knock * (1 - d / D.range * 0.4), { stagger: true });
          if (e.dead || e === shared.boss) continue;
          if (tough(e)) staggerEnemy(e, kd.x, kd.z, 'REELING');
          else { e.state = 'ragdoll'; e.st = 0; e.vel.set(kd.x * D.knock, 5, kd.z * D.knock); }
        }
      });
    },
  },

  /* BACK TO BACK — a cut all round from the two of them, then each one covers the other's back (player/damage.js reads
     player.backT: a melee blow from behind is turned by your partner) */
  backs: {
    start(run){
      if (run.role){ gesture('repulse', 0.4); player.backT = G.gt + run.D.guard; }
    },
    step(run, dt, pa, pb){
      const D = run.D;
      once(run, 'ring', D.hit, () => {
        const mid = pa && pb ? V3((pa.pos.x + pb.pos.x) / 2, 0, (pa.pos.z + pb.pos.z) / 2) : run.at.clone();
        spawnGroundShock(mid.clone().setY(0.1), 0xbfe8ff, D.cut + 1, 0.4, 0.9);
        groundRing(mid.clone().setY(0.1), 0xffd24a, D.cut, 0.5, 1);
        S.swing('strong'); impact(run, 0.6, 0.06, 0);
        floater(mid.clone().setY(2.4), 'BACK TO BACK', '#bfe8ff');
        if (!run.own) return;
        for (const e of foes()){ const d = flat(e.group.position, mid); if (d < D.cut) hit(run, e, D.dmg, away(mid, e), D.knock, { stagger: true }); }
      });
    },
  },

  /* CROSSFIRE — a foe caught between two Mandos: a rocket from each side at once, and the armour cracks */
  cross: {
    start(run){ if (run.role) gesture('push', run.D.hit); },
    step(run, dt, pa, pb){
      const e = run.target, D = run.D, launch = D.hit - 0.4;
      const aim = () => (e && (alive(e) || e === shared.boss) ? e.group.position.clone().setY(e.group.position.y + 1.2) : run.at.clone().setY(1.5));
      once(run, 'fire', launch, () => {
        if (run.role){ player.recoil = 0.35; G.shake = Math.max(G.shake, 0.3); }
        run.birds = [];
        for (const q of [pa, pb]){
          if (!q) continue;
          if (q.ally){ for (let i = 0; i < 4; i++) setTimeout(() => { tracer(q.pos.clone().setY(q.pos.y + 1.4), aim(), 0x6fd0ff); S.squadShot(q.pos); }, i * 70); continue; }
          S.rocket(); run.birds.push(projectile(q.pos.clone().setY(q.pos.y + 1.9), 0.1, 0xb8c2cc));
        }
      });
      for (const b of run.birds || []) fly(b, aim(), (run.t - launch) / 0.4);
      once(run, 'breath', D.hit - 0.25, () => event('breath', run.at, { secs: 0.3 }));
      once(run, 'hit', D.hit, () => {
        for (const b of run.birds || []) dropProjectile(b); run.birds = null;
        const p = aim();
        explosion(p, D.splash, true); burst(p, 0xffb04a, 14, 9, 4); S.boom(p, 1.5);
        impact(run, 1.1, 0.1);
        floater(p.clone().setY(p.y + 1), 'CROSSFIRE', '#ffd24a');
        if (!run.own) return;
        if (e && (alive(e) || e === shared.boss)){
          const side = pa && pb ? V3(pb.pos.z - pa.pos.z, 0, pa.pos.x - pb.pos.x).normalize() : away(run.at, e);
          hit(run, e, D.dmg, side, D.knock * 0.4, { stagger: true });
          if (!e.dead && e !== shared.boss){ if (tough(e)) staggerEnemy(e, side.x, side.z, 'ARMOUR CRACKED'); else { e.state = 'ragdoll'; e.st = 0; e.vel.set(side.x * 4, 9, side.z * 4); } }
        }
        for (const o of foes()) if (o !== e && !bossy(o) && flat(o.group.position, p) < D.splash) hit(run, o, D.splashDmg, away(p, o), D.knock);
      });
    },
  },

  /* ARTILLERY CALL — one trooper paints a far crowd, the other calls it in: shells walk across it */
  barrage: {
    start(run, pa){
      const D = run.D;
      if (run.role) gesture('push', 0.6);
      if (pa) tracer(pa.pos.clone().setY(pa.pos.y + 1.4), V3(run.at.x, 0.2, run.at.z), 0xff4a3a);
      groundRing(V3(run.at.x, 0.1, run.at.z), 0xff5a4a, D.spread + D.radius, D.hit, 0.9);
      floater(V3(run.at.x, 2.4, run.at.z), 'TARGET PAINTED', '#ff8a7a');
      sfx(520, 0.1, 'square', 0.04, 780); setTimeout(() => sfx(780, 0.1, 'square', 0.04, 520), 130);
    },
    step(run, dt, pa){
      const D = run.D;
      if (pa && run.t < D.hit && Math.random() < 0.25) tracer(pa.pos.clone().setY(pa.pos.y + 1.4), V3(run.at.x, 0.2, run.at.z), 0xff4a3a);
      for (let i = 0; i < D.shells; i++){
        // (the same spots on every screen: a fixed spiral round the mark)
        const a = i * 2.4, r = i === 0 ? 0 : D.spread * (0.45 + 0.55 * (i / D.shells)), p = V3(run.at.x + Math.sin(a) * r, 0.3, run.at.z + Math.cos(a) * r), at = D.hit + i * D.every;
        once(run, 'streak' + i, at - 0.12, () => tracer(p.clone().setY(26), p, 0xffd9a0));
        once(run, 'shell' + i, at, () => {
          explosion(p, D.radius * 0.8, false); S.boom(p, 1.0); impact(run, 0.7, 0, i ? 0 : 0.6);
          if (i === 0) floater(V3(p.x, 2.4, p.z), 'ARTILLERY CALL', '#ffb04a');
          if (!run.own) return;
          for (const e of foes()){ const d = flat(e.group.position, p); if (d < D.radius && !bossy(e)) hit(run, e, D.dmg * (1 - d / D.radius * 0.4), away(p, e), D.knock); }
        });
      }
    },
  },
};

/* ---------------- every frame ---------------- */
// before the hero's own update (main.js): the moves play, the prompt shows. dt: the game's (slowed) step
export function updateTeamups(dt){
  if (G.mode !== 'play'){ if (T.runs.length) resetTeamups(); T.cand = null; prompt(null); aimMark(null); return; }
  updateTeamDomes(dt, G.gt);
  for (let i = T.runs.length - 1; i >= 0; i--){
    const run = T.runs[i];
    run.t += dt;
    const pa = partOf(run, run.m.a), pb = partOf(run, run.m.b);
    if (MOVES[run.k].step) MOVES[run.k].step(run, dt, pa, pb);
    if (run.m.ally && run.m.ally.group){ const g = run.m.ally.group, to = Math.atan2(run.at.x - g.position.x, run.at.z - g.position.z) - g.rotation.y; g.rotation.y += Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 12); }
    if (run.t >= Math.max(run.D.dur, run.D.hit + (run.D.shells || 0) * (run.D.every || 0)) + 0.1){   // (the move plays out past the commitment, for a barrage's last shells)
      dropCord(run.cord); T.runs.splice(i, 1); }
  }
  if (G.gt >= T.faceUntil && !T.fly || player.firing) player.teamFace = null;
  // the offer: looked for a few times a second, not every frame
  if ((T.checkT -= dt) <= 0){
    T.checkT = TEAMUP.check;
    const was = T.cand;
    T.cand = allowed() ? offerNow() : null;
    if (was && !T.cand) T.goneAt = performance.now();
  }
  if (T.note && performance.now() > T.note.until) T.note = null;
  prompt(T.cand ? { kind: 'go', k: T.cand.k, name: T.cand.mate.name } : T.note ? { kind: 'note', text: T.note.text } : null);
  // ...and on the ground, where it would land: a gold ring under the foe (or the crowd, or the spot)
  aimMark(T.cand);
}

// after the hero's own update: the caller's flight (VAULT DROP, PIN & FINISH) puts the body where the arc says
export function updateTeamupFlight(dt){
  const F = T.fly;
  if (!F) return;
  if (G.mode !== 'play'){ T.fly = null; return; }
  F.t += dt;
  const k = clamp(F.t / F.dur, 0, 1), pp = playerPos();
  const x = F.s.x + (F.end.x - F.s.x) * k, z = F.s.z + (F.end.z - F.s.z) * k;
  const y = F.s.y + (F.end.y - F.s.y) * k + F.h * 4 * k * (1 - k);
  pp.set(x, Math.max(0, y), z);
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; if (F.h) player.grounded = false;
  if (F.slam && !F.opened && F.dur - F.t < 0.27){ F.opened = true; castGesture('repulse', 0.6); }   // (folded up in the air, the arms flung open as they land)
  if (k >= 1){ if (F.slam) player.vy = -8; T.fly = null; }
}

export function resetTeamups(){
  for (const run of T.runs){ dropCord(run.cord); dropProjectile(run.rocket); dropProjectile(run.frag); for (const b of run.birds || []) dropProjectile(b.p || b); }
  T.runs.length = 0; T.fly = null; T.cds.clear(); T.cand = null; T.note = null; T.asked = T.goneAt = T.faceUntil = -1e9;
  player.teamFace = null; player.backT = 0;
  clearTeamDomes(); aimMark(null);
}
on('closed', () => { T.cds.clear(); T.cand = null; });

/* ---------------- THE PROMPT (at the foot of the screen) ---------------- */
function prompt(p){
  const key = p ? p.kind + (p.text || p.k + p.name) : '';
  if (key === T.shown && !(p && pad.active !== T.padShown)) return;
  T.shown = key; T.padShown = pad.active;
  if (!T.el){ T.el = document.createElement('div'); T.el.id = 'teamupp'; document.getElementById('hud').appendChild(T.el); }
  if (!p){ T.el.className = ''; return; }
  const K = pad.active ? padKeys(TEAMUP.alt.toUpperCase()) : inputKeys(TEAMUP.key.toUpperCase());
  T.el.innerHTML = p.kind === 'note' ? '<span>' + p.text + '</span>'
    : '<kbd>' + K + '</kbd><span><b>' + TEAMUPS[p.k].name + '</b>' + (p.name ? ' · ' + esc(p.name) : '') + '</span>';
  T.el.className = 'on ' + p.kind;
}
// an offer is up, or was a moment ago: the key (a pad's D-pad down) is the team-up's and never its own bind (engine/input.js, engine/gamepad.js)
export const teamupAnswerable = () => G.mode === 'play' && (!!T.cand || performance.now() - T.goneAt < TEAMUP.grace * 1000);
shared.teamupUp = teamupAnswerable;
shared.teamupFly = teamupBusy;   // (nothing lands on the caller while the move carries them: player/damage.js)
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------------- the pieces the moves are drawn with ---------------- */
// the offer's ground ring: what the team-up would land on
let mark = null;
function aimMark(c){
  if (!c){ if (mark) mark.visible = false; return; }
  if (!mark){
    mark = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mark.rotation.x = -Math.PI / 2; mark.renderOrder = 6; scene.add(mark);
  }
  const D = TEAMUPS[c.k], e = c.n != null ? byNid(c.n) : null, q = e && e.group ? e.group.position : c;
  const r = e ? Math.max(1.1, bodyRadius(e) + 0.6) : (D.radius || D.crowd || D.ring || 3);
  mark.visible = true; mark.position.set(q.x, 0.08, q.z);
  mark.scale.setScalar(r * (1 + Math.sin(G.gt * 6) * 0.05));
  mark.material.opacity = 0.45 + Math.sin(G.gt * 6) * 0.15;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// the Mando's whipcord, from his hand to the partner's while it slings them
function cord(color){
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }));
  line.frustumCulled = false; scene.add(line);
  return line;
}
function stepCord(line, pa, pb, t, dur){
  if (!line) return;
  line.visible = !!(pa && pb) && t < dur;
  if (!line.visible) return;
  _a.copy(pa.pos).setY(pa.pos.y + 1.4); _b.copy(pb.pos).setY(pb.pos.y + 1.7);
  const at = line.geometry.attributes.position;
  at.setXYZ(0, _a.x, _a.y, _a.z); at.setXYZ(1, _b.x, _b.y, _b.z); at.needsUpdate = true;
}
function dropCord(line){ if (!line) return; scene.remove(line); line.geometry.dispose(); line.material.dispose(); }

function projectile(from, r, color){
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, r * 3.5, 4, 6), new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.4, emissive: 0xff8a2a, emissiveIntensity: 0.3 }));
  m.position.copy(from);
  scene.add(m);
  return m;
}
function fly(m, to, k){
  if (!m) return;
  k = clamp(k, 0, 1);
  const from = m.userData.from || (m.userData.from = m.position.clone());
  const was = m.position.clone();
  m.position.copy(from).lerp(to, k * k);
  const d = m.position.clone().sub(was); if (d.lengthSq() > 1e-6) m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
  if (Math.random() < 0.8) puff(m.position.clone(), 0x8a8580, 0.18, 0.3, V3(0, 0.6, 0), { op: 0.7 });
}
function dropProjectile(m){ if (!m) return; scene.remove(m); m.geometry.dispose(); m.material.dispose(); }

const tracers = [];
function tracer(from, to, color){
  const d = to.clone().sub(from), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 4, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  m.position.copy(from).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
  scene.add(m); tracers.push({ m, t: 0 });
  sparks(to, color, 3, 4, { life: 0.15 });
  if (tracers.length > 24) killTracer(0);
}
function killTracer(i){ const o = tracers[i]; scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); tracers.splice(i, 1); }
export function updateTeamupFx(dt){
  for (let i = tracers.length - 1; i >= 0; i--){ const o = tracers[i]; o.t += dt; o.m.material.opacity = Math.max(0, 0.9 - o.t * 9); if (o.t > 0.1) killTracer(i); }
}

/* ---------------- for the smoke tests ---------------- */
export const teamupInfo = () => ({ cand: T.cand ? { k: T.cand.k, n: T.cand.n, mate: T.cand.mate.slot, solo: !!T.cand.solo } : null, busy: teamupBusy(), cd: cdLeft(mySlot()),
  runs: T.runs.map(r => ({ k: r.k, t: +r.t.toFixed(2), role: r.role, lead: r.lead, own: r.own })), done: T.done,
  prompt: T.el ? T.el.className : '', domes: teamDomeCount(), backs: Math.max(0, (player.backT || 0) - G.gt) });
