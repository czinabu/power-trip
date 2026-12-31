// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MISSIONS PAGE: picking MISSIONS on the main menu swaps the menu column for this page (like the customizer),
// so the menu itself keeps only the hero, the mode, the difficulty and BEGIN. The page shelves every story mission by
// story and act for the hero picked (data/mission-groups.js): a card each with its place, threat and a tick once this
// hero has won it, and the picked one spelled out under the list. BEGIN MISSION plays it; BACK (Esc, or B on a pad)
// goes back to the menu with the mission still picked, so BEGIN there plays it too.
// Keys: the arrows move between the open missions, Enter begins. A pad's focus ring walks the cards like any button.
// ARCADE (data/arcade.js) heads the page: a board of random contracts with no story, open to every hero from the start.
// SHUFFLE deals a new board; SURPRISE ME begins a random one straight away.
// ARCADE and each act fold under a header (arrow + progress): the act the player is on (and the picked mission's) opens,
// the rest stay shut, and a fold set by hand is remembered.

import { onFileSwitch } from '../engine/save-files.js';
import { G, asSix, recordOf } from '../state.js';
import { missionDone, missionTitle } from '../game/mission.js';
import { missionUnlocked, missionChapterNo } from '../game/sandbox-unlocks.js';
import { MISSIONS } from '../data/missions.js';
import { missionShelves, missionRank, missionShelf, missionForHero, onPageFor, STORIES } from '../data/mission-groups.js';
import { audioInit } from '../audio/sfx.js';
import { missionById, isArcadeId, arcadeBoard, newSeed, randomArcadeId, kindName, TWISTS, arcadeWins } from '../data/arcade.js';
import { SIDE_QUESTS, SIDE_PREFIX, SIDE_BY_ID, isSideId } from '../data/side-quests.js';
import { rankIndex, track, ladder } from '../game/profile.js';
import { sideLock, sideLockLine } from '../game/zone-gate.js';
import { mutatorById } from '../data/ngplus.js';
import { isRaidId, raidsOpen } from '../data/raids.js';
import { medalsOf } from '../game/profile.js';
import { medalPips, medalGoalsHtml, winWorth } from './medals-ui.js';
import { isRemixId, parseRemixId, remixIdFor, weeklyRemixId, REMIX_POOL } from '../data/remixes.js';
import { DECK } from '../data/twist-deck.js';
import { winPays, partName, partKind, partWords } from '../game/next-up.js';
import { svgIcon } from './icons.js';
import { staysHome } from '../allies/apprentice.js';
// a mission's signature twists (data/twist-deck.js: the arcade's, a remix's, a veteran call's), as tags on its card
const sigTags = (names) => (names || []).map(n => '<span class="msn-tag tw">' + n + '</span>').join('');
// a veteran side mission's mutators, as small coloured tags on its card
const mutTags = (ids) => (ids || []).map(id => { const m = mutatorById(id); return m ? `<span class="msn-tag mut" style="color:${m.col}">${m.name}</span>` : ''; }).join('');
import { overlay, isPickingState, refreshPicks, beginFromMenu, panelOpen, DIFF_NAME } from './menus.js';
import { factionOf, factionOfLook } from '../data/factions.js';
import { WAYS } from '../data/ways.js';
import { assignShelf, assignPress, leavePage, stepTag, goalRows, tileLine } from './assignments-ui.js';

