// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PHOTO MODE: from the pause screen (PHOTO MODE) or straight out of play (F2), fly the camera round the moment you stopped,
// dress the picture and save it. The pause screen stays up underneath, unseen: the fight is held just as any pause holds it
// (and in co-op goes on without you just as it does then), and whatever ends a pause ends this too.
//   engine/photo-cam.js  how the camera flies          engine/photo-fx.js  the blur, the filters and the grain
//   data/photo.js        everything the panel offers   styles/photo.css    how it looks
// The picture is clean: the HUD and every word are off, and while it is drawn so are the health bars, tags and markers that hang
// in the world (`bare`). Nothing of the fight is changed: what is hidden is hidden for the draw alone.

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { renderer, composer, scene, camera, MARKS } from '../engine/renderer.js';
import { qualityLevel } from '../engine/quality.js';
import { lens, go, openLens, closeLens, resetLens, turnLens, tiltLens, zoomLens, zoomShare, zoomTo } from '../engine/photo-cam.js';
import { wearLook, dropLook, askFar, answerFar, share, fine, softAt, GLOWS } from '../engine/photo-fx.js';
import { PHOTO_CAM, PHOTO_BLUR, PHOTO_PANEL, PHOTO_FILTERS, PHOTO_FRAMES, PHOTO_LAMPS, PHOTO_SAVE, LAMP } from '../data/photo.js';
import { propsSolid } from '../world/camblock.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { streaksOf } from '../fx/trail.js';
import { allies } from '../allies/squad.js';
import { partnerPuppet } from '../net/partner.js';
import { playerPos } from '../player/helpers.js';
import { photoKeys } from '../engine/photo-keys.js';
import { pad, padHooks } from '../engine/gamepad.js';
import { PAD_GLYPHS, PAD_TUNE } from '../data/gamepad.js';
import { loadingNow } from './loading.js';
import { sfx, S } from '../audio/sfx.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), byId = (list, id) => list.find(x => x.id === id) || list[0];
const ROWS = PHOTO_PANEL.flatMap(s => s.rows), ROW = Object.fromEntries(ROWS.map(r => [r.id, r]));
const set = Object.fromEntries(ROWS.map(r => [r.id, r.at]));   // the panel's own state: each row's value
const M = { on: false, back: null, prevPad: null, row: 0, aim: null, lamp: null, stood: null, hid: false, shot: null, busy: false, held: new Set(), n: 0, say: 0 };

/* ---------- THE PAGE ---------- */
const root = document.createElement('div'); root.id = 'photo'; root.hidden = true;
root.innerHTML = '<div class="ph-view"></div><div class="ph-frame"><b class="ph-logo">POWER TRIP</b></div><i class="ph-spot"></i>' +
  '<section class="ph-panel" aria-label="Photo mode"><h2>PHOTO MODE</h2><div class="ph-rows">' + PHOTO_PANEL.map(s => '<h3>' + s.name + '</h3>' + s.rows.map(r =>
    '<div class="ph-row" data-row="' + r.id + '"><span class="ph-name">' + r.name + '</span>' + (r.kind === 'slide'
      ? '<input type="range" tabindex="-1" min="' + r.from + '" max="' + r.to + '" step="' + r.step + '" aria-label="' + r.name + '"><span class="ph-val"></span>'
      : r.kind === 'pick' ? '<span class="ph-pick"><button tabindex="-1" data-by="-1" aria-label="Previous">‹</button><span class="ph-val"></span><button tabindex="-1" data-by="1" aria-label="Next">›</button></span>'
      : '<button tabindex="-1" class="ph-flip" data-by="1"></button>') + '</div>').join('')).join('') + '</div>' +
  '<div class="ph-btns"><button tabindex="-1" class="btn primary" data-do="save">SAVE PICTURE</button><button tabindex="-1" class="btn" data-do="reset">RESET</button><button tabindex="-1" class="btn" data-do="close">BACK</button></div></section>' +
  '<div class="ph-keys"></div><div class="ph-note" role="status"></div><div class="ph-flash"></div>';
document.body.appendChild(root);
const $ = (s) => root.querySelector(s), view = $('.ph-view'), spot = $('.ph-spot'), note = $('.ph-note');

