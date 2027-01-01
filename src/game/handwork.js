// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HANDWORK: working a spot with your hands (data/handwork.js has the numbers and the words). An objective offers its spots
// every frame (offerWork); whichever one the hero on this screen stands at puts its prompt up, and F answers it:
//
//   beat   a needle over a bar: F on the mark. The press is worth seconds of work, which the objective collects (takeWork)
//   call   one press (takeCall)
//   hold   F held down until it is done, `time` s (takeCall, once). It moves with the hand: workFill says how far it has
//          got, and it runs back when F is let go. One with no end to it is as good as the hands on it: workAny, whoever's they are
//   pull   the needle is something in the world (driveWork says where it is, on every screen for itself): F on the mark, once
//          each time it comes round. Between times F is your own
//
// Co-op: the host's objectives own the work. The spots go to the guests in the mission's snapshot (workSnap), each screen
// runs its own needle for its own hero, and a guest's press is sent to the host ('hw'), who counts it.

import { G, player, enemies, shared, keys } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { onInteract, INTERACT_KEY } from './interact.js';
import { inputKeys } from '../engine/gamepad.js';
import { spendF } from '../engine/input.js';
import { net, on, send, connected } from '../net/session.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { sfx, S } from '../audio/sfx.js';
import { HAND, HAND_WORDS, CABLE_WORDS } from '../data/handwork.js';
import { deed } from './commendations.js';
import { mirror } from '../ui/body-flags.js';

const r2 = (v) => Math.round(v * 100) / 100;
const H = { sites: [], frame: [], bank: new Map(), calls: new Set(), holds: new Map(), sayT: 0, asked: new Map(), at: null, t: 0, dir: 1, mark: 0.6, rest: 0, el: null, shown: '', crowd: false, seen: 0, held: false, fill: 0, live: false };
const KINDS = ['beat', 'call', 'hold', 'pull'];   // (as a guest is sent them)
// s: { id, x, z, r, y (a deck's height), kind: 'beat' | 'call' | 'hold' | 'pull', what (HAND_WORDS), time (a hold's), own: only the hero on the
// host's screen has it, seat: only the hero in that seat has it (net.slot, 0 alone), ahead of anything else in reach, release: it is asking you to let go of a hold, show: what its bar says, when that isn't how long it has been held }.
// Offered afresh every frame it can be worked
export function offerWork(s){ H.frame.push(s); }
// the work done by hand at a spot since it was last asked, in seconds (below 0: a slip)
export function takeWork(id){ const n = H.bank.get(id) || 0; if (n) H.bank.delete(id); return n; }
export function takeCall(id){ return H.calls.delete(id); }
let drive = () => null;
export function driveWork(fn){ drive = fn; }   // fn(id) → how far through its move a pull's needle is (0..1), or null while there is nothing to pull on
export const workHeld = (id) => !!(H.at && H.at.id === id && H.held);   // F is down on this one (keys.f isn't: the press went to the work)
// ...and is anybody in the party holding it? (the host: a guest says so for as long as it does)
export const workAny = (id) => { if (workHeld(id)) return true; for (const [k, at] of H.holds) if (k.endsWith('|' + id) && G.gt - at < 0.6 && G.gt >= at) return true; return false; };
export const workFill = (id) => H.at && H.at.id === id && H.at.kind === 'hold' ? H.fill : 0;
export function resetWork(){
  H.sites = []; H.frame = []; H.bank.clear(); H.calls.clear(); H.holds.clear(); H.at = null; H.rest = H.fill = 0; H.held = false;
  if (H.el){ H.el.className = ''; } H.shown = '';
}
export const workSnap = () => H.sites.some(s => !s.own) ? H.sites.filter(s => !s.own).map(s => [s.id, r2(s.x), r2(s.z), r2(s.r), r2(s.y || 0), KINDS.indexOf(s.kind), s.what, s.seat ?? -1, s.time || 0]) : undefined;
export function workGuest(list){
  H.frame = H.frame.filter(s => s.own).concat((list || []).map(a => ({ id: a[0], x: a[1], z: a[2], r: a[3], y: a[4], kind: KINDS[a[5]] || 'beat', what: a[6], seat: a[7] >= 0 ? a[7] : undefined, time: a[8] || undefined })));
}
export const workInfo = () => ({ sites: H.sites, at: H.at && H.at.id, needle: H.t, mark: H.mark, rest: H.rest, crowd: H.crowd, fill: H.fill, held: H.held, live: H.live });   // (tests)

