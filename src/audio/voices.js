// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VOICES: who opens their mouth, and when. Every enemy has a voice (data/voices.js: a trooper's helmet radio, a droid's tin
// throat, a brute's growl, a boss's own), and this file listens to the fight for the moments they use it: one notices you,
// an officer shouts an order, somebody takes a hit, goes flying, goes down. Between times the radio murmurs, so a patrol
// round the corner is heard before it's seen.
//
// It works from what a foe is doing (its state, its health), not from calls all over the AI, so a co-op guest, whose foes
// are puppets of the host's, hears the same as everybody. Nothing here is a word, and nothing here is a warning: those are
// audio/warnings.js, and they're louder.

import { AE, play, tooSoon, focus, duck } from './engine.js';
import { bank } from './bank.js';
import { VOICE_SR } from './throat.js';
import { engine } from './sky.js';
import { G, enemies, player, shared } from '../state.js';
import { rand, clamp } from '../utils.js';
import { VOICES, BOSSES, bodyVoice, bossVoice, lineOf } from '../data/voices.js';

/* each line: how loud (g), how often anybody may say it (gap, s), how often the same one may speak again (own, s), and how
   far off it's still worth saying (far, m). keep: how many goes at it are written */
const SAY = {
  spot:   { g: 0.13, gap: 1.6,  own: 3,   far: 34, keep: 2 },
  chat:   { g: 0.08, gap: 2.4,  own: 5,   far: 26, keep: 3 },
  order:  { g: 0.19, gap: 0.5,  own: 1,   far: 45, keep: 2 },
  panic:  { g: 0.15, gap: 0.5,  own: 1.5, far: 34, keep: 2 },
  strike: { g: 0.11, gap: 0.35, own: 1.4, far: 16, keep: 2 },
  pain:   { g: 0.13, gap: 0.25, own: 1,   far: 26, keep: 3 },
  yell:   { g: 0.16, gap: 0.35, own: 2.5, far: 40, keep: 2 },
  die:    { g: 0.14, gap: 0.14, own: 0,   far: 36, keep: 3 },
  shout:  { g: 0.16, gap: 0.3,  own: 0.6, far: 45, keep: 2 },   // a line that's printed over a head
  roar:   { g: 0.31, keep: 2 },
  fall:   { g: 0.34, keep: 1 },
};
const B = bank('voice', VOICE_SR, (V, L, keep) => keep);

/* ---------- whose voice is it ---------- */
const known = new Map();   // id → { id, V, lines }
const voice = (id, make) => { let v = known.get(id); if (!v) known.set(id, v = { id, V: make(), lines: {} }); return v; };
const line = (v, k) => v.lines[k] || (v.lines[k] = lineOf(v.V, k));
const HERO = { jedi: 'officer', mando: 'mandalorian', trooper: 'clone' };   // a squadmate who is a hero (allies/hero-ally.js)
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h % 1000) / 1000; };
/* { v, rate } for a figure: a named one's own voice, else its body's, a touch higher or lower than the next one's */
function voiceFor(g, name, n){
  const u = g.userData, here = G.missionId + ':' + name, boss = BOSSES[here] ? here : BOSSES[name] ? name : null;
  if (boss) return { v: voice(boss, () => bossVoice(boss)), rate: 1 };
  const model = VOICES[u.model] ? u.model : HERO[u.hero] || 'officer', fem = !!(u.fem || (u.look && u.look.build === 'f')), bare = !!(u.bareHead && VOICES[model].fx.radio);
  const x = (name ? hash(name) : (n * 0.618) % 1) - 0.5;
  return { v: voice(model + (fem ? ' f' : '') + (bare ? ' bare' : ''), () => bodyVoice(model, fem, bare)), rate: 1 + x * (model === 'clone' ? 0.03 : name ? 0.24 : 0.16) };   // (the clones are all one man)
}
const nameOf = e => e === shared.boss ? (e.kind === 'mando' ? 'THE IRON MAGISTRATE' : 'DARTH VEXIS') : e.fin ? e.fin.def.name : e.warbringer ? 'THE WARBRINGER' : BOSSES[e.look] ? e.look : e.callName || '';
const minds = new WeakMap();   // who → what's remembered about them: their voice, when they last spoke, what they were doing
let count = 0;
function mind(who, name){
  let m = minds.get(who);
  if (!m) minds.set(who, m = { at: -9, ...voiceFor(who.group || who.g || who, name === undefined ? nameOf(who) : name, who.nid || ++count) });
  return m;
}

