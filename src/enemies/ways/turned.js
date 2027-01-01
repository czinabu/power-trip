// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE TURNED FIGHT LIKE YOUR SQUAD (data/ways.js turned). Two things, for each hero:
     THE BOUND  one goes down on a knee and pours fire at the hero while up to two others sprint to a new place round them.
                With a shield trooper among them, he runs up behind the shield first and kneels there (front.js): get round it.
                Break the one kneeling and the runners are caught in the open. Left alone, he stands open when it is over
     THE LIFT   one that would have died is on a knee instead, at the end of his strength. The nearest brother runs over,
                kneels by him and gets him up. Any blow finishes the man down; a solid one stops the brother; nobody left on
                their feet, and there is no one to come
   Their officer falls: the nearest trooper takes command (e.wayLead), and the line holds. When he falls too it breaks, as
   anybody's does (enemies/rout.js).
   Modes: v the shield he kneels behind · k covering · m moving · x his cover broken · d down · r running to lift one (a: him) · u kneeling over him (a) */

import { G, enemies } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { WAYS } from '../../data/ways.js';
import { diffTellMul } from '../../data/difficulty.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing, puff } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event } from '../../audio/events.js';
import { duelOf } from '../bubble.js';
import { fireAt } from '../fire.js';
import { tacticsRamp } from '../tactics.js';
import { at, span, flat, wrap, bearing, heroOf, lost, able, aside, going, mode, busy, take, ours, send, release, open, leaveOpen, fell, clearSpot, posture, face, facing, teach } from './kit.js';
import { ringMark, discMark, stripMark } from './marks.js';
import { pickFront, putFront, letFront, openFront, beaten, keepFront, enterFront, poseFront, shielded } from './front.js';

const P = WAYS.turned, B = P.bound, D = P.down;
const gun = (e) => e.t.ranged && !e.t.fly && !e.t.sniper && !e.t.grenade && !e.t.heavy;   // a rifle (or their officer's pistol)
const runs = (e) => !e.t.fly && !e.t.heavy && !e.t.sniper && !e.t.shield && !e.t.officer && !e.wayLead;
const OFF = { spawn: 1, ragdoll: 1, knockdown: 1, getup: 1, grasped: 1, lock: 1, stasis: 1, yield: 1, spared: 1, held: 1, fade: 1 };
const upright = (e) => !e.dead && e.wm !== 'd' && !OFF[e.state];

/* ---------- the bound ---------- */
function pickCover(hp, list){
  let best = null, bs = Infinity;
  for (const e of list){
    if (!gun(e) || !able(e, true)) continue;
    const d = flat(e.group.position, hp);
    if (d < B.gun[0] || d > B.gun[1] || !clearSpot(e.group.position.x, e.group.position.z, hp, 0)) continue;
    const s = Math.abs(d - 12) + aside(e, 6) + (e.t.officer || e.wayLead ? 8 : 0);   // (the one giving the orders, only if there is nobody else)
    if (s < bs){ bs = s; best = e; }
  }
  return best;
}
// where a runner makes for: round the hero from the one covering, on his own side of him, and somewhere new (the furthest there is, if
// he stands about there already)
function placeFor(o, b, s, hp){
  const far = gun(o) ? B.at : B.sword; let best = null, off = -1;
  for (let i = 0; i < 8 && off < B.least; i++){
    const a = b + s * rand(B.turn[0], B.turn[1]) * (i < 5 ? 1 : 0.6), r = rand(far[0], far[1]), p = { x: hp.x + Math.sin(a) * r, z: hp.z + Math.cos(a) * r, s }, d = flat(p, o.group.position);
    if (d > off && clearSpot(p.x, p.z, hp)){ best = p; off = d; }
  }
  return best;
}
function begin(S, e, w = null){ take(e); mode(e, 'k'); S.B = { e, w, t: 0, left: at(B.shots), next: 0, hp: e.hp, go: false }; }
// behind the shield: where he kneels, seen from the hero
const lee = (w, hp) => { const p = w.group.position, d = flat(p, hp) || 1; return { x: p.x + (p.x - hp.x) / d * P.front.at, z: p.z + (p.z - hp.z) / d * P.front.at }; };
// a shield near enough to the one who is to cover, with room behind it, as far off as he may be
function shieldFor(e, hp, list){
  const w = pickFront(list, e.group.position, P.front.reach, 1, shielded)[0];
  if (!w) return null;
  // where the shield stands: as far out as the gun wants to be, on the line to whichever of them has the room
  const d = clamp(flat(w.group.position, hp), B.gun[0] - P.front.at + 1.2, B.gun[1] - P.front.at - 1);
  for (const b of [bearing(w.group.position, hp), bearing(e.group.position, hp)]) for (const o of [0, 0.35, -0.35]){
    const x = Math.sin(b + o), z = Math.cos(b + o);
    if (clearSpot(hp.x + x * d, hp.z + z * d, hp, 0.6) && clearSpot(hp.x + x * (d + P.front.at), hp.z + z * (d + P.front.at), hp, 0.6)) return { w, x: hp.x + x * d, z: hp.z + z * d };
  }
  return null;
}
function behind(dt, hero, S){
  const A = S.A, { e, w } = A, hp = hero.pos;
  A.t += dt;
  if (!going(e)){ S.A = null; S.cd = span(B.every); letFront(w); if (!lost(e) && e.wm === 'm') mode(e, ''); return; }
  const ok = w.fronts && !beaten(w, true), q = lee({ group: { position: A } }, hp);
  if (ok && A.t < P.front.time && (flat(e.group.position, q) > 0.5 || flat(w.group.position, A) > 0.6)){
    send(w, A.x, A.z, { pace: P.front.run, near: 0.35, round: false, face: false });
    send(e, q.x, q.z, { pace: P.front.run, near: 0.35, round: false, face: true }); return;
  }
  S.A = null;
  if (ok && flat(e.group.position, lee(w, hp)) < 1.4) return begin(S, e, w);
  letFront(w); release(e); begin(S, e);   // (no shield to be had: where he is, as they always do)
}
function setOff(S, hero, list){
  const hp = hero.pos, e = S.B.e, b = bearing(e.group.position, hp);
  const C = list.filter(o => o !== e && runs(o) && able(o, true) && flat(o.group.position, hp) < B.reach)
    .map(o => ({ o, side: wrap(bearing(o.group.position, hp) - b), d: flat(o.group.position, e.group.position) + aside(o, 6) })).sort((p, q) => p.d - q.d);
  let taken = 0;
  for (const c of C){
    if (S.M.length >= B.movers) break;
    let s = Math.sign(c.side) || 1;
    if (s === taken) s = -s;   // (one each way)
    const w = placeFor(c.o, b, s, hp);
    if (!w) continue;
    taken = s;
    busy(c.o); mode(c.o, 'm'); send(c.o, w.x, w.z, { pace: B.pace, near: 1, round: true, face: true, turn: w.s });
    S.M.push({ e: c.o, t: 0 });
  }
}
function covering(dt, hero, list, S){
  const C = S.B, e = C.e, w = C.w;
  if (w && w.fronts){ if (beaten(w, true) || flat(w.group.position, hero.pos) < P.front.fight) letFront(w); else { const p = w.group.position; send(w, p.x, p.z, { pace: 0, near: 0.5, round: false, face: false }); } }
  if (!ours(e) || e.wm !== 'k' || C.hp - e.hp >= e.maxHp * B.breakAt){   // he has been got at: his brothers are caught out in the open
    S.B = null; S.cd = span(B.every); openFront(w, B.caught);
    if (!lost(e) && e.wm === 'k'){ if (e.state === 'sig') open(e, B.broken, true); else release(e); mode(e, 'x', 0, B.broken); }   // (not one who is down on a knee for good: see the lift)
    for (const m of S.M) if (!lost(m.e) && m.e.wm === 'm'){ open(m.e, B.caught); mode(m.e, ''); }
    S.M.length = 0;
    return;
  }
  C.t += dt;
  face(e, hero.pos, dt, 7);
  if (C.t < B.tell * diffTellMul()) return;
  if (!C.go){ C.go = true; setOff(S, hero, list); }
  if ((C.next -= dt) > 0) return;
  if (C.left-- > 0){ C.next = B.gap; e.shotAt = G.gt; fireAt(e, hero.pos, B.spread, !!duelOf(hero), B.dmg); return; }
  S.B = null; S.cd = span(B.every); letFront(w);
  open(e, B.open); mode(e, '');
}
function moving(dt, S){
  for (let i = S.M.length - 1; i >= 0; i--){
    const m = S.M[i], e = m.e;
    if (e.wm !== 'm' || lost(e)){ S.M.splice(i, 1); continue; }
    m.t += dt;
    leaveOpen(e, 0.1);   // (caught on the run, a blow lands harder)
    if (going(e) && m.t < B.time && flat(e.group.position, e.waySpot) > e.waySpot.near) continue;
    release(e); mode(e, ''); S.M.splice(i, 1);
  }
}

/* ---------- the lift ---------- */
// one of them is out on a knee: any blow, once he is really down, is the end of him
const downRule = (e, dmg) => {
  if (G.gt < e.downG) return null;
  e.dmgRule = null; e.hpFloor = 0; e.wayLast = true;
  return Math.max(dmg, e.hp + 1);
};
function getDown(e){
  take(e);
  e.hp = 1; e.dmgRule = downRule; e.downT = D.bleed; e.downG = G.gt + D.grace; e.helper = null; e.aloneT = 0;
  mode(e, 'd');
}
function dropHelper(e){ const o = e.helper; e.helper = null; if (o && !lost(o) && (o.wm === 'r' || o.wm === 'u') && o.wa === e.nid){ release(o); mode(o, ''); } }
const close = (o, e) => o !== e && upright(o) && flat(o.group.position, e.group.position) < D.reach;
// all: every one of them on the field, those with their backs to this hero too: any of them will come for him
function downed(dt, hero, list, all){
  for (const e of list){
    if (e.wm !== 'd') continue;
    e.aloneT = all.some(o => close(o, e)) ? 0 : (e.aloneT || 0) + dt;
    if (!ours(e) || e.aloneT > 0.35){ dropHelper(e); fell(e, hero.pos, ours(e) ? 0 : 8); continue; }   // (thrown, dragged off his knee, or nobody is coming)
    let o = e.helper;
    if (o && (lost(o) || (o.wm !== 'r' && o.wm !== 'u') || o.wa !== e.nid)) o = e.helper = null;
    if (!o){
      if ((e.downT -= dt) <= 0){ fell(e, hero.pos, 0); continue; }
      let near = null, nd = D.reach;
      for (const c of all) if (close(c, e) && able(c, true) && !c.t.fly && !c.t.shield){ const d = flat(c.group.position, e.group.position); if (d < nd){ nd = d; near = c; } }
      if (near){ o = e.helper = near; busy(o); mode(o, 'r', e.nid); }
      else continue;
    }
    const ep = e.group.position, op = o.group.position;
    if (o.wm === 'r'){
      if (!going(o)){ dropHelper(e); continue; }
      // to his far side from the hero, so the one down is between them
      const a = bearing(ep, hero.pos);
      send(o, ep.x + Math.sin(a) * 0.95, ep.z + Math.cos(a) * 0.95, { pace: D.pace, near: 0.35, round: false, face: true });
      if (flat(op, ep) < 1.35){ take(o); mode(o, 'u', e.nid); o.liftT = D.kneel; o.liftHp = o.hp; }
    } else {
      if (!ours(o) || o.liftHp - o.hp >= D.stop){ e.helper = null; if (!lost(o)){ if (o.state === 'sig') open(o, D.off, true); else release(o); mode(o, ''); } continue; }
      face(o, ep, dt, 8);
      if ((o.liftT -= dt) > 0) continue;
      e.helper = null; e.dmgRule = null; e.upOnce = true;
      e.hp = Math.max(1, Math.round(e.maxHp * D.hp));
      release(e); e.state = 'getup'; e.st = 0.5; mode(e, '');
      release(o); mode(o, '');
    }
  }
}