/* ---------- IN AND OUT ---------- */
const covered = () => G.skillSelect || G.cardUp || G.sbMenu || G.sbPlan || loadingNow();
export const photoOpen = () => M.on;
export const canPhoto = () => G.mode === 'play' && !G.flying && !covered() && !M.on;
// the pause screen is up (ui/menus.js) when this is called; back(): what BACK leads to
export function openPhoto(back){
  if (!canPhoto() || !G.paused) return false;
  M.on = G.photo = true; M.back = back; M.hid = false; M.stood = null; M.busy = false; M.held.clear(); M.row = 0; M.aim = null;
  for (const r of ROWS) if (!r.keep) set[r.id] = r.at;
  openLens(); M.prevPad = padHooks.own; padHooks.own = onPad;
  root.hidden = false; root.classList.remove('bare', 'shown'); document.body.classList.add('photo');
  note.classList.remove('on'); M.shot = null; M.fresh = true;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  refresh(); return true;
}
// put everything back as it was. The pause screen, still up underneath, shows again unless something else has taken over
export function closePhoto(){
  if (!M.on) return;
  M.on = G.photo = false; padHooks.own = M.prevPad;
  closeLens(); dropLook(); releasePoolLight(M.lamp); M.lamp = null; M.held.clear();
  root.hidden = true; document.body.classList.remove('photo');
}
const leave = () => { if (M.busy) return; const b = M.back; closePhoto(); if (b) b(); };

/* ---------- EACH FRAME (main.js, before the draw) ---------- */
export function updatePhoto(){
  if (!M.on) return;
  if (G.mode !== 'play' || !G.paused || covered()){ closePhoto(); return; }   // (the run moved on without you: a card, a new chapter, a fall)
  propsSolid();   // (whatever the play camera sees through stands whole again)
  if (M.fresh && lens.on){ M.fresh = false; M.aim = chest().clone(); refresh(); }   // it starts focused on the hero
  if (M.aim && lens.on){ const m = _c.copy(M.aim).sub(camera.position).dot(camera.getWorldDirection(_d)); if (m > B.near) live('focus', shareOf(m)); }   // (and stays on whatever it was put on as you fly, until you move the slider yourself)
  const f = set.filter;
  wearLook({ blur: set.blur / 100, focus: focusM(), filter: byId(PHOTO_FILTERS, f), much: set.much / 100, edges: set.edges / 100, grain: set.grain / 100, frame: byId(PHOTO_FRAMES, set.frame).k });
  lampOn();
  if (lens.on){ live('zoom', zoomShare()); live('tilt', -lens.roll * 180 / Math.PI); }
  if (M.say && performance.now() > M.say){ M.say = 0; note.classList.remove('on'); }
  if (pad.active !== M.padSaid) keysLine();
}
const _d = new THREE.Vector3(), _c = new THREE.Vector3(), chest = () => _c.copy(playerPos()).setY(playerPos().y + 1.5);
const B = PHOTO_BLUR, focusM = () => B.near * Math.pow(B.far / B.near, set.focus / 100), shareOf = (m) => clamp(100 * Math.log(m / B.near) / Math.log(B.far / B.near), 0, 100);
function lampOn(){
  const kind = byId(PHOTO_LAMPS, set.lamp);
  if (!kind.color){ if (M.lamp){ releasePoolLight(M.lamp); M.lamp = null; } M.stood = null; return; }
  if (!M.lamp) M.lamp = holdPoolLight(kind.color, 0, LAMP.dist);
  if (!M.lamp) return;   // (a mission holds both spare lights: it stays dark)
  if (!set.stand) M.stood = null; else if (!M.stood) M.stood = lampAt(new THREE.Vector3());
  M.lamp.color.setHex(kind.color); M.lamp.intensity = LAMP.power * (set.power / 100); M.lamp.distance = LAMP.dist;
  if (M.stood) M.lamp.position.copy(M.stood); else lampAt(M.lamp.position);
}
const lampAt = (v) => v.set(LAMP.off[0], LAMP.off[1], -LAMP.off[2]).applyQuaternion(camera.quaternion).add(camera.position);

