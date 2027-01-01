// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY'S WORDS SMOKE TEST: every mission chapter of every hero's campaign is played to its end on the BUILT game, frames
// stepped by hand with the drawing off (tools/stepped-page.mjs), and what the player was shown is held against the script:
//   · each closing line (`lines.clear`) comes up once, on the Chapter complete card or the comms strip, whoever says it
//   · each line the chapter has of its own for an objective (`says`) comes up as that objective begins
//   · nothing the fight held back is said once it is over
//   · a choice the chapter ends on is asked before anything it hands over (a power, a form, the upgrade page) and before the
//     marker, and the walk's exchange answers what was picked
//   · what Rook left in a place (data/trail.js) is told line by line once the player has walked to it, and nothing the chapter hands
//     over comes up before it. Somebody who never goes there isn't kept waiting by it for ever
//   · the close ends (the upgrade page, then the road on), whether the player walks to the marker or stands still
// and each story's last choice is made both ways: the last look at the hero says that story's own words for it,
// and the keepsake it leaves, if it does, comes after the epilogue.
// HERO=jedi,mando runs just those heroes; ONLY=archive,chase,end just those chapters (end: the last choice); SHOW=1 prints all that came up, in order.
//   npm run build && npm run smoke:closes

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

/* ---------- in the page ---------- */
const install = () => {
  const { G, player } = GAME, T = window.T, q = (s) => document.querySelector(s), up = (s) => { const b = q(s); return b && b.offsetParent ? b : null; };
  // the game's own timers on the stepped clock too: a pop-up opens when it should
  const timers = new Map(); let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  const seen = [], last = {}; let F = 0, eye = false;
  const put = (kind, who, say) => { const k = who + '|' + say; if (last[kind] === k) return; last[kind] = k; if (say) seen.push({ t: F / 60, kind, who, say }); };
  const text = (el) => (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
  const look = () => {
    const card = q('.tt-say') && q('.tt-say').closest('.on'); put('card', text(q('.tt-who')), card && /complete/i.test(card.textContent) ? text(q('.tt-say')) : '');
    put('line', text(q('#comms .cm-who')), q('#comms.on') ? text(q('#comms .cm-say')) : '');
    put('choice', '', q('#chapcard.open .cc-choice') ? text(q('#chapcard .cc-title')) : '');
    put('marker', '', GAME.calmTarget() ? 'up' : '');
    put('page', '', q('#ceremony.open') ? 'the saber ceremony' : q('#abilitycard.open .ac-keep') ? 'a keepsake' : q('#abilitycard.open') ? 'new power' : q('#meditate.open') ? 'form' : q('#armory.open') ? 'new gun' : q('#skilltree').style.display === 'flex' ? 'upgrade page' : '');
    put('scene', G.cutscene ? text(q('#cutscene .cs-who')) : '', G.cutscene ? text(q('#cutscene .cs-say')) : '');
  };
  const step = (n = 1, o = {}) => {
    for (let k = 0; k < n; k++){
      F++; if (!o.scenes && G.cutscene) GAME.cutscene.skipScene();
      player.hp = Math.max(player.hp, 100); __frame();
      for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a);
      if (eye) look();
    }
  };
  const until = (fn, n, o) => { for (let i = 0; i < n; i++){ if (fn()) return true; step(1, o); } return !!fn(); };
  // whatever page a chapter hands over is read and closed
  // a choice made in a scene of the chapter, before its close (game/dock.js; smoke:ilsa plays it): it is made by then, whichever way
  const ANSWERED = { chase: ['ilsa', ['spared', 'struck']] };
  const tidy = () => { for (const s of ['#ceremony.open [data-leave]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#meditate.open .btn', '#armory.open [data-go]', '.mx.pre [data-go]']){ const b = up(s); if (b){ b.click(); return true; } } return false; };
  const fell = () => { G.spawnQueue.length = 0; for (const e of [...GAME.enemies]){ e.dead = true; e.state = 'fade'; e.st = 0.1; } };
  const shut = () => { if (q('#skilltree').style.display === 'flex') q('#continueBtn').click(); };
  const M = () => GAME.missionState(), closing = () => /aftermath|chapterdone/.test(GAME.shared.levelPhase) || (M().won && G.chapter === GAME.chapters().length - 1);   // (a story's last mission goes straight on to its ending)
  const mine = (v) => v && typeof v === 'object' && !Array.isArray(v) && ['jedi', 'mando', 'trooper'].some(h => h in v) ? v[G.hero] || (G.hero === 'trooper' ? v.mando : v.jedi) : v;
  const flat = (v) => (Array.isArray(v) ? v : [v]).filter(Boolean).map(l => typeof l === 'string' ? { who: null, say: l } : l);

  const LATE = 'and one the fight held back';
  window.C = {
    list(){ return GAME.chapters().map((c, i) => ({ i, id: c.id, kind: c.kind, clear: flat(mine(c.lines && c.lines.clear)), says: (c.says || []).map(s => s ? (typeof s === 'string' ? s : s.say) : null), prologue: !!c.prologue })); },
    // a chapter, from its card to the end of its close. pick: which answer to its choice; walk: to the marker once it has all been said
    play(i, { pick = 0, walk = true } = {}){
      const out = { says: [], seen: [], pick: null };
      seen.length = 0; for (const k in last) delete last[k]; eye = false; timers.clear(); GAME.clearComms();
      q('#chapcard').classList.remove('open'); G.cardUp = false; G.skillSelect = false; G.paused = false; G.mode = 'play';
      GAME.startChapter(i); step(5);
      until(() => { const b = q('#chapcard.open [data-go]'); if (b) b.click(); else tidy(); return !q('#chapcard.open') && !G.cardUp && M().o; }, 1200);
      if (!M().o || G.cardUp) throw new Error('its mission never began');
      const c = C.list()[i], n = M().def.objectives.length; eye = true;
      for (let k = 0; k < 900 && !closing(); k++){
        const at = M().i, o = M().o;
        // the last of it ends where it would have, by the foe or on the spot held, with one line about it up and one still waiting
        if (at === n - 1 && o && !M().won){
          if (o.foe || o.quarry) until(() => (M().s || {}).foe && M().s.foe.state !== 'spawn', 600);
          const f = (M().s || {}).foe, p = f ? f.group.position : Array.isArray(o.at) ? { x: o.at[0], z: o.at[1] } : null;
          if (p){ const c = GAME.findClearSpawn(p.x + 1.5, p.z + 1.5, 0.8); player.group.position.set(c.x, 0, c.z); }   // (clear of the walls, so there is a way on from there)
          step(20); GAME.clearComms(); GAME.comms([{ who: 'TEST', say: 'a line of the fight, still up on the strip as it ends' }, { who: 'TEST', say: LATE }]); step(2);
        }
        if (at === n - 1 && ANSWERED[c.id] && !M().won){ const [id, ways] = ANSWERED[c.id]; G.story[id] = out.told = ways[pick]; }
        if (at === 0) until(() => !GAME.commsBusy(), 600);   // (nobody wins the first of them before the words it opened on are over)
        if (!G.cutscene && !M().won) GAME.skipObjective();
        until(() => closing() || M().i !== at || M().won, 60);
        if (M().i !== at && c.says[M().i] && !closing()){   // the next objective has a line of its own: is it said?
          const from = seen.length, want = c.says[M().i], heard = () => seen.slice(from).some(s => s.kind === 'line' && want.startsWith(s.say.slice(0, 30)));
          out.says.push({ i: M().i, want, ok: until(heard, 900) }); GAME.clearComms();
        }
        step(10); if (G.cardUp) tidy();
        if (k > n + 30) throw new Error('its objectives never ended (' + M().i + ' of ' + n + ')');
      }
      const from = seen.findIndex(s => s.kind === 'card'); F = 0;
      // the close (whoever the skipped objectives left standing would be beaten, or left behind on the ground, by now)
      let idle = 0; fell(); const Q = GAME.trail.state(), f = () => T.key('f', 'KeyF');
      for (let k = 0; k < 9000; k++){
        step(1); out.found = out.found || Q.st > 0; out.told = out.told || Q.st === 3;
        // what he left there: F on the mark, and again where it asks for your hand
        if (Q.st < 3) out.at = [T.P().x, T.P().z].map(v => +v.toFixed(1)); if (walk && Q.st === 2 && GAME.work().at && k % 20 === 0) f(); if (Q.st === 3){ const b = GAME.trail.plan().beats[Q.i]; if (b && b.ask && k % 20 === 0) f(); }
        if (q('#chapcard.open .cc-choice')){ step(30); const o = [...document.querySelectorAll('#chapcard .cc-opt')]; out.pick = o[pick].dataset.go; o[pick].click(); step(2); continue; }
        if (GAME.hand.state().id && GAME.work().at && k % 20 === 0) f();   // (a scene that comes before the choice, and wants your hands: game/in-hand.js)
        if (k % 45 === 44) tidy();
        const at = GAME.calmTarget();
        if (walk && at && !GAME.commsBusy() && ++idle > 30) T.walk(at.x, at.z, 9);
        if (GAME.shared.levelPhase === 'travel' || /EPILOGUE/.test(text(q('#chapcard.open .cc-act'))) || G.mode === 'victory'){ out.done = true; break; }   // (its upgrade page is up, or had nothing to offer)
      }
      eye = false; shut(); out.took = F / 60; out.seen = seen.slice(Math.max(0, from)); out.phase = GAME.shared.levelPhase;
      return out;
    },
    // the story's end: its last choice made this way, then the last look at the hero
    end(pick){
      seen.length = 0; for (const k in last) delete last[k]; timers.clear(); GAME.clearComms(); G.story = {}; let won = false;
      q('#chapcard').classList.remove('open'); G.cardUp = false; G.skillSelect = false;
      GAME.startChapter(GAME.chapters().length - 1); step(5);
      until(() => { const b = q('#chapcard.open [data-go]'); if (b) b.click(); else tidy(); return !q('#chapcard.open') && !G.cardUp && !G.cutscene; }, 1500); step(60);
      fell(); step(90); G.story = {}; Object.assign(GAME.PROFILE.profileOf(G.hero), { tales: null, cleared: {} }); GAME.keepsakes.holdLast(GAME.keepsakes.noteKeepsakes('exegol')); eye = true;   // (as game/summary.js recordWin does when the last foe falls, for somebody who never saw this end: told the same way twice, it says nothing)
      F = 0; GAME.campaignWon(() => { won = true; });
      let key = null; const N = GAME.home.state(), f = () => T.key('f', 'KeyF'), F_ = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
      const E = G.hero === 'trooper' ? GAME.docks : GAME.dawn, D = E.state(), there = E.CLASS || E.DOOR; let k = 0;   // (the Jedi's, and the ARC trooper's: F held on the way there, then what it asks for at the end of it. smoke:ilsa and smoke:brothers play them)
      until(() => { if (D.st === E.WALK && !D.skipT){ F_('keyup'); F_('keydown'); } else if (D.st === there && ++k % 20 === 0){ F_('keyup'); if (GAME.work().at) f(); }
        if (N.st && N.st < GAME.home.DONE && !N.skipT && !(N.st === GAME.home.WALK && GAME.commsBusy())){ F_('keyup'); F_('keydown'); }   // (a story that walks you home: its words, then F held past each part of it. smoke:rook plays it)
        if (q('#chapcard.open .cc-choice')){ step(20, { scenes: true }); const o = [...document.querySelectorAll('#chapcard .cc-opt')]; key = o[pick].dataset.go; o[pick].click(); } else { fell(); tidy(); } return /EPILOGUE/.test(text(q('#chapcard.open .cc-act'))); }, 6000, { scenes: true });
      F_('keyup'); eye = false; const out = { key, title: text(q('#chapcard .cc-title')), scene: seen.filter(s => s.kind === 'scene').map(s => s.who + ': ' + s.say) };
      if (N.st) out.scene = GAME.home.words().filter(l => seen.some(s => s.kind === 'line' && l.startsWith(s.who + ': ' + s.say.slice(0, 28))));   // (they are said aloud, on the way to him)
      if (D.st) out.scene = E.data.scenes[D.way].beats.filter(b => b.say).map(b => b.who + ': ' + b.say).filter(l => seen.some(s => s.kind === 'line' && l.startsWith(s.who + ': ' + s.say.slice(0, 28))));
      const b = q('#chapcard.open [data-go]'); if (b) b.click(); step(5);
      const kept = q('#abilitycard.open .ac-keep'); out.left = GAME.keepsakes.all[G.hero].some(K => K.after === 'exegol'); out.early = won; out.kept = kept ? text(q('#abilitycard .ac-title')) : null; if (kept){ q('#abilitycard [data-next]').click(); step(5); }   // (what the last chapter leaves, once its epilogue is read)
      out.won = won; return out;
    },
  };
};

