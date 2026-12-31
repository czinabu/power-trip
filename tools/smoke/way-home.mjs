// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME FROM A STORY (game/campaign.js showCard, ui/menus.js goTemple, game/saved-runs.js keptRuns), on the BUILT game with
// the drawing off. For each hero, with a story of their own under way as well as Act IV:
//   card    every chapter of Act IV (and of the story) offers the hero's own hub on its briefing, and going there keeps the chapter
//   table   the hub's table offers CONTINUE ACT IV first, on the right chapter, and it picks up there
//   pause   partway through a chapter the pause screen goes home too, says what that costs, and the chapter is there again after
//   kept    other things played from the hub, and the hero's own story, don't cost Act IV its place, nor Act IV the story's
//   launch  the game closed and opened again: CONTINUE is Act IV, on that chapter, and then the story once that was played last
//   won     Act IV won: its run is done with, and the story's is still there
// co-op (the Jedi hosting, a trooper along): the guest is offered no way home on the card, and when the host goes home the guest comes too, and both go back in.
//   the Sith, who has no part in Act IV: home from a briefing and from partway through, the table picks it up, and so does CONTINUE
// HEROES=jedi,mando,trooper,six · ONLY=solo,coop · SHOTS=dir saves the briefing, the table and the pause screen · PEER_PORT=…
//   npm run build && npm run smoke:way-home
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import path from 'path';
import { coopPair } from '../coop-pair.mjs';
import { serveGame } from '../serve-game.mjs';

const url = await serveGame();   // (over http: a page opened as a file forgets its saves when it is reloaded)
const SHOTS = process.env.SHOTS || '', ONLY = (process.env.ONLY || 'solo,coop').split(','); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino', six: 'academy' };
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; return ok; };
const step = (ok, what) => { if (!check(ok, what)) throw new Error('stopped there'); };   // (one the rest needs)

