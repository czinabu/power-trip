// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FLOOD (The Mustafar Forge, The Meltworks: the way out): the ground itself goes, from the far side in. A ring of lava
// (or boiling meltwater) closes on the ship; it hurries if you leave it well behind and eases off a little when it is almost on you,
// so it is always close. In it you burn every moment you stay on the ground, and so do they. Vents burst on your way, each on a ring
// drawn first. It waits until the prize is taken (a `flee` with a `pickup`: game/endings.js, which draws the sheet and
// keeps it up while the ship climbs away). Numbers and looks: data/endings.js FLOOD.
//   look: 'lava' | 'melt' · line: { … } the banner's line · any of FLOOD's numbers, to change them
import { TW, ev, line, heroes, hurtMe } from './kit.js';
import { G, player, enemies } from '../../state.js';
import { V3, rand, clamp } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { damageEnemy } from '../../enemies/damage.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { S } from '../../audio/sfx.js';
import { distantBoom } from '../../audio/director.js';
import { event, going } from '../../audio/events.js';
import { FLOOD, FLOOD_LOOK } from '../../data/endings.js';
import { setSea, footOf } from '../endings.js';

const N = (tw, k) => tw[k] ?? FLOOD[k];
const lookOf = (tw) => FLOOD_LOOK[tw.look] || FLOOD_LOOK.lava;
export default {
  mood: (tw) => ({ fill: 1.05, sun: 0.8, sky: 0.9, fog: lookOf(tw).fog }),
  begin(tw){ TW.s = { run: 0, t: 0, front: N(tw, 'from'), next: 2, toldT: -9, boomT: 0, foeT: 0 }; },
  update(tw, dt, ctx){
    const st = TW.s, foot = footOf(TW.o), L = lookOf(tw), me = playerPos();
    const far = (p) => Math.hypot(p.x - foot.x, p.z - foot.z);
    if (!ctx.guest){
      if (!st.run){ if (ctx.s && ctx.s.phase === 'run'){ st.run = 1; showBanner(L.title, line(tw), 3, { twist: 1, kicker: 'RUN' }); } else return; }
      const hs = heroes();
      if ((st.t += dt) > N(tw, 'wait') && st.front > N(tw, 'to')){
        // paced by whoever is furthest back: never far behind them, never quite unfair
        const lead = hs.reduce((b, h) => Math.min(b, st.front - far(h.pos)), 99);
        st.front = Math.max(N(tw, 'to'), st.front - N(tw, 'spd') * (lead > N(tw, 'lead') ? N(tw, 'hurry') : lead < N(tw, 'mercy') ? N(tw, 'ease') : 1) * dt);
      }
      if (ctx.s) ctx.s.front = st.front;
      if ((st.next -= dt) <= 0){
        const every = N(tw, 'every'), ahead = N(tw, 'ahead'), h = hs[Math.floor(Math.random() * hs.length)];
        st.next = rand(every[0], every[1]) / Math.max(1, hs.length * 0.8);
        if (h){
          const d = far(h.pos), a = rand(ahead[0], ahead[1]);
          if (d - a > N(tw, 'to') + 2){ const u = a / d, side = rand(-1.8, 1.8); ev('blast', { x: h.pos.x + (foot.x - h.pos.x) * u - (foot.z - h.pos.z) / d * side, z: h.pos.z + (foot.z - h.pos.z) * u + (foot.x - h.pos.x) / d * side, r: N(tw, 'r'), fuse: N(tw, 'fuse'), dmg: N(tw, 'dmg'), foe: 60, col: L.spit }); }
        }
      }
      if ((st.foeT += dt) > 0.4){
        for (const e of [...enemies]) if (!e.dead && !e.converted && e.group.position.y < 1 && far(e.group.position) > st.front + 0.6) damageEnemy(e, N(tw, 'foeDps') * st.foeT, V3(0, 0, 1), 2, false, true);
        st.foeT = 0;
      }
    }
    if (!st.run) return;
    TW.k = Math.min(1, TW.k + dt * 0.8);
    setSea(foot, st.front, L);
    if ((st.boomT -= dt) <= 0){ st.boomT = rand(0.7, 1.4); distantBoom(rand(8, 24)); G.shake = Math.max(G.shake, 0.28); if (Math.random() < 0.4){ const a = Math.atan2(me.x - foot.x, me.z - foot.z) + rand(-0.9, 0.9), r = st.front + rand(2, 8); event('founder', V3(foot.x + Math.sin(a) * r, 0.5, foot.z + Math.cos(a) * r)); } }
    G.shake = Math.max(G.shake, 0.06);
    // what this screen's hero sees of its edge: spits off it, nearest them
    const d = far(me) || 1, ux = (me.x - foot.x) / d, uz = (me.z - foot.z) / d;
    going(tw.look === 'melt' ? 'sea' : 'molten', V3(foot.x + ux * st.front, 0.3, foot.z + uz * st.front), 1 - Math.max(0, st.front - d) / 16);
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 34){ const a = rand(-0.5, 0.5), c = Math.cos(a), s = Math.sin(a), r = st.front + rand(0, 4); burst(V3(foot.x + (ux * c - uz * s) * r, 0.3, foot.z + (uz * c + ux * s) * r), Math.random() < 0.3 ? L.hot : L.spit, 2, 3, 7, 0.8); }
    // in it
    if (d > st.front + 0.3 && me.y < 1.0 && player.hp > 0 && !player.downed && G.mode === 'play'){
      hurtMe(N(tw, 'dps') * dt, me.x + ux * 3, me.z + uz * 3, { silent: true });
      if (Math.random() < dt * 12) burst(V3(me.x, 0.3, me.z), L.spit, 2, 2, 5, 0.5);
      if (G.gt - st.toldT > 1.6){ st.toldT = G.gt; S.uiDeny && S.uiDeny(); floater(V3(me.x, me.y + 1.9, me.z), 'IT\'S ON YOU · RUN', '#ff9a5a'); }
    }
  },
  snap(){ const s = TW.s; return [s.run, Math.round(s.front * 10) / 10]; },
  sync(tw, w){ const s = TW.s; if (w[0]) s.run = 1; s.front = clamp(w[1], 0, 999); },
};
