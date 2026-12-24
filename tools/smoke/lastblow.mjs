// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST BLOW: how a final boss fight opens its phases, ends and is tried again (boss/finale.js, boss/last-blow.js), on the
// BUILT game with the drawing off and its clock in the test's hands (tools/stepped-page.mjs). For each hero:
//   phases   every final boss opens each phase with its new moves, whether the hero stands close or not, and makes his last stand
//   waits    beaten, he goes to his knees and the fight waits: a mash doesn't end it, nothing hurts him, one press does
//   story    the last chapter: struck down and spared (F held), each is the story's own ending, and the run is won; one of the
//            squad standing right in front of the shot of it is left out of the picture, and only of the picture
//   retry    fall in phase II and the retry comes back to it; on Master it starts from the top
//   alone    the Sith Gate's last duel on its own: only the blow, and the mission is won
// HERO=jedi|mando|trooper runs one of them.   npm run build && npm run smoke:lastblow

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const HEROES = (process.env.HERO || 'jedi,mando,trooper').split(',');
const BOSSES = { jedi: ['vexis', 'kharel'], mando: ['magistrate'], trooper: ['marshal'] };
const ENDINGS = { jedi: ['vexis', 'vael'], mando: ['magistrate', 'judged'], trooper: ['marshal', 'home'] };
const browser = await launchSimBrowser();
let failed = false;

