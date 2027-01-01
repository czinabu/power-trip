// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOME TELLS THE STORY SMOKE TEST — who has moved into each hero's hub, who is missing from it, and what they say
// (data/home-folk.js, game/home-folk.js, game/home-talk.js), on the BUILT game:
//   · every stage of every place, reached by the chapters and choices that lead to it: somebody stands where the story says
//     (or nobody does, where they are missing), on the floor, clear of the stations, and F offers TALK or LOOK there;
//   · the first word is theirs, once; F after that goes through what they have to say;
//   · coming home, the questline sends you to at most two of the new faces, and the step is done when you get there;
//   · a hero with no story yet, a save from before any of this (one step for all of them), and a story being played again.
//   npm run build && npm run smoke:home-story   (HEROES=jedi,mando,trooper,six · ONLY=stages,talk,news,saves · VISIT=tarn: only the stages whose chapter or answers match)
// The first two parts by themselves; the questline and the saves are smoke:home-news (home-news.mjs), or the whole takes GitHub's slow machines over its 25 minutes.

import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { PLACES } from '../../src/data/home-folk.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), dist = path.join(root, 'dist/index.html');
if (!existsSync(dist)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const HEROES = (process.env.HEROES || 'jedi,mando,trooper,six').split(','), ONLY = (process.env.ONLY || 'stages,talk').split(',');
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };

const HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino', six: 'academy' };
const ORDER = {
  jedi: 'last-lesson siege archive refuge trial-first lothal trial-acrobat hoth trial-knight jakku mustafar chase open-door return spearhead chains exegol',
  mando: 'finding finding-day siege archive refuge trial-first lothal trial-acrobat hoth trial-knight jakku mustafar chase spearhead exegol',
  trooper: 'order siege archive refuge trial-first lothal trial-acrobat hoth trial-knight jakku mustafar chase spearhead exegol',
  six: 'quiet-ship other-door ash-road seven wardens-clerk tove quiet-house keeper empires-count night-vael-came thirtieth-night open-door-six throne-six whoever-stays black-ships twenty-seven-nights middle-road empty-chair' };
