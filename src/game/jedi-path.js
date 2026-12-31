// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S PATH, kept (the words, numbers and rules: data/jedi-paths.js). Guardian, Consular or Sentinel follows from how
// the Jedi fights, and it lives on their profile, so it is the same in every mode of a save file.
//   · pathDeed(kind): something worth a path happened. Real fights only.
//   · pathOf(): the path held (or null) and how deep. pathShares(): how the three stand, for the drawing.
//   · the perks, each a small function asked where it counts. All of them are nothing for the gunners and in a duel
//     between players, and all of them work in training and the sandbox.
// What shows it (the note, the thread on the robes, the cast's lines) is game/jedi-path-show.js.

import { G, player, isGunner, asSix } from '../state.js';
import { CFG } from '../data/config.js';
import { clamp } from '../utils.js';
import { maxHp, maxStam } from '../player/helpers.js';
import { PATH, PATH_IDS, DEEDS, PERK, WEAVE, PATH_TALK } from '../data/jedi-paths.js';
import { profileOf, saveProfile } from './profile.js';
import { runEarns } from './run-state.js';

const NONE = { id: null, deep: false };
const rec = () => { const p = profileOf('jedi'); return p.path ||= { w: {}, at: null, deep: 0 }; };
const sum = (w) => PATH_IDS.reduce((n, id) => n + (w[id] || 0), 0);

// the path this file's Jedi walks: { id, deep }
export function pathOf(){ if (asSix()) return NONE; const r = rec(); return r.at ? { id: r.at, deep: !!r.deep } : NONE; }
// each path's share of what is remembered (0..1), and how full that memory is
export function pathShares(){
  const { w } = rec(), all = sum(w), out = { all, full: Math.min(1, all / PATH.start) };
  for (const id of PATH_IDS) out[id] = all ? (w[id] || 0) / all : 0;
  return out;
}

/* ---------------- moving it ---------------- */
let hook = null, dirty = false, savedAt = 0;
const last = {};   // deed → when it last counted (G.gt)
export const onPath = (fn) => { hook = fn; };   // (path id, deep, the path before)
const real = () => G.mode === 'play' && G.hero === 'jedi' && !asSix() && !G.training && !G.sandbox && !G.hub && !G.duel && runEarns();

// where a record stands now: the pure rule, so it can be tested by itself
export function settlePath(r){
  const all = sum(r.w), share = (id) => all ? (r.w[id] || 0) / all : 0;
  if (all < PATH.start) return r;
  const [a, b] = [...PATH_IDS].sort((x, y) => share(y) - share(x));
  if (!r.at){ if (share(a) >= PATH.first && share(a) - share(b) >= PATH.lead) r.at = a; }
  else if (a !== r.at && share(a) - share(r.at) >= PATH.turn){ r.at = a; r.deep = 0; }
  if (r.at) r.deep = all >= PATH.deepAt && share(r.at) >= (r.deep ? PATH.shallow : PATH.deep) ? 1 : 0;
  return r;
}
export function addToPath(r, path, n){
  r.w[path] = (r.w[path] || 0) + n;
  const all = sum(r.w);
  if (all > PATH.keep) for (const id of PATH_IDS) r.w[id] = Math.round((r.w[id] || 0) * PATH.keep / all * 100) / 100;
  return settlePath(r);
}
export function pathDeed(kind){
  const D = DEEDS[kind];
  if (!D || !real()) return;
  const since = G.gt - (last[kind] ?? -1e9);
  if (D.gap && since >= 0 && since < D.gap) return;   // (a new run's clock starts over)
  last[kind] = G.gt;
  const r = rec(), was = r.at, deep = r.deep;
  addToPath(r, D.path, D.n);
  dirty = true;
  if (r.at !== was || r.deep !== deep){ flushPath(); if (hook) hook(r.at, !!r.deep, was); }
  else if (Math.abs(G.gt - savedAt) > 5) flushPath();
}
// written down every few seconds of a fight, not at every cut
export function flushPath(){ if (dirty){ dirty = false; savedAt = G.gt; saveProfile(); } }
if (typeof addEventListener === 'function') addEventListener('pagehide', flushPath);

// a moment of the fight, as form mastery hears of it (game/upgrades.js trainForm): hit | kill | parries | blocks | deflects | cast
const behind = (e) => {
  const p = player.group.position, g = e.group, dx = p.x - g.position.x, dz = p.z - g.position.z, d = Math.hypot(dx, dz) || 1;
  return (Math.sin(g.rotation.y) * dx + Math.cos(g.rotation.y) * dz) / d < -0.35;
};
export function pathFight(kind, ctx = {}){
  if (kind === 'parries') return pathDeed('parry');
  if (kind === 'blocks' || kind === 'deflects') return pathDeed('turned');
  if (kind === 'cast') return pathDeed(ctx.id === 'mend' || ctx.id === 'barrier' ? 'care' : ctx.id === 'throw' || ctx.id === 'jslam' ? 'woven' : 'cast');   // (a thrown blade and a dive are both at once)
  if (kind !== 'hit' && kind !== 'kill') return;
  pathDeed('cut');
  if (woven()) pathDeed('woven');
  if (ctx.air || ctx.behind) pathDeed('unseen');
}
export const fromBehind = (e) => !!(e && e.group) && behind(e);

/* ---------------- the perks ---------------- */
const holds = (id, deep = false) => { if (isGunner() || G.duel) return false; const p = pathOf(); return p.id === id && (!deep || p.deep); };

// GUARDIAN: a parry steadies the breath
export function pathParry(){ if (holds('guardian')) player.stam = Math.min(maxStam(), player.stam + PERK.guardian.parryStam); }
// ...and deep in it, friends standing near take less: your squad, and in co-op each other (jedi-path-show.js keeps the list of
// partners who are deep Guardians)
let guards = [];
export const setGuards = (list) => { guards = list; };
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < PERK.guardian.reach;
export function guardedMul(at, self = false){
  if (G.duel) return 1;
  if (!self && !player.downed && holds('guardian', true) && near(player.group.position, at)) return PERK.guardian.friends;
  for (const g of guards) if (near(g, at)) return PERK.guardian.friends;
  return 1;
}
// CONSULAR: every power asks a little less (the cost floor still holds: data/force-level.js floorCost)
export const pathCost = () => holds('consular') ? PERK.consular.cost : 1;
// ...and a foe spared gives something back
export function pathSpare(){
  pathDeed('spared');
  if (!holds('consular', true)) return;
  player.force = clamp(player.force + PERK.consular.spareForce, 0, CFG.player.maxForce);
  player.hp = clamp(player.hp + PERK.consular.spareHeal, 0, maxHp());
}
// SENTINEL: the cut on the heels of a power. One swing spends it, however many it meets
let castAt = -1e9;
const woven = () => { const t = G.gt - castAt; return t >= 0 && t < WEAVE; };
export const pathCast = () => { castAt = G.gt; };
export const pathCut = (sw) => holds('sentinel') && ((sw && sw.pathCut) || woven()) ? PERK.sentinel.cut : 1;
export function spendCut(sw){ if (sw && !sw.pathCut && woven()){ sw.pathCut = true; castAt = -1e9; } }
export function pathSlip(){
  pathDeed('slip');
  if (holds('sentinel', true)) player.force = clamp(player.force + PERK.sentinel.slipForce, 0, CFG.player.maxForce);
}

/* ---------------- the cast ---------------- */
export function pathLines(name){
  const by = G.hero === 'jedi' && PATH_TALK[name], p = by && pathOf();
  return (p && p.id && by[p.id]) || [];
}
