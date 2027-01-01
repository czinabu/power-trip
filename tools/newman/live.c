/* THE CLOTHES AS HE MOVES: from his joints to the points that are drawn, once a frame, with nothing worked out beforehand but the cut.
   His joints carry his outside, and the cloth to where it would be if it were part of him (`home`; the front of the skirt lies on his lap: lap.py).
   Then what may touch is looked for, solver.c does its small steps, and draw() rounds the net, shades its folds and puts on what is sewn to it.
   The same file runs in the lab (live.py) and in a browser (live.mjs). Metres, z up, facing -y. */
#include "solver.c"
typedef struct {
  i nj; f *jw, *jx, *jb;                     /* his joints: turn (w, x, y, z) and place now, place in the modelling pose */
  i ns; f *sp; i *sj; f *sw;                 /* his outside: points in the modelling pose, four joints to each and their shares */
  i nst; i *st, *at;                         /* its triangles; and which of its points each place of the solver's patches is */
  f *hp; i *hj; f *hw;                       /* the cloth's points as he would carry them: in the modelling pose, joints, shares */
  i lr, lc; f *lg; i *lj; f *lw, *ll, *lk;   /* his lap: two halves of rows x columns: places, joints, shares; how long the cloth is from the top; a smoothing across rows */
  f way; i nl; i *li, *lh, *ls; f *lu, *lf, *ld;      /* the points it carries: which, on whose half, two places on the grid (thigh hanging, thigh raised) and how far into those squares, how far each goes by it, how far off it stays */
  i *leg;                                    /* the joints of his hips, left thigh and shin, right thigh and shin (his upper arms and forearms for a hood worn by itself) */
  i *own; f *p0, *n0; f beside;              /* the cloth on itself: 1, 2 the sleeves, 0 the rest, -1 never; places and facings as cut; from how near two points are kept an eye on */
  i most;                                    /* room for so many pairs in the solver's s */
  i *reg;                                    /* which patch each place on his outside belongs to */
  i under, tops; i *top;                     /* the points underneath (the first so many), how many cloths lie over them, and which of those each point is of (-1: none). The solver's layers are those cloths one after the other, each with all the points underneath */
  f feel[4];                                 /* the most the cloth feels of what his hips do: along the ground, down, up (in g), turning (a second) */
  i nd; i *mf, *mi; f *mw;                   /* drawn points: each a mixture of the net's (from, which, share) */
  i ndq; i *dq, *da, *dn; i r0, r1; f fold[6];       /* their squares and neighbours; the shade in the folds: how many rounds of evening out, and how deep is how dark */
  i nw, nw1; i *wt; f *wb, *wd;              /* sewn on: the three drawn points under each, their shares, where it lies in that spot's own axes. The first nw1 (the collar) carry others themselves */
  i nwq; i *wq;                              /* the collar's squares */
  i nd1, nq1, nu, nu1; i *uw, *ub, *um; f under_[3], spike[2];      /* the shirt's own drawn points and squares come first; what lies beneath the strips (first of the shirt, then of the collar): which drawn point, and by which of a strip's it was last; which of a strip's are on its edge; how far beneath, how steeply cloth rises beside the edge, how near counts; from how far, and by how far wholly, a point that stands out alone is taken back */
  i nv; i *vs; f *vt, *vk; f *vp, *vn, *vc;  /* what goes to the graphics card: from which point, how far in from it (0: the outside), how light; places, facings, colours */
  f to[4];                                   /* for a page: how many of its units a metre is, and the spot they are counted from; there y is up and z ahead. (0: in metres and these axes) */
  f *now;                                    /* what is kept from frame to frame: begun, his hips' place, turn and speed, and whose turn it is to look all round (12 numbers) */
  f *space;                                  /* room to work in, on a multiple of 16 bytes: 16 nj + 8 ns + 24 lr lc + 32769 + 4 (n or nq, whichever is more) + 17 (nd + nw) + 4 n + 4 numbers */
  i skin; i *dj; f *dw; short *vq;           /* 1: for a game, which draws the cloth hung on his joints, that have moved on by the time it is there: every drawn point's four joints and shares, by which it is given as it would lie on him in the modelling pose; vq takes its facing and the shade there, four short numbers to a point */
  i nt; i *tw, *tb, *rm; f tuck_[4];         /* worn over other clothes (tuck): which of their drawn points may lie beneath this one, eight times the point and whose it is (0: anyone's, 1, 2 the arms', 3 the trunk's; 4 more: something else he wears lies on it); the drawn point of this one
                                                each of theirs was last by (one to each of their drawn points); of this one's drawn points: twice whose it is, and 1 for its edge; how far beneath, how steeply cloth rises beside the edge, how near counts, how much further beneath is what something else lies on */
  i apart;                                   /* 1: a sleeve and the rest only ever meet with their outsides (a wide robe) */
  i npl; f *pl, *pd, bent[2], lift;                         /* the folds it is drawn in: how far each of the net's points stands out (as many as there are, or none), and how much lighter or darker the cloth is there; how much lighter the back of any fold is */
  f back[2];                                 /* a wide garment falls back to how it is worn: how hard every point that is no sleeve's is drawn to where he would carry it (per second squared), and from how far no harder (metres) */
  f flow[4];                                 /* and how that is while he moves: carried off by the air he meets, further the lower it hangs. How far at the hem for each (metre per second) squared, never further than (metres); between which heights (modelling pose): nothing at the first, all of it at the second */
  i no; f *ox, *om;                          /* worn beneath another cloth: that one's points and facings (its x and m), and how many. They are the last so many of the solver's places, as patches of their own that face in: what lies beneath does not come out through it. (That one goes first in every frame) */
} Live;
typedef struct { v4 a, b, c, t; } Turn;
static inline v4 carried(const Turn *J, const f *p, const i *j, const f *w){ v4 o = { 0, 0, 0, 0 }; for (i k = 0; k < 4; k++) if (w[k] > 0){ const Turn *T = J + j[k]; o += (T->a * p[0] + T->b * p[1] + T->c * p[2] + T->t) * w[k]; } return o; }
static inline f ease(f x, f a, f b){ x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
static f angle(f y, f x){ const f u = ABS(x), v = ABS(y), t = u > v ? v / u : u / (v + 1e-20f), s = t * t; f a = t * (.9998660f - s * (.3302995f - s * (.1801410f - s * (.0851330f - s * .0208351f)))); if (v > u) a = 1.5707963f - a; if (x < 0) a = 3.1415927f - a; return y < 0 ? -a : a; }
static f most(f x, f far){ const f r = ABS(x) / far, y = 1 + r * r * r; union { f f; i i; } u = { y }; u.i = u.i / 3 + 709921077; f c = u.f; for (i k = 0; k < 3; k++) c -= (c * c * c - y) / (3 * c * c); return 1 / c; }
/* which way is out all over his lap */
static void facing(const Live *L, const v4 *X, v4 *N){
  const i R = L->lr, K = L->lc; for (i h = 0; h < 2; h++, X += R * K, N += R * K){ const f s = h ? -L->way : L->way; for (i r = 0; r < R; r++) for (i c = 0; c < K; c++){ const i k = r * K + c; const v4 u = c == 0 ? X[k + 1] - X[k] : c == K - 1 ? X[k] - X[k - 1] : (X[k + 1] - X[k - 1]) * .5f, d = r == 0 ? X[k + K] - X[k] : r == R - 1 ? X[k] - X[k - K] : (X[k + K] - X[k - K]) * .5f; N[k] = unit(cross(u, d)) * s; } }
}
static inline v4 spot(const v4 *Y, const v4 *N, i a, const f *u, i K, f off){ const f p = (1 - u[1]) * (1 - u[0]), q = (1 - u[1]) * u[0], r = u[1] * (1 - u[0]), s = u[1] * u[0]; return Y[a] * p + Y[a + 1] * q + Y[a + K] * r + Y[a + K + 1] * s + unit(N[a] * p + N[a + 1] * q + N[a + K] * r + N[a + K + 1] * s) * off; }
/* his lap: taut from the belt over the crease of his hip and on along each thigh, as long as it is cut; and the cloth that goes by it */
static void lap(const Live *L, const Turn *J, f *h, v4 *G, v4 *N, v4 *Y){
  const i R = L->lr, K = L->lc, m = R * K; for (i k = 0; k < 2 * m; k++) G[k] = carried(J, L->lg + k * 3, L->lj + k * 4, L->lw + k * 4); facing(L, G, N);
  for (i c = 0; c < 2 * K; c++){
    v4 x[64], n[64], o[64]; f a[64]; const i base = c < K ? c : m + c - K; for (i r = 0; r < R; r++){ x[r] = G[base + r * K]; o[r] = N[base + r * K]; }
    for (i r = 0; r < R; r++){ v4 s = o[r] * L->lk[0]; for (i j = 1; j <= 12; j++) s += (o[r - j < 0 ? 0 : r - j] + o[r + j > R - 1 ? R - 1 : r + j]) * L->lk[j]; n[r] = unit(s); }
    for (i go = 0; go < 12; go++){ for (i r = 1; r < R - 1; r++){ const f d = dot((x[r - 1] + x[r + 1]) * .5f - x[r], n[r]); if (d > 0) x[r] += n[r] * d; } for (i r = R - 2; r > 0; r--){ const f d = dot((x[r - 1] + x[r + 1]) * .5f - x[r], n[r]); if (d > 0) x[r] += n[r] * d; } }      /* (hollows bridged) */
    a[0] = 0; for (i r = 1; r < R; r++) a[r] = a[r - 1] + SQRT(far2(x[r], x[r - 1]));
    for (i r = 0, g = 0; r < R; r++){ const f l = L->ll[base + r * K]; while (g < R - 2 && a[g + 1] < l) g++; const f t = (l - a[g]) / (a[g + 1] - a[g] + 1e-12f); Y[base + r * K] = x[g] + (x[g + 1] - x[g]) * t; }      /* (as long as it is cut, past his knee if need be) */
  }
  facing(L, Y, N); f up[2]; for (i k = 0; k < 2; k++){ const Turn *T = J + L->leg[0]; const v4 d = at(L->jx + L->leg[k * 2 + 2] * 3) - at(L->jx + L->leg[k * 2 + 1] * 3); up[k] = ease(angle(-dot(T->b, d), -dot(T->c, d)) * 57.29578f, 12, 55); }
  for (i k = 0; k < L->nl; k++){ const i p = L->li[k] * 3; const f u = up[L->lh[k]]; v4 A = spot(Y, N, L->ls[k * 2], L->lu + k * 4, K, L->ld[k]); if (u > 0) A += (spot(Y, N, L->ls[k * 2 + 1], L->lu + k * 4 + 2, K, L->ld[k]) - A) * u; const v4 H = at(h + p); put(h + p, H + (A - H) * L->lf[k]); }
}
/* points sorted into boxes, so that what is near a place is found at once. The boxes go round after 32 each way: what is that far off is told apart by its distance */
typedef struct { i *from; v4 *p; f per; } Boxes;
#define CELL(x, per) ((i)((x) * (per) + 4096))
#define BOX(x, y, z) (((x) & 31) | ((y) & 31) << 5 | ((z) & 31) << 10)
static Boxes boxes(const f *x, i n, const i *kind, f wide, i *from, v4 *p){          /* (kind: below 0 it is left out; else it is kept with the number, as number * 8 + kind) */
  const f per = 1 / wide; for (i k = 0; k <= 32768; k++) from[k] = 0;
  for (i k = 0; k < n; k++) if (kind[k] >= 0) from[BOX(CELL(x[k * 3], per), CELL(x[k * 3 + 1], per), CELL(x[k * 3 + 2], per))]++; i all = 0; for (i k = 0; k <= 32768; k++){ all += from[k]; from[k] = all; }
  for (i k = n - 1; k >= 0; k--) if (kind[k] >= 0){ const f *a = x + k * 3; p[--from[BOX(CELL(a[0], per), CELL(a[1], per), CELL(a[2], per))]] = (v4){ a[0], a[1], a[2], (f)(k * 8 + kind[k]) }; } return (Boxes){ from, p, per };
}
/* goes through all points in the boxes round about x: 9 rows of three, a row being one stretch of the list */
#define ROUND(B, x, ...) { const i x_ = CELL(x[0], B.per), y_ = CELL(x[1], B.per), z_ = CELL(x[2], B.per), lo_ = (x_ - 1) & 31, whole_ = lo_ < 30; for (i r_ = 0; r_ < 9; r_++){ const i row_ = BOX(0, y_ + r_ % 3 - 1, z_ + r_ / 3 - 1); \
  for (i h_ = 0; h_ < (whole_ ? 1 : 3); h_++){ const i a_ = row_ | ((lo_ + h_) & 31), e_ = B.from[a_ + (whole_ ? 3 : 1)]; for (i j_ = B.from[a_]; j_ < e_; j_++){ const v4 y = B.p[j_]; __VA_ARGS__ } } } }
