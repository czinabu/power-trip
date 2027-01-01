// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GAMEPAD: polls the Gamepad API every frame. In a fight, pad buttons press the keys and mouse buttons the binds in
// data/gamepad.js name (so a pad drives exactly the code the keyboard does), the left stick steers and the right stick
// looks. Anywhere else (menus, pause, the upgrade screen, the sandbox panel) the pad moves a focus ring between the
// things you can click.

import { aimLookScale } from './camera.js';
import { PAD_BUTTONS, PAD_TUNE, PAD_BINDS, PAD_GLYPHS, padFamily, padLayout } from '../data/gamepad.js';
import { shared, G, player, isGunner } from '../state.js';
import { clamp } from '../utils.js';
import { noteFlick } from '../player/jedi/cutaim.js';
import { noteGuardFlick } from '../player/jedi/guardline.js';
import { toggleStrafe } from '../player/strafe.js';
import { audioInit } from '../audio/sfx.js';
import { skipScene, holdSkip, sceneIgnite } from '../game/cutscene.js';
import { wheelStick } from '../allies/wheel.js';
import { padAimAssist } from '../player/aim-assist.js';
import { updateRumble } from './rumble.js';
import { recentre } from './recentre.js';
import { keyText, padFor, padMeans } from './rebind.js';
import { lockStickFlick, focusStick, focusPitch } from '../player/lockon.js';

/* the left stick as a camera-relative move: x = right, y = forward (player/locomotion.js reads it for a smooth
   direction; the W A S D keys are pressed too, for everything that reads those) */
export const padMove = { on: false, x: 0, y: 0 };
export const pad = { connected: false, family: 'xbox', active: false };   // active: the pad is what's being played with
// a screen that reads the pad itself (the sandbox's battle setup: ui/battlesim-ui.js) sets `own`: while it returns true the
// pad drives it instead of the fight or the menu focus ring. (btn: pressed now · down(i): just pressed · sticks · dt)
export const padHooks = { own: null };

const overlay = document.getElementById('overlay');
const prev = new Array(PAD_BUTTONS.length).fill(false);
const blocked = new Set();   // buttons held across a switch between menu and fight: ignored until let go
const held = new Map();      // button → the virtual input it pressed (released with it, whatever LB does meanwhile)
const stickKeys = { w: false, a: false, s: false, d: false };
let wasPlaying = false, lastT = 0;

/* ---------- PAD MODE: the last thing touched picks the device (prompts, focus ring, play without pointer lock) ---------- */
function setActive(on){
  if (pad.active === on) return;
  pad.active = on;
  document.body.classList.toggle('pad', on);
  document.body.classList.toggle('pad-ps', on && pad.family === 'ps');
  // a pad plays without the pointer lock (a pad press can't take it); the mouse takes it back with a click on the game
  if (on && !document.pointerLockElement) shared.lockFallback = true;
  if (on) glyphs();
  if (!on){ clearFocus(); releaseAll(); setStickKeys(0, 0); padMove.on = false; }   // the keyboard took over: nothing stays held
}
// the button prompts, in the pad's own names (and again when the menu bar writes new ones: ui/menubar.js)
function glyphs(){ if (pad.active) for (const el of document.querySelectorAll('.pg[data-b]')) el.textContent = PAD_GLYPHS[pad.family][el.dataset.b]; }
document.addEventListener('pad-glyphs', glyphs);
window.addEventListener('mousemove', (e) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 4) setActive(false); });
window.addEventListener('mousedown', (e) => { if (e.isTrusted) setActive(false); });
window.addEventListener('keydown', (e) => { if (e.isTrusted) setActive(false); });
window.addEventListener('hands-on', () => setActive(false));   // (a key of the player's own, heard first by engine/rebind.js)
window.addEventListener('gamepadconnected', (e) => { pad.connected = true; pad.family = padFamily(e.gamepad.id); });
window.addEventListener('gamepaddisconnected', () => {
  pad.connected = [...navigator.getGamepads()].some(Boolean);
  if (!pad.connected){ releaseAll(); setStickKeys(0, 0); padMove.on = false; }
});

