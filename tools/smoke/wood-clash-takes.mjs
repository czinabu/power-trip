// POWER TRIP c 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The real take generator, independent of audio devices. No recordings, music or protected samples.
import assert from 'node:assert/strict';
import { writeWoodClash, woodEchoProfile, WOOD_CLASH_SR as SR } from '../../src/audio/wood-clash-take.js';
function seeded(seed){ return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const tests = [];
for (const hard of [false, true]){
  let prior = null;
  for (let i = 1; i <= 64; i++){
    const samples = writeWoodClash(hard, seeded(i * 7919)), peak = Math.max(...samples.map(Math.abs)), peakAt = samples.findIndex(v => Math.abs(v) === peak);
    const energy = (a, b) => samples.slice(Math.round(SR * a), Math.round(SR * b)).reduce((acc,v) => acc + v*v, 0);
    const first = samples.slice(0, SR * 0.018), firstEnergy = energy(0, 0.018);
    let periodic = 0; for (let lag = 32; lag <= 192; lag++){ let cross = 0; for (let j = lag; j < first.length; j++) cross += first[j] * first[j-lag]; periodic = Math.max(periodic, Math.abs(cross) / firstEnergy); }
    const all = energy(0, samples.length / SR), front = energy(0, 0.005) / all, early = energy(0, 0.025) / all, tail = energy(0.055, samples.length / SR) / all;
    assert(samples.every(Number.isFinite) && samples[0] === 0 && samples.at(-1) === 0, 'finite, tapered endpoints');
    assert(peak >= 0.24 && peak <= 0.861, 'audible, unclipped');
    assert(peakAt / SR < 0.004, 'initial contact must be punctual');
    assert(samples.length / SR <= 0.12 && front >= 0.72 && early >= 0.98 && tail <= 0.0002, 'dry, concentrated contact');
    assert(!prior || samples.some((v,j) => v !== prior[j]), 'different take');
    prior = samples; tests.push({hard, peak, front, early, tail, periodic});
  }
}
for (const hard of [false, true]){
  const t = tests.filter(x=>x.hard===hard), range = k => [Math.min(...t.map(x=>x[k])),Math.max(...t.map(x=>x[k]))].map(v=>+v.toFixed(4));
  assert(t.reduce((s,x)=>s+x.periodic,0)/t.length < 0.33, 'the contact bank must not have a sustained hollow periodic ring');
  console.log(hard?'hard':'tap', 64, 'peak',range('peak'),'energy first 5ms',range('front'),'energy first 25ms',range('early'),'energy after 55ms',range('tail'),'periodicity',range('periodic'));
}
console.log('Wood clash takes: 128 finite varied impacts with headroom and rapid decay, pass');

const outdoor = woodEchoProfile({roof:false,open:1,tight:0},0.45);
const hall = woodEchoProfile({roof:true,open:0,tight:0},0.55);
const close = woodEchoProfile({roof:true,open:0,tight:1},0.55);
assert(hall.room >= outdoor.room * 5 && hall.near >= outdoor.near * 5, 'enclosed hall differs from open air');
assert(close.room < hall.room && close.near > hall.near && close.far < hall.far, 'tight room favors near reflection over far tail');
for (const roof of [false,true]) for (const tight of [-1,0,0.5,1,2]) for (const open of [-1,0,0.5,1,2]) for(const roomWet of [0,.5,1]){
  const x = woodEchoProfile({roof,tight,open},roomWet); assert(Object.values(x).every(v=>Number.isFinite(v) && v>=0 && v<=1), 'bounded wet sends');
}
console.log('Measured space profiles: open',outdoor,'hall',hall,'tight',close);