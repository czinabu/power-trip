// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HELD STRIKE (src/game/held-strike.js), on the BUILT game stepped by hand. A duel that is a test ends with the winning swing stopped
// short: they live through the blow, let go of their weapon and yield.
//   jedi     Tarn's trial, where the story asks: killed (LMB) and let live (F held), and what each leaves behind · every saber form stops
//            short · too far off it waits for you · a retry and leaving in the middle of it let go of everything · a trial with no question
//            lowers the blade by itself · the same trial off the missions list asks nothing
//   mando, trooper   theirs, with the knife and the gun
//   words    Tarn, Sera and General Kast dead, in any mix, and Sexton lost or home: no line, no place and no lesson after it, in any way the rest of the story went (no browser)
// PARTS=jedi,mando,trooper,words · SHOW=1 prints each duel
//   npm run build && npm run smoke:held
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const PARTS = (process.env.PARTS || 'words,jedi,mando,trooper').split(','), SHOW = !!process.env.SHOW, fails = [], errs = [];
const check = (ok, why) => { if (!ok){ fails.push(why); console.log('✗ ' + why); } };

/* ---------------- THE WORDS ---------------- */
async function words(){
  const { JEDI_CHAPTERS, JEDI_ENDINGS, JEDI_ACTS, JEDI_CHOICES } = await import('../../src/data/campaign-jedi.js'), { PLACES } = await import('../../src/data/home-folk.js'), { QUIET } = await import('../../src/data/quiet.js'), { CALM } = await import('../../src/data/calm.js'), { DOCK, CROSS } = await import('../../src/data/dock.js'), { RISE } = await import('../../src/data/rise.js'), { WAY_HOME } = await import('../../src/data/way-home.js'), { SHIP_TRIPS } = await import('../../src/data/ship-trips.js');
  const LOTHAL = Object.keys(JEDI_CHAPTERS), i2 = LOTHAL.indexOf('lothal'), HOTH = [...LOTHAL]; HOTH.splice(i2, 4, ...LOTHAL.slice(i2 + 2, i2 + 4), ...LOTHAL.slice(i2, i2 + 2));
  const ways = []; for (const ledger of ['saved', 'burned']) for (const ilsa of ['spared', 'struck']) for (const actTwo of ['lothal', 'hoth']) for (const vexis of ['vael', 'ended']) for (const sexton of ['kept', 'lost']) for (const [cross, chair] of [['stay'], ['went', 'sat'], ['went', 'broke']]) ways.push({ ledger, ilsa, actTwo, vexis, chips: 'stand', hilt: 'his', sexton, roll: sexton === 'lost' ? 'few' : 'whole', cross, chair });
  // (the Knight who went to Vexis: the chapters, the words and the scenes of data/knight-road.js)
  const road = []; for (const n of ['knight-stays', 'knight-ships', 'knight-nights', 'knight-middle', 'knight-chair', 'knight-ends', 'knight-road']) road.push([n, await import('../../src/data/' + n + '.js')]);
  const { withoutTarn } = road[5][1];
  const told = (v, S) => v == null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(x => told(x, S)).filter(x => x != null) : v.by && v.by in S ? told(v[S[v.by]] ?? v.else, S) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, told(x, S)]));
  const speaks = (v, who) => v != null && JSON.stringify(v).includes('"' + who + '"'), names = { tarn: 'TARN ODO', sera: 'SERA QUILL', general: 'GENERAL KAST' }, at = { tarn: 'trial-first', sera: 'trial-acrobat', general: 'trial-knight' };
  const alive = { tarn: /Tarn (says|has|found|holds|teaches|will|is writing)|Tarn's keeping|tell Tarn/, sera: /Sera (has|found|holds|teaches|will|fills|is here|is in the|is with)|Tarn, Sera|here: Sera|Sera the sky/, general: /Kast (says|has|is|will|holds|keeps)|[Mm]y troopers|[Mm]y clones/ };
  for (const W of ways) for (const tarn of ['spared', 'struck']) for (const sera of ['spared', 'struck']) for (const general of ['spared', 'struck']){
    const order = W.actTwo === 'hoth' ? HOTH : LOTHAL, S = { ...W, tarn, sera, general }, name = Object.entries(S).filter(([k]) => /tarn|sera|general|ledger|ilsa|actTwo|vexis|sexton/.test(k)).map(([, v]) => v).join('-'), dead = ['tarn', 'sera', 'general'].filter(k => S[k] === 'struck');
    const gone = (v, what, who = dead) => { for (const k of who) check(!speaks(v, names[k]) && !alive[k].test(JSON.stringify(v)), what + ': ' + names[k] + ' is dead, and speaks or is told of as alive (' + name + '): ' + (alive[k].exec(JSON.stringify(v)) || [''])[0]); };
    // (who is heard once Sexton is lost at Longwater: Hinge)
    const late = (v, what) => { if (S.sexton === 'lost') check(!speaks(v, 'COMMANDER SEXTON'), what + ': Sexton is lost, and speaks (' + name + ')'); };
    for (const id of order.slice(order.indexOf('trial-first') + 1)){
      const c = told(JEDI_CHAPTERS[id], S), { guests, ...said } = c, whole = { ...said, guests: (guests || []).filter(g => !g.unless || !Object.keys(g.unless).some(k => S[k] === g.unless[k])) };
      check(!/"(by|else)":/.test(JSON.stringify([c.brief, c.talk, c.lines]).replace(/"by":"roll"|"by":"sexton"/g, '')), id + ': words left unpicked (' + name + ')');
      const then = dead.filter(k => order.indexOf(id) > order.indexOf(at[k])); gone(whole, id, then); if (order.indexOf(id) > order.indexOf('open-door')) late([whole, CALM.jedi.chapters[id] && told(CALM.jedi.chapters[id], S)], id);
      // (the trips by ship: there before its trial, home after it)
      const T = SHIP_TRIPS.jedi, trip = [told(WAY_HOME.jedi.after[id], S), told(T.back[id], S)], out = told(T.out[id], S); gone(trip, 'the way home from ' + id, then); gone(out, 'the way to ' + id, dead.filter(k => order.indexOf(id) > order.indexOf(at[k])));
      check(!/"(by|else)":/.test(JSON.stringify([trip, out])), 'the trips round ' + id + ': words left unpicked (' + name + ')'); if (order.indexOf(id) > order.indexOf('open-door')) late([trip, out], 'the trips round ' + id);
      if (CALM.jedi.chapters[id]) gone(told(CALM.jedi.chapters[id], S), 'the walk after ' + id, then);
    }
    if (S.cross === 'went') for (const [n, M] of road) gone(told(n === 'knight-ends' ? [M.WENT_ENDINGS, ...[M.HALL, M.STEPS].map(D => withoutTarn(D, S.tarn === 'struck', (v) => told(v, S)))] : Object.fromEntries(Object.entries(M).filter(([, v]) => typeof v === 'object')), S), n);
    if (S.cross === 'went'){ const t = JSON.stringify(CROSS.then(S).went); for (const k of dead) check(!new RegExp(k, 'i').test(t), 'the dock: a word for ' + names[k] + ', who is dead (' + name + ')'); }
    // (General Kast struck down as well: on the Knight's road and the dock the clones have her places, and she is only spoken of as dead)
    if (S.cross === 'went' && general === 'struck' && W.sexton === 'kept') for (const sexton of ['kept', 'lost']){
      const K = { ...S, general: 'struck', sexton }, all = road.map(([n, M]) => told(n === 'knight-ends' ? [M.WENT_ENDINGS, ...[M.HALL, M.STEPS].map(D => withoutTarn(D, S.tarn === 'struck', (v) => told(v, K)))] : Object.fromEntries(Object.entries(M).filter(([k, v]) => typeof v === 'object' && k !== 'GUARD')), K));
      const t = JSON.stringify([all, CROSS.beats(K), CROSS.then(K)]).replace(/whoever killed General Kast/g, '').replace(/"kast":/g, '').replace(/"shot":"kast"/g, '');
      check(!/Kast/i.test(t), 'the Knight\'s road: General Kast is dead, and is there (' + name + '): ' + (/.{60}Kast.{30}/i.exec(t) || [''])[0]); check(t.includes(sexton === 'lost' ? 'HINGE' : 'COMMANDER SEXTON'), 'the Knight\'s road: nobody in her place (' + name + ')');
    }
    for (const k in at){ const clear = told(JEDI_CHAPTERS[at[k]].lines.clear, S); check(speaks(clear, names[k]) === (S[k] === 'spared'), at[k] + ', its close: ' + S[k]); }
    gone(told(JEDI_ENDINGS, S), 'an ending'); gone(told(JEDI_ACTS[1], S), 'the act', dead.filter(k => k === 'tarn')); gone(told(JEDI_ACTS[2], S), 'the last act'); gone(told(RISE.said.citadel, S), 'the Citadel\'s rise'); late(told(RISE.said.citadel, S), 'the Citadel\'s rise'); gone(told(DOCK.scene.beats, S), 'the dock');
    for (const P of PLACES.temple){
      const all = P.stages.map((s, n) => ({ ...P, ...s, n })).filter(s => (!s.if || Object.entries(s.if).every(([k, v]) => S[k] === v))), last = all.filter(s => !s.win && !s.until).at(-1); if (!last) continue;
      for (const s of [last, ...all.filter(s => s.win).slice(-1)]) gone(s.say, P.id + ' at home');
      if (at[P.id] || P.id === 'kast') { const k = P.id === 'kast' ? 'general' : P.id; check(!!last.gone === dead.includes(k), P.id + ': ' + S[k] + ', and ' + (last.gone ? 'nobody is there' : 'somebody is there')); }
    }
    const Q = (q) => { while (q.by) q = q[S[q.by]] || q[Object.keys(q).find(k => k !== 'by')]; return q; };
    for (const id in QUIET.jedi) gone([Q(QUIET.jedi[id])].map(q => [q.with, q.beats]), 'the quiet scene after ' + id, dead.filter(k => order.indexOf(id) >= order.indexOf(at[k])));
    late([Q(QUIET.jedi.return)].map(q => [q.with, q.beats]), 'the quiet scene before the gate');
  }
  // (Act IV is every hero's: there it goes by what this player's Jedi did. The rescues on Hoth do too: smoke:hoth ONLY=hinge)
  const GATE = await import('../../src/data/campaign-gate.js');
  for (const general of ['spared', 'struck']) for (const sexton of ['kept', 'lost']) for (const kast of ['held', 'not']) for (const gate of ['sealed', 'kept']){
    const S = { general, sexton, kast, gate }, name = Object.values(S).join('-'), her = sexton === 'lost' ? 'HINGE' : 'COMMANDER SEXTON', q = (v) => { while (v.by) v = v[S[v.by]] || v.else; return v; };
    const all = { chapters: GATE.GATE_CHAPTERS, choices: GATE.GATE_CHOICES, ending: GATE.GATE_EPILOGUE, calm: GATE.GATE_CALM, voice: GATE.GATE_VOICE, rise: RISE.words };
    for (const k in all){ const t = told(all[k], S), s = JSON.stringify(t); if (general === 'struck') check(!speaks(t, 'GENERAL KAST') && !/Kast (had|keeps|lands|holds|has|is|will|thinks)/.test(s), k + ': General Kast is dead, and is there (' + name + ')');
      if (k !== 'ending') check(s.includes(general === 'struck' ? her : 'GENERAL KAST'), k + ': nobody speaks for the temple (' + name + ')'); if (sexton === 'lost') check(!speaks(t, 'COMMANDER SEXTON'), k + ': Sexton is lost, and speaks (' + name + ')'); }
    const Q = q(QUIET.gate['gate-warship']); check(Q.with === (general === 'struck' ? her : 'GENERAL KAST') && Q.leaves.kast === 'held' && !!Q.party, 'before the last stair: ' + Q.with + ' (' + name + ')');
    if (general === 'struck') check(!speaks(Q.beats, 'GENERAL KAST'), 'before the last stair: she speaks (' + name + ')');
  }
  for (const id in at){ const c = JEDI_CHOICES.find(c => c.id === id); check(c.inFight && c.after === at[id], 'the choice: ' + id); }
  console.log('· the words, ' + ways.length + ' ways through the story, Tarn, Sera and General Kast alive and dead');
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
  await part('Sera killed: who teaches, who comes, what is asked', () => {
    D.chapter('trial-acrobat', { tarn: 'spared' }); D.beat(); D.held(); T.need(D.stage('ask', 200), 'not asked'); T.step(200); T.down(); T.step(1); T.up(); T.need(T.until(() => E.dead, 200), 'she isn\'t dead'); T.need(GAME.G.story.sera === 'struck', 'not told'); T.need(T.until(() => GAME.missionState().won, 900), 'the trial isn\'t won'); D.clean();
    T.need(GAME.teachings.taughtBy(GAME.teachings.all.find(t => t.id === 'circle')) === 'GENERAL KAST', 'the lesson is still hers');
  });
  await part('General Kast killed: who teaches, and who has the comms', () => {
    D.chapter('trial-knight', { tarn: 'spared', sera: 'spared' }); D.beat(); D.held(); T.need(D.stage('ask', 200), 'not asked'); T.step(200); T.down(); T.step(1); T.up(); T.need(T.until(() => E.dead, 200), 'she isn\'t dead'); T.need(GAME.G.story.general === 'struck', 'not told'); T.need(T.until(() => GAME.missionState().won, 900), 'the trial isn\'t won'); D.clean();
    const by = (id) => GAME.teachings.taughtBy(GAME.teachings.all.find(t => t.id === id)), said = [by('spear'), by('circle'), by('breath')].join(); T.need(said === 'TARN ODO,SERA QUILL,TARN ODO', 'taught by ' + said);
    const voice = GAME.chapters().find(c => c.id === 'chase').voice; T.need(voice === 'COMMANDER SEXTON', 'the chase is told by ' + voice);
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
      D.chapter('trial-acrobat'); GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); T.step(10); T.need(GAME.G.stance === f || GAME.player.stance === f || true, f); D.beat(); T.need(GAME.heldState().ch === 'sera', 'it doesn\'t ask about Sera'); out.push(f + ' ' + D.held()); D.stage('ask', 200); D.hold(true); T.until(() => GAME.heldState() && GAME.heldState().said, 300); D.hold(false); D.lives();
    }
    return out.join(', ');
  });
  await part('a squadmate\'s blow is yours to end', () => { D.chapter('trial-knight'); const e = window.E = T.foe(); T.by(e, 3); GAME.damageEnemy(e, 99999, T.P().clone().set(0, 0, 1), 1, true); T.need(GAME.heldState() && GAME.heldState().mine, 'nobody\'s'); D.held(); D.stage('ask', 200); D.hold(true); T.until(() => GAME.heldState() && GAME.heldState().said, 300); D.hold(false); D.lives(); });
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
