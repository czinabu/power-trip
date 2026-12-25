// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PLACES: the sound of wherever you are standing (data/soundscapes.js says what each map has, and why).
//   the air     two or three held beds with no direction, the winds in them rising and falling with the same breeze that
//               moves the capes, and with every gust you see cross the map (fx/ambient.js)
//   the calls   something in the distance now and then: audio/calls.js
//   the spots   the fires, generators and flags the arena's builder marked (world/spots.js): the nearest few have a voice,
//               placed where they stand. A crowd of braziers never takes them all
// Everything is on the ambience bus, so it steps back under a warning, a big hit and a heavy cut's charge like the rest.

import { AE, loop, place, warmNoise, noiseReady } from './engine.js';
import { call } from './calls.js';
import { BEDS, SOUNDSCAPES, SPOTS } from '../data/soundscapes.js';
import { breath, calm } from '../fx/wind.js';
import { G, player, shared } from '../state.js';
import { lampLevel } from '../world/lamps.js';
import { clamp, rand } from '../utils.js';

const MOST = 7, EACH = 2;   // spots with a held voice at once, and how many of those may be the same kind of thing
const P = { key: '', scape: null, beds: [], heard: [], from: null, next: 0, look: 0, t: 0, push: 0 };

/* which soundscape a map plays: its own, or its world's (an arena made up on the spot, or one somebody forgot) */
const OLD = { hall: 'destroyer' };   // (data/worlds.js `sound`: a warship's was called `hall`, which is also the Jedi terrace's layout)
export const scapeOf = (layout, sound) => SOUNDSCAPES[layout] ? layout : SOUNDSCAPES[OLD[sound] || sound] ? OLD[sound] || sound : 'temple';

const texturesOf = loops => loops.flatMap(l => (l.layers || []).map(y => y.noise)).filter(Boolean);
const oneOf = calls => { let sum = 0; for (const k in calls) sum += calls[k]; let r = Math.random() * sum; for (const k in calls) if ((r -= calls[k]) <= 0) return k; return Object.keys(calls)[0]; };

/* how hard it is blowing, 0..1 and a little over in a gust. late: seconds behind the breeze, so two winds never swell as one */
const blowing = late => { const p = player.group ? player.group.position : { x: 0, z: 0 }; return Math.min(1.4, (breath(p.x, p.z, late) - 0.1) / 0.9 + P.push); };
/* a held sound's level and pitch right now, from its wind and its swell */
function moved(spec, wind, out){
  let k = 1, f = 1;
  if (wind){ const w = blowing(spec.late || 0); k *= 1 - wind[0] + wind[0] * w * 1.5; f *= 1 + wind[1] * (w - 0.5) * 2; }
  if (spec.swell) k *= 1 - spec.swell[1] * (0.5 + 0.5 * Math.sin(P.t * Math.PI * 2 / spec.swell[0] + (spec.late || 0)));
  out.k = k; out.f = f;
}
const M = { k: 1, f: 1 };

function enter(key){
  for (const b of P.beds) b.h.stop();
  P.key = key; P.beds = []; P.scape = SOUNDSCAPES[key];
  for (const b of P.scape.beds){
    const [name, k] = Array.isArray(b) ? b : [b, 1], spec = BEDS[name];
    P.beds.push({ spec, lvl: spec.lvl * k, h: loop({ bus: 'amb', ...spec }) });
  }
  P.next = P.scape.every ? rand(1.5, P.scape.every[1]) : 1e9;
}

/* ---------- the spots ---------- */
const farOf = s => SPOTS[s.kind].far * Math.sqrt(s.size);
/* what a spot holds: a flag or a mast has nothing to say where the air is still (indoors) */
const heldBy = s => { const K = SPOTS[s.kind]; return !K ? [] : K.wind && calm() ? [] : K.loops || []; };
/* one that rides a moving thing goes with it (world/spots.js `on`). False once that has gone */
function carry(s){
  if (!s.on) return true;
  if (!s.on.visible || !s.on.parent) return false;
  const p = s.on.position; s.x = p.x; s.y = p.y + 2; s.z = p.z; return true;
}
/* how loud a spot is from d metres off: near full beside it, gone at `far` */
const fall = (d, far) => { const u = clamp(d / far, 0, 1); return (1 - u) * (1 - u) / (1 + d * 0.06); };
const away = s => { const p = player.group.position, dy = s.y - p.y; return Math.sqrt((s.x - p.x) ** 2 + (s.z - p.z) ** 2 + dy * dy * 0.3); };

function hush(v){ for (const l of v.held) l.h.stop(); }
function look(){
  const list = shared.spots || [];
  if (P.from !== list){   // a new arena: write its textures while nobody is listening yet
    for (const v of P.heard) hush(v);
    P.heard = []; P.from = list;
    warmNoise([...new Set(list.flatMap(s => texturesOf(heldBy(s))))]);
  }
  const near = [];
  for (const s of list){
    if (!SPOTS[s.kind] || !carry(s) || !(heldBy(s).length || SPOTS[s.kind].every)) continue;
    const d = away(s), far = farOf(s); if (d < far) near.push({ s, w: fall(d, far) * s.size });
  }
  near.sort((a, b) => b.w - a.w);
  const count = {}, keep = new Set();
  for (const { s } of near){
    if (keep.size >= MOST) break;
    if ((count[s.kind] = (count[s.kind] || 0) + 1) > EACH) continue;
    if (texturesOf(heldBy(s)).every(noiseReady)) keep.add(s);
  }
  P.heard = P.heard.filter(v => { if (keep.delete(v.s)) return true; hush(v); return false; });
  for (const s of keep){
    const K = SPOTS[s.kind];
    P.heard.push({ s, K, far: farOf(s), held: heldBy(s).map(l => ({ l, h: loop({ bus: 'amb', verb: 0.1, ...l }) })), next: K.every ? rand(0.4, K.every[1]) : 1e9 });
  }
}
function sound(v, dt){
  const { s, K } = v, here = carry(s), at = place(s), g = here ? fall(at.d, v.far) * Math.pow(s.size, 0.7) * (K.lit ? lampLevel() : 1) : 0;
  for (const { l, h } of v.held){
    moved(l, K.wind, M);
    h.set(l.lvl * g * M.k * (1 - 0.5 * at.shut), (l.filt.f || 1000) * M.f * (1 - 0.5 * clamp(at.d / v.far, 0, 1)) * (1 - 0.7 * at.shut), 0, 0.12);
    h.at(at.pan, 0.08);
  }
  if ((v.next -= dt) > 0) return;
  v.next = rand(K.every[0], K.every[1]);
  if (g > 0.03) call(oneOf(K.calls), { pos: s, reach: v.far * 0.3, verb: 0.35 }, (K.k || 1) * Math.pow(s.size, 0.7));
}

/* a gust sweeps the map (fx/ambient.js draws it): every wind, leaf and flag in earshot takes it */
export function gust(){
  if (!AE.ready) return;
  P.push = Math.max(P.push, 0.55);
  call('gust', { pan: rand(-0.5, 0.5), verb: 0.3 });
}

/* once a frame (audio/director.js) */
export function updatePlaces(dt, inWorld){
  P.t += dt;
  P.push *= Math.exp(-dt / 1.1);
  const key = inWorld ? scapeOf(shared.placeLayout, shared.arenaLayout) : 'menu';
  if (key !== P.key){
    const beds = SOUNDSCAPES[key].beds.map(b => BEDS[Array.isArray(b) ? b[0] : b]), want = texturesOf(beds);
    if (want.every(noiseReady)) enter(key); else warmNoise(want);
  }
  for (const b of P.beds){ moved(b.spec, b.spec.wind, M); b.h.set(b.lvl * M.k, b.spec.filt.f * M.f, 0, 0.5); }
  if ((P.look -= dt) <= 0){ P.look = 0.25; if (inWorld) look(); else if (P.heard.length){ P.heard.forEach(hush); P.heard = []; P.from = null; } }
  if (G.paused || !inWorld) return;
  for (const v of P.heard) sound(v, dt);
  if (P.scape && P.scape.every && (P.next -= dt) <= 0){
    P.next = rand(P.scape.every[0], P.scape.every[1]);
    call(oneOf(P.scape.calls), { pan: rand(-0.85, 0.85), verb: 0.55 }, rand(0.6, 1));
  }
}

/* what is sounding (tools/sound-lab.js, the smoke suites) */
export const placeInfo = () => ({ key: P.key, beds: P.beds.length, spots: P.heard.map(v => v.s.kind) });
