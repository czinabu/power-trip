// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DUEL SIM — scripted, headless saber duels on the BUILT game (dist/index.html), the real combat code end to end, run as
// fast as the CPU allows (tools/duel-sim/bot.js drives the clock and the hero). Prints JSON lines, one per fight.
//   npm run build && node tools/duel-sim/sim.mjs <plan> [--workers 3] [--reps 4] [--upgrades none|early|mid|full|auto] [--out file.jsonl]
// plans:
//   matrix   every hero form against every foe form, ranks I to IV (acolytes in that form at that rank)
//   adapt    masters that switch form, against a hero who answers back (3-form loadout) or stays put
//   crowd    every form against a pack of acolytes and a pack of troopers
//   pairs    two duellists at once
//   vibro    the Jedi's first chapters with a lightsaber and with the vibrosword (game/first-blade.js)
//   mix      a mission's fight before the lean toward blades and after it (data/lineups.js LEAN), the same weight of foes
//   solo     magnaguards and acolytes met one on one
//   intent   the forms that press, circle and wait, by rank, one on one
//   early    the first waves' acolytes (Shii-Cho adepts) against the forms a run has then
//   one      a single fight: --form ataru --foe djemso --rank knight
//   crystals every kyber crystal's attunement (data/saber-parts.js fx) in a few forms against the Jedi story's champions, so no crystal turns out a must-have (narrow with --crystals white,red and --forms)
import { launchSimBrowser } from '../sim-browser.mjs';
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { FORM_FAMILY as FAMILY, FAMILIES } from '../../src/data/foe-forms.js';
import { bossFoes } from './bosses.mjs';
import { CRYSTALS } from '../../src/data/saber-parts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const BEATS = Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, f.beats]));
const BOT = readFileSync(path.join(root, 'tools/duel-sim/bot.js'), 'utf8')
  .replace('__FORM_FAMILY__', JSON.stringify(FAMILY)).replace('__BEATS__', JSON.stringify(BEATS));

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const PLAN = argv[0] || 'one', PADAWAN = opt('padawan', null);
const ADAPT = argv.includes('--adaptive');   // (bosses: the hero answers a form it is countered by with one that counters it)
const WORKERS = +opt('workers', 3), REPS = +opt('reps', 4), OUT = opt('out', null);
// the hero's skill (tools/duel-sim/bot.js): good = reads most guards and lands most parries; average = mashes more, reads less
const PRESETS = { good: null, average: { parry: 0.35, sigma: 0.1, read: 0.5, mash: 0.5, gap: 0.65, bite: 0.5, see: 0.3 } };
// (--aim 0.65: how often he sends his guard to the right side against a foe that must be aimed at; --aimreact s)
const SK = opt('skill', 'good'), SKILL = { ...(SK in PRESETS ? PRESETS[SK] : JSON.parse(SK)), ...(opt('aim', null) ? { aim: +opt('aim', 0), aimReact: +opt('aimreact', 0.3) } : {}) };
// the run's skill cards the hero carries (data/skills.js ids, laid on by bot.js begin): about what a run has spent by
// then. early ≈ 3 points (the first act's), mid ≈ 6 (into the second), full ≈ 12 (the last act, a capstone). auto picks
// by the fight's depth, so a story duel is met with the cards a run has by then. Default none (the forms' own numbers).
const KITS = {
  none: [],
  early: ['edge', 'focus', 'vit'],
  mid: ['edge', 'edge', 'focus', 'vit', 'endure', 'rip'],
  full: ['edge', 'edge', 'edge', 'focus', 'focus', 'vit', 'vit', 'endure', 'endure', 'rip', 'bulw', 'storm'],
};
const UPG = opt('upgrades', 'none');
if (UPG !== 'auto' && !KITS[UPG]){ console.error('--upgrades: none, early, mid, full or auto'); process.exit(1); }
const kitName = (depth) => UPG !== 'auto' ? UPG : depth <= 2 ? 'none' : depth <= 6 ? 'early' : depth <= 12 ? 'mid' : 'full';

