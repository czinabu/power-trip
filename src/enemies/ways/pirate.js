// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE PIRATES WANT WHAT YOU ARE CARRYING (data/ways.js pirate). For each hero:
     COUNT   do they outweigh you? If not, nobody goes for your pack: the ones with blades back off and jeer from there,
             wide open. Go at one while he does and he is caught with his arms in the air
     JEER    weapons up, shouting, all of them at once. One is ringed in gold: he is the thief
     RUSH    they come in together. In reach, they fight as anybody does, but the thief makes for your pack
     GRAB    his hand goes out: a blow you can parry, block, or not be there for
     LOOT    he has it, and he runs. Hurt him and he drops it, and it mends whoever is near. Left alone, he is away with it
   And their captain has a nerve: hurt enough, he runs, and so does everybody round him (enemies/rout.js).
   Modes: b backing off · h jeering from there · c jeering · r rushing · t the thief coming · g his grab · l running with it · d he has dropped it · a away with it ·
   n the captain's nerve gone */

import { G, player } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { WAYS } from '../../data/ways.js';
import { diffTellMul } from '../../data/difficulty.js';
import { enemyDmgScale } from '../../game/survival.js';
import { hooks } from '../../net/run.js';
import { tellFx } from '../../fx/tells.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { playerPos, maxHp } from '../../player/helpers.js';
import { hurtPlayer } from '../../player/damage.js';
import { duelOf } from '../bubble.js';
import { breakLine } from '../rout.js';
import { dropToken } from '../director.js';
import { at, span, flat, bearing, lost, able, aside, going, mode, busy, take, ours, send, release, open, leaveOpen, clearSpot, posture, face, teach } from './kit.js';
import { ringMark } from './marks.js';
import { FOE_COST } from '../../data/lineups.js';
import { players, huntable } from '../../player/players.js';
import { squadIn } from '../../allies/squad.js';

const P = WAYS.pirate;
const hands = (e) => !e.t.ranged && !e.t.heavy && !e.t.shield && !e.t.fly;   // (light enough on his feet for a thief)
const letGo = (e) => { if (lost(e)) return; if (e.wayBusy) release(e, 0.1); if (e.wm) mode(e, ''); };

