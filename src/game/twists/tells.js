// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK CAN SEE IT COMING (the Mandalorian's story, the duel with VX-7 in the covert's yard: data/missions.js covert). He was
// meant to be on that ship. Worn a third of the way down, VX-7 starts coming straight through you, and up on the blast wall
// somebody with a bucket on his head can see what you can't: it spins before it jumps. THREE KNOCKS, it goes; let it go past
// you, and it can't stop. "NOW!". It is the lesson the last fight of the story is built on. It is also how the droid finds him.
//   from: the share of its health he turns up at · every: s from one to the next · fuse: [first, later] s it winds up for ·
//   len: [least, most] m it goes · w: m across the lane · dmg · open: s it can't stop for · line: { … } the banner's line
// Where he sits and what is said: data/rook-taken.js (seat, tells).
import { TW, prop, line, laneMesh, layLane, meIn, hurtMe, shoveMe, streak, puffAt } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, hop, hopping, nearHero } from './foehand.js';
import { rook, rookAt, rookGo, rookThere, rookWear, rookBang, rookPoint, rookCheer, arrowMark, stepArrow } from '../rook.js';
import { rookShout } from './calls.js';
import { comms } from '../story.js';
import { G } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { navClearance, navLineClear } from '../../enemies/nav.js';
import { diffTellMul } from '../../data/difficulty.js';
import { KNOCK } from '../../data/rook.js';
import { TAKEN } from '../../data/rook-taken.js';
import { showBanner } from '../../ui/banners.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

const BEAT = KNOCK.gap * 4, DASH = 0.34;   // s from his first knock to it going: knock, knock, knock, gone · how long it takes to cross
const r2 = (n) => Math.round(n * 100) / 100, SEAT = TAKEN.seat;
const say = (list) => comms(list.map(l => ({ who: l.who, say: l.say, rival: !!l.rival })), { brisk: true, tag: 'tells' });

export default {
  begin(){ TW.s = { phase: 0, t: 0, n: 0, up: 0, upT: 0, wait: 0, fuse: 0, a: [0, 0, 0, 0], was: 0, k: 0, spin: 0, lane: null, arrow: null, foe: null, me: 0, knocked: false }; },
  update(tw, dt, ctx){
    const S = TW.s, e = ctx.foe && ctx.foe();
    if (TW.fade){ if (S.lane) S.lane.visible = false; if (S.arrow) S.arrow.visible = false; return; }
    S.t += dt;
    if (!ctx.guest) run(tw, S, e, dt, ctx);
    if (!S.lane){ S.lane = prop(laneMesh(0xff5a2a, 0.2)); S.arrow = prop(arrowMark(1.15)); }
    S.lane.visible = S.arrow.visible = false;
    if (!e) return;
    const p = e.group.position, y = e.group.scale.y || 1, st = e.group.userData.staff, [x0, z0, x1, z1] = S.a;
    if (S.phase !== S.was){
      if (S.phase === 1){ rookShout('ready'); sfx(140, S.fuse, 'sawtooth', 0.035, 420); }
      if (S.phase === 2){ const d = V3(x1 - x0, 0.15, z1 - z0).normalize(); SFX.whoosh(p, true); streak(x0, 1.2, z0, d, 0xffb070, 10); puffAt(x0, z0, 0xc09a80, 12); G.shake = Math.max(G.shake, 0.25); }
      if (S.phase === 3){ rookShout('now'); puffAt(x1, z1, 0xc09a80, 14); }
      S.was = S.phase;
    }
    // winding up: its staff goes round until you can't see it, and the way it is going is on the ground
    if (S.phase === 1){
      const k = clamp(S.t / S.fuse, 0, 1); S.spin += dt * (7 + 30 * k); if (st){ st.rotation.z = S.spin; st.rotation.x = 0.12; }
      S.lane.visible = true; layLane(S.lane, x0, z0, x0 + (x1 - x0) * Math.min(1, k * 1.8), z0 + (z1 - z0) * Math.min(1, k * 1.8), tw.w ?? 2.5); S.lane.material.opacity = 0.16 + 0.24 * k * Math.abs(Math.sin(S.t * (6 + 16 * k)));
    }
    // straight through where you were (each screen's own hero, and where the wire says it is)
    if (S.phase === 2){
      const k = clamp(S.t / DASH, 0, 1), x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k; if (st) st.rotation.z = (S.spin += dt * 40);
      streak(x, 1.2, z, V3(x0 - x1, 0, z0 - z1).normalize(), 0xffb070, 2);
      if (S.me !== S.n && meIn(x, z, (tw.w ?? 2.5) * 0.62, 2)){ S.me = S.n; if (hurtMe(tw.dmg ?? 17, x0, z0) !== 'none') shoveMe(9, 0, 0, 4, [(z1 - z0) + (x1 - x0) * 0.7, -(x1 - x0) + (z1 - z0) * 0.7]); }
    }
    const to = S.phase === 3 && !e.dead ? 1 : 0; S.k += (to - S.k) * Math.min(1, dt * (to ? 18 : 12));
    if (S.k > 0.04){ S.arrow.visible = true; stepArrow(S.arrow, p.x, p.y + 2.8 * y, p.z, S.k); }
  },
  target: () => null,
  status(){ const S = TW.s; return S.phase === 3 ? 'NOW! HIT IT!' : S.phase === 1 ? 'THREE KNOCKS · OUT OF ITS WAY' : null; },
  snap(){ const S = TW.s; return [S.phase, r2(S.t), S.n, r2(S.fuse), ...S.a.map(r2)]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[1]) > 0.3) S.t = w[1]; S.phase = w[0]; S.n = w[2]; S.fuse = w[3]; S.a = w.slice(4, 8); },
  done(){ const e = TW.s.foe; if (e){ e.ward = null; if (!TW.guest && ours(e)) giveFoe(e); } rookPoint(null); TW.s.phase = 0; },
  end(){ const e = TW.s.foe; if (e) e.ward = null; },
};

function run(tw, S, e, dt, ctx){
  if (!e || e.dead){ S.phase = 0; return; }
  S.foe = e;
  if (!S.up){
    if (e.hp > e.maxHp * (tw.from ?? 0.72)) return;
    S.up = 1; S.upT = 0;
    if (!rook()) rookAt(SEAT.from[0], SEAT.from[1], SEAT.from[2]); rookWear(true, true);
    rookGo(SEAT.at[0], SEAT.at[1], { yaw: SEAT.at[2], y: SEAT.y, up: SEAT.up, pose: 'sit', pace: 'haul' });
    return;
  }
  if (S.up === 1){   // he gets himself up there, and makes sure you know it
    if (!rookThere() && (S.upT += dt) < 6) return;
    if (!rookThere()) rookAt(SEAT.at[0], SEAT.at[1], SEAT.at[2], { y: SEAT.y, up: SEAT.up, pose: 'sit' });
    S.up = 2; S.wait = 2.6; rookBang('hull'); if (!(ctx.carry && ctx.carry.heard)) say(TAKEN.tells.up);
    return;
  }
  if (S.phase === 0){
    if ((S.wait -= dt) > 0 || !ready(e)) return;
    const p = e.group.position, h = nearHero(e).pos, dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz) || 1, L = tw.len || [7, 12.5];
    if (d > 16){ S.wait = 0.4; return; }
    const to = past(p, dx / d, dz / d, clamp(d + 4.2, L[0], L[1])); if (!to){ S.wait = 0.5; return; }
    S.phase = 1; S.t = 0; S.n++; S.knocked = false; S.a = [p.x, p.z, to[0], to[1]];
    S.fuse = Math.max(BEAT + 0.15, (tw.fuse || [1.95, 1.6])[S.n > 1 ? 1 : 0] * diffTellMul());
    takeFoe(e, { hyper: true, ward: tw.ward ?? 0.35 }); rookPoint(p);
    if (S.n === 1 && !(ctx.carry && ctx.carry.heard)) showBanner('ROOK CAN SEE IT COMING', line(tw), 4.6, { twist: 1, kicker: 'UP ON THE WALL' });
    return;
  }
  if (S.phase === 1){
    if (!ours(e)){ over(tw, S); return; }   // (thrown out of it: it goes nowhere, and nothing opens)
    faceTo(e, S.a[2], S.a[3], dt, 10);
    if (!S.knocked && S.fuse - S.t <= BEAT){ S.knocked = true; rookBang('hull'); }
    if (S.t < S.fuse) return;
    S.phase = 2; S.t = 0; e.group.rotation.y = Math.atan2(S.a[2] - S.a[0], S.a[3] - S.a[1]); hop(e, S.a[2], S.a[3], DASH, 0.5);
    return;
  }
  if (S.phase === 2){
    if (hopping(e, dt)) return;
    S.phase = 3; S.t = 0; openFoe(e, tw.open ?? 2.6, 'IT CAN\'T STOP', '#ffd25a');
    return;
  }
  if (S.t >= (tw.open ?? 2.6) || (S.t > 0.4 && e.state !== 'stagger' && e.state !== 'knockdown' && e.state !== 'stasis')){
    e.openUntil = Math.min(e.openUntil || 0, G.gt); over(tw, S);
    const L = TAKEN.tells.after[S.n - 1]; if (S.n === 1) rookCheer(1.6); if (L && !(ctx.carry && ctx.carry.heard)) say(L); if (S.n >= TAKEN.tells.after.length && ctx.carry) ctx.carry.heard = true;
  }
}
function over(tw, S){ S.phase = 0; S.t = 0; S.wait = tw.every ?? 6; rookPoint(null); }
// how far along that way it can go: past you, and not into a wall
function past(p, ux, uz, len){
  for (let l = len; l >= 4.5; l -= 0.5){ const x = p.x + ux * l, z = p.z + uz * l; if (navClearance(x, z) >= 1 && navLineClear(p.x, p.z, x, z, 0)) return [x, z]; }
  return null;
}
