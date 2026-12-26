// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE SAVE SMOKE — a hero is the same hero in every mode of a save file:
//   · a save from before the practice record (game/practice.js) brings over what its saved campaign run holds: the side it
//     took of each power pair, its Form VII, its power ranks and its practice
//   · survival, a lone mission, an open zone, the hub, the sandbox and the training grounds agree on the Force Level, the
//     powers, the forms, the ranks and the three carried; a mission's own grant never adds the side not taken
//   · a rank and part-way practice earned in one mode are there in the next, after a reload, and in the campaign run
//   · the campaign still teaches powers, forms and the Force Level chapter by chapter
//   · the Mando's and the trooper's picks come along the same way, with no clone called into the hub
//   · another save file has none of it
//   npm run build && npm run smoke:one-save

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.addInitScript(() => {
  try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  // rules, not pictures: nothing is drawn, so it runs at a fair speed with no graphics card
  const t = setInterval(() => { const g = window.GAME && window.GAME.gfx; if (g && g.composer && g.renderer){ g.composer.render = () => {}; g.renderer.render = () => {}; clearInterval(t); } }, 20);
});
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };
const boot = async () => { await page.goto(url); await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 }); await page.waitForTimeout(600); };

const DONE = ['last-lesson', 'siege', 'archive', 'refuge', 'trial-first', 'lothal', 'trial-acrobat', 'hoth', 'trial-knight', 'jakku', 'mustafar', 'chase'];
const run = (over) => ({ idx: 0, chapter: 1, chapterId: 'siege', checkpoint: { idx: 0, waveTotal: 4, boss: false }, loadout: ['shiicho', null, null], stance: 'shiicho',
  unlocked: {}, stanceUnlocked: {}, xp: 0, xpEarned: 0, up: {}, boon: {}, boons: {}, skills: {}, waveTotal: 4, ...over });
// (written before the game's first script runs, so nothing has read an empty save by then)
await page.addInitScript(([DONE, jedi, mando, trooper]) => {
  if (sessionStorage.getItem('seeded')) return;
  sessionStorage.setItem('seeded', '1');
  for (const h of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(DONE));
  localStorage.setItem('sw_formrank_jedi', JSON.stringify({ makashi: 2 }));
  localStorage.setItem('sw_mission_forms', JSON.stringify(['soresu', 'makashi', 'niman']));
  const slot = (i, hero, run) => localStorage.setItem('sw_save_' + i, JSON.stringify({ v: 1, at: 1000 + i, hero, progress: {}, where: '', run }));
  slot(0, 'jedi', jedi); slot(1, 'mando', mando); slot(2, 'trooper', trooper);
}, [DONE,
  run({ unlocked: { push: true, dash: true, pull: true, barrier: true, mend: true, repulse: true }, formFork: 'vaapad', mastery: { push: 2, pull: 1 }, masteryUse: { push: 45, pull: 20, barrier: 7 }, formUse: { soresu: 159, makashi: 500 } }),
  run({ unlocked: { rocket: true, slam: true, deto: true, dark: true }, mastery: { rocket: 1 }, masteryUse: { rocket: 13 }, weapon: 'single' }),
  run({ unlocked: { medic: true, breach: true, launcher: true }, weapon: 'rifle' })]);
await boot();

const start = { survival: () => GAME.startEndless(), mission: () => { GAME.G.missionForms = null; GAME.G.missionKit = null; GAME.startMission('holdfast'); }, zone: () => GAME.zone.startZone('jedha'),
  hub: () => GAME.hub.startHub(), sandbox: () => GAME.startSandbox(), training: () => GAME.startTutorial() };
async function enter(mode, hero = 'jedi'){
  await page.evaluate((h) => { const G = GAME.G; G.hero = h; GAME.setHero(h); G.mode = 'play'; G.paused = false; G.chapter = -1; document.getElementById('overlay').style.display = 'none'; }, hero);
  await page.evaluate(start[mode]);
  await page.evaluate(() => { GAME.G.mode = 'play'; GAME.G.paused = false; });
  return page.evaluate(() => { const G = GAME.G, on = (o) => Object.keys(o || {}).filter(k => o[k]).sort();
    return { powers: on(G.unlocked), forms: on(G.stanceUnlocked), three: G.loadout.slice(), lv: GAME.force.forceLevel(), makashi: GAME.force.formRank('makashi'), soresu: GAME.force.formRank('soresu'),
             power: { ...G.mastery }, use: { ...G.masteryUse }, formUse: { ...G.formUse }, grip: !!GAME.player.up.graspMulti, weapon: GAME.player.weapon, allies: GAME.squad.allies.length, dark: !!GAME.player.up.darksaber }; });
}
const own = (k) => ['pull', 'barrier', 'mend', 'repulse'].every(p => k.powers.includes(p)) && !['throw', 'slam', 'judge'].some(p => k.powers.includes(p));

