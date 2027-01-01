// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARSHIP over Jedha (data/warship.js has the words, the lenses and the times; the mission: data/missions-boarding.js; the
// cradle itself: world/arenas/cradle.js). Two pieces of it are played here:
//
//   GUNS     while its couplings are being cut the ship fires on the temple: the reactor draws breath, a ring of light goes up it,
//            and the deck jumps. Fewer go off for each coupling cut, and after the last it is quiet. Nothing here can hurt you
//   CRADLE   an objective: walk up to the empty cradle, and it is a scene in your hands (game/in-hand.js)
//
// Co-op: the host counts, and says when a gun fires; every screen shows it for itself. The scene is every screen's.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { clamp, rand, V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { burst } from '../fx/particles.js';
import { groundAt } from '../world/collision.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { cradleGlow } from '../world/arenas/cradle.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { holdPoolLight, releasePoolLight, flashLight } from '../fx/lights.js';
import { makeBeacon, pulseMarker, setObjectiveHud, nearHero } from './objectives.js';
import { sceneBook, playInHand, inHand, clearInHand, handState } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, clearComms, commsBusy, dropComms } from './story.js';
import { youReach } from './shoulder.js';
import { tell, onTold, follows } from './story-wire.js';
import { dropWarship } from './film-warship.js';
import { DESTROYER_SPOTS } from '../world/arenas/destroyer.js';
import { GUNS, CRADLE, cradleBeats } from '../data/warship.js';
import { GUARD } from '../data/after-kast.js';

let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff };
export function bindWarship(api){ API = { ...API, ...api }; }
const TAG = 'warship', ID = 'cradle', FRESH = () => ({ on: false, st: '', t: 0, mark: null, next: GUNS.first, said: {}, shot: null, dark: 0, want: 0, hot: 0, heat: 0 });
let N = FRESH();
export const warshipState = () => N;
const ease = (cur, want, dt, up, down = up) => cur + clamp(want - cur, -down * dt, up * dt);
const DARK = { fill: 0.3, sun: 0.12, rim: 0.7, sky: 0.3, lamps: 0.12, near: 0.7, far: 0.8, fog: 0x0a0812 };

/* ---------- the guns ---------- */
// one salvo, on this screen: [how many, whether anything is said]
function fire(n){ if (N.shot) scene.remove(N.shot.g); N.shot = { n, t: 0, k: 0, g: breath() }; sfx(38, GUNS.charge, 'sawtooth', 0.05, 88); sfx(76, GUNS.charge, 'sine', 0.05, 180); }
onTold('warguns', (n) => { if (N.on) fire(n); });
let rings = null;
function breath(){
  rings ||= { geo: new THREE.TorusGeometry(3.5, 0.2, 6, 40).rotateX(Math.PI / 2), mat: new THREE.MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, fog: false }) };
  const g = new THREE.Group(), [x, z] = DESTROYER_SPOTS.reactor; for (let i = 0; i < 3; i++) g.add(new THREE.Mesh(rings.geo, rings.mat)); g.position.set(x, 0, z); scene.add(g); return g;
}
function stepShot(dt){
  const S = N.shot, was = S.t; S.t += dt; const k = S.t / GUNS.charge, [x, z] = DESTROYER_SPOTS.reactor;
  // it climbs the column, faster and brighter, and goes out at the top as they fire
  S.g.children.forEach((r, i) => { const u = clamp(k * 1.25 - i * 0.12, 0, 1); r.position.y = 0.6 + u * u * 24; r.scale.setScalar(1 - u * 0.14); }); rings.mat.opacity = k < 1 ? 0.25 + 0.75 * k : Math.max(0, 1 - (k - 1) * 4);
  for (let i = 0; i < S.n; i++){ const at = GUNS.charge + i * 0.34; if (was < at && S.t >= at){ const p = V3(x + (i - 1) * 6, 10, z - 6); SFX.boom(p, 0.95); sfx(52, 0.9, 'sine', 0.16, 24); flashLight(0xbfe8ff, 26, 60, p, 0.45); G.shake = Math.max(G.shake, 0.34 + S.n * 0.05);
    const me = playerPos(); for (let j = 0; j < 3; j++) burst(V3(me.x + rand(-6, 6), me.y + rand(6, 9), me.z + rand(-6, 6)), 0xb8c0cc, 8, 1.6, -1.5, 0.9); /* dust, out of the girders */ } }
  if (S.t > GUNS.charge + 1.4){ scene.remove(S.g); N.shot = null; }
}
function stepGuns(dt, s){
  const cut = s.cons.filter(c => c.done).length, left = s.cons.length - cut; if (!left || (N.next -= dt) > 0) return;
  N.next = GUNS.every[Math.min(cut, GUNS.every.length - 1)]; const n = GUNS.shots[Math.min(cut, GUNS.shots.length - 1)]; fire(n); tell('warguns', n);
  if (!N.said[cut] && GUNS.lines[cut] && !commsBusy()){   // (a word about this one, or none: never about one that is long past)
    N.said[cut] = true; N.say = { t: GUNS.charge + 1.3, line: GUNS.lines[cut] }; }
}