const listEl = document.getElementById('mplist'), infoEl = document.getElementById('mpinfo');
const HEROES = () => ['jedi', 'mando', 'trooper'];
const HERO_NAME = { jedi: 'Jedi', mando: 'Mando', trooper: 'ARC' }, nameOf = (h) => recordOf(h) === 'six' ? 'Sith' : HERO_NAME[h];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export const placeOf = (m) => m.level.name.replace(/^(MISSION|TRIAL)\s*—\s*/, '');
// a campaign trial joins the list once any hero has reached it in the campaign (won it there)
const trialSeen = (id) => !MISSIONS[id] || !MISSIONS[id].trial || HEROES().some(h => missionDone(id, h));
// a mission stays locked and unspoiled until the campaign has cleared it (game/sandbox-unlocks.js)
// a side mission (data/side-quests.js) opens at its rank, the same as at the temple's CALLS FOR AID stone
const sideOpen = (id) => !!SIDE_BY_ID[id] && !sideLock(SIDE_BY_ID[id]);   // (its chapter, its rank, or a veteran's beaten campaign: game/zone-gate.js sideLock)
// a remix opens once this hero has cleared its mission; the remix of the week, once the mission is unlocked at all (no spoilers)
const remixOpen = (id) => { const p = parseRemixId(id), m = p && missionById(id); return !!m && (p.week != null ? missionUnlocked(p.mid) : missionDone(p.mid, G.hero)); };
export const missionOpen = (id) => isRemixId(id) ? remixOpen(id) : isSideId(id) ? sideOpen(id) : isArcadeId(id) ? !!missionById(id) : isRaidId(id) ? !!missionById(id) && raidsOpen() : !!MISSIONS[id] && trialSeen(id) && missionUnlocked(id);   // the arcade is always open; a raid once Act IV is beaten (data/raids.js)
const shown = (id) => isRemixId(id) ? (() => { const m = missionById(id); return !!m && missionForHero(MISSIONS[m.source], G.hero); })() : isSideId(id) ? !!SIDE_BY_ID[id] && !asSix() : isArcadeId(id) || isRaidId(id) ? !!missionById(id) : MISSIONS[id] && onPageFor(MISSIONS[id], G.hero) && trialSeen(id);
export const missionPageOpen = () => overlay.classList.contains('mpage');

/* the page has two faces: the title screen's MISSIONS (side missions and the story's acts) and its ARCADE (the board
   of random contracts alone). _arcade is which one is up; the story face remembers its last pick for when the
   arcade had the mission */
let _arcade = false, _lastStory = null;
export const arcadePageOpen = () => missionPageOpen() && _arcade;
export function setMission(id){
  if (!shown(id)) id = Object.keys(MISSIONS).find(k => shown(k) && (!asSix() || missionOpen(k))) || Object.keys(MISSIONS).find(shown) || 'refuge';
  if (!isArcadeId(id) && !isRaidId(id)){ _lastStory = id; try { localStorage.setItem('sw_mission_story', id); } catch(e){} }
  G.missionId = id; try { localStorage.setItem('sw_mission', id); } catch(e){}
  for (const el of listEl.querySelectorAll('.msn')) el.classList.toggle('sel', el.dataset.mission === id);
  refreshInfo();
  refreshTile();
  refreshPicks();   // the headline (or the results screen's button and NEXT line) names the mission
}

/* ---------- what a win pays (game/next-up.js winPays) ---------- */
// on a card still to win: its rank XP where a won one has its tick, with a spark when the win earns a part too
const payTag = (id) => {
  const w = winPays(id), parts = w.parts.map(x => partWords(G.hero, x.row, x.part));
  return `<span class="mpay"${parts.length ? ` title="Earns: ${parts.join(', ').replace(/"/g, '&quot;')}"` : ''}>${parts.length ? svgIcon('spark') : ''}+${w.xp} ${track().unit.split(' ').pop()}</span>`;
};
// in the panel, under the goals: each part or rank this win brings, or the next part it counts toward
function prizeRows(w){
  const row = (cls, k, what) => `<div class="mpi-pay ${cls}"><b>${svgIcon('spark')}${k}</b><span>${what}</span></div>`, name = (x) => partName(G.hero, x.row, x.part);
  return (w.brings ? row('new', 'BRINGS YOU', w.brings.charAt(0).toUpperCase() + w.brings.slice(1) + ', who fights beside you and grows') : '') + w.parts.map(x => row('new', 'NEW ' + partKind(G.hero, x.row), name(x))).join('') + (w.rank ? row('new', 'NEW RANK', ladder()[w.rank].nm) : '') +
    (w.toward ? row('', 'COUNTS TOWARD', `${partWords(G.hero, w.toward.row, w.toward.part)} · ${w.toward.have + 1} of ${w.toward.need}`) : '');
}
const goalsBrings = (id) => { const w = winPays(id); return w.brings ? `<div class="mpi-medals">${prizeRows({ brings: w.brings, parts: [] })}</div>` : ''; };   // (a locked one worth reaching for)
// the corner of a card: locked, won, or what winning it pays
const mark = (id, open, won) => open && !won ? payTag(id) : `<span class="won">${open ? '✓' : '🔒'}</span>`;
const goalsHtml = (def, id) => { const w = winPays(id); return def.tale ? '' : medalGoalsHtml(def, medalsOf(id), w, goalRows(def, id) + prizeRows(w)); };

