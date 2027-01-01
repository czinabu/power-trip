// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The hub's STATION PANEL (the temple's, the citadel's…) (game/hub.js): tap F at a station and its panel opens over the temple, holding the game still
// and freeing the cursor the way the sandbox panel does. Each station lists what it does: the Temple Map and the waystones
// travel to any wing (and show who is where in co-op), the Council Table launches the modes, the Training Wing's stations
// the training grounds, the sandbox and survival, the Archives the codex, your profile and the mission records, the Saber
// Forge the saber builder and the customizer.

import { G, shared, isGunner, asSix } from '../state.js';
import { renderer } from '../engine/renderer.js';
import { audioInit, S } from '../audio/sfx.js';
import { setStationOpener, setWayOut, goWing, hubWing, curHub, runLabel } from '../game/hub.js';
import { hubLaunch, hubSetOff, hubLaunchZone, hubToMenu, hubOpenPanel, survivalUnlocked, joinHostRun, goTemple, setHubPanelCloser, overlay } from './menus.js';
import { sandboxUnlocked } from '../game/sandbox.js';
import { canResume, gateRun, gateNext, savedChapter, sixSaved, sixOver, sixHostable } from '../game/saved-runs.js';
import { titled } from '../game/campaign.js';
import { gateOpen } from '../game/gate.js';
import { RAIDS, MODS, raidMods, raidIdFor, today, nextRotationIn, raidsOpen } from '../data/raids.js';
import { benchOf } from '../data/hero-benches.js';
import { earnProgress } from '../data/saber-parts.js';
import { profileOf, raidsWon, raidWonOn } from '../game/profile.js';
import { randomArcadeId } from '../data/arcade.js';
import { openMissionPage } from './missions-ui.js';
import { openCustomizer } from './customizer.js';
import { openBuilder, builderOpen } from '../game/ceremony.js';
import { openKitBench, kitBenchOpen } from './kitbench.js';
import { setCodex, codexOpen } from './codex-ui.js';
import { setProfile, profileOpen } from './profile-ui.js';
import { openCodex as openForms, formsOpen } from './forms-ui.js';
import { net, on, send } from '../net/session.js';
import { showBanner } from './banners.js';
import { coopRun } from '../net/run.js';
import { partnerWorlds, partnerSix } from '../net/partner.js';
import { hubLocal } from '../data/temple-link.js';
import { savedName } from '../net/names.js';
import { SIDE_QUESTS, SIDE_PREFIX, SIDE_BY_ID } from '../data/side-quests.js';
import { ZONES } from '../data/zones.js';
import { HUNT_SPOTS } from '../data/bounty-spots.js';
import { zoneLock, zoneLate, zoneAway, zoneCalled, sideLockLine } from '../game/zone-gate.js';
import { sideWon, ngNextTier } from '../game/profile.js';
import { tierName, NG_TIERS } from '../data/ngplus.js';
import { mapHTML, mapLayout, mapStations, stationIcon } from './hub-map.js';
import { playerPos } from '../player/helpers.js';
import { optHTML, listHTML, headHTML, footHTML, sayFor, nice } from './hub-cards.js';
import { svgIcon } from './icons.js';
import { guidePortrait } from './hub-portrait.js';
import { pad } from '../engine/gamepad.js';
import { welcomeCard, answerWelcome, guideTo, replayWelcome, replayTour, welcomeStation, setWelcomeOpener } from '../game/hub-welcome.js';
import { SHIP_WING, shipOf } from '../data/hero-ships.js';
import { galaxyPanel, helmPanel, galaxyPick } from './galaxy-ui.js';
import { warLine } from './war-file.js';
import { flightOn, startFlight, setFlightPanels, landHer } from '../flight/flight.js';
import { setOff } from '../game/ship-trips.js';
import { takeRaidJump, arriveAt } from '../game/ship-nav.js';
import { hyperjump } from './hyperspace.js';
import { apprenticeDef, apprenticeName, takeApprentice, setApprenticeHome, apprenticeMet, apprenticeSteps, apprenticeTold, dayDue, trialState, homeState } from '../allies/apprentice.js';
import { knows, canLearn, lessonRoom } from '../allies/tavi-lessons.js';
import { LESSONS, PATH_NAME, TRIAL_LESSONS } from '../data/tavi-lessons.js';
import { TAVI_DAYS } from '../data/tavi-scenes.js';
import { TAVI_HOME, HOME_ID } from '../data/tavi-home.js';
import { TAVI_TRIAL, TRIAL_ID } from '../data/tavi-trial.js';
import { playDay } from '../game/tavi-scenes.js';
import { startLesson } from '../game/lesson.js';
import { apprenticeOf } from '../game/profile.js';
import { apprenticePanel } from './apprentice-panel.js';
import { wardrobeOptions, wardrobePanel, fillTiles } from './apprentice-wardrobe.js';
import { WARDROBE, WEAR_WORDS } from '../data/apprentice-wardrobe.js';
import { LESSON_ICON } from '../data/apprentice-panel.js';
import { challengeable, duelOnHere, toBalcony, practiceOnArrive, duelState, honours } from '../game/duel-mode.js';
import { openChallenge, openHonours } from './duel-ui.js';
import { pvpLinkMs } from '../net/pvp.js';
import { ledger } from '../game/hub-growth.js';
import { payLine } from '../game/next-up.js';
import { KEEPSAKE_WORDS } from '../data/keepsakes.js';
import { mastersWaiting, taughtBy } from '../game/masters.js';

const panel = document.getElementById('hubpanel');
const isOpen = () => panel.classList.contains('open');
let station = null, forging = false;
// the forge's saber builder and customizer: DONE goes straight back to the forge
// (looked at a moment later: the customizer's tab closes it to open a gunner's bench, still at the forge)
const backToForge = () => setTimeout(() => {
  if (!forging || builderOpen() || kitBenchOpen() || overlay.classList.contains('customizing')) return;   // (or turned to another tab of it: ui/page-tabs.js)
  forging = false; if (G.fromHub && G.mode === 'menu') goTemple();
}, 0);
export const forgeVisit = () => forging && G.fromHub && G.mode === 'menu';   // (the menu bar stays away meanwhile: ui/menubar.js)
document.addEventListener('customizer-closed', backToForge);
document.addEventListener('builder-closed', backToForge);
document.addEventListener('kitbench-closed', backToForge);

const guest = () => net.role === 'guest' && net.status === 'connected';
const party = () => net.status === 'connected';
// a button: [label, line under it, what it does, locked reason]
const B = (t, d, go, lock) => ({ t, d, go, lock });
// options under a heading of their own (ui/hub-cards.js listHTML)
const under = (g, list) => list.map(b => ({ ...b, g }));
const OPEN = 'Open zones', STORY = 'Story', FIGHTS = 'Fights';

// (each option is a card in the hero's look: ui/hub-cards.js)
// the open zones (data/zones.js): a button for each, from the mode tables and the maps
// NEW GAME+ (data/ngplus.js), once this hero has beaten the campaign: the story again at the next tier, the profile kept
const ngButton = () => { const t = ngNextTier(); return t ? [B(tierName(t), 'The story again with your rank, parts and looks · tougher foes, ' + NG_TIERS[t].muts + ' mutator' + (NG_TIERS[t].muts === 1 ? '' : 's') + ' a chapter',
  () => askParty(tierName(t), () => { G.resumeRun = null; G.ngNext = t; hubLaunch('campaign'); }))] : []; };