/* ---------- THE DRAW, with the world's own signs out of it ---------- */
const off = [], sharp = [];
const hide = (o) => { if (o && o.visible){ o.visible = false; off.push(o); } };
function bare(){
  if (!set.hero && !G.cutscene){ hide(player.group); for (const m of streaksOf(player.group)) hide(m); }
  const foes = [...enemies]; if (shared.boss) foes.push(shared.boss);
  for (const e of foes){ hide(e.hpBar); if (!set.foes && !G.cutscene && e.group){ hide(e.group); for (const m of streaksOf(e.group)) hide(m); } }
  if (!set.friends && !G.cutscene){
    for (const a of allies) hide(a.group);
    for (let s = 0; s < 4; s++){ const p = partnerPuppet(s); if (p) hide(p.group); }
  }
  scene.traverseVisible(o => {
    const m = o.material; if (!m || Array.isArray(m)) return;
    if (m.depthTest === false) off.push(o);   // (every sign meant to be seen through walls)
    else if (m.isBladeGlow && set.blur && softAt(o.getWorldPosition(_c).distanceTo(camera.position)) < 0.3) sharp.push([o, o.layers.mask]);
  });
  for (const o of off) o.visible = false;
  for (const [o] of sharp) o.layers.set(GLOWS);
}
export function photoDraw(draw){
  if (!M.on || !lens.on) return draw();
  const ex = renderer.toneMappingExposure;
  bare(); camera.layers.disable(MARKS); renderer.toneMappingExposure = ex * Math.pow(2, set.bright / 10);
  try { draw(); answerFar(); } finally {
    for (const o of off) o.visible = true; off.length = 0;
    for (const [o, was] of sharp) o.layers.mask = was; sharp.length = 0;
    camera.layers.enable(MARKS); renderer.toneMappingExposure = ex;
  }
  if (M.want){ const w = M.want; M.want = null; w(draw); }   // (a picture asked for: taken here, where the frame's draw is at hand)
}

/* ---------- THE SAVED PICTURE ---------- Drawn once more, larger, and cut to its frame. The canvas is only readable in the same
   breath as its draw, so the copy is made here, then the screen is put back to its own size and drawn again under the flash */
export function savePhoto(){
  if (!M.on || M.busy) return null;
  M.busy = true; root.classList.add('busy');
  return new Promise(done => { M.want = (draw) => { let cv = null; try { cv = take(draw); } catch(e){ console.warn('photo mode: the picture failed', e); } finish(cv, done); }; });
}
function take(draw){
  const pr = renderer.getPixelRatio(), P = PHOTO_SAVE, s = share(byId(PHOTO_FRAMES, set.frame).k), W = innerWidth, H = innerHeight;
  const long = Math.max(W * s.w, H * s.h), aim = qualityLevel() === 'low' ? P.low : P.wide;
  let k = Math.max(pr, Math.min(aim / long, Math.sqrt(P.most / (W * H))));
  k = Math.min(k, renderer.capabilities.maxTextureSize / Math.max(W, H));
  const size = (r) => { renderer.setPixelRatio(r); composer.setPixelRatio(r); };
  const cv = document.createElement('canvas');
  try {
    fine(true); if (k !== pr) size(k);
    photoDraw(draw);
    const src = renderer.domElement, w = Math.round(src.width * s.w), h = Math.round(src.height * s.h);
    cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); x.drawImage(src, Math.round((src.width - w) / 2), Math.round((src.height - h) / 2), w, h, 0, 0, w, h);
    if (set.logo) sign(x, w, h);
  } finally { fine(false); if (k !== pr) size(pr); photoDraw(draw); }
  return cv;
}
function sign(x, w, h){
  const px = Math.min(w, h) * 0.05, ls = px * 0.05; x.font = '700 ' + px + 'px "Barlow Condensed","Arial Narrow",sans-serif'; x.textBaseline = 'alphabetic';
  if ('letterSpacing' in x) x.letterSpacing = ls + 'px';
  x.textAlign = 'right'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = px * 0.25; x.fillStyle = '#f2f8ff'; x.fillText('POWER TRIP', w - px * 0.9, h - px * 0.9);
}
const two = (n) => String(n).padStart(2, '0');
function finish(cv, done){
  M.busy = false; root.classList.remove('busy');
  if (!cv){ tell('The picture could not be saved. Try again with a smaller window.'); done(null); return; }
  root.classList.remove('shot'); void root.offsetWidth; root.classList.add('shot');
  sfx(2600, 0.03, 'square', 0.05, 900, 'ui'); setTimeout(() => sfx(1500, 0.04, 'square', 0.05, 500, 'ui'), 70);
  cv.toBlob((blob) => {
    if (!blob){ tell('The picture could not be saved. Try again with a smaller window.'); done(null); return; }
    const d = new Date(), name = PHOTO_SAVE.name + '-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '-' + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds()) + (M.n++ ? '-' + M.n : '') + '.png';
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    M.shot = { blob, name, w: cv.width, h: cv.height };
    const canCopy = !!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem);
    if (M.on) tell('Saved to your downloads · ' + cv.width + ' × ' + cv.height, canCopy);
    done(M.shot);
  }, 'image/png');
}
function tell(words, copy){
  note.textContent = words; note.classList.add('on'); M.say = performance.now() + 6000;
  if (!copy) return;
  const b = document.createElement('button'); b.tabIndex = -1; b.textContent = 'COPY'; b.dataset.do = 'copy'; note.append(' ', b);
}
async function copyShot(){
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': M.shot.blob })]); tell('Copied. Paste it anywhere.'); }
  catch(e){ tell('Your browser would not copy it. The saved file is in your downloads.'); }
}

