// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A page with touch and no mouse is a phone to the game, which opens on a card saying so (src/ui/first-card.js), over the menu.
// For a test or a screenshot that isn't about that card: call this before the page loads and it is put away as it comes up.
export const noPhoneCard = (page) => page.addInitScript(() => {
  setInterval(() => { const go = document.querySelector('#readcard.open .rc-phone .rc-go'); if (go) go.click(); }, 30);
});