// ACT IV · THE SITH GATE (game/gate.js): the shared campaign after the three, for the whole party
// (one under way says so, with the chapter it is on, and comes first when it is what you were last playing)
const gateOn = () => gateOpen() && gateNext();
const gateButton = () => { const run = gateOpen() && gateRun(); return { ...B(run ? 'CONTINUE ACT IV' : 'ACT IV · THE SITH GATE', run ? savedChapter(run, G.hero).split(' · ').map(titled).join(' · ') : 'The shared campaign after the three stories, for any mix of heroes', () => askParty('ACT IV', () => hubLaunch('gate')), gateOpen() ? null : 'Beat any hero\'s campaign'), later: 'Act IV' }; };
// THE RAID TABLE (data/raids.js): the raid page, at the temple's own table in the council chamber, and a button for it
// on every hub's mission table (a trooper or a Mando host takes the party to their own hub)
const raidButton = () => ({ ...B('THE RAID · DARTH KHAREL', 'Act IV\'s last fight for a full party, with the day\'s modifiers and rare parts', () => setTimeout(() => open({ id: 'raid', name: 'THE RAID TABLE', act: 'raid' }), 0), raidsOpen() ? null : 'Beat Act IV'), later: 'the raid' });
const survivalButton = () => ({ ...B('SURVIVAL', 'Endless waves, one high score', () => askParty('SURVIVAL', () => hubLaunch('endless')), survivalUnlocked() ? null : 'Beat the campaign as Jedi and Mando'), later: 'Survival' });
// (each waits for the chapter that opens it, for the hero in hand: game/zone-gate.js)
// THE SHIP (data/hero-ships.js): board it from the hub's pad or hangar, first on that station's list
const boardButton = () => { const sh = shipOf(G.hubId); return B(sh.board, sh.boardLine + (party() ? ' · your party can board too' : ''), () => goWing(SHIP_WING)); };
// a hunt in an open zone (game/bounty.js): the names come up as you land
const huntButtons = () => Object.entries(ZONES).filter(([k]) => HUNT_SPOTS[k]).map(([k, Z]) => B('HUNT SOMEBODY · ' + Z.place, 'Take a name off the board there, track them down, and bring them in', () => askParty(Z.name, () => { shared.huntAsk = true; hubLaunchZone(k); }), zoneLock(k)));
const zoneButtons = (which = () => true) => Object.entries(ZONES).filter(([k]) => !zoneAway(k)).filter(which).map(([k, Z]) => ({ ...B(zoneCalled(Z) + Z.place, warLine(k, Z.blurb), () => askParty(Z.name, () => hubLaunchZone(k)), zoneLock(k)), pre: zoneCalled(Z),
  later: zoneLate(k) ? 'the ' + Z.short.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + ' zone' : null }));   // (a zone past Act IV folds away until then: foldLater)
// (nobody flies to the valley at the foot of their own stair)
const flyButtons = () => zoneButtons(([, Z]) => !(Z.door && Z.door.hub === G.hubId)).map(b => ({ ...b, t: b.t.replace(b.pre, 'FLY TO '), pre: 'FLY TO ' }));
// walked out of the hub on foot (game/hub.js): the host's call in a party, as every way out of it is
setWayOut((k) => { if (guest()) showBanner(ZONES[k].short, 'The host leads the way out. You go when they do.', 2.4); else askParty(ZONES[k].name, () => hubLaunchZone(k)); });
// THE CAMPAIGN: first on every mission table. A hero who hasn't begun it is told plainly it's the place to start
const campaignFresh = () => { if (canResume()) return false; const p = profileOf(); return !p.won && !Object.keys(p.cleared || {}).length; };
const campaignButton = (title = 'THE CAMPAIGN', cont = 'CONTINUE THE CAMPAIGN') => B(canResume() ? cont : title,
  canResume() ? 'Pick your story up where you left it' : campaignFresh() ? 'Start here' : '13 chapters, three acts',
  () => askParty('THE CAMPAIGN', () => hubLaunch('campaign')));
// ...and the Sith's: CROSSED OUT (game/six-run.js), for one player as far as the wall, for a party from there
const sixButton = () => { const run = sixSaved(), on = run && !sixOver(run);
  return B(on ? 'CONTINUE CROSSED OUT' : 'CROSSED OUT', on ? savedChapter(run, 'jedi').split(' · ').map(titled).join(' · ') : run ? 'As far as it goes for now. Play it again from the start' : 'Your story. Start here',
    () => askParty('CROSSED OUT', () => hubLaunch('six')), party() && !sixHostable(run) ? 'Only outside a party' : null); };
const sandboxLock = () => sandboxUnlocked() ? null : asSix() ? 'Clear Seven, chapter 4' : 'Clear Act I of the campaign';
// THE FAR-OFF LOCKS: a new hero's table would be half padlocks (Act IV, the raid, survival, the gate's zone), each a whole
// campaign away. A button with `later` (its short name) folds, with any others, into one MORE TO COME line; a lock that is
// near (Jedha, a chapter or two off) stays its own button, so the next thing to reach for is always named
function foldLater(list){
  const later = list.filter(b => b.lock && b.later);
  if (later.length < 2) return list;
  const names = later.map(b => b.later), what = names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  const fold = B('MORE TO COME', null, null, what.charAt(0).toUpperCase() + what.slice(1) + ' open as your story goes on');
  const out = list.filter(b => !later.includes(b)), at = out.findIndex(b => b.t === 'EVERY MODE');
  out.splice(at < 0 ? out.length : at, 0, fold);
  return out;
}

