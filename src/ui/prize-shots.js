// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A PRIZE'S PICTURE, for its tile on the results screen (ui/payoff-ui.js) and the PRIZES page (ui/prizes-ui.js): the player's
// own saber, gun or armour as it looks with the prize on it, close up on that part. Drawn once, off screen, by the home
// screen's own stage (ui/showcase.js photograph), whose shaders are already in memory, so it costs a moment and never a stall.
//
// VIEWS is one camera a row of the hero's bench, or a look a rank brings ('row:id' for one part's own): `on` the joint it
// looks at (player/model/rig.js), `off` how far from it [across, up, out], `turn` the figure's turn, `high` how far above it
// the camera stands (rad), `tall` the height of the picture (m). `with`: what the hero wears for it, whatever they have
// picked (a cape trim needs a cape, and no jetpack over it), on a figure of its own. A weapon is a picture by itself: `along`
// is where on it the camera looks. A row with no view here (a power cell, a specialist, a forged temper: nothing to see on
// the figure) keeps its icon (ROW_ICON), and so does anything that can't be drawn.

import { standPicks } from '../game/pack.js';
import * as THREE from 'three';
import { photograph } from './showcase.js';
import { buildSaberModel, buildRifleModel, buildBlasterModel } from '../player/model/index.js';
import { loadPicks, heroLook } from '../player/mesh.js';
import { wornPicks } from '../data/customize.js';
import { STANCES } from '../data/stances.js';
import { G } from '../state.js';

const SIZE = 208;   // px, square: twice what the tile shows
// the icon a row falls back to (ui/icons.js)
export const ROW_ICON = { saber: 'gem', hilt: 'blade', emitter: 'blade', pommel: 'blade', forged: 'forge', signet: 'shield', helmod: 'helm', jetpack: 'rocket', vambrace: 'wrench', chest: 'shield2',
  pack: 'bolt', specialist: 'party', plate: 'helm', marking: 'thrust', hgear: 'scope', backpack: 'grid', stock: 'bolts', finish: 'bolts', blasters: 'bolts',
  robetrim: 'user', neck: 'user', guard: 'shield2', robe: 'user', helmpaint: 'helm', capetrim: 'user', pelt: 'user', banner: 'gate', armor: 'shield2', kamatrim: 'user', cloak: 'user', world: 'saga', tally: 'list' };