const END = (hero) => ORDER[hero].split(' ').at(-1), SOMEBODY = { six: 'empires-count' };   // (…: when there is still somebody at home to talk to)
// [the last chapter played (- for none), the answers given, which of the first pair was played first]: between them they pass through every stage there is
const VISITS = {
  six: [['-', {}], ['quiet-ship', {}], ['other-door', { daybook: 'took' }], ['other-door', { daybook: 'burned' }], ['ash-road', { bex: 'taught' }], ['ash-road', { bex: 'carried' }], ['seven', {}], ['wardens-clerk', { clerk: 'dragged' }], ['wardens-clerk', { clerk: 'left' }], ['tove', { tove: 'back' }], ['tove', { tove: 'run' }], ['tove', { clerk: 'dragged' }, 'hoth'], ['tove', { clerk: 'left' }, 'hoth'], ['quiet-house', {}], ['keeper', {}], ['empires-count', { tove: 'back', clerk: 'dragged' }], ['empires-count', { tove: 'run', clerk: 'left' }], ['night-vael-came', { clerk: 'dragged' }], ['thirtieth-night', { wall: 'back' }], ['thirtieth-night', { wall: 'away' }], ['whoever-stays', { wall: 'back', tove: 'back', clerk: 'dragged', bex: 'carried' }], ['whoever-stays', { wall: 'back', tove: 'run', clerk: 'left', bex: 'taught' }], ['black-ships', { wall: 'back', tove: 'back', clerk: 'dragged' }], ['open-door-six', { wall: 'away', tove: 'back', clerk: 'dragged' }], ['throne-six', { wall: 'away', tove: 'back', clerk: 'dragged' }]],
  jedi: [['-', {}], ['last-lesson', {}], ['siege', {}], ['trial-first', {}], ['trial-first', { ledger: 'burned' }], ['trial-acrobat', {}], ['trial-knight', { ledger: 'burned' }], ['jakku', {}], ['mustafar', { ledger: 'saved' }], ['chase', { ilsa: 'spared' }], ['open-door', { ledger: 'saved' }], ['open-door', { ledger: 'burned' }], ['chains', { ilsa: 'struck' }],
    ['exegol', { ledger: 'saved', ilsa: 'spared', vexis: 'vael' }], ['exegol', { ledger: 'burned', ilsa: 'spared', vexis: 'ended' }], ['exegol', { ledger: 'saved', ilsa: 'struck', vexis: 'vael' }], ['exegol', { ledger: 'burned', ilsa: 'struck', vexis: 'ended' }],
    // (Tarn killed at his own trial)
    ['trial-first', { tarn: 'struck' }], ['trial-first', { tarn: 'struck', ledger: 'burned' }], ['trial-acrobat', { tarn: 'struck' }], ['trial-knight', { tarn: 'struck' }], ['mustafar', { tarn: 'struck' }],
    ['open-door', { tarn: 'struck', ledger: 'saved' }], ['open-door', { tarn: 'struck', ledger: 'burned' }],
    ['exegol', { tarn: 'struck', ledger: 'saved', ilsa: 'spared', vexis: 'vael' }], ['exegol', { tarn: 'struck', ledger: 'burned', ilsa: 'struck', vexis: 'ended' }],
    // (Sera killed at hers; and both)
    ['trial-acrobat', { sera: 'struck' }], ['trial-acrobat', { sera: 'struck', ledger: 'burned' }], ['trial-knight', { sera: 'struck' }], ['trial-knight', { sera: 'struck', tarn: 'struck' }], ['mustafar', { sera: 'struck' }], ['exegol', { sera: 'struck', ledger: 'saved', ilsa: 'spared', vexis: 'vael' }],
    // (General Kast killed at hers; with either of them, and all three. And hers the first of the three, if Hoth is where you went first)
    ['trial-knight', { general: 'struck', ledger: 'saved' }], ['trial-knight', { general: 'struck', ledger: 'burned' }], ['trial-acrobat', { general: 'struck' }, 'hoth'], ['trial-knight', { general: 'struck' }, 'hoth'], ['trial-knight', { general: 'struck', tarn: 'struck' }], ['trial-knight', { general: 'struck', sera: 'struck' }],
    ['trial-knight', { general: 'struck', sera: 'struck', tarn: 'struck' }], ['mustafar', { general: 'struck' }], ['exegol', { general: 'struck', ledger: 'saved', ilsa: 'spared', vexis: 'vael' }],
    // (and for a Knight who went to Vexis: data/knight-road.js)
    ['+knight-nights', { ilsa: 'spared', cross: 'went' }], ['+knight-chair', { ilsa: 'spared', cross: 'went', chair: 'sat' }], ['+knight-hall', { ilsa: 'struck', cross: 'went', chair: 'sat' }], ['+knight-steps', { ilsa: 'spared', cross: 'went', chair: 'broke' }], ['+knight-chair', { ilsa: 'spared', cross: 'went', chair: 'sat', general: 'struck' }]],
  mando: [['-', {}], ['finding', {}], ['refuge', {}], ['trial-first', {}], ['trial-acrobat', {}], ['trial-knight', {}], ['mustafar', { ossik: 'trusted', smiths: 'buried' }], ['mustafar', { ossik: 'marked', smiths: 'freed' }],
    ['exegol', { ossik: 'trusted', smiths: 'freed', magistrate: 'judged' }], ['exegol', { ossik: 'marked', smiths: 'buried', magistrate: 'ended' }]],
  trooper: [['-', {}], ['order', {}], ['siege', {}], ['archive', {}], ['refuge', { halcyon: 'warned' }], ['refuge', { halcyon: 'left' }], ['trial-acrobat', {}], ['trial-knight', {}], ['jakku', { vorn: 'took' }], ['mustafar', { vorn: 'took' }],
    ['chase', { corps: 'arc' }], ['chase', { corps: 'commando' }], ['spearhead', { halcyon: 'left' }], ['spearhead', { halcyon: 'warned' }],
    ['exegol', { halcyon: 'warned', vorn: 'took', corps: 'commando', marshal: 'home' }], ['exegol', { halcyon: 'left', vorn: 'left', corps: 'arc', marshal: 'ended' }]] };
