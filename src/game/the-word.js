// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WORD (data/the-word.js has the words, the lenses and the numbers): how THE LAST ASSAULT opens in the ARC trooper's story, by
// what he took at the end of THE HUNT (game/corps.js). A scene in your hands (game/in-hand.js) with the three who go in with you, and
// the right gun going up when you say so. They fight beside you until the guns are yours (squadmates: allies/company.js), and
// hold them while you go on.
//
//   WORD_KIND   the objective before the front (data/front.js relay). Over at once for whoever has taken neither
//   `word`      on the front's own objective: they are in it, however it was got to (a retry starts there)
//
// The host has the men and the harm; every screen draws the shells and the charges for itself.

import * as THREE from 'three';
import { G, player, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { explosion, groundRing } from '../fx/ink.js';

import { volley } from '../fx/volley.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { storyHero } from '../data/campaign.js';
import { damageEnemy } from '../enemies/damage.js';
import { bringMate, standMate, mate, sendOff } from '../allies/company.js';
import { handWalk, noteGuests } from '../allies/squad.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { squadAt, letGo } from './bodies.js';
import { frontBlast, frontState } from './front.js';
import { setObjectiveHud } from './objectives.js';
import { answer } from './choices.js';
import { comms, dropComms } from './story.js';
import { WORD as D } from '../data/the-word.js';

const ID = 'word', TAG = 'theword', FRESH = () => ({ st: 'off', t: 0, way: null, A: null, called: 0, off: null });
let N = FRESH();
export const wordState = () => N;
const side = () => storyHero() === 'trooper' && D.men[answer('corps')] ? answer('corps') : null;
const men = (way) => D.men[way].map(d => mate(d.name)).filter(Boolean);
const gunAt = () => { const b = frontState().sec[D.gun].backs[0]; return [b.x, b.z]; };   // (where this map has it: it is built wider than it is laid out)
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
// (-z in it is towards the gun)
const frame = (o) => { const [x, z] = o.start, [gx, gz] = gunAt(); return { x, y: groundAt(x, z, 3), z, yaw: Math.atan2(x - gx, z - gz) }; };

function call(way, A){ D.men[way].forEach((d, i) => { const p = inFrame(A, D.at[i][0], 0, D.at[i][1], _p), a = bringMate(d, p.x, p.z, A.yaw + Math.PI); if (a) a.hand = () => ({ face: A.yaw + Math.PI, still: true }); }); }

/* ---------- the objective (host) ---------- */
export const WORD_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.35, danger: false, focus: true }),
  begin(o){
    N.way = side(); N.t = 0; N.st = N.way ? 'go' : 'over'; if (!N.way) return;
    N.A = frame(o); call(N.way, N.A);
  },
  update(o, s, dt){
    if (N.st === 'over') return true;
    N.t += dt;
    if (N.st === 'go'){ setObjectiveHud(null); if (N.t > 0.2){ N.st = 'scene'; N.t = 0; if (!playInHand(ID, { w: N.way, a: [N.A.x, N.A.y, N.A.z, N.A.yaw] })) finish(); } return false; }
    if (!inHand() && N.t > 0.5) finish();
    return false;
  },
};
function finish(){ N.st = 'over'; for (const a of men(N.way)){ a.hand = null; a.story = false; } }