/* the nearest place on each part of him for every point of the cloth, as the frame begins. One point in eight looks all round it; the rest go on from where they were, or from
   where a neighbour is if that is nearer: so what one has found is soon known to all. (Each going on from its own last place alone, a sleeve loses his arm in a fast swing, and sinks into it) */
static inline v4 at4(const f *a){ v4 o; __builtin_memcpy(&o, a, 16); return o; }
/* a wide garment's point that has got into him at one place: another place, from which it would come out on his far side */
static inline i beyond(const Cloth *C, v4 x, i b, i c){ if (!(C->wide > 0)) return 0; const v4 M = at(C->m0 + b * 3), D = x - at(C->q0 + b * 3); const f h = dot(D, M); return h < 0 && dot(D, D) - h * h < .0016f && dot(M, at(C->m0 + c * 3)) < .3f && dot(x - at(C->q0 + c * 3), at(C->m0 + c * 3)) < 0; }
static void touches(const Live *L, Cloth *C, i *from, v4 *p, i turn){
  const i nr = C->nr; const Boxes B = boxes(C->q0, C->nq, L->reg, .04f, from, p); const f *Q = C->q0;
  for (i k = turn; k < C->n; k += 8){
    if (C->leash[k] == 0 || C->w[k] == 0) continue; const v4 x = at(C->x + k * 3); f best[8]; i on[8]; for (i r = 0; r < nr; r++){ best[r] = .0016f; on[r] = -1; }
    ROUND(B, x, { const f d = far2(x, y); if (d < .0016f){ const i b = (i)y[3], r = b & 7; if (d < best[r]){ best[r] = d; on[r] = b >> 3; } } })
    for (i r = 0; r < nr; r++){ i *o = C->near + k * nr + r; if (*o >= 0 && on[r] >= 0 && !beyond(C, x, *o, on[r])) *o = on[r]; }      /* (further off than that, or deep inside him: the last one still says which way is out) */
  }
  for (i k = 0; k < C->n; k++){
    if ((k & 7) == turn || C->leash[k] == 0 || C->w[k] == 0) continue; const v4 x = at(C->x + k * 3);
    for (i r = 0; r < nr; r++){
      i *o = C->near + k * nr + r, b = *o; if (b < 0) continue; f d = far2(x, at4(Q + b * 3)); i seen = b;
      for (i j = C->va[k]; j < C->va[k + 1]; j++){ const i c = C->near[C->vn[j] * nr + r]; if (c < 0 || c == seen) continue; seen = c; const f e = far2(x, at4(Q + c * 3)); if (e < d && !beyond(C, x, b, c)){ d = e; b = c; } }
      if (d < (C->wide > 0 ? .16f : .0225f)) for (i go = 0; go < (C->wide > 0 ? 16 : 6); go++){ i to = b; for (i j = C->qa[b]; j < C->qa[b + 1]; j++){ const i c = C->qn[j]; const f e = far2(x, at4(Q + c * 3)); if (e < d && !beyond(C, x, b, c)){ d = e; to = c; } } if (to == b) break; b = to; } *o = b;
    }
  }
  /* and near a leg every point goes by the side of it that it is on itself. (A kick or two may have carried the leg so far that what a point last went by is a forearm's length off: his skin would not hold it, and the leg's side comes out through the cloth) */
  if (!C->legs || !(L->now[0] > 0)) return; static const f slim[2][LINES] = { { .060f, .050f, .045f, .045f }, { .085f, .065f, .05f, .045f } }; const i first = (i)C->kick[3]; const f *thick = slim[first > 2]; Leg G[2]; for (i l = 0; l < 2; l++) leg(C, l, 1, G + l);
  for (i k = 0; k < C->n; k++){
    const i *b = C->near + k * nr + first; if ((b[0] < 0 && b[1] < 0) || C->leash[k] == 0 || C->w[k] == 0) continue; const v4 x = at(C->x + k * 3);
    for (i l = 0; l < 2; l++){
      i *o = C->near + k * nr + first + l; if (*o < 0) continue; v4 u; const v4 d = gaps(x, G + l, &u); const i w = least(d); if (d[w] > .0196f) continue;
      const f g = SQRT(d[w]) + 1e-6f; const v4 D = x - G[l].a[w] - G[l].d[w] * u[w], y = g < thick[w] ? x + D * (thick[w] / g - 1) : x; f best = far2(y, at4(Q + *o * 3)); if (best < .0025f) continue; const i r = first + l; const v4 z = y; ROUND(B, z, { const f e = far2(z, y); if (e < best && ((i)y[3] & 7) == r){ best = e; *o = (i)y[3] >> 3; } })
    }
  }
}
/* the same for the cloths that lie over the shirt; and what of the cloth may touch itself: a sleeve and all the rest, its two halves in the crook of an elbow, the two sides of its tube */
/* two spots of the cloth that have come to face each other: 1 if it goes in towards him between them (a crease: their outsides meet), -1 if it stands out from him there (a ridge: their insides do), 0 if neither clearly.
   (Taken for a crease, a ridge is pushed through itself, and shows its inside) */