const FORMS = ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'staff', 'jarkai'];
const RANKS = ['initiate', 'adept', 'knight', 'master'];
const DEPTH = { initiate: 1, adept: 4, knight: 9, master: 14 };   // where in a run each rank is met (the foes' skill ramp)
const HPM = (d) => 1 + d * 0.05;   // a campaign foe's health this deep (enemies/elites.js enemyHpScale)
// a hero's loadout around its form: one form from each family, so a wrong form is a choice (the counter penalty applies)
const PICK = { speed: 'ataru', guard: 'soresu', power: 'djemso' };
const loadoutFor = (form) => { const out = [form]; for (const f of ['speed', 'guard', 'power']) if (FAMILY[form] !== f && out.length < 3) out.push(PICK[f]); return out; };

// a master that switches: the sandbox's foe picks only one form, so a switcher is an acolyte master given the full
// acolyte repertoire, starting in a form the hero's form counters (it will switch off it)
const SWITCH_REP = ['shiicho', 'makashi', 'ataru', 'soresu', 'djemso', 'shien', 'juyo'];
function pickSwitcher(cfg){
  const fam = FAMILY[cfg.form], weak = SWITCH_REP.filter(f => fam && FAMILIES[fam].beats === FAMILY[f]);
  cfg.foes[0].form = weak.length ? weak[cfg.seed % weak.length] : SWITCH_REP[cfg.seed % SWITCH_REP.length];
  cfg.__rep = SWITCH_REP;
}