/* ---------- THE PANEL ---------- */
const shown = {};
const rowEl = (id) => root.querySelector('[data-row="' + id + '"]');
const has = (r) => !(r.needs === 'blur' && !set.blur) && !(r.needs === 'lamp' && set.lamp === 'off') && !(r.needs === 'filter' && set.filter === 'none') && !(r.play && G.cutscene);
function words(r, v){
  if (r.kind === 'pick') return byId(r.list, v).name;
  if (r.kind === 'flip') return v ? 'ON' : 'OFF';
  if (r.id === 'zoom') return Math.round(lens.fov) + '°';
  if (r.id === 'tilt') return Math.round(v) + '°';
  if (r.id === 'focus'){ const m = focusM(); return (m < 10 ? m.toFixed(1) : Math.round(m)) + ' m'; }
  if (r.id === 'bright') return (v > 0 ? '+' : '') + v;
  return v + '%';
}
function live(id, v){ if (Math.abs((set[id] ?? 1e9) - v) < 0.05 && shown[id] === words(ROW[id], v)) return; set[id] = v; paint(ROW[id]); }
function paint(r){
  const el = rowEl(r.id), v = set[r.id] ?? 0, t = shown[r.id] = words(r, v), val = el.querySelector('.ph-val') || el.querySelector('.ph-flip');
  if (val.textContent !== t) val.textContent = t;
  if (r.kind === 'slide'){ const i = el.querySelector('input'); i.value = v; i.style.setProperty('--at', 100 * (clamp(v, r.from, r.to) - r.from) / (r.to - r.from) + '%'); }
  if (r.kind === 'flip') val.setAttribute('aria-pressed', !!v);
}
function refresh(){
  for (const r of ROWS){ paint(r); const el = rowEl(r.id), ok = has(r); el.classList.toggle('no', !ok); for (const i of el.querySelectorAll('input,button')) i.disabled = !ok; }
  const f = byId(PHOTO_FRAMES, set.frame).k, s = share(f), box = $('.ph-frame');
  box.style.width = s.w * 100 + '%'; box.style.height = s.h * 100 + '%'; box.classList.toggle('cut', !!f); box.classList.toggle('logo', !!set.logo);
  box.style.setProperty('--logo', Math.min(s.w * innerWidth, s.h * innerHeight) * 0.05 + 'px');
  pickRow(M.row); keysLine();
}
function pickRow(i){
  M.row = clamp(i, 0, ROWS.length - 1);
  root.querySelectorAll('.ph-row.at').forEach(e => e.classList.remove('at'));
  const el = rowEl(ROWS[M.row].id); el.classList.add('at'); if (M.byKeys) el.scrollIntoView({ block: 'nearest' });
}
function stepRow(by){ let i = M.row; do i += by; while (ROWS[i] && !has(ROWS[i])); if (ROWS[i]){ M.byKeys = true; pickRow(i); M.byKeys = false; S.uiHover(); } }
function turnRow(by){
  const r = ROWS[M.row]; if (!has(r)) return;
  S.uiHover();
  if (r.kind === 'pick'){ const i = r.list.findIndex(x => x.id === set[r.id]); change(r.id, r.list[(i + by + r.list.length) % r.list.length].id); }
  else if (r.kind === 'flip') change(r.id, !set[r.id]);
  else change(r.id, clamp((r.live ? Math.round(set[r.id]) : set[r.id]) + by * r.step, r.from, r.to));
}
export function change(id, v){
  if (id === 'zoom') zoomTo(v); else if (id === 'tilt') tiltLens(-v * Math.PI / 180);
  if (id === 'focus') M.aim = null;
  set[id] = v; refresh();
}
function resetAll(){ for (const r of ROWS) if (!r.live) set[r.id] = r.at; resetLens(); M.aim = chest().clone(); refresh(); }
function keysLine(){
  M.padSaid = pad.active;
  const g = PAD_GLYPHS[pad.family] || PAD_GLYPHS.xbox, k = (a) => a.map(([key, does]) => '<span><kbd>' + key + '</kbd> ' + does + '</span>').join('');
  $('.ph-keys').innerHTML = pad.active
    ? k([[g.LS, 'fly'], [g.RS, 'look'], [g.LT + ' ' + g.RT, 'down, up'], [g.LB + ' ' + g.RB, 'tilt'], [g.A, 'focus on the middle'], [g.X, 'save'], [g.Y, 'hide the panel'], [g.B, 'back']])
    : k([['DRAG', 'look'], ['W A S D', 'fly'], ['Q E', 'down, up'], ['SHIFT', 'faster'], ['WHEEL', 'zoom'], ['Z C', 'tilt'], ['CLICK', 'focus there'], ['ENTER', 'save'], ['H', 'hide the panel'], ['ESC', 'back']]);
}
const bareScreen = (on) => { M.hid = on; root.classList.toggle('bare', on); };

