// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER RUN (data/ilsa.js): Ilsa Venn's own string of cuts, whichever name she is fighting under. One, two, a held breath with
// the blade up, and the third. It runs beside whatever twist a duel already has (the vault's dark, the dojo's remotes), so it
// is not one of them: a duel objective with a `run` gets it (data/missions.js), in every mode the mission is played in.
//
// Between exchanges she comes in and goes through it, and nothing you do to her stops it. Meet the third, turned or slipped or
// on a held guard, and she is open. In the dojo it is counted out loud (`teach`). In the vault nothing is said about it: meet the
// third, or live through it twice, and the Jedi whose story it is knows who that is (`know`). She stops dead, and the
// name on her bar is her own.
//
//   beginHerRun(o, guest) · updateHerRun(dt, ctx) · endHerRun()    by game/mission.js, with the objective, each frame, and as it ends
//   herRunSnap() / herRunSync(w)                                a co-op guest's: the count over her head
//   nameNow(o)                                            who the duel's foe is by now, for the bar and the banners

import { G } from '../state.js';
import { V3 } from '../utils.js';
import { HER_RUN as H, COUNT, RUN_SAID, CAUGHT } from '../data/ilsa.js';
import { shownName } from '../data/named-looks.js';
import { storyHero } from '../data/campaign.js';
import { diffTellMul } from '../data/difficulty.js';
import { quickStrike, windupPose } from '../enemies/duel.js';
import { callCut } from '../enemies/cut-lay.js';
import { ready, takeFoe, giveFoe, openFoe, faceTo, closeOn, nearHero } from './twists/foehand.js';
import { TW } from './twists/kit.js';
import { comms, commsShowing } from './story.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { sparks } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { heard } from '../audio/voices.js';

const R = { o: null, guest: false, st: 'off', t: 0, k: 0, n: 0, next: 0, seen: 0, call: 0, said: 0, foe: null, knew: false };
export const runState = () => R;
const SWING = { windup: 1, strike: 1 }, SIDES = ['R', 'L', 'H'], HERS = 'ILSA VENN';
const mine = () => storyHero() === 'jedi' && G.chapter >= 0;
export const nameNow = (o) => (o && o.called) || shownName(o && o.name);

export function beginHerRun(o, guest = false){
  endHerRun();
  if (!o || !o.run) return;
  Object.assign(R, { o, guest, st: 'idle', t: 0, k: 0, n: 0, next: 0, seen: 0, call: 0, said: 0, foe: null, knew: false });
}
export function endHerRun(){ if (R.st !== 'off' && !R.guest && R.foe && !R.foe.dead && R.st !== 'idle') giveFoe(R.foe); if (R.foe) R.foe.ran = false; R.st = 'off'; R.o = null; R.foe = null; }
export const herRunSnap = () => R.o && R.o.run.teach ? R.call : undefined;
export function herRunSync(w){ if (w != null && R.guest) R.call = w; }