/* ---------- PROMPTS: keyboard key labels said the pad's way ('LMB' → RT, 'F' → Y, 'W A S D' → LS) ---------- */
const KB_ALIAS = { space: ' ', lmb: 0, rmb: 2, ctrl: 'control' };
export function padKey(tok, hero){
  const gl = PAD_GLYPHS[pad.family], B = PAD_BINDS[hero];
  const t = tok.toLowerCase();
  if (t === 'mouse' || t === 'aim') return gl.RS;
  const b = (n) => gl[padFor(n, hero)];   // (the button it was moved to: engine/rebind.js)
  if (t === 'mmb') return hero === 'jedi' ? b('R3') : padKey('h', hero);   // (the Jedi's lock-on, a gunner's squad orders)
  if (t === 'w') return gl.LS + '↑'; if (t === 's') return gl.LS + '↓';
  if (t === 'a') return gl.LS + '←'; if (t === 'd') return gl.LS + '→';
  if (t.includes('+') && t.length > 1) return t.split('+').map(x => padKey(x, hero)).join('+');   // RMB+LMB
  const want = t in KB_ALIAS ? KB_ALIAS[t] : t;
  const hit = (layer) => Object.keys(layer).find(n => typeof want === 'number' ? layer[n].mouse === want : layer[n].key === want || layer[n].zone === want || layer[n].teamup === want);   // (zone: LB + VIEW is the map wherever there is one; teamup: D-pad down with a team-up prompt up)
  let n = hit(B.base); if (n) return b(n);
  n = hit(B.lb); if (n) return gl.LB + '+' + b(n);
  return tok;
}
// a whole label: groups split on ' · ', keys on spaces, '/' '+' and words like HOLD / TAP kept as they are
export function padKeys(text, hero = padLayout(G.hero)){
  return text.split(' · ').map(g => g.replace(/W A S D/g, 'LS').split(' ').map(k => k === 'LS' ? PAD_GLYPHS[pad.family].LS :
    /^(\/|\+|HOLD|TAP|x2|\(air\))$/i.test(k) ? k : padKey(k, hero)).join(' ')).join(' · ');
}
// a label as the device being played with says it: the pad's buttons, or the keys the player picked
export const inputKeys = (text, hero) => pad.active ? padKeys(text, hero) : keyText(text, hero || padLayout(G.hero));
// the HUD's key chips (and the saber lock's hint) follow the device being played with
function relabelHud(){
  for (const el of document.querySelectorAll('#actionbar .key, #stances .num, #wslots .kc, #lockbar .lb-hint b, #forms .fm-how kbd')){
    if (el.dataset.kb == null) el.dataset.kb = el.textContent;
    const hero = el.closest('.j-ab, #forms') ? 'jedi' : el.closest('.m-ab') ? padLayout(G.hero === 'trooper' ? 'trooper' : 'mando') : padLayout(G.hero);
    const v = inputKeys(el.dataset.kb, hero);
    if (el.textContent !== v) el.textContent = v;
  }
}
setInterval(relabelHud, 400);

/* ---------- VIRTUAL INPUT: the same events a keyboard and mouse send, so every listener (input.js, the sandbox
   panel's B, the pause keys) answers a pad press as it would the key ---------- */
