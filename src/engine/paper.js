// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A CANVAS FOR A PICTURE THAT IS MADE WHILE YOU PLAY. An ordinary canvas is painted by the graphics card, and to become a picture in the
// scene it is first read back from there: on Windows 55 ms for 2048 x 2048 dots and 2 to 5 ms for a sign, during which nothing is shown.
// This one stays in main memory, from where the card takes it at once. (Behind the loading screen it makes no difference.)
export function paper(w, h = w){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  return cv.getContext('2d', { willReadFrequently: true });
}
