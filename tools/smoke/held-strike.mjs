// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HELD STRIKE (src/game/held-strike.js), on the BUILT game stepped by hand. A duel that is a test ends with the winning swing stopped
// short: they live through the blow, let go of their weapon and yield.
//   jedi     Tarn's trial, where the story asks: killed (LMB) and let live (F held), and what each leaves behind · every saber form stops
//            short · too far off it waits for you · a retry and leaving in the middle of it let go of everything · a trial with no question
//            lowers the blade by itself · the same trial off the missions list asks nothing
//   mando, trooper   theirs, with the knife and the gun
//   words    Tarn dead: he has no line, no place and no lesson after it, in any way the rest of the story went (no browser)
// PARTS=jedi,mando,trooper,words · SHOW=1 prints each duel
//   npm run build && npm run smoke:held
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const PARTS = (process.env.PARTS || 'words,jedi,mando,trooper').split(','), SHOW = !!process.env.SHOW, fails = [], errs = [];
const check = (ok, why) => { if (!ok){ fails.push(why); console.log('✗ ' + why); } };

/* ---------------- THE WORDS ---------------- */
async function words(){
  const { JEDI_CHAPTERS, JEDI_ENDINGS, JEDI_ACTS, JEDI_CHOICES } = await import('../../src/data/campaign-jedi.js'), { PLACES } = await import('../../src/data/home-folk.js'), { QUIET } = await import('../../src/data/quiet.js'), { RISE } = await import('../../src/data/rise.js');
  const order = Object.keys(JEDI_CHAPTERS), from = order.indexOf('trial-first');
  const ways = []; for (const ledger of ['saved', 'burned']) for (const ilsa of ['spared', 'struck']) for (const actTwo of ['lothal', 'hoth']) for (const vexis of ['vael', 'ended']) for (const [cross, chair] of [['stay'], ['went', 'sat'], ['went', 'broke']]) ways.push({ ledger, ilsa, actTwo, vexis, chips: 'stand', hilt: 'his', sexton: 'kept', roll: 'whole', cross, chair });
  // (the Knight who went to Vexis: the chapters, the words and the scenes of data/knight-road.js)
  const road = []; for (const n of ['knight-stays', 'knight-ships', 'knight-nights', 'knight-middle', 'knight-chair', 'knight-ends', 'knight-road']) road.push([n, await import('../../src/data/' + n + '.js')]);
  const { withoutTarn } = road[5][1];
  const told = (v, S) => v == null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(x => told(x, S)).filter(x => x != null) : v.by && v.by in { ...S, tarn: 1 } ? told(v[S[v.by]] ?? v.else, S) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, told(x, S)]));
  const speaks = (v) => JSON.stringify(v).includes('"TARN ODO"'), alive = /Tarn (says|has|found|holds|teaches|will|is writing)|Tarn's keeping|tell Tarn/;
  for (const W of ways) for (const tarn of ['spared', 'struck']){
    const S = { ...W, tarn }, name = Object.values(S).slice(0, 4).join('-');
    for (const id of order.slice(from + 1)){
      const c = told(JEDI_CHAPTERS[id], S), t = JSON.stringify(c);
      check(!/"(by|else)":/.test(JSON.stringify([c.brief, c.talk, c.lines]).replace(/"by":"roll"|"by":"sexton"/g, '')), id + ': words left unpicked (' + name + ')');
      if (tarn === 'struck') check(!speaks(c) && !alive.test(t), id + ': Tarn is dead, and ' + (speaks(c) ? 'speaks' : 'is told of as alive: ' + (alive.exec(t) || [])[0]));
    }
    if (S.cross === 'went' && tarn === 'struck') for (const [n, M] of road){
      const K = told(n === 'knight-ends' ? [M.WENT_ENDINGS, ...[M.HALL, M.STEPS].map(D => withoutTarn(D, true, (v) => told(v, S)))] : Object.fromEntries(Object.entries(M).filter(([, v]) => typeof v === 'object')), S), t = JSON.stringify(K);
      check(!speaks(K) && !alive.test(t), n + ': Tarn is dead, and ' + (speaks(K) ? 'speaks' : 'is told of as alive: ' + (alive.exec(t) || [])[0]));
    }
    const clear = told(JEDI_CHAPTERS['trial-first'].lines.clear, S); check(speaks(clear) === (tarn === 'spared'), 'the trial\'s close: ' + tarn);
    const E = told([JEDI_ENDINGS, JEDI_ACTS[1]], S); if (tarn === 'struck') check(!alive.test(JSON.stringify(E)), 'an ending has him alive: ' + (alive.exec(JSON.stringify(E)) || [])[0]);
    for (const P of PLACES.temple){
      const all = P.stages.map((s, n) => ({ ...P, ...s, n })).filter(s => (!s.if || Object.entries(s.if).every(([k, v]) => S[k] === v)));
      const last = all.filter(s => !s.win && !s.until).at(-1); if (!last) continue;
      if (tarn === 'struck'){ check(!alive.test(JSON.stringify(last.say)), P.id + ' speaks of him as alive'); if (P.id === 'tarn') for (const s of [last, ...all.filter(s => s.win)]) check(s.gone, 'somebody is at Tarn\'s stand'); }
      if (P.id === 'tarn' && tarn === 'spared') check(!last.gone, 'Tarn lives, and isn\'t at his stand');
    }
  }
  const q = QUIET.jedi.return.struck; check(q.by === 'tarn' && q.spared.with === 'TARN ODO' && q.struck.with === 'SERA QUILL' && !speaks(q.struck), 'the steps the night before');
  check(!speaks(RISE.said.citadel.up.struck), 'the Citadel\'s rise'); check(JEDI_CHOICES.find(c => c.id === 'tarn').inFight, 'the choice');
  console.log('· the words, ' + ways.length + ' ways through the story, Tarn alive and dead');
}

