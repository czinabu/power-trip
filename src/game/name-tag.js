// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NAME OR A NUMBER OVER SOMEBODY'S HEAD, drawn on a small plate: the batch numbers of the Halcyon's list (game/the-list.js), and the
// children of the Ledger (game/returns/names.js).
//   plate(text, { ink, bar, w })   a sprite · dropPlate(s)

import * as THREE from 'three';
import { paper } from '../engine/paper.js';

export function plate(text, { ink = '#e8dcb4', bar = ink, w = 1.05 } = {}){
  const x = paper(256, 64);
  x.fillStyle = 'rgba(12,12,16,.72)'; x.fillRect(0, 6, 256, 52); x.fillStyle = bar; x.fillRect(0, 6, 6, 52); x.fillStyle = ink;
  let px = 38; do x.font = '700 ' + px + 'px "IBM Plex Mono", monospace'; while (x.measureText(text).width > 232 && --px > 18);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 131, 34);
  const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(w, w * 0.2476, 1); return s;
}
export function dropPlate(s){ if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }
