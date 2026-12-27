// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CROSSING (the White Field on Hoth, data/missions-hoth.js): a front (game/front.js) with somebody to get over the ground it takes.
// Under each stretch waits a group of wounded. Once the line there has passed their shaft they come up and walk to the ships, one
// group at a time, and the enemy has seen them: a push comes at that stretch while they are out on the snow. Hold it, or leave
// somebody to (your Padawan, your foundling, your second), and they get home. If the line falls back past the shaft they are lost.
// The last charge waits until every group is home or lost, and then until somebody has got up again (rise: true, game/rise.js):
// the enemy throws all it has left at the middle, and the line goes when it sees you on your feet.
//   line: how many lines a stretch takes to clear its shaft · shafts, ships: [[x, z]…] by stretch · time: s to cross · count: in a group
//   chat: { first, home: [[line]…] by how many are home, lost }
import { G, shared } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { TW, ev, defineEvent } from './kit.js';
import { frontSec, frontPush, frontGuard, frontWait, frontReady, frontGo } from '../front.js';
import { riseAt } from '../rise.js';
import { RISE } from '../../data/rise.js';
import { makeFigure, stepFigure, dropFigure } from '../cast.js';
import { makeBeacon, pulseMarker } from '../objectives.js';
import { offerWork, takeCall } from '../handwork.js';
import { inHand } from '../in-hand.js';
import { mate } from '../../allies/company.js';
import { apprenticeName } from '../../allies/apprentice.js';
import { connected } from '../../net/session.js';
import { resetCrossing, noteCrossed } from '../hoth-home.js';
import { comms } from '../story.js';
import { showBanner } from '../../ui/banners.js';
import { S as SFX } from '../../audio/sfx.js';
import { groundAt } from '../../world/collision.js';

const lengthOf = (P) => P.reduce((n, p, i) => i ? n + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
function along(P, d){
  for (let i = 1; i < P.length; i++){ const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az); if (d <= l || i === P.length - 1){ const k = clamp(d / l, 0, 1); return [ax + (bx - ax) * k, az + (bz - az) * k, Math.atan2(bx - ax, bz - az)]; } d -= l; }
  return [...P[0], 0];
}
// the group itself, on every screen: they come up one behind another and walk it, the last of them slowest
defineEvent('cross', {
  start(e){ e.L = lengthOf(e.p.path); e.F = [...Array(e.p.n)].map((_, i) => { const f = makeFigure('WOUNDED CLONE', ...e.p.path[0], 0); if (f) f.g.userData.noBake = f.g.userData.noSolid = true; return f; }); },
  update(e, dt){
    const gap = 2.1;
    e.F.forEach((f, i) => {
      if (!f) return;
      const d = e.L * e.age / e.p.time * (1 + gap * e.p.n / e.L) - gap * i, [x, z, yaw] = along(e.p.path, Math.max(0, d));
      f.g.visible = d > 0; f.g.position.x = x + (i % 2 ? 0.5 : -0.4); f.g.position.z = z; f.g.position.y = groundAt(x, z, 6); f.g.rotation.y = yaw;
      stepFigure(f, dt); f.g.rotation.z = Math.sin(e.age * 3.2 + i * 2) * 0.07;   // (none of them walks straight)
    });
    if (e.age < e.p.time) return true;
    noteCrossed(e.p.i); return false;
  },
  end(e){ for (const f of e.F) dropFigure(f); e.F = []; },
});
defineEvent('caught', { start(e){ for (const o of TW.ev) if (o.type === 'cross' && o.p.i === e.p.i) o.lost = true; TW.ev = TW.ev.filter(o => { if (!o.lost) return true; for (const f of o.F) dropFigure(f); return false; }); }, update: (e) => e.age < 1 });

const pathOf = (tw, i) => { const a = tw.shafts[i], b = tw.ships[i]; return i === 1 ? [[a[0], a[1] + 3], [8, 50], [8, 70], b] : [[a[0], a[1] + 3], b]; };
const helper = () => { const n = !connected() && apprenticeName(), a = n && mate(n); return a && !a.net ? a : null; };