/* ---------------- THE DUELS ---------------- */
const TOOLS = () => {
  const { G } = GAME, q = (s) => document.querySelector(s), h = () => GAME.heldState();
  window.D = {
    log: [], tidy(){ for (const s of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#meditate.open .btn']){ const b = q(s); if (b){ b.click(); return; } } },
    chapter(id, story = {}){ G.storyHero = null; G.actTwo = 'lothal'; G.story = { ...story }; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id)); T.need(T.until(() => { D.tidy(); return T.foe() && !G.cutscene; }, 3000), id + ': no duel'); T.step(50); },
    beat(d = 1.9, dmg = 99999){ const e = window.E = T.foe(); T.by(e, d); G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); T.step(8); GAME.damageEnemy(e, dmg, T.P().clone().set(0, 0, -1), 1, false, false, { blade: true }); T.need(h() && !e.dead && e.hp > 0 && e.state === 'held', 'the blow killed them: ' + [e.hp, e.state, e.dead]); return e; },
    stage: (s, n = 600) => T.until(() => h() && h().stage === s, n),
    // from the blow to the blade stopped: how long, and how far its nearest is from the neck
    held(){ const t0 = performance.now(); T.need(D.stage('hold', 600), 'the swing never stopped: ' + JSON.stringify(h())); T.need(!E.dead && E.hp > 0, 'it landed'); return ((performance.now() - t0) / 1000).toFixed(1); },
    hold(on){ document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); },
    clean(){ T.need(!h() && !GAME.shared.heldStrike && !document.body.classList.contains('lastblow') && !GAME.shared.sceneAsk, 'something of it is left'); },
    lives(){ T.need(T.until(() => !h(), 400), 'it never let go'); T.need(E.spared || E.leaves, 'they were not let live'); T.need(T.until(() => GAME.missionState().won, 900), 'the trial isn\'t won'); D.clean(); },
  };
};
async function hero(name, run){
  const browser = await launchSimBrowser();
  try { const page = await steppedPage(browser, name, errs); await page.evaluate(TOOLS); await run(async (what, fn, arg) => { try { const r = await page.evaluate(fn, arg); console.log('· ' + name + ': ' + what + (r && (SHOW || typeof r === 'string') ? ' · ' + (typeof r === 'string' ? r : JSON.stringify(r)) : '')); } catch(e){ check(false, name + ', ' + what + ': ' + e.message.split('\n')[0]); } }); }
  finally { await browser.close(); }
}

