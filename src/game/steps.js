// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TEMPLE STEPS (data/temple-steps.js): the Jedi's first chapter, with somebody in it to lose. It is the level's own two waves
// (game/flow.js), and this is what Ilsa does with them: she fights beside you as one of the chapter's guests, says something
// when you are hit or turn a blade, and when a big one walks in she gives it her one, two and leaves you the third. In the
// lull Vael sends her to the gatehouse. She goes in at the foot of the tower, it is quiet for a moment, and then the bar goes
// up and the second wave comes through the pilgrim gate (world/pilgrim-gate.js).
//
// The host runs it; a co-op guest's screen has the squad and the words from him already, and is told how the gate stands. It
// is only ever this chapter of the Jedi's story: a retry (always from the first wave) starts it over, and everything it holds
// back (the big one, the lull) lets go by itself if she isn't there to do her part.

import { G, enemies, player, shared } from '../state.js';
import { V3, rand } from '../utils.js';
import { allies, removeSquadmate, handWalk } from '../allies/squad.js';
import { heroCut } from '../allies/hero-ally.js';
import { storyHero } from '../data/campaign.js';
import { STEPS as D } from '../data/temple-steps.js';
import { chapterAt } from './campaign.js';
import { comms, commsBusy, onStory } from './story.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { sparks } from '../fx/ink.js';
import { S as SFX } from '../audio/sfx.js';
import { playerPos } from '../player/helpers.js';
import { swingGate, stepGate, gateSpots, gateOpenness } from '../world/pilgrim-gate.js';
import { tell, onTold, follows } from './story-wire.js';

const ILSA = 'ILSA VENN', S = { st: 'off', t: 0, big: null, bigQ: null, joked: {}, jokes: 0, jokeAt: 0, hurt: 0, parries: 0, hers: 0, seen: new Map(), gate: 0, tellT: 0, k: 0, mid: false };
export const stepsState = () => S;
const here = () => G.mode === 'play' && G.chapter >= 0 && storyHero() === 'jedi' && !G.mission && (chapterAt(G.chapter) || {}).id === 'siege';
const her = () => allies.find(a => a.def.name === ILSA && !a.net), vael = () => allies.find(a => a.def.name === 'MASTER VAEL' && !a.net);
const lines = (L, o) => comms(L.map(([who, say]) => ({ who, say })), { brisk: true, ...o });
const go = (st) => { S.st = st; S.t = 0; };
const free = () => { for (const a of [her(), vael()]) if (a) a.hand = null; };
export function clearSteps(){ if (S.st === 'off') return; free(); go('off'); S.big = S.bigQ = null; }

onStory('wave', ({ n }) => {
  if (!here() || follows()) return;
  const extra = D.more[n] || {}; let t = 0.4;
  for (const k in extra) for (let i = 0; i < extra[k]; i++) G.spawnQueue.push({ type: k, t: t += 0.3 });
  if (n === 0){
    Object.assign(S, { big: null, joked: {}, jokes: 0, jokeAt: G.gt + 5, hurt: player.lastHurt, parries: G.stats ? G.stats.parries : 0, hers: 0, k: 0, mid: false }); S.seen.clear(); go('first'); gate(0, true);
    G.spawnQueue.push(S.bigQ = { type: D.big.type, t: 0.2, held: true, at: () => V3(D.big.at[0], 0, D.big.at[1]), then: (e) => { S.big = e; e.hp = e.maxHp = Math.round(e.maxHp * D.big.hp); e.hpFloor = e.maxHp * 0.45; } });
  } else if (n === 1){
    if (S.st !== 'second'){ const a = her(); if (a) removeSquadmate(a); gate(1, true); }   // (however it got here, she is gone and it is open)
    go('second'); S.fell = 0; S.n0 = enemies.length;
    const w = gateSpots(); if (w) for (const q of G.spawnQueue) if (!q.at) q.at = () => V3(rand(-w.w * 0.36, w.w * 0.36), 0, w.z + rand(1.4, 3.2));
  }
});
function gate(open, now){ S.gate = open; swingGate(open, now); tell('gate', [open, now ? 1 : 0]); S.tellT = 1.2; }
onTold('gate', ([open, now]) => swingGate(open, !!now && gateOpenness() !== open));