/* ---------- the empty cradle ---------- */
export const CRADLE_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0.1, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'go'; N.t = 0; const p = inFrame({ ...CRADLE.at, y: 0 }, 0, 0, CRADLE.mark); N.mark = API.mark(makeBeacon(p.x, p.z, groundAt(p.x, p.z, 1), API.color(), 1.5)); },
  update(o, s, dt){
    if (N.st === 'over') return true;
    N.t += dt;
    if (N.st === 'scene'){ if (inHand() !== ID && N.t > 0.5) N.st = 'over'; return false; }
    const [x, z] = cradleSpot(), h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
    setObjectiveHud({ kicker: API.kick(), title: CRADLE.hud.title, status: CRADLE.hud.status + (d > 6 ? ' · ' + Math.round(d) + ' M' : ''), frac: null });
    pulseMarker(N.mark, dt, G.gt); N.mark.userData.beam.visible = d > 15;   // (it stands right in front of him)
    if (d > CRADLE.near) return false;
    API.unmark(N.mark); N.mark = null; N.st = 'scene'; N.t = 0; clearComms(); setObjectiveHud(null);
    if (!playInHand(ID, G.hero)) N.st = 'over';
    return false;
  },
};
export const cradleSpot = () => { const { x, z, yaw } = CRADLE.at; return [x + Math.sin(yaw) * CRADLE.mark, z + Math.cos(yaw) * CRADLE.mark]; };
export const cradleFrac = () => N.st === 'scene' ? 0.5 : 0;

sceneBook(ID, (hero, S) => {
  const A = { ...CRADLE.at, y: groundAt(CRADLE.at.x, CRADLE.at.z + Math.cos(CRADLE.at.yaw), 1) }, C = CRADLE, hand = inFrame(A, ...C.hand).clone(), rest = inFrame(A, 0.98, 1.72, 0.26).clone();
  let light = null, woke = false, k = 0;
  const now = (late) => late < 0.4;
  return {
    D: { beats: cradleBeats(hero), shots: C.shots, gap: C.gap, you: C.you, party: C.party, out: C.out }, A,
    begin(){ light = holdPoolLight(0x9a6aff, 0, 9); if (light) inFrame(A, 0.1, 2.3, 1.1, light.position); N.want = 0.45; },
    act(what, late){
      if (what === 'wake'){ woke = true; N.want = 0.8; if (now(late)){ sfx(44, 2.4, 'sine', 0.12, 36); C.tune.forEach(([t, f]) => setTimeout(() => { sfx(f, 0.7, 'sine', 0.09, f * 0.995); sfx(f / 2, 0.8, 'triangle', 0.05, f / 2); }, 350 + t * 1000)); } }
      if (what === 'out'){ woke = false; N.want = 1; N.hot = 0; if (now(late)){ sfx(120, 1.6, 'sawtooth', 0.09, 22); SFX.knock(hand, 'metal', 0.5); } }
    },
    step(dt){
      const T = handState(), b = T.P && T.P.beats[T.i], held = !!b && b.ask === 'hollow', in_ = held ? S.fill : woke ? 1 : 0;
      // his voice is in the light: it swells with what he says
      N.hot = woke ? (S.speaker === 'DARTH KHAREL' ? 0.62 + 0.3 * Math.sin(S.t * 7.3) * Math.sin(S.t * 3.1) : 0.35) : held ? in_ * 0.25 : 0;
      if (light) light.intensity = ease(light.intensity, woke ? 3 + N.hot * 5 : held ? 1.6 * in_ : 0, dt, 9, 26);
      k = ease(k, held || woke ? 1 : 0, dt, 2.4); if (S.mine) youReach(k > 0.02 ? rest.clone().lerp(hand, in_) : null, { lean: 0.05 + 0.08 * in_, look: S.speaker === 'DARTH KHAREL' || T.shot === 'him' ? inFrame(A, 0, 3.7, -0.1) : T.shot === 'hand' ? hand : null });
    },
    end(){ player.touch = null; if (light) releasePoolLight(light); N.want = 0; N.hot = 0; N.dead = true; },
  };
});

/* ---------- every screen, every frame ---------- */
const here = (def) => def && def.id === 'gate-warship';
export function updateWarship(dt, def, i, s, live){
  if (!here(def)) return;
  if (!G.cutscene) dropWarship();   // (the opening's own: seen, or gone past)
  const o = def.objectives[i] || {}; N.on = true; N.heat += dt;
  if (live && o.kind === 'sabotage' && s && s.cons && !follows()) stepGuns(dt, s);
  if (N.shot) stepShot(dt);
  if (o.kind !== 'sabotage' && !N.told){ N.told = true; N.say = null; dropComms(TAG); }   // (nobody talks about guns that have stopped)
  if (N.say && (N.say.t -= dt) <= 0){ comms([{ who: GUARD, say: N.say.line }], { tag: TAG }); N.say = null; }
  if (o.kind === 'hold') N.dead = true;
  // the light goes down for him, and comes back by itself
  const S = N.shot, draw = S ? S.t < GUNS.charge ? 0.9 * (S.t / GUNS.charge) ** 2 : Math.max(0, 0.9 - (S.t - GUNS.charge) * 2.4) : 0;   // (and for the guns, which drink it)
  if (N.dark > 0 || N.want > 0 || draw > 0){ if (!N.mood){ N.mood = true; setMood(DARK); } N.dark = ease(N.dark, N.want, dt, 1.1, 0.5); MOOD.k = Math.max(N.dark, draw); if (!N.dark && !N.want && !(draw > 0)){ N.mood = false; setMood(null); } }
  cradleGlow(N.dead ? 0 : inHand() === ID ? 0.9 : 0.42 + 0.16 * Math.sin(N.heat * 1.7), N.hot);
}
export function clearWarship(){
  if (inHand() === ID) clearInHand();
  dropWarship(); dropComms(TAG); if (N.mark) API.unmark(N.mark); if (N.shot) scene.remove(N.shot.g); if (N.mood) setMood(null); N = FRESH();
}
export function skipWarship(kind){ if (kind !== 'cradle') return false; if (inHand() === ID) clearInHand(); N.st = 'over'; N.dead = true; dropComms(TAG); return true; }