static i between(const Live *L, const Cloth *C, i a, i b){
  const v4 go = (at(L->p0 + a * 3) + at(L->p0 + b * 3)) * .5f; i c = a; f d = far2(go, at(L->p0 + a * 3));
  for (i n = 0; n < 8; n++){ i to = c; for (i j = C->va[c]; j < C->va[c + 1]; j++){ const f e = far2(go, at(L->p0 + C->vn[j] * 3)); if (e < d){ d = e; to = C->vn[j]; } } if (to == c) break; c = to; }
  const v4 x = at(C->x + c * 3); f near = 1; i q = -1; for (i r = 0; r < C->nr; r++){ const i k = C->near[c * C->nr + r]; if (k < 0) continue; const f e = far2(x, at(C->q0 + k * 3)); if (e < near){ near = e; q = k; } }
  if (q < 0) return 1; const f h = dot(x - (at(C->x + a * 3) + at(C->x + b * 3)) * .5f, at(C->m0 + q * 3)); return h > .003f ? -1 : h < -.003f ? 1 : 0;
}
static void meets(const Live *L, Cloth *C, i *from, v4 *p, i turn){
  const f near2 = L->beside * L->beside, *X = C->x; i m = 0; Boxes B; if (L->tops) B = boxes(X, C->n, L->top, .045f, from, p);
  if (L->tops) for (i a = turn; a < L->under; a += 8){ if (C->leash[a] == 0) continue; const v4 x = at(X + a * 3); f best[8]; i on[8]; for (i r = 0; r < L->tops; r++){ best[r] = .002f; on[r] = -1; } ROUND(B, x, { const f d = far2(x, y); if (d < .002f){ const i b = (i)y[3], r = b & 7; if (d < best[r]){ best[r] = d; on[r] = b >> 3; } } }) for (i r = 0; r < L->tops; r++) if (on[r] >= 0) C->c[(r * L->under + a) * 3 + 1] = on[r]; }
  for (i r = 0; r < L->tops; r++){ i *c = C->c + r * L->under * 3; for (i a = 0; a < L->under; a++){
    if ((a & 7) == turn || C->leash[a] == 0) continue; const v4 x = at(X + a * 3); i b = c[a * 3 + 1], seen = b; f d = far2(x, at(X + b * 3));
    for (i j = C->va[a]; j < C->va[a + 1]; j++){ const i q = c[C->vn[j] * 3 + 1]; if (q == seen) continue; seen = q; const f e = far2(x, at(X + q * 3)); if (e < d){ d = e; b = q; } }
    if (d < .02f) for (i go = 0; go < 6; go++){ i to = b; for (i j = C->va[b]; j < C->va[b + 1]; j++){ const i q = C->vn[j]; const f e = far2(x, at(X + q * 3)); if (e < d){ d = e; to = q; } } if (to == b) break; b = to; } c[a * 3 + 1] = b;
  } }
  B = boxes(C->x, C->n, L->own, L->beside, from, p);
  for (i a = 0; a < C->n; a++){
    const i mine = L->own[a]; if (mine <= 0) continue; const v4 x = at(C->x + a * 3), P = at(L->p0 + a * 3), M = at(L->n0 + a * 3);
    ROUND(B, x, { const i q = (i)y[3], b = q >> 3, his = q & 7; if (m >= L->most || (his > 0 && b <= a) || far2(x, y) >= near2) continue; const v4 D = P - at(L->p0 + b * 3); const f d2 = dot(D, D); if (d2 <= .0025f || dot(at(C->m + a * 3), at(C->m + b * 3)) > .2f) continue; i way = 0;
      if (his == mine){ const v4 N = at(L->n0 + b * 3); const f s = dot(M, N); if (s < -.2f && dot(D, unit(N - M)) < -.3f * SQRT(d2)) way = -1; else if (s <= .2f) continue; } if (!way && his != mine && L->apart) way = 1; if (!way && !(way = between(L, C, a, b))) continue; i *o = C->s + m * 3; o[0] = a; o[1] = b; o[2] = way; m++; })
  }
  C->ns = m;
}
/* where his joints have gone since the modelling pose */
static void turns(const Live *L, Turn *J){
  for (i k = 0; k < L->nj; k++){ const f *q = L->jw + k * 4, w = q[0], x = q[1], y = q[2], z = q[3], *b = L->jb + k * 3; Turn *T = J + k; T->a = (v4){ 1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0 }; T->b = (v4){ 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0 }; T->c = (v4){ 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0 }; T->t = at(L->jx + k * 3) - (T->a * b[0] + T->b * b[1] + T->c * b[2]); }
}
/* whether a leg is in a point's way from here to there */
static inline i behind(const Leg *L, v4 x, v4 d, f far){ v4 u; f s; for (i l = 0; l < 2; l++){ const v4 g = gaps(x, L + l, &u); for (i j = 0; j < LINES; j++) if (g[j] < (far + .04f) * (far + .04f)){ const v4 G = across(x, d, L[l].a[j], L[l].d[j], &s); if (dot(G, G) < .0016f) return 1; } } return 0; }
/* An arm in the place of a leg: the cape of a hood that is worn by itself hangs about those (leg: his arms' joints then). Its last two stretches are his fist: its middle and its end, as he was modelled */
static inline v4 fist(const Live *L, i hand, f by){ const v4 A = at(L->jb + hand * 3); return A + unit(A - at(L->jb + hand * 3 - 3)) * by; }
/* how thick his legs are, all round and all along: from the modelling pose, once for all */
static void limbs(Cloth *C, const Live *L, i his){
  static f sum[LINES][ROWS + 1][WAYS + 1]; f keep[60]; for (i a = 0; a < 60; a++) keep[a] = C->leg[a];
  for (i l = 0; l < 2; l++){
    Limb *B = limb + l; for (i w = 0; w < LINES; w++){ B->cap[w][0] = B->cap[w][1] = .03f; for (i r = 0; r <= ROWS; r++) for (i a = 0; a <= WAYS; a++) B->far[w][r][a] = sum[w][r][a] = 0; }
    const i foot = L->leg[2 + l * 2] + 1, arm = C->kick[3] < 3; const v4 A = at(L->jb + foot * 3), T = at(L->jb + foot * 3 + 3), x[5] = { at(L->jb + L->leg[1 + l * 2] * 3), at(L->jb + foot * 3 - 3), A, arm ? fist(L, foot, .05f) : (v4){ A[0], A[1] + .045f, .035f, 0 }, arm ? fist(L, foot, .10f) : T + (T - A) * .5f }; for (i j = 0; j < 5; j++) put(C->leg + l * 30 + 15 + j * 3, x[j]); for (i j = 0; j < 3; j++) for (i a = 0; a < 3; a++) lefts[l][1][j][a] = a == arm; Leg G; leg(C, l, 1, &G);
    for (i b = 0; b < his; b++){
      if (L->reg[b] != (i)C->kick[3] + l) continue; const v4 p = at(L->sp + L->at[b] * 3); v4 u; const v4 d = gaps(p, &G, &u); const f near = SQRT(d[least(d)]);
      for (i w = 0; w < LINES; w++){
        const f g = SQRT(d[w]); if (g > near + .01f) continue; const v4 D = p - G.a[w] - G.d[w] * u[w]; const f len = SQRT(dot(G.d[w], G.d[w])), t = C->qr[b];
        if (u[w] <= 0 || u[w] >= 1){ const f out = ABS(dot(D, G.d[w])) / len + t; f *c = &B->cap[w][u[w] >= 1]; if (out > *c) *c = out; if (out > .012f) continue; }
        const f r = u[w] * ROWS, a = round_(D, &G, w); for (i j = (i)r - 2; j <= (i)r + 3; j++) for (i k = (i)a - 2; k <= (i)a + 3; k++){ if (j < 0 || j > ROWS) continue; const f y = (j - r) * len / ROWS, z = (k - a) * g * 6.283f / WAYS, q = 1 - (y * y + z * z) / .0012f; if (q <= 0) continue; const i o = (k + WAYS) % WAYS; B->far[w][j][o] += q * q * (g + t); sum[w][j][o] += q * q; }
      }
    }
    for (i w = 0; w < LINES; w++){ for (i j = 0; j <= ROWS; j++) for (i k = 0; k < WAYS; k++) if (sum[w][j][k] > 0) B->far[w][j][k] /= sum[w][j][k];
      for (i again = 0; again < 6; again++) for (i j = 0; j <= ROWS; j++) for (i k = 0; k < WAYS; k++){ if (B->far[w][j][k] > 0) continue; f s = 0; i m = 0; for (i a = -1; a < 2; a++) for (i c = -1; c < 2; c++){ if (j + a < 0 || j + a > ROWS) continue; const f v = B->far[w][j + a][(k + c + WAYS) % WAYS]; if (v > 0){ s += v; m++; } } if (m) B->far[w][j][k] = s / m; }
      for (i j = 0; j <= ROWS; j++) B->far[w][j][WAYS] = B->far[w][j][0]; }
  }
  for (i a = 0; a < 60; a++) C->leg[a] = keep[a];
}
void frame(Cloth *C, Live *L, f dt, i subs){
  Turn *J = (Turn *)L->space; v4 *S = (v4 *)(J + L->nj), *N = S + L->ns, *G = N + L->ns; const i m = 2 * L->lr * L->lc; i *grid = (i *)(G + 3 * m); f *now = L->now; const i begun = now[0] > 0;
  turns(L, J);
  if (begun){ f *t = C->q0; C->q0 = C->q1; C->q1 = t; t = C->m0; C->m0 = C->m1; C->m1 = t; t = C->h0; C->h0 = C->h1; C->h1 = t; }
  /* his outside */
  for (i k = 0; k < L->ns; k++){ S[k] = carried(J, L->sp + k * 3, L->sj + k * 4, L->sw + k * 4); N[k] = (v4){ 0, 0, 0, 0 }; }
  for (i k = 0; k < L->nst; k++){ const i *q = L->st + k * 3; const v4 A = S[q[0]], c = cross(S[q[1]] - A, S[q[2]] - A); N[q[0]] += c; N[q[1]] += c; N[q[2]] += c; } for (i k = 0; k < L->ns; k++) N[k] = unit(N[k]);
  const i his = C->nq - L->no; for (i b = 0; b < his; b++){ put(C->q1 + b * 3, S[L->at[b]]); put(C->m1 + b * 3, N[L->at[b]]); } for (i k = 0; k < L->no; k++){ put(C->q1 + (his + k) * 3, at(L->ox + k * 3)); put(C->m1 + (his + k) * 3, -at(L->om + k * 3)); }
  if (C->wide > 0){ const f *hx = L->jx + L->leg[0] * 3; const v4 go = begun ? at(hx) - at(now + 1) : at(hx) * 0; f most_[8] = { 0 }; if (begun) for (i b = 0; b < C->nq; b++){ const f q = far2(at(C->q1 + b * 3), at(C->q0 + b * 3) + go); const i r = L->reg[b]; if (q > most_[r]) most_[r] = q; } for (i r = 0; r < 8; r++) C->fast[r] = SQRT(most_[r]); }
  /* where he would carry the cloth */
  for (i k = 0; k < C->n; k++) if (C->leash[k] >= 0) put(C->h1 + k * 3, carried(J, L->hp + k * 3, L->hj + k * 4, L->hw + k * 4)); if (L->nl) lap(L, J, C->h1, G, G + m, G + 2 * m);
  if (!begun){ for (i b = 0; b < C->nq * 3; b++){ C->q0[b] = C->q1[b]; C->m0[b] = C->m1[b]; } for (i k = 0; k < C->n * 3; k++) C->h0[k] = C->h1[k]; }
  { v4 *p = (v4 *)(((intptr_t)(grid + 32769) + 15) & ~(intptr_t)15); const i turn = (i)now[11] & 7; now[11] = turn + 1; touches(L, C, grid, p, turn); meets(L, C, grid, p, turn); }
  /* the cloth is worked out as seen from his hips, and feels their pushes: all of them while he moves as a man does, and never more than so much of the game's wildest moves */
  const f *hx = L->jx + L->leg[0] * 3, *hw = L->jw + L->leg[0] * 4, g = 9.81f; if (!begun){ now[0] = 1; for (i a = 0; a < 3; a++){ now[1 + a] = hx[a]; now[8 + a] = 0; if (L->back[0] > 0) now[12 + a] = 0; } for (i a = 0; a < 4; a++) now[4 + a] = hw[a]; }
  f push[3]; for (i a = 0; a < 3; a++){ C->hip[a] = now[1 + a]; C->by[a] = hx[a] - now[1 + a]; const f go = C->by[a] / dt; push[a] = (go - now[8 + a]) / dt; now[8 + a] = go; now[1 + a] = hx[a]; }
  const f flat = most(SQRT(push[0] * push[0] + push[1] * push[1]), L->feel[0] * g); C->g[0] = -push[0] * flat; C->g[1] = -push[1] * flat; C->g[2] = -g - push[2] * most(push[2], (push[2] < 0 ? L->feel[1] : L->feel[2]) * g);
  const f *o = now + 4; f w[4] = { hw[0] * o[0] + hw[1] * o[1] + hw[2] * o[2] + hw[3] * o[3], -hw[0] * o[1] + hw[1] * o[0] - hw[2] * o[3] + hw[3] * o[2], -hw[0] * o[2] + hw[2] * o[0] - hw[3] * o[1] + hw[1] * o[3], -hw[0] * o[3] + hw[3] * o[0] - hw[1] * o[2] + hw[2] * o[1] }; for (i a = 0; a < 4; a++) now[4 + a] = hw[a];
  f t = w[0] < 0 ? -2 : 2; const f l = 2 * SQRT(w[1] * w[1] + w[2] * w[2] + w[3] * w[3]), left = most(l / dt, L->feel[3]); spin = (v4){ w[1], w[2], w[3], 0 } * (t * left / dt); t *= (1 - left) / subs * .5f; f x = w[1] * t, y = w[2] * t, z = w[3] * t; const f u = 1 / SQRT(1 + x * x + y * y + z * z); x *= u; y *= u; z *= u;
  f *R = C->turn; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - u * z); R[2] = 2 * (x * z + u * y); R[3] = 2 * (x * y + u * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - u * x); R[6] = 2 * (x * z - u * y); R[7] = 2 * (y * z + u * x); R[8] = 1 - 2 * (x * x + y * y);
  if (C->wide > 0){      /* (his legs. The heel is as far behind the ankle and above the floor as it was when he was modelled, the tip of the boot half as far again as his toes) */
    C->legs = 2; legroom = (i *)L->space; worn = L->hp; C->kick[1] = .10f; C->kick[2] = .8f; C->kick[4] = 20; C->kick[5] = .04f; if (!begun) caught[0] = caught[1] = held[0] = held[1] = 0;
    if (!begun){ const v4 x = at(L->jb + L->leg[2] * 3); f best = 9; for (i b = 0; b < his; b++){ const f d = far2(x, at(L->sp + L->at[b] * 3)); if (d < best){ best = d; C->kick[3] = L->reg[b]; } } }      /* (whose knee, or elbow, the first of those joints is) */
    const i arm = C->kick[3] < 3; C->kick[0] = arm ? .045f : .055f; static i known; if (known != 1 + arm){ limbs(C, L, his); known = 1 + arm; } J = (Turn *)L->space; turns(L, J);
    for (i k = 0; k < 2; k++){ const i thigh = L->leg[1 + k * 2], shin = L->leg[2 + k * 2], foot = shin + 1; f *G = C->leg + k * 30; const f *b = L->jb + foot * 3; const Turn *T = J + foot; const v4 A = at(L->jx + foot * 3), B = at(L->jx + foot * 3 + 3), h = arm ? fist(L, foot, .05f) : (v4){ b[0], b[1] + .045f, .035f, 0 }, e = fist(L, foot, .10f), x[5] = { at(L->jx + thigh * 3), at(L->jx + shin * 3), A, T->a * h[0] + T->b * h[1] + T->c * h[2] + T->t, arm ? T->a * e[0] + T->b * e[1] + T->c * e[2] + T->t : B + (B - A) * .5f };
      if (begun) for (i a = 0; a < 15; a++) G[a] = G[a + 15]; for (i j = 0; j < 5; j++) put(G + 15 + j * 3, x[j]); for (i j = 0; j < 3; j++){ const Turn *U = J + (j < 2 ? L->leg[1 + k * 2 + j] : foot); const v4 a = arm ? U->b : U->a; for (i c = 0; c < 3; c++){ lefts[k][0][j][c] = begun ? lefts[k][1][j][c] : a[c]; lefts[k][1][j][c] = a[c]; } } if (!begun) for (i a = 0; a < 15; a++) G[a] = G[a + 15]; }
  }
  if (L->back[0] > 0){ const f to = 1 / (1 + .16f / dt); f a[3], l2 = 0; for (i j = 0; j < 3; j++){ now[12 + j] += ((j < 2 ? C->wind[j] - now[8 + j] : 0) - now[12 + j]) * to; l2 += now[12 + j] * now[12 + j]; } const f one = SQRT(l2), far = L->flow[0] * l2, out = one > 1e-3f ? (far < L->flow[1] ? far : L->flow[1]) / one : 0; for (i j = 0; j < 3; j++) a[j] = now[12 + j] * out; const v4 A = { a[0], a[1], .5f * one * one * out * out, 0 };
    Leg G2[2]; if (C->legs) for (i l = 0; l < 2; l++) leg(C, l, 0, G2 + l);
    for (i k = 0; k < C->n; k++){ if (C->leash[k] <= 0 || L->own[k] == 1 || L->own[k] == 2) continue; const f low = ease(L->flow[2] - L->hp[k * 3 + 2], 0, L->flow[2] - L->flow[3]); const v4 d = at(C->h0 + k * 3) + A * low - at(C->x + k * 3); const f l = SQRT(dot(d, d)); if (C->legs && l > .04f && behind(G2, at(C->x + k * 3), d, l)) continue; put(C->v + k * 3, at(C->v + k * 3) + d * (L->back[0] * dt * (l > L->back[1] ? L->back[1] / l : 1))); } }      /* (but never through a leg) */
  step(C, dt, subs);
}
/* his joints' turns taken off a point again */
static inline v4 undone(const Turn *J, v4 p, const i *j, const f *w){ v4 A = { 0, 0, 0, 0 }, B = A, D = A; for (i k = 0; k < 4; k++) if (w[k] > 0){ const Turn *T = J + j[k]; A += T->a * w[k]; B += T->b * w[k]; D += T->c * w[k]; p -= T->t * w[k]; } const v4 bd = cross(B, D), da = cross(D, A), ab = cross(A, B); return (v4){ dot(bd, p), dot(da, p), dot(ab, p), 0 } * (1 / dot(A, bd)); }
/* he takes them off: x is left as the clothes would hang on him in the modelling pose. With begin(), once his joints are told anew, he wears them on in another place or pose (a cut, a leap from one end of a hall to the other) */
void off(Cloth *C, Live *L){ Turn *J = (Turn *)L->space; turns(L, J); for (i k = 0; k < C->n; k++) put(C->x + k * 3, undone(J, at(C->x + k * 3), L->hj + k * 4, L->hw + k * 4)); }
/* he puts them on: x holds the clothes as they hang on him in the modelling pose, and his joints take each point to where they are now */
void begin(Cloth *C, Live *L){ Turn *J = (Turn *)L->space; turns(L, J); for (i k = 0; k < C->n; k++) put(C->x + k * 3, carried(J, C->x + k * 3, L->hj + k * 4, L->hw + k * 4)); for (i k = 0; k < C->n * 3; k++){ C->p[k] = C->x[k]; C->v[k] = 0; } L->now[0] = 0; }
/* he starts again from another spot: everything moved by so much */
void shift(Cloth *C, Live *L, f x, f y, f z){ const f d[3] = { x, y, z }; for (i k = 0; k < C->n * 3; k++){ C->x[k] += d[k % 3]; C->p[k] += d[k % 3]; C->h1[k] += d[k % 3]; } for (i k = 0; k < C->nq * 3; k++) C->q1[k] += d[k % 3]; for (i a = 0; a < 3; a++) L->now[1 + a] += d[a]; for (i k = 0; k < C->legs; k++) for (i a = 0; a < 15; a++) C->leg[k * 30 + 15 + a] += d[a % 3]; }
/* one point that is sewn on: it goes wherever the cloth under it goes, and faces as that does */
static inline void sew(const Live *L, v4 *F, v4 *N, f *s, i k){
  const i *t = L->wt + k * 3, o = L->nd + k; const f *b = L->wb + k * 3, *d = L->wd + k * 3; const v4 A = F[t[0]], B = F[t[1]], D = F[t[2]], n = unit(N[t[0]] * b[0] + N[t[1]] * b[1] + N[t[2]] * b[2]), e0 = B - A, e = unit(e0 - n * dot(e0, n));
  F[o] = A * b[0] + B * b[1] + D * b[2] + e * d[0] + cross(n, e) * d[1] + n * d[2]; N[o] = n; s[o] = s[t[0]] * b[0] + s[t[1]] * b[1] + s[t[2]] * b[2];
}
/* what lies beneath a strip is pressed in under it, and beside the strip's edge it is no higher than cloth can rise from there */
static void press(const Live *L, v4 *F, const v4 *N, i a, i b){
  for (i k = a; k < b; k++){
    const i c = L->uw[k]; f l2; const i s = L->ub[k] = walk(F[c], F, L->ub[k], L->da, L->dn, 16, &l2); if (l2 > L->under_[2] * L->under_[2]) continue; const v4 D = F[c] - F[s], n = N[s]; f top = -L->under_[0];
    if (L->um[s]){ v4 m = { 0, 0, 0, 0 }; for (i j = L->da[s]; j < L->da[s + 1]; j++) m += F[L->dn[j]] - F[s]; const f out = -dot(D, unit(m - n * dot(m, n))); if (out > 0) top += L->under_[1] * out; } const f h = dot(D, n); if (h > top) F[c] -= n * (h - top);
  }
}
static inline void face(const v4 *X, v4 *N, const i *q, i nq){ for (i k = 0; k < nq; k++, q += 4){ const v4 m = cross(X[q[2]] - X[q[0]], X[q[3]] - X[q[1]]); N[q[0]] += m; N[q[1]] += m; N[q[2]] += m; N[q[3]] += m; } }
static const f LIES = .02f;
/* what is drawn: the net rounded, the shade in its folds, the collar and the stitches on it; give(): and the inside of the cloth */
void shape(const Cloth *C, const Live *L){
  const i nd = L->nd, all = nd + L->nw; v4 *F = (v4 *)L->space, *N = F + all, *q = N + all, *r = q + all; f *s = (f *)(r + all); const v4 *Z = (v4 *)C->room; v4 *X = r + all + (all + 3) / 4;
  for (i k = 0; k < C->n; k++){ const v4 x = Z[k], m = at(C->m + k * 3); v4 o = x; const i a = C->va[k], b = C->va[k + 1]; for (i j = a; j < b; j++) o += Z[C->vn[j]]; const f d = dot(o * (1.f / (b - a + 1)) - x, m); X[k] = x + m * (d * ease(ABS(d), L->spike[0], L->spike[1])); X[k][3] = ABS(d); }      /* (a point that stands out alone, further than a fold of this cloth can, goes back to its neighbours) */
  for (i k = 0; k < L->npl; k++){ const i a = C->va[k], b = C->va[k + 1]; f c = X[k][3]; for (i j = a; j < b; j++) c += X[C->vn[j]][3]; const f on = 1 - ease(c / (b - a + 1), L->bent[0], L->bent[1]); const v4 o = at(C->m + k * 3) * (L->pl[k] * on); X[k][0] += o[0]; X[k][1] += o[1]; X[k][2] += o[2]; s[k] = L->pd[k] * on; }      /* (where the net itself is bent or crumpled the folds go) */
  for (i k = 0; k < L->npl; k++) X[k][3] = s[k];
  for (i k = 0; k < nd; k++){ v4 o = { 0, 0, 0, 0 }; for (i j = L->mf[k]; j < L->mf[k + 1]; j++) o += X[L->mi[j]] * L->mw[j]; F[k] = o; N[k] = (v4){ 0, 0, 0, 0 }; }
  face(F, N, L->dq + L->nq1 * 4, L->ndq - L->nq1); for (i k = L->nd1; k < nd; k++) N[k] = unit(N[k]); press(L, F, N, 0, L->nu1); face(F, N, L->dq, L->nq1); for (i k = 0; k < L->nd1; k++) N[k] = unit(N[k]); for (i k = 0; k < nd; k++) q[k] = F[k];
  for (i go = 1; go <= L->r1; go++){
    for (i k = 0; k < nd; k++){ v4 o = q[k]; const i a = L->da[k], b = L->da[k + 1]; for (i j = a; j < b; j++) o += q[L->dn[j]]; r[k] = o * (1.f / (b - a + 1)); } v4 *t = q; q = r; r = t;
    if (go == L->r0) for (i k = 0; k < nd; k++){ const f d = dot(q[k] - F[k], N[k]); s[k] = 1 - L->fold[2] * ease(d, L->fold[0], L->fold[1]) + .05f * ease(-d, .0004f, .003f); }
    if (go == L->r1) for (i k = 0; k < nd; k++){ const f d = dot(q[k] - F[k], N[k]), v = s[k] - L->fold[5] * ease(d, L->fold[3], L->fold[4]) + L->lift * ease(-d, L->fold[3], L->fold[4]) + (L->npl ? F[k][3] : 0), most = 1.1f + L->lift; s[k] = v < .3f ? .3f : v > most ? most : v; }
  }
  for (i k = 0; k < L->nw1; k++) sew(L, F, N, s, k); press(L, F, N, L->nu1, L->nu);
  for (i k = nd; k < nd + L->nw1; k++) N[k] = (v4){ 0, 0, 0, 0 }; for (i k = 0; k < L->nwq; k++){ const i *c = L->wq + k * 4; const v4 m = cross(F[c[2]] - F[c[0]], F[c[3]] - F[c[1]]); N[c[0]] += m; N[c[1]] += m; N[c[2]] += m; N[c[3]] += m; } for (i k = nd; k < nd + L->nw1; k++) N[k] = unit(N[k]);
  for (i k = L->nw1; k < L->nw; k++) sew(L, F, N, s, k);
  if (C->ground[0] > 0) for (i k = 0; k < all; k++){ const f up = F[k][2] - C->ground[1]; if (up < LIES) F[k][2] = C->ground[1] + LIES * LIES / (2 * LIES - up); }      /* (what lies on the floor, folds and all, lies above it, and one layer still over the other) */
}
/* another cloth is worn over this one (both shaped): what lies beneath that is pressed in under it, and beside its edge it is no higher than cloth can rise from there. Each point is held by the nearest point of the other cloth that
   faces as it does itself (where that lies doubled, the layer turned over is not what holds it) and is no other limb's (a sleeve has nothing to do with his skirt, though it may hang before it); one that lies off to a side of it is let go */
