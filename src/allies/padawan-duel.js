// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR PADAWAN IN A DUEL (data/padawan-duel.js has the words and numbers). The rest of the squad keeps to the ring round a
// boss duel (allies/squad.js DUEL); Tavi goes in with you, and what they do comes from what you do:
//
//   · you and it circle: Tavi waits out on its side · you trade blows or hold its swings: round behind it, and a cut in
//     its back · you parry it, break its guard, or it misses: straight in · blades bound: Tavi tips the bind your way
//   · it turns on them: they give ground behind their guard, and its back is yours · you're badly hurt or fall back from
//     it: they come in at its side and draw its eyes for a moment · nothing can stop what it's doing: they stand well clear
//   · THE CALL (T): in now, whatever they were doing, and a named foe turns on them. Away from a duel it sends them at the
//     foe under your crosshair, or brings them back to you.
//
// A cut only lands from outside its guard; from the front it meets the blade, as yours would. allies/squad.js asks here for
// the spot (flankSpot), when to cut (flankReady) and what the cut does (flankHit). The Padawan is solo only, so none of it
// crosses the wire.

import { G, player, enemies, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { bark } from '../fx/barks.js';
import { floater } from '../fx/floaters.js';
import { clashSparks, clashFlash } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { S } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { damageEnemy } from '../enemies/damage.js';
import { addPosture, isGuarding, lockHelp } from '../enemies/duel.js';
import { navOpenAt } from '../enemies/nav.js';
import { PADAWAN_DUEL as D, PADAWAN_LINES as LINES } from '../data/padawan-duel.js';

// a: the Padawan · foe: who they're on · mode: wait · round · strike · back · clear · cover · side: which way round (±1)
// why: what the strike is on · callT, callFoe: the call, while it lasts · took: what their blade has taken off each foe
const F = { a: null, foe: null, mode: 'wait', side: 1, why: '', nextAt: 0, backT: 0, coverT: 0, coverAt: 0, near: false,
            callT: 0, callFoe: null, callAt: -99, drewAt: -99, drewHp: null, last: null, saidT: 0, busyT: 0, cutT: 0, took: new WeakMap(), hits: 0, blocked: 0 };
export const padawanNow = () => F;   // (tools and tests)
export const flanking = (a) => !!F.foe && a === F.a;
export const flankFoe = () => F.foe;
export const callLeft = () => Math.max(0, D.call.cd - (G.gt - F.callAt));
// the Padawan is here (or gone: null). allies/apprentice.js
export function setPadawan(a){ if (F.a === a) return; F.a = a; F.foe = null; F.other = null; F.callFoe = null; F.callT = 0; F.callAt = -99; F.nextAt = 0; F.coverAt = 0; F.saidT = 0; }

const say = (k, sure) => {
  if (!F.a || (!sure && G.gt < F.saidT)) return;
  F.saidT = G.gt + 7;
  const L = LINES[k]; bark(F.a.group, L[(Math.random() * L.length) | 0], { who: F.a.name, color: '#bfe8ff' });
};
const live = (e) => !!e && !e.dead && !e.converted && e.hp > 0 && enemies.includes(e) && e.state !== 'spawn' && e.state !== 'yield' && !e.yielding;
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// how squarely it is facing a point (1 straight at it, -1 its back)
function facing(e, q){
  const g = e.group, dx = q.x - g.position.x, dz = q.z - g.position.z;
  return (Math.sin(g.rotation.y) * dx + Math.cos(g.rotation.y) * dz) / (Math.hypot(dx, dz) || 1);
}
const eyesOn = (e, a) => e.allyTgt === a && e.drawT > G.gt;
// nothing lands on it, or nobody should be near it: a final boss's own moves (boss/finale.js), a ward, his beaten knee
const untouchable = (e) => !!e.hyper || !!e.ward || !!(e.fin && (e.fin.over || (e.fin.sig && !e.fin.sig.open)));
const OPEN = { stagger: 1, recover: 1, stasis: 1, grasped: 1 };
const isOpen = (e) => !!OPEN[e.state] || e.stunT > 0 || !!e.winded || G.gt < (e.openUntil || 0) || !!(e.fin && e.fin.sig && e.fin.sig.open);

/* what you are doing about it, this frame: 'open' · 'lock' · 'press' · 'hold' · '' */
function yourWork(e, hd){
  if (e.state === 'lock') return 'lock';
  if (isOpen(e)) return 'open';
  if (hd > 5.5) return '';
  if (player.atkT > 0) return 'press';
  if (player.blockHeld && (e.state === 'windup' || e.state === 'strike')) return 'hold';
  return '';
}

/* EVERY FRAME (allies/squad.js updateSquad). duelFoe: the boss or named duellist the hero is up against, or null */
export function updatePadawanDuel(dt, duelFoe, standing, other = null){
  const a = F.a;
  if (!a) return;
  const called = F.callFoe && G.gt < F.callT && live(F.callFoe) ? F.callFoe : null;
  if (!called) F.callFoe = null;
  const e = called || (live(duelFoe) ? duelFoe : null), pp = playerPos();
  if (!e || !standing || G.hero !== 'jedi' || player.downed || a.ord.kind !== 'follow' || a.hand || a.held || a.turnT > G.gt || a.dazeT > G.gt){ F.foe = null; F.other = null; F.near = false; return; }
  const p = a.group.position, q = e.group.position, hd = flat(pp, q), ad = flat(p, q) - bodyRadius(e);
  F.near = hd < D.near + (F.near ? D.stop : 0);
  // A separate reachable opponent takes priority over automatic flanking.
  // Preserve the master's call, emergency cover and a cut already in flight.
  const covering = F.coverT > G.gt || (hd < D.near && ((player.hp > 0 && player.hp < maxHp() * D.cover.hp && hd < D.cover.away) || (F.fought && hd > D.cover.away)));
  const cutting = a.hb?.S.state.atkT > 0;
  if (!called && !covering && ((other && (!F.foe || !cutting)) || (!other && F.other && cutting))){
    if (F.foe || F.other !== other) a.seekT = 0;
    F.foe = null; F.other = other || F.other; return;
  }
  if (F.other){ F.other = null; a.seekT = 0; }
  // one of the rank and file has come for them: that first
  if (enemies.some(o => o !== e && !o.dead && o.allyTgt === a && flat(o.group.position, p) < 3.2)) F.busyT = G.gt + 0.8;
  if ((!F.near && !called) || (F.busyT > G.gt && !called)){ F.foe = null; return; }
  if (F.foe !== e){
    if (!called && F.last !== e){ F.last = e; F.callAt = Math.max(F.callAt, G.gt - D.call.cd + D.call.first); F.drewAt = Math.max(F.drewAt, G.gt); }   // (a new duel: they have to find its side before you can call for it)
    F.foe = e; F.mode = 'wait'; F.nextAt = Math.max(F.nextAt, G.gt + (called ? 0 : 1.2)); F.backT = 0;
    // the side they're already on, seen along your line to it
    F.side = (p.x - q.x) * (pp.z - q.z) - (p.z - q.z) * (pp.x - q.x) >= 0 ? 1 : -1;
    if (!called) say('start');
  }
  // its back is good for a cut or so: struck there by you, it comes round again
  if (eyesOn(e, a)){ if (F.drewHp != null && e.hp < F.drewHp - e.maxHp * D.draw.wakes) e.drawT = Math.min(e.drawT, G.gt + 0.15); }
  const eyes = eyesOn(e, a), work = yourWork(e, hd);
  if (untouchable(e)){ F.mode = 'clear'; F.why = ''; return; }
  if (F.coverT > G.gt){ F.mode = 'cover'; return; }
  // you're in trouble, or you've fallen back from it: they take its eyes off you
  const C = D.cover, hurt = player.hp > 0 && player.hp < maxHp() * C.hp;
  if (!called && G.gt > F.coverAt && !e.dummy && e.state !== 'lock' && hd < D.near && ((hurt && hd < C.away) || (F.fought && hd > C.away))){
    F.coverT = G.gt + C.time; F.coverAt = G.gt + C.every; F.fought = false; F.mode = 'cover'; say('cover', true);
    if (!e.fin){ e.drawBy = a; e.drawT = G.gt + C.time; F.drewAt = G.gt; F.drewHp = null; }
    return;
  }
  if (hd < 4.5) F.fought = true;
  // its eyes are on them, or they've just cut it: back, guard up
  if (F.backT > G.gt || (eyes && !(called && G.gt >= F.nextAt) && work !== 'open')){ F.mode = 'back'; F.why = ''; return; }
  const why = called ? 'call' : work;
  // (one strike seen through: what set it off may be over before they get there)
  if (F.mode === 'strike' && G.gt < F.strikeT) return;
  if (why && G.gt >= F.nextAt && ad < 9){ F.mode = 'strike'; F.why = why; F.strikeT = G.gt + 1.3; if (Math.random() < 0.6) say(why); return; }
  F.mode = work || (hd < 4.5 && F.mode === 'round') ? 'round' : 'wait'; F.why = '';
}

/* THE SPOT they make for: round the circle about the foe a step at a time, or in at it, or back off it */
const bearing = (e, q) => Math.atan2(q.x - e.group.position.x, q.z - e.group.position.z);
const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
export function flankSpot(a){
  const e = F.foe, q = e.group.position, body = bodyRadius(e), p = a.group.position, pp = playerPos();
  const now = bearing(e, p), you = bearing(e, pp), at = (an, off) => ({ x: q.x + Math.sin(an) * (body + off), z: q.z + Math.cos(an) * (body + off) });
  const out = (s, run, r = 0.35) => ({ x: s.x, z: s.z, r, chase: true, run, flank: true });
  if (F.mode === 'cover') return out(at(now + clamp(wrap(you + F.side * D.cover.at - now), -D.step, D.step), D.cover.off), D.dash);
  const want = F.mode === 'wait' ? D.wait : F.mode === 'round' || F.mode === 'strike' ? D.round : null;
  if (!want){ const off = F.mode === 'clear' ? D.clear.off : D.back.off; return out(at(now + stepTo(now, you + F.side * D.wait.at) * 0.5, off), D.pace); }
  // there is a wall on this side of it: the other way round
  const goal = at(you + F.side * want.at, want.off);
  // (the side they are on is their side, as the fight turns: no crossing over for the other)
  const on = wrap(now - you), mine = Math.sign(on);
  if (navOpenAt(goal.x, goal.z, 0) && mine !== F.side && Math.abs(on) > 0.25 && Math.abs(on) < 2.6 && G.gt > (F.flipT || 0)){ const o = at(you + mine * want.at, want.off); if (navOpenAt(o.x, o.z, 0)) F.side = mine; }
  else if (!navOpenAt(goal.x, goal.z, 0) && G.gt > (F.flipT || 0)){ F.flipT = G.gt + 2; F.side = -F.side; }
  let left = wrap(you + F.side * want.at - now);
  // (never across your front: the long way is round its back)
  if (Math.abs(wrap(now - you)) > 0.6 && Math.sign(left) !== Math.sign(wrap(now - you)) && Math.abs(left) > 1.9) left -= Math.sign(left) * Math.PI * 2;
  if (F.mode === 'strike' && facing(e, p) < D.front - 0.1 + (isOpen(e) || e.state === 'lock' ? 9 : 0)) return out(at(now + clamp(left, -0.3, 0.3), a.role.reach * 0.6), D.dash, 0.25);
  return out(at(now + clamp(left, -D.step, D.step), want.off), F.mode === 'strike' ? D.dash : D.pace);
}
const stepTo = (from, to) => clamp(wrap(to - from), -D.step, D.step);

// time to cut? in reach, squared to it, and going in
export function flankReady(a, dy){
  const e = F.foe;
  return F.mode === 'strike' && G.gt > F.cutT && Math.abs(dy) < 0.5 && flat(a.group.position, e.group.position) - bodyRadius(e) <= a.role.reach && !untouchable(e) && ((F.cutT = G.gt + 0.8), true);
}
/* THE CUT LANDS (allies/squad.js allyCut). mul: what the difficulty and the run make of a squadmate's blow */
export function flankHit(a, mul){
  const e = F.foe, p = a.group.position, q = e.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
  const W = D.strike[F.why] || D.strike.press, why = F.why;
  if (d - bodyRadius(e) > a.role.reach + 0.5 || untouchable(e)) return null;
  F.mode = 'back'; F.why = ''; F.backT = G.gt + D.back.time; F.nextAt = G.gt + W.rest * (0.85 + Math.random() * 0.3);
  const at = V3(q.x - dx / d * 0.5, q.y + 1.35, q.z - dz / d * 0.5);
  // from the front of a raised guard it meets the blade
  const open = isOpen(e) || e.state === 'lock';
  if (!open && facing(e, p) > D.front && (isGuarding(e) || e.state === 'windup' || e.state === 'strike')){
    F.blocked++; clashFlash(at, a.t.eye, false); clashSparks(at, 0xffe9b0, 4); S.clash(at, false, e.form);
    strain(e, W.strain * 0.4, dx / d, dz / d);
    return e;
  }
  F.hits++;
  const took = F.took.get(e) || 0, dmg = Math.min(a.role.dmg * W.dmg * mul, Math.max(0, e.maxHp * D.most - took)), was = e.hp;
  if (dmg > 0) damageEnemy(e, dmg, V3(dx / d, 0, dz / d), 3, false, false, { ally: true, by: a, keep: D.keep, launch: false });
  F.took.set(e, took + Math.max(0, was - e.hp));
  if (e.dead) return e;
  if (W.help) lockHelp(e, W.help);
  if (!open) strain(e, W.strain, dx / d, dz / d);
  if (!(e.flankSaid > G.gt - 5)){ e.flankSaid = G.gt; floater(V3(q.x, q.y + 2.4, q.z), 'FLANKED', '#ffd35a'); }
  // it may turn on whoever cut it (a final boss keeps his eyes on you)
  const R = D.draw, call = why === 'call';
  if (!e.fin && !e.dummy && e.state !== 'lock' && (call || (G.gt - F.drewAt > R.every && Math.random() < R.chance))){
    F.drewAt = G.gt; F.drewHp = e.hp; e.drawBy = a; e.drawT = G.gt + (call ? R.call : R.time); say('draw', true);
  }
  return e;
}
// their blade wears its guard down; the blow that breaks it is yours
function strain(e, amt, ax, az){
  if (!e.dp || e.hyper || !(e.dp.posture > 0)) return;
  const n = Math.min(amt, e.dp.posture * 0.92 - e.posture);
  if (n > 0) addPosture(e, n, ax, az);
}

/* THE CALL (T, H, VIEW: allies/wheel.js). aimed: the foe under the crosshair, or null · duelFoe: the duel you're in */
export function callPadawan(aimed, duelFoe, standing, plain){
  const a = F.a;
  if (!a){ showBanner('', 'NO PADAWAN WITH YOU', 0.9); return false; }
  if (!standing){ showBanner('', a.name + ' IS DOWN', 0.9); return false; }
  const pp = playerPos(), near = (e) => live(e) && flat(e.group.position, pp) < D.call.reach;
  const e = near(duelFoe) ? duelFoe : near(aimed) ? aimed : null;
  if (!e){   // back to you
    a.mark = null; F.callFoe = null; F.nextAt = G.gt + 0.5; say('me', true); showBanner('', a.name + ' · ON ME', 0.8); return true;
  }
  if (plain(e)){ a.mark = e; a.markT = G.gt; a.seekT = 0; say('call', true); showBanner('', a.name + ' · TAKE THAT ONE', 0.8); return true; }   // one of the rank and file: theirs
  if (callLeft() > 0){ showBanner('', a.name + ' · READY IN ' + Math.ceil(callLeft()) + 'S', 0.8); return false; }
  F.callFoe = e; F.callT = G.gt + D.call.for; F.callAt = G.gt; F.nextAt = 0; F.backT = 0; F.coverT = 0;
  a.mark = null; a.seekT = 0;
  burst(V3(a.group.position.x, a.group.position.y + 1.2, a.group.position.z), a.t.eye, 8, 5, 3, 0.5);
  say('call', true); showBanner('', a.name + ' · FLANK IT', 0.8);
  return true;
}
// a word for the squad panel
const WORD = { wait: 'CIRCLING', round: 'FLANKING', strike: 'STRIKING', back: 'GUARDING', clear: 'STANDING CLEAR', cover: 'HOLDING IT' };
export const flankWord = () => WORD[F.mode] || '';
