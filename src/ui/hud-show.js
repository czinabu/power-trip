// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE HUD SHOWS, AND WHEN (Settings · SCREEN ELEMENTS and BUTTON HINTS: ui/readability.js). On SMART, the default, a
// piece of the HUD is up while it matters and out of the way when it doesn't:
//  · VITALS go when health and Force are full and no fight is near; a hit, a cast or a foe brings them straight back
//  · XP shows for a few seconds when some is earned, in one place (the line at the foot of the screen)
//  · FOCUS / HUNTER'S EYE / BATTLE RHYTHM shows once there is some of it
//  · FORMS: only the ones you have, and none while there is only one
//  · BUTTON HINTS: three at a time, each until you've used it a few times, so a new player meets them a few at once
//  · ONE WAY TO FIND THE WAY: the mark in the world on a mission, the compass in a hub, the corner map in an open zone
//    (mapWanted, compassWanted)
//  · THE POWERS, the forms and the weapons in a fight, or as one is used; the other forms and weapons only as you change
//  · THE NAMES: a power's until you've used it a few times, then its icon and key; the squad's order keys the same
// ...and it is drawn quietly (body.hv-quiet, styles/quiet.css): no panels, no labels on the bars, the objective in one line.
// HOLD O (ui/objective-view.js) brings everything back for a look. FULL keeps it all up, panels and labels too; MINIMAL also
// does without the hints, the XP line and the compass. Health in a fight, the crosshair, danger marks,
// the objective and the boss's bar are never hidden. Training keeps its vitals and labels up: the lessons are about them.
// Every mode runs it, once a frame (main.js), on each co-op player's own screen.

import { G, player, isGunner, isTrooper, bossUp, shared } from '../state.js';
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
  hints: 1,       // hints up at once: one thing to learn at a time
  hintUp: 25,     // s a hint is up in all before the next one gets its turn, used or not
  named: 3,       // times a power is used before its name goes
  orders: 4,      // times the squad's keys are used before they go
  kit: 5,         // s the powers and weapons stay after a fight, or after one is used
  pick: 2.5,      // s all the forms or weapons show as you change between them
  phase: 5,       // s a boss's phase is named as it starts
  squad: 3,       // s the squad's panel opens out when its orders change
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
const keep = () => { try { localStorage.setItem('sw_hintuse', JSON.stringify(used)); } catch(e){} };
// a power went off (ui/hud.js, and the keys below for the ones with no cooldown): its name has had one more showing
export function powerUsed(id){
  kitT = G.gt;
  const u = G.hero + ':' + id, n = used[u] || 0;
  if (n >= SHOW.named) return;
  used[u] = n + 1; keep();
}
const NO_CD = { shift: 'ab-dash', f: 'ab-flame', g: 'ab-frag' };   // powers that count charges or fuel instead
const ORDER_KEYS = ['m1', 't', 'h'];
const batRow = () => G.hero === 'jedi' && !!document.querySelector('#squadhud .sq-bat');   // (the Jedi's calls to the clones: H, learned apart from T)
const ordersKey = () => G.hero + (batRow() ? ':battalion' : ':orders');
function press(k){
  if (G.mode !== 'play' || G.paused || G.cutscene || G.cardUp || G.skillSelect) return;
  if (NO_CD[k]){ const el = $(NO_CD[k]); if (el && el.offsetParent) powerUsed(NO_CD[k]); }
  if ((batRow() ? k === 'h' : ORDER_KEYS.includes(k)) && document.querySelector('#squadhud .sq-row, #squadhud .sq-bat') && (used[ordersKey()] || 0) < SHOW.orders){ used[ordersKey()] = (used[ordersKey()] || 0) + 1; keep(); }
  for (const c of chips){
    if (KEY[c.id] !== k || !mine(c) || learned(c)) continue;
    const u = useKey(c), now = performance.now() / 1000;
    if (now - (lastUse[u] ?? -9) < SHOW.gap) continue;
    lastUse[u] = now; used[u] = (used[u] || 0) + 1;
    keep();
  }
}
document.addEventListener('keydown', (e) => { if (!e.repeat && e.key) press(e.key.toLowerCase()); }, true);
document.addEventListener('mousedown', (e) => press('m' + e.button), true);
const upFor = {};   // s each hint has been up, this visit
let hintT = 0;
function showHints(all){
  const dt = Math.min(0.1, Math.max(0, G.gt - hintT)); hintT = G.gt;
  const how = level() === 'minimal' ? 'off' : G.hints || 'auto';
  let left = SHOW.hints, any = false;
  for (const c of chips){
    if (!mine(c)) continue;
    const u = useKey(c), turn = how === 'auto' && !learned(c) && (upFor[u] || 0) < SHOW.hintUp && left-- > 0;
    if (turn) upFor[u] = (upFor[u] || 0) + dt;
    const up = all || how === 'always' || turn;
    on(c.el, 'hv-off', !up);
    any = any || up;
  }
  on($('basics'), 'hv-off', !any);
}

