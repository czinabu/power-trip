// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GARRISON OF KESH, off duty (data/zone-kesh.js HEARTHS, MEN, SIGHTS): some sixty clones sat up round their fires, who look at you and
// then look back at the fire, and do not raise a rifle; a few you can talk to; and the places worth finding, which each hero keeps in their
// own profile (game/profile.js noteZone 'looks').
//
// The men are two crowds, one draw each (fx/crowd.js): helmets on, helmets off. The ones who talk are real bodies, there only while somebody
// is near. Nothing here fights, so in a party every screen simply has its own: they stand and sit the same for everyone.

import * as THREE from 'three';
import { G, shared } from '../state.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { players } from '../player/players.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { S as SFX } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { motes } from '../fx/ink.js';
import { showBanner } from '../ui/banners.js';
import { HEARTHS, MEN, SIGHTS } from '../data/zone-kesh.js';
import { castFigure, stepFigure } from './cast.js';
import { EXTRAS, BODY, questStep } from './zone-quests.js';
import { KESH_QUESTS, AFTER } from '../data/kesh-quests.js';
import { startTurn, stopTurn, updateTurn, homeward } from './kesh-turn.js';
import { startNight, nightBegins, nightEnds, nightNow, updateNight, risen, seatsAsWere, helmets } from './kesh-night.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'kesh', FINE = [0.064, 0.042], COARSE = [0.1, 0.066], CLOSE = 10, SHOW = 56, NEAR = 46, REACH = 2.8, TURN = 7;
const COAT = { model: 'clone', color: 0xd2cec4, eye: 0x4a4e58, cloth: 0xa8742a, scale: 1, ranged: true, weapon: 'none' };   // (the Marshal's ochre, visors dark: nobody is looking through them for him any more)
const K = { on: false, root: null, level: null, t: 0, rows: [], men: [] };
export const keshNow = () => ({ on: K.on, men: K.men.map(m => ({ id: m.id, x: m.at[0], z: m.at[1], up: !!(m.F && m.F.g.visible) })), sat: K.rows.reduce((n, r) => n + r.at.length, 0), drawn: K.rows.filter(r => r.C && r.C.group.visible).length, home: homeward(), night: nightNow(), gone: gone(), found: Object.keys(zoneMemo(KEY).looks || {}) });   // (tests)

/* where each of them sits: round his fire on the logs and boxes drawn there (world/zones/kesh-look.js campfire), one in five up on his feet */
let seats = null;
function sitters(pieces){
  if (seats) return seats; seats = [[], []]; let n = 0;
  for (const p of pieces) if (p.t === 'campfire' && p.sit) for (let i = 0; i < p.sit; i++, n++){
    const a = (p.a || 0) + i / p.sit * Math.PI * 2, up = n % 5 === 3, d = up ? 3.6 : 2.62, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if ([...MEN.map(m => m.at), ...KESH_QUESTS.map(q => q.giver.at)].some(p => Math.hypot(p[0] - x, p[1] - z) < 1.5)) continue;
    seats[n % 3 ? 1 : 0].push({ x, z, yaw: a + Math.PI, up, k: n * 0.37 % 1, fire: p });
  }
  return seats;
}
const body = (bare) => () => { const g = buildEnemyMesh(bare ? { ...COAT, bare: 'clone', face: { style: 'crop', hair: 0x6a645c, beard: 'stubble', radio: false } } : COAT, { seed: 3, wear: 0.5, variant: bare ? 1 : 0 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); return g; };

export function startKesh(key, pieces){
  K.on = false; K.root = null; K.men = []; K.rows = []; stopTurn(); if (key !== KEY) return;
  Object.assign(K, { on: true, t: 0, level: shared.arenaLevel }); K.root = new THREE.Group(); K.root.name = 'kesh-men'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  K.rows = sitters(pieces).map((at, i) => ({ at, bare: !!i, C: null })); K.men = MEN.filter(m => !gone() || AFTER.say[m.id]).map(m => ({ ...m, ...(gone() ? { say: AFTER.say[m.id], jedi: null, mando: null, trooper: null } : null), F: null, n: 0, talkT: 0 }));
  // (the men's bodies are taken here, behind the loading screen: each is a freeze of its own the first time)
  for (const r of K.rows) for (const [id, n, cell] of [['C', r.at.length, COARSE], ['N', CLOSE, FINE]]){ r[id] = crowdOf(null, n, { body: body(r.bare), id: 'kesh' + r.bare, clips: FOLK_CLIPS, cell }); K.root.add(r[id].group); r[id].group.visible = false; }
  seatsAsWere(K.rows); startTurn(K.root, body(true), FINE); startNight(K.root, body, COARSE); helmets(K.rows, gone());
}

// they have gone: once the quest is done, for as long as this hero comes here
const gone = () => !!(zoneMemo(KEY).quests || {}).quiet;
BODY.clone = (g) => castFigure(g.name, { kind: 'foe', t: { ...COAT, ...(g.helm ? null : { bare: 'clone', face: { style: 'crop', hair: g.hair, beard: g.beard, radio: false } }) }, variant: 1 }, { scene: true, empty: true });
function man(m){
  const def = m.local ? { kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair: 'long', robe: 'outer' }, palette: { skin: 0x7a4a32, hair: 0xc8c4bc, robe: 0x8a4c38, tabard: 0xc88a34, tunic: 0xd8c8a8 }, build: { bulk: 0.88, shoulders: 0.92 } } }, scale: 0.95 }
    : { kind: 'foe', t: { ...COAT, ...(m.helm ? null : { bare: 'clone', face: { style: 'crop', hair: m.hair, beard: m.beard, radio: false } }) }, variant: 1 };
  const F = castFigure(m.who, def, { scene: true, empty: true }); F.g.position.set(m.at[0], groundAt(m.at[0], m.at[1], 3), m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F;
}
const nextLine = (m) => { const own = m[G.hero], L = own ? [own, ...m.say] : m.say, i = m.n++; return L[i % L.length]; };

EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY) return null; const me = playerPos(); let out = null, bd = REACH;
    for (const m of K.men){ const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z); if (d < bd){ bd = d; out = { words: 'TALK · ' + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }; } }
    for (const s of SIGHTS){ const d = Math.hypot(s.at[0] - me.x, s.at[1] - me.z); if (d < bd + 0.6){ bd = d; out = { words: s.label, tap: () => look(s) }; } }
    return out;
  },
  marks: () => K.on && G.zone === KEY ? SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], 1, s.at[1]), 0xffb060, 18, 1.2); }
  showBanner(s.title, s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND · ' + Object.keys(zoneMemo(KEY).looks).length + ' OF ' + SIGHTS.length : 'KESH' });
}

/* once a frame (game/valley.js) */
export function updateKesh(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return;
  const me = playerPos(), show = Math.hypot(me.x, me.z) < SHOW + 60; K.t += dt; let built = false; updateTurn(dt);
  const q = questStep('quiet'); if (q && q.i === 1) nightBegins(); else nightEnds(); updateNight(dt); const N = nightNow(), away = gone() || N.on; if (away) helmets(K.rows, gone() || N.t > 29 || N.end != null);
  for (const m of K.men){
    const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = d < TURN || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
  const heroes = players.filter(P => P.group).map(P => P.group.position);
  // the men at the fires: a coarse body for everybody, and a finer one for the CLOSE of them you are standing beside
  let seat = 0; const seats_ = K.rows.reduce((n, r) => n + r.at.length, 0);
  for (const r of K.rows){
    r.C.group.visible = r.N.group.visible = show; if (!show) continue; r.C.step(dt); if (r.N) r.N.step(dt); const slots = r.slots ||= new Array(CLOSE).fill(null);
    r.at.forEach((s, i) => { const c = (K.t * 0.06 + s.k) % 1, seen = heroes.some(h => Math.hypot(h.x - s.x, h.z - s.z) < TURN), d = Math.hypot(me.x - s.x, me.z - s.z);   // (somebody walks up: heads come up, and then go down again)
      let j = slots.indexOf(s); if (j >= 0 && d > 21){ slots[j] = null; r.N.hide(j); j = -1; } else if (j < 0 && d < 17 && r.N && (j = slots.indexOf(null)) >= 0) slots[j] = s;
      if (j >= 0) r.C.hide(i);
      if (away){ const w = N.on ? risen(s, seat++, seats_) : false; if (w === false){ if (j >= 0) r.N.hide(j); else r.C.hide(i); return; } if (w){ const B = j >= 0 ? r.N : r.C; B.set(j >= 0 ? j : i, w.x, 0, w.z, w.yaw, w.clip, w.d ? w.d / B.look.strides.walk : 0); return; } }
      (j >= 0 ? r.N : r.C).set(j >= 0 ? j : i, s.x, s.up ? groundAt(s.x, s.z, 1) : 0, s.z, s.yaw, s.up ? (c < 0.3 ? 'talk' : c < 0.7 ? 'stand' : 'look') : seen ? (c < 0.6 ? 'sit' : 'nod') : c < 0.35 ? 'sit' : 'nod', K.t * 0.6 + s.k); }); r.C.flush(); if (r.N) r.N.flush();
  }
}