const WENT = 'knight-stays knight-ships knight-nights knight-middle knight-chair'.split(' ');
const upTo = (hero, last) => { const did = {}; if (last[0] === '+'){ const end = last.slice(1), n = WENT.indexOf(end); Object.assign(did, upTo(hero, 'chase')); for (const c of n < 0 ? [...WENT, end] : WENT.slice(0, n + 1)) did[c] = 1; return did; } if (last !== '-') for (const c of ORDER[hero].split(' ')){ did[c] = 1; if (c === last) break; } return did; };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
async function open(hero, keys = {}, before = null){
  const errors = [], ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }), page = await ctx.newPage();
  await page.addInitScript(([hero, keys]) => {
    if (!sessionStorage.getItem('smoke_init')){
      sessionStorage.setItem('smoke_init', '1'); localStorage.clear();
      const o = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_readcard: '1', ['sw_trained_' + hero]: '1', ...keys }; for (const k in o) localStorage.setItem(k, o[k]);
    }
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, [hero, { ['sw_hubwelcome_' + HUB[hero]]: '1', ...keys }]);
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message))); page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  await page.goto(pathToFileURL(dist).href); await page.waitForFunction(() => window.GAME && GAME.G, null, { timeout: 180000 });
  if (before) await page.evaluate(...before);
  const T = {
    page, errors, close: () => ctx.close(),
    inHub: (w) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), w, { timeout: 180000 }),
    frames: async (n) => { const gt = await page.evaluate(() => GAME.G.gt); await page.waitForFunction(([gt, n]) => GAME.G.gt > gt + n, [gt, n], { timeout: 120000 }); },
    // until fn, for n seconds of the GAME'S clock: on a slow machine three of them can take over fifteen real ones
    within: async (n, fn, arg) => { const gt = await page.evaluate(() => GAME.G.gt); return page.waitForFunction(([src, arg, end]) => (0, eval)('(' + src + ')')(arg) ? 'yes' : GAME.G.gt > end && 'late', [fn.toString(), arg, gt + n], { timeout: 180000 }).then(async h => await h.jsonValue() === 'yes', () => false); },
    async enter(){ await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click()); await T.inHub(); await T.frames(0.6); },
    async go(w){ await page.evaluate((w) => GAME.hub.goWing(w), w); await T.inHub(w); await T.frames(0.5); },
    story: (did, picks) => page.evaluate(([hero, did, picks]) => { GAME.PROFILE.profileOf(hero).tales = { [hero]: { did, picks, got: {} } }; }, [hero, did, picks]),
    places: () => page.evaluate(() => GAME.hub.home().map(({ P, F, room }) => ({ id: P.id, n: P.n, gone: !!P.gone, at: P.at, face: P.face, quiet: !!P.quiet, floor: P.floor, does: P.does || 'stand', name: P.gone ? P.look : P.name || P.who, r: P.r || 3.2,
      worldAt: GAME.hub.point(room||GAME.G.hubWing,P.at[0],P.at[1]), f: F ? (()=>{const q=F.g.getWorldPosition(F.g.position.clone()); return {x:q.x,y:q.y,z:q.z};})() : null }))),
    stand: (x, z, lx, lz) => page.evaluate(([x, z, lx, lz]) => { const { G, player } = GAME; player.group.position.set(x, 0.6, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; G.yaw = player.faceYaw = Math.atan2(lx - x, lz - z); G.pitch = 0; }, [x, z, lx, lz]),
    prompt: () => page.evaluate(() => { const p = document.getElementById('talkp'); return p.classList.contains('on') ? p.innerText.replace(/\s+/g, ' ').trim() : ''; }),
    // walked up to from the front, or from whichever side has room: what F offers there
    async upTo(P, tries = [0, 0.7, -0.7, 1.5, -1.5]){
      const a0 = Math.atan2(P.face[0] - P.at[0], P.face[1] - P.at[1]), d = P.r > 4 ? 3 : 2.3; let got = '';
      for (const o of tries){
        const q=await page.evaluate(([x,z,lx,lz])=>{const w=GAME.G.hubWing,a=GAME.hub.point(w,x,z),b=GAME.hub.point(w,lx,lz);return [a.x,a.z,b.x,b.z];},[P.at[0]+Math.sin(a0+o)*d,P.at[1]+Math.cos(a0+o)*d,P.at[0],P.at[1]]);
        await T.stand(...q);
        await T.within(2.5, (n) => { const p = document.getElementById('talkp'); return p.classList.contains('on') && p.innerText.includes(n); }, P.name);
        got = await T.prompt(); if (got.includes(P.name)) return got;
      }
      return got;
    },
  };
  return T;
}
const done = async (T, what) => { check(!T.errors.length, `${what}: no page or console errors` + (T.errors.length ? '\n  ' + T.errors.slice(0, 4).join('\n  ') : '')); await T.close(); };