/* ---------- the ARCADE board ---------- */
// the board's seed stays put (a reload shows the same six) until SHUFFLE deals another
let boardSeed = 0;
const readBoard = () => { try { boardSeed = parseInt(localStorage.getItem('sw_arcade_board') || '0', 10) || 0; } catch(e){ boardSeed = 0; } };
readBoard(); onFileSwitch(readBoard);   // (another save file's board: engine/save-files.js)
if (!boardSeed) shuffleBoard(true);
function shuffleBoard(quiet){
  boardSeed = newSeed();
  try { localStorage.setItem('sw_arcade_board', String(boardSeed)); } catch(e){}
  if (!quiet){ const first = arcadeBoard(boardSeed)[0]; if (first) setMission(first.id); render(); }   // (the new board's first card, picked)
}
// a random contract (not necessarily one on the board), picked and begun
function surprise(){ setMission(randomArcadeId()); beginFromMenu(); }
const kindTags = (c) => [...new Set(c.kinds)].map(k => '<span class="msn-tag">' + kindName(k) + '</span>').join('');
const twistTag = (c) => c.twist ? '<span class="msn-tag tw">' + TWISTS[c.twist].name + '</span>' : '';
function arcCard(c){
  return `<div class="msn arc brk${c.id === G.missionId ? ' sel' : ''}" id="msn-${c.id.replace(':', '-')}" data-mission="${c.id}">
    <span class="mt"><span class="mtn">${c.title}</span>${twistTag(c)}${sigTags(c.sig)}${payTag(c.id)}</span>
    <span class="mw">${c.place}${sideTag(c)}</span><span class="mk">${kindTags(c)}</span>${pips(c.threat)}
  </div>`;
}
function arcadeShelf(){
  const board = arcadeBoard(boardSeed), picked = isArcadeId(G.missionId) && !board.some(c => c.id === G.missionId) ? missionById(G.missionId) : null;
  const won = arcadeWins(G.hero);
  return fold('arcade', true, 'mp-arcade open-always', `CHALLENGES<span class="mp-sub">random missions, no story</span>`, won ? won + ' won' : '',
    `<div class="mp-arcbtns"><div class="btn" data-arc="shuffle">⟳ SHUFFLE</div><div class="btn" data-arc="surprise">⚄ SURPRISE ME</div></div>
    <div class="mp-grid">${(picked ? [picked, ...board.slice(0, -1)] : board).map(arcCard).join('')}</div>`);
}

/* WHOSE TROOPS a mission sends (data/factions.js): a tag on a challenge's card when they aren't the Empire's, and a line in the
   details on how that side fights (always: a story mission of the Empire's has none) */
const sideOf = (def) => def ? factionOf(def.side || (factionOfLook(def.foeLook) || {}).key) : null;
const sideTag = (def) => { const f = sideOf(def), W = f && f.look && WAYS[f.look.way]; return W ? `<span class="msn-tag mut" style="color:${W.css}">VS ${f.short}</span>` : ''; };
const sideInfoLine = (def, always) => { const f = sideOf(def), W = f && f.look && WAYS[f.look.way]; return f && (W || always) ? ` <b${W ? ` style="color:${W.css}"` : ''}>${f.name}</b> ${f.how}.` : ''; };

// what each signature twist on a mission does, for its details: the twist's own banner line
function sigLine(def){
  if (!def) return '';
  const tws = (def.objectives || []).map(o => o.twist).filter(tw => tw && DECK[tw.kind] && (def.sig || []).includes(DECK[tw.kind].name));
  return tws.map(tw => { const l = tw.line && (tw.line[G.hero] || tw.line.jedi); return ' <b>' + DECK[tw.kind].name + ':</b> ' + (l || ''); }).join('');
}

