// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HOLLOW CHOIR SINGS (data/ways.js choir). One song at a time at each hero:
     the SINGER stands back with its arms raised. A thread of light runs from it to each of the ones round it: they are HELD,
     take half of every blow, and don't fall. One that is beaten hangs LIMP in the light, and gets up if the song goes on
     long enough. Hurt the singer, or move it, and the song BREAKS: the limp ones drop dead and the rest reel. A hero who
     runs through a thread CUTS it. A song that is left alone runs out of breath.
   Their officer falls: nobody runs, another voice takes it up.
   Their biggest, a brute or a shield trooper, stand between the singer and the hero while it sings (front.js).
   Modes: v in front · s singing · h held (a: the singer) · l limp (a: the singer) · c cut out of it · b reeling, the song broken ·
   q silenced · o out of breath */

import { G, enemies, player } from '../../state.js';
import { V3 } from '../../utils.js';
import { players, huntable } from '../../player/players.js';
import { WAYS } from '../../data/ways.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, sparks, motes } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { duelOf } from '../bubble.js';
import { paceOf } from '../../game/twists/kit.js';
import { at, span, flat, lost, able, aside, ours, mode, take, release, open, leaveOpen, fell, posture, face, teach } from './kit.js';
import { ringMark, threadMark, discMark } from './marks.js';
import { pickFront, putFront, letFront, beaten, keepFront, enterFront, poseFront } from './front.js';

const P = WAYS.choir, C = P.song;
const sings = (e) => !e.t.heavy && !e.t.shield && !e.t.fly && !e.t.sniper;   // who has the breath for it (a marksman's place is his perch)
const holds = (e) => !e.t.fly;                                               // who can be held by it

function pickSinger(hp, list){
  let best = null, bs = Infinity;
  for (const e of list){
    if (!sings(e) || !able(e, true)) continue;
    const d = flat(e.group.position, hp);
    if (d > C.sight || d < 3) continue;
    let n = 1;
    for (const o of list) if (o !== e && holds(o) && !o.wayBusy && flat(o.group.position, e.group.position) < C.gather) n++;
    if (n < C.min) continue;
    const s = (e.t.officer ? -100 : e.t.ranged ? 0 : 20) - d + aside(e, 6);   // their officer, or a gunner at the back
    if (s < bs){ bs = s; best = e; }
  }
  return best;
}
const spare = (e) => holds(e) && (!e.wayBusy || e.fronts) && (!e.wm || e.fronts) && !e.dmgRule && !e.hpFloor && !(e.unsungT > 0) && e.state !== 'sig';

// what a blow does to one the light has hold of
const heldRule = (e, dmg) => { if (e.wm === 'l'){ hanging(e); return null; } return dmg * C.ward; };
function hold(Z, o){ Z.held.push(o); o.dmgRule = heldRule; o.hpFloor = 1; mode(o, 'h', Z.e.nid); }
function unhold(Z, o){
  const i = Z.held.indexOf(o); if (i >= 0) Z.held.splice(i, 1);
  if (o.dmgRule === heldRule){ o.dmgRule = null; o.hpFloor = 0; }
}
const ROCKS = { stagger: 1, recover: 1, chase: 1 };   // a blow only rocks one that hangs there. Thrown, floored or taken hold of, it is out of the light
function goLimp(o, e){ letFront(o); take(o); o.wayBusy = true; o.limpT = o.sungUp ? 99 : C.rise; mode(o, 'l', e.nid); }
function getUp(o, e){
  o.sungUp = true; o.hp = Math.max(o.hp, Math.round(o.maxHp * C.riseHp));
  release(o); o.state = 'getup'; o.st = 0.5; mode(o, 'h', e.nid);
}
// out of the light, whichever way: `how` is the mode it is left in
function letFall(Z, o, from, secs, how){
  const limp = o.wm === 'l';
  unhold(Z, o);
  if (lost(o)) return;
  if (limp){ mode(o, ''); fell(o, from, 3); return; }
  open(o, secs, true); mode(o, how, 0, secs);
}

