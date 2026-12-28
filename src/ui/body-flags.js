// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT IS UP, SAID ON THE BODY. A few pieces of the screen make room for another one (the words said over a plate, the HUD
// behind a results card). CSS can ask that itself, body:has(#that.on), but then the browser re-checks the rule, and the look
// of every piece of the HUD, each time anything at all is added or changed under the body: over a millisecond of every frame
// of a fight. So the piece says so once, as it goes up or down: a class on the body, which costs nothing in between.
// (So: no :has() on body or #hud in styles/. Add a line here instead.)

const body = document.body;
/* `el` puts `flag` on the body while `up(el)`, looked at whenever its class or style changes */
export function mirror(el, flag, up = (e) => e.classList.contains('on')){
  if (!el) return;
  const look = () => { const v = !!up(el); if (body.classList.contains(flag) !== v) body.classList.toggle(flag, v); };
  new MutationObserver(look).observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  look();
}
const $ = (id) => document.getElementById(id), over = $('overlay');
const card = (c) => (el) => el.classList.contains(c) && el.style.display.includes('flex');
mirror($('lastblowp'), 'up-lastblow');
mirror($('netping'), 'up-netping');
mirror($('readcard'), 'up-readcard', (el) => el.classList.contains('open'));
mirror(over, 'up-dead', card('st-dead'));
mirror(over, 'up-paid', card('paid'));
// (#handp says it for itself when it is made: game/handwork.js)