const CAPE = { cape: 'full', jetpack: 'none', pelt: 'none', banner: 'none' }, KAMA = { kama: 'long' }, BACK = Math.PI;
export const VIEWS = {
  jedi: {
    saber: { tall: 0.78, along: 0.16, lit: 1 },
    'saber:aurora': { tall: 1.5, along: 0.5, lit: 1 },   // (its colours change up the blade)
    hilt: { tall: 0.5, along: -0.06 },
    emitter: { tall: 0.28, along: 0.1 },
    pommel: { tall: 0.31, along: -0.27 },
    'pommel:starfall': { tall: 0.42, along: -0.3 },
    robetrim: { on: 'hips', off: [0, -0.52, 0], turn: 0.5, tall: 0.72, with: { robe: 'outer' } },
    neck: { on: 'head', off: [0, 0.02, 0], turn: 0.45, tall: 0.7 },
    guard: { on: 'armL.sh', off: [0.02, -0.04, 0], turn: -0.75, high: 0.12, tall: 0.6 },
    robe: { on: 'chest', off: [0, 0.02, 0], turn: 0.4, tall: 1.7 },
    world: { on: 'chest', off: [0, -0.3, 0], turn: BACK + 0.4, tall: 1.75, with: { robe: 'none' } },   // (its large piece is on his back, and the rest over the hem)
    'world:refuge': { on: 'chest', off: [0, -0.16, 0], turn: 0.42, tall: 1.5 },
    'world:mustafar': { on: 'hips', off: [0, -0.16, 0], turn: 0.42, tall: 1.2, with: { robe: 'none' } },
    'world:exegol': { on: 'hips', off: [0, -0.16, 0], turn: 0.42, tall: 1.2, with: { robe: 'none' } },
    tally: { on: 'hips', off: [0.06, -0.02, 0], turn: -0.5, tall: 0.56 },
    'tally:long': { on: 'hips', off: [0.06, -0.13, 0], turn: -0.5, tall: 0.78 },
    'tally:full': { on: 'hips', off: [0.06, -0.15, 0], turn: -0.5, tall: 0.84 },
  },
  mando: {
    signet: { on: 'armL.sh', off: [0.02, 0.0, 0], turn: -1.15, high: 0.12, tall: 0.42 },
    'signet:jaig': { on: 'head', off: [0, 0.2, 0], turn: -0.35, tall: 0.42 },
    helmod: { on: 'head', off: [0, 0.15, 0], turn: 0.55, tall: 0.78 },
    jetpack: { on: 'back', off: [0, 0, 0], turn: Math.PI + 0.45, tall: 1.18 },
    'jetpack:winged': { on: 'back', off: [0, 0, 0], turn: Math.PI + 0.35, tall: 1.4 },
    vambrace: { on: 'armL.el', off: [0, -0.18, 0], turn: -0.75, tall: 0.44 },
    chest: { on: 'chest', off: [0, 0.16, 0], turn: 0.12, tall: 0.86 },
    blasters: { tall: 0.42, along: 0.06 },
    helmpaint: { on: 'head', off: [0, 0.12, 0], turn: 0.45, high: 0.3, tall: 0.62 },
    capetrim: { on: 'chest', off: [0, -0.3, 0], turn: BACK, tall: 1.3, with: CAPE },
    pelt: { on: 'chest', off: [0, 0.26, 0], turn: 0.35, tall: 0.95, with: { cape: 'none', jetpack: 'none' } },
    'pelt:hunter': { on: 'armR.sh', off: [0.12, 0, 0], turn: 0.7, tall: 0.95, with: { cape: 'none', jetpack: 'none' } },
    banner: { on: 'head', off: [0, 0.2, 0], turn: BACK + 0.3, tall: 1.6 },
    armor: { on: 'chest', off: [0, 0.16, 0], turn: 0.35, tall: 1.3 },
    world: { on: 'chest', off: [0, 0.14, 0], turn: 0.4, tall: 1.35 },
    tally: { on: 'hips', off: [0.06, 0, 0], turn: -0.4, tall: 0.62 },
  },
  trooper: {
    plate: { on: 'chest', off: [0, 0.28, 0], turn: 0.4, tall: 1.3 },
    marking: { on: 'chest', off: [0.13, 0.16, 0], turn: 0.05, tall: 0.46 },   // (on the heart's side of the chest, or round the arm)
    'marking:stripes': { on: 'armL.sh', off: [-0.02, -0.2, 0], turn: -0.7, tall: 0.5 },
    'marking:memorial': { on: 'armL.sh', off: [-0.02, -0.2, 0], turn: -0.7, tall: 0.5 },
    hgear: { on: 'head', off: [0, 0.14, 0], turn: 0.6, tall: 0.62 },
    'hgear:antenna': { on: 'head', off: [0, 0.22, 0], turn: 0.6, tall: 0.8 },
    backpack: { on: 'back', off: [0, 0.02, 0], turn: Math.PI + 0.45, tall: 1.05 },
    stock: { tall: 0.86, along: 0.02 },
    finish: { tall: 0.86, along: 0.36 },
    kamatrim: { on: 'hips', off: [0, -0.36, 0], turn: 1.1, tall: 0.74, with: KAMA },
    world: { on: 'chest', off: [0, 0.14, 0], turn: 0.4, tall: 1.35 },
    tally: { on: 'hips', off: [0.06, -0.02, 0], turn: -0.75, tall: 0.56 },
    'tally:command': { on: 'hips', off: [-0.03, -0.02, 0], turn: 0.45, tall: 0.5 },
    cloak: { on: 'chest', off: [0, 0, 0], turn: BACK - 0.55, tall: 1.4, with: { backpack: 'standard' } },
  },
};
const viewOf = (views, x) => views[x.row + ':' + x.id] || views[x.row];
const LOOKS = { on: 'chest', off: [0, 0.24, 0], turn: 0.4, tall: 1.25 };   // the looks a campaign's end opens: the hero in them, to the belt
// each hero's paper with a soft light behind the part (styles/heroes/tokens.css --hx-paper-solid, --hx-accent)
// (a lit blade gets near black: its colour is light, and any paper behind it would tint it)
const PAPER = { jedi: ['#0e1230', '#3d4f96'], mando: ['#2a2c2f', '#6d6a62'], trooper: ['#101315', '#4b5b60'], blade: ['#05060d', '#0f1226'] };
const papers = {};
export function paperOf(hero){
  if (papers[hero]) return papers[hero];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 58, 0, 64, 64, 88), [edge, mid] = PAPER[hero];
  g.addColorStop(0, mid); g.addColorStop(1, edge);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return papers[hero] = t;
}