/* ---------- MOUSE ---------- drag the picture to look, click it to focus there, the wheel zooms */
let drag = null;
view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, far: 0, b: e.button }; try { view.setPointerCapture(e.pointerId); } catch(err){} e.preventDefault(); });
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
  if (drag.far > 4){ const k = PHOTO_CAM.drag * lens.fov * Math.PI / 180 / innerHeight; turnLens(-dx * k, -dy * k); }
});
const drop = (e) => { const d = drag; drag = null; if (d && e.type === 'pointerup' && d.far <= 4 && d.b === 0) focusOn(e.clientX / innerWidth, e.clientY / innerHeight); };
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
root.addEventListener('wheel', (e) => { e.stopPropagation(); if (e.target.closest('.ph-panel')) return; e.preventDefault(); zoomLens(Math.exp(clamp(e.deltaY, -240, 240) * 0.0011)); }, { passive: false });
for (const ev of ['mousedown', 'mouseup', 'click', 'contextmenu', 'dblclick']) root.addEventListener(ev, (e) => { e.stopPropagation(); if (ev === 'contextmenu') e.preventDefault(); });
function focusOn(x, y){
  askFar(x, y, (m) => {
    const p = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(camera).sub(camera.position); M.aim = p.multiplyScalar(m / p.dot(camera.getWorldDirection(_d))).add(camera.position);
    set.focus = shareOf(m); refresh(); if (!set.blur) tell('Focus is set. Turn up the background blur to see it.');
  });
  spot.style.left = x * 100 + '%'; spot.style.top = y * 100 + '%'; spot.classList.remove('on'); void spot.offsetWidth; spot.classList.add('on');
}
root.addEventListener('input', (e) => { const r = e.target.closest('.ph-row'); if (r){ M.row = ROWS.findIndex(x => x.id === r.dataset.row); change(r.dataset.row, +e.target.value); } });
root.addEventListener('click', (e) => {
  const b = e.target.closest('button'), r = e.target.closest('.ph-row');
  if (r) pickRow(ROWS.findIndex(x => x.id === r.dataset.row));
  if (!b || b.disabled) return;
  if (b.dataset.by) turnRow(+b.dataset.by);
  if (b.dataset.do === 'save') savePhoto(); else if (b.dataset.do === 'reset') resetAll(); else if (b.dataset.do === 'close') leave(); else if (b.dataset.do === 'copy') copyShot();
  b.blur();
});

