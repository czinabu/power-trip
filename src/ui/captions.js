// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOUND CAPTIONS (Settings · SOUND CAPTIONS, off by default and offered on the first launch): the sounds that matter, in words, with
// an arrow for where each one comes from. A few short lines on the right, newest last; one line per kind, so a squad firing is one
// line and not twenty. Off, nothing runs.
import * as THREE from 'three';
import { camera } from '../engine/renderer.js';
import { G } from '../state.js';
import { onCaption } from '../audio/captions.js';
import { choiceRow } from './choice-row.js';

// kind: [the words, 'warn' for one to act on, 'far' for one worth saying only when it happens out of view]
export const CAPTIONS = {
  windup:  ['Weapon drawn back', 'warn'],
  parry:   ['Thrust coming', 'warn'],
  dodge:   ['Heavy attack coming', 'warn'],
  area:    ['Blast coming', 'warn'],
  pin:     ['Detonator armed', 'warn'],
  grenade: ['Detonator thrown', 'warn'],
  incoming: ['Shell coming down', 'warn'],
  mine:    ['Mine tripped', 'warn'],
  gun:     ['Gun turning on you', 'warn'],
  roar:    ['Roar', 'warn'],
  knock:   ['Three knocks'],
  hum:     ['Humming'],
  howl:    ['A pack howls', 'warn'],
  shot:    ['Blaster fire', 'far'],
  boom:    ['Explosion', 'far'],
};
const SHOW = { hold: 1.8, most: 3, reach: 45 };   // s a line stays after its sound · lines at once · metres a sound carries

const box = document.createElement('div');
box.id = 'captions';
(document.getElementById('hud') || document.body).appendChild(box);
const lines = [];   // { kind, pos, until, el }
const P = new THREE.Vector3();
// which way to turn for it: '' in view, or an arrow
function wayTo(pos){
  P.set(pos.x, (pos.y || 0) + 1, pos.z).project(camera);
  const behind = P.z > 1, x = behind ? -P.x : P.x;
  if (behind && Math.abs(x) < 0.6) return '▼';
  return behind || Math.abs(P.x) > 1 ? (x < 0 ? '◀' : '▶') : '';
}
function drop(l){ l.el.remove(); lines.splice(lines.indexOf(l), 1); }
onCaption((kind, pos) => {
  if (G.captions !== 'on' || G.mode !== 'play' || G.cutscene) return;
  const C = CAPTIONS[kind]; if (!C) return;
  if (pos && camera.position.distanceTo(P.set(pos.x, pos.y || 0, pos.z)) > SHOW.reach) return;
  if (C[1] === 'far' && !(pos && wayTo(pos))) return;
  let l = lines.find(x => x.kind === kind);
  if (!l){
    if (lines.length >= SHOW.most){ const old = lines.find(x => CAPTIONS[x.kind][1] === 'far') || (C[1] === 'warn' && lines[0]); if (!old) return; drop(old); }
    l = { kind, el: document.createElement('div') };
    l.el.className = 'cap' + (C[1] === 'warn' ? ' warn' : '');
    l.el.innerHTML = '<i></i><span>' + C[0] + '</span>';
    box.appendChild(l.el); lines.push(l);
  }
  l.pos = pos ? { x: pos.x, y: pos.y || 0, z: pos.z } : null; l.until = G.gt + SHOW.hold;
});
// once a frame (main.js): the arrows turn with the camera
export function updateCaptions(){
  for (const l of [...lines]){
    if (G.mode !== 'play' || G.gt > l.until || G.gt < l.until - SHOW.hold - 1){ drop(l); continue; }
    const a = l.pos ? wayTo(l.pos) : '';
    if (l.way !== a){ l.way = a; l.el.firstChild.textContent = a; }
  }
}
choiceRow({ key: 'captions', save: 'sw_captions', choices: ['off', 'on'], dflt: 'off', id: 'captions', apply: (v) => { if (v === 'off') for (const l of [...lines]) drop(l); } });
