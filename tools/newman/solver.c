/* CLOTH. Every garment is a net of points with the weight of the cloth between them. In each small step a point falls, meets the air, and is
   then put back where the threads allow it: threads hardly stretch, squares shear easily, a bend costs a little, and nothing goes into the body
   or into the layer underneath. (Extended position based dynamics with many small steps: Macklin and others, 2016 and 2019.)
   The caller says once a frame what is nearest to each point (`near`, `c`), as things stand when the frame begins; within the frame a place is only looked
   for again when the point has slid off it.
   Metres, kilograms, seconds. Everything lives in arrays the caller owns, so the same file runs in the lab (gcc) and in a browser (wasm32). */
#include <stdint.h>
#ifdef __wasm__
#define SQRT __builtin_sqrtf
#define ABS __builtin_fabsf
#define SQRT4 __builtin_wasm_sqrt_f32x4
#define MIN4 __builtin_wasm_min_f32x4
#define MAX4 __builtin_wasm_max_f32x4
#else
#include <math.h>
#define SQRT sqrtf
#define ABS fabsf
#define SQRT4 __builtin_ia32_sqrtps
#define MIN4 __builtin_ia32_minps
#define MAX4 __builtin_ia32_maxps
#endif
typedef float f; typedef int32_t i; typedef f v4 __attribute__((vector_size(16)));      /* (x, y, z and nothing) */
typedef i i4 __attribute__((vector_size(16)));
typedef struct {
  i n;  f *x, *p, *v, *w;                    /* points: where, where before, speed, one over the weight (0: held) */
  i ne; i *e; f *el, *ea;                    /* threads: two points, length (below 0: they may not come nearer than that, and are free beyond), give (0: none).
                                                They are worked four at a time: ne is a multiple of four, and no point is in two of the same four */
  i nb; i *b; f *bk, *ba;                    /* bends: three points in a row, their shares, give */
  f *h0, *h1, *leash;                        /* where his body would carry each point at the start and the end of the frame, and how far it may be from there (0: held there, below 0: anywhere) */
  i nq; f *q0, *q1, *m0, *m1, *qr;           /* his skin: points and which way it faces, at the start and the end of the frame; how thick what he wears there is */
  i *qa, *qn, *qe;                           /* the neighbours of each of them (from, list), and whether it lies on the edge of its patch */
  i nr; i *near; f *thick;                   /* patches a point can lie on (nr to a point): the nearest place on each as the frame begins (below 0: never), and how far off it stays */
  i nc; i *c; f *ct;                         /* layers: point, its nearest point on the other cloth as the frame begins, 1 over it or -1 under it (2, -2: only the point gives way, the other cloth leads); how far apart */
  i *va, *vn, *ta, *tn, *t;                  /* the cloth's own neighbours and triangles about each point (from, list), and the triangles, facing out */
  i ns; i *s; f self[4];                     /* cloth on itself: two points that may meet and which of its sides do (1: outside to outside, -1: inside to inside); how far apart they stay, how far aside they still count, the most one small step may move them, and from how far */
  f *m;                                      /* which way the cloth faces at each point (written here) */
  f *air;                                    /* how hard the air holds each point, squarely met: its share of the cloth's area over its weight, times the air's thickness (1/m) */
  f *room;                                   /* room to work in, on a multiple of 16 bytes: 18 n + 20 nq + nb + 5 n nr + nc + 2 ne numbers */
  f g[3], wind[3], drag, damp, mu, muc, relax, vmax;      /* g: the pull downwards, less what his hips push */
  f hip[3], by[3], turn[9];                  /* his hips: where they are, how far they go in the frame, and the share of their turn (one small step's) the cloth is carried round by.
                                                Speeds are as seen from his hips; how hard those push is in g (the game's moves are many times quicker than a man's, so the caller limits it) */
  f ground[2];                               /* the floor: whether there is one, and how high (for when he kneels or lies) */
  f wide;                                    /* above 0: a wide garment, which he swings his arms and legs about in. A point that has got into him comes out where it went in, never on his far side; and it is watched from as far off as he and it may draw nearer in a frame: (times this) */
  f fast[8];                                 /* the furthest any place of each patch goes in this frame, as seen from his hips (only for a wide garment) */
  i legs; f leg[60];                         /* (a wide garment) his legs, each as a line through five places (hip, knee, ankle, heel, tip of the boot): where those are as the frame begins and as it ends (30 numbers a leg). See LEGS */
  f kick[6];                                 /* and how cloth keeps out of their way: no thread comes nearer the line than so; about a leg that would come through all the same, the cloth goes along with it as far off as this, and part of it so much further (a share of that);
                                                which patch the first leg is; how fast (metres a second) the cloth slides off a leg that stands in it; how long (seconds) a leg holds on to cloth that it draws out */
} Cloth;
#define MIX(a, b, ...) __builtin_shufflevector(a, b, __VA_ARGS__)
static inline v4 at(const f *a){ return (v4){ a[0], a[1], a[2], 0 }; }
static inline void put(f *o, v4 a){ o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; }
static inline f dot(v4 a, v4 b){ const v4 m = a * b; return m[0] + m[1] + m[2]; }
static inline v4 cross(v4 a, v4 b){ const v4 c = a * MIX(b, b, 1, 2, 0, 3) - MIX(a, a, 1, 2, 0, 3) * b; return MIX(c, c, 1, 2, 0, 3); }
static inline f far2(v4 a, v4 b){ const v4 d = a - b; return dot(d, d); }
static inline v4 unit(v4 a){ return a * (1 / SQRT(dot(a, a) + 1e-20f)); }
/* from one place to whichever neighbour is nearer, until none is */
static inline i walk(v4 x, const v4 *Q, i b, const i *from, const i *list, i most, f *best){
  f d = far2(x, Q[b]); for (i go = 0; go < most; go++){ i to = b; for (i j = from[b]; j < from[b + 1]; j++){ const f e = far2(x, Q[list[j]]); if (e < d){ d = e; to = list[j]; } } if (to == b) break; b = to; } *best = d; return b;
}
/* the same for a point that has got into him: only to places that face much as the one it went in at (M) */
static inline i along(v4 x, const v4 *Q, i b, const i *from, const i *list, i most, f *best, const v4 *N, v4 M){
  f d = far2(x, Q[b]); for (i go = 0; go < most; go++){ i to = b; for (i j = from[b]; j < from[b + 1]; j++){ const i c = list[j]; const f e = far2(x, Q[c]); if (e < d && dot(N[c], M) > .45f){ d = e; to = c; } } if (to == b) break; b = to; } *best = d; return b;
}
/* where a point lies over a triangle: its shares of the three corners, the way the triangle faces; returns the least share (below 0: beside it) */
static inline f over(v4 x, v4 A, v4 B, v4 D, f *g, v4 *N){
  const v4 U = B - A, V = D - A, R = x - A, M = cross(U, V); const f m2 = dot(M, M); if (m2 < 1e-16f) return -9; const f q = 1 / m2; g[2] = dot(cross(U, R), M) * q; g[1] = dot(cross(R, V), M) * q; g[0] = 1 - g[1] - g[2]; *N = M * SQRT(q); const f m = g[0] < g[1] ? g[0] : g[1]; return m < g[2] ? m : g[2];
}
/* LEGS. A foot that kicks goes further in one small step than it is thick, and what few points of cloth it meets slide off to both sides of it while the threads between them give: either way it is through the cloth.
   So the lines his legs run along are watched as well. A thread stays on the side of a line where it was, and some way off it; and so does a piece of cloth at his heel and at the tip of his boot.
   Where a line goes through a piece all the same, the cloth about it is put back as it lay when last looked at, and goes along with the leg: so he takes the robe with him, as he would.
   Each point keeps as far off the line as the leg is thick there, on the side where it is: what his skin does for it only goes by the place it was last nearest to, and after a quick kick that may be a forearm's length off.
   And if a leg stands in the cloth in spite of all that, or has caught it, the cloth slides off it (off). */