export function updateHerRun(dt, ctx){
  if (!R.o || !(dt > 0)) return;
  const e = ctx.foe && ctx.foe();
  if (!R.guest) host(e, dt);
  if (R.call !== R.said){   // counted out over her head, on every screen (the dojo only)
    R.said = R.call;
    const c = R.call % 10; if (e && c && R.o && R.o.run.teach){ const p = e.group.position; floater(V3(p.x, p.y + 2.55 * e.group.scale.y, p.z), COUNT[c - 1], c === 3 ? '#8fd0ff' : '#ffe27a', 'key'); }
  }
}
// how long this one hangs up there (`waits`: a breath for each time she does it, in shares of the usual. 0: straight through)
const breath = () => { const run = R.o.run, w = run.waits && run.waits[Math.min(R.n, run.waits.length) - 1]; return H.wait * (w ?? (run.teach ? 1.15 : 1)); };
// what is said of it, when the duel has words of its own (`words`: one for each time, { before, met, early }, each [who, line])
function told(when, now){ const W = R.o.run.words[R.n - (now ? 0 : 1)], l = W && W[when]; if (l) comms([{ who: l[0], say: l[1], rival: l[0] !== 'YOU' }], now ? { now: true, brisk: true } : { front: true, brisk: true }); }
const go = (st) => { R.st = st; R.t = 0; if (R.foe) R.foe.ran = st !== 'idle'; };   // (ran: a remix's own turn waits until hers is done: twists/foehand.js ready)
const hold = () => ({ hyper: true, ward: H.ward });
function say(c){ R.call = R.n * 10 + c; if (R.foe && c !== 3) heard(R.foe.group, 'CUT', '', [0, 0.95, 1.05, 1, 1.3][c]); }
function host(e, dt){
  if (!e || e.dead){ if (R.st !== 'idle') go('idle'); return; }
  const run = R.o.run, h = nearHero(e), hp = h.pos, p = e.group.position, dist = Math.hypot(hp.x - p.x, hp.z - p.z), reach = (e.t.range || 2.6) * H.reach;
  R.foe = e; R.t += dt; R.seen += dt;
  switch (R.st){
    case 'idle': {
      const mark = run.marks[R.n];
      if (mark == null || R.seen < 0.9 || run.teach && commsShowing() && R.seen < 6 || G.gt < R.next || e.hp / e.maxHp > mark || dist > 16 || !ready(e) || e.hand && TW.s && TW.s.phase) return;   // (nor does she start in the middle of the remix's)
      takeFoe(e, hold()); go('close'); if (run.words) told('before', true); else if (!R.n && run.teach) comms([{ who: R.o.name, say: RUN_SAID.teach, rival: true }], { now: true, brisk: true });
      return;
    }
    case 'close':
      if (lost(e)) return;
      faceTo(e, hp.x, hp.z, dt, 14); closeOn(e, hp.x, hp.z, reach, 8.5, dt); drawn(e, 'R', Math.min(0.6, R.t * 1.5));
      if (dist > reach + 0.4 && R.t < H.close) return;
      if (dist > reach + 2.5){ giveFoe(e, 0.3); R.next = G.gt + 4; go('idle'); return; }   // (you kept out of it: she will try again)
      R.n++; R.k = 0; cut(e, 0); return;
    case 'cut': {   // the blade's own: the duel's rules say what comes of it (enemies/ai.js)
      if (SWING[e.state] && R.t < 3) return;
      if (e.state === 'lock'){ R.t = 0; return; }
      if (e.state === 'stagger' || e.state === 'knockdown' || e.state === 'ragdoll' || e.disarm){ off(e); return; }
      takeFoe(e, hold());
      if (R.k === 0){ R.k = 1; cut(e, 1); return; }
      if (R.k === 1 && breath()){ go('wait'); say(3); return; }
      if (R.k === 1){ R.k = 2; cut(e, 2); return; }   // (told to leave the breath out of it: data/seven.js)
      go('told'); return;
    }
    case 'wait': {
      if (lost(e)) return;
      faceTo(e, hp.x, hp.z, dt, 16); if (R.t > 0.25) closeOn(e, hp.x, hp.z, reach, 7, dt);
      drawn(e, 'H', Math.min(0.76, R.t * 2.4) + Math.sin(R.t * 40) * 0.012);
      if (R.t < breath()) return;
      sparks(V3(p.x, p.y + 2.5 * e.group.scale.y, p.z), 0xffffff, 4, 5, { life: 0.3, size: 0.22 }); R.k = 2; cut(e, 2);
      return;
    }
    case 'told': {
      if (lost(e)) return;
      faceTo(e, hp.x, hp.z, dt);
      if (R.t < (h.local ? 0.2 : 0.45)) return;   // (a partner's answer comes over the wire)
      const r = e.cutRes, met = r !== 'hit';
      R.next = G.gt + H.again; if (run.marks[R.n] == null && !run.know) R.next = Infinity;
      if (run.words) told(met ? 'met' : 'early', false); else if (run.teach && (R.n === 1 || !met)) comms([{ who: R.o.name, say: met ? RUN_SAID.met : RUN_SAID.early, rival: true }], { front: true, brisk: true });
      if (run.teach && !run.words && R.n === 1) showBanner(RUN_SAID.tip[0], RUN_SAID.tip[1], 4.2, { twist: 1, kicker: 'ILSA VENN' });
      if (run.know && !R.knew && mine() && (met || R.n > 1)){ know(e); return; }
      if (met) openFoe(e, H.open * (r === 'blocked' ? H.held : 1), run.teach ? 'OPEN' : null); else giveFoe(e, 0.3);
      go('idle'); return;
    }
    case 'known': {   // she has stopped dead, with her blade down
      if (lost(e)) return;
      faceTo(e, hp.x, hp.z, dt, 5); lowered(e, Math.min(1, R.t * 2.2));
      if (!R.asked && R.t > 1.25){ R.asked = true; R.o.called = e.callName = HERS; SFX.reward(1); }   // (her name is on the bar as you say it)
      if (R.t < CAUGHT.still) return;
      giveFoe(e, 0.5); go('idle'); return;
    }
  }
}
function know(e){
  R.knew = true; R.asked = false; takeFoe(e, { hyper: true, ward: 0 }); go('known');
  G.slowmo = Math.min(G.slowmo, 0.5); G.slowmoT = Math.max(G.slowmoT, 0.4);
  const K = RUN_SAID.knows[R.o.run.know]; comms([...K.said.map(say => ({ who: 'YOU', say })), { who: HERS, say: K.her, rival: true }], { now: true, brisk: true });
}
// something else has her (a finisher, the floor): it is off, and she starts again another time
function lost(e){ if (e.state === 'sig') return false; off(e); return true; }
function off(e){ e.hyper = false; e.ward = null; e.hand = false; R.next = G.gt + H.again; go('idle'); }
function cut(e, k){
  const w = H.wind[k] * diffTellMul();
  e.cutRes = null; quickStrike(e, w); if (k === 2) e.wu = w / 0.24;   // (the third is already drawn: it only has to fall)
  if (e.plan) Object.assign(e.plan, { side: SIDES[k], cut: null, c: null, hitK: 0.5, swingMul: 1, dmg: 1, fin: false, chain: 0, feint: false, hold: 0, thrust: false });
  e.lastSide = SIDES[k]; e.hyper = true; e.ward = H.ward; go('cut'); say(k === 2 ? 4 : k + 1);
}
function drawn(e, side, k){
  const a = e.group.userData.weaponArm;
  e.plan = { side, cut: null, c: null, w0: [-0.35, 0, a ? a.rotation.y : 0] }; windupPose(e, k); e.plan = null;
  callCut(e, side, Math.min(1, k / 0.76));   // (the blade out on that side, as any foe's cut is drawn back)
}
function lowered(e, k){ const a = e.group.userData.weaponArm; if (a){ a.rotation.x += (0.15 - a.rotation.x) * k * 0.2; a.rotation.z += (0 - a.rotation.z) * k * 0.2; } }