/* ---------- saying it ---------- */
const now = () => shared.AC.currentTime;
/* one voice says one line, at pos. o: { must (worth writing now, and a moment late, if it isn't ready), k (loudness), rate, L (a line of its own, with a key) }.
   False if it had to be let go */
function utter(v, k, pos, o = {}){
  const S = SAY[k];
  return B.play(v.id + ' ' + (o.key || k), [v.V, o.L || line(v, k), S.keep],
    { pos, g: S.g * (o.k || 1), rate: o.rate || 1, jit: 0.015, pri: k === 'chat' || k === 'strike' ? 0 : 1, verb: 0.08, reach: 13 }, !o.must, 0.4);
}
/* who: a foe, an escort or a bare figure (its group): if they're near enough, and nobody (they least of all) has just said the same */
function say(who, k, o){
  const g = who.group || who.g || who, p = g.position, S = SAY[k], pp = player.group.position, t = now(), m = mind(who);
  if (t - m.at < S.own || Math.hypot(p.x - pp.x, p.z - pp.z) > S.far || tooSoon('say ' + k, S.gap)) return;
  if (utter(m.v, k, { x: p.x, y: p.y + 1.8 * g.scale.y, z: p.z }, { rate: m.rate, ...o })) m.at = t;
}
/* any body's line, or any boss's (tools/sound-lab.html) */
export const sayAs = (name, k, pos) => utter(BOSSES[name] ? voice(name, () => bossVoice(name)) : voice(name, () => bodyVoice(name)), k, pos, { must: true });
/* have someone's lines written before they're wanted */
const warm = (who, lines) => { const m = mind(who); B.want(lines.map(k => [m.v.id + ' ' + k, [m.v.V, line(m.v, k), SAY[k].keep]])); };

const everyone = () => { const l = enemies.some(e => e.t.beast) ? enemies.filter(e => !e.t.beast) : enemies; return shared.boss ? [shared.boss, ...l] : l; };   // (a beast has a throat of its own: audio/beasts.js)
/* A ROAR (audio/sfx.js S.roar): a boss arriving, turning a phase on, coming at you (warn: on the warnings' bus, everything else
   steps back under it), or going down for good (last). who: which boss; without it, whoever is standing there */
export function roar(pos, warn, who, last){
  if (!AE.ready) return;
  who = who || standing(pos);
  const m = who ? mind(who) : { v: voice('heavy', () => bodyVoice('heavy')), rate: 1 }, k = last ? 'fall' : 'roar', V = m.v.V;
  const o = { pos: { x: pos.x, y: (pos.y || 0) + 2, z: pos.z }, bus: warn ? 'cue' : 'sfx', pri: 2, reach: 20 }, loud = warn ? 1.45 : 1;
  B.play(m.v.id + ' ' + k, [V, line(m.v, k), SAY[k].keep], { ...o, g: SAY[k].g * loud, rate: m.rate, jit: 0.02, verb: 0.3 }, false, 0.8);
  if (V.under){ const [f, f2, d, g] = V.under; play({ ...o, type: 'sine', f, f2, g: g * loud, a: 0.05, d: last ? d * 1.6 : d, panK: 0.3 }); }
  if (warn) focus(0.4, 0.4); else duck(0.25, 0.3);
  m.at = now() + 0.8; m.fell = last;
}
/* what's left in a boss struck down on his knees (boss/last-blow.js): a breath, not a roar */
export const lastBreath = who => { if (AE.ready) say(who, 'die', { must: true, k: 1.8 }); };
// somebody yelling as he comes at you
export const cry = who => { if (AE.ready) say(who, 'yell', { must: true, k: 1.2 }); };
function standing(p){
  let best = null, near = 3;
  for (const e of everyone()){ const d = e.group ? Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) : 9; if (d < near){ near = d; best = e; } }
  return best;
}

/* A LINE THAT'S PRINTED OVER A HEAD (fx/barks.js) is heard too, about as long as it reads. (Not your own hero's)
   pitch: × their voice's own, for a call whose height means something */
export function heard(group, text, name = '', pitch = 1){
  if (!AE.ready || group === player.group) return;
  const who = enemies.find(e => e.group === group) || group, m = who === group ? mind(who, name) : mind(who), n = clamp(Math.round(text.length / 10) * 2, 2, 6), key = 'shout' + n;
  if (!m.v.lines[key]) m.v.lines[key] = { ...line(m.v, 'order'), ds: undefined, n: [n, n], d: [0.07, 0.16] };
  say(who, 'shout', { must: true, key, L: m.v.lines[key], rate: m.rate * pitch });
}

