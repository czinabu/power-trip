// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S FILES, and which of them are here (public/newman/; only with ?body=new in the address, nobody else asks for them). He himself with his tunic is one,
// each thing that goes over that or in its place another, so a game starts with what its player wears and no more: player/mesh.js waits for that before it builds
// him for the first time. The rest comes in as the customizer opens or another player joins, or when it is asked for. Each is opened on a thread of its own.
//
// Until all that a look needs is here he can't be built in it. Where one is already standing he stays as he is (`onItsWay`), and where none is today's hero
// takes his place; the document hears 'new-man' when more of him is here, and they are built anew.

import { resolveLook } from '../appearance.js';
import { openFile } from './file.js';
import { openKits } from './kits.js';
import { addClothes, overOf, overPlates, unmade } from './clothes.js';
import Thread from './worker.js?worker&inline';

const LATE = 10, AGAIN = 20;      // seconds: the game starts without him after so long; a file that could not be had is asked for again after so long
const REST = ['robe', 'armour', 'plain', 'prizes'];

export const HIS = { on: typeof location !== 'undefined' && new URLSearchParams(location.search).get('body') === 'new', files: {} };      // (files: by name, as they are opened)
const needs = parts => ['jedi', REST.includes(parts.torso) && parts.torso, overOf(parts) && 'robe', (parts.guard === 'battle' || parts.neck === 'scarf') && 'prizes'].filter(Boolean), partsOf = look => resolveLook(look).jedi.parts;

const { files } = HIS, coming = {}, failed = {}, asked = new Map(); let cloth = null, rest = null;
async function get(name){ const got = await fetch(`newman/${name}.bin`); if (!got.ok) throw new Error(`newman/${name}.bin: ${got.status}`); return got.arrayBuffer(); }
/* on a thread of its own; here if there can be none */
const opened = (b, name, cloth) => new Promise((ok, no) => {
  let t = null; const here = () => { if (t) t.terminate(); openKits(b, name, cloth).then(ok, no); };
  try { t = new Thread(); } catch (e){ return here(); }
  t.onmessage = ({ data: d }) => { if (d.failed) return here(); t.terminate(); ok(d.opened); }; t.onerror = here; t.postMessage({ open: b, name, cloth });
});
function bring(name){
  if (files[name]) return Promise.resolve();
  return coming[name] ??= (async () => {
    try { cloth ??= get('cloth').then(b => openFile(b, 'cloth.bin')); const [b, c] = await Promise.all([get(name), cloth]), f = await opened(b, name, c); addClothes(name, f, c); files[name] = f; }
    catch (e){ cloth = files.jedi ? cloth : null; failed[name] = true; setTimeout(() => delete failed[name], AGAIN * 1000); throw e; }
    finally { delete coming[name]; }
  })();
}
function bringFor(parts){
  const names = needs(parts), key = [...names, parts.plate, overOf(parts)].join(); if (asked.has(key)) return asked.get(key);
  const all = Promise.all(names.map(bring)).then(() => overPlates(parts)).catch(e => console.warn('the new man did not load; today\'s hero wears this: ' + e.message)).then(() => { asked.delete(key); document.dispatchEvent(new Event('new-man')); }); asked.set(key, all); return all;
}

/* all that this look puts on him is here */
export const isHere = look => HIS.on && needs(partsOf(look)).every(n => files[n]);
/* it is not, but it is on its way, and 'new-man' says when. (false as well when it could not be had: then today's hero wears it) */
export function onItsWay(look){
  if (!HIS.on) return false; const parts = partsOf(look), names = needs(parts);
  if (names.some(n => failed[n]) || names.every(n => files[n]) && !unmade(parts)) return false;
  bringFor(parts); return true;
}
/* before he is built for the first time */
export const hisFirst = look => Promise.race([bringFor(partsOf(look)), new Promise(r => setTimeout(r, LATE * 1000))]);
/* all he could put on, one after another */
export function bringRest(){ if (HIS.on) rest ??= (async () => { for (const n of REST) await bring(n).catch(() => {}); })(); }