async function solo(browser, hero){
  const errors = [], ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 }), t0 = Date.now();
  await ctx.addInitScript(() => {
    window.LOADED = () => { const b = document.getElementById('boot'); return b.hidden || b.classList.contains('out'); };
    try {
      if (!localStorage.getItem('sw_seeded')){
        localStorage.setItem('sw_seeded', '1'); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
        for (const h of ['temple', 'kamino', 'covert', 'academy']) localStorage.setItem('sw_hubwelcome_' + h, '1');
        for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
      }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  let page;
  const open = async () => {   // (the first time, and again as somebody closing the game and coming back)
    if (page) await page.reload(); else { page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto(url); }
    await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 120000 });   // (the first loading screen gone: its own timers would lift the next one early, and what is launched behind it is not heard)
    await page.evaluate((draw) => { if (!draw){ GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; } }, !!SHOTS);
  };
  const click = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
  const wait = (fn, arg, ms = 60000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const shot = async (n) => { if (SHOTS){ await page.waitForTimeout(1200); await page.screenshot({ path: path.join(SHOTS, hero + '-' + n + '.png') }); } };
  // whatever stands between a click and play, or comes up on the way in (the forms page, a new gun's card)
  const past = () => page.evaluate(() => { for (const s of ['#forms.open [data-go]', '#armory.open [data-go]', '#armorypick.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open .go']){ const b = document.querySelector(s); if (b && b.offsetParent) return void b.click(); }
    const t = document.getElementById('skilltree'); if (t.style.display === 'flex') document.getElementById('continueBtn').click(); });
  const come = async (fn, arg, s = 75) => { for (const t = Date.now(); Date.now() - t < s * 1000;){ if (await page.evaluate(fn, arg)) return true; await past(); await page.waitForTimeout(150); }
    console.log('    ' + JSON.stringify(await page.evaluate(() => ({ mode: GAME.G.mode, hub: !!GAME.G.hub, ch: GAME.G.chapter, tale: GAME.G.storyHero, card: GAME.G.cardUp, skill: GAME.G.skillSelect, paused: GAME.G.paused, sel: GAME.G.modeSel, open: [...document.querySelectorAll('.open')].map(x => x.id).join(), ov: document.getElementById('overlay').className, go: document.getElementById('goText').textContent, up: document.getElementById('overlay').style.display, boot: document.getElementById('boot').hidden ? 'gone' : document.getElementById('boot').className, focus: document.hasFocus() })))); return false; };
  // (loaded: the loading screen gone, or the next thing launched is not heard, ui/loading.js)
  const card = (tale, ch) => come(([t, c]) => { const G = GAME.G; return LOADED() && G.mode === 'play' && G.cardUp && !!document.querySelector('#chapcard.open .cc-brief') && G.chapter === c && (G.storyHero === 'gate') === (t === 'gate'); }, [tale, ch]);
  const home = () => come((id) => { const G = GAME.G; return LOADED() && G.mode === 'play' && G.hub && G.hubId === id && !G.paused && !G.skillSelect && !G.cardUp; }, HUB[hero]);
  const kept = () => page.evaluate((h) => { const k = (JSON.parse(localStorage.getItem('sw_save_auto') || '{}').kept) || {}; return { gate: k[h + ':gate'] ? k[h + ':gate'].run.chapter : null, story: k[h] ? k[h].run.chapter : null }; }, hero);
  const chapter = async (tale, ch) => { await page.evaluate((c) => GAME.startChapter(c), ch); return card(tale, ch); };
  const hubBtn = () => page.evaluate(() => { const b = document.querySelector('#chapcard.open .cc-hub'); return b && b.offsetParent ? b.textContent : null; });
  // the hub's table: its options, in order
  const table = async () => {
    const at = await page.evaluate(() => { for (const [w, W] of Object.entries(GAME.hub.wings)) for (const s of W.stations || []) if (w !== 'ship' && (s.act === 'council' || s.act === 'ship')) return { w, x: s.x, z: s.z }; });
    await page.evaluate((w) => { if (GAME.G.hubWing !== w) GAME.hub.goWing(w); }, at.w); await come((w) => GAME.G.hubWing === w && GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.skillSelect, at.w);
    for (let i = 0; i < 24 && !(await page.evaluate(() => document.getElementById('hubpanel').classList.contains('open'))); i++){
      await past();
      await page.evaluate(([a, i]) => { const { player } = GAME, an = i * 1.1, q=GAME.hub.point(a.w,a.x+Math.sin(an)*1.9,a.z+Math.cos(an)*1.9); player.group.position.set(q.x,0.6,q.z); player.vel.set(0, 0, 0); }, [at, i]);
      await page.waitForTimeout(350); if (await page.evaluate(() => document.getElementById('hubp').classList.contains('on'))) await page.keyboard.press('f'); await page.waitForTimeout(250);
    }
    return page.evaluate(() => [...document.querySelectorAll('#hubpanel.open .hb-o')].map(o => o.textContent.replace(/\s+/g, ' ').trim()));
  };
  const pick = (re) => page.evaluate((r) => { const o = [...document.querySelectorAll('#hubpanel.open .hb-o')].find(o => new RegExp(r).test(o.textContent)); if (o) o.click(); return !!o; }, re);
  try {
    await open(); await click('#hero-' + hero);
    // a story of their own first, as far as its third chapter
    await click('#mode-campaign'); await click('#goText'); step(await card('story', 0), hero + ': their own story begins'); await chapter('story', 2);
    check(!!(await hubBtn()), hero + ': a story\'s briefing still offers the way home'); await page.waitForTimeout(500);
    await click('#chapcard .cc-hub'); step(await home(), hero + ': and goes there');
    if (hero === 'six'){
      const t = await table(), at = t.findIndex(x => /CONTINUE/i.test(x)); check(at >= 0 && /Chapter 2/i.test(t[at]) && !t.some(x => /ACT IV/i.test(x)), hero + ': the black table has the story on it, and no Act IV: ' + t.slice(0, 4).join(' | ')); await shot('table');
      await pick('CONTINUE'); step(await card('story', 2), hero + ': and it picks up where it was');
      await click('#chapcard [data-go="1"]'); await come(() => { const G = GAME.G; if (G.cutscene) GAME.cutscene.skipScene(); return !G.cardUp && !G.skillSelect && !G.cutscene && GAME.missionState().o; }); await page.waitForTimeout(600);
      await page.keyboard.press('Tab'); check(await wait(() => document.getElementById('overlay').classList.contains('st-pause') && document.getElementById('templeBtn').offsetParent), hero + ': the pause screen goes home: ' + await page.textContent('#templeBtn'));
      await click('#templeBtn'); await click('#homeYes'); step(await home(), hero + ': home from partway through');
      await open(); await wait(() => !document.getElementById('mode-continue').hidden, null, 15000); check(!(await page.evaluate(() => document.getElementById('mode-continue').hidden)), hero + ': opened again, there is a CONTINUE: ' + await page.textContent('#contMd'));
      await click('#mode-continue'); step(await card('story', 2), hero + ': and it goes there');
      check(!errors.length, hero + ': no errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join('\n') : '')); await ctx.close(); return;
    }
    // Act IV, from the hub
    await page.evaluate(() => GAME.hub.launch('gate')); step(await card('gate', 0), hero + ': Act IV begins beside it');
    const names = []; for (let c = 0; c < 6; c++){ if (c) await chapter('gate', c); names.push(await hubBtn()); }
    check(names.every(n => /^Back to /.test(n || '')), hero + ': every chapter of Act IV offers it: ' + names.join(' | '));
    await chapter('gate', 2); await shot('briefing'); await click('#chapcard .cc-hub'); step(await home(), hero + ': from The Buyer to ' + HUB[hero]);
    let k = await kept(); check(k.gate === 2 && k.story === 2, hero + ': both runs are kept: ' + JSON.stringify(k));
    // something else from the hub, home again
    await page.evaluate(() => GAME.hub.launch('mission', 'refuge')); await come(() => GAME.G.mode === 'play' && GAME.G.mission && GAME.G.chapter < 0 && !GAME.G.paused && LOADED());
    await page.evaluate(() => GAME.saves.writeSlot('auto', { auto: true })); k = await kept(); check(k.gate === 2 && k.story === 2, hero + ': and a mission played from the hub leaves them: ' + JSON.stringify(k));
    await page.keyboard.press('Tab'); await wait(() => document.getElementById('overlay').classList.contains('st-pause')); await click('#templeBtn');
    check(/progress in it will be lost/.test(await page.textContent('#homeconfirm .hc-q')), hero + ': a mission still says it would be lost'); await click('#homeYes'); await home();
    let t = await table(); check(/CONTINUE ACT IV/i.test(t[0] && hero !== 'mando' ? t[0] : t.find(x => !/BOARD/i.test(x)) || '') && /Chapter 3.*The Buyer/i.test(t.join(' ')), hero + ': the table puts Act IV first: ' + t.slice(0, 3).join(' | '));
    check(t.some(x => /CONTINUE THE (CAMPAIGN|HUNT)/i.test(x)), hero + ': with their own story to continue beside it'); await shot('table');
    await pick('CONTINUE ACT IV'); step(await card('gate', 2), hero + ': and it picks up at The Buyer');
    // partway through it
    await click('#chapcard [data-go="1"]'); await come(() => { const G = GAME.G; if (G.cutscene) GAME.cutscene.skipScene(); return !G.cardUp && !G.skillSelect && !G.cutscene && GAME.missionState().o; }); await page.waitForTimeout(600);
    await page.evaluate(() => { GAME.G.fromHub = false; }); await page.keyboard.press('Tab');   // (as if begun from the title screen)
    check(await wait(() => document.getElementById('overlay').classList.contains('st-pause') && document.getElementById('templeBtn').offsetParent), hero + ': the pause screen goes home partway through, from the title screen too: ' + await page.textContent('#templeBtn'));
    await click('#templeBtn'); check(/saved.*starts again/.test(await page.textContent('#homeconfirm .hc-q')), hero + ': and says the chapter starts again'); await shot('pause');
    await click('#homeYes'); step(await home(), hero + ': home from partway through'); k = await kept(); check(k.gate === 2 && k.story === 2, hero + ': both still kept: ' + JSON.stringify(k));
    // closed and opened again
    await open(); const line = async () => { await wait(() => !document.getElementById('mode-continue').hidden, null, 15000); return page.evaluate(() => (document.getElementById('mode-continue').hidden ? 'none' : document.getElementById('contMd').textContent) + ' · ' + GAME.G.hero); };
    let l = await line(); check(/Act IV.*BUYER/i.test(l) && l.endsWith(hero), hero + ': opened again, CONTINUE is Act IV: ' + l);
    await click('#mode-continue'); step(await card('gate', 2), hero + ': and goes there');
    // the story now, and it leaves Act IV alone
    await click('#chapcard .cc-hub'); await home(); await page.evaluate(() => { GAME.hub.goWing(Object.keys(GAME.hub.wings).find(w => w !== GAME.G.hubWing)); setTimeout(() => GAME.hub.launch('campaign'), 300); });   // (while the hub's next room is still loading: the start waits its turn, ui/loading.js)
    step(await card('story', 2), hero + ': their own story picks up where it was'); await chapter('story', 3); await page.waitForTimeout(700);
    k = await kept(); check(k.gate === 2 && k.story === 3, hero + ': going on with it leaves Act IV alone: ' + JSON.stringify(k));
    await open(); l = await line(); check(/^Story/.test(l) && l.endsWith(hero), hero + ': and CONTINUE is the story, played last: ' + l);
    // Act IV won
    await click('#mode-gate'); await click('#goText'); step(await card('gate', 2), hero + ': the ACT IV tile still has The Buyer');
    await page.evaluate(() => GAME.saves.writeSlot('auto', { auto: true, finished: true })); k = await kept(); check(k.gate === null && k.story === 3, hero + ': won, it is done with, and the story is not: ' + JSON.stringify(k));
  } catch(e){ check(false, hero + ': ' + (e.stack || e.message)); }
  check(!errors.length, hero + ': no errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join('\n') : '') + '  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
  await ctx.close();
}

async function coop(){
  const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9187), errors, campaign: 'jedi', hero: 'trooper' });
  try {
    await pair.meet(); const { host, guest, until } = pair;
    await host.evaluate(() => { GAME.G.storyHero = 'gate'; GAME.G.actTwo = null; }); await pair.chapter('gate-mando', 0);
    for (const p of [host, guest]) await p.evaluate(() => { C.leave = true; }); await host.evaluate(() => GAME.startChapter(3));
    await until(guest, () => GAME.G.chapter === 3 && !!document.querySelector('#chapcard.open .cc-brief'), 40, 'the guest\'s own card');
    check(await host.evaluate(() => !!document.querySelector('#chapcard.open .cc-hub')) && await guest.evaluate(() => !document.querySelector('#chapcard.open .cc-hub')), 'co-op: the way home is the host\'s to take');
    await host.evaluate(() => document.querySelector('#chapcard .cc-hub').click());
    await until(host, () => GAME.G.hub && GAME.G.mode === 'play', 40, 'the host getting home');
    check(await host.evaluate(() => JSON.parse(localStorage.getItem('sw_save_auto')).kept['jedi:gate'].run.chapter === 3), 'co-op: the host\'s run is kept');
    await until(guest, () => GAME.G.hub && GAME.G.mode === 'play' && !GAME.G.cardUp, 30, 'the guest coming home with them'); const g = await guest.evaluate(() => ({ mode: GAME.G.mode, hub: !!GAME.G.hub, ch: GAME.G.chapter, guest: !!GAME.G.coopGuest, party: !!GAME.G.partyRun, card: !!GAME.G.cardUp, banner: document.getElementById('banner').textContent }));
    check(g.hub && !g.guest, 'co-op: the guest, who joined by the room\'s code, comes home with them: ' + JSON.stringify(g));
    // and out again together, to the same chapter
    await host.evaluate(() => { C.leave = false; GAME.hub.launch('gate'); }); await guest.evaluate(() => { C.leave = true; });
    await until(host, () => GAME.G.chapter === 3 && GAME.G.storyHero === 'gate', 40, 'Act IV picking up'); await until(guest, () => GAME.G.coopGuest && GAME.G.chapter === 3 && GAME.G.storyHero === 'gate', 40, 'the guest following'); check(true, 'co-op: and both go back in to the chapter they left');
    check(!errors.length, 'co-op: no errors ' + [...new Set(errors)].slice(0, 2).join('\n'));
  } catch(e){ check(false, 'co-op: ' + e.message); }
  await pair.close();
}

// the heroes side by side, each in a browser of its own (nothing is drawn, so most of it is waiting); one at a time for pictures
if (ONLY.includes('solo')){
  const one = async (h) => { const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); await solo(browser, h); await browser.close(); };
  const heroes = (process.env.HEROES || 'jedi,mando,trooper,six').split(',');
  // (two at a time: GitHub's machines have four cores, and three games at once crawl on the slow ones)
  await Promise.all((SHOTS ? [0] : [0, 1]).map(async () => { while (heroes.length) await one(heroes.shift()); }));
}
if (ONLY.includes('coop')) await coop();
console.log(failed ? '\nWAY HOME SMOKE FAILED' : '\nthere is a way home from every chapter'); process.exit(failed ? 1 : 0);
