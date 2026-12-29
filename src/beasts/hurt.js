// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A BEAST'S WOUNDS: enemies/damage.js hands every blow on one to hurtBeast(). It feels like a blow on any foe (the flash, the
   sparks, the freeze, the number) and it remembers who did it (beasts/brain.js wrong). What it doesn't share: nothing cuts a
   piece off it, nothing lifts it but a hound, and it pays less than a trooper, because killing it was never the point.

   opts.wild: the blow is a beast's own, or something it did to itself.
   opts.self: nobody did it to it (a wall, a vent in the floor), so it holds it against no one. opts.foe: the trooper who struck it. opts.by: a squadmate */

import { V3, clamp, rand } from '../utils.js';
import { G, enemies, player, shared, isGunner } from '../state.js';
import { WILD, isBeast } from '../data/beasts.js';
import { S } from '../audio/sfx.js';
import { burst } from '../fx/particles.js';
import { floater, hitNumber } from '../fx/floaters.js';
import { sparks, saberCut } from '../fx/ink.js';
import { spawnHitSpark } from '../fx/vfx.js';
import { contactStop } from '../data/impact.js';
import { SQUAD } from '../data/allies.js';
import { stance, maxHp } from '../player/helpers.js';
import { gainXp, killBonus } from '../game/progression.js';
import { addStreak } from '../player/damage.js';
import { addFocus, FOCUS } from '../player/jedi/focus.js';
import { gainCP } from '../player/trooper/command.js';
import { players, localPlayer } from '../player/players.js';
import { MERC } from '../game/alignment.js';
import { tutEvent } from '../game/tutor-bus.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { foeFreeze } from '../enemies/damage.js';
import { makeBossBar } from '../enemies/spawn.js';
import { teamCheck } from '../game/teamstrike.js';
import { hooks } from '../net/run.js';
import { mind, wrong, reel, quitField, flinch, BUSY } from './brain.js';

export function hurtBeast(e, dmg, dir, knock, finisher, tick, opts){
  const o = opts || {}, M = mind(e), t = e.t, K = t.k, g = e.group, p = g.position, guest = MERC.guest, wild = !!o.wild, ally = !!o.ally, mine = !ally && !wild && !guest;
  if (e.scanT > G.gt && dmg > 0) dmg *= e.scanMul || 1;
  if (e.spotT > G.gt && dmg > 0 && !ally) dmg *= e.spotMul || 1;
  if (e.gentle && ally) dmg *= 0.2;   // (one a quest means you to choose about: your side doesn't choose for you, game/valley.js)
  if (e.state === 'stasis') dmg *= 1.5;
  if (mine){ player.lastStrikeT = G.gt; if (!tick){ G.squadFocus = e; G.squadFocusT = G.gt; } }
  // open: dazed against a wall, or over on its back
  if ((M.do === 'daze' || M.do === 'reel') && G.gt < (e.openUntil || 0) && !tick && !wild && dmg > 0){
    dmg *= M.do === 'daze' ? K.dazed || 1.5 : 1.4;
    if (e.openShown !== e.openUntil){ e.openShown = e.openUntil; floater(V3(p.x, p.y + 1.9, p.z), 'OPENING', '#ffe27a', 'minor'); }
  }
  if (!tick && !ally && dir && dmg > 0) dmg *= teamCheck(e, guest ? 'g' + (MERC.from ?? '') : 'me');
  e.hp -= dmg; e.flash = Math.max(e.flash || 0, tick ? 0.06 : 0.16);
  // who did it
  if (dmg > 0 && !o.self){
    if (o.foe) wrong(e, 'foe', o.foe); else if (ally && o.by && o.by.group) wrong(e, 'ally', o.by);
    else if (!ally && !wild) wrong(e, 'hero', guest ? players.find(q => q.slot === MERC.from) || localPlayer : localPlayer);
  }
  const top = V3(p.x, p.y + 1.1 + K.r * 0.5, p.z), cp = o.at ? o.at.clone() : top, col = isGunner() ? 0xffb84a : stance().blade, power = clamp(dmg / 38, 0.45, 1.7), kd = dir ? dir.clone().setY(0) : null;
  if (kd && kd.lengthSq() > 1e-6) kd.normalize();
  if (tick){
    e.burn = (e.burn || 0) + dmg; if (e.burn >= 9){ hitNumber(e, top, e.burn, '#ff9a3a'); e.burn = 0; }
    if (Math.random() < 0.5) burst(V3(p.x + rand(-0.4, 0.4), p.y + rand(0.6, 1.6), p.z + rand(-0.4, 0.4)), 0xff7a1a, 1, 2, 3, 0.6);
  } else if (dmg > 0){
    if (kd){
      flinch(g, 0.25 + power * (t.body === 'hound' ? 0.5 : 0.18), kd.x, kd.z);
      if (o.blade || o.gash) saberCut(cp, o.cut, kd, col, power, { kill: e.hp <= 0 });   // (fx/ink.js)
      else {
        sparks(cp, 0xffffff, Math.round(2 + power * 1.5), 7 + power * 3, { dir: kd, cone: 0.8, life: 0.18, size: 0.36 }); sparks(cp, col, Math.round(2 + power * 1.5), 6 + power * 3, { dir: kd, cone: 1, life: 0.2, size: 0.36 });
        spawnHitSpark(cp, col, power);
      }
      if (e.hp > 0 && mine){ const hs = contactStop(o, power, false); G.hitstop = Math.max(G.hitstop, hs); foeFreeze(e, hs); G.shake = Math.max(G.shake, 0.12 + power * 0.13); }
    }
    hitNumber(e, p, dmg, ally ? '#8ea2b4' : e.hp <= 0 ? '#ffd24a' : '#bfe8ff', !ally); S.impact(cp, power, e);
  }
  if (e.hp <= 0) return die(e, M, kd, knock, { finisher, tick, wild, ally, guest, mine, power, cp, blade: o.blade || o.gash, impactSwing: o.impactSwing });
  if (t.tall && !e.hpBar) makeBossBar(e);   // (a big one: how it's doing, once it has been hurt)
  if (tick) return;
  // off its feet, or off its stride
  M.poise += dmg + (knock > 16 ? 20 : 0);
  if (t.body === 'hound'){
    if (kd && (knock > 16 || o.slide)){ const v = Math.min(knock || 8, 22) * 0.55; M.v.x = kd.x * v; M.v.z = kd.z * v; M.slide = 0.4; M.up = 0; reel(e, 1.1, true); }
    else if (M.poise > K.poise && M.do !== 'leap' && M.do !== 'reel'){ M.poise = 0; reel(e, 0.45); }
  } else if (M.do !== 'daze' && M.do !== 'charge' && M.do !== 'reel' && M.poise > K.poise){ M.poise = 0; reel(e, K.reel); if (!ally) floater(V3(p.x, p.y + 1.9, p.z), 'STAGGERED!', '#ffe27a', 'key'); }
  else if (kd && knock > 26 && !BUSY[M.do] && !wild) (e.nudge || (e.nudge = { x: 0, z: 0 })), e.nudge.x += kd.x * 1.6, e.nudge.z += kd.z * 1.6;
  if (o.blade || !ally) S.beast(e, 'hurt');
}