/* ---------- every stage of every place ---------- */
async function stages(hero){
  const T = await open(hero), all = PLACES[HUB[hero]], seen = new Set();
  await T.enter();
  const stations = await T.page.evaluate(() => Object.fromEntries(Object.entries(GAME.hub.wings).map(([k, W]) => [k, W.stations.map(s => ({ id: s.id, x: s.x, z: s.z }))])));
  for (const [last, picks, first] of VISITS[hero]){
    if (process.env.VISIT && !new RegExp(process.env.VISIT).test(JSON.stringify([last, picks]))) continue;   // (only some of them)
    await T.story(upTo(hero, last), picks);
    // (the order is on the run, not in the tale: one that has just closed the later of the pair)
    if (hero === 'six') await T.page.evaluate((first) => { GAME.G.resumeRun = first ? { hero: 'jedi', tale: 'six', actTwo: first, chapter: 5, chapterId: 'wardens-clerk', closed: true } : null; }, first);
    // The fixture advances a whole story by directly replacing profile data.
    // Simulate the real return home after that run. Walking between rooms no
    // longer rebuilds a solo temple; the growth poll is for remote host cards.
    if(await T.page.evaluate(()=>GAME.hub.linked)){
      await T.page.evaluate(()=>GAME.hub.startHub(GAME.G.hubWing));
      await T.inHub(); await T.frames(0.5);
    }
    const wings = await T.page.evaluate(() => GAME.hub.homeCard()), bad = [], met = [];
    for (const w of [...new Set(all.flatMap((P, i) => wings[i] < 0 ? [] : [P.stages[wings[i]].wing || P.wing]))]){
      const fresh = all.some((P, i) => wings[i] >= 0 && (P.stages[wings[i]].wing || P.wing) === w && !seen.has(P.id + wings[i])); if (!fresh) continue;   // (a room already looked at just as it is)
      await T.go(w);
      // Confirm the new room's exact authored story stages were published.
      if(await T.page.evaluate(()=>GAME.hub.linked)){
        const expected=all.flatMap((P,i)=>wings[i]>=0&&(P.stages[wings[i]].wing||P.wing)===w?[[P.id,wings[i]]]:[]);
        const grew=await T.within(5, expected=>{const got=GAME.hub.home().map(q=>[q.P.id,q.P.n]);return got.length===expected.length&&expected.every(([id,n])=>got.some(p=>p[0]===id&&p[1]===n));},expected);
        if(!grew)bad.push(w+': live growth did not reach the expected room stages');
      }
      for (const P of await T.places()){
        const key = P.id + P.n, first = !seen.has(key); seen.add(key); if (!first) continue;
        met.push(P.gone ? P.name.toLowerCase() : P.name || P.id);
        if (P.gone ? P.f : !P.f){ bad.push(`${P.id}: ${P.gone ? 'somebody stands where nobody should' : 'nobody there'}`); continue; }
        if (P.f && Math.hypot(P.f.x - P.worldAt.x, P.f.z - P.worldAt.z) > 0.3) bad.push(`${P.id} has wandered off`);
        if (P.f && P.does !== 'sit' && Math.abs(P.f.y - P.floor) > 0.05) bad.push(`${P.id} stands ${(P.f.y - P.floor).toFixed(2)} m off the floor`);
        const near = stations[w].map(s => [s.id, Math.hypot(s.x - P.at[0], s.z - P.at[1])]).sort((a, b) => a[1] - b[1])[0];
        if (!P.quiet && near && near[1] < 2.6) bad.push(`${P.id} is ${near[1].toFixed(1)} m from the ${near[0]} station`);
        if (P.quiet) continue;
        const says = await T.upTo(P), verb = P.gone ? 'LOOK' : 'TALK';
        if (!says.includes(verb) || !says.includes(P.name)) bad.push(`${P.id}: F offers "${says}", not ${verb} ${P.name}`);
      }
    }
    check(!bad.length, `${hero}, ${last === '-' ? 'before the story' : 'after ' + last} ${Object.values(picks).join(', ')}: ${met.join(', ') || 'nobody new'}` + (bad.length ? '\n  ' + bad.join('\n  ') : ''));
  }
  const missed = all.flatMap(P => P.stages.map((_, n) => P.id + n)).filter(k => !seen.has(k));
  if (!process.env.VISIT) check(!missed.length, `${hero}: every stage of every place was visited (${seen.size})` + (missed.length ? ': missed ' + missed.join(', ') : ''));
  await done(T, `${hero}, the places`);
}