function options(s){
  const G_ = G;
  switch (s.act){
    case 'travel': { const Hb = curHub(); return Hb.order.map(id => {
      const W = Hb.wings[id], here = id === G_.hubWing;
      const who = partnerWorlds().filter(p => p.room === 'hub:' + G_.hubId + ':' + id).map(p => p.name);
      return B(W.name, (here ? 'YOU ARE HERE' : W.blurb) + (who.length ? ' · ' + who.join(', ') : ''), here ? null : () => goWing(id));
    }).concat(guest() ? [] : under(OPEN, zoneButtons()), [
      B('SHOW ME AROUND', 'A short walk past the stations', () => replayTour()),
      B('WHAT\'S WHERE', 'Pick a station and a light leads you there', () => replayWelcome()),
    ]); }
    case 'council': {
      if (guest()){
        const list = [];
        if (coopRun.on) list.push(B('JOIN THE PARTY', 'The host is on ' + runLabel() + '. Go in after them.', () => joinHostRun()));
        list.push(B('THE HOST CHOOSES', 'In a party the host picks the mission at this table, and everyone in ' + curHub().home.toLowerCase() + ' goes with them.', null));
        return list;
      }
      if (asSix()) return foldLater([   // (no part in Act IV or its raid yet)
        sixButton(),
        ...under(STORY, [B('STORY MISSIONS', 'Choose one from the mission list', () => { hubToMenu('mode'); hubToMissions(); })]),
        ...under(FIGHTS, [B('CHALLENGE', 'A random mission, dealt fresh', () => askParty('A CHALLENGE', () => hubLaunch('mission', randomArcadeId()))), survivalButton()]),
        ...under(OPEN, zoneButtons()),
        B('EVERY MODE', 'The full list on the title screen', () => hubToMenu('mode')),
      ]);
      return foldLater([
        gateOn() ? gateButton() : campaignButton(),
        ...under(STORY, [
          B('STORY MISSIONS', 'Choose one from the mission list', () => { hubToMenu('mode'); hubToMissions(); }),
          gateOn() ? campaignButton() : gateButton(), ...ngButton()]),
        ...under(FIGHTS, [
          B('CHALLENGE', 'A random mission, dealt fresh', () => askParty('A CHALLENGE', () => hubLaunch('mission', randomArcadeId()))),
          survivalButton(), raidButton()]),
        ...under(OPEN, zoneButtons()),
        B('EVERY MODE', 'The full list on the title screen', () => hubToMenu('mode')),
      ]);
    }
    case 'quests': {
      // the side missions (data/side-quests.js): each waits for a rank, and a won one keeps its tick
      // (what can be played first, then what is still to open, then what is done)
      const group = (q) => sideLockLine(q) ? 'Later' : sideWon(SIDE_PREFIX + q.slug) ? 'Done' : 'Open now';
      return ['Open now', 'Later', 'Done'].flatMap(g => SIDE_QUESTS.filter(q => group(q) === g)).map(q => {
        const id = SIDE_PREFIX + q.slug, won = sideWon(id), lock = sideLockLine(q);
        const d = q.blurb.charAt(0).toUpperCase() + q.blurb.slice(1) + '. ' + q.place + ' · ' + (won ? 'DONE · ' : '') + (lock ? '' : payLine(id));
        return { ...B(q.title + (won ? '  ✓' : ''), lock ? q.place : d, guest() ? null : () => hubLaunch('mission', id), lock), g: group(q) };
      }).concat(guest() ? [B('THE HOST CHOOSES', 'In a party the host picks the side mission, and everyone in the temple goes with them.', null)] : []);
    }
    // the covert's hangar (data/hub-covert.js): the ship takes you out on the hunt, the bounty board deals a job
    case 'ship': case 'bounties': {
      if (guest()) return s.act === 'ship' ? [boardButton(), ...options({ act: 'council' })] : options({ act: 'council' });
      if (s.act === 'bounties') return [
        ...huntButtons(),
        B('TAKE A BOUNTY', 'A random job off the board, dealt fresh', () => hubLaunch('mission', randomArcadeId())),
        B('STORY MISSIONS', 'Choose one from the mission list', () => { hubToMenu('mode'); hubToMissions(); }),
      ];
      return foldLater([
        boardButton(),
        ...under(STORY, [...(gateOn() ? [gateButton()] : []), campaignButton('THE CAMPAIGN', 'CONTINUE THE HUNT'), ...(gateOn() ? [] : [gateButton()]), ...ngButton()]),
        ...under(FIGHTS, [B('CHALLENGE', 'A random mission, dealt fresh', () => hubLaunch('mission', randomArcadeId())), survivalButton(), raidButton()]),
        ...under(OPEN, flyButtons()),   // (the covert's ship is its way to Jedha)
      ]);
    }
    // a ship to an open zone (the temple's landing platform, the citadel's gunship; the covert's own ship lists it too)
    case 'shuttle': {
      if (guest()) return [boardButton(), ...options({ act: 'council' })];
      return [boardButton(), ...under(OPEN, flyButtons())];
    }
    case 'apprentice': return apprenticeOptions();
    case 'training': { const w = mastersWaiting(G.hero);   // (a master of this hero's waiting there: data/teachings.js)
      return [B('TRAINING GROUNDS', w.length ? taughtBy(w[0]) + ' is waiting to teach you ' + w[0].name : 'Learn the controls and powers, lesson by lesson', () => hubLaunch('training'))]; }
    case 'sparring': return [B('THE SANDBOX', 'Call in any foe you have met, switch any power on or off', () => hubLaunch('sandbox'), sandboxLock())];
    // DUEL MODE (game/duel-mode.js): challenge a friend in this wing, watch the duel on from the balcony, or practise
    case 'duel': {
      // any hero may step in: a Jedi against Jedi under SABERS ONLY, or anyone under ANY HERO (the challenge card picks)
      const out = [], here = duelState() && !duelOnHere() ? [] : challengeable();
      const heroWord = { jedi: 'Jedi', mando: 'Mandalorian', trooper: 'ARC trooper' };
      if (duelState() && !duelOnHere()) out.push(B('IN A DUEL', 'Finish the one you are in first', null));
      else for (const c of here) out.push(B('CHALLENGE ' + c.name, (partnerSix(c.slot) ? 'Sith' : heroWord[c.hero] || 'Hero') + ' · best of 3, both of you levelled · link about ' + Math.round(pvpLinkMs() * 2) + ' ms', () => openChallenge(c.slot, c.name)));
      if (here.length > 1) out.push(B('FREE-FOR-ALL', 'Everyone here at once: ' + here.map(c => c.name).join(', '), () => openChallenge(here[0].slot, here[0].name, true)));
      if (!out.length) out.push(B('NO ONE TO CHALLENGE', net.status === 'connected' ? 'Bring a friend into ' + (G.hubId === 'temple' ? 'the training wing' : 'this room') : 'Host or join a co-op room, then meet a friend here', null));
      if (duelOnHere()) out.push(B('WATCH FROM THE BALCONY', 'A duel is on in the ring', () => toBalcony()));
      out.push(B('PRACTICE RING', 'Duel a mirror of yourself in the sandbox', () => { practiceOnArrive(); hubLaunch('sandbox'); }, sandboxLock()));
      out.push(B('DUEL HONOURS', 'Your record against every friend', () => openHonours()));
      return out;
    }
    case 'honours': return [B('DUEL HONOURS', 'Your record against every friend you have duelled', () => openHonours())];
    case 'proving': return [B('SURVIVAL', 'Endless waves, one high score', () => askParty('SURVIVAL', () => hubLaunch('endless')), survivalUnlocked() ? null : 'Beat the campaign as Jedi and Mando')];
    case 'codex': return [B('THE CODEX', 'Everyone you have met, foe or friend', () => hubOpenPanel(() => setCodex(true), codexOpen))];
    case 'profile': return [B('YOUR HOLOCRON', 'Your rank, the Force Tree and your path', () => hubOpenPanel(() => setProfile(true), profileOpen))];
    case 'keeps': return [B('YOUR KEEPSAKES', 'What each story has left in your hands, and how you came by it', () => hubOpenPanel(() => setProfile(true, 'keeps'), profileOpen))];
    case 'records': return [B('MISSION RECORDS', 'Every story mission, and what you have cleared', () => { hubToMenu('mode'); hubToMissions(); })];
    case 'forge': {
      const list = [];
      if (asSix());   // (Six's blade is the one it is)
      else if (!isGunner()) list.push(B('BUILD YOUR LIGHTSABER', 'Its crystal, grip, emitter and pommel, piece by piece', () => { hubToMenu('hero'); forging = true; openBuilder(); }));
      else if (G.hero === 'trooper') list.push(B('ARMORY LOCKER', 'Your gear: the DC-15, the power pack, paint, markings, helmet gear and your squad\'s specialist', () => { hubToMenu('hero'); forging = true; openKitBench('trooper'); }));
      else list.push(B('BESKAR FORGE', 'Your armour: the forged sidegrade, your signet, vambraces and chest kit', () => { hubToMenu('hero'); forging = true; openKitBench('mando'); }));
      list.push(B('CUSTOMIZE YOUR HERO', asSix() ? 'How you look' : 'Your look: face, robes and armour', () => { hubToMenu('hero'); forging = true; openCustomizer(); }));
      if (!isGunner()) list.push(B('FORMS & MASTERY', 'What every lightsaber form does, and how far you have mastered each', () => hubOpenPanel(openForms, formsOpen)));
      return list;
    }
  }
  return [];
}
/* ---------------- THE APPRENTICE'S POST (allies/apprentice.js, data/apprentices.js) ----------------
   The Padawan, the foundling or the trooper's second, standing at their post: take them on (the trooper picks who),
   leave them home or bring them along, and hear what they have to say. Before they've come to you, the way there, step by
   step, and the button starts the next step. `at`: where on the panel a row goes (ui/apprentice-panel.js). */
