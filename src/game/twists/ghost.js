// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS RECORD (The Old Kill House, the course): the training level plays the Marshal's best run back while you run it. A
// blue figure sets off when you do, takes the posts in the same order, alone, and doesn't miss. The HUD says who is
// ahead, and each post you take says by how much. Beat him to the end and the droid you fight next is running a file
// that has just been proved wrong: it starts the duel shaken (data: the duel's `edge`). Lose and nothing is lost but the
// record.
//   Ways to beat him: he had nobody with him, so send the squad ahead to the next post (H) while you clear this one ·
//   keep them on you and take each post faster than he could.
//   who: the figure (data/cast.js) · speed: m/s he runs · work: s he needs at a post · give: how hard he's held to your
//   pace (0: none) · line: { … } · won, lost: the last banner's line ({n}: seconds)
import * as THREE from 'three';
import { TW, ev, defineEvent, prop, line, words, beamMesh, layBeam } from './kit.js';
import { G } from '../../state.js';
import { V3, clamp } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { groundAt } from '../../world/collision.js';
import { navRoute } from '../../enemies/nav.js';
import { diffTellMul } from '../../data/difficulty.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { groundRing } from '../../fx/ink.js';
import { sfx } from '../../audio/sfx.js';
import { makeFigure, stepFigure, dropFigure } from '../cast.js';

const BLUE = 0x6cc8ff, RUN = 0, WORK = 1, DONE = 2;
const r1 = (n) => Math.round(n * 10) / 10;
const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const len = (path, x, z) => { let d = 0; for (const [a, b] of path){ d += Math.hypot(a - x, b - z); x = a; z = b; } return d; };

// one of his shots, played back: from him to a droid that stood there once. p: { x, y, z, tx, tz }
defineEvent('oldshot', {
  late: () => 0.2,
  start(e){
    const p = e.p, y = groundAt(p.tx, p.tz, p.y + 1) + 1.1; e.m = prop(beamMesh(BLUE, 0.04, 0.9)); e.meshes.push(e.m);
    layBeam(e.m, V3(p.x, p.y + 1.35, p.z), V3(p.tx, y, p.tz)); burst(V3(p.tx, y, p.tz), BLUE, p.last ? 16 : 6, p.last ? 6 : 3, 2, 0.6);
    const q = playerPos(); if (Math.hypot(q.x - p.x, q.z - p.z) < 26) sfx(900, 0.08, 'square', 0.02, 300);
  },
  update(e){ e.m.material.opacity *= 0.84; return e.age < 0.4; },
});