/* ---------- the first word, and the talk after it ---------- */
async function talk(hero){
  const T = await open(hero); await T.story(upTo(hero, SOMEBODY[hero] || END(hero)), {}); await T.enter();
  const wing = { jedi: 'council', mando: 'pit', trooper: 'warroom', six: 'hall' }[hero]; await T.go(wing);
  const P = (await T.places()).find(P => !P.gone && !P.quiet), line = () => T.page.evaluate(() => { const c = document.getElementById('comms'); return c && c.classList.contains('on') ? c.innerText.replace(/\s+/g, ' ').trim() : ''; });
  const said = PLACES[HUB[hero]].find(q => q.id === P.id).stages[P.n].say.map(l => typeof l === 'string' ? l : l[0][1] || l[0]);
  const heard = async (s) => T.within(9, (s) => (document.getElementById('comms') || document.body).innerText.replace(/\s+/g, ' ').toUpperCase().includes(s.slice(0, 24).toUpperCase()), s);
  await T.upTo(P, [0]);
  check(await heard(said[0]), `${hero}: ${P.name} speaks first`);
  await T.frames(1.4); await T.page.keyboard.press('f');   // (a breath between two lines)
  check(await heard(said[1]), `${hero}: F, and they have more to say`);
  const where=await T.page.evaluate(()=>GAME.hub.linked?Object.values(GAME.hub.wings[GAME.G.hubWing].doors||{})[0]:null);
  if(where){
    // Connected wings don't clear a conversation when you travel. Let the
    // line we just asked for expire naturally before checking for a new hail.
    check(await T.within(12,()=>!GAME.commsBusy()), `${hero}: requested line finishes naturally before leaving`);
    await T.go(where); // truly leave and return, rather than reloading a now-continuous room
  }
  await T.go(wing); await T.frames(1); const backPrompt=await T.upTo(P,[0]); await T.frames(2);
  check((!where || backPrompt.includes(P.name)) && !(await line()), `${hero}: coming back, they wait to be asked (${await line() || 'quiet'})`);
  await done(T, `${hero}, the talk`);
}

/* ---------- the questline ---------- */
const told = (T) => T.within(12, () => GAME.hub.quests().some(s => /^home:/.test(s.station)));   // (the guide lets you arrive first)
const QS = (T) => T.page.evaluate(() => GAME.hub.quests());
async function news(hero){
  const T = await open(hero); await T.story({ [ORDER[hero].split(' ')[0]]: 1 }, {}); await T.enter();
  await T.story(upTo(hero, END(hero)), {});   // (a whole story later)
  await T.page.evaluate(() => GAME.hub.startHub()); await T.inHub(); await told(T);
  const q = await QS(T), people = q.filter(s => /^home:/.test(s.station));
  check(people.length > 0 && people.length <= 2, `${hero}: home from the story, the questline points at who is new, two at most (${people.map(s => s.task).join(' · ') || JSON.stringify(q)})`);
  if (people.length){
    const s = people[0]; await T.go(s.wing); const P = (await T.places()).find(P => 'home:' + P.id === s.station);
    check(!!P, `${hero}: ${s.station} is where the step says (${s.wing})`);
    if (P){ await T.upTo(P, [0, 0.7]); await T.frames(1.5); const now = (await QS(T)).find(x => x.id === s.id); check(!now, `${hero}: getting there finishes it`); }
  }
  await done(T, `${hero}, the questline`);
}