const KEY_NAME = { ' ': ' ', shift: 'Shift', alt: 'Alt', escape: 'Escape', tab: 'Tab', enter: 'Enter' };
export function sendKey(k, down){
  const key = KEY_NAME[k] || k;
  document.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, bubbles: true, cancelable: true }));
}
function sendMouse(b, down){
  document.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: b, bubbles: true, cancelable: true }));
}
function press(name, bind){
  if (!bind) return;
  const v = bind.teamup && !held.has('LB') && shared.teamupUp && shared.teamupUp() ? { key: bind.teamup }   // (teamup: D-pad down calls a team-up while one is on offer, game/teamup.js)
    : bind.sandbox && G.sandbox && !held.has('LB') ? { key: bind.sandbox } : bind.zone && shared.mapHere && shared.mapHere() ? { key: bind.zone } : bind;   // (zone: LB + VIEW is the map wherever there is one, ui/zone-map.js)
  held.set(name, v);
  if (v.mouse != null) sendMouse(v.mouse, true); else sendKey(v.key, true);
}
function release(name){
  const v = held.get(name); if (!v) return;
  held.delete(name);
  if (v.mouse != null) sendMouse(v.mouse, false); else sendKey(v.key, false);
}
function releaseAll(){ for (const name of [...held.keys()]) release(name); player.padStrafe = false; }
function setStickKeys(x, y){
  const T = PAD_TUNE.moveKey;
  const want = { w: y > T, s: y < -T, d: x > T, a: x < -T };
  for (const k in want) if (want[k] !== stickKeys[k]){ stickKeys[k] = want[k]; sendKey(k, want[k]); }
}

/* ---------- WHERE THE PAD IS: in the fight, or in a menu ---------- */
const ovUp = () => getComputedStyle(overlay).display !== 'none';
const sandboxOpen = () => document.getElementById('sandbox').classList.contains('open');
const playing = () => G.mode === 'play' && !G.paused && !G.skillSelect && !G.cutscene && !ovUp() && !sandboxOpen();

const dead = (v, d) => Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d);

function poll(t){
  requestAnimationFrame(poll);
  const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0); lastT = t;
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null;
  updateRumble(gp, pad.active, t);   // the motors follow the fight's feedback (engine/rumble.js)
  if (!gp){ return; }
  if (!pad.connected){ pad.connected = true; pad.family = padFamily(gp.id); }
  const btn = PAD_BUTTONS.map((_, i) => { const b = gp.buttons[i]; if (!b) return false;
    return i === 6 || i === 7 ? b.value > PAD_TUNE.trigger || (b.pressed && b.value === 0) : b.pressed; });
  const lx = gp.axes[0] || 0, ly = gp.axes[1] || 0, rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
  const anyBtn = btn.some((b, i) => b && !prev[i]);
  if (anyBtn || Math.hypot(lx, ly) > 0.5 || Math.hypot(rx, ry) > 0.5){
    if (!pad.active) audioInit();
    setActive(true);
  }
  if (!pad.active){ prev.splice(0, prev.length, ...btn); return; }

  const now = playing();
  if (now !== wasPlaying){
    // switching between fight and menu: let go of everything, and ignore buttons still held from the other side
    releaseAll(); setStickKeys(0, 0); padMove.on = false; lbTap.used = true;
    blocked.clear(); btn.forEach((b, i) => { if (b) blocked.add(i); });
    wasPlaying = now;
    if (!now){ navReset(); checkT = 0; }
    else { clearFocus(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }   // a focused text box would swallow the pause key
  }
  for (const i of [...blocked]) if (!btn[i]) blocked.delete(i);
  const down = (i) => btn[i] && !prev[i] && !blocked.has(i);
  const up = (i) => !btn[i] && prev[i];

  if (padHooks.own && padHooks.own(btn, down, lx, ly, rx, ry, dt)){ prev.splice(0, prev.length, ...btn); return; }
  if (now) fight(btn, down, up, lx, ly, rx, ry, dt);
  else menu(btn, down, lx, ly, rx, ry, dt);
  prev.splice(0, prev.length, ...btn);
}
requestAnimationFrame(poll);

