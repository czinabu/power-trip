// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ROOK CALLS THEM (the Mandalorian's prologue, data/missions-finding.js): he is up on the wing of Skye's ship and he can see
// all of them. Every few seconds he shouts one out, his arm out at it, and his crooked arrow stands over its head: what any
// hero does to it lands far harder until the arrow goes. Drop it in time and he goes wild; and he keeps count.
//   line: { … } the banner's line, once, as he calls the first
// His words and his numbers are data/rook.js (CALL, CALL_WORDS, CALL_SCORE). The host picks who he calls and counts; every
// screen draws the arrow and hears him shout.
import { TW, prop, line, pickHero } from './kit.js';
import { rook, rookPoint, rookCheer, arrowMark, stepArrow } from '../rook.js';
import { comms } from '../story.js';
import { G, enemies } from '../../state.js';
import { V3, rand } from '../../utils.js';
import { puppetOf } from '../../net/foes.js';
import { bark } from '../../fx/barks.js';
import { floater } from '../../fx/floaters.js';
import { groundRing } from '../../fx/ink.js';
import { showBanner } from '../../ui/banners.js';
import { sfx, S as SFX } from '../../audio/sfx.js';
import { ROOK, CALL, CALL_WORDS, CALL_SCORE } from '../../data/rook.js';
import { ENEMY_TYPES } from '../../data/enemies.js';

const COL = '#ffd25a';
// he shouts it, from where he is. key: the kind of foe it is, or what he makes of it (data/rook.js CALL_WORDS: each list in
// its turn). A kind he has a word of his own for gets it every other time
const turn = {};
export function rookShout(key){
  const R = rook(); if (!R) return;
  const k = CALL_WORDS[key] && !(key in ENEMY_TYPES && (turn.own = !turn.own) === false) ? key : 'any', L = CALL_WORDS[k];
  turn[k] = (turn[k] ?? -1) + 1;
  bark(R.F.g, L[turn[k] % L.length], { who: ROOK, color: COL, y: 1.8 });
}

export default {
  begin(){ TW.s = { t: CALL.first, e: null, nid: 0, left: 0, n: 0, got: 0, late: 0, was: '', saw: [0, 0, 0], arrow: null, k: 0, at: null }; },
  update(tw, dt, ctx){
    const S = TW.s;
    if (!ctx.guest) run(S, dt);
    if (!TW.said && !ctx.guest && S.n){ TW.said = true; showBanner('ROOK CALLS THEM', line(tw), 4.4, { twist: 1, kicker: 'FROM THE WING' }); }   // (with the first arrow up to look at)
    show(S, dt, ctx.guest ? puppetOf(S.nid) : S.e);
  },
  note(){ const S = TW.s; return S.n ? 'HIS CALLS: ' + S.got + ' OF ' + S.n : null; },
  snap(){ const S = TW.s; return [S.e ? S.nid : 0, S.n, S.got, S.late]; },
  sync(tw, w){ const S = TW.s; S.nid = w[0]; S.n = w[1]; S.got = w[2]; S.late = w[3]; },
  // the fighting is over: he has been keeping score
  done(){
    const S = TW.s; rookPoint(null);
    if (S.e){ if (S.e.dead) S.got++; else S.n--; S.e = null; }   // (one he had only just called doesn't count against you)
    if (TW.guest || !S.n) return;
    const L = CALL_SCORE.find(q => S.got >= q.n);
    comms([{ who: ROOK, say: L.say.replaceAll('{g}', S.got).replaceAll('{n}', S.n) }], { brisk: true, tag: 'finding' });
  },
  end(){ rookPoint(null); },
};

/* ---------- who he calls (host) ---------- */
function run(S, dt){
  const R = rook(); if (!R) return;
  const e = S.e;
  if (e){
    S.left -= dt;
    if (e.dead || !enemies.includes(e)){ if (e.dead){ S.got++; rookCheer(); } next(S); return; }
    if (S.left <= 0){ S.late++; next(S); return; }
    rookPoint(e.group.position);
    return;
  }
  if ((S.t -= dt) > 0) return;
  // somebody he can see, near enough to a hero to be got to in time. He likes the odd ones out
  let best = null, bs = 1e9;
  for (const f of enemies){
    if (f.dead || f.converted || f.state === 'spawn' || f.state === 'knockdown') continue;
    const p = f.group.position, h = pickHero(p.x, p.z).pos, d = Math.hypot(p.x - h.x, p.z - h.z);
    if (d > 24 || Math.hypot(p.x - R.x, p.z - R.z) > CALL.range) continue;
    const s = d + (CALL_WORDS[f.type] ? -9 : 0) + (f.type === S.was ? 7 : 0) + rand(0, 4);
    if (s < bs){ bs = s; best = f; }
  }
  if (!best){ S.t = 0.5; return; }
  S.e = best; S.nid = best.nid; S.left = CALL.hold; S.was = best.type; S.n++;
  best.spotT = G.gt + CALL.hold; best.spotMul = CALL.mul;   // (enemies/damage.js: every hero's blows on it)
}
function next(S){ if (S.e){ S.e.spotT = 0; S.e = null; } S.t = rand(...CALL.every); rookPoint(null); }

/* ---------- the arrow, and what he shouts (every screen) ---------- */
function show(S, dt, e){
  const [n, got, late] = S.saw;
  if (S.got > got && S.at){ rookShout('good'); floater(S.at, 'GOOD CALL', COL, 'key'); SFX.reward(0); groundRing(V3(S.at.x, 0, S.at.z), CALL.color, 2.6, 0.45, 0.9); }
  else if (S.late > late) rookShout('late');
  if (S.n > n && e && !e.dead){ rookShout(e.type); S.k = 0; sfx(988, 0.07, 'triangle', 0.05, 1480); }
  S.saw = [S.n, S.got, S.late];
  if (!S.arrow) S.arrow = prop(arrowMark(1));
  const on = !!e && !e.dead; S.k += ((on ? 1 : 0) - S.k) * Math.min(1, dt * (on ? 12 : 18));
  S.arrow.visible = S.k > 0.03;
  if (on){ const p = e.group.position; S.at = V3(p.x, p.y + 1.6, p.z); S.top = 2.35 * (e.group.scale.y || 1); }
  if (S.arrow.visible && S.at) stepArrow(S.arrow, S.at.x, S.at.y - 1.6 + S.top + 0.35, S.at.z, S.k * (S.n > n ? 1.5 : 1));
}