const H = P.hang;
function outweigh(hp, list){
  let n = 0, side = squadIn(hp.x, hp.z, H.near) * H.mate;
  for (const o of players) if (huntable(o) && flat(o.pos, hp) < H.near) side += H.hero;
  for (const e of list) if (flat(e.group.position, hp) < P.reach) n += FOE_COST[e.type] || 1;
  return n > side;
}
function backOff(S, hp, list){
  const C = list.filter(e => !e.t.ranged && !e.t.fly && !e.t.heavy && able(e) && !e.token && flat(e.group.position, hp) < P.reach).sort((a, b) => flat(a.group.position, hp) + aside(a, 6) - flat(b.group.position, hp) - aside(b, 6)).slice(0, H.most), J = [];
  for (const e of C){
    const b = bearing(e.group.position, hp), r = Math.max(span(H.at), Math.min(flat(e.group.position, hp), 12)), o = [0, 0.4, -0.4, 0.8, -0.8].find(o => clearSpot(hp.x + Math.sin(b + o) * r, hp.z + Math.cos(b + o) * r, hp));
    if (o == null) continue;
    busy(e); mode(e, 'b'); send(e, hp.x + Math.sin(b + o) * r, hp.z + Math.cos(b + o) * r, { pace: H.pace, near: 0.6, round: false, face: false }); J.push({ e, t: H.back, up: false });
  }
  if (J.length) S.J = J;
  return !!J.length;
}
function hanging(dt, hero, S){
  const hp = hero.pos;
  for (let i = S.J.length - 1; i >= 0; i--){
    const j = S.J[i], e = j.e, off = () => S.J.splice(i, 1);
    j.t -= dt;
    if (!j.up){
      if (!going(e) || !e.waySpot){ letGo(e); off(); continue; }   // (nowhere to go any more: on fire, or he has run)
      if (j.t > 0 && flat(e.group.position, e.waySpot) > 0.8) continue;
      take(e); mode(e, 'h'); leaveOpen(e, 0.1); j.up = true; j.t = H.jeer; continue;
    }
    if (!ours(e)){ letGo(e); off(); continue; }
    face(e, hp, dt); leaveOpen(e, 0.1);
    if (flat(e.group.position, hp) < H.rush){ open(e, H.caught); mode(e, 'j', 0, H.caught); off(); } else if (j.t <= 0){ letGo(e); off(); }
  }
  if (!S.J.length){ S.J = null; S.cd = span(P.every); }
}
function start(S, hp, list){
  const C = list.filter(e => !e.t.fly && !e.t.sniper && !e.t.officer && able(e, true) && flat(e.group.position, hp) < P.reach)
    .sort((a, b) => flat(a.group.position, hp) + aside(a, 6) - flat(b.group.position, hp) - aside(b, 6));
  if (C.length < P.min) return false;
  const thief = C.find(hands) || C.find(e => !e.t.heavy && !e.t.shield) || null, m = C.filter(e => e !== thief).slice(0, at(P.most));
  S.K = { st: 'jeer', t: P.jeer * diffTellMul(), m, thief };
  for (const e of m){ take(e); mode(e, 'c'); }
  if (thief){ take(thief); mode(thief, 't'); }
  return true;
}
function rushing(dt, hero, S){
  const K = S.K, hp = hero.pos;
  K.t -= dt;
  if (K.st === 'jeer'){
    for (const e of [...K.m, K.thief]) if (e && ours(e)) face(e, hp, dt);
    if (K.t > 0) return;
    K.st = 'rush'; K.t = P.rush.time;
    K.m = K.m.filter(ours); if (K.thief && !ours(K.thief)){ letGo(K.thief); K.thief = null; }
    for (const e of [...K.m, K.thief]) if (e){ release(e, 0); e.state = 'chase'; e.st = 0; busy(e); }
    for (const e of K.m) mode(e, 'r');
  }
  for (let i = K.m.length - 1; i >= 0; i--){
    const e = K.m[i], d = lost(e) ? 0 : flat(e.group.position, hp);
    if (!going(e) || d < P.rush.near || K.t <= 0){ letGo(e); K.m.splice(i, 1); continue; }
    const b = bearing(e.group.position, hp); send(e, hp.x + Math.sin(b) * 1.8, hp.z + Math.cos(b) * 1.8, { pace: P.rush.pace, near: 0.6, round: false, face: true });
  }
  if (K.thief) robbing(dt, hero, S, K);
  if (!K.m.length && !K.thief){ S.K = null; S.cd = span(P.every); }
}
function robbing(dt, hero, S, K){
  const e = K.thief, hp = hero.pos, done = () => { K.thief = null; };
  if (lost(e) || e.converted){ if (!lost(e)) letGo(e); return done(); }
  const p = e.group.position;
  if (K.loot){   // he has it
    if (e.hp <= K.loot.hp - e.maxHp * P.loot.stop || !going(e)){ open(e, P.loot.open, true); mode(e, 'd', 0, P.loot.open); return done(); }
    if ((K.loot.t -= dt) <= 0){ release(e); mode(e, 'a', 0, 1.2); e.hp = e.maxHp; return done(); }
    if ((K.loot.look -= dt) <= 0){ K.loot.look = 0.45; const a = bearing(p, hp);
      const o = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].find(o => clearSpot(p.x + Math.sin(a + o) * 6, p.z + Math.cos(a + o) * 6, p, 0.8)) ?? Math.PI * 0.7;
      send(e, p.x + Math.sin(a + o) * 9, p.z + Math.cos(a + o) * 9, { pace: P.loot.pace, near: 0.4, round: false, face: true }); }
    return;
  }
  if (K.grab != null){
    if (!ours(e)){ letGo(e); return done(); }   // (hit out of it)
    face(e, hp, dt, 9);
    if ((K.grab -= dt) > 0) return;
    const d = flat(p, hp), G0 = P.grab, dmg = e.t.dmg * G0.dmg * enemyDmgScale();
    if (d > G0.reach){ open(e, G0.missed); mode(e, ''); return done(); }
    if (hero.local){
      const r = hurtPlayer(dmg, p, false, true, false, { by: e });
      if (r === 'parried'){ open(e, G0.parried, true); mode(e, ''); return done(); }
      if (r === 'blocked' || r === 'none' || r === 'dodged'){ open(e, G0.missed); mode(e, ''); return done(); }
    } else if (hooks.hurt) hooks.hurt(e, dmg, p, 'melee', false);   // (their screen takes it or turns it)
    release(e, 0); e.state = 'chase'; e.st = 0; busy(e); mode(e, 'l'); K.loot = { t: P.loot.time, look: 0, hp: e.hp }; return;
  }
  if (!going(e) || K.t <= -1.5){ letGo(e); return done(); }
  send(e, hp.x, hp.z, { pace: P.rush.pace, near: 0.4, round: false, face: true });
  if (flat(p, hp) < P.grab.r){ take(e); mode(e, 'g'); K.grab = P.grab.tell * diffTellMul(); tellFx('parry', p, 2.4); }
}
// he has had enough, and he is the one they follow
function bolt(e){
  const N = P.nerve, T = rand(...N.time);
  e.nerveGone = true; if (e.wayBusy) release(e); if (e.token) dropToken(e);
  mode(e, 'n', 0, T); e.state = 'chase'; e.st = 0; e.routT = G.gt + T; e.routTurn = 0; e.routPace = 0; e.openUntil = e.routT;
  breakLine(e.group.position, e, N.radius);
}