function begin(S, e, list){
  take(e);
  S.song = { e, t: 0, asked: 15, next: 0, held: [], hp: e.hp, front: pickFront(list, e.group.position, P.front.reach, P.front.most) };
  mode(e, 's');
  for (const o of S.song.front) putFront(o);
}
function sing(dt, hero, list, S){
  const Z = S.song, e = Z.e, ep = e.group.position;
  if (!ours(e) || Z.hp - e.hp >= e.maxHp * C.breakAt) return broken(S, hero.pos);
  Z.t += dt;
  face(e, hero.pos, dt, 5);
  // the big ones between it and the hero. (One the light holds as well keeps its place until it hangs there)
  Z.front = Z.front.filter(o => o.fronts && !beaten(o) || (letFront(o), false));
  Z.front.forEach((o, i) => keepFront(o, ep, hero.pos, P.front.at * o.group.scale.x, P.front, Z.front.length > 1 ? (i ? 1 : -1) * P.front.apart * o.group.scale.x : 0));
  if (Z.front.length < P.front.most && !Z.put && !Z.asked--){ Z.asked = 15; for (const o of pickFront(list, ep, P.front.reach, P.front.most - Z.front.length)) if (o !== e && !o.wm){ putFront(o); Z.front.push(o); } }
  if (Z.t < C.tell) return;
  Z.put = Z.t > C.tell + 1.5;
  if ((Z.next -= dt) <= 0 && Z.held.length < at(C.most)){
    Z.next = C.thread;
    let near = null, nd = C.reach;
    for (const o of list) if (o !== e && spare(o)){ const q = flat(o.group.position, ep); if (q < nd){ nd = q; near = o; } }
    if (near) hold(Z, near);
  }
  for (const o of Z.held.slice()){
    const p = o.group.position;
    if (lost(o) || o.converted){ unhold(Z, o); if (!lost(o)){ release(o); mode(o, ''); } continue; }
    if (flat(p, ep) > C.snapAt || crossed(ep, p)){ o.unsungT = C.cross.gap; letFall(Z, o, hero.pos, C.cross.reel, 'c'); continue; }
    if (o.wm === 'l'){
      if (ROCKS[o.state]) take(o);
      if (o.state !== 'sig'){ letFall(Z, o, hero.pos, 0, ''); continue; }   // (dragged out of it by the Force)
      o.flipY = Math.min(0.42, (o.flipY || 0) + dt * 0.9) + Math.sin(G.gt * 2.2 + o.nid) * 0.012;
      if ((o.limpT -= dt) <= 0) getUp(o, e);
    } else if (o.hp <= 1.01) goLimp(o, e);
  }
  if (Z.t > C.tell + C.breath){   // out of breath: nothing holds them up any more
    for (const o of Z.held.slice()){ const limp = o.wm === 'l'; if (limp) letFall(Z, o, hero.pos, 0, ''); else { unhold(Z, o); mode(o, ''); } }
    Z.front.forEach(letFront);
    open(e, C.winded); mode(e, 'o', 0, C.winded);
    S.song = null; S.cd = span(C.every);
  }
}
function broken(S, from){
  const Z = S.song, e = Z.e;
  S.song = null; S.cd = S.after ?? span(C.every); S.after = null;
  Z.front.forEach(letFront);
  if (!lost(e)){
    if (e.state === 'sig') open(e, C.silenced, true); else { release(e); leaveOpen(e, C.silenced); }
    mode(e, 'q', 0, C.silenced);
  }
  for (const o of Z.held.slice()) letFall(Z, o, from, C.reel, 'b');
}
// how fast a hero is going of their own accord (one a blow has just sent flying isn't)
const running = (h) => (h.local ? G.gt - (player.lastHurt ?? -9) < 0.5 && player.moveVel : h.knocked) || paceOf(h);
// has a hero just run through the thread between a and b? (in the middle of it: not fighting the one at its end)
function crossed(a, b){
  const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
  if (len < 2.4) return false;
  for (const h of players){
    if (!huntable(h) || h.pos.y - Math.max(a.y, b.y) > 2.6) continue;
    const k = ((h.pos.x - a.x) * dx + (h.pos.z - a.z) * dz) / (len * len);
    if (k * len < 0.9 || (1 - k) * len < 1.1 || Math.hypot(h.pos.x - a.x - dx * k, h.pos.z - a.z - dz * k) > C.cross.r) continue;
    const v = running(h);
    if (Math.hypot(v.x, v.z) > C.cross.speed) return true;
  }
  return false;
}