/* ---------- the scene ---------- */
sceneBook(ID, (arg, S) => {
  const w = arg && arg.w, C = D.scenes[w]; if (!C || !arg.a) return null;
  const A = { x: arg.a[0], y: arg.a[1], z: arg.a[2], yaw: arg.a[3] }, [gx, gz] = gunAt(), hits = D.hits[w].map(h => ({ h, in: false, done: false })); let posted = [], up = false, t0 = -1, harmed = false;
  const spot = ([, x, z]) => { const px = gx - x, pz = gz + z; return V3(px, groundAt(px, pz, 4) + 0.3, pz); };
  // what is left of whoever was stood at it (once, whether it was watched or gone past)
  const harm = () => { if (harmed || S.follows) return; harmed = true; for (const e of [...enemies]){ const p = e.group.position; if (e.dead || Math.hypot(p.x - gx, p.z - gz) > D.near) continue; const n = Math.floor(e.hp - e.maxHp * D.left); if (n > 0) damageEnemy(e, n, V3(p.x - gx, 0, p.z - gz + 0.1).normalize(), 3, false, false, { ally: true }); } };
  const blow = (h, quiet) => { const p = spot(h); frontBlast(p.x, p.z, D.ground); if (quiet) return; explosion(p, h[3], h[3] > 5); groundRing(p, 0x8a7f72, h[3] * 1.4, 0.5, 0.7); SFX.boom(p, 0.8); G.shake = Math.max(G.shake, h[3] > 5 ? 0.5 : 0.28); };
  return {
    D: C, A, ready: true,
    begin(){
      if (S.follows) return; const M = men(w); posted = squadAt(A, D.squad, 0, -30, () => false, null);
      M.forEach((a, i) => { const k = D.men[w].findIndex(d => d.name === a.name), p = inFrame(A, D.at[k][0], 0, D.at[k][1], _p); standMate(a, p.x, p.z, A.yaw + Math.PI); a.hand = () => ({ face: A.yaw + Math.PI, still: true }); if (!posted.includes(a)) posted.push(a); });
    },
    act(what, late){
      const now = late < 0.4;
      if (what === 'raise'){ up = true; if (now) hush(3, 0.35); }
      if (what === 'drop') up = false;
      if (what === 'blow'){ t0 = S.t - late; if (now) hush(0); if (now && w === 'arc') sfx(1500, 0.9, 'sine', 0.05, 420); }
    },
    step(){
      for (const a of posted) a.group.userData.talk = S.speaker === a.name;
      if (S.mine) player.touch = up ? { at: inFrame(A, 0.44, 2.6, -0.14, _q).clone(), elbow: 0.25 } : null;
      if (t0 < 0) return; const t = S.t - t0;
      for (const q of hits){ if (q.done) continue;
        if (w === 'arc' && !q.in && t > q.h[0] - 0.45){ q.in = true; const p = spot(q.h); volley(V3(p.x + 9, p.y + 46, p.z - 26), p, 0xffc070, 120); }
        if (t >= q.h[0]){ q.done = true; blow(q.h, t - q.h[0] > 0.6); } }
      if (t > 1.2) harm();
    },
    end(){ player.touch = null; hush(0); for (const q of hits) if (!q.done){ q.done = true; blow(q.h, true); } harm(); for (const a of posted) a.group.userData.talk = false; letGo(posted); },
  };
});

/* ---------- every screen, every frame ---------- */
export function updateWord(def, i, dt, live, guest){
  const o = def.objectives[i]; if (!o || !def.objectives.some(q => q.word)) return;
  if (guest){ noteGuests(D.men.arc); noteGuests(D.men.commando); return; }
  if (o.word && live && !N.called){ N.called = 1; const way = N.way = side(); if (way && !men(way).length){ const p = playerPos(), A = { x: p.x, y: p.y, z: p.z, yaw: Math.PI }; call(way, A); finish(); } }
  // the guns are taken: they stay with them
  if (o.kind !== 'word' && !o.word && N.way && N.st !== 'gone'){
    if (!N.off){ N.off = { t: 0 }; comms(D.after[N.way], { brisk: true, tag: TAG }); const [x, z] = gunAt(); men(N.way).forEach((a, k) => { a.story = true; a.hand = (m, h) => { handWalk(m, x + (k - 1) * 1.6, z - 1.5, D.go.pace, h); return { still: false }; }; }); }
    N.off.t += dt; const [x, z] = gunAt();
    for (const a of men(N.way)){ const p = a.group.position; if (N.off.t > D.go.for || Math.hypot(p.x - x, p.z - z) < 3) sendOff(a.name); }
    if (!men(N.way).length) N.st = 'gone';
  }
}
export function clearWord(){ if (inHand() === ID) clearInHand(); dropComms(TAG); N = FRESH(); }
export const skipWord = () => { if (inHand() === ID) clearInHand(); if (N.way) finish(); N.st = 'over'; };
export const wordFrac = () => N.st === 'over' ? 1 : 0;