/* ---------- listening to the fight (audio/director.js, every frame) ---------- */
const droid = m => m.v.V.steps || /^(magna|VX)/.test(m.v.id);
let murmur = 3;
export function updateVoices(dt){
  const pp = player.group.position; let calm = null, near = 0;
  for (const e of everyone()){
    if (!e.group || (e.dummy && !e.sparring)) continue;
    const m = mind(e);
    if (m.hp === undefined){   // just arrived
      Object.assign(m, { hp: e.hp, state: e.state, dead: e.dead, fresh: true });
      warm(e, ['spot', 'pain', 'die', 'yell', 'chat', ...(e.t && e.t.ranged ? [] : ['strike']), ...(e === shared.boss || e.fin ? ['roar', 'fall'] : [])]);
      if (e.t && e.t.fly) engine(e.group, 'jetpack', { bus: 'sfx', power: () => e.t.fly && !e.dead && !FLOORED[e.state] ? 1 : 0 });   // (a jet trooper is heard hovering)
      continue;
    }
    if (e.dead){
      if (!m.dead && !m.fell) say(e, e.t && e.t.fly && e.group.position.y > 1.5 && !droid(m) ? 'yell' : 'die', { must: true });
      m.dead = true; continue;
    }
    const was = m.state, lost = (m.hp - e.hp) / Math.max(1, e.maxHp), unaware = !!(e.patrol && !e.patrol.alert);
    m.dead = false; m.state = e.state; m.hp = e.hp;
    if (lost > 0.05 && Math.random() < 0.35 + lost) say(e, 'pain');
    if (m.unaware && !unaware) say(e, 'spot', { must: true });
    m.unaware = unaware;
    if (e.state !== was) turned(e, m, was);
    const alight = e.fireT > G.gt, running = e.routT > G.gt;
    if (alight && !m.alight && !droid(m) && Math.random() < 0.7) say(e, 'yell');
    if (running && !m.running && Math.random() < 0.5) say(e, 'panic');
    m.alight = alight; m.running = running;
    // one of those with nothing better to do, for the murmur
    if ((unaware || e.state === 'chase' || e.state === 'recover') && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < SAY.chat.far && Math.random() * ++near < 1) calm = e;
  }
  if ((murmur -= dt) <= 0 && calm){ say(calm, 'chat'); murmur = calm.patrol && !calm.patrol.alert ? rand(2.5, 5) : rand(3.5, 8) / Math.min(1.6, 1 + near * 0.08); }
  escort(dt);
}
/* a foe has just started doing something else */
const SWINGS = { windup: 1, lungewind: 1, leapwind: 1 }, FLOORED = { ragdoll: 1, knockdown: 1, fade: 1 };
function turned(e, m, was){
  const s = e.state;
  if (was === 'spawn'){ if (m.fresh && !m.unaware && Math.random() < 0.6) say(e, 'spot'); m.fresh = false; }
  else if (s === 'fuse') say(e, 'yell', { must: true });   // a saboteur, armed, and running at you
  else if (s === 'ragdoll'){ if (e.vel && Math.hypot(e.vel.x, e.vel.y, e.vel.z) > 7 && Math.random() < 0.75) say(e, 'yell'); }
  else if (s === 'grasped'){ if (Math.random() < 0.6) say(e, 'yell'); }
  else if (s === 'yield') say(e, 'panic');
  else if (SWINGS[was] && !(e.t && e.t.ranged) && s !== 'stagger' && s !== 'chase' && Math.random() < 0.45) say(e, 'strike');
}
/* a droid you're walking home (game/mission.js) talks to itself the whole way, and squeals when it's hit */
function escort(dt){
  const v = shared.walking;
  if (!v || !v.g.parent || !v.g.visible) return;
  const m = mind(v, '');
  if (m.hp === undefined){ m.hp = v.hp; m.next = rand(1, 3); warm(v, ['chat', 'spot', 'pain']); }
  if (v.hp < m.hp) say(v, v.hp > 0 ? 'pain' : 'die', { k: 1.3 });
  m.hp = v.hp;
  if ((m.next -= dt) <= 0){ m.next = rand(3.5, 8); say(v, Math.random() < 0.75 ? 'chat' : 'spot', { k: 1.4 }); }
}
export const voicesMade = B.made;
