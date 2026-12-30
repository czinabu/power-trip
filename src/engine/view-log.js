// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT TURNED THE VIEW: a note of every time the picture turned a long way in one frame of play, and what was going on, so that "my
   view cut to the side" can be answered. Kept in memory only and sent nowhere: Settings, Camera, View jumps copies it, and it goes in
   the crash report. */
import { camera } from './renderer.js';
import { G, player } from '../state.js';
import { killCamKind } from './killcam.js';
import { spikes } from './mouse-clean.js';

const TURN = 25, HAND = 60, KEEP = 12, DEG = 180 / Math.PI;   // degrees in one frame that count; ...when the mouse did it; notes kept
const log = [], mouse = { x: 0, big: 0 }, f = camera.position.clone();
let was = null, seen = 0;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function noteMouse(x){ mouse.x += x; if (Math.abs(x) > Math.abs(mouse.big)) mouse.big = x; }
const push = (what) => { log.push({ at: new Date().toISOString().slice(11, 19), gt: G.gt || 0, what }); if (log.length > KEEP) log.shift(); document.dispatchEvent(new CustomEvent('view-jump')); };
function doing(){
  const L = [], s = player.swing;
  if (s) L.push('swing ' + ((s.pat && s.pat.id) || '')); if (player.fin) L.push('finisher'); if (player.saberLock) L.push('saber lock');
  if (player.lockTarget) L.push('locked on'); if (player.blockHeld) L.push('guard'); if (player.dashT > 0) L.push('dash'); if (!player.grounded) L.push('in the air');
  return L.join(', ') || 'nothing special';
}
// once a frame, on the lens as it is about to be drawn (main.js)
export function watchView(){
  if (spikes.n !== seen){ seen = spikes.n; push('left out a false mouse jump of ' + spikes.px + ' px · ' + doing()); }
  const p = player.group.position;
  if (G.mode !== 'play' || G.cutscene || G.paused || G.skillSelect){ was = null; mouse.x = mouse.big = 0; return; }
  camera.getWorldDirection(f);
  const now = { view: Math.atan2(f.x, f.z), yaw: G.yaw, kc: killCamKind(), x: p.x, z: p.z, flat: Math.hypot(f.x, f.z) };
  if (was && now.flat > 0.3 && was.flat > 0.3){
    const v = wrap(now.view - was.view) * DEG, y = wrap(now.yaw - was.yaw) * DEG, hand = Math.abs(y) > 5 && Math.abs(mouse.x) > 60;
    if (Math.max(Math.abs(v), Math.abs(y)) > (hand ? HAND : TURN)) push('view ' + v.toFixed(0) + '°, aim ' + y.toFixed(0) + '° · mouse ' + Math.round(mouse.x) + ' px, longest ' + Math.round(mouse.big)
      + ' · kill cam ' + (was.kc || 'none') + ' to ' + (now.kc || 'none') + ' · hero moved ' + Math.hypot(now.x - was.x, now.z - was.z).toFixed(1) + ' m · ' + doing());
  }
  was = now; mouse.x = mouse.big = 0;
}
export const viewJumps = () => log.length;
export const viewReport = () => log.map(l => l.at + ' (' + Math.round(l.gt) + ' s in) ' + l.what).join('\n');