function jobs(){
  const J = [];
  let s = 1;
  if (PLAN === 'matrix'){
    const ranks = opt('ranks', RANKS.join()).split(','), forms = opt('forms', FORMS.join()).split(','), foes = opt('foes', FORMS.join()).split(',');
    for (const rank of ranks) for (const form of forms) for (const foe of foes) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'matrix', form, foe, rank, cfg: { form, loadout: loadoutFor(form), foes: [{ type: 'acolyte', form: foe, rank, hpMul: HPM(DEPTH[rank]) }], depth: DEPTH[rank], seed: s++ * 7919 + r, tmax: 90 } });
  } else if (PLAN === 'adapt'){
    for (const adaptive of [true, false]) for (const form of FORMS) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'adapt', form, foe: 'switcher', rank: 'master', adaptive, cfg: { form, loadout: loadoutFor(form), adaptive, foes: [{ type: 'acolyte', form: null, rank: 'master', master: true, hpMul: HPM(14) }], depth: 14, seed: s++ * 104729 + r, tmax: 120 } });
  } else if (PLAN === 'crowd'){
    const packs = { acolytes: [{ type: 'acolyte', rank: 'adept', form: 'shiicho' }, { type: 'acolyte', rank: 'adept', form: 'shiicho' }, { type: 'acolyte', rank: 'adept', form: 'ataru' }],
                    troopers: Array.from({ length: 6 }, (_, i) => ({ type: i % 3 === 2 ? 'blaster' : 'grunt' })),
                    guards: Array.from({ length: 3 }, () => ({ type: 'duelist' })),
                    sentinels: Array.from({ length: 3 }, () => ({ type: 'phalanx' })),
                    mixed: [{ type: 'duelist' }, { type: 'acolyte', rank: 'adept', form: 'shiicho' }, { type: 'phalanx' }, { type: 'grunt' }] };
    const forms = opt('forms', FORMS.join()).split(',');
    const only = opt('packs', '') && opt('packs').split(',');   // --packs sentinels: just those
    for (const [pack, foes] of Object.entries(packs)) if (!only || only.includes(pack)) for (const form of forms) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'crowd', form, foe: pack, rank: '-', cfg: { form, loadout: loadoutFor(form), foes, depth: 6, seed: s++ * 31337 + r, tmax: 120, spread: 6 } });
  } else if (PLAN === 'pairs'){
    // two duellists on one hero (data/enemies.js ENGAGE.trade): how evenly they share the turns, and never at once
    const A = (form, rank) => ({ type: 'acolyte', form, rank, hpMul: HPM(DEPTH[rank]) }), B = bossFoes(HPM);
    const pairs = { guards: [[{ type: 'duelist' }, { type: 'duelist' }], 6], adepts: [[A('shiicho', 'adept'), A('ataru', 'adept')], 6], mixed: [[A('djemso', 'knight'), A('shiicho', 'adept')], 9],
                    knights: [[A('djemso', 'knight'), A('makashi', 'knight')], 9], named: [[B.inquisitor.foes[0], B.warden.foes[0]], 14] };
    const only = opt('packs', '') && opt('packs').split(',');
    for (const [pair, [foes, depth]] of Object.entries(pairs)) if (!only || only.includes(pair)) for (const form of opt('forms', 'niman,ataru,soresu').split(',')) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'pairs', form, foe: pair, rank: '-', cfg: { form, loadout: loadoutFor(form), foes, depth, seed: s++ * 4243 + r, tmax: 150, spread: 4 } });
  } else if (PLAN === 'mix'){
    const of = (g) => Object.entries(g).flatMap(([type, n]) => Array.from({ length: n }, () => type === 'acolyte' ? { type, rank: 'adept', form: 'shiicho' } : { type }));
    const mixes = { written: { grunt: 4, blaster: 3 }, leaned: { duelist: 1, grunt: 3, blaster: 2 }, 'leaned most': { duelist: 1, acolyte: 1, grunt: 1, blaster: 1 } };
    for (const depth of [2, 6, 12]) for (const [mix, g] of Object.entries(mixes)) for (const form of opt('forms', 'niman,ataru,soresu').split(',')) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'mix', form, foe: mix, rank: 'depth ' + depth, cfg: { form, loadout: loadoutFor(form), foes: of(g).map(f => ({ ...f, hpMul: HPM(depth) })), depth, seed: s++ * 6151 + r, tmax: 150, spread: 6 } });
  } else if (PLAN === 'vibro'){
    // the Jedi before the lightsaber (game/first-blade.js): a squad of the siege's and the Inquisitor in the vault, with a lightsaber, with the
    // vibrosword against the same, and with it against what really comes then (data/lineups.js LEAN.blades.steel)
    const of = (g) => Object.entries(g).flatMap(([type, n]) => Array.from({ length: n }, () => ({ type }))), squad = { duelist: 1, grunt: 3, blaster: 2 }, steel = { duelist: 1, grunt: 4, blaster: 1 };
    const fights = [['squad, saber', '', of(squad), 1], ['squad, sword', 'vibro', of(squad), 1], ['as sent, sword', 'vibro', of(steel), 1], ['vault, saber', '', bossFoes(HPM).vault.foes, 3], ['vault, sword', 'vibro', bossFoes(HPM).vault.foes, 3]];
    for (const [foe, arm, foes, depth] of fights) for (const form of opt('forms', 'niman').split(',')) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'vibro', form, foe, rank: '-', cfg: { form, loadout: loadoutFor(form), arm, foes: foes.map(f => ({ hpMul: HPM(depth), ...f })), depth, seed: s++ * 6151 + r, tmax: 150, spread: 6 } });
  } else if (PLAN === 'climb'){
    // the same crowds the Jedi meets as his Force Level climbs (data/force-level.js), with the saber alone and with Push and Repulse too
    const of = (g) => Object.entries(g).flatMap(([type, n]) => Array.from({ length: n }, () => type === 'acolyte' ? { type, rank: 'knight', form: 'djemso' } : { type }));
    const at = { 1: [0, { grunt: 4, blaster: 1 }], 4: [4, { grunt: 4, blaster: 1, duelist: 1 }], 7: [9, { grunt: 4, blaster: 2, duelist: 1, brute: 1 }], 10: [12, { grunt: 4, blaster: 2, duelist: 1, acolyte: 1, brute: 1 }] };
    for (const lv of opt('levels', '1,4,7,10').split(',')) for (const use of [false, true]) for (const form of opt('forms', 'niman,soresu').split(',')) for (let r = 0; r < REPS; r++){
      const [depth, g] = at[lv]; J.push({ tag: 'climb', form, foe: use ? 'force' : 'saber', rank: 'level ' + lv, cfg: { form, loadout: loadoutFor(form), foes: of(g).map(f => ({ ...f, hpMul: HPM(depth) })), depth, force: { lv: +lv, rank: Math.min(2, lv / 4 | 0), use }, seed: r * 6151 + 77, tmax: 90, spread: 6 } });
    }
  } else if (PLAN === 'solo'){
    // the rank and file's blades one on one (data/duel.js PERFECT.solo), against three of the hero's forms
    const foes = [['magnaguard', { type: 'duelist' }, 6], ...['shiicho', 'makashi', 'ataru', 'soresu'].map(f => ['adept ' + f, { type: 'acolyte', form: f, rank: 'adept' }, 5]),
                  ...['djemso', 'juyo', 'makashi'].map(f => ['knight ' + f, { type: 'acolyte', form: f, rank: 'knight' }, 9])];
    for (const [foe, f, depth] of foes) for (const form of opt('forms', 'niman,ataru,soresu').split(',')) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'solo', form, foe, rank: f.rank || '-', cfg: { form, loadout: loadoutFor(form), foes: [{ ...f, hpMul: HPM(depth) }], depth, seed: s++ * 5231 + r, tmax: 90 } });
  } else if (PLAN === 'intent'){
    // what the forms do with their turns (data/duel-intent.js): each rank one on one, then two against one
    for (const rank of opt('ranks', 'adept,knight,master').split(',')) for (const foe of opt('foes', 'ataru,djemso,juyo,makashi,soresu,shiicho').split(',')) for (const form of opt('forms', 'niman,soresu,ataru').split(',')) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'intent', form, foe, rank, cfg: { form, loadout: loadoutFor(form), foes: [{ type: 'acolyte', form: foe, rank, hpMul: HPM(DEPTH[rank]) }], depth: DEPTH[rank], seed: s++ * 4801 + r, tmax: 90 } });
  } else if (PLAN === 'early'){
    for (const depth of [1, 2, 3, 4, 5, 6, 7, 8]) for (const form of ['shiicho', 'soresu', 'ataru']) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'early', form, foe: 'wave' + depth, rank: depth >= 8 ? 'knight' : 'adept', cfg: { form, loadout: [form], foes: [{ type: 'acolyte', form: 'shiicho', rank: depth >= 8 ? 'knight' : 'adept', hpMul: HPM(depth) }], depth, seed: s++ * 4099 + r, tmax: 90 } });
  } else if (PLAN === 'bosses'){
    // the boss duels: Darth Vexis, survival's warbringer and the Jedi story's named duellists, scaled the way their
    // missions scale them (data/missions.js duel entries, game/mission.js spawnInquisitor), against every form
    // --mission: as the Missions list plays them (game/mission.js startMission: a fresh hero, foes at the first wave's
    // depth); the default is as the campaign meets them, that deep into a run
    const MIS = argv.includes('--mission'), B = bossFoes(MIS ? () => 1 : HPM), only = opt('foes', null);
    const forms = opt('forms', FORMS.join()).split(',');
    for (const [foe, b] of Object.entries(B)) if (only ? only.split(',').includes(foe) : !foe.startsWith('brute')) for (const form of forms) for (let r = 0; r < REPS; r++)
      J.push({ tag: 'bosses', form, foe, rank: b.foes[0].rank || '-', adaptive: ADAPT || undefined, cfg: { form, loadout: loadoutFor(form), adaptive: ADAPT, foes: b.foes, depth: MIS && b.foes[0].champ ? 0 : b.depth, seed: s++ * 6007 + r, tmax: b.tmax || 180 } });
  } else if (PLAN === 'crystals'){
    // each crystal's attunement laid on player.up (bot.js begin: cfg.fx), in the same fights: 'form' is the baseline
    const B = bossFoes(HPM), only = opt('crystals', null);
    const forms = opt('forms', 'ataru,soresu,djemso').split(',');
    const fights = ['inquisitor', 'warden', 'rematch', 'trialknight', 'grand'].map(k => [k, B[k]]);   // (plain acolytes fall too fast to tell)
    for (const c of CRYSTALS) if ((c.id === 'form' || c.fx.length) && (!only || only.split(',').includes(c.id)))
      for (const form of forms) for (const [foe, b] of fights) for (let r = 0; r < REPS; r++)
        J.push({ tag: 'crystals', form, foe, rank: c.id, cfg: { form, loadout: loadoutFor(form), foes: b.foes, depth: b.depth, fx: c.fx, seed: s++ * 2477 + r, tmax: b.tmax || 180 } });
  } else {
    const form = opt('form', 'niman'), foe = opt('foe', 'niman'), rank = opt('rank', 'knight');
    for (let r = 0; r < REPS; r++) J.push({ tag: 'one', form, foe, rank, cfg: { form, loadout: loadoutFor(form), foes: [{ type: 'acolyte', form: foe, rank, hpMul: HPM(DEPTH[rank] || 9) }], depth: DEPTH[rank] || 9, seed: 17 + r, tmax: 90 } });
  }
  if (PADAWAN != null) for (const j of J) j.cfg.padawan = +PADAWAN;   // (--padawan 0-3: Tavi fights beside the hero at that stage, allies/padawan-duel.js)
  if (SKILL) for (const j of J) j.cfg.skill = SKILL;
  for (const j of J){ j.kit = kitName(j.cfg.depth || 0); j.cfg.kit = KITS[j.kit]; }
  return J;
}

