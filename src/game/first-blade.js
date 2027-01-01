// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BEFORE THE LIGHTSABER: a Jedi who hasn't built theirs yet goes without one in the first chapters of their own story, so that
// the one they build on the terrace (game/ceremony.js) is the first they own. What is in their hands until then (G.arm, game/wood.js):
//   the bout with Ilsa     practice blades, for everybody in the dojo, a Jedi who has a saber too
//   the trial of skill     Vael's own lightsaber, lent and handed back (game/knighting.js)
//   the other two          nothing: there is no cutting a stone into the air, and you stand under his blade without one
//   the siege, the vault   a vibrosword. It stops a lightsaber and can't send a bolt back, so most of the guns in those fights
//                          come with a blade instead (game/lineups.js)
//   from her last blow on  nothing: it breaks as the Inquisitor goes, and you climb out with your hands
// It is worked out every frame from where the story stands, never kept, so a retry, a reload or a guest who joins has it right. Each
// co-op Jedi goes by their own record, and nobody has any of it outside the Jedi's story. Words that depend on it: { by: 'sword', lent: … }.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { V3, rand } from '../utils.js';
import { storyHero } from '../data/campaign.js';
import { chapterAt } from './campaign.js';
import { missionState } from './mission.js';
import { knightingState } from './knighting.js';
import { saberBuilt } from './keepsakes.js';
import { onSword } from './choices.js';
import { onStory } from './story.js';
import { woodOn } from './wood.js';
import { atEase, wakeBlade, syncHolster } from '../player/holster.js';
import { bladeColor, playerPos, fwd } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { toon } from '../world/ink.js';
import { sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { S as SFX } from '../audio/sfx.js';

const FIRST = ['last-lesson', 'siege', 'archive'];
// a Jedi with no lightsaber of their own yet, in the chapters before they build it
const here = () => G.chapter >= 0 && storyHero() === 'jedi' && !G.training && !G.sandbox && !G.hub ? idOf(G.chapter) : '';
// (a chapter's own words may ask onSword, so while its id is being read the answer is the last one)
const ID = { pos: null, two: null, id: '', busy: false };
function idOf(pos){
  if (ID.busy || ID.pos === pos && ID.two === G.actTwo) return ID.id;
  ID.busy = true; try { ID.id = (chapterAt(pos) || {}).id || ''; ID.pos = pos; ID.two = G.actTwo; } finally { ID.busy = false; } return ID.id;
}
export const waiting = () => G.hero === 'jedi' && !saberBuilt() && FIRST.includes(here());
onSword(() => waiting() ? 'lent' : 'own');

function armNow(){
  if (G.mode !== 'play') return G.mode === 'dead' ? G.arm : '';
  const ch = here(); if (!FIRST.includes(ch)) return '';
  const M = missionState(), i = M && M.on ? M.i : 0;
  if (ch === 'last-lesson' && i < 1) return 'wood';
  if (!waiting()) return '';
  if (ch === 'last-lesson'){ const K = knightingState(); return K.id === 'skill' && K.st !== 'open' && i < 2 ? 'lent' : 'none'; }
  if (ch === 'siege') return 'vibro';
  const o = M && M.def && M.def.objectives; return broke || (o && i > o.findIndex(q => q.kind === 'duel')) ? 'none' : 'vibro';
}

let staged = null; export const stageArm = (a) => { staged = a; };   // (the sims, tools/duel-sim: a fight in the sandbox with one of these in hand, null for none of it)
let broke = false, run = -1, was = '';   // (run: which go at the mission it broke in)
// every frame, every screen (main.js), before the blades are drawn
export function updateFirstBlade(dt){
  if (broke && (here() !== 'archive' || missionState().run !== run)) broke = false;
  const now = staged != null ? staged : armNow(); stepShards(dt);
  if (now !== was){ was = now; G.arm = now; change(now); }
  if (now === 'none' && player.saberHand && G.hero === 'jedi'){ if (!player.holstered){ player.unlit = player.stowed = false; player.reach = null; player.holstered = true; syncHolster(); } player.saberHand.visible = false; }
}
function change(now){
  const B = player.blade; if (G.hero !== 'jedi' || !B || !player.saberHand) return;
  B.glow.material.color.setHex(bladeColor()); B.light.color.setHex(bladeColor());
  if (now === 'none') return;
  player.saberHand.visible = true; atEase();
  if (now === 'lent') wakeBlade();
}

/* ---------- the sword in two ---------- */
const shards = [];
onStory('escape', () => { if (G.arm !== 'vibro' || here() !== 'archive') return; broke = true; run = missionState().run; snap(); });
function snap(){
  const p = playerPos(), f = fwd(), at = V3(p.x + f.x * 0.7, p.y + 1.35, p.z + f.z * 0.7);
  SFX.snapSteel(at); sparks(at, 0xffe2b0, 26, 11, { life: 0.6, size: 0.42, grav: 14 }); floater(p, 'YOUR SWORD IS BROKEN', '#bcd2e6', 'key');
  for (const len of [0.52, 0.4, 0.16]){
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, len, 0.018), toon(0xb4c0cc)); m.castShadow = true; m.position.copy(at); m.rotation.set(rand(0, 6), rand(0, 6), 0); scene.add(m);
    shards.push({ m, v: V3(f.z * rand(-2, 2) - f.x, rand(2.5, 4.5), -f.x * rand(-2, 2) - f.z), w: rand(7, 14), down: false });
  }
}
function stepShards(dt){
  if (!shards.length) return;
  if (!broke){ for (const s of shards){ scene.remove(s.m); s.m.geometry.dispose(); } shards.length = 0; return; }
  for (const s of shards){
    if (s.down) continue; const q = s.m.position; s.v.y -= 15 * dt; q.addScaledVector(s.v, dt); s.m.rotation.x += s.w * dt; s.m.rotation.z += s.w * 0.6 * dt;
    const y = groundAt(q.x, q.z, q.y + 0.5); if (q.y < y + 0.02){ q.y = y + 0.02; s.m.rotation.set(Math.PI / 2, 0, rand(0, 6)); s.down = true; SFX.steelDrop(q.clone()); }
  }
}
export const firstBlade = () => ({ arm: G.arm, broke, shards: shards.length, wood: woodOn() });   // (tests)