let appLine = 0;
const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const put = (at, ic, b, more) => ({ ...b, at, ic, ...more });
let appWear = null;   // the wardrobe's open tab, or null: their panel (ui/apprentice-wardrobe.js)
function apprenticeOptions(){
  const D = apprenticeDef(), st = apprenticeOf(), name = apprenticeName(), home = G.hubId && curHub().home ? curHub().home.toLowerCase() : 'home';
  const re = (fn) => () => { fn(); render(); }, stay = { stay: true };
  if (appWear) return wardrobeOptions(appWear, (row) => { appWear = row; render(); }, re);
  const out = [];
  if (!apprenticeMet()){   // (the way to one: the next step's own button. In a party the host picks what's played)
    const s = apprenticeSteps().find(x => !x.ok), q = s && SIDE_BY_ID[s.go];
    if (guest()) return [put('main', undefined, B('THE HOST CHOOSES', 'In a party the host picks the mission. This is one to do in your own game.', null))];
    return [put('main', undefined, q ? B(q.title, q.blurb.charAt(0).toUpperCase() + q.blurb.slice(1) + '. ' + q.place, () => hubLaunch('mission', s.go)) : campaignButton())];
  }
  apprenticeTold();
  if (G.hero === 'trooper'){
    for (const who of D.pick) if (!(st.taken && st.who === who))
      out.push(put('who', 'helm', B(D.take + ' ' + who, st.taken && st.who ? 'Makes ' + nice(who) + ' your second instead: they start at ' + nice(D.stages[0].nm) : D.takeLine,
        re(() => { takeApprentice('trooper', who); appLine = 0; })), stay));
  } else if (!st.taken && G.hero === 'jedi' && !party()) out.push(put('main', 'party', B(D.take, D.takeLine, () => { takeApprentice(); playDay('take'); })));   // (the first of Tavi's days: game/tavi-scenes.js)
  else if (!st.taken) out.push(put('main', 'party', B(D.take, D.takeLine, re(() => { takeApprentice(); appLine = 0; })), stay));
  if (st.taken && G.hero === 'jedi') out.push(...taviOptions());
  if (st.taken && name){
    out.push(put('look', WARDROBE[G.hero][0].ic, B(WEAR_WORDS.open, WEAR_WORDS.say, () => { appWear = WARDROBE[G.hero][0].id; render(); }), stay));
    const tr = G.hero === 'trooper', nm = nice(name);
    out.push(put('side', 'call', B('TALK', 'Hear what ' + nm + ' has to say', re(() => { appLine++; })), stay));
    out.push(st.home ? put('side', 'party', B(tr ? 'BACK TO SECOND' : 'BRING ALONG', tr ? nm + ' leads the squad again when you go down' : nm + ' fights beside you again in solo play', re(() => setApprenticeHome(false))), stay)
      : put('side', 'door', B(tr ? 'STAND DOWN' : 'LEAVE AT ' + home.toUpperCase(), tr ? 'Leads the squad in solo play. Stood down, ' + nm + ' fights as an ordinary squadmate' : 'Fights beside you in solo play. Left here, ' + nm + ' sits the fights out', re(() => setApprenticeHome(true))), stay));
  }
  return out;
}
/* What there is to do with Tavi today: a day that has come (data/tavi-scenes.js), the trial, the family's mission, and all six
   lessons (data/tavi-lessons.js), the ones Tavi knows first. All of it alone, as Tavi is: a party is told so */
function taviOptions(){
  const out = [], day = dayDue(), t = trialState(), alone = party() ? 'Only outside a party' : null;
  if (day) out.push(put('main', 'spark', B(TAVI_DAYS[day].name, TAVI_DAYS[day].note, () => playDay(day), alone)));
  if (t === 'ready') out.push(put('main', 'sabers', B('TAVI\'S TRIAL', nice(TAVI_TRIAL.title) + '. Tavi goes in alone, and you play as Tavi', () => hubLaunch('mission', TRIAL_ID), alone)));
  const h = homeState(); if (h) out.push(put('main', 'ship', B(h === 'won' ? 'GO BACK TO THANE' : 'TAVI\'S FAMILY', nice(TAVI_HOME.title) + '. ' + (h === 'won' ? 'Play it again with Tavi' : 'A mission for you and Tavi, and nobody else'), () => hubLaunch('mission', HOME_ID), alone)));
  const room = canLearn(), n = lessonRoom(), does = (l) => l.does.charAt(0).toUpperCase() + l.does.slice(1);
  for (const l of LESSONS) if (knows(l.id)) out.push(put('lesson', LESSON_ICON[l.id], B(l.name + ' ✓', does(l), null), { say: 'You taught Tavi this one' }));
  for (const l of LESSONS) if (!knows(l.id)) out.push(put('lesson', LESSON_ICON[l.id], B('TEACH · ' + l.name, does(l), () => startLesson(l.id),
    alone || (room ? null : n < TRIAL_LESSONS ? 'One more lesson when Tavi grows again' : 'The rest wait until Tavi is a Knight')), { pre: 'TEACH · ', say: 'Teach it now, on the mat. It leans Tavi toward the ' + nice(PATH_NAME[l.path]) + ' path' }));
  return out;
}
function hubToMissions(){ G.modeSel = 'mission'; document.getElementById('mode-mission').click(); }

// in a party: who picks, over the options
const partyLine = () => party() ? '<div class="hb-party">' + (net.role === 'host' ? 'You are the host. Your party follows what you pick here.' : 'In a party as ' + escH(savedName() || 'you') + '.') + '</div>' : '';
function render(){
  if (ready) return renderReady();
  if (station.act === 'welcome') return renderWelcome();
  if (station.act === 'raid') return renderRaid();
  if (station.act === 'deeds') return renderDeeds();
  if (station.act === 'travel') return renderMap();
  if (station.act === 'galaxy' || station.act === 'helm') return renderShip(station.act);
  const list = options(station);
  if (appWear && station.act === 'apprentice'){
    const again = !!panel.querySelector('.ap-box');
    panel.innerHTML = wardrobePanel(appWear, list, partyLine()); panel._list = list; if (again) panel.querySelector('.hb-box').classList.add('gx-again');
    fillTiles(panel, appWear); return;
  }
  if (station.act === 'apprentice'){ panel.innerHTML = apprenticePanel(station.name, list, { line: appLine, party: partyLine(), alone: party() }); panel._list = list; return; }
  panel.innerHTML = '<div class="hb-box hb-a-' + station.act + '">' + headHTML(station.name,
      station.act === 'keeps' ? KEEPSAKE_WORDS.head : '', partyLine()) +
    listHTML(list, station.act) + footHTML() + '</div>';
  panel._list = list;
}