async function worker(browser, queue, onDone){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0');
      localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_trained_jedi', '1');
      localStorage.setItem('sw_sandbox_map', 'room');
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('sim', 'NotSupportedError')); };
  });
  await page.addInitScript(BOT);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(page_url, { timeout: 120000 });   // (four workers loading the built page at once can take longer than the default 30 s)
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
  await page.evaluate(() => {
    const { G } = GAME;
    G.hero = 'jedi'; GAME.setHero('jedi');
    GAME.setSandboxMap('room'); GAME.startSandbox();
    G.mode = 'play'; G.paused = false;
    GAME.gfx.composer.render = () => {};   // no drawing: the fight is all that's needed
    GAME.gfx.renderer.render = () => {};
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'html{visibility:hidden}*{animation:none!important;transition:none!important}' }));   // (nor the page round it: it is painted by the same processors)
  });
  await page.waitForTimeout(1500);
  while (queue.length){
    const j = queue.shift();
    let r;
    try {
      if (j.cfg.foes[0].master) pickSwitcher(j.cfg);
      r = await page.evaluate((cfg) => {
        const pre = GAME.enemies.length;
        if (cfg.__rep){
          // hand the repertoire over right after the spawn (inside fight, via a one-shot hook on spawnEnemy)
          const orig = GAME.spawnEnemy;
          GAME.spawnEnemy = function(...a){ const r = orig.apply(this, a); const e = GAME.enemies[GAME.enemies.length - 1]; if (e) e.ffRep = cfg.__rep.slice(); GAME.spawnEnemy = orig; return r; };
        }
        return window.__duelSim.fight(cfg);
      }, j.cfg);
    } catch(e){ r = { end: 'error', err: e.message.split('\n')[0] }; }
    if (errs.length){ r.errors = errs.splice(0).slice(0, 3); }
    onDone({ skill: SK, upgrades: UPG === 'auto' ? 'auto:' + j.kit : UPG, tag: j.tag, form: j.form, foe: j.foe, rank: j.rank, adaptive: j.adaptive, ...r });
  }
  await page.close();
}

const queue = jobs();
const total = queue.length;
console.error(`${PLAN}: ${total} fights on ${WORKERS} workers`);
if (OUT) writeFileSync(OUT, '');
let done = 0;
const t0 = Date.now();
const browser = await launchSimBrowser();
await Promise.all(Array.from({ length: Math.min(WORKERS, total) }, () => worker(browser, queue, (r) => {
  done++;
  const line = JSON.stringify(r);
  if (OUT) appendFileSync(OUT, line + '\n'); else console.log(line);
  if (done % 20 === 0 || done === total) console.error(`${done}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})));
await browser.close();