/* ---------- the REMIXES shelf: cleared missions again, with a new twist and new foes, and the remix of the week ---------- */
function remixCard(id){
  const m = missionById(id); if (!m) return '';
  const open = missionOpen(id), won = missionDone(id, G.hero), wk = m.weekly;
  return `<div class="msn brk${open ? '' : ' locked'}${won && open ? ' won' : ''}${id === G.missionId ? ' sel' : ''}" id="msn-${id.replace(/:/g, '-')}" data-mission="${id}">
    <span class="mt"><span class="mtn">${open ? missionTitle(m.source) : '???'}</span><span class="msn-tag">${wk ? 'WEEKLY' : 'REMIX'}</span>${open ? sigTags(m.sig) : ''}${mark(id, open, won)}</span>
    <span class="mw">${open ? 'VS ' + m.faction : 'UNLOCK ITS MISSION FIRST'}</span>${open ? pips(missionRank(MISSIONS[m.source], G.hero)) + medalPips(medalsOf(id).m) : ''}
  </div>`;
}
function remixShelf(){
  const weekly = weeklyRemixId(), pool = REMIX_POOL().filter(m => missionForHero(m, G.hero));
  const open = pool.filter(m => missionDone(m.id, G.hero)).map(m => remixIdFor(m.id));
  const won = open.filter(id => missionDone(id, G.hero)).length;
  const cards = [weekly, ...open].filter(id => id && shown(id));
  const body = cards.length ? cards.map(remixCard).join('') : '';
  return fold('remix', isRemixId(G.missionId), 'mp-act', `REMIXES<span class="mp-sub">a cleared mission again: a new twist, new foes, medals of its own</span>`, won + '/' + pool.length,
    `<div class="mp-grid">${body}</div>${open.length < pool.length ? `<div class="mpi-b mp-note">Clear a mission to open its remix. ${pool.length - open.length} still to open.</div>` : ''}`);
}
function remixInfo(id){
  const m = missionById(id); if (!m || !infoEl) return;
  if (!missionOpen(id)){ infoEl.innerHTML = `<div class="mpi-t">REMIX<span class="msn-tag">LOCKED</span></div><div class="mpi-b">Unlock this mission in the campaign first.</div>`; return; }
  const src = MISSIONS[m.source], marks = HEROES().map(h => nameOf(h) + ' ' + (missionDone(id, h) ? '<span class="ok">✓</span>' : '<span class="no">–</span>')).join(' &nbsp;');
  infoEl.innerHTML = `<div class="mpi-t">${missionTitle(m.source)}<span class="msn-tag">${m.weekly ? 'REMIX OF THE WEEK' : 'REMIX'}</span>${sigTags(m.sig)}</div>
    <div class="mpi-w">${placeOf(src)} · VS ${m.faction}</div>
    <div class="mpi-b">${src.blurb.charAt(0).toUpperCase() + src.blurb.slice(1)}, against ${m.faction.toLowerCase()}.${sideInfoLine(m, true)}${sigLine(m)}${m.weekly ? ' Featured this week for every hero: a new one each Monday.' : ''}</div>${goalsHtml(m, id)}
    <div class="mpi-meta"><span>THREAT ${pips(missionRank(src, G.hero))}</span><span>${m.objectives.length} OBJECTIVE${m.objectives.length === 1 ? '' : 'S'}</span><span>ON ${DIFF_NAME[G.diff] || 'STANDARD'}</span><span class="mpi-won">${marks}</span></div>`;
}