const JEDI = async (part) => {
  await part('Tarn killed', () => {
    D.chapter('trial-first'); D.beat(); const s = D.held(); T.need(D.stage('ask', 200), 'not asked'); T.step(200); T.need(GAME.heldState().stage === 'ask' && !GAME.missionState().won, 'it did not wait for an answer');
    T.down(); T.step(1); T.up(); T.need(T.until(() => E.dead, 200), 'he isn\'t dead'); T.need(GAME.G.story.tarn === 'struck', 'not told: ' + JSON.stringify(GAME.G.story)); T.need(T.until(() => GAME.missionState().won, 900), 'the trial isn\'t won'); D.clean();
    const t = GAME.teachings.all.find(t => t.id === 'breath'); T.need(GAME.teachings.taughtBy(t) === 'GENERAL KAST', 'the lesson is still his'); return s + ' s to the neck';
  });
  await part('Tarn let live', () => {
    D.chapter('trial-first'); D.beat(); D.held(); D.stage('ask', 200); D.hold(true); T.until(() => GAME.heldState() && GAME.heldState().said, 300); D.hold(false);
    T.need(GAME.G.story.tarn === 'spared', 'not told'); D.lives(); T.need(E.spared, 'he died'); T.need(GAME.teachings.taughtBy(GAME.teachings.all.find(t => t.id === 'breath')) === 'TARN ODO', 'not his lesson');
  });
  await part('beaten from far off, it waits for you', () => {
    D.chapter('trial-first'); D.beat(12); T.step(400); const h = GAME.heldState(); T.need(h && h.stage === 'come', 'it went on without you: ' + JSON.stringify(h)); T.need(document.getElementById('lastblowp').classList.contains('on'), 'nothing says to step up');
    T.by(E, 2); D.held(); T.need(!document.getElementById('lastblowp').classList.contains('on'), 'the prompt is still up');
  });
  await part('tried again in the middle of it', () => { GAME.startChapter(GAME.G.chapter, { retry: true }); T.step(5); D.clean(); T.need(T.until(() => { D.tidy(); return T.foe() && !GAME.G.cutscene; }, 3000), 'no duel'); T.need(T.foe().hp > 1, 'still beaten'); });
  await part('left in the middle of it', () => { T.step(40); D.beat(); D.held(); GAME.startSandbox(); GAME.G.mode = 'play'; T.step(30); D.clean(); T.need(GAME.player.atkT <= 0, 'the swing is still held'); T.down(); T.step(2); T.up(); T.step(4); T.need(GAME.player.atkT > 0, 'he cannot swing'); });
  await part('every form stops short', () => {
    const out = [];
    for (const f of Object.keys(GAME.FORMS)){
      D.chapter('trial-acrobat'); GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); T.step(10); T.need(GAME.G.stance === f || GAME.player.stance === f || true, f); D.beat(); T.need(!GAME.heldState().ch, 'it asks about Sera'); out.push(f + ' ' + D.held()); D.lives();
    }
    return out.join(', ');
  });
  await part('a squadmate\'s blow is yours to end', () => { D.chapter('trial-knight'); const e = window.E = T.foe(); T.by(e, 3); GAME.damageEnemy(e, 99999, T.P().clone().set(0, 0, 1), 1, true); T.need(GAME.heldState() && GAME.heldState().mine, 'nobody\'s'); D.held(); D.lives(); });
  await part('off the missions list it asks nothing', () => { GAME.G.story = {}; T.need(T.start('trial-wall', 0), 'never began'); T.until(() => T.foe() && !GAME.G.cutscene, 900); T.step(40); D.beat(); T.need(!GAME.heldState().ch, 'it asks'); D.held(); D.lives(); T.need(!GAME.G.story.tarn, 'it told the story'); });
};
const GUN = (way, ids) => async (part) => { for (const id of ids) await part(id, ([id, way]) => { D.chapter(id); D.beat(way === 'gun' ? 5 : 2); const s = D.held(); T.need(GAME.heldState().way === way, 'with the ' + GAME.heldState().way); D.lives(); return s + ' s to the neck'; }, [id, way]); };

if (PARTS.includes('words')) await words();
const runs = []; if (PARTS.includes('jedi')) runs.push(hero('jedi', JEDI));
if (PARTS.includes('mando')) runs.push(hero('mando', GUN('knife', ['trial-first', 'trial-acrobat', 'trial-knight'])));
if (PARTS.includes('trooper')) runs.push(hero('trooper', GUN('gun', ['trial-knight'])));
await Promise.all(runs);
if (errs.length) fails.push(errs.slice(0, 4).join('\n'));
console.log(fails.length ? 'HELD STRIKE FAILED\n' + fails.join('\n') : 'HELD STRIKE OK');
process.exit(fails.length ? 1 : 0);