// a station that is one page (the codex, your profile, the keepsakes, the duel record) opens it at once: no panel with one button on it
const ONE_PAGE = new Set(['codex', 'profile', 'keeps', 'honours']);
function open(s){
  if (!G.hub || G.mode !== 'play' || G.paused || G.skillSelect) return false;
  if (ONE_PAGE.has(s.act)){
    welcomeStation(s);
    if (document.pointerLockElement) document.exitPointerLock();
    options(s)[0].go(); return true;
  }
  if (s.act === 'depart'){ welcomeStation(s); if (!setOff(hubSetOff)) askParty('THE CAMPAIGN', hubSetOff); return true; }   // (off again: game/go-home.js)
  station = s; appWear = null;
  if (s.act !== 'raid' && s.act !== 'ready') takeRaidJump();   // (a raid picked at the helm jumps only from its own page)
  welcomeStation(s);   // (the welcome tour's stop reached, or the hero off on their own: game/hub-welcome.js)
  G.skillSelect = true; G.sbMenu = true;   // holds the temple still and keeps the pause screen away while the cursor is free
  render(); panel.classList.add('open');
  if (document.pointerLockElement) document.exitPointerLock();
  return true;
}
export function closeHubPanel(relock = true){
  if (!isOpen()) return;
  if (ready && ready.host) endReady(false);   // (the host closing the ready check calls it off)
  if (ready && !ready.host && !ready.answered) answer(false);
  panel.classList.remove('open');
  G.skillSelect = false; G.sbMenu = false; station = null;
  if (relock && !shared.lockFallback){ try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){} }
}
export const hubPanelOpen = isOpen;

/* ---------------- THE MAP (ui/hub-map.js) ----------------
   The Temple Map, the waystones and every other hub's map stations: the hub itself seen from above, every room but yours a
   button that takes you there. Beside it, what is in the room you point at (or the one you're in), the open zones, and at the foot SHOW ME AROUND and WHAT'S WHERE. */
const meOnMap = () => ({ ...hubLocal(G, playerPos().x, playerPos().z), yaw: G.yaw });
function renderMap(){
  const Hb = curHub(), here = G.hubWing, list = options(station);
  const who = (id) => partnerWorlds().filter(q => q.room === 'hub:' + G.hubId + ':' + id).map(q => q.name);
  const n = Hb.order.length, extra = list.slice(n), zones = extra.filter(b => b.g), help = extra.filter(b => !b.g);
  panel.innerHTML = '<div class="hb-box hm-box">' + headHTML(station.name, '', partyLine()) +
    '<div class="hm-body"><div class="hm-plan">' + mapHTML(Hb, here, meOnMap(), who, (id) => Hb.order.indexOf(id)) + '</div>' +
    '<div class="hm-side"><div class="hm-info"></div>' + (zones.length ? listHTML(zones, 'zones', n) : '') +
    '<div class="hm-help">' + help.map((b, i) => optHTML(b, n + zones.length + i)).join('') + '</div></div></div>' +
    footHTML() + '</div>';
  panel._list = list;
  showWing(null);
}
// the line under the map: the room under the pointer or the ring, or the one you're in, and what is in it
function showWing(id){
  const el = panel.querySelector('.hm-info'); if (!el) return;
  const Hb = curHub(), w = Hb.wings[id] ? id : G.hubWing, Wg = Hb.wings[w];
  el.innerHTML = '<b>' + escH(nice(Wg.name)) + '</b><ul>' + mapStations(Wg).map(s => '<li>' + stationIcon(s) + escH(nice(s.name).replace(/^The /, '')) + '</li>').join('') + '</ul>';
  panel.querySelectorAll('.hm-wing').forEach(t => t.classList.toggle('on', t.dataset.w === id));
}
panel.addEventListener('mouseover', (e) => { const t = e.target.closest && e.target.closest('.hm-wing'); if (t) showWing(t.dataset.w); });
panel.addEventListener('mouseleave', () => { if (station && station.act === 'travel' && !panel.querySelector('.hm-wing.padfocus')) showWing(null); });
// the controller's ring (engine/gamepad.js sets .padfocus): the line follows it onto a wing
new MutationObserver((ms) => {
  if (!station || station.act !== 'travel') return;
  for (const m of ms) if (m.target.classList && m.target.classList.contains('hm-wing') && m.target.classList.contains('padfocus')){ showWing(m.target.dataset.w); return; }
}).observe(panel, { subtree: true, attributes: true, attributeFilter: ['class'] });

/* ---------------- THE GALAXY MAP and THE HELM (ui/galaxy-ui.js, game/ship-nav.js, data/hero-ships.js) ----------------
   On board each hero's ship. The GALAXY MAP is the chart: every world on a drawn map, what's on the one picked, your
   story across them, and PLOT A COURSE. The HELM flies it: the course's world and what to launch there (the ship jumps
   first), and the voyages (the campaign, Act IV, NEW GAME+, a challenge, survival). In a party the ship is the lobby: who
   is aboard, CALL THE PARTY ABOARD for the host, and the usual ready check on whatever the host launches; a guest sees
   the host's course on both, and JOIN. */
function shipCtx(act, again){
  const landThen = (run) => { if (!flightOn() || party()) return false; closeHubPanel(); return landHer(run); };   // (at the stick: she sets down first)
  return { B, again, flying: flightOn(), landThen, takeOff: () => startFlight(), dogfight: () => startFlight(true), guest: guest(), party: party(), askParty, gateOn, gateButton, raidButton, ngButton, zoneButtons, foldLater,
    rerender: () => { if (isOpen() && station && station.act === act) renderShip(act, true); },
    openMap: () => open({ id: 'galaxy', name: 'GALAXY MAP', act: 'galaxy' }),
    openHelm: () => { const h = shipOf(G.hubId).wing.stations.find(x => x.id === 'helm'); open({ id: 'helm', name: h ? h.name : 'THE HELM', act: 'helm' }); },
    launchCampaign: () => hubLaunch('campaign'),
    joinButton: () => coopRun.on ? B('JOIN THE PARTY', 'The host is on ' + runLabel() + '. Go in after them.', () => joinHostRun()) : null,
    everyMode: () => B('EVERY MODE', 'The full list on the title screen', () => hubToMenu('mode')),
    survival: survivalButton, campaign: () => campaignButton(),
    challenge: () => B('CHALLENGE', 'A random mission, dealt fresh', () => askParty('A CHALLENGE', () => hubLaunch('mission', randomArcadeId()))),
    side: (id) => hubLaunch('mission', id), mission: (id) => hubLaunch('mission', id), zone: (k) => hubLaunchZone(k),
    disembark: () => goWing(shipOf(G.hubId).exit) };
}
function renderShip(act, again = false){
  const r = (act === 'helm' ? helmPanel : galaxyPanel)(shipCtx(act, again));
  panel.innerHTML = r.html;
  panel._list = r.list;
  if (again){ const box = panel.querySelector('.hb-box'); if (box) box.classList.add('gx-again'); }   // (a world picked: the card stays put, no second rise)
}
export { galaxyPick };
// in flight (flight/flight.js): the map on its key, and the helm's page for the world she is over, to set down on
export const openGalaxy = () => open({ id: 'galaxy', name: 'GALAXY MAP', act: 'galaxy' });   // (tests)
setFlightPanels({ map: () => open({ id: 'galaxy', name: 'GALAXY MAP', act: 'galaxy' }), land: () => open({ id: 'helm', name: 'THE HELM', act: 'helm' }), shut: () => closeHubPanel(), open: () => isOpen() && !!station && (station.act === 'galaxy' || station.act === 'helm') });

/* ---------------- THE RAID TABLE (data/raids.js) ----------------
   The raid, its day of modifiers (and when the next deal comes), each hero's job in it with yours marked, who comes along
   (the squad steps in for a party of one or two), the rare parts it hands your hero and how far you are toward each, and
   BEGIN. In a party only the host begins it, with the usual ready check; a guest sees the same page. Drawn in the hero's
   own look (styles/heroes/raid.css, the --hx-* tokens). */
