// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NEW PART'S PICTURE, for its tile on the results screen (ui/payoff-ui.js): the player's own saber, rifle or armour as it
// looks with the part on it, close up on that part. Drawn once, off screen, by the home screen's own stage (ui/showcase.js
// photograph), whose shaders are already in memory, so it costs a moment and never a stall.
//
// VIEWS is one camera a row of the hero's bench: `on` the joint it looks at (player/model/rig.js), `off` how far from it
// [across, up, out], `turn` the figure's turn, `high` how far above it the camera stands (rad), `tall` the height of the
// picture (m). A row with no view here (a power cell, a specialist, a forged temper: nothing to see on the figure) keeps its icon, and so does
// anything that can't be drawn.

import * as THREE from 'three';
import { photograph } from './showcase.js';
import { buildSaberModel, buildRifleModel } from '../player/model/index.js';
import { loadPicks, lookOf } from '../player/mesh.js';
import { wornPicks } from '../data/customize.js';
import { STANCES } from '../data/stances.js';
import { G } from '../state.js';

const SIZE = 208;   // px, square: twice what the tile shows
export const VIEWS = {
  jedi: {
    saber: { tall: 0.78, along: 0.16, lit: 1 },
    hilt: { tall: 0.5, along: -0.06 },
    emitter: { tall: 0.28, along: 0.1 },
    pommel: { tall: 0.31, along: -0.27 },
    'pommel:starfall': { tall: 0.42, along: -0.3 },
  },
  mando: {
    signet: { on: 'armL.sh', off: [0.02, 0.0, 0], turn: -1.15, high: 0.12, tall: 0.42 },
    'signet:jaig': { on: 'head', off: [0, 0.2, 0], turn: -0.35, tall: 0.42 },
    helmod: { on: 'head', off: [0, 0.15, 0], turn: 0.55, tall: 0.78 },
    jetpack: { on: 'back', off: [0, 0, 0], turn: Math.PI + 0.45, tall: 1.18 },
    'jetpack:winged': { on: 'back', off: [0, 0, 0], turn: Math.PI + 0.35, tall: 1.4 },
    vambrace: { on: 'armL.el', off: [0, -0.18, 0], turn: -0.75, tall: 0.44 },
    chest: { on: 'chest', off: [0, 0.16, 0], turn: 0.12, tall: 0.86 },
  },
  trooper: {
    plate: { on: 'chest', off: [0, 0.28, 0], turn: 0.4, tall: 1.3 },
    marking: { on: 'chest', off: [0.02, 0.2, 0], turn: 0.1, tall: 0.86 },
    hgear: { on: 'head', off: [0, 0.18, 0], turn: 0.6, tall: 0.78 },
    backpack: { on: 'back', off: [0, 0.02, 0], turn: Math.PI + 0.45, tall: 1.05 },
    stock: { tall: 0.86, along: 0.02 },
    finish: { tall: 0.86, along: 0.36 },
  },
};
const viewOf = (views, x) => views[x.row + ':' + x.id] || views[x.row];
const LOOKS = { on: 'chest', off: [0, 0.24, 0], turn: 0.4, tall: 1.25 };   // the looks a campaign's end opens: the hero in them, to the belt
// each hero's paper with a soft light behind the part (styles/heroes/tokens.css --hx-paper-solid, --hx-accent)
// (a lit blade gets near black: its colour is light, and any paper behind it would tint it)
const PAPER = { jedi: ['#0e1230', '#3d4f96'], mando: ['#2a2c2f', '#6d6a62'], trooper: ['#101315', '#4b5b60'], blade: ['#05060d', '#0f1226'] };
const papers = {};
function paperOf(hero){
  if (papers[hero]) return papers[hero];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 58, 0, 64, 64, 88), [edge, mid] = PAPER[hero];
  g.addColorStop(0, mid); g.addColorStop(1, edge);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return papers[hero] = t;
}

// a weapon on its own, laid across the picture corner to corner, its middle (`along` it) at the origin
function saberAlone(look, v){
  const w = buildSaberModel(look), g = new THREE.Group(), P = w.bladeRoot.userData.pieces;
  const col = look.jedi && look.jedi.saber != null ? look.jedi.saber : (STANCES[G.stance] || {}).blade ?? 0x35c8ff;
  w.glow.material.color.setHex(col); w.light.color.setHex(col); w.light.intensity = v.lit ? 1.2 : 0;
  w.blade.visible = w.glow.visible = !!v.lit;
  w.staff.hilt.visible = false;
  w.group.position.set(0, -v.along, 0); w.group.rotation.set(0, 0, 0); w.bladeRoot.rotation.set(0, 0.5, 0);
  g.add(w.group); g.rotation.set(0.25, 0, -Math.PI / 4);
  return { group: g, pieces: P };
}
function rifleAlone(look, v){
  const w = buildRifleModel(look), g = new THREE.Group();
  w.group.position.set(0, -0.08, -v.along); w.group.rotation.set(0, 0, 0);
  g.add(w.group); g.rotation.set(0.12, Math.PI / 2 + 0.22, 0.6, 'ZYX');
  return { group: g };
}

// the pictures of these parts ([{ row, id }]) as they'd look on this hero now, and one of the `looks` all worn at once
// → Map('row:id' or 'looks' → image URL). `views`: for tools
export function prizeShots(hero, items, looks = [], views = VIEWS[hero] || {}){
  const out = new Map(), worn = wornPicks(loadPicks());
  const wear = (list) => lookOf({ ...worn, [hero]: { ...worn[hero], ...Object.fromEntries(list.map(x => [x.row, x.id])) } });   // (on over what is worn, earned yet or not: the closest prize is shown too)
  const take = (list, opts, cams = list.map(x => viewOf(views, x)), keys = list.map(x => x.row + ':' + x.id)) => {
    const shots = photograph({ hero, paper: paperOf(hero), size: SIZE, views: cams, ...opts });
    keys.forEach((k, i) => { if (!empty(shots[i])) out.set(k, shots[i].toDataURL('image/png')); });
  };
  const seen = items.filter(x => views[x.row]);
  try {
    // a saber or a rifle is a picture of its own; what the hero wears goes on one figure, each row once
    const alone = seen.filter(x => hero === 'jedi' || x.row === 'stock' || x.row === 'finish');
    for (const x of alone) take([x], { subject: (hero === 'jedi' ? saberAlone : rifleAlone)(wear([x]), viewOf(views, x)), paper: paperOf(viewOf(views, x).lit ? 'blade' : hero) });
    let left = seen.filter(x => !alone.includes(x));
    while (left.length){
      const now = left.filter((x, i) => left.findIndex(y => y.row === x.row) === i);
      left = left.filter(x => !now.includes(x));
      take(now, { look: wear(now) });
    }
    if (looks.length) take([], { look: wear([...looks].reverse()) }, [LOOKS], ['looks']);   // (two of one row: the first)
  } catch(e){ console.warn('prize pictures:', e); }   // (the tiles keep their icons)
  return out;
}
// nothing came back (a target this machine can't read): every pixel the same
function empty(c){
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  for (let i = 4; i < d.length; i += 4 * 97) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) return false;
  return true;
}
