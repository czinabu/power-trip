// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FULLSCREEN: on by default, entered on the first click or key (browsers only allow it after one), toggled from the
// main menu's hint row (a small icon), the pause screen and Settings. In Chrome and Edge the Esc key is also locked while fullscreen, so a quick
// Esc reaches the game (pause / resume) instead of dropping you out; holding Esc still leaves fullscreen.

const PREF = 'sw_fullscreen';   // '0' once the player turns fullscreen off; anything else means they want it
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
export const isFullscreen = () => !!fsEl();
export const fullscreenSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function wantFullscreen(){ try { return localStorage.getItem(PREF) !== '0'; } catch(e){ return true; } }
function setWant(on){ try { localStorage.setItem(PREF, on ? '1' : '0'); } catch(e){} }

/* THE WAY IN AND OUT TAKES A MOMENT, and the page has to be free for it: held by a level being built, it keeps the size it had
   and the browser's own grey shows round it until the build is done (Firefox). So whoever is about to hold the page waits
   for fullscreenSettled() first: the browser's answer, then the page in its new size (or SIZED ms: a window already as big as
   the screen never changes size), and never longer than LONGEST ms. With no change under way it is over at once. */
const LONGEST = 2000, SIZED = 350;
let changing = null;
function changes(){
  let told, sized, w = innerWidth, h = innerHeight;
  const events = ['fullscreenchange', 'webkitfullscreenchange', 'fullscreenerror', 'webkitfullscreenerror'];
  const answer = new Promise(r => { told = r; events.forEach(e => document.addEventListener(e, told)); });
  const size = new Promise(r => { sized = () => { if (innerWidth !== w || innerHeight !== h) r(); }; addEventListener('resize', sized); });
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const mine = changing = Promise.race([answer.then(() => fsEl() ? Promise.race([size, wait(SIZED)]) : wait(60)), wait(LONGEST)]).then(() => {
    events.forEach(e => document.removeEventListener(e, told)); removeEventListener('resize', sized);
    if (changing === mine) changing = null;
  });
}
export const fullscreenSettled = async () => { while (changing) await changing; };

function enter(){
  const root = document.documentElement;
  changes();
  try {
    const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
    if (p && p.catch) p.catch(refused);
  } catch(err){ refused(); }
}
// a controller press isn't a "user gesture" to the browser, so asking for fullscreen from the pad is refused: the menu's
// toggle says so for a moment, and the next real click or key takes the game fullscreen
function refused(){
  if (!wantFullscreen() || fsEl()) return;
  armFirstGesture();
  document.querySelectorAll('.fsmini, #fsBtn').forEach((el) => {
    el.classList.add('fs-nudge');
    clearTimeout(el._nudgeT); el._nudgeT = setTimeout(() => el.classList.remove('fs-nudge'), 2600);
  });
}
// call only from a click or key handler: the browser refuses fullscreen without one
export function enterFullscreenIfWanted(){ if (fullscreenSupported && wantFullscreen() && !fsEl()) enter(); }
export function toggleFullscreen(){
  if (fsEl()){
    setWant(false); changes();
    try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch(err){}
  } else { setWant(true); enter(); }
}

// KEYBOARD LOCK (Chrome / Edge): while fullscreen, Esc is delivered to the page instead of exiting, and so are the
// movement keys under Ctrl (the Jedi's slide), so Ctrl+W mid-sprint slides instead of closing the tab
let _escLocked = false;
export const escapeIsOurs = () => _escLocked && !!fsEl();
function syncFullscreen(){
  const on = !!fsEl();
  document.documentElement.classList.toggle('is-fs', on);
  document.querySelectorAll('.fsval').forEach((el) => { el.textContent = on ? 'ON' : 'OFF'; });
  const kb = navigator.keyboard;
  if (!on){ _escLocked = false; if (kb && kb.unlock) kb.unlock(); return; }
  if (kb && kb.lock) kb.lock(['Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyT', 'KeyN', 'KeyQ']).then(() => { _escLocked = !!fsEl(); }, () => { _escLocked = false; });
}
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);

// the first click or key anywhere takes the game fullscreen (capture, so buttons that stop propagation still count;
// Esc doesn't count as a user gesture, so it's skipped)
function firstGesture(e){
  if (e.type === 'keydown' && e.key === 'Escape') return;
  window.removeEventListener('click', firstGesture, true);
  window.removeEventListener('keydown', firstGesture, true);
  if (e.target && e.target.closest && e.target.closest('.fsctl')) return;   // the toggle itself decides
  enterFullscreenIfWanted();
}
function armFirstGesture(){
  window.addEventListener('click', firstGesture, true);
  window.addEventListener('keydown', firstGesture, true);
}
armFirstGesture();

document.querySelectorAll('.fsctl').forEach((el) => {
  if (!fullscreenSupported) el.style.display = 'none';
  el.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
});
syncFullscreen();
