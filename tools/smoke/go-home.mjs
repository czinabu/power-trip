// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOME BETWEEN MISSIONS (game/go-home.js, data/way-home.js), on the BUILT game with the drawing off. The Jedi's story:
//   first    a chapter that ends at home lands you at the temple with nothing to click, greeted, and the last step on the list is
//            the marked spot. One press there and the next chapter's briefing is up, with no page between
//   closed   the game closed at home and opened again: CONTINUE goes on to the next chapter, not back to the close
//   pick     the same where Act II's pick comes next
//   trips    every chapter in the table goes home, each to something that wasn't there the time before, and the rest run straight on
//   again    aboard the ship you may also say straight on
//   others   another hero's story goes straight on, as it did
// co-op: a party goes straight on to the next briefing, where the host can still pick the way home.
// ONLY=first,trips,again,coop · SHOTS=dir saves what each trip looks like · PEER_PORT=…
//   npm run build && npm run smoke:go-home
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import path from 'path';
import { coopPair } from '../coop-pair.mjs';
import { serveGame } from '../serve-game.mjs';

const url = await serveGame(), SHOTS = process.env.SHOTS || '', ONLY = (process.env.ONLY || 'first,trips,again,coop').split(','); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; return ok; };
const step = (ok, what) => { if (!check(ok, what)) throw new Error('stopped there'); };

