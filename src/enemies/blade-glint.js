// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GLINT ON A FOE'S BLADE (data/guard-rings.js GLINT): a small mark that flashes on the weapon itself at the moment
// that matters, so a duel can be read off the blade with nothing else on screen. Each kind has its own shape as well as
// its own colour:
//   heavy   an amber hammer-blow wedge, point down: a heavy cut is coming (it jars a held guard: parry it, step, or cut in first)
//   feint   two pale-blue chevrons pointing at the side the cut now comes in on (send your guard there), and a double tick
//   parry   a white four-pointed star: a thrust or a lunge (parry it or step away, a held block fails)
//   turn    a gold star: of the two on you, this one's turn has come
//   dodge   a red cross: unblockable (dodge it)
// The last two ride on the shared attack tells (fx/tells.js onTell), so every foe with a blade gets them, and a co-op
// guest's puppets do too. Shown for every hero and on every DUEL CUES setting.

import * as THREE from 'three';
import { G, enemies } from '../state.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { localPlayer } from '../player/players.js';
import { onTell } from '../fx/tells.js';
import { sfx } from '../audio/sfx.js';
import { GLINT } from '../data/guard-rings.js';

/* ---------------- the shapes, drawn once ---------------- */
const TEX = {};
function shape(kind){
  if (TEX[kind]) return TEX[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), css = '#' + GLINT.colour[kind].toString(16).padStart(6, '0');
  x.translate(64, 64); x.lineCap = x.lineJoin = 'round';
  const path = () => {
    x.beginPath();
    if (kind === 'dodge'){ x.moveTo(-34, -34); x.lineTo(34, 34); x.moveTo(34, -34); x.lineTo(-34, 34); }
    else if (kind === 'feint') for (const o of [-20, 12]){ x.moveTo(o, -32); x.lineTo(o + 26, 0); x.lineTo(o, 32); }
    else if (kind === 'heavy'){ x.moveTo(-44, -30); x.lineTo(44, -30); x.lineTo(0, 44); x.closePath(); }
    else { for (let i = 0; i < 8; i++){ const r = i % 2 ? 11 : 56, a = i * Math.PI / 4; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }
  };
  // a dark edge first, so it reads on a bright sky or a white blade, then the colour, then a white heart
  const S = kind === 'parry' ? [[14, 'rgba(10,8,14,.75)'], [7, '#ff3a3a']] : [[24, 'rgba(10,8,14,.75)'], [15, css], [5, '#ffffff']];
  for (const [w, col] of S){ path(); x.lineWidth = w; x.strokeStyle = col; x.stroke(); }
  if (kind === 'parry'){ path(); x.fillStyle = css; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return TEX[kind] = t;
}

/* ---------------- on the blade ---------------- */
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// where a glint sits: near the end of the weapon (a staff: whichever end is nearer you). False: no blade in its hands
function onBlade(e, out){
  const u = e.group.userData;
  if (e.disarm) return false;
  if (u.staff){
    u.staff.updateWorldMatrix(true, false);
    u.staff.localToWorld(_a.set(0, -0.9, 0)); u.staff.localToWorld(_b.set(0, 0.9, 0));
    const p = playerPos();
    out.copy(_a.distanceToSquared(p) < _b.distanceToSquared(p) ? _a : _b); return true;
  }
  if (!u.saber || !u.weaponArm) return false;
  u.saber.updateWorldMatrix(true, false);
  u.saber.localToWorld(out.set(0, -0.95, 0));
  return true;
}
const TURN = { R: 0, H: Math.PI / 2, L: Math.PI, Lo: -Math.PI / 2 };   // the chevrons point to the side as you see it
const live = [];
export function bladeGlint(e, kind, line){
  if (!onBlade(e, _a)) return;
  let g = live.find(o => o.e === e) || live.find(o => !o.e);
  if (!g){
    if (live.length >= GLINT.max) g = live.reduce((m, o) => (o.at < m.at ? o : m));
    else {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
      s.renderOrder = 1000; s.raycast = () => {};
      scene.add(s); live.push(g = { s });
    }
  }
  g.e = e; g.kind = kind; g.at = G.gt;
  g.s.material.map = shape(kind); g.s.material.rotation = kind === 'feint' ? TURN[line] ?? 0 : 0; g.s.material.needsUpdate = true;
  g.s.position.copy(_a); g.s.visible = true;
}
// each frame (main.js): they ride the blade, pop in and go
export function updateGlints(){
  for (const g of live){
    if (!g.e) continue;
    const k = (G.gt - g.at) / GLINT.life;
    if (k < 0 || k >= 1 || g.e.dead || !enemies.includes(g.e) || !onBlade(g.e, _a)){ g.e = null; g.s.visible = false; continue; }
    g.s.position.copy(_a);
    g.s.scale.setScalar(GLINT.size * (k < 0.18 ? 0.5 + 0.7 * k / 0.18 : 1.2 - 0.2 * Math.min(1, (k - 0.18) / 0.2)));
    g.s.material.opacity = k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1;
  }
}
export const glintsUp = () => live.filter(g => g.e).map(g => g.kind);   // (tests and tools)

/* ---------------- when ---------------- */
// a shared tell went off at a foe with a blade: it is on the blade too (fx/tells.js; a co-op guest hears the same tell)
onTell((kind, pos) => {
  if (kind !== 'parry' && kind !== 'dodge') return;
  let best = null, bd = GLINT.near * GLINT.near;
  for (const e of enemies){
    if (e.dead || e.converted) continue;
    const dx = e.group.position.x - pos.x, dz = e.group.position.z - pos.z, d = dx * dx + dz * dz;
    if (d < bd){ bd = d; best = e; }
  }
  if (best) bladeGlint(best, kind);
});
/* ITS TURN (enemies/director.js, two against one): the one that was waiting comes in, and its blade flares gold as it does.
   `turn`: it has just been handed the turn (the host's own foe or a guest's puppet: enemies/duel.js) */
export function watchTurn(e, turn){
  const was = e.glintTurn; e.glintTurn = turn;
  if (!turn || was || (e.hero && e.hero !== localPlayer)) return;
  bladeGlint(e, 'turn');
  sfx(420, 0.16, 'sawtooth', 0.035, 760);   // a short rising hum
}
/* a HEAVY cut (data/heavy-stagger.js): as it starts to draw back. `tier`: 0 none (a host's own foe or a guest's puppet: enemies/duel.js) */
export function watchHeavy(e, tier){
  const on = e.state === 'windup' && tier > 0, was = e.glintHeavy; e.glintHeavy = on;
  if (!on || was || (e.hero && e.hero !== localPlayer)) return;
  const p = playerPos(), g = e.group.position;
  if (Math.hypot(p.x - g.x, p.z - g.z) > GLINT.range) return;
  bladeGlint(e, 'heavy');
  sfx(110, 0.3, 'sawtooth', 0.05, 210);   // a low rising growl
}
/* a FEINT: the line of a wind-up switched in the middle of it. Read off the state and the line alone, every frame for a
   host's own duellist and a guest's puppet alike (enemies/duel.js) */
export function watchFeint(e, line){
  const w = e.state === 'windup' ? line : null, was = e.glintLine;
  e.glintLine = w;
  if (!w || !was || w === was || w === 'T' || (e.hero && e.hero !== localPlayer)) return;
  const p = playerPos(), g = e.group.position;
  if (Math.hypot(p.x - g.x, p.z - g.z) > GLINT.range) return;
  bladeGlint(e, 'feint', w);
  sfx(1750, 0.045, 'square', 0.05, 1200); setTimeout(() => sfx(2300, 0.05, 'square', 0.05, 1500), 70);   // the switch: a sharp double tick
}