export default {
  mood: { fill: 0.96, sun: 0.9, rim: 1.1, fog: 0x33506a },
  begin(tw, ctx){
    const S = TW.s = { carry: ctx.guest ? null : ctx.carry, p: RUN, k: 0, t: 0, w: 0, shot: 0, pace: 1, lead: 0, his: [], mine: [], said: 0, x: 0, z: 0 };
    const p = playerPos(), posts = ctx.o.posts;
    // the tape: when he's done with each post, at his own pace
    S.x = p.x + 1.6; S.z = p.z + 0.6; S.legs = []; S.tape = [];
    let x = S.x, z = S.z, t = 0;
    for (const q of posts){ const d = len(navRoute(x, z, q.at[0], q.at[1]) || [q.at], x, z); S.legs.push(d); t += d / tw.speed + tw.work * this.ease(); S.tape.push(t); [x, z] = q.at; }
    S.path = navRoute(S.x, S.z, posts[0].at[0], posts[0].at[1]) || [[...posts[0].at]];
    S.F = makeFigure(tw.who, S.x, S.z, 0, { holo: true });
    { const H = S.F.holo; H.op = 0.72; H.mat.blending = THREE.NormalBlending; H.mat.depthWrite = true; H.mat.color.setHex(0x4aa6ea); }   // (out in the daylight: solid enough to follow, not a white blaze)
    TW.k = 0;
  },
  ease(){ return clamp(diffTellMul(), 0.85, 1.35); },   // (an easier game gives him a slower day)
  update(tw, dt, ctx){
    const S = TW.s, F = S.F;
    TW.k = Math.min(1, TW.k + dt * 0.8);
    if (!ctx.guest) this.run(tw, S, dt, ctx);
    // each post taken, his and yours, marked where it was taken (both screens)
    while (S.said < S.his.length + S.mine.length) this.tell(S, ctx);
    if (!F) return;
    const g = F.g, dx = S.x - g.position.x, dz = S.z - g.position.z, far = Math.hypot(dx, dz);
    if (ctx.guest && far < 8){ const k = Math.min(1, dt * 7); g.position.x += dx * k; g.position.z += dz * k; } else { g.position.x = S.x; g.position.z = S.z; }
    if (S.p === RUN && far > 0.01){ const w = Math.atan2(dx, dz), d = Math.atan2(Math.sin(w - g.rotation.y), Math.cos(w - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * 9); }
    F.look = S.p === WORK && S.aim ? { x: S.aim[0], z: S.aim[1] } : S.p === DONE ? playerPos() : null;
    stepFigure(F, dt);
  },
  run(tw, S, dt, ctx){
    const s = ctx.s, o = ctx.o, n = o.posts.length;
    if (!s || !s.cur || G.cutscene) return;
    S.t += dt;
    if (!S.told && S.t > 4.6){ S.told = true; showBanner(words(tw.name, 'HIS RECORD'), line(tw), 4.4, { kicker: words(tw.kicker, tw.who) }); }
    // your place on his tape: how much of this leg is run, and how much of the post is taken
    const h = playerPos(), leg = S.legs[Math.min(s.k, n - 1)] || 1, near = clamp(1 - (Math.hypot(h.x - s.cur.x, h.z - s.cur.z) - 3) / leg, 0, 1);
    S.reach = s.k === S.rk ? Math.max(S.reach || 0, near) : near; S.rk = s.k;
    const t0 = s.k ? S.tape[s.k - 1] : 0, mine = t0 + (S.tape[Math.min(s.k, n - 1)] - t0) * (0.35 * S.reach + 0.65 * clamp(s.cur.prog / o.time, 0, 1));
    const his = (S.k ? S.tape[S.k - 1] : 0) + (S.p === RUN ? 1 - len(S.path, S.x, S.z) / (S.legs[S.k] || 1) : 1) * (S.legs[Math.min(S.k, n - 1)] / tw.speed) + S.w * tw.work * this.ease();
    S.lead = S.p >= DONE ? 0 : mine - his;
    // he's held to somewhere near you: a close race either way, and still one you can lose
    S.pace = clamp(1 + S.lead * (tw.give ?? 0.03), 0.72, 1.3);
    while (S.mine.length < s.k) S.mine.push(r1(S.t));
    if (S.p === RUN){
      let go = tw.speed * S.pace * dt;
      while (go > 0 && S.path.length){
        const [a, b] = S.path[0], d = Math.hypot(a - S.x, b - S.z);
        if (d <= go){ S.x = a; S.z = b; S.path.shift(); go -= d; } else { S.x += (a - S.x) / d * go; S.z += (b - S.z) / d * go; go = 0; }
      }
      if (!S.path.length || len(S.path, S.x, S.z) < 1.8){ S.p = WORK; S.w = 0; S.path = []; }
    } else if (S.p === WORK){
      S.w = Math.min(1, S.w + dt * S.pace / (tw.work * this.ease()));
      if ((S.shot -= dt) <= 0){
        const i = Math.min(2, Math.floor(S.w * 3)), a = 0.7 + S.k * 1.3 + i * 2.1, at = o.posts[S.k].at, r = o.r * 0.95;
        S.shot = 0.42; S.aim = [at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r];
        ev('oldshot', { x: r1(S.x), y: groundAt(S.x, S.z, 3), z: r1(S.z), tx: r1(S.aim[0]), tz: r1(S.aim[1]), last: S.w * 3 % 1 > 0.85 });
      }
      if (S.w >= 1){
        S.his.push(r1(S.t)); S.k++; S.w = 0; S.aim = null;
        if (S.k >= n){ S.p = DONE; showBanner('HIS TIME STANDS', words(tw.lost), 3, { kicker: clock(S.t) }); sfx(330, 0.5, 'triangle', 0.06, 160); }
        else { S.p = RUN; const q = o.posts[S.k].at; S.path = navRoute(S.x, S.z, q[0], q[1]) || [[...q]]; }
      }
    }
    // what the course says when you finish it (game/mission.js capture: doneSub)
    const left = Math.max(1, Math.round((S.tape[n - 1] - his) / S.pace));
    o.doneSub = S.p >= DONE ? words(tw.stands, 'His record stands, for now.') : words(tw.won, '{n} under his record.').replace('{n}', left + (left === 1 ? ' second' : ' seconds'));
  },
  // a post done, his or yours: said where it stands
  tell(S, ctx){
    const his = S.said < S.his.length + S.mine.length && (S.toldH || 0) < S.his.length, k = his ? (S.toldH = (S.toldH || 0) + 1) - 1 : (S.toldM = (S.toldM || 0) + 1) - 1, at = ctx.o.posts[k].at;
    S.said++;
    if (his){ floater(V3(at[0], 3.1, at[1]), 'HIS TIME ' + clock(S.his[k]), '#8fd6ff', 'key'); groundRing(V3(at[0], 0, at[1]), BLUE, 5, 0.7, 0.8); return; }
    const d = S.his[k] != null ? S.his[k] - S.mine[k] : null, p = playerPos();
    floater(V3(p.x, p.y + 2.6, p.z), d == null ? 'AHEAD OF HIM' : Math.max(1, Math.round(-d)) + ' S BEHIND HIM', d == null ? '#7bffae' : '#ffb27a', 'key');
  },
  note(){ const S = TW.s, n = Math.round(Math.abs(S.lead)); return S.p >= DONE || S.t < 1 ? null : n < 1 ? 'LEVEL WITH HIM' : S.lead > 0 ? n + ' S AHEAD OF HIM' : n + ' S BEHIND HIM'; },
  snap(){ const S = TW.s; return [S.p, S.k, r1(S.x), r1(S.z), r1(S.t), Math.round(S.lead), S.his, S.mine, S.aim ? S.aim.map(r1) : 0]; },
  sync(tw, w){ const S = TW.s; S.p = w[0]; S.k = w[1]; S.x = w[2]; S.z = w[3]; S.t = w[4]; S.lead = w[5]; S.his = w[6]; S.mine = w[7]; S.aim = w[8] || null; },
  // you finished first: he goes out in the middle of it, and the next droid starts the duel knowing it (the duel's `edge`)
  done(){
    const S = TW.s, F = S.F, won = S.p < DONE;
    if (S.carry && won) S.carry.edge = true;
    if (!F) return;
    const p = F.g.position; burst(V3(p.x, p.y + 1.2, p.z), BLUE, 30, 5, 4, 0.9); if (won) sfx(700, 0.6, 'sawtooth', 0.04, 60);
    F.g.visible = false; if (F.base) F.base.visible = false; S.F = null; S.old = F;
  },
  end(){ const S = TW.s; dropFigure(S.F); dropFigure(S.old); S.F = S.old = null; },
};
