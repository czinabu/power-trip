/* What is seen from a side: a plain picture of numbered surfaces (looked at from far off), for counting what should not show. see(points, triangles, how many, number of each triangle, across, up, towards, middle, size of a pixel, w, h, out numbers, room) */
#include <stdint.h>
#include <math.h>
typedef float f; typedef int32_t i;
void see(const f *x, const i *t, i nt, const i *kind, const f *u, const f *v, const f *d, const f *o, f px, i w, i h, i *out, f *z){
  for (i k = 0; k < w * h; k++){ out[k] = -1; z[k] = -1e9f; }
  for (i k = 0; k < nt; k++){
    f p[3][3]; for (i c = 0; c < 3; c++){ const f *a = x + t[k * 3 + c] * 3, q[3] = { a[0] - o[0], a[1] - o[1], a[2] - o[2] }; p[c][0] = (q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / px + w * .5f; p[c][1] = h * .5f - (q[0] * v[0] + q[1] * v[1] + q[2] * v[2]) / px; p[c][2] = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; }
    const f A = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1]); if (A > -1e-6f) continue;      /* (only faces turned this way, as the game draws them) */
    i x0 = floorf(fminf(p[0][0], fminf(p[1][0], p[2][0]))), x1 = ceilf(fmaxf(p[0][0], fmaxf(p[1][0], p[2][0]))), y0 = floorf(fminf(p[0][1], fminf(p[1][1], p[2][1]))), y1 = ceilf(fmaxf(p[0][1], fmaxf(p[1][1], p[2][1]))); if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > w - 1) x1 = w - 1; if (y1 > h - 1) y1 = h - 1;
    for (i r = y0; r <= y1; r++) for (i c = x0; c <= x1; c++){
      const f X = c + .5f, Y = r + .5f, a = ((p[1][0] - X) * (p[2][1] - Y) - (p[2][0] - X) * (p[1][1] - Y)) / A, b = ((p[2][0] - X) * (p[0][1] - Y) - (p[0][0] - X) * (p[2][1] - Y)) / A, g = 1 - a - b; if (a < 0 || b < 0 || g < 0) continue;
      const f e = a * p[0][2] + b * p[1][2] + g * p[2][2]; if (e > z[r * w + c]){ z[r * w + c] = e; out[r * w + c] = kind[k]; }
    }
  }
}