const HERO_TAG = { jedi: 'JEDI', mando: 'MANDALORIAN', trooper: 'ARC TROOPER' };
const escH = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function untilNext(){ const m = Math.ceil(nextRotationIn() / 60000), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; }
function renderRaid(){
  const R = RAIDS.kharel, day = today(), mods = raidMods(R.id, day), open_ = raidsOpen(), hero = G.hero;
  const heroes = party() ? 1 + templeGuests().length : 1, mates = R.allies[Math.min(4, heroes) - 1] || 0;
  const won = raidsWon(hero), todayDone = raidWonOn(R.id, day, hero), prof = profileOf(hero);
  const parts = benchOf(hero).flatMap(r => r.parts.filter(p => p.earn && p.earn.raids).map(p => ({ p, row: r.label, e: earnProgress(prof, p.earn) })));
  const list = [];
  if (guest()){
    if (coopRun.on) list.push(B('JOIN THE PARTY', 'The host is on ' + runLabel() + '. Go in after them.', () => joinHostRun()));
    list.push(B('THE HOST BEGINS IT', 'In a party the host starts the raid, and everyone in ' + curHub().home.toLowerCase() + ' goes in together.', null));
  } else list.push(B('BEGIN THE RAID', heroes > 1 ? heroes + ' heroes · the party goes in together' : 'Alone, with ' + mates + ' of the squad beside you', () => askParty('THE RAID', () => {
    const go = () => hubLaunch('mission', raidIdFor(R.id, day)), w = takeRaidJump();   // (picked at the ship's helm with a course plotted: the jump first)
    if (w){ arriveAt(w.id); hyperjump(w, go); } else go();
  }), open_ ? null : 'Beat Act IV to open the raid table'));
  const role = (h) => { const r = R.roles[h]; return '<div class="rd-role rd-' + h + (h === hero ? ' you' : '') + '"><i>' + nice(HERO_TAG[h]) + (h === hero ? ', you' : '') + '</i><b>' + r.job + '</b><span>' + escH(r.line) + '</span></div>'; };
  const part = (x) => { const got = x.e.have >= x.e.need;
    return '<div class="rd-part' + (got ? ' got' : '') + '"><i>' + escH(x.row) + '</i><b>' + escH(x.p.name) + '</b><span>' + (got ? 'Yours' : Math.min(x.e.have, x.e.need) + ' of ' + x.e.need + ' raid' + (x.e.need === 1 ? '' : 's')) + '</span>' +
      (got ? '' : '<u><s style="width:' + Math.round(Math.min(1, x.e.have / x.e.need) * 100) + '%"></s></u>') + '</div>'; };
  panel.innerHTML = '<div class="hb-box rd-box hero-' + hero + '">' +
    '<div class="rd-head"><div class="rd-t">' + R.name + '</div>' +
      '<div class="rd-w">' + nice(R.title) + ', ' + nice(R.place) + '</div></div>' +
    '<p class="rd-blurb">' + escH(R.blurb) + (open_ ? '' : ' <b>Beat Act IV, as any hero, to open it.</b>') + '</p>' +
    '<div class="rd-sec"><span>Today\'s modifiers</span><em>New in ' + untilNext() + (todayDone ? ' · beaten today ✓' : '') + '</em></div>' +
    '<div class="rd-mods">' + mods.map(m => '<div class="rd-mod" style="--mc:' + MODS[m].col + '"><b>' + MODS[m].name + '</b><span>' + escH(MODS[m].line) + '</span></div>').join('') + '</div>' +
    '<div class="rd-sec"><span>Every hero a job</span></div>' +
    '<div class="rd-roles">' + ['jedi', 'mando', 'trooper'].map(role).join('') + '</div>' +
    '<div class="rd-sec"><span>Rare parts</span><em>' + won + ' raid' + (won === 1 ? '' : 's') + ' won</em></div>' +
    '<div class="rd-parts' + (parts.length > 2 ? ' four' : '') + '">' + parts.map(part).join('') + '</div>' +
    '<div class="rd-party">' + (heroes > 1 ? heroes + ' heroes in the party' + (mates ? ', and ' + mates + ' of the squad' : '') + '. He grows with the party.' : 'Alone: ' + mates + ' of the squad come with you, to hold the line and get you up.') + '</div>' +
    '<div class="hb-list rd-go">' + list.map((b, i) => '<div class="hb-o' + (b.go ? '' : ' off') + (b.lock ? ' locked' : '') + (i === 0 && b.go && !b.lock ? ' rd-main' : '') + '" data-i="' + i + '"><b>' + b.t + '</b><span>' + (b.lock || b.d) + '</span></div>').join('') + '</div>' +
    '<div class="btn hb-x" data-x="1">CLOSE</div></div>';
  panel._list = list;
}

/* ---------------- THE LEDGER OF DEEDS (data/hub-growth.js, game/hub-growth.js) ----------------
   The trophy hall's station: how far this hub has been restored (each wing, and what brings it back), the trophies it
   keeps and who stood there, the raid banners and the friends on the wall. In a party it's the host's hub, said so. Drawn
   in the hero's look like the raid page (styles/heroes/raid.css, styles/heroes/deeds.css). */
