// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WARDROBE AT AN APPRENTICE'S POST (ui/hub-ui.js opens it out of their panel): on the left the one standing there, as you
// dress them; on the right a tab for each part and a tile for each look, a picture of them in it, or of the saber by itself. What
// is not earned yet stands there locked, and the foot says what it takes. What there is: data/apprentice-wardrobe.js. The
// tiles' pictures come one at a time once the page is up, and are kept while the rest of what they wear stays the same.
import { G } from '../state.js';
import { apprenticeName, postFigure, figureWearing, padawanBlade } from '../allies/apprentice.js';
import { chooseWear, pickOf, wants, wantsLine, wearRow, tryOn } from '../allies/apprentice-wear.js';
import { WARDROBE, WEAR_WORDS } from '../data/apprentice-wardrobe.js';
import { headHTML, footHTML, nice } from './hub-cards.js';
import { photograph } from './showcase.js';
import { saberAlone, paperOf } from './prize-shots.js';
import { picture, photo } from './apprentice-panel.js';
import { svgIcon } from './icons.js';

const SIZE = 224, HEADS = ['hair', 'helmet'];

// the panel's list: the tabs, the looks of the open one, and the way back. go(row): open that tab, or with null leave
export function wardrobeOptions(open, go, re){
  const row = wearRow(open);
  return [...WARDROBE[G.hero].map(r => ({ t: r.label, d: '', say: WEAR_WORDS.say, at: 'tab', ic: r.ic, on: r === row, go: () => go(r.id), stay: true })),
    ...row.options.map(o => ({ t: o.name, d: '', say: WEAR_WORDS.say, at: 'tile', o, on: pickOf(row) === o, lock: wantsLine(o), go: re(() => chooseWear(row.id, o.id)), stay: true })),
    { t: WEAR_WORDS.back, d: '', at: 'back', go: () => go(null), stay: true }];
}
const tile = (b, i) => '<div class="hb-o aw-tile' + (b.on ? ' on' : '') + (b.lock ? ' locked' : '') + '" data-i="' + i + '">' +
  '<i class="aw-pic" data-look="' + b.o.id + '"></i><b>' + b.t + '</b>' + (b.lock ? '<em>' + svgIcon('lock') + '</em>' : b.on ? '<em>' + svgIcon('check') + '</em>' : '') + '</div>';
export function wardrobePanel(open, list, party = ''){
  const pic = picture(), of = (at) => list.map((b, i) => [b, i]).filter(([b]) => b.at === at);
  return '<div class="hb-box hb-a-apprentice ap-box aw-box">' + headHTML(nice(apprenticeName()), '', party) + '<div class="ap-body">' +
    '<div class="ap-who">' + (pic ? '<img class="ap-pic" src="' + pic + '" alt="">' : '') + '</div>' +
    '<div class="ap-do"><div class="aw-tabs">' + of('tab').map(([b, i]) => '<div class="hb-o aw-tab' + (b.on ? ' on' : '') + '" data-i="' + i + '"><b>' + b.t + '</b></div>').join('') + '</div>' +
    '<div class="aw-tiles">' + of('tile').map(([b, i]) => tile(b, i)).join('') + '</div>' +
    '</div></div>' + footHTML(WEAR_WORDS.back, WEAR_WORDS.say).replace('data-x="1"', 'data-i="' + of('back')[0][1] + '"') + '</div>';   // (the foot's button goes back to their panel; ESC leaves the post)
}

/* ---------- the tiles' pictures ---------- */
const shots = new Map(); let ticket = 0;
function shoot(row, o){
  if (row.kind){   // (the hilt alone, or lit)
    const lit = row.kind === 'blade', v = lit ? { tall: 0.78, along: 0.16, lit: 1 } : { tall: 0.5, along: -0.06 }, hilt = { ...pickOf(wearRow('hilt')).look, ...(lit ? {} : o.look) };
    const look = lit ? { jedi: { ...hilt.jedi, saber: o.blade ?? tryOn({ [row.id]: o.id }, padawanBlade) } } : hilt;
    const [c] = photograph({ hero: G.hero, subject: saberAlone(look, v), paper: paperOf(lit ? 'blade' : G.hero), size: SIZE, views: [{ tall: v.tall }] });
    return c.toDataURL('image/jpeg', 0.88);
  }
  const F = figureWearing({ [row.id]: o.id });
  try { return photo(F, SIZE, HEADS.includes(row.id) || o.foe && o.foe.variant === 4 ? 'head' : null); } finally { F.drop(); }
}
export function fillTiles(panel, open){
  const mine = ++ticket, F = postFigure(), row = wearRow(open); if (!F || !row) return;
  const rest = WARDROBE[G.hero].filter(r => r !== row).map(r => pickOf(r).id).join('.');
  const left = [...panel.querySelectorAll('.aw-pic')], keep = F.key.split(':').slice(0, 6).join(':') + rest + row.id;   // (what they wear in the other parts)
  if (shots.size > 80) shots.clear();
  const show = (el, url) => { if (url) el.style.backgroundImage = 'url(' + url + ')'; };
  const next = () => {
    if (mine !== ticket) return;
    for (let el; (el = left.shift());){
      if (!el.isConnected) return;
      const o = row.options.find(x => x.id === el.dataset.look), key = keep + ':' + o.id;
      if (shots.has(key)){ show(el, shots.get(key)); continue; }
      let url = null; try { url = shoot(row, o); } catch(e){ console.warn('wardrobe picture:', e); }
      shots.set(key, url); show(el, url);
      setTimeout(next, 30); return;
    }
  };
  setTimeout(next, 0);
}