export default {
  begin(tw, ctx){
    resetCrossing();
    TW.s = { st: ['wait', 'wait', 'wait'], out: null, next: 1.5, post: -1, hint: 9, rise: tw.rise ? 'wait' : 'done', riseT: 2.5, tries: 0 };
    if (!TW.guest) frontWait(() => TW.tw === tw && (TW.s.st.some(s => s === 'wait' || s === 'out') || TW.s.rise !== 'done'));
  },
  update(tw, dt, ctx){
    if (ctx.guest || !ctx.o) return;
    const S = TW.s, C = tw.chat || {}, secs = [0, 1, 2].map(frontSec); if (!secs[0]) return;
    // ---- somebody you trust, left at a stretch: they keep it for you, and go up with its line
    const a = helper();
    if (a){
      if (S.hint > 0 && (S.hint -= dt) <= 0) showBanner('YOU CAN\'T BE EVERYWHERE', 'Stand by a stretch\'s flag to leave ' + a.def.name + ' there. They\'ll hold it for you.', 4, { kicker: a.def.name });
      secs.forEach((s, i) => {
        const [x, z] = s.stand; if (i === S.post) return;
        offerWork({ id: 'post' + i, x, z, r: 3.6, kind: 'call', what: 'post' });
        if (takeCall('post' + i)){ if (S.post >= 0) frontGuard(S.post, false); S.post = i; frontGuard(i, true); showBanner('', a.def.name + ' HOLDS ' + s.name, 2.2); }
      });
      if (S.post >= 0){ const [x, z] = secs[S.post].stand; if (a.ord.kind !== 'hold' || Math.hypot(a.ord.at.x - x, a.ord.at.z - z) > 1) a.ord = { kind: 'hold', at: V3(x, 0, z) }; frontGuard(S.post, a.state !== 'down'); }
    }
    // ---- they are all home, or lost, and the army is about to go
    if (S.rise === 'wait' && !S.out && !S.st.includes('wait') && frontReady() && G.mode === 'play' && (S.riseT -= dt) <= 0){
      const [x, z] = RISE.at; S.riseT = 2; S.rise = 'on';
      if (!riseAt(x, z, Math.PI, { line: frontGo, done(){ S.rise = 'done'; } })) S.rise = ++S.tries > 5 ? 'done' : 'wait';   // (something else has the screen: it asks again, and then it goes on without it)
    }
    if (S.rise === 'on' && !inHand()) S.rise = 'done';
    // ---- the wounded
    if (S.out){
      const o = S.out, s = secs[o.i]; o.t += dt;
      if (!o.pushed && o.t > 2 && frontPush(o.i)) o.pushed = true;
      const [x, z] = along(o.path, o.L * o.t / tw.time); o.m.position.set(x, groundAt(x, z, 6), z); pulseMarker(o.m, dt, G.gt);
      const lost = s.k < tw.line;
      if (!lost && o.t < tw.time) return;
      ctx.unmark(o.m); S.st[o.i] = lost ? 'lost' : 'home'; S.out = null; S.next = 3;
      if (lost){ ev('caught', { i: o.i }); showBanner('THEY\'RE CUT OFF', 'The group from ' + s.name + ' went back down the shaft, and the shaft came in.', 3.4, { kicker: 'LOST' }); SFX.uiDeny(); comms(C.lost || [], { brisk: true }); }
      else { const n = S.st.filter(q => q === 'home').length; showBanner('', 'THEY\'RE ABOARD · ' + n + ' OF 3', 2.4); SFX.reward(2); comms((C.home || [])[n - 1] || [], { brisk: true }); }
      return;
    }
    if ((S.next -= dt) > 0) return;
    const i = secs.findIndex((s, i) => S.st[i] === 'wait' && s.k >= tw.line && s.ph === 'hold' && !s.push);
    if (i < 0) return;
    const path = pathOf(tw, i), m = ctx.mark(makeBeacon(path[0][0], path[0][1], 0, 0x7bffae, 1.4));
    S.st[i] = 'out'; S.out = { i, t: 0, path, L: lengthOf(path), m };
    ev('cross', { i, path, time: tw.time, n: tw.count || 3 });
    showBanner('THE WOUNDED ARE COMING UP', 'Behind ' + secs[i].name + '. Keep that line where it is until they\'re aboard.', 3.6, { twist: 1, kicker: 'ON THE SNOW' });
    if (!S.told){ S.told = true; comms(C.first || [], { brisk: true }); }
  },
  done(){ const a = helper(); if (a) a.ord = { kind: 'follow' }; if (TW.s.post >= 0) frontGuard(TW.s.post, false); frontWait(null); },
};