/* ---------- the way: one thing points it ---------- */
let compT = -9;
const lately = (t) => G.gt >= t && G.gt - t < 1.5;   // (a mark that blinks out between two objectives doesn't blink the strip)
const peek = () => level() === 'full' || objectiveViewHeld();
// the corner map: an open zone's own (ui/zone-map.js asks here only for a hub's and a story map's). On a mission the mark in
// the world points the way and M opens the map; in a hub the compass names the rooms, so the map is up only without it
export const mapWanted = () => peek() || (level() !== 'minimal' && !!G.hub && G.compass === false);
// the compass: in a hub; in training, which has no mark in the world; in a zone without its map; and anywhere while it has
// something nothing else says: a waypoint you set yourself, or a lane about to send a wave
export function compassWanted(marks){
  if (peek()) return true;
  if (level() === 'minimal') return false;
  if (((G.hub || G.training) && marks.length) || (G.zone && G.minimap === false) || marks.some(m => m.kind === 'pin' || m.kind === 'threat')) compT = G.gt;
  return lately(compT);
}

/* ---------- a thing that is up for a moment after it changes ---------- */
const watch = {};
// true for `s` seconds after `v` changes (and, with `first`, after it is first seen)
function since(id, v, s, first){
  const w = watch[id] || (watch[id] = { v: undefined, t: -99 }), t = G.gt;
  if (t < w.t) w.t = -99;   // (a new run: its clock starts over)
  if (w.v !== v){ if (first || w.v !== undefined) w.t = t; w.v = v; }
  return t - w.t < s;
}

/* ---------- once a frame ---------- */
const slots = [...document.querySelectorAll('#abilities .ab.slot')];
let kitT = -9, busyT = -9, hp = -1, force = -1, xpT = -9, xp = null, wasPlay = false;
export function updateHudShow(){
  const play = G.mode === 'play';
  if (!play){ wasPlay = false; xp = null; for (const k in watch) delete watch[k]; return; }
  const full = level() === 'full', all = full || objectiveViewHeld(), t = G.gt;
  if (!wasPlay || t < busyT){ wasPlay = true; busyT = kitT = t; xpT = -9; hp = player.hp; force = player.force; }
  // the vitals: anything short of full, spent or lost, or a fight near, keeps them up
  if (player.hp < maxHp() - 0.5 || player.force < CFG.player.maxForce - 0.5 || player.hp < hp || player.force < force - 0.01 || player.fury > 0.01 || inCombat()) busyT = t;
  hp = player.hp; force = player.force;
  const rest = !all && !G.training && t - busyT > SHOW.rest;
  on(body, 'hv-rest', rest);
  // the look, and the powers: in a fight, or as one is used (always in the sandbox and training, which are about them)
  on(body, 'hv-quiet', !all);
  if (inCombat()) kitT = t;
  const loadout = isGunner() ? player.weapon + (player.rifleMod || '') : G.stance;
  const pick = since('kit' + G.hero, loadout, SHOW.pick);
  if (pick) kitT = t;
  on(body, 'hv-calm', !all && !G.training && !G.sandbox && t - kitT > SHOW.kit);
  on(body, 'hv-pick', pick);
  for (const el of slots) on(el, 'hv-known', (used[G.hero + ':' + el.id] || 0) >= SHOW.named);
  // the run line: not over a boss, whose bar says it, nor a place's name, which its banner says as you come in
  const wi = $('waveinfo');
  on(wi, 'hv-gone', !all && (!!bossUp() || !!G.hub && !shared.lesson || (wi._h || '').startsWith('<span class="wi-l">OPEN ZONE')));
  // an objective's banner is up: the tracker says the same thing, so it waits its turn
  const bn = $('banner');
  on(body, 'hv-said', !all && bn.classList.contains('obj') && +bn.style.opacity > 0.05);
  // a boss's phase as it starts, the squad's panel as its orders change
  const ph = $('bossphase'); if (ph) on(ph, 'hv-gone', !all && !since('phase', ph.textContent, SHOW.phase, true));
  const sq = $('squadhud'), head = sq && sq.querySelector('.sq-head span');
  if (head) on(sq, 'sq-open', since('squad', head.textContent, SHOW.squad));
  if (sq) on(sq, 'sq-new', (used[ordersKey()] || 0) < SHOW.orders);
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