static inline i holds(const Live *O, const v4 *N, i b, i whose, v4 m){ const i his = O->rm[b] >> 1; return (!his || !whose || his == whose) && dot(N[b], m) > .2f; }
void tuck(const Live *L, const Live *O){
  const i all = L->nd + L->nw; v4 *F = (v4 *)L->space, *by = F + 2 * all, *to = by + all; const v4 *M = F + all, *G = (v4 *)O->space, *N = G + O->nd + O->nw; const f gap = O->tuck_[0], far = O->tuck_[2]; const i turn = (i)L->now[11];
  for (i k = 0; k < all; k++) by[k] = to[k] = (v4){ 0, 0, 0, 0 };          /* (how far each is pressed in) */
  for (i k = 0; k < O->nt; k++){
    const i c = O->tw[k] >> 3, whose = O->tw[k] & 3; const v4 x = F[c], m = M[c]; i b = O->tb[c]; f l2 = holds(O, N, b, whose, m) ? far2(x, G[b]) : 1e9f;          /* from where it was last, */
    if (c < L->nd) for (i j = L->da[c]; j < L->da[c + 1]; j++){ const i q = O->tb[L->dn[j]]; if (q < 0) continue; const f e = far2(x, G[q]); if (e < l2 && holds(O, N, q, whose, m)){ l2 = e; b = q; } }          /* from where its neighbours are, */
    if (!((k + turn) & 31)) for (i q = (k + turn) % 61; q < O->nd; q += 61){ const f e = far2(x, G[q]); if (e < l2 && holds(O, N, q, whose, m)){ l2 = e; b = q; } }          /* and now and then from anywhere, */
    for (i go = 0; go < 24; go++){ i on = b; for (i j = O->da[b]; j < O->da[b + 1]; j++){ const i q = O->dn[j]; const f e = far2(x, G[q]); if (e < l2 && holds(O, N, q, whose, m)){ l2 = e; on = q; } } if (on == b) break; b = on; }          /* on to whichever neighbour is nearer */
    O->tb[c] = b; if (l2 > far * far) continue; const v4 D = x - G[b], n = N[b]; const f h = dot(D, n); f top = -gap - (O->tw[k] & 4 ? O->tuck_[3] : 0), much = 1;
    if (O->rm[b] & 1){ v4 q = { 0, 0, 0, 0 }; for (i j = O->da[b]; j < O->da[b + 1]; j++) q += G[O->dn[j]] - G[b]; const f out = -dot(D, unit(q - n * dot(q, n))); if (out > 0){ top += O->tuck_[1] * out; much = 1 - ease(out, 0, .5f * far); } }
    else much = 1 - ease(l2 - h * h, 1e-4f, 6e-4f);
    if (h > top) by[c] = n * ((h - top) * much);
  }
  for (i go = 0; go < 2; go++){          /* (no sharp step beside what is pressed in: its neighbours go along part of the way) */
    for (i k = 0; k < O->nt; k++){ const i c = O->tw[k] >> 3; if (c >= L->nd){ to[c] = by[c]; continue; } v4 o = { 0, 0, 0, 0 }; const i a = L->da[c], b = L->da[c + 1]; for (i j = a; j < b; j++) o += by[L->dn[j]]; o *= 1.f / (b - a); to[c] = dot(o, o) > dot(by[c], by[c]) ? o : by[c]; }
    v4 *t = by; by = to; to = t;
  }
  for (i k = 0; k < O->nt; k++){ const i c = O->tw[k] >> 3; F[c] -= by[c]; }
  press(L, F, M, 0, L->nu);          /* (a strip that is pressed in takes the skirt beneath it along) */
}
/* four joints' turns as one, each by its share */
static inline Turn shared(const Turn *J, const i *j, const f *w){ const Turn *T = J + j[0]; Turn o = { T->a * w[0], T->b * w[0], T->c * w[0], T->t * w[0] }; for (i k = 1; k < 4; k++) if (w[k] > 0){ T = J + j[k]; o.a += T->a * w[k]; o.b += T->b * w[k]; o.c += T->c * w[k]; o.t += T->t * w[k]; } return o; }
/* where a joint is folded right up (the inside of an elbow), two turns shared half and half all but cancel each other, and the place they came from can no longer be told: taken for what it is worth it lies metres off.
   So the more they cancel (how much is left of a little cube: all of it is told from the second number up, as good as none from the first down) the more a point keeps the place it was last given (`was`), in the ways that are lost and only in those */
