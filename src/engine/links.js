// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NEW EFFECT NEVER STOPS THE GAME. The first time something is drawn that the graphics card has no program for, one has to
// be built ("linked"), and three.js waits for it on the spot: 50 to 400 ms on Windows, in the middle of a fight. The warm-up
// behind the loader (engine/prewarm.js) builds every one it knows of. For the rest, two rules here:
//   · THE GAME DOESN'T WAIT. In the main loop's draw of the world, whatever needs a program that isn't built yet is left out
//     until it is: the card builds it beside the game and the thing joins the picture a few frames later. Only something
//     drawn for the first time, though. A material that was drawn before and now needs another program (the light count
//     changed) waits as it always did, or the whole world would blink out.
//   · A PROGRAM ONCE BUILT IS KEPT. three.js throws one away with the last material that used it, so an effect seen now and
//     then (a cut's glowing edge, a beacon on the floor) was built again every time it came back.
// Browsers that can't build programs beside the game (no KHR_parallel_shader_compile) wait as before.

import * as THREE from 'three';

const LATER = new Error('its program is still being built');   // thrown out of a draw that is left out, caught where the draw began
const KEEP = 600;       // programs kept at most (a whole session of every mode uses about 250)
const LONGEST = 3000;   // ms a thing may stay left out; after that its draw waits, as before

/* film: a cutscene is on. Its people must stand there from its first frame, so only see-through things (sparks, glows,
   dust) may come late */
export const links = { film: false, kept: 0, late: 0 };

/* A shader's own text is forgotten with its last material too, and the same text counted as a new shader the next time: a
   program kept for nothing, and another to build. So the first material of each shader to be thrown away stays */
const SHADERS = 300, stay = new Map();   // the text → the materials kept for it, by their other half
function lastOf(m){
  let F = stay.get(m.vertexShader); if (!F) stay.set(m.vertexShader, F = new Map());
  if (F.has(m.fragmentShader) || stay.size > SHADERS) return false;
  F.set(m.fragmentShader, m); return true;
}

/* ONLY NUMBERS. three.js keeps the last value sent for each input of a program in a list, and one of those is a yes or a no: so the browser took
   every such list for one of anything at all, and wrapped each number put in it, afresh. That was a tenth of the memory a frame throws away */
const YES_NO = 0x8b56;
function plain(U){
  for (const u of U.seq){ if (u.seq) plain(u); else if (u.cache && !u.cache.length && u.type !== YES_NO){ u.cache = [0.5]; u.cache.length = 0; } }
  return U;
}

export function watchLinks(renderer, parallel){
  let list = null, may = false, mat = null, frame = 0;
  const { dispose } = THREE.Material.prototype;
  THREE.ShaderMaterial.prototype.dispose = function(){ if (this === stay.get(this.vertexShader)?.get(this.fragmentShader) || (renderer.properties.get(this).programs && lastOf(this))) return; dispose.call(this); };

  const fresh = (m, p) => { for (const q of renderer.properties.get(m).programs.values()) if (q !== p && q.drawn) return false; return true; };
  function met(p){
    if (links.kept < KEEP){ links.kept++; p.usedTimes++; }
    const uniforms = p.getUniforms, born = performance.now(), left = new Set();   // left: the materials left out for it
    let asked = -1, ready = false;
    p.ask = () => { p.ask = null; plain(uniforms.call(p)); };
    p.getUniforms = () => {
      if (may && parallel){
        if (asked !== frame){ asked = frame; ready = p.isReady(); }
        if (!ready && performance.now() - born < LONGEST && (left.has(mat) || fresh(mat, p))){ if (!left.size) links.late++; left.add(mat); throw LATER; }
      }
      p.drawn = true; p.getUniforms = uniforms; p.ask = null; left.clear();
      return plain(uniforms.call(p));
    };
  }
  // three.js keeps its programs in one array: every new one is met as it goes in. (A new array after the card was lost)
  function look(){
    if (list === renderer.info.programs) return;
    list = renderer.info.programs; links.kept = 0; stay.clear();
    list.forEach(met);
    list.push = p => { met(p); return Array.prototype.push.call(list, p); };
  }
  look();

  return {
    begin(){ frame++; look(); },   // once a frame, before the main loop's draw
    // what each program takes is asked of the card the first time something is drawn with it, and waited for: 3 to 6 ms, though it was built long ago.
    // Behind the loader every one is asked at once
    ask(){ look(); for (const p of list) if (p.ask) p.ask(); },
    // one draw. `can`: it may be left out for now
    draw(call, cam, sc, geo, m, obj, group, can){
      if (!can || (links.film && !m.transparent)){ call(cam, sc, geo, m, obj, group); return; }
      may = true; mat = m;
      try { call(cam, sc, geo, m, obj, group); }
      catch(e){ if (e !== LATER) throw e; }
      finally { may = false; }
    },
  };
}