/* ---------- drawn on every screen ---------- */
const NOTES = [196, 233, 175, 220], LINES = ['STAND. HE IS NOT DONE WITH YOU.', 'RISE. RISE. RISE.', 'NONE OF US FALL TODAY.', 'SING, AND BE HELD.'];
let line = 0, hintAt = -9;
const mouth = (e) => { const p = e.group.position; return V3(p.x, p.y + 1.7 * e.group.scale.y, p.z); };
export function hanging(e){
  if (G.gt - hintAt < 1.6 && G.gt >= hintAt) return;
  hintAt = G.gt;
  const p = e.group.position;
  floater(V3(p.x, p.y + 2.4, p.z), 'SILENCE THE SINGER', P.css, 'key');
}
const chest = V3(0, 0, 0), hands = V3(0, 0, 0);
export const choir = {
  radius: 24,
  fresh: () => ({ cd: C.first, song: null, after: null }),
  update(dt, hero, list, S, may){
    for (const e of list) if (e.unsungT > 0) e.unsungT -= dt;
    if (S.song) return sing(dt, hero, list, S);
    if (!may || duelOf(hero) || list.length < C.min) return;
    if ((S.cd -= dt) > 0) return;
    const e = pickSinger(hero.pos, list);
    if (e) begin(S, e, list); else S.cd = 0.5;
  },
  leader(e, close, all){
    for (const S of all) if (S.song && S.song.e === e) S.after = P.next.singer; else if (!S.song) S.cd = Math.min(S.cd, P.next.officer);
    return true;
  },
  drop(e){ if (e.dmgRule === heldRule){ e.dmgRule = null; e.hpFloor = 0; } },
  enter(e, m, was){
    const p = e.group.position;
    if (m === 'v') enterFront(e, P);
    else if (m === 's'){
      teach('choir');
      bark(e.group, LINES[line++ % LINES.length], { color: P.css });
      groundRing(V3(p.x, p.y + 0.06, p.z), P.col, C.reach, 1.1, 0.7);
      event('gasp', mouth(e), { k: 0.4 }); event('sung', mouth(e), { hz: 98, secs: 1.5, k: 1.2 });
    } else if (m === 'h' && was !== 'l'){ event('mended', p, { k: 0.4 }); motes(V3(p.x, p.y + 1.3, p.z), P.col, 6, 0.6); }
    else if (m === 'h'){ floater(V3(p.x, p.y + 2.3, p.z), 'IT RISES', P.css); burst(V3(p.x, p.y + 1.2, p.z), P.col, 14, 4, 4, 0.8); event('mended', p, { k: 1.4 }); event('brace', p, { k: 0.5 }); }
    else if (m === 'l'){ burst(V3(p.x, p.y + 1.4, p.z), P.col, 10, 3, 3, 0.8); event('near', p, { k: 1.4 }); }
    else if (m === 'c'){ floater(V3(p.x, p.y + 2.3, p.z), 'CUT LOOSE', '#ffe27a'); event('vanish', p, { k: 0.7 }); }
    else if (m === 'q'){
      floater(V3(p.x, p.y + 2.6, p.z), 'SILENCED', '#ffe27a', 'key'); groundRing(V3(p.x, p.y + 0.06, p.z), P.col, C.reach, 0.5, 0.9);
      burst(V3(p.x, p.y + 2, p.z), P.col, 18, 7, 5, 0.9); SFX.reward(1); event('stifle', mouth(e), { hz: 220 });
    } else if (m === 'o'){ floater(V3(p.x, p.y + 2.4, p.z), 'OUT OF BREATH', '#ffe27a'); event('gasp', mouth(e)); }
    if (was === 's') e.group.userData.talk = false;
  },
  pose(e, m, dt, t){
    const u = e.group.userData, p = e.group.position, lit = u.bodyMat && !(e.flash > 0);
    if (m === 'v') poseFront(e, P);
    const S = m === 's', Lm = m === 'l';
    posture(e, { raise: S ? 1 : 0, limp: Lm ? 1 : 0, slack: Lm ? 1 : 0, stoop: m === 'o' ? 0.7 : 0 });
    if (S){
      u.talk = true;
      if (lit){ u.bodyMat.emissive.setHex(P.col); u.bodyMat.emissiveIntensity = 0.35 + 0.2 * Math.sin(t * 4); }
      const n = Math.floor(t / 0.75);
      if (n !== Math.floor((t - dt) / 0.75)){   // the song: a slow line of notes
        event('sung', mouth(e), { hz: NOTES[n % NOTES.length], secs: 0.95, k: 1.2 });
        motes(V3(p.x, p.y + 2.4, p.z), P.col, 3, 0.8);
      }
      if (Math.floor(t / 1.5) !== Math.floor((t - dt) / 1.5)) groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 4.5, 1.2, 0.45);
    } else if ((m === 'h' || Lm) && lit){ u.bodyMat.emissive.setHex(P.col); u.bodyMat.emissiveIntensity = Math.max(u.bodyMat.emissiveIntensity, (Lm ? 0.55 : 0.18) + 0.12 * Math.sin(G.gt * 5 + e.nid)); }
  },
  // the threads: from the singer's raised hands to each one it holds, with a bead of light running down it; and the ring it stands in
  frame(dt){
    for (const e of enemies){
      const on = !e.dead && !e.converted && e.way === 'choir';
      if (on && e.wm === 's'){ const r = 1.25 + 0.12 * Math.sin(G.gt * 5); ringMark(e.group.position, r, P.col); discMark(e.group.position, r * 0.8, P.col, 0.22 + 0.1 * Math.sin(G.gt * 5)); }
      const from = on && (e.wm === 'h' || e.wm === 'l') ? enemies.find(o => o.nid === e.wa && !o.dead) : null;
      let T = e.thread;
      if (!from){ if (T) snap(T); e.thread = null; continue; }
      if (!T) T = e.thread = { k: 0, b: Math.random(), from: V3(0, 0, 0), end: V3(0, 0, 0) };
      const a = from.group.position, b = e.group.position, as = from.group.scale.x, bs = e.group.scale.x, limp = e.wm === 'l';
      hands.set(a.x, a.y + 2.55 * as, a.z); chest.set(b.x, b.y + (limp ? 1.75 : 1.5) * bs, b.z);
      T.k = Math.min(1, T.k + dt * 4);   // it reaches out to them
      T.from.copy(hands); T.end.lerpVectors(hands, chest, T.k);
      const v = 0.8 + 0.2 * Math.sin(G.gt * 9 + e.nid * 1.7);
      threadMark(hands, T.end, limp ? 0.06 : 0.04, limp ? 0xc266ff : 0x9a45ff, v);
      T.b = (T.b + dt * 0.8) % 1;
      if (T.k >= 1){ const at = (k) => V3(0, 0, 0).lerpVectors(T.from, T.end, k); threadMark(at(T.b), at(Math.min(1, T.b + 0.06)), 0.09, 0xf0e0ff, 1); }
    }
  },
};
// a thread that has let go: it breaks up into sparks down its length
function snap(T){ for (let i = 1; i < 5; i++) sparks(V3(0, 0, 0).lerpVectors(T.from, T.end, i / 5), P.col, 2, 3, { life: 0.4, size: 0.4 }); }