static const f SHUT[3] = { .05f, .3f, .06f };
static v4 shut(Turn T, v4 was, v4 x, v4 n, f soft, v4 *m){
  const v4 A = T.a, B = T.b, D = T.c, e = x - (A * was[0] + B * was[1] + D * was[2] + T.t); v4 s0 = A * A[0] + B * B[0] + D * D[0], s1 = A * A[1] + B * B[1] + D * D[1], s2 = A * A[2] + B * B[2] + D * D[2]; s0[0] += soft; s1[1] += soft; s2[2] += soft;
  const v4 c0 = cross(s1, s2), c1 = cross(s2, s0), c2 = cross(s0, s1); const f u = 1 / dot(s0, c0); const v4 y = (v4){ dot(c0, e), dot(c1, e), dot(c2, e), 0 } * u, z = (v4){ dot(c0, n), dot(c1, n), dot(c2, n), 0 } * u; *m = (v4){ dot(A, z), dot(B, z), dot(D, z), 0 }; return was + (v4){ dot(A, y), dot(B, y), dot(D, y), 0 };
}
/* what was shaped goes to who draws it */
void give(const Cloth *C, const Live *L){
  const i nd = L->nd, all = nd + L->nw; v4 *F = (v4 *)L->space, *N = F + all, *q = N + all; const f *s = (f *)(q + 2 * all);
  if (L->skin){      /* (his joints' turns taken off again: whoever draws it puts on those he has by then) */
    Turn *J = (Turn *)q; turns(L, J); const f to = L->to[0];
    for (i a = 0; a < all; a++){
      const Turn T = shared(J, L->dj + a * 4, L->dw + a * 4); const v4 A = T.a, B = T.b, D = T.c, p = F[a] - T.t, n = N[a], bd = cross(B, D), da = cross(D, A), ab = cross(A, B); const f det = dot(A, bd), u = 1 / det;
      if (det < SHUT[1]){ F[a][3] = 2 - ease(det, SHUT[0], SHUT[1]); continue; } F[a] = (v4){ dot(bd, p), dot(da, p), dot(ab, p), 0 } * u; N[a] = (v4){ dot(bd, n), dot(da, n), dot(ab, n), 0 } * u;
    }
    for (i k = 0; k < L->nv; k++){
      const i a = L->vs[k]; const f in = L->vt[k]; f *P = L->vp + k * 3; short *M = L->vq + k * 4; v4 p, m;
      if (F[a][3] > 0) p = shut(shared(J, L->dj + a * 4, L->dw + a * 4), (v4){ P[0], -P[2], P[1], 0 } * (1 / to), F[a] - N[a] * in, N[a], (F[a][3] - 1) * SHUT[2], &m); else { p = F[a] - N[a] * in; m = N[a]; }
      p *= to; m = unit(m) * (in > 0 ? -32767.f : 32767.f); P[0] = p[0]; P[1] = p[2]; P[2] = -p[1]; M[0] = (short)m[0]; M[1] = (short)m[2]; M[2] = (short)-m[1]; M[3] = (short)(s[a] * 16383.f);
    }
    return;
  }
  for (i k = 0; k < L->nv; k++){ const i a = L->vs[k]; const f in = L->vt[k], c = s[a] * L->vk[k], w = s[a] < 1 ? s[a] : 1; const v4 n = N[a], p = F[a] - n * in, m = in > 0 ? -n : n; f *P = L->vp + k * 3, *M = L->vn + k * 3; if (L->to[0] > 0){ P[0] = (p[0] - L->to[1]) * L->to[0]; P[1] = (p[2] - L->to[3]) * L->to[0]; P[2] = (L->to[2] - p[1]) * L->to[0]; M[0] = m[0]; M[1] = m[2]; M[2] = -m[1]; } else { put(P, p); put(M, m); } f *o = L->vc + k * 3; o[0] = c; o[1] = c * (1 - .35f * (1 - w)); o[2] = c * (1 - .9f * (1 - w)); }      /* (the shade in a fold is a little warmer than the cloth) */
}
void draw(const Cloth *C, const Live *L){ shape(C, L); give(C, L); }