const fmtDay = (d) => d > 0 ? new Date(d * 86400000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
function renderDeeds(){
  const L = ledger(), hero = G.hero, Hb = curHub(), done = L.rows.filter(r => r.done).length;
  const row = (r) => '<div class="rd-part' + (r.done ? ' got' : '') + '"><b>' + escH(r.name) + '</b><span>' +
    (r.done ? escH(r.line) : escH(r.needText) + (r.prog ? ', ' + r.prog.have + ' of ' + r.prog.need : '')) + '</span>' +
    (r.done || !r.prog ? '' : '<u><s style="width:' + Math.round(Math.min(1, r.prog.have / r.prog.need) * 100) + '%"></s></u>') + '</div>';
  const cup = (t) => '<div class="rd-part' + (t.won ? ' got' : '') + '"><b>' + escH(t.name) + '</b><span>' +
    (t.won ? escH(t.what) + (t.who.length ? ', with ' + escH(t.who.join(', ')) : '') : 'Not beaten yet') + '</span></div>';
  const ban = L.banners.length ? L.banners.map(b => { const m = raidMods(b.id, b.day); return '<i class="gw-ban" title="' + escH(m.map(k => MODS[k].name).join(' · ')) + '" style="--b1:' + (MODS[m[0]] || {}).col + ';--b2:' + (MODS[m[1]] || {}).col + '"><em>' + fmtDay(b.day) + '</em></i>'; }).join('')
    : '<span class="gw-none">No raid won yet. Each day\'s raid you win hangs a banner here, in that day\'s colours.</span>';
  const pals = L.friends.length ? L.friends.map(f => '<i class="gw-pal"><b>' + escH(f.name) + '</b><em>× ' + f.n + '</em></i>').join('')
    : '<span class="gw-none">Win a raid, an Act IV chapter or a side mission with friends, and their names go on the wall.</span>';
  const whose = L.host ? '<p class="rd-blurb"><b>The host\'s ' + escH(Hb.home.toLowerCase().replace(/^the /, '')) + '.</b> Every win you share here counts in your own hub too.</p>' : '';
  panel.innerHTML = '<div class="hb-box rd-box gw-box hero-' + hero + '">' +
    '<div class="rd-head"><div class="rd-t">' + escH(station.name) + '</div>' +
      '<div class="rd-w">' + done + ' of ' + L.rows.length + ' wings restored</div></div>' + whose +
    '<div class="rd-sec"><span>Restoration</span></div>' +
    '<div class="rd-parts">' + L.rows.map(row).join('') + '</div>' +
    '<div class="rd-sec"><span>Trophies</span><em>' + L.trophies.filter(t => t.won).length + ' of ' + L.trophies.length + '</em></div>' +
    '<div class="rd-parts">' + L.trophies.map(cup).join('') + '</div>' +
    '<div class="rd-sec"><span>Raid banners</span><em>' + L.banners.length + ' hung</em></div><div class="gw-bans">' + ban + '</div>' +
    '<div class="rd-sec"><span>' + escH(L.hall ? L.hall.friendsTitle.toLowerCase() : 'friends') + '</span><em>' + L.friends.length + ' named</em></div><div class="gw-pals">' + pals + '</div>' +
    duelRow() +
    '<div class="btn hb-x" data-x="1">CLOSE</div></div>';
  panel._list = [];
}
// the duel ring's record (game/duel-mode.js honours), on the same page: your own, so not shown in a host's hub
function duelRow(){
  if (ledger().host) return '';
  const rec = Object.entries(honours()).map(([name, r]) => ({ name, w: r.w | 0, l: r.l | 0 })).filter(r => r.w + r.l).sort((a, b) => b.w - a.w || a.l - b.l).slice(0, 12);
  const wins = rec.reduce((n, r) => n + r.w, 0);
  const body = rec.length ? rec.map(r => '<i class="gw-pal"><b>' + escH(r.name) + '</b><em>' + r.w + ' – ' + r.l + '</em></i>').join('')
    : '<span class="gw-none">Duel a friend in the ring and your record against them is kept here.</span>';
  return '<div class="rd-sec"><span>Duels</span><em>' + wins + ' won in the ring</em></div><div class="gw-pals">' + body + '</div>';
}

/* ---------------- THE WELCOME (game/hub-welcome.js) ----------------
   WHAT'S WHERE at any map or waystone: the guide's hello, a row for each place worth knowing and where it is, and SHOW
   ME AROUND (the walk to a few stations, ending at the first mission). The first visit itself puts up nothing like this:
   the guide speaks on the side panel and the walk just starts. */
// the card stays short: the guide's first line (the rest is said on arrival), and a tile per place: what it's for, its name
// and where (its longer line is the tile's tooltip)
const firstLine = (t) => (String(t).match(/^.*?[.!?](?=\s|$)/) || [t])[0];
const PLACE_ICON = [[/SIDE/, 'call'], [/SHIP/, 'ship'], [/MISSIONS|HUNT/, 'saga'], [/JEDHA/, 'city'], [/TRAINING/, 'target'], [/SABER|ARMOUR|KIT|GEAR/, 'forge'],
  [/RECORDS/, 'holo'], [/AROUND/, 'map'], [/BOUNT/, 'dice']];
const placeIcon = (label) => (PLACE_ICON.find(([re]) => re.test(label)) || [])[1] || 'spark';
function renderWelcome(){
  const C = welcomeCard(); if (!C){ panel.innerHTML = ''; panel._list = []; return; }
  const Hb = curHub(), L = mapLayout(Hb);
  const list = [
    B('SHOW ME AROUND', 'A short walk, to your first mission', () => answerWelcome(true)),
    B('CLOSE', '', () => answerWelcome(false)),
    ...C.rows.map(r => B(r.label, r.d, () => guideTo(r.wing, r.id, r.d))),
  ];
  const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // the plan of the hub (ui/hub-map.js), numbers only: YOU where you stand, and a pin at each spot with the number of
  // every place there (the ship's two options share one). A pin steps aside, right, left, below, above, then further,
  // rather than sit on another or on YOU (a pin is about 7% of the plan wide)
  const pct = (wing, x, z) => L.spot(wing, x, z), me = meOnMap(), you = L.spot(G.hubWing, me.x, me.z);
  const spots = [];
  C.rows.forEach((r, i) => { const q = spots.find(s => s.wing === r.wing && Math.hypot(s.mx - r.x, s.mz - r.z) < 6); if (q) q.ps.push(i); else spots.push({ wing: r.wing, mx: r.x, mz: r.z, ps: [i] }); });
  const P = 7, ry = L.w / L.h, placed = [{ ...you, w: 1.6 }, { x: you.x, y: you.y - 5.5 * ry, w: 2.4 }];   // (the arrow, and its tag over it)
  for (const s of spots){
    const o = pct(s.wing, s.mx, s.mz), w = s.ps.length > 1 ? 1.6 : 1;
    const hit = (x, y) => placed.some(q => Math.abs(q.x - x) < P * (q.w + w) / 2 && Math.abs(q.y - y) < P * ry);
    let n = 0, x = o.x, y = o.y;
    while (hit(x, y) && n < 24){ n++; const k = Math.ceil(n / 4), d = n % 4; x = o.x + (d === 1 ? k : d === 2 ? -k : 0) * P; y = o.y + (d === 3 ? k : d === 0 ? -k : 0) * P * ry; }
    s.x = x; s.y = y; placed.push({ x, y, w });
  }
  const pin = (s) => '<i class="hw-pin' + (s.ps.length > 1 ? ' two' : '') + '" data-p="' + s.ps[0] + '" data-ps=" ' + s.ps.join(' ') + ' " style="left:' + s.x.toFixed(2) + '%;top:' + s.y.toFixed(2) + '%"><b>' + s.ps.map(i => i + 1).join('·') + '</b></i>';
  const plan = mapHTML(Hb, G.hubWing, me, () => [], () => -1)
    .replace(/<\/div>$/, spots.map(pin).join('') + '<i class="hw-you" style="left:' + you.x.toFixed(2) + '%;top:' + you.y.toFixed(2) + '%"><b>YOU</b></i></div>');
  const face = guidePortrait(C.guide);
  const tile = (r, i) => '<div class="hw-row" data-i="' + (i + 2) + '" data-p="' + i + '"><i class="hw-no">' + (i + 1) + '</i><i class="hb-ic">' + svgIcon(placeIcon(r.label)) + '</i>' +
    '<div class="hw-n">' + esc(r.label) + '<em>' + esc(r.name) + ' · ' + esc(r.where.replace(/^.* · RIGHT HERE$/, 'RIGHT HERE')) + '</em></div><em class="hb-tag go"></em></div>';
  panel.innerHTML = '<div class="hb-box hw-box"><div class="hb-t">' + esc(C.title) + '</div>' +
    '<div class="hw-say' + (face ? ' face' : '') + '">' + (face ? '<img class="hw-face" alt="" src="' + face + '">' : '') + '<div><span>' + esc(firstLine(C.hello)) + '</span><b>' + esc(C.guide) + '</b></div></div>' +
    '<div class="hw-body"><div class="hw-plan">' + plan + '<div class="hw-info">Pick a place and a light leads you there.</div></div>' +
    '<div class="hw-rows">' + C.rows.map(tile).join('') + '</div></div>' +
    '<div class="hb-list hw-go">' + list.slice(0, 2).map((b, i) => optHTML(b, i, { main: !i, cls: i ? '' : 'hw-main', ic: i ? 'door' : 'compass' })).join('') + '</div></div>';
  panel._list = list;
}
// the welcome's tiles and pins light together, and the line under the plan says what the place is for
function welcomePoint(i){
  if (!station || station.act !== 'welcome') return;
  for (const el of panel.querySelectorAll('.hw-row')) el.classList.toggle('on', el.dataset.p === String(i));
  for (const el of panel.querySelectorAll('.hw-pin')) el.classList.toggle('on', i != null && el.dataset.ps.includes(' ' + i + ' '));
  const info = panel.querySelector('.hw-info'), b = i == null ? null : panel._list[+i + 2];
  if (info) info.textContent = b ? b.d : 'Pick a place and a light leads you there.';
}
panel.addEventListener('mouseover', (e) => { const t = e.target.closest && e.target.closest('.hw-row,.hw-pin'); if (t || station && station.act === 'welcome') welcomePoint(t ? t.dataset.p : null); });
new MutationObserver((ms) => { for (const m of ms) if (m.target.classList && m.target.classList.contains('hw-row') && m.target.classList.contains('padfocus')){ welcomePoint(m.target.dataset.p); return; } })
  .observe(panel, { subtree: true, attributes: true, attributeFilter: ['class'] });
// the foot's line: what the option under the pointer or the ring is for
panel.addEventListener('mouseover', (e) => sayFor(panel, e.target));
new MutationObserver((ms) => { for (const m of ms) if (m.target.classList && m.target.classList.contains('padfocus')){ sayFor(panel, m.target); return; } })
  .observe(panel, { subtree: true, attributes: true, attributeFilter: ['class'] });
setWelcomeOpener(() => open({ name: 'WELCOME', act: 'welcome' }));
setStationOpener(open);
setHubPanelCloser(closeHubPanel);

panel.addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  if (e.target === panel || e.target.closest('[data-x]')){ closeHubPanel(); return; }
  const o = e.target.closest('.hb-o,.hm-wing[data-i],.hw-row[data-i],.hw-pin,.gx-w[data-i],.hb-x[data-i]'); if (!o) return;
  const b = panel._list[o.dataset.i != null ? +o.dataset.i : +o.dataset.p + 2];   // (a welcome pin: the place it marks)
  if (!b || !b.go){ return; }
  if (b.lock){ S.uiDeny(); o.classList.remove('shake'); void o.offsetWidth; o.classList.add('shake'); return; }
  if (ready || b.stay){ b.go(); return; }   // (the ready card's buttons keep it up, or close it themselves; a galaxy world picked just shows it)
  closeHubPanel(false);
  b.go();
  // a wing to travel to (or any pick that leaves you in the hub): take the lock back while the click still counts.
  // goWing pauses the game for the loading screen straight away, so G.paused can't rule this out; what rules it out is
  // a pick that left the hub, or opened another panel or a page over it (the codex, the holocron)
  if (G.hub && G.mode === 'play' && !isOpen() && overlay.style.display !== 'flex' && !G.skillSelect && !G.cardUp && !shared.lockFallback && !document.pointerLockElement){ try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(e){} }
});
document.addEventListener('keydown', (e) => { if (isOpen() && (e.key === 'Escape' || e.key === 'Tab')){ e.preventDefault(); closeHubPanel(); } }, true);