#define LINES 4
static i *legroom; static const f *worn;      /* room for lists, on a multiple of 16 bytes: 11 n numbers; and the cloth's points as it is worn when he stands (z up: how far each is from the hem). The caller says which, before every step */
#define ALL4(a) MIX(a, a, 0, 0, 0, 0)
#define ROWS 8
#define WAYS 16
typedef struct { v4 ax, ay, az, dx, dy, dz, one, a[LINES], d[LINES], e[LINES], o[LINES]; } Leg;      /* a leg's four stretches: where each begins and where it goes; all four at once; and two ways square to each: his left (as the leg turns), and round from there */
typedef struct { f far[LINES][ROWS + 1][WAYS + 1], cap[LINES][2]; } Limb;      /* how thick a leg is: from its line to his skin and what he wears on it, by how far along each stretch and which way round; and past either end */
static Limb limb[2]; static f lefts[2][2][3][3];      /* (his left at each thigh, shin and foot, as the frame begins and as it ends. The caller says both) */
typedef struct { v4 x, way; f at, z; i out, t; } Hit;      /* where a leg goes through the cloth: the place, which way the leg goes there (or the cloth is to go), how far down the leg, how far above the hem, from the inside to the outside (or back in), which piece */
typedef struct { v4 *X, *P, *O; const f *W; f *gap[2], near, again, hem; i *line[2], *list, *close, *loose, many, shut, loosened, in[2]; } Stride;      /* what the small steps of one frame hand on: points and where they were when last looked at (O); how far each is from either leg, and from which stretch of it; the points a leg may come upon, those near it now, those his skin lets go */
static void leg(const Cloth *C, i l, f t, Leg *G){
  v4 x[LINES + 1]; for (i j = 0; j <= LINES; j++){ const f *q = C->leg + l * 30 + j * 3; x[j] = at(q) + (at(q + 15) - at(q)) * t; } for (i j = 0; j < LINES; j++){ G->a[j] = x[j]; G->d[j] = x[j + 1] - x[j]; }
  for (i j = 0; j < LINES; j++){ const i w = j < 2 ? j : 2; const v4 a = at(lefts[l][0][w]), s = a + (at(lefts[l][1][w]) - a) * t, d = unit(G->d[j]); G->e[j] = unit(s - d * dot(s, d)); G->o[j] = cross(d, G->e[j]); }
  const v4 *a = G->a, *d = G->d; const v4 a0 = MIX(a[0], a[1], 0, 4, 1, 5), a1 = MIX(a[2], a[3], 0, 4, 1, 5), a2 = MIX(a[0], a[1], 2, 6, 3, 7), a3 = MIX(a[2], a[3], 2, 6, 3, 7), d0 = MIX(d[0], d[1], 0, 4, 1, 5), d1 = MIX(d[2], d[3], 0, 4, 1, 5), d2 = MIX(d[0], d[1], 2, 6, 3, 7), d3 = MIX(d[2], d[3], 2, 6, 3, 7);
  G->ax = MIX(a0, a1, 0, 1, 4, 5); G->ay = MIX(a0, a1, 2, 3, 6, 7); G->az = MIX(a2, a3, 0, 1, 4, 5); G->dx = MIX(d0, d1, 0, 1, 4, 5); G->dy = MIX(d0, d1, 2, 3, 6, 7); G->dz = MIX(d2, d3, 0, 1, 4, 5); G->one = 1 / (G->dx * G->dx + G->dy * G->dy + G->dz * G->dz + 1e-12f);
}
/* how far a point is from each stretch (squared), and how far along (t) */
static inline v4 gaps(v4 p, const Leg *G, v4 *t){
  const v4 x = MIX(p, p, 0, 0, 0, 0) - G->ax, y = MIX(p, p, 1, 1, 1, 1) - G->ay, z = MIX(p, p, 2, 2, 2, 2) - G->az, u = MIN4(MAX4((x * G->dx + y * G->dy + z * G->dz) * G->one, (v4){ 0, 0, 0, 0 }), (v4){ 1, 1, 1, 1 }), a = x - G->dx * u, b = y - G->dy * u, c = z - G->dz * u; *t = u; return a * a + b * b + c * c;
}
/* which way round a leg something lies: a quarter turn is a quarter of WAYS */
static inline f round_(v4 D, const Leg *G, i w){ const f a = dot(D, G->e[w]), b = dot(D, G->o[w]), s = b / (ABS(a) + ABS(b) + 1e-9f); return (a >= 0 ? (b >= 0 ? s : 4 + s) : 2 - s) * (WAYS / 4); }
/* how thick a leg is that way: at a stretch of it (w), so far along (u), towards D, which is g long */
static f stout(const Limb *B, const Leg *G, i w, f u, v4 D, f g){
  const f r = u * ROWS, p = round_(D, G, w); i j = (i)r, q = (i)p; if (j > ROWS - 1) j = ROWS - 1; if (q > WAYS - 1) q = WAYS - 1; const f x = r - j, y = p - q, *a = B->far[w][j] + q, *b = B->far[w][j + 1] + q, R = (a[0] * (1 - y) + a[1] * y) * (1 - x) + (b[0] * (1 - y) + b[1] * y) * x;
  if (u > 0 && u < 1) return R; const f c = B->cap[w][u >= 1], n = dot(D, unit(G->d[w])) / g; return R * c / SQRT(n * n * R * R + (1 - n * n) * c * c + 1e-12f);
}
static inline i least(v4 d){ i w = 0; for (i j = 1; j < LINES; j++) if (d[j] < d[w]) w = j; return w; }
/* from a stretch of leg (a, d) to the thread from p to p + e, where they are nearest; s: how far along the thread that is */
static inline v4 across(v4 p, v4 e, v4 a, v4 d, f *s_){
  const v4 r = p - a; const f A = dot(e, e) + 1e-12f, B = dot(d, d) + 1e-12f, c = dot(e, d), g = dot(e, r), h = dot(d, r), z = A * B - c * c; f s = z > 1e-10f ? (c * h - g * B) / z : 0; s = s < 0 ? 0 : s > 1 ? 1 : s; f t = (c * s + h) / B; if (t < 0){ t = 0; s = -g / A; } else if (t > 1){ t = 1; s = (c - g) / A; } s = s < 0 ? 0 : s > 1 ? 1 : s; *s_ = s; return r + e * s - d * t;
}
/* where a leg goes through the cloth: the pieces that begin at these points, from the hip down (as many as H holds; without H only whether) */
static i stands(const Cloth *C, const v4 *X, const Leg *L, const i *list, i k, Hit *H, i most){
  i m = 0; for (i j = 0; j < k; j++) for (i e = C->ta[list[j]]; e < C->ta[list[j] + 1]; e++){
    const i *q = C->t + C->tn[e] * 3; if (q[0] != list[j]) continue; const v4 A = X[q[0]], U = X[q[1]] - A, V = X[q[2]] - A, N = cross(U, V), nx = MIX(N, N, 0, 0, 0, 0), ny = MIX(N, N, 1, 1, 1, 1), nz = MIX(N, N, 2, 2, 2, 2);
    const v4 h0 = L->ax * nx + L->ay * ny + L->az * nz - dot(A, N), h1 = h0 + L->dx * nx + L->dy * ny + L->dz * nz; const i4 on = h0 * h1 < 0; if (!(on[0] | on[1] | on[2] | on[3])) continue; const f one = 1 / dot(N, N);
    for (i o = 0; o < LINES; o++){
      if (!on[o]) continue; const f t = h0[o] / (h0[o] - h1[o]); const v4 x = L->a[o] + L->d[o] * t, R = x - A; const f v = dot(cross(U, R), N) * one, u = dot(cross(R, V), N) * one; if (!(u >= 0 && v >= 0 && u + v <= 1)) continue;
      if (!H) return 1; const Hit h = { x, unit(L->d[o]), o + t, 0, h1[o] > 0, C->tn[e] }; i a = m < most ? m++ : most - 1; while (a > 0 && H[a - 1].at > h.at){ H[a] = H[a - 1]; a--; } H[a] = h;
    }
  }
  return m;
}
/* whether a thread is drawn out: 1 for twice as long as it is, 3 for four times */
static inline i drawn(const v4 *X, i p, i q){ const f l = far2(X[p], X[q]), r = far2(at(worn + p * 3), at(worn + q * 3)); return l > 4 * r ? l > 16 * r ? 3 : 1 : 0; }
/* each on its side: threads of a leg's line, pieces of the heel and of the tip of the boot. L: the leg when last looked at, E: now */
static i aside_(const Cloth *C, Stride *S, i l, const Leg *L, const Leg *E){
  v4 *X = S->X, *P = S->P; const v4 *O = S->O; const f *W = S->W, *gap = S->gap[l], near = S->near, slack = .002f; i tight = 0;
  for (i j = 0; j < S->shut; j++){
    const i p = S->close[j]; const f gp = gap[p]; if (gp > near + .05f) continue;
    for (i e = C->va[p]; e < C->va[p + 1]; e++){
      const i q = C->vn[e]; const f gq = gap[q]; if (gq < gp || (gq == gp && q < p)) continue; const v4 e0 = O[q] - O[p]; const f far = gp + gq - 2 * near; if (far > 0 && far * far > dot(e0, e0)) continue;
      const i wp = S->line[l][p], wq = S->line[l][q]; f x; v4 D = across(O[p], e0, L->a[wp], L->d[wp], &x); f d2 = dot(D, D); i w = wp; if (wq != wp && wq >= 0){ const v4 F = across(O[p], e0, L->a[wq], L->d[wq], &x); const f f2 = dot(F, F); if (f2 < d2){ d2 = f2; D = F; w = wq; } } if (d2 > near * near) continue;
      const f was = SQRT(d2); const v4 N = D / (was + 1e-9f), G = across(X[p], X[q] - X[p], E->a[w], E->d[w], &x); const f to = was + slack < near ? was + slack : near, pen = to - dot(G, N); if (pen <= 0) continue; tight += drawn(X, p, q);
      const f one = pen / ((1 - x) * (1 - x) + x * x), old = pen < slack ? 1 : slack / pen, late = old > S->again ? old : S->again; const v4 A = N * (one * (1 - x)), B = N * (one * x); X[p] += A; P[p] += A * late; if (W[q] > 0){ X[q] += B; P[q] += B * late; }      /* (late: what lay too deep before, and what the steps between made up, gives no speed) */
    }
  }
  for (i a = 2; a < LINES; a++){ const v4 H0 = L->a[a] + L->d[a], H1 = E->a[a] + E->d[a]; for (i j = 0; j < S->shut; j++){
    const i p = S->close[j]; if (far2(X[p], H1) > (near + .07f) * (near + .07f)) continue;
    for (i e = C->ta[p]; e < C->ta[p + 1]; e++){
      const i *q = C->t + C->tn[e] * 3; if (q[0] != p) continue; f z[3], y[3]; v4 N, M; if (over(H1, X[q[0]], X[q[1]], X[q[2]], z, &N) < 0 || over(H0, O[q[0]], O[q[1]], O[q[2]], y, &M) < -8) continue;
      const f was = dot(H0 - O[p], M), sg = was < 0 ? -1 : 1, to = was * sg + slack < near ? was * sg + slack : near, pen = to - dot(H1 - X[p], N) * sg; if (pen <= 0 || pen > .15f) continue; for (i c = 0; c < 3; c++){ const i g = q[c], h = q[(c + 1) % 3]; tight += 3 * drawn(X, g, h); }
      const f one = pen / (z[0] * z[0] + z[1] * z[1] + z[2] * z[2]), old = pen < slack ? 1 : slack / pen, late = old > S->again ? old : S->again; for (i c = 0; c < 3; c++) if (W[q[c]] > 0){ const v4 A = N * (-sg * one * z[c]); X[q[c]] += A; P[q[c]] += A * late; }
    } } }
  return tight;
}
/* off a leg that stands in it. Where the leg goes through a fold and out again, those two places meet. Else the cloth goes the shorter way: up, until the hem is past the leg, or along the leg and off the tip of the boot. His skin does not hold it meanwhile */
static void off_(const Cloth *C, Stride *S, i l, const Leg *E, f go){
  v4 *X = S->X, *P = S->P; f len[LINES + 1] = { 0 }; for (i a = 0; a < LINES; a++) len[a + 1] = len[a] + SQRT(dot(E->d[a], E->d[a])); const f r = C->kick[1]; if (go > r * .5f) go = r * .5f;
  for (i again = 0; again < 6; again++){
    Hit H[8]; const i m = stands(C, X, E, S->list, S->many, H, 8); if (!(S->in[l] = m > 0)) break; i done = 0;
    for (i j = 0; j < m; j++){ const i a = (i)H[j].at < LINES ? (i)H[j].at : LINES - 1; H[j].at = len[a] + (len[a + 1] - len[a]) * (H[j].at - a); }
    for (;;){ i b = -1, c = -1; f d = .15f; for (i j = 0; j < m; j++){ if (done >> j & 1) continue; i k = j + 1; while (k < m && (done >> k & 1)) k++; if (k < m && H[j].out != H[k].out && H[k].at - H[j].at < d){ d = H[k].at - H[j].at; b = j; c = k; } } if (b < 0) break; H[c].way = -H[c].way; done |= 1 << b | 1 << c; }
    for (i j = 0; j < m; j++){
      if (!(done >> j & 1)){ const i *q = C->t + H[j].t * 3; const f z = worn[q[0] * 3 + 2], a = worn[q[1] * 3 + 2] - z, b = worn[q[2] * 3 + 2] - z; if (z - S->hem < len[LINES] - H[j].at){ const v4 U = X[q[1]] - X[q[0]], V = X[q[2]] - X[q[0]]; const f uu = dot(U, U), uv = dot(U, V), vv = dot(V, V); H[j].way = unit(U * (a * vv - b * uv) + V * (b * uu - a * uv)); } }
      for (i k = 0; k < S->many; k++){ const i p = S->list[k]; const f d2 = far2(X[p], H[j].x); if (d2 >= 4 * r * r) continue; f w = 2 - SQRT(d2) / r; w = w > 1 ? 1 : w; w = w * w * (3 - 2 * w); const v4 A = H[j].way * (go * w); X[p] += A; P[p] += A; S->loose[p] = 1; S->loosened = 1; }
    }
  }
}
/* The robe caught on a foot: how long a leg has been holding threads that are drawn out (seconds), and how many it held when last looked at. A real robe would bring him down. Here the leg lets go of it after so long: none of these rules hold for it then, nor does his skin there,
   for as long as that takes (below 0; went: the cloth is on its way through) */