/* ---------- old saves, new saves, and a story played again ---------- */
async function saves(hero){
  let T = await open(hero); await T.enter();
  let card = await T.page.evaluate(() => GAME.hub.homeCard());
  const own = PLACES[HUB[hero]].flatMap((P, i) => card[i] >= 0 ? [P.id] : []);
  check(own.length <= 3, `${hero}: a new hero comes home to the people it starts with (${own.join(', ') || 'none'})`);
  // a save from before: chapters cleared, and nothing written down of who came home
  await T.page.evaluate(([hero, did]) => { const p = GAME.PROFILE.profileOf(hero); delete p.tales; p.cleared = did; p.keepNews = []; delete p.grown; GAME.hub.forgetHome(); GAME.hub.startHub(); }, [hero, upTo(hero, END(hero))]);
  await T.inHub(); await told(T);
  const steps = (await QS(T)).filter(s => /^home:/.test(s.station));
  check(steps.length === 1, `${hero}: an old save is told once, for all of them (${steps.map(s => s.task).join(' · ') || 'nothing'})`);
  if (hero === 'six') return done(T, `${hero}, the saves`);   // (nobody of the Sith's is taken and brought home again)
  // NEW GAME, up to the chapter where somebody is taken: they are missing again, and home again once the run has them back
  const away = { jedi: ['vael', 'mustafar', 'chains'], mando: ['rook', 'refuge', 'exegol'], trooper: ['brisk', 'siege', 'archive'] }[hero];
  const gone = async (chapterId, closed) => T.page.evaluate(([hero, chapterId, closed]) => { GAME.G.resumeRun = { hero, chapter: 1, chapterId, closed, actTwo: true }; return GAME.hub.homeCard(); }, [hero, chapterId, closed]).then(c => { const i = PLACES[HUB[hero]].findIndex(P => P.id === away[0]), s = PLACES[HUB[hero]][i].stages[c[i]]; return !!(s && s.gone); });
  await T.story(Object.fromEntries(Object.entries(upTo(hero, END(hero))).map(([k]) => [k, k === away[1] ? 2 : 1])), {});
  check(await gone(away[1], true), `${hero}: played again, ${away[0]} is missing once ${away[1]} is behind you`);
  check(!(await gone(away[2], true)), `${hero}: and home when ${away[2]} is`);
  if (hero === 'jedi'){ // the other road, played second: he is missing on it too, until Tarn has carried him home
    await T.story({ ...upTo(hero, END(hero)), ...upTo(hero, '+knight-nights'), mustafar: 2 }, { cross: 'went' });
    check(await T.page.evaluate(() => { GAME.G.resumeRun = { hero: 'jedi', chapter: 1, chapterId: 'knight-nights', closed: true, actTwo: true, story: { cross: 'went' } }; const c = GAME.hub.homeCard(); return c[0]; }) === PLACES[HUB[hero]][0].stages.findIndex(s => s.win), 'jedi: and missing on the road through the Citadel');
    check(await T.page.evaluate(() => { GAME.G.resumeRun.chapterId = 'knight-chair'; return GAME.hub.homeCard()[0]; }) !== PLACES[HUB[hero]][0].stages.findIndex(s => s.win), 'jedi: and home once the chair is behind you');
  }
  await done(T, `${hero}, the saves`);
}

// (two at a time, each in a browser page of its own: one after another they took over 20 minutes on GitHub's slow machines)
const jobs = Object.entries({ stages, talk, news, saves }).filter(([k]) => ONLY.includes(k)).flatMap(([k, f]) => HEROES.map(hero => [hero, k, f]));
await Promise.all([0, 1].map(async () => { while (jobs.length){ const [hero, k, f] = jobs.shift(); try { await f(hero); } catch(e){ check(false, `${hero}, ${k}: ${e.message}`); } } }));
await browser.close();
process.exit(failed ? 1 : 0);