// EVERY MODE, THE SAME JEDI
for (const m of ['survival', 'mission', 'zone', 'hub']){
  const k = await enter(m);
  check(own(k) && k.grip, m + ': the powers this save chose, and not the other side of any pair ' + JSON.stringify(k.powers));
  check(k.lv === 9, m + ': Force Level 9 (' + k.lv + ')');
  check(k.forms.includes('niman') && k.forms.includes('vaapad') && !k.forms.includes('juyo') && !k.forms.includes('jarkai'), m + ': the forms the story taught, with the Form VII it kept ' + JSON.stringify(k.forms));
  check(k.three.join() === 'soresu,makashi,niman', m + ': the three last chosen ' + JSON.stringify(k.three));
  check(k.makashi === 2 && k.soresu === 0 && k.power.push === 2 && k.power.pull === 1 && k.formUse.soresu >= 159, m + ': its form ranks, power ranks and practice ' + JSON.stringify([k.makashi, k.power, k.formUse]));
}
for (const m of ['sandbox', 'training']){
  const k = await enter(m);
  check(k.lv === 9 && k.makashi === 2 && k.power.push === 2, m + ': the same Force Level and ranks ' + JSON.stringify([k.lv, k.makashi, k.power]));
}

// EARNED IN A LONE MISSION, KEPT EVERYWHERE: a point of Soresu makes its rank, a cast of Barrier its rank I
await enter('mission');
await page.evaluate(() => { GAME.spawnEnemy('grunt', GAME.player.group.position.clone()); GAME.G.stance = 'soresu'; GAME.force.trainForm('hit'); GAME.trainAbility('barrier'); GAME.trainAbility('mend'); });
let k = await enter('survival');
check(k.soresu === 1 && k.power.barrier === 1 && k.use.mend === 1, 'a rank and the practice earned in a mission are there in survival ' + JSON.stringify([k.soresu, k.power, k.use]));
await enter('training');
await page.evaluate(() => { GAME.spawnEnemy('grunt', GAME.player.group.position.clone()); GAME.G.stance = 'niman'; for (let i = 0; i < 400; i++) GAME.force.trainForm('hit'); });
k = await enter('hub');
check(!(k.formUse.niman > 0), 'the training grounds still earn nothing');
await boot();
k = await enter('hub');
check(k.soresu === 1 && k.power.barrier === 1 && k.use.mend === 1, 'and after the game is closed and opened again');

// THE CAMPAIGN: the practice comes along, the teaching stays the story's
await page.evaluate(() => { GAME.G.hero = 'jedi'; GAME.setHero('jedi'); GAME.G.resumeRun = null; GAME.startCampaign(); });
await page.waitForTimeout(500);
k = await page.evaluate(() => ({ lv: GAME.G.forceLevel, pull: !!GAME.G.unlocked.pull, repulse: !!GAME.G.unlocked.repulse, forms: Object.keys(GAME.G.stanceUnlocked), push: GAME.G.mastery.push, soresu: GAME.G.formRank.soresu }));
check(k.lv === 1 && !k.pull && !k.repulse && !k.forms.length, 'a new campaign still teaches powers, forms and Force Levels in its chapters ' + JSON.stringify(k));
check(k.push === 2 && k.soresu === 1, 'with the ranks this hero has earned');
// an older saved run, picked up again, takes in what was earned since
await boot();
await page.$eval('#hero-jedi', el => el.click()); await page.$eval('#mode-campaign', el => el.click());
await page.evaluate((r) => { GAME.G.resumeRun = r; }, run({ hero: 'jedi', unlocked: { push: true, pull: true, throw: true }, mastery: { push: 1 }, formRank: {}, formUse: {} }));
await page.$eval('#goText', el => el.click());
await page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.chapter >= 0, null, { timeout: 30000 });
k = await page.evaluate(() => ({ push: GAME.G.mastery.push, barrier: GAME.G.mastery.barrier, soresu: GAME.G.formRank.soresu, thr: !!GAME.G.unlocked.throw, bar: !!GAME.G.unlocked.barrier }));
check(k.push === 2 && k.barrier === 1 && k.soresu === 1, 'an older saved run takes in the ranks earned since ' + JSON.stringify(k));
check(k.thr && !k.bar, 'and keeps the build it was saved with');

// THE OTHER TWO HEROES
for (const m of ['mission', 'survival', 'hub']){
  k = await enter(m, 'mando');
  check(k.powers.includes('slam') && k.powers.includes('deto') && !k.powers.includes('grapple') && !k.powers.includes('birds') && k.dark && k.power.rocket === 1, m + ': the Mando\'s own picks ' + JSON.stringify(k.powers));
  check(k.weapon !== 'darksaber', m + ': the Darksaber waits on its key (' + k.weapon + ')');
  k = await enter(m, 'trooper');
  check(k.powers.includes('medic') && k.powers.includes('breach') && k.powers.includes('launcher') && !k.powers.includes('ion'), m + ': the trooper\'s own picks ' + JSON.stringify(k.powers));
  check(m === 'hub' ? k.allies === 0 : k.allies > 0 && k.allies <= 5, m + ': ' + (m === 'hub' ? 'no clone called into the hub' : 'his squad with him') + ' (' + k.allies + ')');
}

// ANOTHER SAVE FILE starts from nothing
await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('sw_files')) || { files: {} }; m.active = 2; m.files = { ...m.files, 2: { at: 1 } }; localStorage.setItem('sw_files', JSON.stringify(m)); });
await boot();
k = await enter('hub');
check(k.lv === 1 && !k.powers.includes('pull') && !k.power.push && !k.makashi, 'another save file has none of it ' + JSON.stringify([k.lv, k.powers, k.power]));

check(!errors.length, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close();
