// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO ON THE FIELD IS DRAWN AS THEIR CUTSCENE FIGURE: each body in a scene right now whose look names a `figure`
// (data/saber-cast.js, data/named-looks.js). enemies/mesh.js writes the list, game/foe-figure.js dresses whoever is on it.
export const FIGURED = new Map();   // the body's group → the figure's name in data/cast.js

export function wearFigure(g, name){
  g.addEventListener('added', () => FIGURED.set(g, name));
  g.addEventListener('removed', () => FIGURED.delete(g));
}
