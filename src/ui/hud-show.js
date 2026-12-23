// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE HUD SHOWS, AND WHEN (Settings · SCREEN ELEMENTS and BUTTON HINTS: ui/readability.js). On SMART, the default, a
// piece of the HUD is up while it matters and out of the way when it doesn't:
//  · VITALS go when health and Force are full and no fight is near; a hit, a cast or a foe brings them straight back
//  · XP shows for a few seconds when some is earned, in one place (the line at the foot of the screen)
//  · FOCUS / HUNTER'S EYE / BATTLE RHYTHM shows once there is some of it
//  · FORMS: only the ones you have, and none while there is only one
//  · BUTTON HINTS: three at a time, each until you've used it a few times, so a new player meets them a few at once
//  · THE MAP AND THE COMPASS while there is somewhere to go (mapWanted, compassWanted)
// HOLD O (ui/objective-view.js) brings everything back for a look. FULL keeps it all up; MINIMAL also puts the powers away
// out of a fight and does without the hints, the XP line and the compass. Health in a fight, the crosshair, danger marks,
// the objective and the boss's bar are never hidden. Training keeps its vitals up: the lessons are about them.
// Every mode runs it, once a frame (main.js), on each co-op player's own screen.

import { G, player, isGunner, isTrooper } from '../state.js';
import { CFG } from '../data/config.js';
import { maxHp } from '../player/helpers.js';
import { inCombat } from '../player/mobility.js';
import { focusFill } from '../player/jedi/focus.js';
import { objectiveViewHeld } from './objective-view.js';

export const SHOW = {
  rest: 4,        // s of quiet, with everything full, before the vitals go
  xp: 4.5,        // s the XP line stays after some is earned
  uses: 5,        // times a basic move is used before its hint has done its job...
  gap: 0.6,       // s ...counted at most this often
  hints: 3,       // hints up at once
};
const body = document.body, $ = (id) => document.getElementById(id);
const on = (el, c, v) => { if (el && el.classList.contains(c) !== v) el.classList.toggle(c, v); };
const level = () => G.hudLevel || 'smart';

/* ---------- the basic moves' hints ---------- */
// what each hint's key is, as the keyboard and mouse send it (a pad sends the same: engine/gamepad.js)
const KEY = { 'ab-atk': 'm0', 'ab-block': 'm2', 'ab-kick': 'e', 'ab-lit': 'z', 'ab-dark': 'm0', 'ab-brace': 'm2', 'ab-reload': 'r', 'ab-melee': 'e', 'ab-dlit': '5', 'ab-jet': ' ', 'ab-boost': 'shift' };
let used = {}; try { used = JSON.parse(localStorage.getItem('sw_hintuse')) || {}; } catch(e){}
const lastUse = {};
const chips = Object.keys(KEY).map(id => ({ id, el: $(id) })).filter(c => c.el);
const mine = (c) => c.el.classList.contains(isGunner() ? 'm-ab' : 'j-ab') && c.el.style.display !== 'none' && !(c.id === 'ab-jet' && isTrooper());
const useKey = (c) => G.hero + ':' + c.id;
const learned = (c) => (used[useKey(c)] || 0) >= SHOW.uses;
function press(k){
  if (G.mode !== 'play' || G.paused || G.cutscene || G.cardUp || G.skillSelect) return;
  for (const c of chips){
    if (KEY[c.id] !== k || !mine(c) || learned(c)) continue;
    const u = useKey(c), now = performance.now() / 1000;
    if (now - (lastUse[u] ?? -9) < SHOW.gap) continue;
    lastUse[u] = now; used[u] = (used[u] || 0) + 1;
    try { localStorage.setItem('sw_hintuse', JSON.stringify(used)); } catch(e){}
  }
}
document.addEventListener('keydown', (e) => { if (!e.repeat && e.key) press(e.key.toLowerCase()); }, true);
document.addEventListener('mousedown', (e) => press('m' + e.button), true);
function showHints(all){
  const how = level() === 'minimal' ? 'off' : G.hints || 'auto';
  let left = SHOW.hints, any = false;
  for (const c of chips){
    if (!mine(c)) continue;
    const up = all || how === 'always' || (how === 'auto' && !learned(c) && left-- > 0);
    on(c.el, 'hv-off', !up);
    any = any || up;
  }
  on($('basics'), 'hv-off', !any);
}

/* ---------- the map and the compass ---------- */
let mapT = -9, compT = -9;
const lately = (t) => G.gt >= t && G.gt - t < 1.5;   // (a mark that blinks out between two objectives doesn't blink the map)
const peek = () => level() === 'full' || objectiveViewHeld();
// a story map's corner map: while an objective, a door or your waypoint is somewhere on it. (Hubs and open zones always have theirs)
export function mapWanted(marks){
  if (peek()) return true;
  if (level() === 'minimal') return false;
  if (marks.some(m => m.kind === 'obj' || m.kind === 'part' || m.kind === 'pin')) mapT = G.gt;
  return lately(mapT);
}
export function compassWanted(marks){
  if (peek()) return true;
  if (level() === 'minimal') return false;
  if (marks.length) compT = G.gt;
  return lately(compT);
}

/* ---------- once a frame ---------- */
let busyT = -9, hp = -1, force = -1, xpT = -9, xp = null, wasPlay = false;
export function updateHudShow(){
  const play = G.mode === 'play';
  if (!play){ wasPlay = false; xp = null; return; }
  const full = level() === 'full', all = full || objectiveViewHeld(), t = G.gt;
  if (!wasPlay || t < busyT){ wasPlay = true; busyT = t; xpT = -9; hp = player.hp; force = player.force; }
  // the vitals: anything short of full, spent or lost, or a fight near, keeps them up
  if (player.hp < maxHp() - 0.5 || player.force < CFG.player.maxForce - 0.5 || player.hp < hp || player.force < force - 0.01 || player.fury > 0.01 || inCombat()) busyT = t;
  hp = player.hp; force = player.force;
  const rest = !all && !G.training && t - busyT > SHOW.rest;
  on(body, 'hv-rest', rest);
  on(body, 'hv-bare', rest && level() === 'minimal');
  // XP
  if (xp !== null && (G.xp || 0) > xp) xpT = t;
  xp = G.xp || 0;
  on(body, 'hv-noxp', !all && (level() === 'minimal' || !(t >= xpT && t - xpT < SHOW.xp)));
  on(body, 'hv-smart', !full);
  // the flow meters: once there is some
  on($('fcmeter'), 'hv-off', !all && !isGunner() && !(focusFill() > 0.5));
  on($('gfmeter'), 'hv-off', !all && isGunner() && !((player.flow || 0) > 0.5 || player.flowSig));
  // the forms: one is no choice
  if (!isGunner()) on($('stances'), 'hv-off', !full && document.querySelectorAll('#stances .stance:not(.locked):not(.empty)').length < 2);
  showHints(objectiveViewHeld());
}
