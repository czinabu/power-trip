// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS DOORSTEP (the trial of the Wall, and the Mando's challenge): he has held one door for twenty years, and he won't
// leave it to chase you. It's drawn on the floor under him. On it he gives half of what you hit him with and gets his
// guard back, so there are two ways through: draw him off it (he comes for you when you're close) and beat him in the
// open, or take it from him. Drive him out and stand in it yourself and the door becomes yours a third at a time; each
// third costs him, and leaves him open. He can still fight you on it, but it's slower going with his blade in the doorway.
//   r: the doorway (m) · need: seconds each third takes held alone · shared: the pace with him in it too · parts: how many ·
//   cost: the share of his health each costs him · open: seconds open as one is taken · ward: × the damage he takes on it ·
//   leash: how near you have to be to bring him off it (hurt him from further off and he comes anyway, for `angry` s) · guard: posture he gets back a second there · name, kicker, line:
//   the banner · mine, ours, his: the HUD's words · took: said as each part is taken
import * as THREE from 'three';
import { TW, prop, line, words, ringMesh, discMesh, heroes } from './kit.js';
import { openFoe } from './foehand.js';
import { G } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { damageEnemy } from '../../enemies/damage.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing } from '../../fx/ink.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const GOLD = 0xffd27a, r2 = (n) => Math.round(n * 100) / 100;
export default {
  begin(tw, ctx){
    const at = (ctx.o && ctx.o.at) || [0, 0];
    TW.s = { x: at[0], z: at[1], who: 0, m: 0, part: 0, said: false, ring: null, fill: null, pips: [], t: 0 };
  },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe(), r = tw.r ?? 3.5, parts = tw.parts ?? 3, col = tw.col ?? 0x6ab0ff;
    if (!S.ring){
      S.ring = prop(ringMesh(col, 0.07, 0.9)); S.fill = prop(discMesh(GOLD, 0.3));
      for (let i = 0; i < parts; i++){ const m = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }))), a = (i - (parts - 1) / 2) * 0.42; m.position.set(S.x + Math.sin(a) * (r + 0.35), 0.25, S.z + Math.cos(a) * (r + 0.35)); S.pips.push(m); }
    }
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, r, parts, dt);
    const live = !!e && !e.dead && S.part < parts;
    S.ring.visible = S.fill.visible = live; for (const m of S.pips) m.visible = !!e;
    if (!live) return;
    const mine = S.who === 1, both = S.who === 2, pulse = 0.5 + 0.5 * Math.sin(S.t * (both ? 9 : 4));
    S.ring.position.set(S.x, 0.11, S.z); S.ring.scale.setScalar(r); S.ring.material.color.setHex(mine ? GOLD : both ? 0xff9a4a : col); S.ring.material.opacity = 0.55 + 0.4 * pulse;
    S.fill.position.set(S.x, 0.09, S.z); S.fill.scale.setScalar(Math.max(0.01, r * Math.sqrt(clamp(S.m, 0, 1))));
    S.pips.forEach((m, i) => m.material.color.setHex(i < S.part ? GOLD : col));
  },
  target(){ const S = TW.s; return S.who === 3 || S.who === 0 ? null : null; },
  status(tw){
    const S = TW.s, n = tw.parts ?? 3; if (S.part >= n) return null;
    const w = tw.words || {}, say = S.who === 1 ? words(w.mine, 'HOLD THE DOOR') : S.who === 2 ? words(w.both, 'DRIVE HIM OFF HIS DOOR') : words(w.his, 'TAKE HIS DOOR');
    return say + ' · ' + S.part + ' / ' + n;
  },
  snap(){ const S = TW.s; return [S.who, r2(S.m), S.part]; },
  sync(tw, w){ const S = TW.s; if (w[2] > S.part) taken(tw, S); S.who = w[0]; S.m = w[1]; S.part = w[2]; },
  done(){ loose(TW.s.foe); },
  end(){ loose(TW.s.foe); },
};
function loose(e){ if (e){ e.ward = null; e.aiHold = false; } }
function taken(tw, S){
  const r = tw.r ?? 3.5;
  groundRing(V3(S.x, 0, S.z), GOLD, r * 1.6, 0.7, 1); groundRing(V3(S.x, 0, S.z), 0xffffff, r, 0.4, 0.8);
  for (let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; burst(V3(S.x + Math.sin(a) * r, 0.2, S.z + Math.cos(a) * r), GOLD, 1, 1.5, 5, 0.8); }
  sfx(196, 1.1, 'triangle', 0.12, 196); sfx(294, 0.9, 'triangle', 0.08, 294); SFX.reward(1);
}
function run(tw, S, e, r, parts, dt){
  if (!e || e.dead){ if (S.foe) loose(S.foe); return; }
  if (!S.foe){
    S.foe = e; S.pos = V3(S.x, 0, S.z);
    showBanner(words(tw.name, 'HIS DOORSTEP'), line(tw), 4.4, { kicker: words(tw.kicker, 'TRIAL') });
  }
  if (S.part >= parts){ loose(e); return; }
  // he stands on it and waits, until you're close or you've hurt him from out of reach: then he comes off it after you
  const near = heroes().some(h => Math.hypot(h.pos.x - S.x, h.pos.z - S.z) < (tw.leash ?? 6));
  if (S.hp != null && e.hp < S.hp - 1 && !near) S.angry = G.gt + (tw.angry ?? 5);
  S.hp = e.hp; e.home = S.pos; e.aiHold = !near && !(S.angry > G.gt);
  const p = e.group.position, his = Math.hypot(p.x - S.x, p.z - S.z) < r && p.y < 2.5, ours = heroes().some(h => Math.hypot(h.pos.x - S.x, h.pos.z - S.z) < r && h.pos.y < 2.5);
  S.who = ours ? (his ? 2 : 1) : his ? 3 : 0;
  // his own ground: he takes less on it, and steadies
  const home = S.who === 3;
  if (e.state !== 'stagger'){ e.ward = home ? (tw.ward ?? 0.5) : null; if (home && e.posture > 0) e.posture = Math.max(0, e.posture - (tw.guard ?? 16) * dt); } else e.ward = null;
  const need = tw.need ?? 5;
  if (G.gt < (S.rest || 0)) return;   // (while he reels, the door can wait: he's open)
  if (S.who === 1) S.m += dt / need;
  else if (S.who === 2) S.m += dt / need * (tw.shared ?? 0.4);
  else S.m = Math.max(0, S.m - dt / need * 0.3);
  if ((S.tick = (S.tick || 0) - dt) <= 0 && S.who === 1){ S.tick = 0.5; sfx(330 + S.m * 240, 0.08, 'sine', 0.05, 330 + S.m * 240); }
  if (S.m < 1) return;
  // a third of it is yours: it costs him, and it shows
  S.m = 0; S.part++; S.rest = G.gt + (tw.open ?? 2.6); taken(tw, S);
  const dx = p.x - S.x, dz = p.z - S.z, l = Math.hypot(dx, dz) || 1;
  e.ward = null;
  damageEnemy(e, e.maxHp * (tw.cost ?? 0.18), V3(dx / l, 0, dz / l), 0, false, true);
  if (e.dead) return;
  openFoe(e, tw.open ?? 2.6, words(tw.took, 'HE GIVES GROUND'));
  e.skid = { x: dx / l * 6, z: dz / l * 6 };
  if (S.part >= parts){ showBanner(words(tw.wonName, 'THE DOOR IS YOURS'), words(tw.won, 'Twenty years, and he has never had to take it back.'), 2.8); loose(e); }
}