/* ---------- the SIDE MISSIONS shelf: what the temple's CALLS FOR AID stone hands out ---------- */
function sideCard(q){
  const id = SIDE_PREFIX + q.slug, open = sideOpen(id), won = missionDone(id, G.hero);
  const need = sideLock(q);
  return `<div class="msn brk${open ? '' : ' locked'}${won && open ? ' won' : ''}${id === G.missionId ? ' sel' : ''}" id="msn-${id.replace(':', '-')}" data-mission="${id}">
    <span class="mt"><span class="mtn">${q.title}</span><span class="msn-tag">${q.post ? 'VETERAN' : 'SIDE'}</span>${stepTag(id)}${mark(id, open, won)}</span>
    <span class="mw">${open ? q.place : need + ' TO UNLOCK'}</span>${open ? pips(q.threat) + medalPips(medalsOf(id).m) + mutTags(q.muts) + sigTags(q.sig && DECK[q.sig[1]] ? [DECK[q.sig[1]].name] : []) : ''}
  </div>`;
}
function sideShelf(){
  const won = SIDE_QUESTS.filter(q => missionDone(SIDE_PREFIX + q.slug, G.hero)).length;
  return fold('side', isSideId(G.missionId), 'mp-act', `SIDE MISSIONS<span class="mp-sub">calls for aid, from the temple</span>`, won + '/' + SIDE_QUESTS.length,
    `<div class="mp-grid">${SIDE_QUESTS.map(sideCard).join('')}</div>`);
}
function sideInfo(id){
  const q = SIDE_BY_ID[id]; if (!q || !infoEl) return;
  if (!sideOpen(id)){
    const need = sideLock(q);
    infoEl.innerHTML = q.post ? `<div class="mpi-t">${q.title}<span class="msn-tag">VETERAN</span></div><div class="mpi-b">A veteran's call: it opens once you have beaten this hero's campaign.</div>`
      : need && need.startsWith('CLEAR ') ? `<div class="mpi-t">${q.title}<span class="msn-tag">SIDE</span></div><div class="mpi-b">The Council hands this one out further into your story. ${sideLockLine(q)} to unlock it.</div>${goalsBrings(id)}`
      : `<div class="mpi-t">${q.title}<span class="msn-tag">SIDE</span></div><div class="mpi-b">The Council hands this one out at ${track().ranks[Math.min(q.rank, track().ranks.length - 1)].nm}. Rise in rank to unlock it.</div>`;
    return;
  }
  const marks = HEROES().map(h => nameOf(h) + ' ' + (missionDone(id, h) ? '<span class="ok">✓</span>' : '<span class="no">–</span>')).join(' &nbsp;');
  infoEl.innerHTML = `<div class="mpi-t">${q.title}<span class="msn-tag">${q.post ? 'VETERAN' : 'SIDE'}</span></div>
    <div class="mpi-w">${q.place}</div>
    <div class="mpi-b">${q.ask}${sideInfoLine(missionById(id))}${sigLine(missionById(id))}</div>${goalsHtml(missionById(id), id)}${q.muts && q.muts.length ? `<div class="mpi-b">MUTATORS: ${q.muts.map(id => { const m = mutatorById(id); return m ? `<b style="color:${m.col}">${m.name}</b> (${m.tip})` : ''; }).join(' · ')}</div>` : ''}
    <div class="mpi-meta"><span>THREAT ${pips(q.threat)}</span><span>${q.take.length} OBJECTIVE${q.take.length === 1 ? '' : 'S'}</span><span class="mpi-won">${marks}</span></div>`;
}

