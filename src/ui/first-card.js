// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRST LAUNCH: one short card over the menu for what a player needs before the first line is spoken: how big the words are,
// and whether sounds are written out. Once, on a device that has never played; all of it is in Settings afterwards.
import { G } from '../state.js';
import { nextChoice } from './choice-row.js';
import { audioInit, S } from '../audio/sfx.js';

const card = document.getElementById('readcard'), DONE = 'sw_readcard';
const ROWS = [['subSize', 'Subtitles'], ['textSize', 'Text on screen'], ['captions', 'Sounds in words']];
const played = () => { try { return !!localStorage.getItem(DONE) || Object.keys(localStorage).some(k => /^sw_(f\d:sw_)?(asktrain|camp_|last_play)/.test(k)); } catch(e){ return true; } };
function close(){ card.classList.remove('open'); try { localStorage.setItem(DONE, '1'); } catch(e){} }
export function openFirstCard(){
  card.innerHTML = '<div class="rc-box"><h2>Before you start</h2><p>Set these how you like. You can change them any time in Settings.</p>' +
    '<div class="rc-prev"><div class="rp-sub"><b>MASTER VAEL</b><span>Block her chain, then answer when she overreaches.</span></div></div>' +
    ROWS.map(([k, n]) => '<div class="setpill" data-choice="' + k + '">' + n + '<span class="setval">' + String(G[k]).toUpperCase() + '</span></div>').join('') +
    '<div class="btn primary rc-go">CONTINUE</div></div>';
  card.classList.add('open');
}
card.addEventListener('click', (e) => {
  e.stopPropagation(); audioInit();
  const r = e.target.closest('[data-choice]');
  if (r){ nextChoice(r.dataset.choice); S.uiClick(); } else if (e.target.closest('.rc-go')) close();
});
window.addEventListener('keydown', (e) => {
  if (!card.classList.contains('open') || (e.key !== 'Enter' && e.key !== 'Escape')) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close();
}, true);
// (someone who came in on a friend's invite goes straight to it)
if (!played()){
  const t = setInterval(() => {
    if (!document.body.classList.contains('booted') || !document.body.classList.contains('in-menu')) return;
    clearInterval(t); if (!document.getElementById('coop').classList.contains('open')) openFirstCard();
  }, 100);
}
