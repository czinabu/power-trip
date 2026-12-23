// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO IS TALKING: when someone on the field says the line on the voice strip and they're out of view, an arrow by their name
// says which way to turn (styles/readable.css). A voice from somewhere else (the comms) has none.
import * as THREE from 'three';
import { camera } from '../engine/renderer.js';
import { commsSpeaker } from '../game/story.js';
import { onSetFigures } from '../game/onset.js';
import { allies } from '../allies/squad.js';

const box = document.getElementById('comms'), P = new THREE.Vector3();
function speakerAt(name){
  const F = onSetFigures().find(f => f.name === name); if (F) return F.pos;
  const a = allies.find(m => m.def && m.def.name === name && m.group); return a ? a.group.position : null;
}
export function updateSpeakerArrow(){
  const who = commsSpeaker(), at = who && speakerAt(who);
  let side = '';
  if (at){
    P.set(at.x, at.y + 1.6, at.z).project(camera);
    if (P.z > 1) side = P.x > 0 ? 'left' : 'right';   // (behind the lens the picture is mirrored)
    else if (Math.abs(P.x) > 1) side = P.x < 0 ? 'left' : 'right';
  }
  if (!who) return;   // (the strip fading out keeps the arrow it had)
  for (const s of ['left', 'right']) box.classList.toggle('at-' + s, side === s);
}