/* ---------- drawn on every screen ---------- */
const JEER = ['GET THEIR PACK!', 'ALL OF YOU, IN!', 'WHAT\'S THAT WORTH?', 'STRIP THEM CLEAN!'], GOT = ['GOT IT! GO, GO!', 'MINE NOW!', 'LOOK WHAT I FOUND!'];
const HANG = ['COME ON, THEN!', 'YOU FIRST!', 'I\'M NOT PAID FOR THIS!', 'BIG ONE, AREN\'T YOU?'];
let n = 0, jeeredAt = -9;
function dropped(p){   // what he took, and what he had already: it mends whoever is by it
  floater(V3(p.x, p.y + 2.4, p.z), 'HE DROPS IT', '#ffe27a', 'key'); burst(V3(p.x, p.y + 1, p.z), P.gold, 22, 5, 4, 0.8); groundRing(V3(p.x, p.y + 0.06, p.z), P.gold, 2.6, 0.45, 0.9); SFX.reward(1);
  const q = playerPos(); if (player.downed || player.hp <= 0 || flat(q, p) > P.loot.within) return;
  const was = player.hp; player.hp = Math.min(maxHp(), player.hp + maxHp() * P.loot.heal); if (player.hp > was + 0.5) floater(V3(q.x, q.y + 2.2, q.z), '+' + Math.round(player.hp - was), '#7ae08a');
}
export const pirate = {
  fresh: () => ({ cd: P.first, K: null, J: null }),
  update(dt, hero, list, S, may){
    for (const e of list) if (e.t.officer && !e.nerveGone && e.hp < e.maxHp * P.nerve.at) bolt(e);
    if (S.K) return rushing(dt, hero, S);
    if (S.J) return hanging(dt, hero, S);
    if (!may || duelOf(hero)){ S.cd = Math.max(S.cd, 1); return; }
    if ((S.cd -= dt) > 0) return;
    if (!(outweigh(hero.pos, list) ? start : backOff)(S, hero.pos, list)) S.cd = 0.8;
  },
  enter(e, m, was){
    const g = e.group, p = g.position;
    if (was === 'l' && (m === 'd' || e.dead)) return dropped(p);
    if (m === 'h'){ bark(g, HANG[n++ % HANG.length], { color: P.css }); SFX.cry(e); }
    else if (m === 'j') floater(V3(p.x, p.y + 2.4, p.z), 'CAUGHT JEERING', '#ffe27a');
    else if (m === 'c' || m === 't'){ teach('pirate'); if (Math.abs(G.gt - jeeredAt) > 1.5){ jeeredAt = G.gt; bark(g, JEER[n++ % JEER.length], { color: P.css }); SFX.cry(e); event('muster', p); } }
    else if (m === 'l'){ bark(g, GOT[n++ % GOT.length], { color: '#ffe27a' }); floater(V3(p.x, p.y + 2.4, p.z), 'HE HAS YOUR PACK', '#ffd84a', 'key'); burst(V3(p.x, p.y + 1.2, p.z), P.gold, 10, 4, 3); }
    else if (m === 'a') floater(V3(p.x, p.y + 2.4, p.z), 'AWAY WITH IT', '#ff9a6a');
    else if (m === 'n'){ bark(g, 'NOT FOR THIS MONEY!', { color: '#ffe27a' }); floater(V3(p.x, p.y + 2.6, p.z), 'THEIR CAPTAIN RUNS', '#ffe27a', 'key'); }
  },
  pose(e, m, dt, t){
    if (!m){ posture(e, {}); return; }
    const p = e.group.position;
    posture(e, { raise: m === 'c' || m === 'h' || (m === 't' && e.state === 'sig') ? 0.7 + 0.3 * Math.sin(t * 16 + e.nid) : 0, stoop: m === 'g' ? 0.5 : 0 });
    if (m === 't' || m === 'g' || m === 'l') ringMark(p, (m === 'g' ? 1.2 : 0.95) + 0.12 * Math.sin(t * 13), P.gold);
    else if (m === 'c' || m === 'r' || m === 'h') ringMark(p, 0.8, P.col, 0.55);
    if (m === 'l' && Math.random() < dt * 14) burst(V3(p.x, p.y + 1.3, p.z), P.gold, 1, 1.2, 1.5, 0.6);
  },
};