/* ---------- the run ---------- */
const HEROES = (process.env.HERO || 'jedi,mando,trooper').split(','), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, SHOW = !!process.env.SHOW;
const fails = [], errors = [];
const browser = await launchSimBrowser();
const same = (a, b) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();
async function story(hero){
  const errs = [], t0 = Date.now(), say = (m) => console.log(hero.padEnd(8) + m), fail = (m) => { fails.push(hero + ' · ' + m); say('✗ ' + m); };
  const page = await steppedPage(browser, hero, errs);
  await page.evaluate(install);
  await page.evaluate((h) => { const { G } = GAME; G.hero = h; G.storyHero = null; G.actTwo = 'lothal'; G.story = {}; }, hero);
  const list = await page.evaluate(() => C.list());
  let n = 0, shown = 0;
  for (const c of list){
    if (c.kind !== 'mission' || (ONLY && !ONLY.includes(c.id))) continue;
    const t1 = Date.now(), r = await page.evaluate(([i, o]) => { try { return C.play(i, o); } catch(e){ return { err: e.message }; } }, [c.i, { pick: c.i % 2, walk: c.i % 3 !== 2 }]);
    if (r.err){ fail(c.id + ': ' + r.err); continue; }
    n++;
    // the words as they stood with this run's choices (a close can turn on the choice it asks)
    const clear = await page.evaluate((i) => C.list()[i].clear, c.i), pages = r.seen.filter(s => s.kind === 'card' || s.kind === 'line');
    const all = pages.map(s => s.say).join(' ~ ');
    for (const l of clear){
      const at = all.split(l.say.replace(/\s+/g, ' ').trim().slice(0, 28)).length - 1; shown += at ? 1 : 0;
      if (!at) fail(c.id + ': never shown: ' + (l.who ? l.who + ': ' : '') + l.say); else if (at > 1) fail(c.id + ': shown ' + at + ' times: ' + l.say);
    }
    for (const s of r.says) if (!s.ok) fail(c.id + ': objective ' + (s.i + 1) + ' never said: ' + s.want);
    if (pages.some(s => s.say === 'and one the fight held back')) fail(c.id + ': a line about the fight was said after it was over');
    if (!r.done) fail(c.id + ': its close never ended (' + r.phase + ' after ' + r.took.toFixed(0) + ' s)');
    const at = (kind, say) => { const s = r.seen.find(s => s.kind === kind && (!say || same(s.say, say))); return s ? s.t : Infinity; };
    // (not the Jedi's own saber, which is built before the knighting and the Ledger: game/knighting.js)
    const given = Math.min(...r.seen.filter(s => s.kind === 'page' && s.say !== 'the saber ceremony').map(s => s.t), Infinity);
    if (r.pick && at('choice') > given) fail(c.id + ': its choice came after a page it hands over');
    // what he left there, line by line, and before anything the chapter hands over
    const find = await page.evaluate((id) => { const D = GAME.G.hero === 'mando' && GAME.trail.book[id]; return D && !D.in ? { on: [...(D.here || []), ...D.beats].map(l => Array.isArray(l) ? l : [l.who, l.say]).filter(l => l[1]) } : null; }, c.id), went = c.i % 3 !== 2;
    if (find && !r.found) fail(c.id + ': what he left there never came up');
    if (find && went && !r.told) fail(c.id + ': never got to what he left there (stood at ' + r.at + ')'); else if (find && went) for (const [who, l] of find.on){ const n = all.split(l.replace(/\s+/g, ' ').trim().slice(0, 28)).length - 1; if (n !== 1) fail(c.id + ': at what he left there, ' + (n ? 'said ' + n + ' times: ' : 'never said: ') + who + ': ' + l); }
    if (find && went){ const last = r.seen.filter(s => s.kind === 'line' && find.on.at(-1)[1].startsWith(s.say.slice(0, 28)))[0]; if (last && at('page') < last.t) fail(c.id + ': a page came up before what he left there was told'); }
    if (r.pick && at('choice') > at('marker')) fail(c.id + ': its choice came after the marker');
    say(c.id.padEnd(15) + (r.took.toFixed(0) + ' s').padStart(5) + '  ' + clear.length + ' closing' + (r.says.length ? ', ' + r.says.length + ' of its own on the way' : '') + (r.pick ? ', chose ' + r.pick + ' at ' + at('choice').toFixed(0) + ' s' : r.told ? ', ' + r.told + ' before it closed' : '') + (find ? went ? ', what he left there: ' + find.on.length + ' lines' : ', left where it was' : '') + (at('marker') < Infinity ? ', marker at ' + at('marker').toFixed(1) + ' s' : ', no walk') + (SHOW ? '   [' + ((Date.now() - t1) / 1000).toFixed(1) + ' s to test]' : ''));
    if (SHOW) for (const s of r.seen) say('   ' + s.t.toFixed(1).padStart(5) + '  ' + s.kind.padEnd(7) + (s.who ? s.who + ': ' : '') + s.say);
  }
  if (!ONLY || ONLY.includes('end')) for (const pick of [0, 1]){
    const r = await page.evaluate((k) => { try { return C.end(k); } catch(e){ return { err: e.message }; } }, pick);
    if (r.err || !r.won){ fail('the end: ' + (r.err || 'it never came')); continue; }
    if (!r.scene.length) fail('the end, ' + r.key + ': nobody spoke');
    if (r.left && (!r.kept || r.early)) fail('the end, ' + r.key + ': its keepsake never came up after the epilogue');
    say('the end, ' + r.key + ': ' + r.scene.join(' / ') + ' · ' + r.title + (r.kept ? ' · ' + r.kept : ''));
  }
  if (errs.length) fail('page errors: ' + [...new Set(errs)].slice(0, 3).join(' | '));
  errors.push(...errs);
  say(n + ' mission chapters, ' + shown + ' closing lines shown (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
  await page.close();
}
const todo = HEROES.slice(); await Promise.all([0, 1].map(async () => { for (let h; (h = todo.shift()); ) await story(h); }));
await browser.close();
if (fails.length){ console.log('\nCLOSES FAIL\n' + fails.map(f => '  ' + f).join('\n')); process.exit(1); }
console.log('\nCLOSES OK');
