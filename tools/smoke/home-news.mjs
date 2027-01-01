// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOME TELLS THE STORY, its second half (home-story.mjs, which says what each part looks at): coming home, the questline sends you to the new faces; a hero with no
// story yet, a save from before any of this, and a story being played again.
//   npm run build && npm run smoke:home-news   (HEROES=jedi,mando,trooper,six)
process.env.ONLY ||= 'news,saves';
await import('./home-story.mjs');