/* ---------- THE FIGHT ---------- */
const lbTap = { at: 0, used: true };   // when LB went down (real time), and whether a layer button went with it
function fight(btn, down, up, lx, ly, rx, ry, dt){
  const binds = PAD_BINDS[padLayout(G.hero)];
  const lbHeld = btn[4];
  // releases first (a bind lets go of what it pressed), then LB, then the rest, so LB + Y opens the layer at once
  PAD_BUTTONS.forEach((name, i) => { if (up(i)) release(name); });
  // STRAFE (player/strafe.js): LB held strafes while it is held, whatever the setting; in TOGGLE a quick tap of LB on
  // its own (no layer button pressed with it) flips the strafe on or off
  if (up(4) && !lbTap.used && performance.now() - lbTap.at < 300) toggleStrafe();
  if (down(4)){ press('LB', binds.base.LB); lbTap.at = performance.now(); lbTap.used = false; }
  PAD_BUTTONS.forEach((name, i) => {
    if (i === 4 || i === 9 || !down(i)) return;
    if (lbHeld) lbTap.used = true;
    const own = padMeans(name, padLayout(G.hero));   // (what the button was moved to do)
    press(name, (lbHeld && binds.lb[own]) || binds.base[own]);
  });
  player.padStrafe = held.has('LB');
  if (down(9)){ releaseAll(); sendKey('tab', true); sendKey('tab', false); }   // MENU pauses (menus.js: Tab pauses and resumes)

  // LEFT STICK — move. The keys for anything that reads W A S D, the smooth direction for locomotion.
  const m = Math.hypot(lx, ly);
  if (m > PAD_TUNE.moveDead){ padMove.on = true; padMove.x = lx / Math.max(1, m); padMove.y = -ly / Math.max(1, m); }
  else padMove.on = false;
  setStickKeys(padMove.on ? lx : 0, padMove.on ? -ly : 0);

  // RIGHT STICK — look, on a curve: fine near the centre, fast at full tilt (or, with the squad's command wheel up, pick an order)
  const r = Math.hypot(rx, ry);
  if (wheelStick(rx, ry)){ recentre(0); return; }
  lockStickFlick(rx);   // locked on: a flick of the stick moves the lock to the next foe (player/lockon.js)
  const assist = padAimAssist(dt, r > PAD_TUNE.lookDead, m > PAD_TUNE.moveDead);   // the blasters' AIM ASSIST: slows over a foe, leans toward him (player/aim-assist.js)
  if (r > PAD_TUNE.lookDead){
    recentre(0);
    const mag = Math.pow(Math.min(1, (r - PAD_TUNE.lookDead) / (1 - PAD_TUNE.lookDead)), PAD_TUNE.lookCurve);
    const sens = G.padSens * aimLookScale() * assist;
    const dyaw = -(rx / r) * mag * PAD_TUNE.yawRate * sens * dt;
    const dpitch = (ry / r) * mag * PAD_TUNE.pitchRate * sens * dt * (G.padInvert ? -1 : 1);
    G.yaw += dyaw * focusStick(rx, dt);   // (a focused duel holds the view on the foe: player/lockon.js)
    G.pitch = clamp(G.pitch + dpitch * focusPitch(), -0.62, 1.2);
    noteFlick(-dyaw / 0.0023, dpitch / 0.0021);   // a fast flick of the stick aims a cut, as the mouse does (CUT AIM: MOUSE)
    noteGuardFlick(-dyaw / 0.0023, dpitch / 0.0021);   // ...and with the guard up, steers it to that side (player/jedi/guardline.js)
  } else { focusStick(0, dt); recentre(dt); }   // (RECENTRING, for those who switch it on)
}

/* ---------- MENUS: a focus ring that moves between whatever can be clicked ---------- */
let focus = null;
const stack = [];   // where the ring was before a panel opened over it, to come back to when it closes
const navHold = { dir: null, t: 0 };
let checkT = 0;
let focusAt = null;   // where the ring sat on screen: a panel that redraws itself (a pick re-renders it) keeps the ring in place