/* ---------------- THE READY CHECK ----------------
   In a party, a mode the host picks at a station (the campaign, an arcade mission, survival) doesn't set off at once:
   every guest in the temple is asked first, on a card over wherever they stand, READY or NOT YET. The run starts the
   moment they're all ready; until then the host's card lists who is and isn't, with GO NOW to start anyway and CLOSE to
   call it off. A guest who is on the title screen, or in a run, isn't asked (they join from the co-op panel, as ever). */
let ready = null;   // host: { host, id, label, go, ans: Map(slot → true/false) } · guest: { id, label, answered }
const templeGuests = () => partnerWorlds().filter(p => p.world && p.world.startsWith('hub:'));
function askParty(label, go){
  if (net.role !== 'host' || !party() || !templeGuests().length){ go(); return; }
  ready = { host: true, id: Date.now() % 1e9, label, go, ans: new Map() };
  send({ t: 'hubready', id: ready.id, label });
  S.uiHover();
  // (the station's panel closed as the pick was clicked: this card takes its place)
  if (!open({ name: 'READY CHECK', act: 'ready' })) endReady(false);
}
function renderReady(){
  const R = ready, list = [];
  let line;
  if (R.host){
    const gs = templeGuests();
    line = 'Starting ' + R.label + ' as soon as everyone in the temple is ready.';
    for (const p of gs){ const a = R.ans.get(p.slot); list.push(B(p.name, a === true ? 'READY' : a === false ? 'NOT YET' : 'Deciding…', null)); }
    list.push(B('GO NOW', 'Start without waiting: everyone in the temple comes along', () => endReady(true)));
  } else {
    line = R.answered ? 'Waiting for the host to start.' : 'The host wants to start ' + R.label + '. Everyone in the temple goes in together.';
    if (!R.answered){
      list.push(B('READY', 'Go in with the party when the host starts', () => answer(true)));
      list.push(B('NOT YET', 'Tell the host you need a moment', () => answer(false)));
    }
  }
  panel.innerHTML = '<div class="hb-box hb-a-ready">' + headHTML('READY CHECK', line) +
    '<div class="hb-list">' + list.map((b, i) => optHTML(b, i, { cls: b.d === 'READY' ? 'ready' : '', main: b.go && (b.t === 'READY' || b.t === 'GO NOW'), ic: b.go ? (b.t === 'NOT YET' ? 'door' : 'check') : 'party' })).join('') + '</div>' +
    '<div class="btn hb-x" data-x="1">' + (R.host ? 'CALL IT OFF' : 'CLOSE') + '</div></div>';
  panel._list = list;
}
// host: it's on (everyone ready, or GO NOW), or called off
function endReady(go){
  const R = ready; if (!R || !R.host) return;
  ready = null;
  send({ t: 'hubready-end', id: R.id, go });
  if (go){ if (isOpen()) closeHubPanel(false); R.go(); }
}
on('hubready-ans', (m) => {
  const R = ready; if (!R || !R.host || m.id !== R.id) return;
  R.ans.set(m.from, !!m.ok);
  if (!m.ok){ S.uiDeny(); showBanner('', (templeGuests().find(p => p.slot === m.from) || { name: 'A GUEST' }).name + ' ISN\'T READY YET', 1.6); }
  if (templeGuests().every(p => R.ans.get(p.slot) === true)){ endReady(true); return; }
  if (isOpen()) renderReady();
});
// guest: asked, answering, and told how it ended
function answer(ok){
  const R = ready; if (!R || R.host || R.answered) return;
  R.answered = true;
  send({ t: 'hubready-ans', id: R.id, ok });
  if (ok){ S.uiHover(); if (isOpen()) renderReady(); }
  else { ready = null; if (isOpen()) closeHubPanel(); }
}
on('hubready', (m) => {
  if (net.role !== 'guest' || !G.hub || G.mode !== 'play') return;
  if (isOpen()) closeHubPanel(false);
  ready = { host: false, id: m.id, label: m.label, answered: false };
  S.uiHover();
  // (over whatever they're doing: a paused guest sees it when they come back)
  const show = () => { if (!ready || ready.host || ready.id !== m.id || isOpen()) return; if (!open({ name: 'READY CHECK', act: 'ready' })) setTimeout(show, 400); };
  show();
});
on('hubready-end', (m) => {
  if (net.role !== 'guest' || !ready || ready.host || ready.id !== m.id) return;
  ready = null;
  if (isOpen()) closeHubPanel(!m.go);
  if (!m.go) showBanner('', 'THE HOST CALLED IT OFF', 1.4);
});
export const readyCheck = () => ready && { host: ready.host, label: ready.label, answered: !!ready.answered };