const crowded = () => {
  const p = playerPos();
  for (const e of enemies) if (!e.dead && !e.converted && e.state !== 'spared' && !(e.stunT > 0) && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < HAND.crowd) return true;
  return false;
};
function nearest(){
  if (G.mode !== 'play' || G.paused || G.cutscene || G.skillSelect || player.downed) return null;
  const p = playerPos();
  let best = null, bd = 1e9;
  for (const s of H.sites){
    if (s.seat != null && s.seat !== (net.role === 'guest' ? net.slot : 0)) continue;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    if (s.seat != null){ if (d < s.r) return s; continue; }   // (what is in your hands comes first)
    if (d < s.r && d < bd && !(s.y > 0 && p.y < s.y - 1.5) && !(s.far && d < s.far)){ best = s; bd = d; }
  }
  return best;
}
const newMark = () => { H.mark = 0.3 + Math.random() * 0.45; H.t = 0; };
// (a guest's work is the host's to count, unless it is this screen's own)
function give(s, sec){
  if (G.coopGuest && !s.own){ if (net.role === 'guest' && connected()) send({ t: 'hw', i: s.id, w: r2(sec) }); return; }
  H.bank.set(s.id, (H.bank.get(s.id) || 0) + sec);
}
const said = (p, word, col) => { if (!shared.endCam) floater(V3(p.x, p.y + 1.6, p.z), word, col); };   // (over his head, when the lens is behind it: else the bar says it)
function call(s){ H.rest = 1; if (G.coopGuest && !s.own){ if (connected()) send({ t: 'hw', i: s.id, c: 1 }); } else H.calls.add(s.id); }
const letGo = () => { H.held = false; };
window.addEventListener('keyup', (e) => { if (e.key && e.key.toUpperCase() === INTERACT_KEY) letGo(); }, true);
window.addEventListener('blur', letGo);
function press(){
  const s = H.at;
  if (!s) return false;
  const p = playerPos();
  if (s.kind === 'hold'){ if (!(H.rest > 0)) H.held = true; return true; }
  if (s.kind === 'call'){ if (!(H.rest > 0)){ call(s); sfx(660, 0.08, 'square', 0.05, 990); } return true; }
  if (s.kind === 'pull' && !H.live) return false;
  if (H.crowd) return false;   // a foe on top of you: F is your own
  if (H.rest > 0) return true;
  const off = Math.abs(H.t - H.mark);
  const q = off <= HAND.perfect ? 2 : off <= HAND.good ? 1 : 0;
  give(s, q === 2 ? HAND.givePerfect : q ? HAND.give : -HAND.slip);
  H.rest = s.kind === 'pull' ? 9 : HAND.rest; H.q = q;   // (one pull to a step)
  if (q){
    deed('work');
    sfx(q === 2 ? 1180 : 860, 0.07, 'triangle', 0.06, q === 2 ? 1760 : 1100);
    if (!shared.endCam) burst(V3(s.x, (s.y || 0) + 1.1, s.z), q === 2 ? 0xffe27a : 0x7bffae, q === 2 ? 12 : 6, 4, 3, 0.5);
    if (q === 2){ said(p, 'CLEAN', '#ffe27a'); if (S.reward) S.reward(0); }
  } else { sfx(170, 0.14, 'sawtooth', 0.05, 90); said(p, 'SLIPPED', '#ff9a8a'); }
  return true;
}
onInteract(press, () => !!H.at && (H.at.kind === 'pull' ? H.live : H.at.kind !== 'beat' || !H.crowd), true);

on('hw', (m) => {
  if (net.role !== 'host' || typeof m.i !== 'string') return;
  const s = H.sites.find(x => x.id === m.i);
  if (!s) return;
  if (m.h){ if (s.kind === 'hold') H.holds.set(m.from + '|' + m.i, G.gt); return; }
  const last = H.asked.get(m.from) ?? -9;
  if (G.gt - last < HAND.ask && G.gt >= last) return;
  H.asked.set(m.from, G.gt);
  if (m.c){ if (s.kind === 'call' || s.kind === 'hold') H.calls.add(m.i); return; }
  if ((s.kind === 'beat' || s.kind === 'pull') && Number.isFinite(m.w)) H.bank.set(m.i, (H.bank.get(m.i) || 0) + Math.max(-HAND.slip, Math.min(HAND.givePerfect, m.w)));
});