function clearFocus(){ if (focus) focus.classList.remove('padfocus'); focus = null; }
function setFocus(el){
  if (focus === el) return;
  if (focus) focus.classList.remove('padfocus');
  focus = el;
  if (el){ el.classList.add('padfocus'); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = el.getBoundingClientRect(); focusAt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
}
function navReset(){ navHold.dir = null; }
// a panel that moves the ring itself (the sandbox panel's section jumps, ui/sandbox-ui.js)
document.addEventListener('pad-focus', (e) => { if ((pad.active || keyNav) && e.detail) setFocus(e.detail); });

/* ---------- THE SAME RING ON THE KEYBOARD: the arrows move it over any menu, Enter presses what it is on ----------
   The first arrow shows the ring where the eye is; the mouse puts it away again. The Missions page moves its own pick with
   the arrows (ui/missions-ui.js), and a text box or a slider clicked into keeps its keys. */
let keyNav = false;
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const keyRing = () => { ensureFocus(candidates()); };
function keysOff(){ if (keyNav){ keyNav = false; clearFocus(); } }
window.addEventListener('mousemove', (e) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 4) keysOff(); });
window.addEventListener('mousedown', keysOff);
window.addEventListener('keydown', (e) => {
  if (pad.active && !e.isTrusted || document.body.classList.contains('ceremony-open')) return;   // (the saber builder has its own keys: game/ceremony.js)
  const dir = ARROWS[e.key], ent = e.key === 'Enter';
  if ((!dir && !(ent && keyNav)) || e.ctrlKey || e.altKey || e.metaKey || !ovUp() || G.cutscene) return;
  if (/\bmpage\b/.test(overlay.className) && !panelUp()) return;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  if (ent){
    if (e.repeat) return;
    if (!valid(focus, candidates())) return;   // (nothing under the ring any more: Enter means the screen's main button)
    e.preventDefault(); e.stopImmediatePropagation(); audioInit();
    if (focus.tagName === 'INPUT') focus.focus(); else focus.click();
    setTimeout(() => { if (keyNav && ovUp()) keyRing(); }, 80);   // (a page opened: the ring goes with it)
    return;
  }
  e.preventDefault(); e.stopImmediatePropagation();
  if (!keyNav || !focus){ keyNav = true; keyRing(); return; }
  step(dir);
}, true);