static f caught[2]; static i went[2], held[2];
static void legs(const Cloth *C, Stride *S, f from, f to, f go){
  Leg L[2], E[2]; v4 u; for (i l = 0; l < 2; l++){ leg(C, l, from, L + l); leg(C, l, to, E + l); } if (S->loosened){ for (i k = 0; k < C->n; k++) S->loose[k] = 0; S->loosened = 0; }
  v4 *X = S->X, *P = S->P, *O = S->O; const i was[2] = { S->in[0] || caught[0] < 0, S->in[1] || caught[1] < 0 }; f all[2] = { 0, 0 }; const f more = C->kick[2], took = go / C->kick[4];
  for (i l = 0; l < 2; l++) if (was[l]){
    off_(C, S, l, E + l, go); if (!(caught[l] < 0)) continue; for (i j = 0; j < S->many; j++) if (S->gap[l][S->list[j]] < .13f) S->loose[S->list[j]] = S->loosened = 1;
    if (S->in[l]) went[l] = 1; caught[l] += took; if (caught[l] >= 0 || (went[l] && !S->in[l])) caught[l] = went[l] = 0; }
  for (i go_ = 0; go_ < 3; go_++){
    i any = 0; for (i l = 0; l < 2; l++){ if (was[l]) continue; const f *gap = S->gap[l]; S->shut = 0; for (i j = 0; j < S->many; j++) if (gap[S->list[j]] < S->near + (go_ ? .12f : .06f)) S->close[S->shut++] = S->list[j];
      const i tight = aside_(C, S, l, L + l, E + l); if (!go_){ caught[l] += tight + held[l] > 1 ? took : -2 * took; if (caught[l] < 0) caught[l] = 0; if (caught[l] > C->kick[5]){ caught[l] = -.08f; went[l] = 0; } }
      if (stands(C, X, E + l, S->close, S->shut, 0, 0)){ any = 1; all[l] = all[l] > 0 ? all[l] * 1.7f : C->kick[1]; } }      /* (a wider stretch of it each time, until that is enough) */
    if (!any) break;
    for (i j = 0; j < S->many; j++){
      const i p = S->list[j]; f most_ = 0, sum = 0; v4 T = { 0, 0, 0, 0 };
      for (i l = 0; l < 2; l++){ const f g = S->gap[l][p], r = all[l]; if (r == 0 || g >= r * (1 + more)) continue; f w = g <= r ? 1 : (r * (1 + more) - g) / (r * more); w = w * w * (3 - 2 * w); const v4 d2 = gaps(O[p], L + l, &u), c = w / (d2 * d2 + 1e-9f); for (i a = 0; a < LINES; a++) T += (E[l].a[a] - L[l].a[a] + (E[l].d[a] - L[l].d[a]) * u[a]) * c[a]; sum += c[0] + c[1] + c[2] + c[3]; if (w > most_) most_ = w; }      /* (each stretch of both legs has its say, the nearest by far the most) */
      if (most_ > 0){ const v4 A = (O[p] + T / sum - X[p]) * most_; X[p] += A; P[p] += A * S->again; }
    }
    if (go_ == 2) for (i l = 0; l < 2; l++) if (!was[l]) S->in[l] = stands(C, X, E + l, S->list, S->many, 0, 0);
  }
  /* and no point lies in a leg: it comes out on the side of the line where it is */
  i shut[2]; for (i l = 0; l < 2; l++){ shut[l] = dot(E[l].d[0], E[l].d[1]) < 0; held[l] = 0; }
  for (i j = 0; j < S->many; j++){
    const i p = S->list[j]; const v4 x = X[p]; for (i l = 0; l < 2; l++){
      const v4 d = gaps(x, E + l, &u); const i w = least(d); f g = SQRT(d[w]); S->line[l][p] = w;
      if (g < .13f && g > 1e-4f && !S->in[l] && !(caught[l] < 0) && !(w == 0 && u[0] < .3f) && !(shut[l] && w < 2 && d[1 - w] < .0064f)){      /* (not at the hip, nor where thigh and calf meet) */
        const v4 D = x - E[l].a[w] - E[l].d[w] * u[w]; f pen = stout(limb + l, E + l, w, u[w], D, g) + .004f - g; if (pen > 0){ if (pen > .015f) pen = .015f; f in = S->gap[l][p] - g; in = in < 0 ? 0 : in > pen ? pen : in; const v4 N = D / g; X[p] += N * pen; P[p] += N * (pen - in * (1 - S->again)); g += pen; for (i e = C->va[p]; e < C->va[p + 1]; e++){ const i q = C->vn[e]; held[l] += drawn(X, p, q); } } }
      S->gap[l][p] = g; }
    O[p] = X[p];
  }
}
/* the points his legs may come upon in this frame, and how things stand */
static void begin_(const Cloth *C, Stride *S, v4 *X, v4 *P, const v4 *V, const f *W, f dt, i subs, f *quick){
  const i n = C->n, reg = (i)C->kick[3]; S->X = X; S->P = P; S->W = W; S->O = (v4 *)legroom; S->gap[0] = (f *)(S->O + n); S->gap[1] = S->gap[0] + n; S->line[0] = (i *)(S->gap[1] + n); S->line[1] = S->line[0] + n; S->list = S->line[1] + n; S->close = S->list + n; S->loose = S->close + n; S->many = S->loosened = 0; S->hem = 9;
  Leg L[2], E[2]; const v4 by = at(C->by); v4 u; f go = 0; for (i l = 0; l < 2; l++){ leg(C, l, 0, L + l); leg(C, l, 1, E + l); for (i j = 0; j <= LINES; j++){ const f *q = C->leg + l * 30 + j * 3, d = far2(at(q + 15) - by, at(q)); if (d > go) go = d; } } go = SQRT(go); *quick = go / subs;
  for (i k = 0; k < n; k++){
    S->gap[0][k] = S->gap[1][k] = 9; S->line[0][k] = S->line[1][k] = -1; S->loose[k] = 0; const i *b = C->near + k * C->nr + reg; if ((b[0] < 0 && b[1] < 0) || W[k] == 0){ S->O[k] = X[k]; continue; } S->O[k] = X[k];
    const v4 d = gaps(X[k], L, &u), e = gaps(X[k], L + 1, &u); const i v = least(d), w = least(e); const f far = C->kick[1] * (1 + C->kick[2]) + go + SQRT(dot(V[k], V[k])) * dt; if ((d[v] < e[w] ? d[v] : e[w]) >= far * far) continue;
    S->list[S->many++] = k; S->gap[0][k] = SQRT(d[v]); S->gap[1][k] = SQRT(e[w]); S->line[0][k] = v; S->line[1][k] = w; if (worn[k * 3 + 2] < S->hem) S->hem = worn[k * 3 + 2];
  }
  for (i l = 0; l < 2; l++){ S->in[l] = stands(C, X, L + l, S->list, S->many, 0, 0); }
}
/* A MOMENT'S LAST WORD. Threads are put right before everything else, and then his skin, the other cloth, his legs and how far a point may be from him pull some of them long again: in a fight one in ten of those that hang free was
   a seventh longer than it was woven, and the clothes looked like rubber. So they are gone over once more after that (TAUT times, there and back), and what lay on his skin in this small step is put back onto it.
   And cloth rubs in itself when it bends, or a robe trembles like jelly after every step: RUB is how quickly (a second) a point takes on the speed of those about it, RUBS times over so that it reaches further */
