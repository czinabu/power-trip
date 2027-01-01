// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB'S QUESTLINE, as it is kept: what this save file still has to do in each hub. game/hub-welcome.js walks the hero
// through it, ui/questline.js draws it top right.
//   · THE STARTER QUESTLINE (data/hub-welcome.js `tour`): a few stations to find and then the first run. It opens with the
//     welcome, any step can be done first, and it closes as that run sets off (training and the sandbox aren't it).
//   · WHAT IS NEW AT HOME after that (game/hub-news.js, game/hub-growth.js): each thing the story opens is a step, and
//     stays on the list until the hero has been to it. NEWS_TUNE.most at once; the rest stay untold until there is room.
// Saved per hub, in the save file (sw_hubquest_<hub>: engine/save-files.js). A file welcomed before this existed has no
// starter questline to finish, and game/hub-news.js already counts what it had open as known: it sees only what is new.

import { HUBS } from '../data/hub.js';
import { NEWS, NEWS_TUNE } from '../data/hub-news.js';
import { takeNews, newsStands } from './hub-news.js';
import { homeSpot } from './home-folk.js';

const key = (hub) => 'sw_hubquest_' + hub;
const stationIn = (hub, wing, id) => { const w = HUBS[hub] && HUBS[hub].wings[wing]; return w && (id === 'out' && w.out || w.stations.find(s => s.id === id) || homeSpot(hub, wing, id)); };   // (homeSpot: somebody the story brought home)
// (a step kept from before the temple's way out was the hall's own door: it leads there now)
const moved = (hub) => (n) => { const N = n && n.station !== 'out' && NEWS.find(N => N.out && N.id === n.id), w = N && Object.keys(HUBS[hub].wings).find(w => HUBS[hub].wings[w].out); return w ? { ...n, wing: w, station: 'out', say: N.say[hub] || n.say } : n; };
// { first: the starter steps done so far, or null when it isn't open · news: [{ id, wing, station, task, say }] still to do }
function read(hub){
  let q = null; try { q = JSON.parse(localStorage.getItem(key(hub))); } catch(e){}
  if (!q || typeof q !== 'object') q = {};
  return { first: Array.isArray(q.first) ? q.first : null, news: Array.isArray(q.news) ? q.news.map(moved(hub)).filter(n => n && n.task && stationIn(hub, n.wing, n.station) && newsStands(n.id)) : [] };
}
function write(hub, q){ try { localStorage.setItem(key(hub), JSON.stringify(q)); } catch(e){} }

/* ---------- the starter questline ---------- */
export const firstSteps = (hub) => read(hub).first;
export function openFirst(hub){ const q = read(hub); q.first = []; write(hub, q); }
export function closeFirst(hub){ const q = read(hub); if (q.first){ q.first = null; write(hub, q); } }
export function firstDone(hub, station){ const q = read(hub); if (q.first && !q.first.includes(station)){ q.first.push(station); write(hub, q); } }

/* ---------- what is new at home ---------- */
export const newsSteps = (hub) => read(hub).news;
// home from a run: whatever has newly opened joins the list, as far as there is room
export function gatherNews(hub){
  const q = read(hub); let at = 0;   // (the newest first: it is what this trip home has to show, data/way-home.js)
  while (q.news.length < NEWS_TUNE.most){ const n = takeNews(q.news.filter(n => /^p:/.test(n.id)).length < NEWS_TUNE.people); if (!n) break; q.news.splice(at++, 0, n); }
  write(hub, q);
}
export function newsDone(hub, id){ const q = read(hub); q.news = q.news.filter(n => n.id !== id); write(hub, q); }

export function forgetQuests(){ for (const h in HUBS) try { localStorage.removeItem(key(h)); } catch(e){} }   // (tests)
