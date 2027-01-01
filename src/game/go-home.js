// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOME BETWEEN MISSIONS (data/way-home.js): a chapter that ends a stretch of the story takes the hero home, and the next one
// starts from the marked spot where they landed. game/campaign.js nextChapter asks here as it is about to go on:
//   homeDue()       does the chapter just closed end at home? (not for a party, which goes straight on: its host can still pick
//                   the way home on the next card). If it does, the ship climbs away from that world and you say where to: home, or
//                   straight to the next mission (game/ship-trips.js leaveBy)
//   flyHome()       the run is kept as it stands and the hub comes up (ui/menus.js 'story-home'). G.homeDone says this chapter's
//                   trip has been made; it is saved with the run, so picking it up goes on to the next chapter, never back to the close
// THE SPOT is a station of the hub's own (act 'depart'), there while a story is waiting: one press and you are off, by ship (game/ship-trips.js).

import { G, asSix } from '../state.js';
import { WAY_HOME } from '../data/way-home.js';
import { HUBS } from '../data/hub.js';
import { storyHero, forHero, actTwoAt } from '../data/campaign.js';
import { stands } from './choices.js';
import { canResume, nextChapter, runPos } from './saved-runs.js';
import { net, connected } from '../net/session.js';

export const BY_SHIP = 'home';   // (G.hubArrive: in from a mission, not through a door. game/hub.js startHub)
const party = () => connected() || net.role === 'guest';
const wayOf = (story) => Object.hasOwn(WAY_HOME, story) ? WAY_HOME[story] : null;

export function homeDue(chapter){
  const W = chapter && wayOf(storyHero());
  return !!W && Object.hasOwn(W.after, chapter.id) && stands({ unless: (W.never || {})[chapter.id] }) && G.homeDone !== G.chapter && !G.coopGuest && !party();
}
export function flyHome(){ G.homeDone = G.chapter; window.dispatchEvent(new Event('story-home')); }
// where the hub puts a hero who has just flown in: { wing, at }, or null
export const landing = (hub = G.hubId) => Object.values(WAY_HOME).find(W => W.hub === hub) || null;

/* ---------- the story that waits at home ---------- */
// the hero's own story, left off somewhere, in the hub that is its home: { W, next, from }
function waiting(hub = G.hubId){
  const W = !asSix() && wayOf(G.hero), run = W && W.hub === hub && canResume() && !(net.role === 'guest' && connected()) ? G.resumeRun : null;
  if (!run || run.tale) return null;
  const n = nextChapter(); return n && n.resume ? { W, next: n, from: run.closed && run.home ? run.chapterId : null, run } : null;
}
// (Act II opens on a pick of two, so until it is made there is no telling which comes next)
const titleOf = (w) => w.run.closed && !w.run.actTwo && runPos(w.run) + 1 === actTwoAt() ? '' : forHero(w.next.c.title, G.hero);
// what the guide says as you land from a mission, or null
// (words that go by what was chosen: `{ by: a choice, its answers, else }`, one inside another if it takes two)
const byStory = (v, run) => v && v.by ? byStory(v[(run.story || {})[v.by]] || v.else, run) : v || null;
export function homeGreeting(){ const w = waiting(); return w && w.from ? byStory(w.W.after[w.from], w.run) : null; }
// (the same for what is said on the way in: game/ship-trips.js)
export function homeWords(v){ const w = waiting(); return byStory(v, w ? w.run : {}) || []; }
// the questline's last step, as long as a story waits: { wing, id, task, say }
export function departStep(){
  const w = waiting(); if (!w) return null;
  const world = titleOf(w) && placeName(w.next.c.world);
  return { wing: w.W.wing, id: SPOT.id, task: world ? w.W.task + world : w.W.anywhere, say: w.W.late.includes(w.from) ? w.W.missionLate : w.W.mission };
}
// for the ship (game/ship-trips.js): the chapter the spot goes on to, { c, pick (Act II's pick comes first), late }, or null · and the
// one you are home from, or null
export function departTo(){ const w = waiting(); return w && { c: w.next.c, pick: !titleOf(w), late: w.W.late.includes(w.from) }; }
export function lastTrip(){ const w = waiting(); return w && w.from; }
// 'SALLOW REACH, A FERRY LANDING ON THE MUD' → Sallow Reach
const placeName = (world) => String(world).split(',')[0].toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/^The /, 'the ').replace(/'S\b/g, "'s");

const SPOT = { id: 'depart', act: 'depart', r: 2.4,
  get x(){ return landing('temple').spot[0]; }, get z(){ return landing('temple').spot[1]; },
  get sign(){ const { sign, at, spot } = landing('temple'); return { text: sign, w: 2.6, y: 3.1, ry: Math.atan2(at[0] - spot[0], at[1] - spot[1]) }; },
  get name(){ const w = waiting('temple'), t = w && titleOf(w); return t ? 'SET OFF: ' + t : 'SET OFF'; },
  when: () => !!waiting('temple') };
for (const W of Object.values(WAY_HOME)){ const S = HUBS[W.hub].wings[W.wing].stations; if (!S.some(s => s.id === SPOT.id)) S.push(SPOT); }