#define TAUT 2
#define RUB 12
#define RUBS 3
#define LAIN 40000
static i lay[LAIN];
static v4 spin;      /* how he turns (radians a second, about the axis it points along), less what the cloth is carried round by. The caller says it before every step: cloth is slowed (damp) against him as he turns, not against a man who stands, or a robe is left behind in a turn and whips round after it */
/* every thread as long as it was woven. back: from the last to the first */
static void threads(const Cloth *C, v4 *X, const v4 *ga, const v4 *gb, i back){
  for (i j_ = 0; j_ < C->ne; j_ += 4){ const i k = back ? C->ne - 4 - j_ : j_;
    const i *e = C->e + k * 2; v4 *A = X + e[0], *B = X + e[1], *D = X + e[2], *E = X + e[3], *G = X + e[4], *H = X + e[5], *J = X + e[6], *K = X + e[7]; const v4 d0 = *B - *A, d1 = *E - *D, d2 = *H - *G, d3 = *K - *J;
    const v4 t0 = MIX(d0, d1, 0, 4, 1, 5), t1 = MIX(d2, d3, 0, 4, 1, 5), t2 = MIX(d0, d1, 2, 6, 3, 7), t3 = MIX(d2, d3, 2, 6, 3, 7), x = MIX(t0, t1, 0, 1, 4, 5), y = MIX(t0, t1, 2, 3, 6, 7), z = MIX(t2, t3, 0, 1, 4, 5);
    const v4 L = *(const v4 *)(C->el + k), l = SQRT4(x * x + y * y + z * z + 1e-18f); const i4 strut = L < 0; const v4 far = (v4)((i4)L & 0x7fffffff); v4 q = 1 - far / l; q = (v4)((i4)q & ~(strut & (q > 0))); const v4 a = q * ga[k >> 2], b = q * gb[k >> 2];
    *A += d0 * MIX(a, a, 0, 0, 0, 0); *B -= d0 * MIX(b, b, 0, 0, 0, 0); *D += d1 * MIX(a, a, 1, 1, 1, 1); *E -= d1 * MIX(b, b, 1, 1, 1, 1); *G += d2 * MIX(a, a, 2, 2, 2, 2); *H -= d2 * MIX(b, b, 2, 2, 2, 2); *J += d3 * MIX(a, a, 3, 3, 3, 3); *K -= d3 * MIX(b, b, 3, 3, 3, 3);
  }
}
void step(Cloth *C, f dt, i subs){
  const i n = C->n, nq = C->nq, nr = C->nr, nt = C->ta[n] / 3, every = subs > 3 ? subs / 2 : 1; const f h = dt / subs, ih = 1 / h, ih2 = ih * ih, keep = 1 / (1 + C->damp * h), vm = C->vmax * C->vmax;
  v4 *X = (v4 *)C->room, *P = X + n, *V = P + n, *M = V + n, *q0 = M + n, *qd = q0 + nq, *m0 = qd + nq, *md = m0 + nq, *Q = md + nq; f *W = (f *)(Q + nq), *bd = W + n, *th = bd + C->nb, *aside = th + n * nr; i *slot = (i *)(aside + n * nr), *who = slot + n * nr, *on = who + n * nr, *lies = on + n * nr, *tied = lies + C->nc, touch = 0, ties = 0; v4 *ga = (v4 *)(((intptr_t)(tied + n) + 15) & ~(intptr_t)15), *gb = ga + C->ne / 4;
  const v4 hip = at(C->hip), by = at(C->by), sh = by / (f)subs, g = at(C->g) * h, wind = at(C->wind), R0 = { C->turn[0], C->turn[3], C->turn[6], 0 }, R1 = { C->turn[1], C->turn[4], C->turn[7], 0 }, R2 = { C->turn[2], C->turn[5], C->turn[8], 0 };
  for (i k = 0; k < n; k++){ X[k] = at(C->x + k * 3); V[k] = at(C->v + k * 3); W[k] = C->leash && C->leash[k] == 0 ? 0 : C->w[k]; if (C->leash && C->leash[k] > 0 && W[k] > 0) tied[ties++] = k; }
  for (i b = 0; b < nq; b++){ q0[b] = at(C->q0 + b * 3); qd[b] = at(C->q1 + b * 3) - q0[b]; m0[b] = at(C->m0 + b * 3); md[b] = at(C->m1 + b * 3) - m0[b]; }
  for (i k = 0; k < C->nb; k++){ const i *q = C->b + k * 3; const f *K = C->bk + k * 3; bd[k] = -1 / (W[q[0]] * K[0] * K[0] + W[q[1]] * K[1] * K[1] + W[q[2]] * K[2] * K[2] + C->ba[k] * ih2); }
  for (i k = 0; k < C->ne; k++){ const f a = W[C->e[k * 2]], b = W[C->e[k * 2 + 1]], q = a + b > 0 ? 1 / (a + b + C->ea[k] * ih2) : 0; ((f *)ga)[k] = a * q; ((f *)gb)[k] = b * q; }      /* (how much of what is missing each end makes good) */
  /* what each point may touch in this frame: the places on his skin it is close to now, or will be if it goes on as it does; and which layers are near each other */
  for (i k = 0; k < n; k++){
    if (W[k] == 0) continue; const v4 E = X[k] + by + V[k] * dt;
    for (i r = 0; r < nr; r++){
      i b = C->near[k * nr + r]; if (b < 0) continue; const f best = far2(X[k], q0[b]), t = C->thick[k * nr + r], z = t + C->qr[b] + .015f, d = dot(X[k] - q0[b], m0[b]), a = best - d * d;
      if (C->wide > 0){ const f l = z + C->wide * (C->fast[r] + SQRT(dot(V[k], V[k])) * dt); if (best > l * l && d > 0) continue; }
      else if (best > .05f || (d > z && dot(E - q0[b] - qd[b], m0[b] + md[b]) > z) || (C->qe[b] && a > 4e-4f)) continue;      /* (well off his skin, or past the edge of the patch) */
      slot[touch] = k * nr + r; who[touch] = k; on[touch] = b; aside[touch] = a; th[touch++] = t;
    }
  }
  for (i k = 0; k < C->nc; k++){ const i *c = C->c + k * 3; const f best = far2(X[c[0]], X[c[1]]); const v4 N = unit(at(C->m + c[1] * 3)); const f d = dot(X[c[0]] - X[c[1]], N); lies[k] = best > .0081f || best - d * d > .0009f ? -2 : -1; }
  Stride S; f quick = 0, seen = 0; if (C->legs) begin_(C, &S, X, P, V, W, dt, subs, &quick); const i each = quick < .004f ? 4 : quick < .012f ? 2 : 1; S.near = C->kick[0] + (quick < .08f ? quick : .08f);      /* (his legs are looked at after every small step, or less often while they are slow) */
  for (i s = 0; s < subs; s++){
    const f t = (f)(s + 1) / subs, tp = (f)s / subs; const v4 hp = hip + by * tp;
    if (s % every == 0){      /* which way the cloth faces at each point: its triangles taken together */
      for (i k = 0; k < n; k++) M[k] = (v4){ 0, 0, 0, 0 };
      for (i k = 0; k < nt; k++){ const i *q = C->t + k * 3; const v4 A = X[q[0]], m = cross(X[q[1]] - A, X[q[2]] - A); M[q[0]] += m; M[q[1]] += m; M[q[2]] += m; }
      for (i k = 0; k < n; k++) M[k] = unit(M[k]);
    }
    /* fall, and the air: it pushes on cloth by how squarely it meets it */
    for (i k = 0; k < n; k++){
      if (W[k] == 0){ P[k] = X[k]; const v4 a = at(C->h0 + k * 3); X[k] = a + (at(C->h1 + k * 3) - a) * t; continue; }
      const v4 o = X[k] - hp, u = V[k]; const v4 p = hp + R0 * o[0] + R1 * o[1] + R2 * o[2] + sh, go = (p - X[k]) * ih;      /* (carried along with his hips) */
      v4 v = (R0 * u[0] + R1 * u[1] + R2 * u[2]) * keep + cross(spin, o) * (1 - keep) + g; { const f q = dot(v + go - wind, M[k]); f a = C->drag * h * ABS(q) * C->air[k]; a = a / (1 + a); v -= M[k] * (q * a); }
      const f s2 = dot(v, v); if (s2 > vm) v *= C->vmax / SQRT(s2); P[k] = p; V[k] = v; X[k] = p + v * h;
    }
    /* threads */
    threads(C, X, ga, gb, 0);
    /* bends: three points in a row would lie in one line */
    for (i k = 0; k < C->nb; k++){ const i *q = C->b + k * 3; const f *K = C->bk + k * 3; const v4 c = (X[q[0]] * K[0] + X[q[1]] * K[1] + X[q[2]] * K[2]) * bd[k]; X[q[0]] += c * (W[q[0]] * K[0]); X[q[1]] += c * (W[q[1]] * K[1]); X[q[2]] += c * (W[q[2]] * K[2]); }
    /* the cloth on itself: a sleeve against the chest, one side of a fold against the other */
    for (i k = 0; k < C->ns; k++){
      const i a = C->s[k * 3], b = C->s[k * 3 + 1]; const v4 D = X[a] - X[b]; const f l2 = dot(D, D); if (l2 > C->self[3] * C->self[3] || dot(M[a], M[b]) > -.1f) continue;
      const v4 N = unit((M[b] - M[a]) * (f)C->s[k * 3 + 2]); const f d = dot(D, N); if (d >= C->self[0] || l2 - d * d > C->self[1] * C->self[1]) continue;
      const f wa = W[a], wb = W[b], w = wa + wb; if (w == 0) continue; f q = C->self[0] - d; if (q > C->self[2]) q = C->self[2]; const f sn = dot((X[a] - P[a]) - (X[b] - P[b]), N), in = sn < 0 ? -sn : 0, old = q > in ? q - in : 0;
      X[a] += N * (q * wa / w); X[b] -= N * (q * wb / w); P[a] += N * (old * wa / w); P[b] -= N * (old * wb / w);
    }
    /* one layer on another: the point against the triangle it lies over, both give way by their weight */
    for (i k = 0; k < C->nc; k++){
      if (lies[k] == -2) continue; i *c = C->c + k * 3; const i a = c[0], how = c[2], alone = how > 1 || how < -1; const f sg = how > 0 ? 1 : -1; f u[3] = { 0, 0, 0 }; v4 N = { 0, 0, 0, 0 }; i l = lies[k];
      if (l >= 0){ const i *q = C->t + l * 3; if (over(X[a], X[q[0]], X[q[1]], X[q[2]], u, &N) < -.02f) l = -1; }
      if (l < 0){      /* (it has slid off, or was not looked for yet) */
        f best; const i b = c[1] = walk(X[a], X, c[1], C->va, C->vn, 24, &best); lies[k] = -1; if (best > .0036f) continue; f mb = -.02f, z[3]; v4 m;
        for (i j = C->ta[b]; j < C->ta[b + 1]; j++){ const i *q = C->t + C->tn[j] * 3; const f e = over(X[a], X[q[0]], X[q[1]], X[q[2]], z, &m); if (e > mb){ mb = e; l = C->tn[j]; N = m; u[0] = z[0]; u[1] = z[1]; u[2] = z[2]; } } if (l < 0) continue; lies[k] = l;
      }
      if (alone && dot(M[a], N) < .2f) continue;      /* (turned over or crumpled: nothing to go by) */
      const i *T = C->t + l * 3; const v4 A = X[T[0]], B = X[T[1]], D = X[T[2]]; const f d = dot(X[a] - (A * u[0] + B * u[1] + D * u[2]), N) * sg, z = C->ct[k]; if (d >= z || d < -.05f) continue;
      const f wp = W[a], wa = alone ? 0 : W[T[0]] * u[0], wb = alone ? 0 : W[T[1]] * u[1], wd = alone ? 0 : W[T[2]] * u[2], w = wp + wa * u[0] + wb * u[1] + wd * u[2]; if (w == 0) continue;
      const f q = (z - d) / w; v4 F = N * (sg * q), S = (X[a] - P[a]) - ((A - P[T[0]]) * u[0] + (B - P[T[1]]) * u[1] + (D - P[T[2]]) * u[2]);
      const f sn = dot(S, N), in = sn * sg < 0 ? -sn * sg : 0, old = z - d > in ? (z - d - in) / (z - d) : 0;      /* (what lay too deep before this step comes out without gaining speed) */
      const v4 G = F * old; P[a] += G * wp; S -= N * sn; const f sl = SQRT(dot(S, S)), lim = C->muc * (z - d); if (sl > 1e-9f) F -= S * ((sl < lim ? 1 : lim / sl) / w);      /* they rub on each other */
      X[a] += F * wp; if (!alone){ P[T[0]] -= G * wa; P[T[1]] -= G * wb; P[T[2]] -= G * wd; X[T[0]] -= F * wa; X[T[1]] -= F * wb; X[T[2]] -= F * wd; }
    }
    i lain = 0;
    /* his body: out of his skin along the way it faces, and it holds what lies on it by rubbing */
    for (i b = 0; b < nq; b++) Q[b] = q0[b] + qd[b] * t;
    for (i j = 0; j < touch; j++){
      const i k = who[j]; if (C->legs && S.loosened && S.loose[k]) continue; i b = on[j]; v4 D = X[k] - Q[b], N = m0[b] + md[b] * t; f l2 = dot(D, D), d = dot(D, N);
      if (l2 - d * d > aside[j] * 1.2f + 2e-5f){ i c = walk(X[k], Q, b, C->qa, C->qn, 12, &l2); if (C->wide > 0 && d < 0 && c != b && dot(m0[c], m0[b]) < .45f && dot(X[k] - Q[c], m0[c] + md[c] * t) < 0) c = along(X[k], Q, b, C->qa, C->qn, 12, &l2, m0, m0[b]); if (c != b){ b = on[j] = c; D = X[k] - Q[b]; N = m0[b] + md[b] * t; d = dot(D, N); } aside[j] = l2 - d * d; }      /* (it has slid off that place) */
      if (d >= th[j] + C->qr[b]) continue; const f n1 = 1 / SQRT(dot(N, N) + 1e-20f); N *= n1; d *= n1;      /* (between two facings N is a little short, and d with it: what is clear so is clear) */
      f deep = th[j] + C->qr[b] - d; if (deep <= 0 || deep > .10f || C->qe[b] || l2 > .03f) continue;
      if (C->wide > 0){ f a = (l2 - d * d - 4e-4f) / 1.2e-3f; if (a >= 1) continue; if (a > 0) deep *= 1 - a; }      /* (beside the end of a patch it lets go little by little, or a point there is thrown out one moment and forgotten the next) */
      const v4 o = P[k] - hp - sh, G = P[k] - (hp + (v4){ dot(R0, o), dot(R1, o), dot(R2, o), 0 }); v4 S = (X[k] - P[k]) - (qd[b] * (t - tp) - G);      /* (G: how far it was carried in this step) */
      if (lain < LAIN) lay[lain++] = j; const f sn = dot(S, N), in = sn < 0 ? -sn : 0, old = deep > in ? deep - in : 0; X[k] += N * deep; P[k] += N * old; S -= N * sn; const f sl = SQRT(dot(S, S)), lim = C->mu * deep; if (sl > 1e-9f) X[k] -= S * (sl < lim ? 1 : lim / sl);
    }
    for (i j = 0; j < ties; j++){ const i k = tied[j]; const v4 a = at(C->h0 + k * 3), H = a + (at(C->h1 + k * 3) - a) * t, d = X[k] - H; const f l = dot(d, d), L = C->leash[k]; if (l > L * L) X[k] = H + d * (L / SQRT(l)); }
    for (i a = 0; a < TAUT; a++) threads(C, X, ga, gb, !(a & 1));
    for (i m = 0; m < lain; m++){ const i j = lay[m], k = who[j], b = on[j]; const v4 N = m0[b] + md[b] * t; const f n1 = 1 / SQRT(dot(N, N) + 1e-20f), deep = th[j] + C->qr[b] - dot(X[k] - Q[b], N) * n1; if (deep > 0 && deep < .02f) X[k] += N * (deep * n1); }
    if (C->ground[0] > 0) for (i k = 0; k < n; k++){ const f up = C->ground[1] - X[k][2]; if (up <= 0 || W[k] == 0) continue; const f fell = P[k][2] - X[k][2], old = up > fell ? (fell > 0 ? up - fell : up) : 0; X[k][2] += up; P[k][2] += old; }
    if (C->legs && (subs - 1 - s) % each == 0){ S.again = 1 - 1 / ((t - seen) * subs); legs(C, &S, seen, t, C->kick[4] * (t - seen) * dt); seen = t; }
    for (i k = 0; k < n; k++) V[k] = (X[k] - P[k]) * ih;
  }
  for (i j = 0; j < touch; j++) C->near[slot[j]] = on[j];
  /* the threads rub in the weave (only once a frame, as much in a short one as in a long one) */
  const f rub = 1 - 1 / (1 + RUB * dt); if (C->relax > 0) for (i go = 0; go < RUBS; go++) for (i k = 0; k < n; k++){ const i a = C->va[k], b = C->va[k + 1]; if (b == a || C->w[k] == 0) continue; v4 m = { 0, 0, 0, 0 }; for (i j = a; j < b; j++) m += V[C->vn[j]]; V[k] += (m / (f)(b - a) - V[k]) * rub; }
  for (i k = 0; k < n; k++){ put(C->x + k * 3, X[k]); put(C->p + k * 3, P[k]); put(C->v + k * 3, V[k]); put(C->m + k * 3, M[k]); }
}