/* ---------- folding sections ---------- */
// ARCADE and every act fold under a header with an arrow and its progress (6/7). Until the player folds one by hand, the
// campaign act they're on and the picked mission's section open and the rest stay shut; a hand-set fold is
// remembered (per hero for the acts, since each hero's acts are their own)
let folds = {};
try { folds = JSON.parse(localStorage.getItem('sw_mp_folds') || '{}') || {}; } catch(e){ folds = {}; }
const foldKey = (k) => k === 'arcade' ? k : recordOf() + ':' + k;
const isOpen = (k, dflt) => { const v = folds[foldKey(k)]; return v === undefined ? !!dflt : !!v; };
function fold(key, dflt, cls, title, count, body, extra = ''){
  const open = key === 'arcade' || isOpen(key, dflt);   // (the arcade is a page of its own now: its board is always out)
  return `<div class="mp-sec ${cls}${open ? ' open' : ''}${extra}" data-fold="${key}">
    <div class="mp-fold" role="button" aria-expanded="${open}"><i class="mp-arrow"></i><span class="mp-ft">${title}</span><span class="mp-n">${count}</span></div>
    <div class="mp-body">${body}</div></div>`;
}
function toggleFold(sec){
  const open = !sec.classList.contains('open');
  sec.classList.toggle('open', open); sec.querySelector('.mp-fold').setAttribute('aria-expanded', open);
  folds[foldKey(sec.dataset.fold)] = open;
  try { localStorage.setItem('sw_mp_folds', JSON.stringify(folds)); } catch(e){}
}
/* ---------- the page ---------- */
const pips = (n) => '<span class="mthreat" title="Threat ' + n + ' of 5">' + [1, 2, 3, 4, 5].map(i => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '</span>';
function card(m){
  const open = missionOpen(m.id), won = missionDone(m.id, G.hero), ch = missionChapterNo(m.id);
  const tags = open ? (m.squad ? '<span class="msn-tag">SQUAD</span>' : '') + (m.trial ? '<span class="msn-tag">TRIAL</span>' : '') : '';
  return `<div class="msn brk${open ? '' : ' locked'}${won && open ? ' won' : ''}${m.id === G.missionId ? ' sel' : ''}" id="msn-${m.id}" data-mission="${m.id}">
    <span class="mt"><span class="mtn">${open ? missionTitle(m.id) : '???'}</span>${tags}${stepTag(m.id)}${mark(m.id, open, won)}</span>
    <span class="mw">${open ? placeOf(m) : (ch ? 'COMPLETE ' + ch + ' TO UNLOCK' : 'LOCKED')}</span>${open ? (m.tale ? '' : pips(missionRank(m, G.hero)) + medalPips(medalsOf(m.id).m)) : ''}
  </div>`;
}
function render(){
  for (const t of document.querySelectorAll('#mpheroes span')){
    t.classList.toggle('on', t.dataset.h === recordOf());
  }
  const shelves = missionShelves(G.hero);
  if (_arcade){ listEl.innerHTML = arcadeShelf(); if (!shown(G.missionId)) setMission(G.missionId); else refreshInfo(); return; }
  listEl.innerHTML = (asSix() ? '' : assignShelf(missionOpen)) + remixShelf() + (asSix() ? '' : sideShelf()) + shelves.map((s, si) => {
    const acts = s.groups.map((g, ai) => {
      const ms = g.missions.filter(m => trialSeen(m.id));
      const open = ms.filter(m => missionOpen(m.id)), won = open.filter(m => missionDone(m.id, G.hero)).length;
      return { g, ai, ms, open: open.length, won };
    }).filter(a => a.ms.length);
    if (!acts.length) return '';
    // the act the player is on: the first with an open mission still to win, else the last one they can play
    const cur = acts.find(a => a.won < a.open) || [...acts].reverse().find(a => a.open) || acts[0];
    const groups = acts.map(a => {
      const shut = !a.open, done = !shut && a.won === a.ms.length;
      const count = shut ? '🔒 ' + a.ms.length : (done ? '✓ ' : '') + a.won + '/' + a.ms.length;
      const dflt = (si === 0 && a === cur) || a.ms.some(m => m.id === G.missionId);   // the main story's current act, and the picked mission's
      return fold(s.id + ':' + a.ai, dflt, 'mp-act', a.g.title || s.title, count,
        `<div class="mp-grid">${a.ms.map(card).join('')}</div>`, (shut ? ' shut' : '') + (done ? ' done' : ''));
    }).join('');
    const head = acts.length > 1 || acts[0].g.title ? `<div class="sec-label mp-storyh">${s.title}</div>` : '';   // (a one-shelf story's fold says it already)
    return `<div class="mp-story${head ? '' : ' solo'}">${head}${groups}</div>`;
  }).join('');
  if (!shown(G.missionId)) setMission(G.missionId); else refreshInfo();
}
function refreshInfo(){
  if (isRemixId(G.missionId)) return remixInfo(G.missionId);
  if (isSideId(G.missionId)) return sideInfo(G.missionId);
  if (isArcadeId(G.missionId)) return arcadeInfo(missionById(G.missionId));
  if (isRaidId(G.missionId)){ const r = missionById(G.missionId); if (r && infoEl) infoEl.innerHTML = `<div class="mpi-t">${r.title}<span class="msn-tag">RAID</span></div><div class="mpi-w">${r.place}</div><div class="mpi-b">Played from the raid table at the temple, the citadel or the covert.</div>`; return; }
  const m = MISSIONS[G.missionId]; if (!m || !infoEl) return;
  if (!missionOpen(m.id)){
    const ch = missionChapterNo(m.id);
    infoEl.innerHTML = `<div class="mpi-t">LOCKED MISSION</div><div class="mpi-b">Clear ${ch ? ch.toLowerCase().replace(/^c/, 'C') : 'its chapter'} in the campaign to unlock this mission.</div>`;
    return;
  }
  const s = missionShelf(m, G.hero), story = STORIES.find(x => x.id === s.story);
  const where = placeOf(m) + (story ? ' · ACT ' + ROMAN[s.act] : '') + (missionChapterNo(m.id) && s.story === 'campaign' ? ' · ' + missionChapterNo(m.id) : '');
  const marks = HEROES().map(h => nameOf(h) + ' ' + (missionDone(m.id, h) ? '<span class="ok">✓</span>' : '<span class="no">–</span>')).join(' &nbsp;');
  const n = m.objectives.length;
  infoEl.innerHTML = `<div class="mpi-t">${missionTitle(m.id)}${m.squad ? '<span class="msn-tag">SQUAD</span>' : ''}${m.trial ? '<span class="msn-tag">TRIAL</span>' : ''}</div>
    <div class="mpi-w">${where}</div>
    <div class="mpi-b">${m.blurb.charAt(0).toUpperCase() + m.blurb.slice(1)}.${sideInfoLine(m)}${staysHome(m.id) ? ` <b>${staysHome(m.id)}.</b>` : ''}${m.alone ? ' <b>Played alone, outside a party.</b>' : ''}</div>${goalsHtml(m, m.id)}
    <div class="mpi-meta">${m.tale ? '<span>NO FIGHTING</span><span>ABOUT 5 MINUTES</span>' : `<span>THREAT ${pips(missionRank(m, G.hero))}</span><span>${n} OBJECTIVE${n === 1 ? '' : 'S'}</span><span>ON ${DIFF_NAME[G.diff] || 'STANDARD'}</span>`}${m.tale ? "" : `<span class="mpi-won">${marks}</span>`}</div>`;
}
function arcadeInfo(c){
  if (!c || !infoEl) return;
  const w = winPays(c.id);
  const steps = c.objectives.map(o => { const t = typeof o.title === 'object' ? (o.title[G.hero] || o.title.mando || o.title.jedi) : o.title; return kindName(o.kind) + ': ' + t.toLowerCase().replace(/(^|\s)\S/g, ch => ch.toUpperCase()); });
  infoEl.innerHTML = `<div class="mpi-t">${c.title}<span class="msn-tag">CHALLENGE</span>${twistTag(c)}${sigTags(c.sig)}</div>
    <div class="mpi-w">${c.place}</div>
    <div class="mpi-b">${steps.join(' &nbsp;›&nbsp; ')}.${c.twist ? ' <b>' + TWISTS[c.twist].name + ':</b> ' + TWISTS[c.twist].line : ''}${sideInfoLine(c)}${sigLine(c)}</div>
    <div class="mpi-medals"><div class="mpi-pay"><b>WIN IT</b><span>Every challenge pays, however many you win</span><em>${winWorth(w)}</em></div>${prizeRows(w)}</div>
    <div class="mpi-meta"><span>THREAT ${pips(c.threat)}</span><span>${c.objectives.length} OBJECTIVE${c.objectives.length === 1 ? '' : 'S'}</span><span>ON ${DIFF_NAME[G.diff] || 'STANDARD'}</span><span class="mpi-won">No story · any hero</span></div>`;
}
// the menu's MISSIONS tile: how many this hero has won, or the one picked
export function refreshTile(){
  const md = document.querySelector('#mode-mission .md'); if (!md) return;
  const ids = Object.keys(MISSIONS).filter(shown), won = ids.filter(id => missionDone(id, G.hero)).length;
  const nice = () => missionTitle(G.missionId).toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  const picked = G.modeSel === 'mission' && missionOpen(G.missionId), arc = isArcadeId(G.missionId);
  md.innerHTML = picked && !arc ? 'Picked: ' + nice() + ' · <span class="ok">change</span>'
    : (tileLine() || 'Story and side missions') + (won ? ' · ' + won + '/' + ids.length + ' <span class="ok">✓</span>' : '');
  // the title screen's ARCADE entry: the picked contract, else how many this hero has won
  const amd = document.querySelector('#mode-arcade .md'); if (!amd) return;
  const aw = arcadeWins(G.hero);
  amd.innerHTML = picked && arc ? 'Picked: ' + nice() + ' · <span class="ok">change</span>' : 'Random missions, no story, any hero' + (aw ? ' · ' + aw + ' won' : '');
}
// every tick and lock after progress changes, or the hero does
export function refreshMissionMark(){ render(); refreshTile(); }

// arc: the ARCADE face (left out, it follows the picked mission: a loaded arcade save, a temple station)
export function openMissionPage(arc = isArcadeId(G.missionId)){
  _arcade = !!arc;
  overlay.classList.add('mpage'); overlay.classList.toggle('mp-arc', _arcade);
  if (_arcade && !isArcadeId(G.missionId)){ const first = arcadeBoard(boardSeed)[0]; if (first) setMission(first.id); }
  else if (!_arcade && isArcadeId(G.missionId)) setMission(_lastStory || (() => { try { return localStorage.getItem('sw_mission_story'); } catch(e){ return null; } })());
  refreshPicks();   // BEGIN MISSION and the mission's name, not the first step's headline
  render();
  overlay.scrollTop = 0;
  // (an assignment, taken or offered, heads the page and is what it opens on: the picked mission is spelled out under the list anyway)
  const sel = listEl.querySelector('.msn.sel');
  if (listEl.querySelector('.mp-assign')) listEl.scrollTop = 0; else if (sel) sel.scrollIntoView({ block: 'nearest' });
}
export function closeMissionPage(){
  if (!missionPageOpen()) return;
  overlay.classList.remove('mpage', 'mp-arc'); leavePage();
  refreshPicks();
  refreshTile();
}

listEl.addEventListener('click', (e) => {
  const go = assignPress(e, missionOpen);   // (the assignment at the head of the page: ui/assignments-ui.js)
  if (go){ e.stopPropagation(); audioInit(); if (go !== 'draw') setMission(go); render(); refreshTile(); listEl.scrollTop = 0; return; }
  const b = e.target.closest('[data-arc]');
  if (b){ e.stopPropagation(); audioInit(); if (b.dataset.arc === 'shuffle') shuffleBoard(); else surprise(); return; }
  const f = e.target.closest('.mp-fold');
  if (f && f.parentElement.dataset.fold === 'arcade'){ e.stopPropagation(); return; }
  if (f){ e.stopPropagation(); audioInit(); toggleFold(f.parentElement); return; }
  const c = e.target.closest('.msn'); if (!c) return;
  e.stopPropagation(); audioInit(); setMission(c.dataset.mission);
});
listEl.addEventListener('dblclick', (e) => {
  const c = e.target.closest('.msn'); if (!c) return;
  e.stopPropagation(); setMission(c.dataset.mission); if (missionOpen(c.dataset.mission)) beginFromMenu();
});
document.getElementById('mpBack').addEventListener('click', (e) => { e.stopPropagation(); audioInit(); closeMissionPage(); });
// the page's hero tabs pick the hero exactly as the menu's cards do (the stand and every mark follow)
for (const t of document.querySelectorAll('#mpheroes span')) t.addEventListener('click', (e) => {
  e.stopPropagation(); const card = document.getElementById('hero-' + t.dataset.h); if (card) card.click();
});
// keys: Esc goes back; the arrows move between the open missions (nearest card that way); Enter begins
document.addEventListener('keydown', (e) => {
  if (!missionPageOpen() || !isPickingState() || overlay.style.display === 'none') return;
  if (panelOpen() || /\b(customizing|asktrain)\b/.test(overlay.className) || document.getElementById('armory')?.classList.contains('open')) return;
  if (e.key === 'Escape'){ closeMissionPage(); return; }
  const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (dir){
    e.preventDefault();
    const cards = [...listEl.querySelectorAll('.mp-sec.open .msn:not(.locked)')], cur = listEl.querySelector('.msn.sel');
    if (!cur){ if (cards[0]) setMission(cards[0].dataset.mission); return; }
    const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const c of cards){
      if (c === cur) continue;
      const b = c.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
      const main = dx * dir[0] + dy * dir[1], side = Math.abs(dir[0] ? dy : dx);
      if (main <= 4) continue;
      const s = main + side * 2.4; if (s < bs){ bs = s; best = c; }
    }
    if (best){ setMission(best.dataset.mission); best.scrollIntoView({ block: 'nearest' }); }
  } else if (e.key === 'Enter' && !e.repeat && missionOpen(G.missionId)){
    e.preventDefault(); e.stopImmediatePropagation(); document.getElementById('goText').click();
  }
});