// a weapon on its own, laid across the picture corner to corner, its middle (`along` it) at the origin
export function saberAlone(look, v){
  const w = buildSaberModel(look), g = new THREE.Group(), P = w.bladeRoot.userData.pieces;
  const col = look.jedi && look.jedi.saber != null ? look.jedi.saber : (STANCES[G.stance] || {}).blade ?? 0x35c8ff;
  w.glow.material.color.setHex(col); w.light.color.setHex(col); w.light.intensity = v.lit ? 1.2 : 0;
  w.blade.visible = w.glow.visible = !!v.lit;
  w.staff.hilt.visible = false;
  w.group.position.set(0, -v.along, 0); w.group.rotation.set(0, 0, 0); w.bladeRoot.rotation.set(0, 0.5, 0);
  g.add(w.group); g.rotation.set(0.25, 0, -Math.PI / 4);
  return { group: g, pieces: P };
}
const MODEL = { stock: buildRifleModel, finish: buildRifleModel, blasters: buildBlasterModel };
function gunAlone(row, look, v){
  const w = MODEL[row](look), g = new THREE.Group();
  w.group.position.set(0, -0.08, -v.along); w.group.rotation.set(0, 0, 0);
  g.add(w.group); g.rotation.set(0.12, Math.PI / 2 + 0.22, 0.6, 'ZYX');
  return { group: g };
}

// a weapon's row: the saber's four, the rifle's two, the Mando's guns
const SABER = ['saber', 'hilt', 'emitter', 'pommel'];
export const isWeapon = (row) => SABER.includes(row) || !!MODEL[row];
// the ones of a list that go on one figure with its first: rows that never show in each other's pictures. A weapon is a
// picture by itself, and so is a prize that asks for other clothes (`with`)
const SHARE = { jedi: [], mando: ['signet', 'helmod', 'vambrace'], trooper: ['marking', 'backpack'] };
const onHead = (x) => x.row === 'helmod' || (x.row === 'signet' && x.id === 'jaig');
export function together(hero, list, views = VIEWS[hero]){
  const out = [list[0]], ok = (x) => SHARE[hero].includes(x.row) && !viewOf(views, x).with;
  if (ok(list[0])) for (const x of list) if (ok(x) && !out.some(y => y.row === x.row || (onHead(x) && onHead(y)))) out.push(x);
  return out;
}
// the pictures of these prizes ([{ row, id }]) as they'd look on this hero now, and one of the `looks` all worn at once
// → Map('row:id' or 'looks' → image URL). `size`: px, square. `room`: how much wider than the tile's view. `views`: for tools
export function prizeShots(hero, items, looks = [], { size = SIZE, views = VIEWS[hero] || {}, room = 1 } = {}){
  const out = new Map(), worn = wornPicks(loadPicks());
  // (on over what is worn, earned yet or not: the closest prize is shown too)
  const wear = (list, parts) => { const look = heroLook(standPicks({ ...worn, [hero]: { ...worn[hero], ...Object.fromEntries(list.map(x => [x.row, x.id])) } }));
    return parts ? { ...look, [hero]: { ...look[hero], parts: { ...(look[hero] || {}).parts, ...parts } } } : look; };
  const take = (list, opts, cams = list.map(x => viewOf(views, x)), keys = list.map(x => x.row + ':' + x.id)) => {
    const shots = photograph({ hero, paper: paperOf(hero), size, views: room === 1 ? cams : cams.map(v => ({ ...v, tall: v.tall * room })), ...opts });
    keys.forEach((k, i) => { if (!empty(shots[i])) out.set(k, shots[i].toDataURL('image/png')); });
  };
  const seen = items.filter(x => views[x.row]);
  try {
    for (let left = seen; left.length;){
      const now = together(hero, left, views), [x] = now, v = viewOf(views, x);
      left = left.filter(y => !now.includes(y));
      if (isWeapon(x.row)){ const look = wear([x]); take([x], { subject: SABER.includes(x.row) ? saberAlone(look, v) : gunAlone(x.row, look, v), paper: paperOf(v.lit ? 'blade' : hero) }); }
      else take(now, { look: wear(now, v.with) });
    }
    if (looks.length) take([], { look: wear([...looks].reverse()), saber: true }, [LOOKS], ['looks']);   // (two of one row: the first)
  } catch(e){ console.warn('prize pictures:', e); }   // (the tiles keep their icons)
  return out;
}
// nothing came back (a target this machine can't read): every pixel the same
function empty(c){
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  for (let i = 4; i < d.length; i += 4 * 97) if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) return false;
  return true;
}
