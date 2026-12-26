// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRST LAUNCH: one short card over the menu for what a player needs before the first line is spoken: how big the words are,
// and whether sounds are written out. Once, on a device that has never played; all of it is in Settings afterwards.
// A PHONE OR A TABLET is told something first, each time the game is opened on it: there are no touch controls, so it takes a
// controller or a computer. A controller joining (its first button) puts that card away by itself.
import { G } from '../state.js';
import { nextChoice } from './choice-row.js';
import { audioInit, S } from '../audio/sfx.js';
import { pad } from '../engine/gamepad.js';
import { myDevice } from '../net/invite.js';

const card = document.getElementById('readcard'), DONE = 'sw_readcard';
const ROWS = [['subSize', 'Subtitles'], ['textSize', 'Text on screen'], ['captions', 'Sounds in words']];
const played = () => { try { return !!localStorage.getItem(DONE) || Object.keys(localStorage).some(k => /^sw_(f\d:sw_)?(asktrain|camp_|last_play)/.test(k)); } catch(e){ return true; } };
let phone = false;   // the card that is up is the phone's
const invited = () => document.getElementById('coop').classList.contains('open');   // (someone who came in on a friend's invite goes straight to it)
function close(){
  card.classList.remove('open');
  if (phone){ phone = false; if (!played() && !invited()) openFirstCard(); return; }
  try { localStorage.setItem(DONE, '1'); } catch(e){}
}
function openPhoneCard(){
  phone = true;
  card.innerHTML = '<div class="rc-box rc-phone"><h2>You need a keyboard or a controller</h2>' +
    '<p>Power Trip has no touch controls, so you can look through the menus here but you can\'t move or fight.</p>' +
    '<p>Open it on a computer, or connect a controller to this device and press any button on it.</p>' +
    '<div class="btn primary rc-go">LOOK AROUND ANYWAY</div></div>';
  card.classList.add('open');
}
window.addEventListener('gamepadconnected', () => { if (phone) close(); });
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
const handheld = myDevice() === 'PHONE';
if (handheld || !played()){
  const t = setInterval(() => {
    if (!document.body.classList.contains('booted') || !document.body.classList.contains('in-menu')) return;
    clearInterval(t);
    if (handheld && !pad.connected) openPhoneCard(); else if (!played() && !invited()) openFirstCard();
  }, 100);
}
