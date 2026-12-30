// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GET UP AGAIN (the Jedi's last stand before the Citadel, data/missions.js strike-exegol): part of the way into a hold they come in a
// crowd, he is beaten to his knees in the middle of them, and he gets up (game/rise.js) as somebody he wasn't: the Force he
// finds there stays with him (data/force-level.js RISEN). The hold's clock and its waves stand still while it plays, and whoever
// leads them comes after it. A retry past it starts from the crowd with the strength already his.
//   crowd: how far in they come (0..1) · group: who · from: the arc they come from · near, count: that many within so many m brings
//   him down · wait: ...or this long after they were sent · words: whose lines it has (data/rise.js RISE.said)
import { G, enemies, player } from '../../state.js';
import { TW, line } from './kit.js';
import { riseAt } from '../rise.js';
import { inHand } from '../in-hand.js';
import { playerPos } from '../../player/helpers.js';
import { showBanner } from '../../ui/banners.js';

let had = false;
export const forgetRise = () => { had = false; };   // (a fresh start of the mission: game/mission.js)
export default {
  begin(){ TW.s = { st: had ? 'done' : 'wait', t: 0, tries: 0 }; },
  update(tw, dt, ctx){
    if (ctx.guest || !ctx.o) return;
    const S = TW.s, [x, z] = ctx.o.at, p = playerPos();
    if (S.st === 'wait' && ctx.frac >= tw.crowd){
      S.st = 'crowd'; ctx.send(tw.group, tw.from || ctx.o.from); showBanner('ALL OF THEM, AT ONCE', line(tw), 2.6, { twist: 1, kicker: 'THEY SEE WHO IS HOLDING THIS HILL' });
    } else if (S.st === 'crowd' && G.mode === 'play' && !inHand() && player.hp > 0){
      S.t += dt;
      const round = enemies.filter(e => !e.dead && !e.converted && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) < tw.near).length;
      if (Math.hypot(p.x - x, p.z - z) < ctx.o.r + 3 && (round >= tw.count && S.t > 3 || S.t > tw.wait)){
        if (riseAt(x, z, tw.yaw, { said: tw.words, stay: true, done(){ S.st = 'done'; } })){ S.st = 'on'; had = true; }
        else { S.t = tw.wait - 2; if (++S.tries > 5) S.st = 'done'; }   // (something else has the screen: it asks again, and then it goes on without it)
      }
    } else if (S.st === 'on' && !inHand()) S.st = 'done';
  },
  // the clock goes no further than the crowd until he is up
  gate(){ return TW.s.st === 'crowd' || TW.s.st === 'on' ? { rate: 0, status: 'THEY ARE ALL AROUND YOU', warn: true } : null; },
  snap: () => [TW.s.st], sync(tw, w){ TW.s.st = w[0]; },
};
