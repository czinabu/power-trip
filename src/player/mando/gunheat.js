// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The Mando's gun heat between guns: a holstered gun keeps its heat, and the SNAP VENT (data/mando.js GUN_HEAT, SNAP_VENT).
// (The trooper's guns keep their own rules: the active vent, the twin DC-17s' coils in mando/weapons.js.)

import { ventAct } from '../anim/gun-weight.js';
import { G, player, isMando } from '../../state.js';
import { sfx } from '../../audio/sfx.js';
import { floater } from '../../fx/floaters.js';
import { sparks } from '../../fx/ink.js';
import { MANDO_WEAPONS, GUN_HEAT, SNAP_VENT } from '../../data/mando.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { playerPos } from '../helpers.js';
import { gauntletPoint } from '../../fx/palms.js';

/* ---------------- a holstered gun keeps its heat ---------------- */
const isGun = name => !!MANDO_WEAPONS[name] && !MANDO_WEAPONS[name].melee;
export function stowHeat(name){
  if (!isMando() || !isGun(name)) return;
  // put away half way through a vent: it only shed the share it had time for
  const left = player.ventT > 0 && player.ventMax > 0 ? (player.ventFrom || 0) * Math.min(1, player.ventT / player.ventMax) : 0;
  const h = Math.max(player.heat, left);
  const all = player.gunHeat || (player.gunHeat = {});
  if (h > 0.01) all[name] = { h, over: player.overheat, t: G.gt }; else delete all[name];
}
// how hot a put-away gun is now: { h, over }
export function stowedHeat(name){
  const s = player.gunHeat && player.gunHeat[name];
  if (!s || !isGun(name)) return COLD;
  const W = MANDO_WEAPONS[name], rate = (s.over ? (W.overCool || 0.42) : (W.cool || 0.6)) * (player.up.heatCool || 1) * (player.up.coolMul || 1) * GUN_HEAT.holster;
  const h = Math.max(0, s.h - rate * Math.max(0, G.gt - s.t));
  return h > 0.02 ? { h, over: s.over } : COLD;
}
const COLD = { h: 0, over: false };
export function drawHeat(name){
  player.heat = 0; player.overheat = false; player.ventT = 0; player.hotShots = null;
  if (!isMando()) return;
  const s = stowedHeat(name);
  player.heat = s.h; player.overheat = s.over;
  if (player.gunHeat) delete player.gunHeat[name];
}
export function resetGunHeat(){ player.gunHeat = null; player.hotShots = null; player.ventFrom = 0; player.ventMax = 0; }

/* ---------------- the snap vent ---------------- */
// a manual vent begins: remember what it is shedding and how long it takes
export function ventBegins(t){ player.ventFrom = player.heat; player.ventMax = t; player.snapTried = false; player.hotShots = null; }
export const ventFrac = () => player.ventT > 0 && player.ventMax > 0 ? 1 - player.ventT / player.ventMax : -1;
// R again while the gun vents. In the window it snaps shut at once with a few hot shots loaded; out of it, nothing
// more happens on this vent (one try, so mashing R never finds the window)
export function snapVent(){
  const k = ventFrac();
  if (!isMando() || k < 0) return false;
  if (player.snapTried) return true;
  player.snapTried = true;
  const S = SNAP_VENT, W = MANDO_WEAPONS[player.weapon];
  if (k < S.window[0] || k > S.window[1]){ sfx(150, 0.06, 'square', 0.03, 110); return true; }
  player.ventT = 0; player.fireCd = Math.min(player.fireCd, 0.04);
  const loaded = player.ventFrom >= S.minHeat && W.hotShots;
  if (loaded) player.hotShots = { gun: player.weapon, n: W.hotShots, until: G.gt + S.hold };
  sfx(520, 0.05, 'square', 0.06, 180); sfx(1560, 0.09, 'triangle', 0.05, 2080);   // the breech slams home, then rings
  sparks(gauntletPoint(), 0xffc46a, 5, 7, { life: 0.2, size: 0.35 });
  ventAct('perfect');   // the gun flicked shut (anim/gun-weight.js)
  tutEvent('snapVent');
  floater(playerPos(), loaded ? 'SNAP VENT · HOT SHOTS' : 'SNAP VENT', '#ffc46a');
  return true;
}
// a trigger pull's share of the hot shots: the damage multiplier (1 = none left)
export function takeHotShot(){
  const H = player.hotShots;
  if (!H) return 1;
  if (H.gun !== player.weapon || G.gt > H.until){ player.hotShots = null; return 1; }
  if (--H.n <= 0) player.hotShots = null;
  return SNAP_VENT.mul;
}
