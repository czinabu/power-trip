// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SEEING STONE (data/tython-places.js SEEING_WORDS): F at it and you go down on one knee, whoever is with you sits across from you,
// and a light comes up out of the hill. Somebody answers: a different one for every stretch of your story, once each, so there is a
// reason to climb up again. With nobody left to hear it is only quiet.
//   The last answer is no vision. Somebody who has been alone for eight years is standing at the top of the falls, and you go and walk
//   them home: down the valley behind you, as far back as you let them be, to the foot of the stair. They stay (deeds.survivor), and
//   there is a tree for them in the grove.
// Yours alone, in a party too. It lets go of you if anything comes at you.
import { G, player } from '../state.js';
import { SEEING_WORDS as W, HER } from '../data/tython-places.js';
import { SEEING, landY } from '../data/zone-tython.js';
import { HENGE } from '../world/zones/tython-kit.js';
import { seeingLight, spirit } from '../world/zones/tython-places-look.js';
import { groundAt } from '../world/collision.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { holdHero, freeHero } from './held.js';
import { makeFigure, dropFigure, stepFigure } from './cast.js';
import { commsLine, lineToCome, comms, clearComms } from './story.js';
import { saberIsDual } from '../player/model/weapons.js';
import { EXTRAS } from './zone-quests.js';
import { showBanner } from '../ui/banners.js';
import { motes } from '../fx/ink.js';
import { S, sfx } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { K, here, memo, note, deed, off, person, gone, stands, strolls, says, talk, holds, beside, herName } from './valley-kit.js';

const E = {}, TAG = 'seeing', BIG = 1.7;   // (BIG: how much larger than life whoever answers stands)
let grow = () => {};
const [SX, SZ] = SEEING, SY = () => landY(SX, SZ), ME = [SX - 1.7, SZ + 5.1], YOU = [SX + 2.2, SZ + 4.9];   // the stone · where you kneel, and where whoever is with you does
const heard = (T) => !!(memo().heard || {})[T.id];
// what there is to hear, in the story's order: the next one nobody has heard yet
const list = () => (W[G.hero] || []).map(T => { if (!holds(T.when)) return null; const b = T.by ? T.by.find(o => holds(o.when)) : T; return b ? { ...b, id: T.id, home: T.home } : null; }).filter(Boolean);
const next = () => list().find(T => !heard(T)) || null;

export function startSeeing(g){
  grow = g; stop(true); Object.assign(E, { sit: null, light: seeingLight(HENGE.map(([x, z, y, h]) => { const k = 1 - 2.6 / Math.hypot(x, z); return [x * k, y + h * 0.93 - SY(), z * k]; })), glow: 0, guest: null, home: null, walk: null, quiet: 0 });
  E.light.position.set(SX, SY(), SZ); K.root.add(E.light);
  const S4 = last(); if (S4 && heard(S4)){ if (deed('survivor')) settle(S4); else meet(S4); }   // (heard, and never fetched: still up there)
}
const last = () => (W[G.hero] || []).find(T => T.home) || null;