function die(e, M, kd, knock, H){
  const p = e.group.position, t = e.t, wild = H.wild || H.ally;
  e.hp = 0; e.dead = true; e.state = 'beast'; e.riled = 0; M.do = 'dead'; M.down = 0; M.slide = 0;
  hideIndicators(e);
  if (kd){ const v = Math.min(knock || 6, 16) * (t.body === 'hound' ? 0.7 : 0.25); M.v.x = M.v.x * 0.5 + kd.x * v; M.v.z = M.v.z * 0.5 + kd.z * v; if (t.body === 'hound' && knock > 10) M.lift = Math.max(M.lift || 0, 0.5); }
  S.beast(e, 'die');
  tutEvent('beast', e);
  // the pack thinks better of it
  if (t.k.quit){ const left = enemies.filter(o => !o.dead && o.t === t && o.pack === e.pack); if (left.length <= Math.floor((e.packN || 1) * t.k.quit)) for (const o of left) o.quits = true, quitField(o); }
  if (!H.blade) burst(V3(p.x, p.y + 1, p.z), 0xffaa44, 10, 7, 4);
  if (H.wild) return;
  const xp = t.score * 4 * WILD.xp;
  if (H.ally){ gainXp(xp * SQUAD.killXp); return; }
  if (H.mine){ const ks = contactStop(H, H.power, true, H.finisher); G.hitstop = Math.max(G.hitstop, ks); G.shake = Math.max(G.shake, 0.38); foeFreeze(e, ks); S.killSting(t.body !== 'hound'); }
  addStreak(t.score); const pay = xp * killBonus(); gainXp(pay); if (hooks.xp) hooks.xp(pay);
  if (t.body !== 'hound') gainCP('kill');
  if (player.boon && player.boon.blood && H.mine) player.hp = clamp(player.hp + maxHp() * 0.04, 0, maxHp());
  addFocus(FOCUS.gainKill); if (!H.blade) spawnHitSpark(H.cp, 0xffcc55, H.power * 1.3);
}