// the fixed layer an element sits in (the menu, a panel over it, the upgrade screen)
function layerOf(el){
  for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return n;
  return document.body;
}
// what can be clicked: every style rule that gives a pointer cursor (read once from the stylesheets, so a new kind of
// button is picked up without a list to keep), plus text boxes
let _clickSel = null;
function clickSel(){
  if (_clickSel) return _clickSel;
  const out = ['input:not([type=range]):not([type=hidden])'];
  const walk = (rules) => { for (const r of rules){
    if (r.cssRules && !r.selectorText) walk(r.cssRules);
    else if (r.selectorText && r.style && r.style.cursor === 'pointer') out.push(r.selectorText);
  } };
  for (const sh of document.styleSheets){ try { walk(sh.cssRules); } catch(e){} }
  return (_clickSel = out.join(','));
}
const big = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height > innerWidth * innerHeight * 0.4; };   // a whole screen or panel
// everything that can be picked right now: shown, clickable, and not covered by a panel over it
function candidates(){
  const sel = clickSel(), out = [], layers = new Set(), off = [];
  for (const el of document.querySelectorAll(sel)){
    const outer = el.parentElement && el.parentElement.closest(sel);
    if (outer && !big(outer)) continue;   // inside something clickable: that's the pick (a click-anywhere screen doesn't count)
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || big(el)) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx >= 0 && cy >= 0 && cx <= innerWidth && cy <= innerHeight){
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !(hit === el || el.contains(hit))) continue;
      out.push(el); layers.add(layerOf(el));
    } else off.push(el);   // scrolled out of view: counts if its panel is the one on top
  }
  for (const el of off) if (layers.has(layerOf(el))) out.push(el);
  return out;
}
function valid(el, list){ return el && el.isConnected && list.includes(el); }
function defaultFocus(list){
  const go = document.getElementById('goText');
  if (list.includes(go)) return go;
  const inPage = list.filter(el => !el.closest('#menubar, #herodock')); if (inPage.length) list = inPage;   // (the page's own first thing, not the bar over it)
  let best = null, bs = Infinity;
  for (const el of list){ const r = el.getBoundingClientRect(), s = r.top * 3 + r.left; if (s < bs){ bs = s; best = el; } }
  return best;
}
function ensureFocus(list){
  if (valid(focus, list)) return;
  if (focus && !focus.isConnected && focusAt){   // redrawn under the ring: whatever now stands where it was
    let best = null, bd = 48;   // the nearest within a step, or one now covering that spot (an emptied slot under its ✕)
    for (const el of list){
      const r = el.getBoundingClientRect(), on = focusAt.x >= r.left && focusAt.x <= r.right && focusAt.y >= r.top && focusAt.y <= r.bottom;
      const d = on ? 0 : Math.hypot(r.left + r.width / 2 - focusAt.x, r.top + r.height / 2 - focusAt.y);
      if (d < bd){ bd = d; best = el; }
    }
    if (best){ focus = null; setFocus(best); return; }
  }
  while (stack.length){ const el = stack.pop(); if (valid(el, list)){ setFocus(el); return; } }
  if (focus && focus.isConnected) stack.push(focus);   // a panel opened over it: come back here when it closes
  setFocus(defaultFocus(list));
}
function move(dir){
  const list = candidates();
  ensureFocus(list);
  if (!focus) return;
  const a = focus.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = Infinity;
  for (const el of list){
    if (el === focus) continue;
    const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    const main = dir === 'right' ? dx : dir === 'left' ? -dx : dir === 'down' ? dy : -dy;
    const side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (main <= 4) continue;
    const s = main + side * 2.4;
    if (s < bs){ bs = s; best = el; }
  }
  // the results screen: down out of the readout is the main button, wherever it stands (ui/payoff-ui.js)
  const go = document.getElementById('goText'), READ = '#runsummary, #nextband';
  if (best && dir === 'down' && focus.closest(READ) && !best.closest(READ) && list.includes(go)) best = go;
  if (best) setFocus(best);
}
// LEFT / RIGHT on a slider setting slides it
function slide(dir){
  const sl = focus && (focus.matches('input[type=range]') ? focus : focus.querySelector('input[type=range]'));
  if (!sl) return false;
  const step = parseFloat(sl.step) || 1, v = clamp(parseFloat(sl.value) + dir * step, parseFloat(sl.min), parseFloat(sl.max));
  sl.value = v;
  sl.dispatchEvent(new Event('input', { bubbles: true }));
  sl.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
const panelUp = () => ['howto', 'settings', 'saves', 'files', 'profile', 'coop', 'roadmap', 'storylog', 'readcard', 'forms', 'codex', 'zonemap', 'zonepanel', 'hubpanel', 'duelpanel'].some(id => { const el = document.getElementById(id); return !!el && el.classList.contains('open'); }) ||
  sandboxOpen() || /\b(confirming|newconfirming|exitconfirming|asktrain|customizing|kitbench)\b/.test(overlay.className);   // (the benches: B closes them, ui/kitbench.js)

function menu(btn, down, lx, ly, rx, ry, dt){
  // keep the ring on something real as screens and panels come and go (back to where it was when a panel closes)
  if ((checkT -= dt) <= 0){ checkT = 0.3; ensureFocus(candidates()); }
  // direction: D-pad, or the left stick, with a held repeat
  const dir = btn[12] || ly < -0.6 ? 'up' : btn[13] || ly > 0.6 ? 'down' : btn[14] || lx < -0.6 ? 'left' : btn[15] || lx > 0.6 ? 'right' : null;
  if (dir !== navHold.dir){ navHold.dir = dir; navHold.t = PAD_TUNE.navRepeat[0]; if (dir) step(dir); }
  else if (dir && (navHold.t -= dt) <= 0){ navHold.t = PAD_TUNE.navRepeat[1]; step(dir); }

  if (G.cutscene && btn[4] && down(14)) sceneIgnite();   // LB + LEFT — your turn to light your blade, in a duel's entrance
  if (G.cutscene){ if (down(0)) holdSkip(true); else if (!btn[0]) holdSkip(false); }   // A — tap: the next line of a cutscene; hold: skip it (game/cutscene.js)
  else if (down(0)){   // A — pick
    const list = candidates(); ensureFocus(list);
    if (focus){ if (focus.tagName === 'INPUT') focus.focus(); else focus.click(); }
  }
  if (sandboxOpen() && (down(4) || down(5))) document.dispatchEvent(new CustomEvent('sb-tab', { detail: down(5) ? 1 : -1 }));   // LB / RB — jump between the sandbox panel's sections (ui/sandbox-ui.js)
  else if ((down(4) || down(5)) && !document.dispatchEvent(new CustomEvent('menu-turn', { detail: down(5) ? 1 : -1, cancelable: true }))){}   // LB / RB — the menu bar's tabs or the open page's neighbours (ui/menubar.js took it)
  else if (down(4) || down(5)){   // ...or, at a hub's forge, APPEARANCE | LOCKER / FORGE: the customizer and a gunner's bench (ui/page-tabs.js)
    const tab = [...document.querySelectorAll('.pg-tabs [data-pg="' + (down(5) ? 'bench' : 'look') + '"]')].find(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    if (tab && !tab.classList.contains('on')) tab.click();
  }
  if (down(6) || down(7)) document.dispatchEvent(new CustomEvent('menu-hero', { detail: down(7) ? 1 : -1 }));   // LT / RT — the hero on the home screen (ui/menubar.js)
  if (down(1)){   // B — back: close what's on top, or resume from the pause screen
    if (panelUp() || (ovUp() && ((/\bst-menu\b/.test(overlay.className) && /\b(mpage|step-hero|tab-hero|tab-system)\b/.test(overlay.className)) || /\bvpicking\b/.test(overlay.className)))){ sendKey('escape', true); sendKey('escape', false); }   // (the Missions page, the ready step, the HERO or SYSTEM tab: back to PLAY; the results screen's CHANGE panel: closed, ui/missions-ui.js and ui/menus.js)
    else if (ovUp() && overlay.classList.contains('st-pause')){ sendKey('tab', true); sendKey('tab', false); }
  }
  if (down(9)){   // MENU — resume from pause; anywhere else on the overlay, the main button
    if (ovUp() && overlay.classList.contains('st-pause') && !panelUp()){ sendKey('tab', true); sendKey('tab', false); }
    else if (ovUp() && !panelUp() && overlay.classList.contains('st-menu')){ sendKey('enter', true); sendKey('enter', false); }   // (home: CONTINUE, or the ready step's BEGIN, as Enter does)
    else if (ovUp() && !panelUp()) document.getElementById('goText').click();
    else if (G.cutscene) skipScene();   // a cutscene (game/cutscene.js)
    else if (G.cardUp){ const go = document.querySelector('#chapcard.open .go, #meditate.open .go, #abilitycard.open [data-next], #armory.open [data-go]'); if (go) go.click(); }   // the chapter card's BEGIN (game/campaign.js), the meditation's CONTINUE / RISE (game/meditation.js), the new gun's CARRY (ui/armory-ui.js)
    else if (G.skillSelect) document.getElementById('continueBtn').click();
  }
  // RIGHT STICK, across — turns the hero on the stand (ui/customizer.js, ui/kitbench.js)
  if (Math.abs(rx) > 0.25 && Math.abs(rx) > Math.abs(ry)) document.dispatchEvent(new CustomEvent('stand-turn', { detail: rx * 2.6 * dt }));
  // RIGHT STICK — scroll a long panel (Controls, the roadmap, the upgrade screen)
  if (Math.abs(ry) > 0.25){
    let n = focus || document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (n && n !== document.body && !(n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement;
    if (n && n !== document.body) n.scrollTop += ry * 900 * dt;
  }
}
function step(dir){
  if ((dir === 'left' || dir === 'right') && slide(dir === 'right' ? 1 : -1)) return;
  move(dir);
}