// in the page: its timers on the same clock, and what every case below uses
function helpers(){
  const timers = [], now = () => performance.now(); let id = 1e6;
  window.setTimeout = (cb, ms = 0, ...a) => { timers.push({ id: ++id, at: now() + ms, cb: () => cb(...a) }); return id; };
  window.clearTimeout = (i) => { const k = timers.findIndex(t => t.id === i); if (k >= 0) timers.splice(k, 1); };
  const frame = window.__frame;
  window.__frame = () => { for (const t of timers.slice()) if (t.at <= now()){ const k = timers.indexOf(t); if (k >= 0){ timers.splice(k, 1); t.cb(); } } frame(); };
  const boot = document.getElementById('boot'); if (boot) boot.remove();
  const { G, player } = GAME;
  Object.assign(T, {
    stage: () => { const s = GAME.lastBlowState(); return s ? s.stage : 'none'; },
    prompt: () => { const p = document.getElementById('lastblowp'); return p.classList.contains('on') ? p.textContent : ''; },   // (its text as built: this page never closed the menu it jumped from, which hides the HUD)
    face(e){ const p = T.P(), q = e.group.position; G.yaw = Math.atan2(q.x - p.x, q.z - p.z); },
    // whatever comes up by itself out of the way (the choice cards are not: nothing here should ask one)
    pops(){ for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open [data-go]', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(sel); if (b && !b.closest('.cc-choice')) b.click(); } },
    // brought to his knees in his last phase with the hero in front of him, as the blow that beats him leaves them
    beat(e, d = 2.5){ GAME.finaleMove(null, 3); T.step(4); T.by(e, d); T.face(e); GAME.finaleMove('defeat'); T.need(T.until(() => T.stage() === 'wait', 900), 'he never went to his knees'); T.by(e, d); T.face(e); },
    // the story's last chapter, at its boss (his checkpoint, as a fall to him leaves it)
    throne(){
      GAME.startCampaign(); G.mode = 'play'; T.step(5);
      const list = GAME.chapters(), pos = list.length - 1, c = list[pos];
      if (c.kind !== 'mission') G.checkpoint = { idx: c.level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 };
      GAME.startChapter(pos, { retry: true }); G.mode = 'play';
      return T.toBoss();
    },
    toBoss(){ for (let i = 0; i < 120 && !GAME.finale; i++){ T.pops(); T.step(30); const M = GAME.missionState(); if (G.mission && M.o && !M.o.finale) GAME.skipObjective(); } T.need(GAME.finale, 'the boss never came'); T.step(90, T.pops); T.need(T.until(() => !G.cardUp && !G.cutscene, 600, T.pops), 'a card stayed up over the fight'); return GAME.finale; },
  });
}

const CASES = {
  // the hero steps back in to arm's length twice a second: a fight that never gives him room
  phases(id){
    GAME.sandboxClear(); T.step(30);
    const e = GAME.spawnFinale(id, { x: 0, z: -6 }), F = e.fin, opens = F.def.opens, can = (m) => !F.D.moves[m].able || F.D.moves[m].able(e), seen = [];
    GAME.G.sandboxGod = true; T.put(0, 0);
    const stay = (secs, done) => { let last = F.sig && F.sig.id; for (let k = 0; k < secs * 2 && !(done && done()); k++){ T.by(e, 2.2); T.step(30, () => { T.face(e); const s = F.sig && F.sig.id; if (s && s !== last) seen.push(F.phase + ':' + s); last = s; }); } };
    stay(4);
    for (const p of [2, 3]){
      const own = () => seen.filter(s => s.startsWith(p + ':')).map(s => s.slice(2)), want = opens[p - 1].filter(can);
      T.until(() => !F.sig, 1800); e.hp = e.hpFloor; stay(45, () => want.every(m => own().includes(m)));
      T.need(F.phase === p, id + ' never reached phase ' + p);
      T.need(own().slice(0, want.length).join() === want.join(), id + ' phase ' + p + ' should open with ' + want + ' and showed ' + own());
    }
    const last = Object.values(F.D.moves).find(m => m.once);
    T.until(() => !F.sig, 1800); e.hp = e.hpFloor; stay(6, () => F.used[last.id]);
    T.need(F.used[last.id], id + ' never made his last stand'); T.until(() => !F.sig, 1200);
    e.hp = e.hpFloor; T.until(() => F.over, 300); T.need(F.over, id + ' was not beaten at the end of his bar');
    return seen.length + ' moves';
  },
  waits(id){
    GAME.sandboxClear(); T.step(30);
    const e = GAME.spawnFinale(id, { x: 0, z: -6 }); T.step(60); T.beat(e);
    T.need(e.kneel > 0.9 && e.beaten && !e.dead, 'he is not on his knees');
    for (let i = 0; i < 30; i++){ if (i % 9 === 0) T.down(); if (i % 9 === 4) T.up(); T.step(); }   // (the mash that brought him down)
    T.up(); T.need(T.stage() === 'wait', 'the mash ended it');
    GAME.damageEnemy(e, 5000, null, 0, false, false); T.step(60);
    T.need(T.stage() === 'wait' && !e.dead && e.group.parent, 'something else ended it');
    T.need(/END IT/.test(T.prompt()) && !/HOLD/.test(T.prompt()), 'the prompt says: ' + T.prompt());
    T.by(e, 8); T.step(130); T.need(/GO TO HIM/.test(T.prompt()), 'from afar the prompt says: ' + T.prompt());
    T.press(2); T.step(40); T.need(T.stage() === 'wait', 'a cut far from him ended it');
    T.by(e, 2.5); T.face(e); T.step(70); T.press(2); T.need(T.stage() === 'blow', 'the press did not start the blow');
    T.need(T.until(() => T.stage() === 'fell', 400), 'the blow never landed');
    T.need(T.until(() => e.dead, 300), 'he never fell'); T.until(() => !GAME.finale, 600);
    T.need(!GAME.finale && !GAME.lastBlowState() && !document.body.classList.contains('lastblow'), 'something of the fight is left over');
  },
  story([id, mercy], how){
    const { G } = GAME, e = T.throne(); T.need(e.fin.id === id, 'the last boss is ' + e.fin.id);
    T.beat(e); T.step(70);
    T.need(GAME.lastBlowState().can.spare && /HOLD/.test(T.prompt()), 'mercy is not offered: ' + T.prompt());
    const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
    if (how === 'spare'){
      key('keydown'); T.step(20); key('keyup'); T.step(30); T.need(T.stage() === 'wait', 'a tap of F spared him');   // (let go early: it runs back)
      key('keydown'); T.step(75); key('keyup'); T.need(T.stage() === 'spare', 'F held did not spare him');
    } else T.press(2);
    let asked = false, drawn = 0, inWay = 0, lost = 0;
    const mate = GAME.squad.allies.find(a => a.group), { KC } = GAME.killcam, comp = GAME.gfx.composer, draw = comp.render;
    comp.render = () => { if (mate && KC.w && G.mode === 'play'){ drawn++; if (mate.group.visible) inWay++; } };
    T.until(() => G.mode === 'victory', 60 * 60, () => { asked = asked || !!document.querySelector('#chapcard.open .cc-choice'); T.pops();
      if (mate && KC.w){ if (!mate.group.visible) lost++; mate.group.position.set(KC.lens.x + (KC.look.x - KC.lens.x) * 0.35, mate.group.position.y, KC.lens.z + (KC.look.z - KC.lens.z) * 0.35); } });
    comp.render = draw;
    if (mate) T.need(drawn > 20 && inWay < 4 && !lost, 'of ' + drawn + ' frames of the shot a squadmate stood in ' + inWay + ', and was missing from the game after ' + lost);
    const want = how === 'spare' ? mercy : 'ended';
    T.need(G.mode === 'victory', 'the run was never won'); T.need(!asked, 'the choice was asked again on a card');
    T.need(G.story[id] === want, 'the story says ' + G.story[id] + ', not ' + want);
  },
  alone(){
    const { G } = GAME, def = GAME.missionById('gate-heart');
    GAME.startMission('gate-heart', def.objectives.findIndex(o => o.finale)); G.mode = 'play';
    const e = T.toBoss(); T.beat(e); T.step(70);
    T.need(!GAME.lastBlowState().can.spare, 'mercy was offered outside a story');
    T.key('e', 'KeyE'); T.need(T.until(() => G.mode === 'victory', 60 * 30, T.pops), 'the mission was never won');
  },
  // falls in phase II, up to the press on the retry button
  fall(master){
    const { G, player } = GAME; G.diff = master ? 'master' : 'knight';
    GAME.startMission('gate-heart', GAME.missionById('gate-heart').objectives.findIndex(o => o.finale)); G.mode = 'play';
    const e = T.toBoss(); GAME.finaleMove(null); e.hp = e.hpFloor; T.need(T.until(() => e.fin.phase === 2, 900), 'phase II never came');
    T.tough = false; for (let i = 0; i < 60 && G.mode === 'play'; i++){ player.iT = 0; player.hp = 1; GAME.hurtPlayer(500, null, false, false, false, { unblockable: true, by: e }); T.step(10); }
    T.need(G.mode === 'dead', 'the hero would not fall'); T.step(200); T.tough = true;
    const go = document.getElementById('goText'), words = go.textContent; go.click();
    T.need(words === (master ? 'RETRY THIS OBJECTIVE' : 'RETRY FROM PHASE II'), 'the button says ' + words);
  },
  again(master){
    const { G } = GAME, e = T.toBoss(), want = master ? 1 : 2; G.diff = 'knight';
    T.need(e.fin.phase === want, 'he came back in phase ' + e.fin.phase + ', not ' + want);
    T.need(Math.abs(e.hp / e.maxHp - (master ? 1 : e.fin.def.phaseAt[0])) < 0.05, 'he came back with ' + (e.hp / e.maxHp).toFixed(2) + ' of his bar');
  },
};
async function play(page, name, ...args){ return page.evaluate(([src, args]) => (0, eval)('({' + src + '})')[Object.keys((0, eval)('({' + src + '})'))[0]](...args), [CASES[name].toString(), args]); }

await Promise.all(HEROES.map(async (hero) => {
  const errs = [], ok = (what) => console.log('ok   ' + hero + ': ' + what), step = async (what, fn) => { try { const r = await fn(); ok(what + (r ? ' (' + r + ')' : '')); } catch(e){ failed = true; console.log('FAIL ' + hero + ': ' + what + '\n     ' + String(e.message).split('\n')[0]); } };
  const open = async () => { const page = await steppedPage(browser, hero, errs); await page.evaluate(helpers); return page; };
  let page = await open();
  for (const id of BOSSES[hero]){
    await step(id + ' opens each phase with its new moves and makes his last stand', () => play(page, 'phases', id));
    await step(id + ' waits on his knees for one press, and nothing else', () => play(page, 'waits', id));
  }
  await step('the last duel on its own: only the blow', () => play(page, 'alone'));
  await page.close();
  for (const how of ['strike', 'spare']){ page = await open(); await step('the story\'s last boss, ' + (how === 'spare' ? 'spared' : 'struck down') + ': its own ending', () => play(page, 'story', ENDINGS[hero], how)); await page.close(); }
  for (const master of hero === 'jedi' ? [false, true] : [false]){
    page = await open();
    await step(master ? 'on Master a retry starts from the top' : 'a retry comes back to the phase reached', async () => {
      await play(page, 'fall', master);
      for (let i = 0; i < 40 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){ await page.waitForTimeout(20); await page.evaluate(() => { for (let k = 0; k < 10; k++) __frame(); }); }   // (the click asks for the mouse, and the answer comes on the page's own time)
      return play(page, 'again', master);
    });
    await page.close();
  }
  if (errs.length){ failed = true; console.log('FAIL ' + hero + ': errors\n     ' + [...new Set(errs)].slice(0, 5).join('\n     ')); }
}));
await browser.close();
if (failed){ console.log('\nLAST BLOW SMOKE: FAILED'); process.exit(1); }
console.log('\nLAST BLOW SMOKE: PASSED');