// once a frame, after the objectives (host, solo or guest): this frame's spots, the needle and the prompt
export function updateWork(dt){
  if (dt <= 0){ if (H.el) H.el.classList.toggle('on', !!H.at && G.mode === 'play' && !G.paused && !G.skillSelect && !G.cutscene); return; }   // (frozen: as it was)
  H.sites = H.frame; H.frame = [];
  for (const id of H.bank.keys()) if (!H.sites.some(s => s.id === id)) H.bank.delete(id);
  const s = nearest(), was = H.at && H.at.id;
  H.at = s;
  if (!s || s.id !== was){ H.fill = 0; H.held = false; }
  if (s && s.id !== was && s.kind === 'hold' && keys.f && shared.handsFull){ H.held = true; spendF(); }   // (F was down already, to move on: it is on this from here)
  if (s && s.id !== was){ newMark(); H.rest = s.kind === 'beat' ? 0.25 : 0; H.q = null; }
  if (s) H.crowd = s.kind === 'beat' && crowded();
  if (s && s.kind === 'hold' && H.held && G.coopGuest && !s.own && (H.sayT -= dt) <= 0){ H.sayT = 0.2; if (net.role === 'guest' && connected()) send({ t: 'hw', i: s.id, h: 1 }); }
  H.live = false;
  if (s && s.kind === 'pull'){
    const u = drive(s.id); H.live = u != null; H.mark = 0.5; H.t = u ?? 0;
    if (!H.live){ H.rest = 0; H.q = null; }
  } else if (H.rest > 0){ if ((H.rest -= dt) <= 0) newMark(); }
  else if (s && s.kind === 'hold'){ const full = H.fill >= 1; H.fill = clamp(H.fill + dt * (H.held ? 1 / (s.time || HAND.hold) : -1 / HAND.back), 0, 1); if (H.fill >= 1 && !full) call(s); }
  else if (s && s.kind === 'beat' && !H.crowd){ H.t += dt / HAND.sweep; if (H.t > 1) newMark(); }
  draw();
}
function draw(){
  const s = H.at;
  if (!s && !H.el) return;
  if (!H.el){ H.el = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'handp' })); mirror(H.el, 'up-handp'); }
  const el = H.el;
  const words = s ? (HAND_WORDS[s.what] || HAND_WORDS.slice)[G.hero] || 'WORK' : '';
  const wait = !!s && s.kind === 'pull' && !H.live;   // (nothing to pull on yet)
  const key = s ? s.kind + words + H.crowd + wait + inputKeys(INTERACT_KEY) : '';
  if (key !== H.shown){
    H.shown = key;
    if (s) el.innerHTML = '<div class="hnd-say">' + (H.crowd ? '<span>BEAT THEM BACK FIRST</span>' : wait ? '<span>' + CABLE_WORDS.heave + '</span>' : s.release ? '<span>' + words + ' OF</span><kbd>' + inputKeys(INTERACT_KEY) + '</kbd>' : (s.kind === 'hold' ? '<span>HOLD</span>' : '') + '<kbd>' + inputKeys(INTERACT_KEY) + '</kbd><span>' + words + '</span>') + '</div>'
      + (s.kind === 'call' ? '' : s.kind === 'hold' ? '<div class="hnd-bar"><em></em></div>' : '<div class="hnd-bar"><i class="hnd-mark"></i><i class="hnd-core"></i><b></b></div>');
    H.needle = el.querySelector('b'); H.markEl = el.querySelector('.hnd-mark'); H.coreEl = el.querySelector('.hnd-core'); H.fillEl = el.querySelector('em');
    el.classList.toggle('crowd', !!H.crowd); el.classList.toggle('call', !!s && s.kind === 'call'); el.classList.toggle('wait', wait);
  }
  el.classList.toggle('on', !!s && !G.cutscene);
  if (s && H.fillEl) H.fillEl.style.width = ((s.show ?? H.fill) * 100).toFixed(1) + '%';
  if (s && H.needle){
    H.needle.style.left = (Math.min(1, H.t) * 100).toFixed(1) + '%';
    const w = (e, half) => { e.style.left = ((H.mark - half) * 100).toFixed(1) + '%'; e.style.width = (half * 200).toFixed(1) + '%'; };
    w(H.markEl, HAND.good); w(H.coreEl, HAND.perfect);
    el.dataset.q = H.rest > 0 && H.q != null ? H.q : '';
  }
}