/* ---------------- sitting with it ---------------- */
function lens(camera, dt){
  const s = E.sit; if (!s) return; const u = Math.min(1, s.t / 7), k = u * u * (3 - 2 * u), y = SY(), talkT = s.fig ? Math.min(1, Math.max(0, (s.t - 4) / 5)) : 0, q = talkT * talkT * (3 - 2 * talkT);
  // from behind the two of you, so that the light goes up out of the picture; then in and round, until you see who is in it
  const a = 0.05 - 0.2 * q + Math.sin(s.t * 0.12) * 0.03, d = 16.5 - 5 * k, x = SX + Math.sin(a) * d, z = SZ + Math.cos(a) * d; camera.position.set(x, Math.max(groundAt(x, z, 30) + 0.9, y + 2.5 + 0.3 * k), z);
  camera.lookAt(SX + 0.5 - 0.5 * q, y + 4.4 - 2.1 * q, SZ); if (Math.abs(camera.fov - 50) > 0.1){ camera.fov = 50; camera.updateProjectionMatrix(); }
}
function sit(){
  const T = next(), y = groundAt(ME[0], ME[1], SY() + 2), p = playerPos(), a = beside();
  p.set(ME[0], y, ME[1]); player.vel.set(0, 0, 0); player.faceYaw = G.yaw = Math.PI; G.pitch = 0;
  E.sit = { T, t: 0, i: 0, a, hand: a && a.hand, hp: Math.min(player.hp, maxHp()), fig: null }; holdHero(lens, { ride: true, ease: true, end: () => stop(true) }); player.kneel = { look: V3(SX, y + 2.4, SZ) };
  if (a){ a.group.position.set(YOU[0], groundAt(YOU[0], YOU[1], SY() + 2), YOU[1]); a.hand = () => ({ face: Math.atan2(SX - YOU[0], SZ - YOU[1]), still: true }); const st = a.hb && a.hb.S && a.hb.S.state; if (st){ E.sit.st = st; st.kneel = {}; st.easy = true; } }
  sfx(110, 3, 'sine', 0.07, 220); if (T && !(memo().heard) && a) talk([[HER, W.first[HER]], ['YOU', W.first.YOU]]);
}
function appear(T){
  const y = SY() + 0.95, at = [SX, SZ], F = Array.isArray(T.fig) ? person(T.fig[0], T.fig[1], ...at, 0) : makeFigure(T.fig, ...at, 0, { scene: true, empty: true }); if (!F) return null;
  F.g.position.y = y; F.g.scale.multiplyScalar(BIG); const L = spirit(F.g); L.set(0); return { F, L, cast: !Array.isArray(T.fig), k: 0 };
}
function stop(quick){
  const s = E.sit; if (!s) return; E.sit = null; player.kneel = null; freeHero(); G.yaw = player.faceYaw = Math.PI;
  if (s.st){ s.st.kneel = null; s.st.easy = false; } if (s.a){ s.a.hand = s.hand || null; sheathe(s.a, false); } if (s.fig) vanish(s.fig); if (quick) clearComms();
}
// (nobody sits down at a stone with a lit blade in their hand)
function sheathe(a, on){ const P = a && a.hb && a.hb.S && a.hb.S.state; if (!P || !P.saberHand) return; P.saberHand.visible = !on; if (P.offSaber) P.offSaber.node.visible = !on && saberIsDual(P); }
function vanish(f){ if (f.cast) dropFigure(f.F); else gone(f); }
function sitting(dt){
  const s = E.sit; if (!s) return; s.t += dt; const T = s.T; sheathe(s.a, true);
  if (player.hp < s.hp - 1 || player.downed || player.hp <= 0) return stop(true);   // (something has come up the hill)
  s.hp = Math.min(player.hp, maxHp()); E.glow = Math.min(1, E.glow + dt / 3.4);
  if (s.fig){ const f = s.fig; f.k = Math.max(0, Math.min(1, f.k + (s.bye ? -dt / 1.4 : dt / 2))); f.L.set(f.k * 0.94); const l = commsLine(); f.F.talk = !!l && l.who === T.who; f.F.g.position.y = SY() + 0.95; if (f.F.kind === 'hero' || f.F.kind === 'foe') stepFigure(f.F, dt); f.F.g.position.set(SX, SY() + 0.95 + Math.sin(s.t * 0.8) * 0.05, SZ); }
  if (!T){ if (s.t > W.sit && !s.said){ s.said = s.t; const Q = W.quiet; talk([['YOU', Q[E.quiet++ % Q.length]]]); } if (s.said && s.t > s.said + 4.5) stop(); return; }
  if (!s.fig && s.t > W.sit && !commsLine()){ s.fig = appear(T) || { none: true }; if (s.fig.none) s.fig = null; s.from = s.t; comms(T.lines.map(say => ({ who: T.who, say })), { remote: true, tag: TAG }); s.spoke = true; motes(V3(SX, SY() + 2, SZ), 0x9fe4ff, 30, 2); sfx(330, 1.6, 'sine', 0.05, 660); }
  if (s.spoke && s.t > s.from + 3 && !commsLine() && !lineToCome(TAG) && !s.bye){ s.bye = s.t; memo().heard ||= {}; note('heard', T.id); }
  if (s.bye && s.t > s.bye + 1.6){ stop(); talk(beside() ? T.after : [['YOU', T.alone]]); if (T.home) meet(T); }
}

