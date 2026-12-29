// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The real take generator, independent of audio devices. No recordings, music or protected samples.
import assert from 'node:assert/strict';
import { writeWoodClash, WOOD_CLASH_SR as SR } from '../../src/audio/wood-clash-take.js';
function seeded(seed){ return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const tests = [];
for (const hard of [false, true]){
  let prior = null;
  for (let i = 1; i <= 64; i++){
    const samples = writeWoodClash(hard, seeded(i * 7919)), peak = Math.max(...samples.map(Math.abs)), peakAt = samples.findIndex(v => Math.abs(v) === peak);
    const energy = (a, b) => samples.slice(Math.round(SR * a), Math.round(SR * b)).reduce((acc,v) => acc + v*v, 0);
    const all = energy(0, samples.length / SR), front = energy(0, 0.005) / all, early = energy(0, 0.025) / all, tail = energy(0.055, samples.length / SR) / all;
    assert(samples.every(Number.isFinite) && samples[0] === 0 && samples.at(-1) === 0, 'finite, tapered endpoints');
    assert(peak >= 0.24 && peak <= 0.861, 'audible, unclipped');
    assert(peakAt / SR < 0.004, 'initial contact must be punctual');
    assert(samples.length / SR <= 0.12 && front >= 0.56 && early >= 0.98 && tail <= 0.0002, 'dry, concentrated contact');
    assert(!prior || samples.some((v,j) => v !== prior[j]), 'different take');
    prior = samples; tests.push({hard, peak, front, early, tail});
  }
}
for (const hard of [false, true]){
  const t = tests.filter(x=>x.hard===hard), range = k => [Math.min(...t.map(x=>x[k])),Math.max(...t.map(x=>x[k]))].map(v=>+v.toFixed(4));
  console.log(hard?'hard':'tap', 64, 'peak',range('peak'),'energy first 5ms',range('front'),'energy first 25ms',range('early'),'energy after 55ms',range('tail'));
}
console.log('Wood clash takes: 128 finite varied impacts with headroom and rapid decay, pass');