// once a frame, every screen (main.js), on the fight's own clock
export function updateSteps(dt){
  stepGate(dt);
  if (S.st === 'off' || follows()) return;
  if (!here()) return clearSteps();
  if (!(dt > 0)) return;
  S.t += dt; if ((S.tellT -= dt) <= 0){ S.tellT = 1.2; tell('gate', [S.gate, 1]); }
  if (STATES[S.st]) STATES[S.st](dt);
}
const STATES = {
  // THE FIRST OF THEM: she watches your guard, and keeps count
  first(dt){
    joke(dt);
    const up = enemies.filter(e => !e.dead && !e.converted && !e.t.beast).length, more = G.spawnQueue.some(q => !q.held);
    if (S.bigQ && !more && up <= 1){ S.bigQ.held = false; S.bigQ = null; }
    if (S.big && S.big.state !== 'spawn' && !S.big.dead){ const a = her(); if (a && a.state !== 'down') go('one'); else { S.big.hpFloor = 0; go('tail'); } }
    else if (S.big && S.big.dead) go('tail');
  },
  // ONE, TWO: she goes to it, and the big one has eyes for nobody else
  one(dt){
    const e = S.big, a = her(); if (!e || e.dead || !a || a.state === 'down') return loose();
    const p = e.group.position, q = a.group.position, d = Math.hypot(p.x - q.x, p.z - q.z), reach = 2.1 * (e.group.scale.x || 1);
    if (d > reach + 0.7 && S.t < 7){ a.hand = null; a.hand = (a, h) => { handWalk(a, p.x, p.z, 7.5, h); }; return; }
    // (it is stopped where it stands for as long as she is at it)
    e.state = 'stagger'; e.st = 1; e.stumble = 0; e.openUntil = 0; S.k = 0; S.cutT = 0.05; go('two');
    a.hand = (a) => { const f = Math.atan2(p.x - a.group.position.x, p.z - a.group.position.z); a.group.rotation.y = f; return { e: S.big && !S.big.dead ? S.big : null, face: f }; };
  },
  two(dt){
    const e = S.big, a = her(); if (!e || e.dead || !a || a.state === 'down') return loose();
    e.state = 'stagger'; e.st = Math.max(e.st, 0.6); const p = e.group.position;
    S.cutT -= dt;
    if (S.k < 2 && S.cutT <= 0){
      heroCut(a, S.k, S.k ? 'left' : 'right'); lines([[ILSA, D.third.calls[S.k]]], { front: true }); S.cutT = S.k ? 0.4 : 0.62; S.hitT = 0.17; S.k++;
    }
    if (S.hitT > 0 && (S.hitT -= dt) <= 0){ const c = V3(p.x, p.y + 1.6, p.z); SFX.saberHit(c, 1); sparks(c, 0xbfe0ff, 10, 9, { life: 0.35, size: 0.35 }); e.flash = 0.15; e.stumble = 0.2; G.shake = Math.max(G.shake, 0.18); }
    if (S.k < 2 || S.cutT > 0) return;
    // yours: she steps out of it and stands there. One blow from anybody who is a hero is enough
    e.hpFloor = 0; e.hp = 1; e.st = D.third.open; e.openUntil = G.gt + D.third.open; e.openShown = e.openUntil; S.nag = 0;
    floater(V3(p.x, p.y + 2.5 * e.group.scale.y, p.z), D.third.word, '#ffe27a', 'key'); SFX.reward(1); lines([[ILSA, D.third.say]], { front: true });
    const back = Math.atan2(a.group.position.x - p.x, a.group.position.z - p.z), to = { x: p.x + Math.sin(back + 0.7) * 4.6, z: p.z + Math.cos(back + 0.7) * 4.6 };
    const watch = (from) => (m, h) => { const f = Math.atan2(p.x - m.group.position.x, p.z - m.group.position.z); if (from) handWalk(m, from.x, from.z, 3.4, h); m.group.rotation.y = f; return { face: f }; };
    a.hand = watch(to); const v = vael(); if (v && v.state !== 'down') v.hand = watch(null);   // (and Vael lets you have it too)
    go('yours');
  },
  yours(){
    const e = S.big; if (!e || e.dead || !enemies.includes(e)){ free(); lines([[ILSA, D.third.done]], { front: true }); return go('tail'); }
    if (S.t > D.third.nag && !S.nag){ S.nag = 1; lines([[ILSA, D.jokes.idle]], { front: true }); }
    if (S.t > D.third.open - 0.3){ e.hp = Math.max(1, Math.round(e.maxHp * 0.3)); loose(); }
  },
  // the wave is done with: Vael sends her off
  tail(dt){
    joke(dt); if (shared.levelPhase !== 'between' || G.wave - (G.waveFrom || 0) !== 1) return;
    const a = her(); if (!a) return go('quiet');
    shared.phaseT = Math.max(shared.phaseT, 1.2); if (S.t < 0.8 || a.state === 'down' && S.t < 5) return;
    lines(D.errand.lines); a.hand = (a, h) => { const p = playerPos(), q = a.group.position; if (Math.hypot(p.x - q.x, p.z - q.z) > 2.6) handWalk(a, p.x, p.z, 4.6, h); else a.group.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); return { face: a.group.rotation.y }; };
    go('sent');
  },
  sent(){ hold(); if (S.t > 1.5 && !commsBusy() || S.t > 12){ lines([D.errand.pass]); go('pass'); } },
  // she says it to your face, and goes. In at the foot of the tower, and nobody is with her
  pass(){
    hold(); const a = her(), w = gateSpots(); if (!a || !w) return go('quiet');
    if (S.t < 2.1) return; const [x, z] = [w.door.x, w.z + 1.6];
    if (!S.walks){ S.walks = 1; a.hand = (a, h) => { if (S.walks === 1){ if (handWalk(a, x, z, 6.4, h) < 0.4) S.walks = 2; } else if (handWalk(a, x, w.z - 1.2, 3.2, h, true) < 0.4 || a.group.position.z < w.z - 0.7) S.walks = 3; return { face: a.group.rotation.y }; }; }
    if (S.walks === 3 || S.t > 16){ S.walks = 0; removeSquadmate(a); go('quiet'); }
  },
  quiet(){ hold(); if (S.t < D.errand.quiet || commsBusy() && S.t < 8) return; gate(1); go('opening'); },
  opening(){
    hold(); if (S.t > 0.55 && !S.k2){ S.k2 = 1; lines(D.opened, { now: true }); }
    if (S.t < 2.3) return; S.k2 = 0; showBanner(D.banner[0], D.banner[1], 2.6); shared.phaseT = 0; go('second');
  },
  // the second wave, without her
  second(){
    if (S.mid || shared.levelPhase !== 'fighting' || S.t < 4) return;
    const left = enemies.filter(e => !e.dead && !e.converted).length + G.spawnQueue.length;
    if (left <= 4 && !commsBusy()){ S.mid = true; lines(D.mid); }
  },
};
const hold = () => { if (shared.levelPhase === 'between') shared.phaseT = Math.max(shared.phaseT, 1.2); };
function loose(){ free(); if (S.big){ S.big.hpFloor = 0; if (S.big.state === 'stagger') S.big.st = Math.min(S.big.st, 0.4); } go('tail'); }
// a word from her on what you have just done
function joke(){
  const a = her(); if (!a || a.state === 'down') return;
  const p = a.group.position;
  for (const e of enemies){ if (e.dead && !S.seen.has(e)){ S.seen.set(e, 1); if (Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < 3.4 && a.hb && G.gt - a.hb.lastCut < 0.7) S.hers++; } }
  if (S.jokes >= D.jokes.most || G.gt < S.jokeAt || commsBusy()) return;
  const par = G.stats ? G.stats.parries : 0;
  const k = !S.joked.hurt && player.lastHurt > S.hurt ? 'hurt' : !S.joked.parry && par > S.parries ? 'parry' : !S.joked.two && S.hers >= 2 ? 'two' : null;
  if (!k) return;
  S.joked[k] = true; S.jokes++; S.jokeAt = G.gt + D.jokes.gap; S.hurt = player.lastHurt; S.parries = par; lines([[ILSA, D.jokes[k]]]);
}
