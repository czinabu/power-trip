// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIELD OF NAMES (data/tython-places.js NAMES): at the end of the path stands a stone for each person this hero's own story lost,
// and nobody else. F at one asks what you say to them. It is cut under the name for good, and whoever is with you asks who they were.
// Once every stone of yours has been spoken to, a light comes up over each stone on the hill, and stays.
//   A smaller row behind them is whoever this hero has already carried home (data/finds.js): theirs were said on the way.
// Yours alone, in a party too: everybody stands among their own.
import { G, solids } from '../state.js';
import { NAMES, HER } from '../data/tython-places.js';
import { BESKAR, BROTHERS } from '../data/finds.js';
import { landY } from '../data/zone-tython.js';
import { nameStone, nameLights } from '../world/zones/tython-places-look.js';
import { zonePlan } from '../world/zone-stream.js';
import { playerPos } from '../player/helpers.js';
import { codexMet } from './codex.js';
import { askChoice } from './campaign.js';
import { saveProfile } from './profile.js';
import { EXTRAS } from './zone-quests.js';
import { showBanner } from '../ui/banners.js';
import { burst } from '../fx/particles.js';
import { motes } from '../fx/ink.js';
import { S, sfx } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { K, here, memo, note, off, stands, says, talk, holds, beside, put } from './valley-kit.js';

const N = { stones: [], finds: [], lights: null, lit: 0, cutter: null, wait: 0 };
const said = (T) => (memo().names || {})[T.id];
const words = (T) => { const k = said(T), o = T.say.find(o => o[0] === k); return o ? o[2] : null; };
const list = () => NAMES[G.hero] || [];
const mine = () => list().filter(T => holds(T.when));
const all = () => mine().every(T => said(T));

export function startNames(){
  Object.assign(N, { stones: [], finds: [], lights: null, lit: 0, wait: 0 });
  const [cx, cz] = NAMES.at, L = mine(), n = L.length, wide = Math.min(0.46, 2.3 / Math.max(1, n - 1));
  // (they stand in an arc on the far side of the clearing, each facing its middle)
  L.forEach((T, i) => {
    const a = (i - (n - 1) / 2) * wide, x = cx + Math.cos(a) * NAMES.r, z = cz + Math.sin(a) * NAMES.r, y = landY(x, z), g = nameStone(K.pal, { h: 3 + (i % 3) * 0.22, name: T.name, line: T.line, words: words(T), seed: list().indexOf(T) + 1 });
    put(g, x, y, z, Math.atan2(cx - x, cz - z)); solids.push({ x, z, r: 0.75, h: 3 }); N.stones.push({ T, x: x - Math.cos(a) * 1.5, z: z - Math.sin(a) * 1.5, g, at: V3(x, y, z) });
  });
  const found = (G.hero === 'mando' ? BESKAR : G.hero === 'trooper' ? BROTHERS : []).filter(R => codexMet(R.id));
  found.forEach((R, i) => { const a = (i - (found.length - 1) / 2) * 0.17, x = cx + Math.cos(a) * (NAMES.r + 3.6), z = cz + Math.sin(a) * (NAMES.r + 3.6), y = landY(x, z); put(nameStone(K.pal, { h: 1.7, name: R.name, line: NAMES.finds[G.hero], seed: i + 2 }), x, y, z, Math.atan2(cx - x, cz - z)); N.finds.push({ R, x, z }); });
  const C = NAMES.cutter; N.cutter = { x: C.at[0], z: C.at[1], kind: 'archivist', seed: C.seed, face: C.face };
  if (memo().lights) up(1); else if (n && all()) N.wait = 4;   // (left before they came up)
}
// a light over every stone on the hill: the field's own (world/zones/tython-plan.js), and yours
function up(k){
  N.lit = k; if (N.lights) return;
  const at = zonePlan().pieces.filter(p => p.t === 'namestone').map(p => [p.x, (p.y || 0) + p.h, p.z]).concat(N.stones.map(s => [s.at.x, s.at.y + 3.2, s.at.z]));
  N.lights = nameLights(at, NAMES.at); K.root.add(N.lights);
}
function ask(s){
  const T = s.T, q = NAMES.quiet;
  askChoice({ kicker: NAMES.kicker, title: T.name, who: T.line, lines: [NAMES.title.charAt(0) + NAMES.title.slice(1).toLowerCase()], options: [...T.say.map(([key, label, cut]) => ({ key, label, line: 'Cut into the stone: ' + cut })), { key: q.key, label: q.label, line: q.line }], hint: NAMES.hint }, (k) => {
    memo().names ||= {}; memo().names[T.id] = k; saveProfile();   // (which words, not only that you came)
    s.g.userData.cutIn(words(T)); s.new = 1; sfx(190, 0.16, 'triangle', 0.08, 90); setTimeout(() => sfx(240, 0.12, 'triangle', 0.07, 110), 240); setTimeout(() => sfx(210, 0.2, 'triangle', 0.08, 80), 520);
    burst(V3(s.x, s.at.y + 1.6, s.z), 0xdccfb8, 12, 2, 2, 0.5); motes(V3(s.at.x, s.at.y + 2.6, s.at.z), 0xffd890, 12, 0.9);
    talk(beside() ? [[HER, T.ask], ['YOU', T.tell]] : [['YOU', T.alone]], 'names');
    if (all() && !memo().lights) N.wait = 7;
  }, true);
}

EXTRAS.push({
  pick(){
    if (!here()) return null; const me = playerPos();
    if (Math.hypot(me.x - NAMES.at[0], me.z - NAMES.at[1]) > 24) return null;
    let best = null, bd = 2; for (const s of N.stones){ const d = off(s, me); if (d < bd){ bd = d; best = s; } }
    if (best) return said(best.T) ? { words: 'READ THE STONE', tap: () => { showBanner(best.T.name, words(best.T) || 'You said nothing, and stayed a while.', 3.4, { kicker: 'WHAT YOU SAID' }); motes(V3(best.at.x, best.at.y + 2.6, best.at.z), 0xffd890, 10, 0.9); } } : { words: 'STAND WITH ' + best.T.name, tap: () => ask(best) };
    for (const f of N.finds) if (off(f, me) < 1.9) return { words: f.R.name, tap: () => showBanner(f.R.name, f.R.lore, 4, { kicker: NAMES.finds[G.hero] }) };
    const C = N.cutter; if (C && off(C, me) < 2.8) return { words: 'TALK', tap: () => says(C, NAMES.cutter.name, all() ? NAMES.cutter.done : C.met ? NAMES.cutter.wait : (C.met = true, NAMES.cutter.first)) };
    return null;
  },
  marks: () => here() && !memo().lights && N.stones.length ? [{ x: NAMES.at[0], z: NAMES.at[1], kind: 'spot', label: NAMES.kicker }] : [],
});

export function updateNames(me, dt){
  if (N.cutter) stands(N.cutter, me, dt);
  if (N.wait > 0 && (N.wait -= dt) <= 0){ note('lights', 'all'); up(0.001); showBanner(NAMES.lit[0], NAMES.lit[1], 4.2, { kicker: NAMES.kicker }); S.reward && S.reward(1); }
  if (N.lights){ if (N.lit < 1) N.lit = Math.min(1, N.lit + dt / 9); if (Math.hypot(me.x - 142, me.z - 134) < 260) N.lights.userData.set(N.lit, K.t); }
}
export const namesNow = () => ({ stones: N.stones.map(s => ({ id: s.T.id, x: s.x, z: s.z, said: said(s.T) || null })), finds: N.finds.length, lit: N.lit });   // (tests)
