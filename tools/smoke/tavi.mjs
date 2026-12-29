// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI SMOKE TEST (data/tavi-lessons.js, tavi-scenes.js, tavi-trial.js): boots the BUILT game as the Jedi and checks
//   · Tavi taken on at the post is a scene, and the panel then offers the lessons, as many as they have grown for;
//   · two lessons played with the real keys (a guard held, three stones lifted) are learned, kept, and give Tavi back to the post;
//   · each of the six is something Tavi does in a fight, and holding on works once a level and not twice;
//   · Tavi brings them to a mission, survival, the sandbox and an open zone;
//   · the braid and the blade wait to be seen, and Tavi looks the part only then; nobody is a Knight by XP alone;
//   · the trial is played as Tavi, alone, is won, puts your own body back, and the knighting makes them a Knight;
//   · a Tavi from an older save keeps what they had.
//   npm run build && npm run smoke:tavi            (SHOTS=<dir> saves screenshots, PARTS=temple,fights,trial picks)

import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), file = path.join(root, 'dist/index.html');
if (!existsSync(file)){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const shots = process.env.SHOTS, PARTS = (process.env.PARTS || 'temple,fights,trial').split(',');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false; const errors = [];
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.addInitScript((draw) => {
  localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_hubwelcome_temple', '1');
  for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_trained_' + h, '1'); localStorage.setItem('sw_camp_' + h, '1'); }
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  // (the rules are what is tested: nothing is drawn, so the game runs at its own pace without a graphics card)
  window.DRAW = draw; const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer || !g.renderer) return; clearInterval(t); for (const o of [g.composer, g.renderer]){ const f = o.render; o.render = function(...a){ if (window.DRAW) return f.apply(this, a); }; } }, 20);
}, !!shots);
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errors.push('console error: ' + m.text()); });
const ev = (f, a) => page.evaluate(f, a);
const until = (f, a, ms = 30000) => page.waitForFunction(f, a, { timeout: ms, polling: 30 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
const wait = async (s) => { const t = await ev(() => GAME.G.gt); await until(([t, s]) => GAME.G.gt > t + s || GAME.G.gt < t, [t, s]); };
const playing = async () => { const ok = await until(() => GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.hub && !GAME.G.cutscene, null, 60000); await wait(0.6); return ok; };
const hub = async () => {
  // A linked wing is ready on the existing arena; a legacy wing still makes a new arena.
  await ev(() => { window.WING = GAME.shared.arenaGroup; window.WING_LINKED = GAME.hub.linked; GAME.hub.goWing('training'); }); return until(() => (WING_LINKED ? GAME.shared.arenaGroup === WING : GAME.shared.arenaGroup !== WING) && GAME.G.mode === 'play' && GAME.G.hub && GAME.G.hubWing === 'training' && !GAME.G.paused && !GAME.G.skillSelect && GAME.APPRENTICE.apprenticeNow().fig, null, 60000);
};
const panel = async () => {
  await ev(() => { const { player, G } = GAME, q=GAME.hub.point('training',-18,-15.6); player.group.position.set(q.x, 0.6, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = Math.PI; });
  for (let i = 0; i < 4; i++){   // (the prompt has to have come up for this spot, and F to have been let go)
    await wait(0.4); await until(() => document.getElementById('hubp').classList.contains('on')); await page.keyboard.press('f');
    if (await until(() => document.getElementById('hubpanel').classList.contains('open'), null, 2500)) break;
  }
  return ev(() => [...document.querySelectorAll('#hubpanel .hb-o')].map(o => ({ t: o.textContent, off: o.classList.contains('locked') || o.classList.contains('off') })));
};
const tavi = () => ev(() => { const { lessons = [], days = {}, stage, grown } = GAME.PROFILE.apprenticeOf('jedi'); return { lessons, days, stage, grown }; });
const endScene = () => ev(() => { if (GAME.hand.state().id) GAME.hand.finish(); });

try {
  await page.goto(pathToFileURL(file).href); await until(() => window.GAME && GAME.G && GAME.gfx);
  await ev(() => { const p = GAME.PROFILE.profileOf('jedi'); p.sides = { ...(p.sides || {}), 'side:ledger-child': 1 }; p.rank = 3; });
  await page.$eval('#hero-jedi', el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
  await until(() => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused, null, 60000); await page.waitForTimeout(800);
  check(await hub(), 'in the training wing, Tavi at the post');

  let s;
  if (PARTS.includes('temple')){
  // taken on: a scene
  await panel(); await page.locator('#hubpanel .hb-o', { hasText: 'TAKE TAVI' }).first().click();
  check(await until(() => GAME.hand.state().id === 'tavi', null, 5000), 'taking Tavi on is a scene'); await wait(0.5); await shot('take');
  await endScene(); await wait(0.3); s = await tavi();
  check(s.days.take && s.grown && s.stage === 0, 'and it is only played once');
  const list = await panel(); check(list.filter(o => /TEACH/.test(o.t)).length === 6, 'the panel offers six lessons'); await shot('panel');

  // a guard, held for three cuts
  await page.locator('#hubpanel .hb-o', { hasText: 'AT YOUR BACK' }).first().click();
  check(await until(() => GAME.TAVI.lessonState().on, null, 5000), 'a lesson starts');
  await until(() => /AT YOUR BACK/.test(document.getElementById('waveinfo').textContent), null, 5000);
  check(await ev(() => !document.getElementById('waveinfo').classList.contains('hv-gone')), 'and says on screen what to do');
  await until(() => !['open', ''].includes(GAME.TAVI.lessonState().st)); await wait(0.1);
  await ev(() => { window.FACE = setInterval(() => { const L = GAME.TAVI.lessonState(); if (!L.on) return clearInterval(FACE); const p = GAME.player.group.position, a = L.a.group.position; GAME.G.yaw = GAME.player.faceYaw = Math.atan2(a.x - p.x, a.z - p.z); }, 16); });
  await until(() => GAME.TAVI.lessonState().st === 'cut'); await wait(1); check(await ev(() => GAME.TAVI.lessonState().n === 0), 'a cut that isn\'t met doesn\'t count, and doesn\'t hurt');
  await page.mouse.down({ button: 'right' }); check(await until(() => !GAME.TAVI.lessonState().on, null, 45000), 'three cuts met'); await page.mouse.up({ button: 'right' });
  check((await tavi()).lessons.join() === 'back', 'and the lesson is learned');
  await wait(0.3); check(await ev(() => { const f = GAME.APPRENTICE.apprenticeNow().fig, g = f && (f.position ? f : f.group); return !!g && Math.hypot(g.position.x + 18, g.position.z + 18) < 1; }), 'Tavi is back at the post');
  const locked = await panel(); check(locked.filter(o => /TEACH/.test(o.t) && !o.off).length === 0, 'a Youngling is taught one, and the rest wait'); await page.click('#hubpanel .hb-x');

  // three stones, F held on each
  await ev(() => { const a = GAME.PROFILE.apprenticeOf('jedi'); a.stage = 2; a.xp = 230; GAME.TAVI.startLesson('hold'); });
  for (let n = 0; n < 3; n++){
    await until((n) => { const L = GAME.TAVI.lessonState(); return L.st === 'come' && L.n === n; }, n);
    await ev((n) => { const g = GAME.TAVI.lessonState().props[n].position, { player, G } = GAME; player.group.position.set(g.x, 0.6, g.z + 2); G.yaw = player.faceYaw = Math.PI; }, n);
    await wait(0.4); await page.keyboard.down('f'); await until((n) => GAME.TAVI.lessonState().n > n || !GAME.TAVI.lessonState().on, n, 15000); if (n === 1) await shot('stones'); await page.keyboard.up('f');
  }
  check(await until(() => !GAME.TAVI.lessonState().on && GAME.PROFILE.apprenticeOf('jedi').lessons.includes('hold'), null, 30000), 'three stones lifted together: another learned');

  // the braid and the blade wait to be seen, and then Tavi has something to ask (data/tavi-home.js: smoke:tavi-home)
  await ev(() => GAME.TAVI.startLesson('shadow')); await ev(() => GAME.TAVI.clearLesson());
  check(await ev(() => GAME.APPRENTICE.dayDue()) === 'braid', 'the braid is waiting');
  for (const id of ['braid', 'blade', 'tune']){ check(await ev((id) => GAME.TAVI.playDay(id), id), id + ': its scene plays'); await wait(0.4); await endScene(); await wait(0.2); }
  check(await ev(() => GAME.APPRENTICE.dayDue()) === null, 'and then nothing is');
  await ev(() => { const a = GAME.PROFILE.apprenticeOf('jedi'); a.xp = 900; GAME.PROFILE.noteFormRank(); }); await wait(0.3);
  check((await tavi()).stage === 2 && await ev(() => GAME.APPRENTICE.trialState()) === 'lessons', 'nobody is a Knight by XP alone: the trial wants three lessons');

  }
  // in a fight: the six of them
  if (PARTS.includes('fights')){
  await ev(() => { Object.assign(GAME.PROFILE.apprenticeOf('jedi'), { taken: 1, grown: 1, stage: 2, xp: 900, days: { take: 1, braid: 1, blade: 1 } }); GAME.PROFILE.apprenticeOf('jedi').lessons = ['back', 'both', 'hold', 'mercy', 'slip', 'shadow']; GAME.startSandbox(); });
  check(await playing(), 'the sandbox'); await ev(() => { GAME.G.sandboxGod = false; });
  const fight = async (id, setup, seen) => {
    await ev(() => { GAME.sandboxClear(); const { player, G } = GAME, a = GAME.APPRENTICE.apprenticeNow().ally, T = GAME.TAVI.lessonsNow(); player.group.position.set(0, player.group.position.y, 4); G.yaw = player.faceYaw = Math.PI; player.hp = 100; player.blockHeld = false; player.dashT = 0; a.hand = null; a.state = 'follow'; a.group.position.set(2, player.group.position.y, 5); T.next = {}; T.held = null; T.used = {}; for (const k of ['back', 'both', 'mercy', 'slip', 'shadow']) T.next[k] = 1e9; });
    await wait(0.1); await ev((id) => { GAME.TAVI.lessonsNow().next[id] = 0; }, id); const r = await ev(setup);
    const ok = await until((id) => GAME.TAVI.lessonsNow().used[id] > 0, id, 12000); await shot('fight-' + id); if (seen) await wait(0.6);
    check(ok && (!seen || await ev(seen, r)), id + ': Tavi does it in a fight' + (ok ? '' : ' (never)'));
    return r;
  };
  await fight('back', () => { const { player, spawnEnemy } = GAME, p = player.group.position, e = (spawnEnemy('grunt', { x: p.x, y: 0, z: p.z + 2 }), GAME.enemies[GAME.enemies.length - 1]); return GAME.hurtPlayer(20, e.group.position.clone(), false, true, false, { by: e }); }, (r) => r === 'blocked' && GAME.player.hp >= 99);
  await fight('slip', () => { const { player, G, spawnEnemy } = GAME, p = player.group.position, e = window.FOE = (spawnEnemy('grunt', { x: p.x, y: 0, z: p.z - 2 }), GAME.enemies[GAME.enemies.length - 1]); e.state = 'chase'; e.spawnT = 0; player.dashT = 0.3; player.dashStartT = G.gt; GAME.hurtPlayer(20, e.group.position.clone(), false, true, false, { by: e }); return e.hp; }, (hp) => FOE.dead || FOE.hp < hp);
  await fight('both', () => { const { player, spawnEnemy } = GAME, p = player.group.position, e = window.FOE = (spawnEnemy('brute', { x: p.x, y: 0, z: p.z - 2.4 }), GAME.enemies[GAME.enemies.length - 1]); e.state = 'chase'; setTimeout(() => { e.state = 'stagger'; e.stateT = 1.6; }, 150); return e.hp; }, (hp) => FOE.dead || FOE.hp < hp);
  await fight('mercy', () => { const { player, spawnEnemy } = GAME, p = player.group.position, e = window.FOE = (spawnEnemy('grunt', { x: p.x, y: 0, z: p.z - 4 }), GAME.enemies[GAME.enemies.length - 1]); e.state = 'chase'; e.hp = e.maxHp * 0.2; }, () => FOE.dead || FOE.state === 'spared' || FOE.yielding || !GAME.enemies.includes(FOE));
  await fight('shadow', () => { const { player, spawnEnemy } = GAME, p = player.group.position; p.z = 9; const e = window.FOE = (spawnEnemy('blaster', { x: p.x, y: 0, z: p.z - 13 }), GAME.enemies[GAME.enemies.length - 1]), hp = e.hp; let n = 0; const t = setInterval(() => { if (e.dead || n++ > 60 || GAME.TAVI.lessonsNow().used.shadow) return clearInterval(t); if (e.state !== 'spawn') { e.state = 'windup'; e.stateT = 1; e.allyTgt = null; } }, 60); return hp; }, (hp) => FOE.dead || FOE.hp < hp);
  await fight('hold', () => { GAME.player.hp = 5; return GAME.hurtPlayer(400, null, false, false); }, (r) => r === 'held' && GAME.player.hp > 5 && GAME.G.mode === 'play');
  await ev(() => { const d = GAME.TAVI.lessonsNow(); window.AGAIN = d.used.hold; });
  check(await ev(() => { const h = GAME.TAVI.lessonsNow(), r = GAME.shared.tavi.fall(); return r === false && h.used.hold === AGAIN; }), 'hold: once a level, and not twice');

  // the path: two lessons of one make it theirs; until then it is the one you were on when you took them
  const way = (path, lessons) => ev(([path, lessons]) => { const a = GAME.PROFILE.apprenticeOf('jedi'), was = a.lessons; a.path = path; a.lessons = lessons; const r = GAME.TAVI.taviPath(); a.lessons = was; return r; }, [path, lessons]);
  check(await way('guardian', ['mercy']) === 'guardian' && await way('guardian', ['mercy', 'back', 'hold']) === 'consular' && await way(null, []) === null, 'your path to begin with, and then the one you taught them');

  // everywhere Tavi comes along
  for (const [name, go] of [['a mission', () => GAME.startMission('grassland')], ['survival', () => GAME.startEndless()], ['an open zone', () => GAME.zone.startZone(Object.keys(GAME.ZONES || { jedha: 1 })[0])]]){
    await ev(go); const on = await playing(); check(on && await ev(() => !!GAME.shared.tavi && GAME.TAVI.lessonsNow().held === null), name + ': Tavi and the lessons come along');
  }
  await ev(() => GAME.startTutorial()); await playing(); check(await ev(() => !GAME.shared.tavi), 'the training grounds: neither');

  }
  // the trial, as Tavi
  if (PARTS.includes('trial')){
  await ev(() => { Object.assign(GAME.PROFILE.apprenticeOf('jedi'), { taken: 1, grown: 1, stage: 2, xp: 900, days: { take: 1, braid: 1, blade: 1 }, lessons: ['back', 'hold', 'shadow'] }); });
  check(await ev(() => GAME.APPRENTICE.trialState()) === 'ready', 'three lessons: ready for the trial');
  await ev(() => GAME.startMission('side:tavi-trial')); check(await playing(), 'the trial starts');
  check(await ev(() => GAME.TAVI.trialNow().on && !GAME.squad.allies.length && !GAME.APPRENTICE.apprenticeNow().ally), 'played as Tavi, alone'); await shot('trial');
  check(await ev(() => { GAME.player.hp = 3; const r = GAME.hurtPlayer(400, null, false, false); return r === 'held' && GAME.player.hp > 3; }), 'taught to hold on, Tavi does, with nobody there');
  await ev(() => { window.WELL = setInterval(() => { if (GAME.G.mode === 'play') GAME.player.hp = 100; }, 50); GAME.skipObjective(); });
  await until(() => GAME.missionState().i === 1 && GAME.missionState().o); await wait(1); await ev(() => { GAME.player.group.position.set(0, 0.6, -28.4); });
  await until(() => /LANDING ZONE/.test(document.getElementById('waveinfo').textContent));
  for (let i = 0; i < 10 && await ev(() => GAME.G.mode === 'play'); i++){ await wait(2); await ev(() => GAME.skipObjective()); }
  check(await until(() => (GAME.PROFILE.profileOf('jedi').sides || {})['side:tavi-trial'] > 0, null, 20000), 'and is won');
  check(await ev(() => GAME.APPRENTICE.dayDue()) === 'knight' && (await tavi()).stage === 2, 'the knighting is waiting');
  await wait(1); await page.waitForTimeout(1500); await ev(() => document.getElementById('templeBtn').click());   // (RETURN TO THE TEMPLE, on the results)
  await until(() => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused, null, 60000); await page.waitForTimeout(800); await hub();
  check(await ev(() => !GAME.TAVI.trialNow().on), 'you are yourself again');
  check(await ev(() => GAME.TAVI.playDay('knight')), 'the knighting plays'); await wait(0.5); await endScene(); await wait(0.3);
  s = await tavi(); check(s.stage === 3 && s.days.knight, 'and Tavi is a Knight');

  // an older save's Tavi keeps what they had
  await ev(() => { const a = GAME.PROFILE.apprenticeOf('jedi'); delete a.grown; delete a.days; delete a.lessons; a.stage = 3; a.xp = 700; const p = GAME.PROFILE.profileOf('jedi'); delete p.sides['side:tavi-trial']; GAME.APPRENTICE.apprenticeDue && 0; }); await wait(0.4);
  check(await ev(() => GAME.APPRENTICE.stageEarned() === 3 && GAME.APPRENTICE.trialState() === 'lessons'), 'a Knight from an older save stays one, and can still take the trial');
  }
} catch(e){ check(false, e.stack || e.message); }
for (const e of errors) check(false, e);
if (!errors.length) check(true, 'no page errors');
await browser.close(); process.exit(failed ? 1 : 0);
