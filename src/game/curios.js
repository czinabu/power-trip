// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LOOKING AT A CURIOSITY (data/curios.js): stand by one with no foe near and F says what it is, in any mode that builds the map. The
// first look opens its page in the codex (LOST & FOUND, CURIOSITIES), which lists only the ones you have seen and never how many there
// are. It pays nothing: knowing what it is, is the prize. It is this player's own: nothing is sent to the rest of a party.

import { G, shared, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { hostilesIn } from './objectives.js';
import { onInteract, interactReady, INTERACT_KEY } from './interact.js';
import { inputKeys } from '../engine/gamepad.js';
import { codexMeet } from './codex.js';
import { showBanner } from '../ui/banners.js';
import { S as SFX } from '../audio/sfx.js';

const REACH = 1.9, CALM = 14;   // m: from its edge · a foe nearer than this and it can wait
let near = null, shown = '', el = null;
const here = () => shared.arenaLevel && shared.curios ? shared.curios.placed : [];
const gapTo = (c, p) => Math.hypot(Math.max(0, c.x0 - p.x, p.x - c.x1), Math.max(0, c.z0 - p.z, p.z - c.z1));

function pick(){
  if (G.mode !== 'play' || G.paused || G.skillSelect || G.cutscene || player.downed) return null;
  const p = playerPos();
  for (const c of here()) if (gapTo(c, p) < REACH && Math.abs(p.y - c.y) < 2 && !hostilesIn(c.x, c.z, CALM)) return c;
  return null;
}
const ready = () => !!near;
let asking = false;
// (anything else F answers here goes first: a secret, a door, someone to talk to)
const alone = () => { asking = true; try { return !interactReady(); } finally { asking = false; } };
onInteract(() => {
  if (!near || !alone()) return false;
  const E = near.E, own = E.byHero && E.byHero[G.hero];
  if (G.hero === 'jedi') near.open = true;   // (the one that opens for the Force)
  SFX.click && SFX.click();
  codexMeet('curio-' + E.id);
  const read = 3.4 + (E.line.length + (own || '').length) * 0.03; near.readT = G.gt + read;   // (F's own words step aside while you read)
  showBanner(E.title, E.line + (own ? ' ' + own : ''), read, { kicker: E.place });
  return true;
}, () => !asking && ready());

/* once a frame (main.js) */
export function updateCurios(dt){
  const list = here(), e = el || (el = document.getElementById('curiop'));
  near = list.length ? pick() : null;
  if (near && !alone()) near = null;
  const key = near && !(near.readT > G.gt) ? near.E.id + inputKeys(INTERACT_KEY) : '';
  if (e && key !== shown){
    shown = key;
    if (key) e.innerHTML = '<kbd>' + inputKeys(INTERACT_KEY) + '</kbd><span>' + near.E.label + '</span>';
    e.classList.toggle('on', !!key);
  }
  if (!(dt > 0) || !list.length) return;
  const p = playerPos();
  for (const c of list) if (c.step){
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
    if (d > 60) continue;
    if (d > 9) c.open = false;
    c.step(G.gt, { d: gapTo(c, p), x: dx * c.c - dz * c.s, z: dx * c.s + dz * c.c, open: !!c.open }, dt);
  }
}
export const curiosPlaced = () => here().map(c => ({ id: c.E.id, x: c.x, z: c.z, y: c.y, face: c.q * Math.PI / 2, box: [c.x0, c.x1, c.z0, c.z1] }));   // (tests)