/* ---------- drawn on every screen ---------- */
const COVER = ['COVERING!', 'SUPPRESSING! MOVE!', 'ON THEM! GO, GO!'], MOVE = ['MOVING!', 'I\'M UP!', 'ROUND THE SIDE!'], LIFT = ['I\'VE GOT HIM!', 'HOLD ON, BROTHER!', 'COVER ME, MAN DOWN!'];
const line = { k: 0, m: 0, r: 0 };
let movedAt = -9;
const say = (e, k, L) => bark(e.group, L[line[k]++ % L.length], { color: P.css });
export const SWAY = { fall: () => false };   // (on Kesh one who is beaten may be done with it: game/kesh-turn.js)
export const turned = {
  radius: P.command.radius,
  fresh: () => ({ cd: B.first, B: null, M: [], A: null }),
  update(dt, hero, list, S, may, all){
    downed(dt, hero, list, all);
    if (S.M.length) moving(dt, S);
    if (S.A) return behind(dt, hero, S);
    if (S.B) return covering(dt, hero, list, S);
    if (!may || duelOf(hero) || S.M.length || list.length < 2) return;
    if ((S.cd -= dt) > 0) return;
    const e = pickCover(hero.pos, list);
    if (e && list.some(o => o !== e && runs(o) && able(o, true) && flat(o.group.position, hero.pos) < B.reach)){
      const w = shieldFor(e, hero.pos, list);
      if (w){ putFront(w.w); busy(e); mode(e, 'm'); S.A = { e, t: 0, ...w }; } else begin(S, e);
    } else S.cd = 0.5;
  },
  leader(e, near, all){
    if (e.wayLead) return false;
    let next = null, nd = Infinity;
    for (const o of near){ if (!upright(o) || o.t.heavy || o.t.fly) continue; const d = flat(o.group.position, e.group.position) - (o.t.officer ? 99 : 0); if (d < nd){ nd = d; next = o; } }
    if (!next) return false;
    if (!next.t.officer) next.wayLead = true;
    for (const S of all) S.cd = Math.min(S.cd, 1);
    return true;
  },
  // how: { fin a finishing blow · tick a burn · dmg }. Out on a knee instead, if there is a brother left to come for him
  fall(e, how){
    if (e.wm === 'd') return false;
    if (!OFF[e.state] && SWAY.fall(e, how)) return true;
    if (how.fin || how.tick || how.dmg > 900 || e.upOnce || e.t.heavy || e.t.fly || e.t.shield || OFF[e.state] || e.fireT > G.gt) return false;
    let n = 0, up = 0;
    for (const o of enemies) if (o !== e && o.way === 'turned' && !o.dead && !o.converted && !o.net){
      if (o.wm === 'd') n++; else if (upright(o) && !o.named && !o.champion && flat(o.group.position, e.group.position) < D.reach) up++;
    }
    if (!up || n >= D.most || Math.random() > at(D.share) * clamp(D.early + tacticsRamp(), 0, 1)) return false;
    getDown(e);
    return true;
  },
  drop(e){ if (e.wm === 'd') fell(e, heroOf(e).pos, 0); },
  enter(e, m, was){
    const g = e.group, p = g.position;
    if (m === 'v') enterFront(e, P);
    else if (m === 'k'){ teach('turned'); say(e, 'k', COVER); groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 2.4, 0.45, 0.9); event('brace', p, { k: 0.5 }); }
    else if (m === 'm'){ if (G.gt - movedAt > 1 || G.gt < movedAt){ movedAt = G.gt; say(e, 'm', MOVE); } puff(V3(p.x, p.y + 0.15, p.z), 0xc9b79a, 0.6, 0.45, V3(0, 0.8, 0)); }
    else if (m === 'x'){ floater(V3(p.x, p.y + 2.4, p.z), 'COVER BROKEN', '#ffe27a', 'key'); SFX.reward(0); event('brace', p, { k: 0.8 }); }
    else if (m === 'd'){ floater(V3(p.x, p.y + 2.1, p.z), 'DOWN. FINISH HIM', P.css); burst(V3(p.x, p.y + 1.2, p.z), 0xffaa44, 8, 5, 3); event('fallen', p); }
    else if (m === 'r') say(e, 'r', LIFT);
    else if (m === 'u'){ groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 1.8, 0.4, 0.8); event('mended', p); }
    else if (was === 'd' && !e.dead && !e.converted && e.hp > 1){ floater(V3(p.x, p.y + 2.3, p.z), 'BACK ON HIS FEET', P.css); groundRing(V3(p.x, p.y + 0.06, p.z), P.col, 2.6, 0.45, 0.9); event('brace', p); }
  },
  pose(e, m, dt, t){
    const u = e.group.userData, p = e.group.position, lit = u.bodyMat && !(e.flash > 0);
    if (m === 'v') poseFront(e, P);
    const knee = m === 'k' || m === 'd' || m === 'u';
    posture(e, { kneel: knee ? 1 : 0, slack: m === 'd' ? 1 : 0, stoop: m === 'd' ? 0.9 : m === 'u' ? 0.7 : 0 });
    if (!lit || !m) return;
    const glow = m === 'k' ? 0.3 + 0.15 * Math.sin(t * 12) : m === 'm' || m === 'r' ? 0.25 + 0.15 * Math.sin(t * 14) : m === 'd' ? 0.2 + 0.2 * Math.sin(t * 6) : m === 'u' ? 0.3 : 0;
    if (glow > 0){ u.bodyMat.emissive.setHex(m === 'd' ? 0xff3a1a : P.col); u.bodyMat.emissiveIntensity = Math.max(u.bodyMat.emissiveIntensity, glow); }
    if (m === 'm' && Math.floor(t * 7) !== Math.floor((t - dt) * 7)) puff(V3(p.x, p.y + 0.12, p.z), 0xc9b79a, 0.45, 0.4, V3(0, 0.6, 0));
  },
  /* on the floor: a ring in their colour under each of them with a part to play, as your own squad has theirs in blue · the
     line of fire of the one covering, to the hero he has pinned · under the man down one that closes on him as he goes, and
     fills as he is lifted · under the one in command, gold */
  frame(dt){
    for (const e of enemies){
      const m = e.wm, on = !e.dead && !e.converted && e.way === 'turned', p = e.group.position;
      if (!on || m !== 'd') e.downLeft = null;
      if (!on){ e.ledWas = false; continue; }
      if (e.wayLead){
        if (!e.ledWas){ e.ledWas = true; bark(e.group, 'I\'VE GOT COMMAND! STAY WITH ME!', { color: '#ffd24a' }); floater(V3(p.x, p.y + 2.6, p.z), 'HE TAKES COMMAND', '#ffd24a'); groundRing(V3(p.x, p.y + 0.06, p.z), 0xffc040, 5, 0.6, 0.9); SFX.order(V3(p.x, p.y + 1.7, p.z), false); }
        ringMark(p, 1.15 + 0.06 * Math.sin(G.gt * 4), 0xffc040); discMark(p, 0.85, 0xffc040, 0.25);
      } else if (m === 'k' || m === 'm' || m === 'r' || m === 'u') ringMark(p, 0.95, P.col);
      if (m === 'k'){
        const h = facing(e, B.gun[1] + 6);
        if (h){ const d = flat(h.pos, p) || 1, x = (h.pos.x - p.x) / d, z = (h.pos.z - p.z) / d; if (d > 3) stripMark(V3(p.x + x * 1.1, p.y, p.z + z * 1.1), V3(h.pos.x - x * 0.9, p.y, h.pos.z - z * 0.9), 0.16, P.col, 0.5 + 0.25 * Math.sin(G.gt * 18)); }
      }
      if (m !== 'd') continue;
      if (e.downLeft == null){ e.downLeft = D.bleed; e.downUp = 0; }
      const held = enemies.some(o => o.wm === 'u' && o.wa === e.nid && !o.dead);
      if (held) e.downUp = Math.min(1, e.downUp + dt / D.kneel); else { e.downUp = Math.max(0, e.downUp - dt * 2); e.downLeft = Math.max(0, e.downLeft - dt); }
      const r = 0.6 + 1.1 * e.downLeft / D.bleed;
      ringMark(p, r, 0xff4a22); if (e.downUp > 0) discMark(p, r * e.downUp, P.col, 0.6);
    }
  },
};
