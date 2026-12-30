// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CRASH REPORT: when the game hits an error, say so, and hand the player a report they can copy and send on. Nothing is
// sent anywhere by itself. Imported near the top of main.js, before the game is built, so it also catches a build that fails.
//
//   · An error the game gets past (the next frame runs) shows a small card in the corner, once a session, and never while
//     the player is fighting: it waits for the pause screen or a menu.
//   · An error on frame after frame, one before the title screen is up, or a lost graphics context that doesn't come back,
//     means the game is stuck: the mouse is let go and the card takes the middle of the screen.
//
// The report holds the game's version, the browser, the graphics card, where in the game it was and the errors. No name, no
// room code, no page address, and file paths are cut down to the file's own name.

const STUCK = { n: 12, ms: 10000 };   // this many errors within this long: the game isn't running any more
const KEEP = 5;                      // different errors kept for the report
const errors = [];                   // { text, n, at }
let recent = [], small = false, big = false, card = null, watch = 0;
const version = typeof __BUILD_LABEL__ !== 'undefined' ? __BUILD_LABEL__ : 'dev';

// errors that are not the game breaking: the browser's own notices, extensions, a refused pointer lock or sound
const IGNORE = /ResizeObserver loop|^Script error\.?$|extension:\/\/|NotAllowedError|AbortError|NotSupportedError|SecurityError|WrongDocumentError/;
const trim = (s) => String(s).replace(/[a-z][a-z0-9+.-]*:\/\/[^\s)]*\/([^\s)/?#]*)(?:[?#][^\s):]*)?/gi, '$1').slice(0, 900);

function describe(e){
  if (e && (e.message || e.stack)){
    const head = (e.name || 'Error') + ': ' + (e.message || ''), st = String(e.stack || '');
    return st.includes(e.message || '\0') ? st : head + '\n' + st;
  }
  return String(e);
}
function note(err){
  const full = describe(err);
  if (IGNORE.test(full)) return;
  const text = trim(full), now = performance.now();
  const same = errors.find(x => x.text === text);
  if (same) same.n++; else if (errors.length < KEEP) errors.push({ text, n: 1, at: new Date().toISOString() });
  recent.push(now); recent = recent.filter(t => now - t < STUCK.ms);
  if (recent.length >= STUCK.n || !up()) show(true); else later();
}
const up = () => { const b = document.getElementById('boot'); return !!(window.GAME && (!b || b.hidden || b.classList.contains('out'))); };
const fighting = () => { const G = window.GAME && window.GAME.G; return !!(G && G.mode === 'play' && !G.paused && !G.skillSelect); };
// the small card, once a session, as soon as the player isn't in the middle of something
function later(){
  if (small || watch) return;
  watch = setInterval(() => { if (fighting()) return; clearInterval(watch); watch = 0; show(false); }, 500);
}

export function crashReport(){
  const L = ['Power Trip ' + version + (window.powerTripDesktop ? ' (Windows app)' : ' (web)'), new Date().toISOString(), navigator.userAgent];
  try {
    const gl = window.GAME.gfx.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
    L.push('Graphics: ' + gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch(e){}
  try { L.push('Quality: ' + (localStorage.getItem('jpt_quality') || 'auto') + ' · window ' + innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio); } catch(e){}
  try {
    const G = window.GAME.G, ch = G.chapter >= 0 && window.GAME.chapters()[G.chapter], p = window.GAME.player.group.position;   // (G.missionId is the menu's pick, not the mission being played)
    const kind = G.hub ? 'hub ' + G.hubId : ch ? 'chapter ' + ch.id + (G.chapterClosed === G.chapter ? ', won' : '') : G.mission ? 'mission ' + ((window.GAME.missionState().def || {}).id || G.missionId) : G.endless ? 'survival wave ' + G.endlessWave : G.training ? 'training' : G.sandbox ? 'sandbox' : 'chapter ' + G.chapter;
    L.push('Where: ' + G.mode + ' · ' + G.hero + ' · ' + kind + ' · ' + Math.round(G.gt || 0) + ' s in · at ' + [p.x, p.y, p.z].map(v => v.toFixed(1)).join(', ') + ' · co-op ' + window.GAME.coopNet.status);
  } catch(e){ L.push('Where: before the title screen'); }
  try { const v = window.GAME.viewReport(); if (v) L.push('', 'View jumps:', v); } catch(e){}
  for (const e of errors) L.push('', (e.n > 1 ? e.n + ' times, first ' : '') + e.at, e.text);
  return L.join('\n');
}

function show(stuck){
  if (stuck ? big : small || big) return;
  if (stuck){ big = true; clearInterval(watch); watch = 0; } else small = true;
  if (stuck && document.pointerLockElement) document.exitPointerLock();
  if (!card){
    card = document.createElement('div'); card.id = 'crash'; card.setAttribute('role', 'alert');
    // (its clicks and keys are its own: none of them reach the game behind it)
    for (const t of ['click', 'mousedown', 'mouseup', 'pointerdown', 'keydown', 'keyup']) card.addEventListener(t, e => e.stopPropagation());
    document.body.appendChild(card);
  }
  card.className = stuck ? 'big' : '';
  card.hidden = false;
  card.innerHTML = '<h2></h2><p></p><div class="cr-row"><button data-c="copy">Copy report</button>'
    + (stuck ? '<button data-c="reload">Reload the game</button>' : '') + '<button data-c="close">' + (stuck ? 'Keep trying' : 'Close') + '</button></div>';
  card.querySelector('h2').textContent = stuck ? 'The game has stopped working' : 'Something went wrong';
  card.querySelector('p').textContent = stuck
    ? 'Copy the report and send it to whoever makes the game, then reload. Your last save is kept.'
    : 'The game is still running. Copying the report and sending it to whoever makes the game helps get it fixed.';
  card.querySelector('.cr-row').addEventListener('click', async (e) => {
    const c = e.target.dataset.c;
    if (c === 'reload') location.reload();
    else if (c === 'close'){ card.hidden = true; if (stuck){ big = false; recent = []; } }
    else if (c === 'copy'){
      const text = crashReport();
      let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch(err){}
      e.target.textContent = ok ? 'Copied' : 'Select and copy below';
      if (!ok){   // (no clipboard here: the report itself, selected)
        let t = card.querySelector('textarea');
        if (!t){ t = document.createElement('textarea'); t.readOnly = true; card.appendChild(t); }
        t.value = text; t.focus(); t.select();
      }
    }
  });
}

addEventListener('error', (e) => { if (e.error || (e.message && e.target === window)) note(e.error || e.message); });   // (a file that didn't load has neither)
addEventListener('unhandledrejection', (e) => note(e.reason));
// the graphics card let go of the game's picture (a driver reset, a laptop waking): it usually comes straight back
let lost = 0;
addEventListener('webglcontextlost', (e) => {
  if (!e.target.isConnected || lost) return;
  lost = setTimeout(() => { errors.length < KEEP && errors.push({ text: 'The graphics context was lost and did not come back', n: 1, at: new Date().toISOString() }); show(true); }, 5000);
}, true);
addEventListener('webglcontextrestored', () => { clearTimeout(lost); lost = 0; }, true);
