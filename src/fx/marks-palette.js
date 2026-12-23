// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE COLOURS THAT MEAN SOMETHING on screen: a foe, a friend, a blow to dodge, a blast to leave. Read MARKS when you draw (it
// changes with Settings · MARKER COLOURS, data/marker-colors.js); stylesheets have the same as --mk-foe, --mk-ally, --mk-dodge and
// --mk-area. The attack tells follow too (fx/tells.js TELLS is updated in place).
import { FOE_COLORS, ALLY_COLORS, DANGER_COLORS } from '../data/marker-colors.js';
import { TELLS } from './tells.js';
import { choiceRow } from '../ui/choice-row.js';

const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const put = (name, hex) => document.documentElement.style.setProperty('--mk-' + name, css(hex));
export const MARKS = { foe: FOE_COLORS.red, ally: ALLY_COLORS.green, foeCss: '', allyCss: '', dodgeCss: '', areaCss: '' };

choiceRow({ key: 'foeColor', save: 'sw_foecolor', choices: Object.keys(FOE_COLORS), dflt: 'red', id: 'foecol',
  apply: (v) => { MARKS.foe = FOE_COLORS[v]; MARKS.foeCss = css(MARKS.foe.hi); put('foe', MARKS.foe.hi);
    const c = MARKS.foe.hi; document.documentElement.style.setProperty('--xfoe', [c >> 16, (c >> 8) & 255, c & 255].join(',')); } });
choiceRow({ key: 'allyColor', save: 'sw_allycolor', choices: Object.keys(ALLY_COLORS), dflt: 'green', id: 'allycol',
  apply: (v) => { MARKS.ally = ALLY_COLORS[v]; MARKS.allyCss = css(MARKS.ally.hi); put('ally', MARKS.ally.hi); } });
choiceRow({ key: 'dangerColor', save: 'sw_dangercolor', choices: Object.keys(DANGER_COLORS), dflt: 'standard', id: 'dangercol',
  apply: (v) => {
    const D = DANGER_COLORS[v];
    TELLS.parry.accent = D.parry; TELLS.dodge.color = TELLS.dodge.accent = D.dodge; TELLS.area.color = TELLS.area.accent = D.area;
    MARKS.dodgeCss = css(D.dodge); MARKS.areaCss = css(D.area); put('dodge', D.dodge); put('area', D.area);
  } });