/* ---------------- the one who answers for real ---------------- */
const P = () => W.walk;
function meet(T){ const [x, z] = P().from; E.guest = { T, x, z, kind: T.fig[0], seed: T.fig[1], face: 0.4, trail: [], said: 0, far: 0 }; }
function settle(T){ const [x, z] = P().to; E.home = { T, x: x + 6.4, z: z + 3.4, kind: T.fig[0], seed: T.fig[1], face: 2.6 }; }
function walk(me, dt){
  const p = E.guest; if (!p) return; const d = off(p, me), [hx, hz] = P().to;
  if (!p.on){ stands(p, me, dt); return; }
  // behind you, on the ground you walked: never through a rock you went round
  const tr = p.trail, l = tr[tr.length - 1]; if (!l || Math.hypot(l[0] - me.x, l[1] - me.z) > 1.6) tr.push([me.x, me.z]); if (tr.length > 400) tr.splice(0, tr.length - 400);
  stands(p, me, 0); let go = null; while (tr.length && Math.hypot(tr[0][0] - p.x, tr[0][1] - p.z) < 0.5) tr.shift(); if (d > 3.2 && tr.length) go = tr[0];
  if (go) strolls(p, go[0], go[1], dt, Math.min(8, d < 7 ? 2.6 : 2.6 + (d - 7) * 0.45)); else if (p.F){ p.F.walking = false; p.F.look = { x: me.x, z: me.z }; } if (p.F && dt > 0) stepFigure(p.F, dt);
  p.wait = d > 34; const all = Math.hypot(P().from[0] - hx, P().from[1] - hz), k = 1 - Math.hypot(p.x - hx, p.z - hz) / all, L = P().says[p.said]; if (L && k > L[0] && !commsLine()){ p.said++; p.talkT = 4; comms({ who: p.T.who, say: L[1] }, { remote: true }); }
  if (Math.hypot(p.x - hx, p.z - hz) < 7){
    note('deeds', 'survivor'); E.guest = null; E.home = { ...p, x: p.x, z: p.z, on: false, T: p.T }; says(E.home, p.T.who, P().end); showBanner(P().done[0], P().done[1], 4.6, { kicker: p.T.who }); S.reward && S.reward(1); motes(V3(p.x, 1.6, p.z), 0xffd890, 26, 1.8); grow('survivor');
  }
}

EXTRAS.push({
  pick(){
    if (!here() || E.sit || !E.light) return null; const me = playerPos(), p = E.guest, h = E.home;
    if (p && !p.on && off(p, me) < 3.4) return { words: 'YOU ARE NOT ALONE', tap: () => { p.on = true; p.trail = [[me.x, me.z]]; says(p, p.T.who, P().met); showBanner('', P().home, 2.6); } };
    if (h && off(h, me) < 2.4) return { words: 'TALK', tap: () => says(h, h.T.who, P().end) };
    if (Math.hypot(me.x - SX, me.z - SZ) < 6.6 && me.y > SY() - 2.5 && !(p && p.on)) return { words: next() ? 'REACH OUT' : 'SIT A WHILE', tap: sit };
    return null;
  },
  marks: () => !here() || !E.light ? [] : [...(E.guest ? [E.guest.on ? E.guest.wait ? { x: E.guest.x, z: E.guest.z, kind: 'obj', label: P().wait } : { x: P().to[0], z: P().to[1], kind: 'obj' } : { x: E.guest.x, z: E.guest.z, kind: 'obj' }] : []), ...(next() ? [{ x: SX, z: SZ, kind: 'spot', label: W.kicker }] : [])],
});
export function updateSeeing(me, dt){
  if (!E.light) return;
  if (dt > 0){ sitting(dt); if (!E.sit) E.glow = Math.max(0, E.glow - dt / 2.5); E.light.userData.set(E.glow, K.t); walk(me, dt); if (E.home) stands(E.home, me, dt); }
}
export const seeingNow = () => ({ sit: E.sit ? { id: E.sit.T && E.sit.T.id, t: E.sit.t, fig: !!E.sit.fig } : null, next: (next() || {}).id || null, guest: E.guest ? { x: E.guest.x, z: E.guest.z, on: !!E.guest.on } : null, home: !!E.home, glow: E.glow });   // (tests)
