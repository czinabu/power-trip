// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HITCH RECORDER — only with ?hitches in the address; without it this file does nothing at all. While someone plays,
   it notes every frame that came late and what the game was doing in it: its own code, the temple's room loading (which
   room, which step), the drawing, what went up to the graphics card for the first time, and the browser's clean-ups of
   memory. F9 copies the report, to paste to whoever is looking into it. Nothing is sent anywhere.
   Test: tools/smoke/hitches.mjs */
import { G, shared, player } from '../state.js';
import { composer, renderer } from './renderer.js';
import { qualityLevel } from './quality.js';

const SLOW = 1.6, LEAST = 20, KEEP = 60;   // a slow frame: this many times the usual one, and at least this long (ms); how many the report lists
const on = typeof location !== 'undefined' && new URLSearchParams(location.search).has('hitches');
const version = typeof __BUILD_LABEL__ !== 'undefined' ? __BUILD_LABEL__ : 'dev';
const R = { gaps: [], slow: [], rooms: new Set(), secs: 0, streamMax: 0 };
let F = null, card = null, saidAt = 0, usual = 16.7, calm = 0;

const heap = () => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0;
const counts = () => ({ programs: renderer.info.programs.length, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, heap: heap() });
const playing = () => G.mode === 'play' && !G.paused && !G.skillSelect && !G.cutscene && !document.hidden;

// one frame is over when the next one starts: from its first line of code to there is what the player waited
function frame(){
  requestAnimationFrame(frame);
  const now = performance.now(), live = playing();
  if (F && F.live && live){
    const gap = now - F.at;
    R.gaps.push(gap); R.secs += gap / 1000;
    if (shared.templeRooms) R.rooms.add(G.hubWing);
    if (calm > 0) calm--;   // (the first moments after a load or a menu are not the walk's)
    else if (gap > Math.max(LEAST, usual * SLOW)) slow(F, gap);
    else usual += (gap - usual) * 0.02;
    say(now);
  }
  if (!live) calm = 20;
  F = { at: now, live, draw: 0, drawAt: 0, was: counts() };
}
function slow(f, gap){
  const is = counts(), p = player.group.position, S = shared.templeRooms, steps = [];
  for (const [room, r] of Object.entries((S && S.streamInfo && S.streamInfo.statuses) || {}))
    for (const s of r.steps || []) if (s.at >= f.at && s.at < f.at + gap) steps.push({ room, ...s });
  const load = steps.reduce((n, s) => n + s.ms, 0), top = steps.sort((a, b) => b.ms - a.ms)[0];
  const code = f.drawAt ? f.drawAt - f.at : gap;
  R.slow.push({ at: R.secs, gap, room: G.hub ? G.hubWing : G.zone || G.missionId || G.mode, x: Math.round(p.x), z: Math.round(p.z),
    code, load, top: top ? `${top.room} ${top.phase}${top.atom ? '/' + top.atom : ''} ${top.ms.toFixed(1)}` : '', draw: f.draw, rest: Math.max(0, gap - code - f.draw),
    programs: is.programs - f.was.programs, geo: is.geo - f.was.geo, tex: is.tex - f.was.tex, freed: Math.max(0, f.was.heap - is.heap) });
}

const at = (list, q) => list.length ? list[Math.min(list.length - 1, Math.floor(q * list.length))] : 0;
function hitchReport(){
  const g = R.gaps.slice().sort((a, b) => a - b), ms = (n) => n.toFixed(1), over = (n) => g.filter(v => v > n).length;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), S = shared.templeRooms && shared.templeRooms.session;
  const L = ['POWER TRIP hitch report, build ' + version,
    `card ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'}, ${gl.drawingBufferWidth}x${gl.drawingBufferHeight}, quality ${qualityLevel()}, hero ${G.hero}, co-op ${G.coopGuest ? 'guest' : 'no or host'}`,
    `${g.length} frames in ${ms(R.secs)} s: usual ${ms(at(g, .5))}, 95% ${ms(at(g, .95))}, 99% ${ms(at(g, .99))}, worst ${ms(g.at(-1) || 0)} ms; over 25: ${over(25)}, 33: ${over(33.4)}, 50: ${over(50)}, 100: ${over(100)}`,
    `rooms ${[...R.rooms].join(' ')}`];
  if (S){ const s = S.stats(); L.push(`room loading: longest turn ${ms(s.maxMs)}, longest step ${ms(s.maxStepMs)}, over its budget ${s.overruns} of ${s.ticks} turns, loads ${s.requests}, drops ${s.releases}`); }
  // where the time over the usual frame went, all slow frames together
  const sum = (k) => R.slow.reduce((n, s) => n + s[k], 0);
  L.push(`${R.slow.length} slow frames, ${ms(sum('gap'))} ms: code ${ms(sum('code'))} (room loading ${ms(sum('load'))}), drawing ${ms(sum('draw'))}, waiting ${ms(sum('rest'))}; new shaders ${sum('programs')}`);
  L.push('second | frame | code (loading) | drawing | waiting | room x z | biggest loading step | new shaders, shapes, pictures | memory freed');
  for (const s of R.slow.slice().sort((a, b) => b.gap - a.gap).slice(0, KEEP).sort((a, b) => a.at - b.at))
    L.push(`${ms(s.at)} | ${ms(s.gap)} | ${ms(s.code)} (${ms(s.load)}) | ${ms(s.draw)} | ${ms(s.rest)} | ${s.room} ${s.x} ${s.z} | ${s.top || '-'} | ${s.programs}, ${s.geo}, ${s.tex} | ${s.freed > 1 ? Math.round(s.freed) + ' MB' : '-'}`);
  return L.join('\n');
}

function say(now, words){
  if (!words && now < saidAt) return;
  card.textContent = words || `RECORDING ${Math.round(R.secs)} s` + (shared.templeRooms ? `, ${R.rooms.size} of ${Object.keys(shared.templeRooms.rooms).length} rooms` : '') + '. F9 copies the report';
  saidAt = now + (words ? 6000 : 1000);
}
async function copy(e){
  if (e.code !== 'F9') return;
  e.preventDefault(); e.stopPropagation();
  if (e.repeat) return;
  const text = hitchReport(); let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch(err){}
  if (!ok){   // no clipboard here: a file instead
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'power-trip-hitches.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  say(performance.now(), ok ? 'COPIED. Paste it in the chat' : 'SAVED as power-trip-hitches.txt');
  calm = 60;   // (making the report is a hitch of its own)
}

if (on){
  window.__hitchReport = hitchReport;   // for the test
  const draw = composer.render;
  composer.render = function(...a){
    const t = performance.now(); if (F && !F.drawAt) F.drawAt = t;
    try { return draw.apply(this, a); } finally { if (F) F.draw += performance.now() - t; }
  };
  card = document.createElement('div'); card.id = 'hitches';
  card.style.cssText = 'position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99999;pointer-events:none;padding:4px 10px;background:rgba(0,0,0,.7);color:#fff;font:13px/1.3 sans-serif';
  card.textContent = 'HITCH RECORDER: starts when you play';
  document.body.appendChild(card);
  addEventListener('keydown', copy, true);
  requestAnimationFrame(frame);
}