/* ---------- KEYS ---------- all of them are this screen's while it is up (engine/photo-keys.js); letting go of one still reaches the game, so nothing
   held from the fight sticks */
const FLY = { w: ['z', 1], s: ['z', -1], a: ['x', -1], d: ['x', 1], e: ['y', 1], q: ['y', -1], ' ': ['y', 1] };
function steer(){
  go.x = go.y = go.z = 0; for (const k of M.held) if (FLY[k]) go[FLY[k][0]] += FLY[k][1];
  go.fast = M.held.has('shift');
}
photoKeys.down = (e) => {
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || /^f(5|11|12)$/.test(k)) return;   // (the browser's own)
  e.stopImmediatePropagation(); e.preventDefault();
  if (k === 'arrowup' || k === 'arrowdown') return stepRow(k === 'arrowup' ? -1 : 1);
  if (k === 'arrowleft' || k === 'arrowright') return turnRow(k === 'arrowleft' ? -1 : 1);
  if (k === 'z' || k === 'c') return tiltLens(lens.roll + (k === 'z' ? 1 : -1) * Math.PI / 90);
  if (FLY[k] || k === 'shift'){ M.held.add(k); steer(); return; }
  if (e.repeat) return;
  if (k === 'escape' || k === 'tab' || k === 'f2' || k === 'backspace') leave();
  else if (k === 'enter') savePhoto(); else if (k === 'h') bareScreen(!M.hid); else if (k === 'r') resetAll();
};
photoKeys.up = (e) => { if (M.held.delete(e.key.toLowerCase())) steer(); };
window.addEventListener('blur', () => { M.held.clear(); if (M.on) steer(); });
addEventListener('resize', () => { if (M.on) refresh(); });

/* ---------- PAD ---------- */
const dz = (v, d) => Math.abs(v) < d ? 0 : Math.sign(v) * (Math.abs(v) - d) / (1 - d);
const nav = { d: 0, t: 0 };
function onPad(btn, down, lx, ly, rx, ry, dt){
  if (!M.on) return false;
  const T = PAD_TUNE, slow = lens.fov / 60;
  if (!M.held.size){ go.x = dz(lx, T.moveDead); go.z = -dz(ly, T.moveDead); go.y = (btn[7] ? 1 : 0) - (btn[6] ? 1 : 0); go.fast = !!btn[10]; }
  const ax = dz(rx, T.lookDead), ay = dz(ry, T.lookDead);
  if (ax || ay) turnLens(-ax * Math.abs(ax) * PHOTO_CAM.stick * slow * dt, -ay * Math.abs(ay) * PHOTO_CAM.stick * slow * dt);
  if (btn[4] || btn[5]) tiltLens(lens.roll + (btn[4] ? 1 : -1) * PHOTO_CAM.tilt * dt);
  const d = btn[12] ? 12 : btn[13] ? 13 : btn[14] ? 14 : btn[15] ? 15 : 0;
  if (d !== nav.d || (d && (nav.t -= dt) <= 0)){ nav.t = d !== nav.d ? T.navRepeat[0] : T.navRepeat[1] * 0.6; nav.d = d; if (d === 12) stepRow(-1); else if (d === 13) stepRow(1); else if (d) turnRow(d === 14 ? -1 : 1); }
  if (down(0)) focusOn(0.5, 0.5);
  if (down(2)) savePhoto(); if (down(3)) bareScreen(!M.hid); if (down(11)) resetAll();
  if (down(1) || down(9)) leave();
  return true;
}
export const photoNow = () => ({ on: M.on, set: { ...set }, lens: { x: lens.pos.x, y: lens.pos.y, z: lens.pos.z, yaw: lens.yaw, pitch: lens.pitch, roll: lens.roll, fov: lens.fov }, focus: focusM(), shot: M.shot, lamp: M.lamp && { ...M.lamp.position, i: M.lamp.intensity } });   // (for tests)
