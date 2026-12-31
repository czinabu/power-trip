// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIX, THE FOURTH HERO (state.js asSix), on the BUILT game stepped by hand, picked from the hero select as a player would:
//   · the sandbox: only a Sith's half of each pair, whatever is short of the Force is paid in health, never past the floor, and hurt hits harder
//   · training is Vexis's, with a lesson for a Sith's powers · two missions and survival are played as Six
//   · nothing Six earns lands on the Jedi, and the Jedi picked again is the Jedi: his own powers, and no price in health
//   npm run build && npm run smoke:six-hero
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const errors = [], check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const browser = await launchSimBrowser();
try {
  const page = await steppedPage(browser, 'jedi', errors);
  const r = await page.evaluate(() => {
    const { G, player: p, enemies } = GAME, out = {}, V = (x, z) => T.P().clone().set(x, 0, z);
    const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
    const tap = (k) => { key(k, true); key(k, false); };
    const pick = (h) => { document.getElementById('hero-' + h).click(); };
    const own = () => ['barrier', 'mend', 'judge', 'dread', 'drain', 'lightning'].filter(k => G.unlocked[k]).join(' ');
    const sheet = () => JSON.stringify(Object.keys(localStorage).filter(k => /jedi/.test(k) && !/six/.test(k)).sort().map(k => [k, localStorage.getItem(k)]));
    const go = () => { G.mode = 'play'; G.paused = false; };
    const ready = (force, hp) => { for (const k of 'vxrcf') key(k, false); GAME.sandboxClear(); T.step(4); T.put(0, 0); G.yaw = p.faceYaw = Math.PI; G.pitch = 0.1; p.force = force; p.hp = hp; p.holstered = false; for (const k in p.cds) p.cds[k] = 0; };
    const foe = (z = -4) => { GAME.spawnEnemy('grunt', V(0, z)); const e = enemies.at(-1); e.hp = e.maxHp = 9000; e.dummy = true; e.home = V(0, z); for (let i = 0; i < 35; i++){ T.step(1); e.group.position.set(0, e.group.position.y, z); } return e; };
    const push = (force, hp) => { ready(100, 100); const e = foe(); G.yaw = p.faceYaw = Math.PI; p.force = force; p.hp = hp; for (const k in p.cds) p.cds[k] = 0; const h = e.hp; tap('f'); const force1 = p.force, hp1 = p.hp; T.step(20, () => { p.lastHurt = G.gt; }); return { force: +force1.toFixed(1), hp: +hp1.toFixed(1), took: +(h - e.hp).toFixed(2), cd: p.cds.push > 0 }; };

    pick('six'); out.who = [G.hero, G.who, document.body.classList.contains('six')];
    const jediWas = sheet();
    GAME.startSandbox(); go(); T.tough = false; G.sandboxGod = false; G.sbForceLevel = G.forceLevel = 6; T.step(10);
    GAME.sandboxKitAll(true); out.kit = own(); document.dispatchEvent(new Event('x'));
    out.rich = push(100, 100); out.poor = push(0, 100); out.floor = push(0, 28); out.hurt = push(100, 30);

    // training: whose voice, and which lessons
    GAME.startTutorial(); go(); out.lessons = GAME.lessonList().map(x => x.L.id); out.first = GAME.lessonList()[0].L.steps[0].say; out.masters = GAME.lessonList().some(x => x.L.teach); T.step(200);

    // a mission of Six's, survival, a random mission: started and lived in for a while, still Six
    const still = () => G.who === 'six' && document.body.classList.contains('six') && !G.unlocked.barrier && !G.unlocked.mend && !G.unlocked.judge;
    out.mission = T.start('graveyard', 0) && still(); T.step(120); out.mission = out.mission && still();
    T.start('hardride', 0); T.step(60); out.retry = still() && !!G.mission;
    GAME.startEndless(); go(); T.step(240); out.survival = still() && !!G.endless;
    out.jediSame = sheet() === jediWas;

    // and the Jedi again
    pick('jedi'); GAME.startSandbox(); go(); G.sbForceLevel = G.forceLevel = 6; T.step(10); GAME.sandboxKitAll(true);
    out.jedi = { who: G.who || null, kit: own(), css: document.body.classList.contains('six'), poor: push(0, 100) };
    return out;
  });
  console.log(JSON.stringify(r));
  check(r.who[0] === 'jedi' && r.who[1] === 'six' && r.who[2], 'the fourth card puts Six in hand');
  check(/dread/.test(r.kit) && !/barrier|mend|judge/.test(r.kit), `the sandbox gives a Sith's halves only (${r.kit})`);
  check(r.rich.cd && r.rich.hp === 100 && r.rich.force > 60, 'with the Force to pay, a Push costs no health');
  check(r.poor.cd && r.poor.hp < 97 && r.poor.hp > 80 && r.poor.force <= 0.5, `with none, the same Push comes out of their health (${r.poor.hp} of 100)`);
  check(!r.floor.cd && r.floor.hp === 28, 'near the floor it asks no more of them: the power does not come');
  check(r.hurt.took > r.rich.took * 1.15, `hurt, it hits harder (${r.rich.took} whole, ${r.hurt.took} hurt)`);
  check(r.lessons.includes('powers') && !r.masters && /called/.test(r.first), 'training is Vexis\'s, without the Jedi\'s masters');
  check(r.mission && r.retry, 'two of Six\'s missions are played as Six');
  check(r.survival, 'and so is survival');
  check(r.jediSame, 'nothing of it is written on the Jedi\'s record');
  check(!r.jedi.css && r.jedi.who !== 'six' && /barrier/.test(r.jedi.kit) && !r.jedi.poor.cd && r.jedi.poor.hp === 100, 'the Jedi picked again has his own powers and pays in the Force alone');
  check(!errors.length, 'no errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
} catch(e){ check(false, String(e.message).split('\n')[0] + ' | ' + errors.slice(0, 2).join(' | ')); }
finally { await browser.close(); }
process.exit(failed ? 1 : 0);