async function game(browser, seed = {}){
  const errors = [], ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await ctx.addInitScript((seed) => {
    window.LOADED = () => { const b = document.getElementById('boot'); return b.hidden || b.classList.contains('out'); };
    try { if (!localStorage.getItem('sw_seeded')) for (const [k, v] of Object.entries({ sw_seeded: '1', jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', ...seed })) localStorage.setItem(k, v); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, seed);
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.stack || e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const g = { page, errors, ctx };
  g.open = async (again) => { if (again) await page.reload(); else await page.goto(url);
    await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 120000 });
    await page.evaluate((draw) => { if (!draw){ GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; } }, !!SHOTS); };
  g.click = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
  g.way = 'f';   // (asked aboard where to: f home, g straight on)
  g.pages = 0;   // the pages that came up between the press and the briefing
  g.past = async () => { const n = await page.evaluate(() => { let n = 0; for (const s of ['#forms.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open .go']){ const e = document.querySelector(s); if (e && e.offsetParent){ e.click(); n++; } }
    const t = document.getElementById('skilltree'); if (t.style.display === 'flex'){ document.getElementById('continueBtn').click(); n++; } return n; }); g.pages += n; };
  // (the ship between a mission and home is flown in tools/smoke/ship-trips.mjs: here she is skipped, all the way)
  g.come = async (fn, arg, s = 75) => { for (const t = Date.now(); Date.now() - t < s * 1000;){ if (await page.evaluate(fn, arg)) return true; await g.past(); const key = await page.evaluate((to) => { const T = GAME.flight.on() && GAME.flight.trip(); return T && (T.pick && !T.chosen ? to : 'g'); }, g.way); if (key) await page.keyboard.press(key); await page.waitForTimeout(120); }
    console.log('    ' + JSON.stringify(await page.evaluate(() => ({ mode: GAME.G.mode, hub: !!GAME.G.hub, wing: GAME.G.hubWing, ch: GAME.G.chapter, card: document.querySelector('#chapcard.open') ? document.querySelector('#chapcard').textContent.slice(0, 90) : '', skill: GAME.G.skillSelect, paused: GAME.G.paused })))); return false; };
  g.ids = () => page.evaluate(() => GAME.chapters().map(c => c.id));
  g.card = (id) => g.come((id) => LOADED() && GAME.G.mode === 'play' && !!document.querySelector('#chapcard.open .cc-brief') && GAME.chapters()[GAME.G.chapter].id === id, id);
  g.begin = async (hero = 'jedi') => { await g.open(); await g.click('#hero-' + hero); await g.click('#mode-campaign'); await g.click('#goText'); step(await g.come(() => LOADED() && GAME.G.mode === 'play' && !!document.querySelector('#chapcard.open')), hero + ': the story begins'); await page.waitForTimeout(400); };
  // a chapter, won and closed, with the road on next
  g.close = (id) => page.evaluate((id) => { const G = GAME.G, all = GAME.chapters(), at = all.findIndex(c => c.id === id), p = GAME.PROFILE.profileOf('jedi');
    document.getElementById('chapcard').classList.remove('open'); document.body.classList.remove('chapcard-up'); G.cardUp = G.skillSelect = false;
    if (G.hero === 'jedi') p.tales = { jedi: { did: Object.fromEntries(all.slice(0, at + 1).map(c => [c.id, 1])), picks: { ...G.story, ilsa: 'spared', ledger: 'saved' }, got: {} } };
    G.story = { ...G.story, ilsa: 'spared', ledger: 'saved', cross: 'stay', chips: 'stand', hilt: 'his' }; G.chapter = at; G.chapterClosed = at; G.quietDone = at; G.homeDone = null; GAME.nextChapter(); }, id);
  g.home = () => g.come(() => { const G = GAME.G; return LOADED() && G.mode === 'play' && G.hub && G.hubWing === 'landing' && !GAME.flight.on() && !G.paused && !G.skillSelect && !G.cardUp; });
  g.quest = async () => { await g.come(() => !!GAME.shared.hubQuest, null, 60); return page.evaluate(() => { const Q = GAME.shared.hubQuest; return Q && { say: Q.say, who: Q.who, rows: Q.rows.map(r => r.task) }; }); };
  g.shot = async (n) => { if (SHOTS){ await page.waitForTimeout(2500); await page.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
  // from where you land to the marked spot, and off
  g.setOff = async () => {
    const d = await page.evaluate(() => { const { player, G } = GAME, a = GAME.hub.wings.landing.stations.find(s => s.id === 'depart'), s = GAME.hub.point('landing', a.x, a.z), p = player.group.position, d = Math.hypot(p.x - s.x, p.z - s.z); player.group.position.set(s.x - 1, p.y, s.z + 1); G.yaw = Math.PI; return d; });
    await g.come(() => document.getElementById('hubp').classList.contains('on'), null, 8); const say = await page.textContent('#hubp'); g.pages = 0; await page.keyboard.press('f'); return { d, say };
  };
  g.done = async (what) => { check(!errors.length, what + ': no errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join('\n') : '')); await ctx.close(); };
  return g;
}

const parts = {
  async first(browser){
    const g = await game(browser), { page } = g;
    await g.begin(); await g.close('trial-first'); step(await g.home(), 'first: Tarn\'s trial ends at the temple, with nothing to click');
    const k = await page.evaluate(() => JSON.parse(localStorage.getItem('sw_save_auto')).kept.jedi.run); check(k.closed && k.home, 'first: the run is kept, closed and gone home');
    let q = await g.quest(); await g.shot('first'); check(/^Set off for Sallow Reach/.test(q.rows.at(-1)) && q.rows.length === 3, 'first: the starter list ends with the next mission: ' + q.rows.join(' | '));
    const o = await g.setOff(); check(o.d < 9 && /SET OFF: AFTER YOU/.test(o.say), 'first: the spot is ' + o.d.toFixed(1) + ' m from where you land: ' + o.say);
    step(await g.card('after-you'), 'first: one press, and After You\'s briefing is up'); check(g.pages === 0, 'first: no page between');
    await g.close('after-you'); step(await g.home(), 'pick: After You ends at home too'); q = await g.quest();
    check(/^Sixteen out/.test(q.say) && /Vael/i.test(q.who) && /^Set off again$/.test(q.rows.at(-1)), 'pick: greeted for it: ' + q.who + ', ' + q.say + ' | ' + q.rows.join(' | ')); await g.shot('after-you');
    await g.open(true); await page.waitForFunction(() => !document.getElementById('mode-continue').hidden, null, { timeout: 15000 }); await g.click('#mode-continue');
    step(await g.come(() => LOADED() && GAME.G.mode === 'play' && !!document.querySelector('#chapcard.open [data-go="hoth"]')), 'closed: opened again, CONTINUE goes on to Act II\'s pick'); await g.shot('pick');
    await g.click('#chapcard [data-go="hoth"]'); step(await g.card('hoth'), 'pick: and from it to Hoth');
    await g.done('first');
  },
  async trips(browser){
    // (what each has that the last one didn't, for somebody who goes to see it every time)
    const NEW = { 'after-you': /Ledger|clones/, 'trial-acrobat': /Sera/, 'trial-knight': /Kast/, jakku: /Vael by the ship/, mustafar: /place Vael left/, chase: /who is sitting/, 'open-door': /found in the ashes/ };
    const g = await game(browser), { page } = g; await g.begin();
    await page.evaluate(() => { GAME.G.actTwo = 'lothal'; });
    const ids = await g.ids(), go = ['trial-first', 'after-you', 'trial-acrobat', 'trial-knight', 'jakku', 'mustafar', 'chase', 'open-door'], said = new Set(), first = ids.indexOf('trial-first');
    for (const id of go){
      await page.evaluate(() => { GAME.G.actTwo = 'lothal'; }); await g.close(id); step(await g.home(), 'trips: ' + id + ' ends at home');
      const q = await g.quest(), next = ids[ids.indexOf(id) + 1]; await g.shot('trip-' + id);
      check(!said.has(q.say) && (!NEW[id] || q.rows.some(r => NEW[id].test(r))), 'trips: ' + id + ': ' + q.who + ', ' + q.say + ' | ' + q.rows.join(' | ')); said.add(q.say);
      const folk = await page.evaluate(() => GAME.homeFolk ? GAME.homeFolk.homeIn('temple', 'landing', { home: GAME.homeFolk.homeCard('jedi') }).map(P => P.id) : null);
      if (folk) check(folk.includes('vael') === (id === 'jakku'), 'trips: ' + id + ': on the landing platform: ' + (folk.join() || 'nobody of the story'));
      await page.evaluate(() => localStorage.removeItem('sw_hubquest_temple')); await g.setOff(); step(await g.card(next), 'trips: and on to ' + next);
    }
    for (const id of ids.slice(0, first).concat(['lothal', 'hoth', 'return', 'spearhead'])){ const pos = ids.indexOf(id); if (!ids[pos + 1]) continue;
      await page.evaluate(() => { GAME.G.actTwo = 'lothal'; }); await g.close(id); const ok = await g.card(ids[pos + 1]); check(ok, 'trips: ' + id + ' runs straight on to ' + ids[pos + 1]); }
    await g.done('trips');
  },
  async again(browser){
    const g = await game(browser, { sw_hubwelcome_temple: '1', sw_camp_jedi: '1', sw_camp_mando: '1' }), { page } = g; await g.begin();
    await g.close('jakku'); g.way = 'g'; step(await g.card('mustafar'), 'again: asked aboard, straight on goes straight on'); g.way = 'f';
    await g.close('jakku'); step(await g.home(), 'again: and home goes home');
    await g.setOff(); step(await g.card('mustafar'), 'again: and on from there');
    // (Sera, Tarn and General Kast killed at their own trials: nobody is glad to have them home)
    for (const [id, story, say, next] of [['trial-acrobat', { sera: 'struck' }, /where she is/, 'hoth'], ['trial-knight', { sera: 'struck', tarn: 'struck' }, /four places/, 'jakku'], ['trial-knight', { general: 'struck' }, /carried her past me/, 'jakku'], ['mustafar', { general: 'struck' }, /Thirty children, General/]]){
      await page.evaluate(s => { GAME.G.story = { ...GAME.G.story, ...s }; }, story); await g.close(id); step(await g.home(), 'again: home with ' + Object.keys(story).join(' and ') + ' dead'); const q = await g.quest(); check(say.test(q.say) && (id !== 'mustafar' || /SEXTON/i.test(JSON.stringify(q))), 'again: greeted for that: ' + JSON.stringify(q));
      if (next){ await g.setOff(); step(await g.card(next), 'again: and on from there too'); }
    }
    await g.done('again');
    const m = await game(browser); await m.begin('mando'); const ids = await m.ids(); await m.close(ids[1]); check(await m.card(ids[2]), 'others: the Mandalorian\'s story goes straight on'); await m.done('others');
  },
};
async function coop(){
  const errors = [], pair = await coopPair({ port: +(process.env.PEER_PORT || 9189), errors, campaign: 'jedi', hero: 'trooper' });
  try {
    await pair.meet(); const { host, guest, until } = pair; for (const p of [host, guest]) await p.evaluate(() => { C.leave = true; });
    await host.evaluate(() => { const G = GAME.G, at = GAME.chapters().findIndex(c => c.id === 'trial-first'); GAME.startChapter(at); G.chapterClosed = at; G.quietDone = at; GAME.nextChapter(); });
    for (const p of [host, guest]) await until(p, () => !GAME.G.hub && GAME.chapters()[GAME.G.chapter].id === 'after-you' && !!document.querySelector('#chapcard.open .cc-brief'), 60, 'the next briefing');
    check(await host.evaluate(() => !!document.querySelector('#chapcard.open .cc-hub')), 'co-op: a party goes straight on, and the host can still pick the way home');
    check(!errors.length, 'co-op: no errors ' + [...new Set(errors)].slice(0, 2).join('\n'));
  } catch(e){ check(false, 'co-op: ' + e.message); }
  await pair.close();
}

const todo = Object.keys(parts).filter(k => ONLY.includes(k));
await Promise.all((SHOTS ? [0] : [0, 1]).map(async () => { while (todo.length){ const k = todo.shift(), t0 = Date.now();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try { await parts[k](browser); } catch(e){ check(false, k + ': ' + (e.stack || e.message)); } await browser.close(); console.log('  [' + k + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]'); } }));
if (ONLY.includes('coop')) await coop();
console.log(failed ? '\nGO HOME SMOKE FAILED' : '\nevery trip home lands, and sets off again'); process.exit(failed ? 1 : 0);
