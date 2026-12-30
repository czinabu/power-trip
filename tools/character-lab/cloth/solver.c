/* CLOTH. Every garment is a net of points with the weight of the cloth between them. In each small step a point falls, meets the air, and is
   then put back where the threads allow it: threads hardly stretch, squares shear easily, a bend costs a little, and nothing goes into the body
   or into the layer underneath. (Extended position based dynamics with many small steps: Macklin and others, 2016 and 2019.)
   Metres, kilograms, seconds. Everything lives in arrays the caller owns, so the same file runs in the lab (gcc) and in a browser (wasm32). */
#include <stdint.h>
#ifdef __wasm__
#define SQRT __builtin_sqrtf
#define ABS __builtin_fabsf
#else
#include <math.h>
#define SQRT sqrtf
#define ABS fabsf
#endif
typedef float f; typedef int32_t i;
typedef struct {
  i n;  f *x, *p, *v, *w;                    /* points: where, where before, speed, one over the weight (0: held) */
  i ne; i *e; f *el, *ea;                    /* threads: two points, length (below 0: they may not come nearer than that, and are free beyond), give (0: none) */
  i nb; i *b; f *bk, *ba;                    /* bends: three points in a row, their shares, give */
  f *h0, *h1, *leash;                        /* where his body would carry each point at the start and the end of the frame, and how far it may be from there (below 0: anywhere) */
  i nq; f *q0, *q1, *m0, *m1, *qr;           /* his skin: points and which way it faces, at the start and the end of the frame; how thick what he wears there is */
  i *qa, *qn, *qe;                           /* the neighbours of each of them (from, list), and whether it lies on the edge of its patch */
  i nr; i *near; f *thick;                   /* patches a point can lie on (nr to a point): the nearest place on each (below 0: never), and how far off it stays */
  i nc; i *c; f *ct;                         /* layers: point, its nearest point on the other cloth, 1 over it or -1 under it (2, -2: only the point gives way, the other cloth leads); how far apart */
  i *va, *vn, *ta, *tn, *t;                  /* the cloth's own neighbours and triangles about each point (from, list), and the triangles, facing out */
  i ns; i *s; f self[4];                     /* cloth on itself: two points that may meet and which of its sides do (1: outside to outside, -1: inside to inside); how far apart they stay, how far aside they still count, the most one small step may move them, and from how far */
  f *m;                                      /* room for which way the cloth faces at each point */
  f *air;                                    /* how hard the air holds each point, squarely met: its share of the cloth's area over its weight, times the air's thickness (1/m) */
  f g[3], wind[3], drag, damp, mu, muc, relax, vmax;      /* g: the pull downwards, less what his hips push */
  f hip[3], by[3], turn[9];                  /* his hips: where they are, how far they go in the frame, and the share of their turn (one small step's) the cloth is carried round by.
                                                Speeds are as seen from his hips; how hard those push is in g (the game's moves are many times quicker than a man's, so the caller limits it) */
} Cloth;
static inline f dot(const f *a, const f *b){ return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
static inline f d2(const f *a, const f *b){ f x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; }
static inline void cross(const f *a, const f *b, f *o){ o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; }
/* the way the cloth faces at a point: its triangles taken together */
static void faces(const Cloth *C, i k, f *o){
  o[0] = o[1] = o[2] = 0; for (i j = C->ta[k]; j < C->ta[k + 1]; j++){ const i *t = C->t + C->tn[j] * 3; const f *a = C->x + t[0] * 3, *b = C->x + t[1] * 3, *c = C->x + t[2] * 3; f u[3] = { b[0] - a[0], b[1] - a[1], b[2] - a[2] }, v[3] = { c[0] - a[0], c[1] - a[1], c[2] - a[2] }, n[3]; cross(u, v, n); o[0] += n[0]; o[1] += n[1]; o[2] += n[2]; }
  f l = SQRT(dot(o, o)); if (l > 1e-12f){ l = 1 / l; o[0] *= l; o[1] *= l; o[2] *= l; }
}
void step(Cloth *C, f dt, i subs){
  const i n = C->n; f *x = C->x, *p = C->p, *v = C->v, *w = C->w; const f h = dt / subs, ih = 1 / h, ih2 = ih * ih, keep = 1 / (1 + C->damp * h);
  for (i s = 0; s < subs; s++){
    const f t = (f)(s + 1) / subs, tp = (f)s / subs, *R = C->turn, hp[3] = { C->hip[0] + C->by[0] * tp, C->hip[1] + C->by[1] * tp, C->hip[2] + C->by[2] * tp }, sh[3] = { C->by[0] / subs, C->by[1] / subs, C->by[2] / subs };
    for (i k = 0; k < n; k++) faces(C, k, C->m + k * 3);
    /* fall, and the air: it pushes on cloth by how squarely it meets it */
    for (i k = 0; k < n; k++){
      f *X = x + k * 3, *P = p + k * 3, *V = v + k * 3; P[0] = X[0]; P[1] = X[1]; P[2] = X[2];
      if (w[k] == 0 || (C->leash && C->leash[k] == 0)){ for (i a = 0; a < 3; a++) X[a] = C->h0[k * 3 + a] + (C->h1[k * 3 + a] - C->h0[k * 3 + a]) * t; continue; }
      const f o[3] = { X[0] - hp[0], X[1] - hp[1], X[2] - hp[2] }, u[3] = { V[0], V[1], V[2] }; f go[3];      /* (carried) */
      for (i a = 0; a < 3; a++){ const f *r = R + a * 3; P[a] = hp[a] + r[0] * o[0] + r[1] * o[1] + r[2] * o[2] + sh[a]; go[a] = (P[a] - X[a]) * ih; X[a] = P[a]; V[a] = r[0] * u[0] + r[1] * u[1] + r[2] * u[2]; }
      for (i a = 0; a < 3; a++) V[a] = V[a] * keep + C->g[a] * h;
      if (C->drag > 0){ const f *m = C->m + k * 3; f r[3] = { V[0] + go[0] - C->wind[0], V[1] + go[1] - C->wind[1], V[2] + go[2] - C->wind[2] }, q = dot(r, m), k2 = C->drag * h * ABS(q) * C->air[k]; k2 = k2 / (1 + k2); for (i a = 0; a < 3; a++) V[a] -= q * k2 * m[a]; }
      f s2 = dot(V, V); if (s2 > C->vmax * C->vmax){ f c = C->vmax / SQRT(s2); V[0] *= c; V[1] *= c; V[2] *= c; }
      for (i a = 0; a < 3; a++) X[a] += V[a] * h;
    }
    /* threads */
    for (i k = 0; k < C->ne; k++){
      const i a = C->e[k * 2], b = C->e[k * 2 + 1]; const f wa = C->leash && C->leash[a] == 0 ? 0 : w[a], wb = C->leash && C->leash[b] == 0 ? 0 : w[b], W = wa + wb; if (W == 0) continue; f *A = x + a * 3, *B = x + b * 3, d[3] = { B[0] - A[0], B[1] - A[1], B[2] - A[2] }; const f l = SQRT(dot(d, d)); f L = C->el[k]; if (L < 0){ L = -L; if (l >= L) continue; } if (l < 1e-9f) continue;
      const f q = (l - L) / ((W + C->ea[k] * ih2) * l); for (i j = 0; j < 3; j++){ A[j] += wa * q * d[j]; B[j] -= wb * q * d[j]; }
    }
    /* bends: three points in a row would lie in one line */
    for (i k = 0; k < C->nb; k++){
      const i *q = C->b + k * 3; const f *K = C->bk + k * 3; f *A = x + q[0] * 3, *B = x + q[1] * 3, *D = x + q[2] * 3; const f wa = C->leash && C->leash[q[0]] == 0 ? 0 : w[q[0]], wb = C->leash && C->leash[q[1]] == 0 ? 0 : w[q[1]], wd = C->leash && C->leash[q[2]] == 0 ? 0 : w[q[2]];
      const f den = 1 / (wa * K[0] * K[0] + wb * K[1] * K[1] + wd * K[2] * K[2] + C->ba[k] * ih2); for (i j = 0; j < 3; j++){ const f c = -(K[0] * A[j] + K[1] * B[j] + K[2] * D[j]) * den; A[j] += wa * K[0] * c; B[j] += wb * K[1] * c; D[j] += wd * K[2] * c; }
    }
    /* the cloth on itself: a sleeve against the chest, one side of a fold against the other */
    for (i k = 0; k < C->ns; k++){
      const i a = C->s[k * 3], b = C->s[k * 3 + 1], sg = C->s[k * 3 + 2]; f *P = x + a * 3, *Q = x + b * 3; const f l2 = d2(P, Q); if (l2 > C->self[3] * C->self[3]) continue; const f *A = C->m + a * 3, *B = C->m + b * 3; if (dot(A, B) > -.1f) continue;
      f N[3] = { (B[0] - A[0]) * sg, (B[1] - A[1]) * sg, (B[2] - A[2]) * sg }; const f nl = 1 / SQRT(dot(N, N) + 1e-12f); for (i j = 0; j < 3; j++) N[j] *= nl; const f D[3] = { P[0] - Q[0], P[1] - Q[1], P[2] - Q[2] }, d = dot(D, N); if (d >= C->self[0] || l2 - d * d > C->self[1] * C->self[1]) continue;
      const f wa = C->leash && C->leash[a] == 0 ? 0 : w[a], wb = C->leash && C->leash[b] == 0 ? 0 : w[b], W = wa + wb; if (W == 0) continue; f q = C->self[0] - d; if (q > C->self[2]) q = C->self[2]; f sn = 0; for (i j = 0; j < 3; j++) sn += ((P[j] - p[a * 3 + j]) - (Q[j] - p[b * 3 + j])) * N[j]; const f in = sn < 0 ? -sn : 0, old = q > in ? q - in : 0; q /= W;
      for (i j = 0; j < 3; j++){ P[j] += N[j] * q * wa; Q[j] -= N[j] * q * wb; p[a * 3 + j] += N[j] * old * wa / W; p[b * 3 + j] -= N[j] * old * wb / W; }
    }
    /* one layer on another: the point against the triangle it lies over, both give way by their weight */
    for (i k = 0; k < C->nc; k++){
      const i a = C->c[k * 3]; i b = C->c[k * 3 + 1]; const i how = C->c[k * 3 + 2], alone = how > 1 || how < -1; const f sg = how > 0 ? 1 : -1; f *P = x + a * 3; f best = d2(P, x + b * 3); for (i go = 0; go < 24; go++){ i to = b; for (i j = C->va[b]; j < C->va[b + 1]; j++){ const f d = d2(P, x + C->vn[j] * 3); if (d < best){ best = d; to = C->vn[j]; } } if (to == b) break; b = to; } C->c[k * 3 + 1] = b;
      if (best > .0036f) continue;
      f mb = -9, N[3] = { 0, 0, 0 }, u0 = 0, v0 = 0, w0 = 0; const i *T = 0;
      for (i j = C->ta[b]; j < C->ta[b + 1]; j++){
        const i *q = C->t + C->tn[j] * 3; const f *A = x + q[0] * 3, *B = x + q[1] * 3, *D = x + q[2] * 3; f U[3] = { B[0] - A[0], B[1] - A[1], B[2] - A[2] }, V[3] = { D[0] - A[0], D[1] - A[1], D[2] - A[2] }, R[3] = { P[0] - A[0], P[1] - A[1], P[2] - A[2] }, M[3]; cross(U, V, M); const f m2 = dot(M, M); if (m2 < 1e-16f) continue;
        f c1[3], c2[3]; cross(U, R, c1); cross(R, V, c2); const f g2 = dot(c1, M) / m2, g1 = dot(c2, M) / m2, g0 = 1 - g1 - g2; f m = g0 < g1 ? g0 : g1; m = m < g2 ? m : g2; if (m > mb){ mb = m; T = q; u0 = g0; v0 = g1; w0 = g2; const f l = 1 / SQRT(m2); N[0] = M[0] * l; N[1] = M[1] * l; N[2] = M[2] * l; }
      }
      if (!T || mb < -.02f) continue;
      if (alone && dot(C->m + a * 3, N) < .2f) continue;      /* (turned over or crumpled: nothing to go by) */
      f *A = x + T[0] * 3, *B = x + T[1] * 3, *D = x + T[2] * 3; f R[3]; for (i j = 0; j < 3; j++) R[j] = P[j] - (A[j] * u0 + B[j] * v0 + D[j] * w0); const f d = dot(R, N) * sg, th = C->ct[k]; if (d >= th || d < -.05f) continue;
      const f wp = C->leash && C->leash[a] == 0 ? 0 : w[a], wa = alone || (C->leash && C->leash[T[0]] == 0) ? 0 : w[T[0]], wb = alone || (C->leash && C->leash[T[1]] == 0) ? 0 : w[T[1]], wd = alone || (C->leash && C->leash[T[2]] == 0) ? 0 : w[T[2]], W = wp + wa * u0 * u0 + wb * v0 * v0 + wd * w0 * w0; if (W == 0) continue;
      const f q = (th - d) / W; f F[3] = { N[0] * sg * q, N[1] * sg * q, N[2] * sg * q }, S[3];
      for (i j = 0; j < 3; j++) S[j] = (P[j] - p[a * 3 + j]) - ((A[j] - p[T[0] * 3 + j]) * u0 + (B[j] - p[T[1] * 3 + j]) * v0 + (D[j] - p[T[2] * 3 + j]) * w0);
      const f sn = dot(S, N), in = sn * sg < 0 ? -sn * sg : 0, old = th - d > in ? (th - d - in) / (th - d) : 0;      /* (what lay too deep before this step comes out without gaining speed) */
      for (i j = 0; j < 3; j++){ const f z = F[j] * old; p[a * 3 + j] += wp * z; p[T[0] * 3 + j] -= wa * u0 * z; p[T[1] * 3 + j] -= wb * v0 * z; p[T[2] * 3 + j] -= wd * w0 * z; S[j] -= N[j] * sn; }
      const f sl = SQRT(dot(S, S)), lim = C->muc * (th - d); if (sl > 1e-9f){ const f r = (sl < lim ? 1 : lim / sl) / W; for (i j = 0; j < 3; j++) F[j] -= S[j] * r; }      /* they rub on each other */
      for (i j = 0; j < 3; j++){ P[j] += wp * F[j]; A[j] -= wa * u0 * F[j]; B[j] -= wb * v0 * F[j]; D[j] -= wd * w0 * F[j]; }
    }
    /* his body: out of his skin along the way it faces, and it holds what lies on it by rubbing */
    for (i k = 0; k < n; k++){
      if (w[k] == 0 || (C->leash && C->leash[k] == 0)) continue;
      f *X = x + k * 3, *P = p + k * 3, G[3]; { const f o[3] = { P[0] - hp[0] - sh[0], P[1] - hp[1] - sh[1], P[2] - hp[2] - sh[2] }; for (i a = 0; a < 3; a++) G[a] = P[a] - (hp[a] + R[a] * o[0] + R[3 + a] * o[1] + R[6 + a] * o[2]); }      /* (G: how far it was carried in this step) */
      for (i r = 0; r < C->nr; r++){
        i b = C->near[k * C->nr + r]; if (b < 0) continue; f Q[3]; const f *a0 = C->q0 + b * 3, *a1 = C->q1 + b * 3; for (i j = 0; j < 3; j++) Q[j] = a0[j] + (a1[j] - a0[j]) * t; f best = d2(X, Q);
        for (i go = 0; go < 12; go++){ i to = b; for (i j = C->qa[b]; j < C->qa[b + 1]; j++){ const i c = C->qn[j]; f R[3]; a0 = C->q0 + c * 3; a1 = C->q1 + c * 3; for (i z = 0; z < 3; z++) R[z] = a0[z] + (a1[z] - a0[z]) * t; const f d = d2(X, R); if (d < best){ best = d; to = c; Q[0] = R[0]; Q[1] = R[1]; Q[2] = R[2]; } } if (to == b) break; b = to; }
        C->near[k * C->nr + r] = b; if (C->qe[b] || best > .03f) continue; const f th = C->thick[k * C->nr + r] + C->qr[b];
        f N[3]; for (i j = 0; j < 3; j++) N[j] = C->m0[b * 3 + j] + (C->m1[b * 3 + j] - C->m0[b * 3 + j]) * t; const f nl = 1 / SQRT(dot(N, N) + 1e-12f); for (i j = 0; j < 3; j++) N[j] *= nl;
        f R[3] = { X[0] - Q[0], X[1] - Q[1], X[2] - Q[2] }; const f d = dot(R, N), deep = th - d; if (deep <= 0 || deep > .10f) continue;
        f S[3]; for (i j = 0; j < 3; j++) S[j] = (X[j] - P[j]) - ((C->q1[b * 3 + j] - C->q0[b * 3 + j]) * (t - tp) - G[j]);
        const f sn = dot(S, N), in = sn < 0 ? -sn : 0, old = deep > in ? deep - in : 0; for (i j = 0; j < 3; j++){ X[j] += N[j] * deep; P[j] += N[j] * old; S[j] -= N[j] * sn; }
        const f sl = SQRT(dot(S, S)), lim = C->mu * deep; if (sl > 1e-9f){ const f q = sl < lim ? 1 : lim / sl; for (i j = 0; j < 3; j++) X[j] -= S[j] * q; }
      }
      if (C->leash && C->leash[k] > 0){ f H[3], d[3]; for (i j = 0; j < 3; j++){ H[j] = C->h0[k * 3 + j] + (C->h1[k * 3 + j] - C->h0[k * 3 + j]) * t; d[j] = X[j] - H[j]; } const f l = SQRT(dot(d, d)), L = C->leash[k]; if (l > L){ const f q = L / l; for (i j = 0; j < 3; j++) X[j] = H[j] + d[j] * q; } }
    }
    for (i k = 0; k < n; k++){ f *X = x + k * 3, *P = p + k * 3, *V = v + k * 3; for (i a = 0; a < 3; a++) V[a] = (X[a] - P[a]) * ih; }
  }
  /* the threads rub in the weave: a little of each point's speed goes to its neighbours' (only once a frame) */
  if (C->relax > 0) for (i k = 0; k < n; k++){ const i a = C->va[k], b = C->va[k + 1]; if (b == a || w[k] == 0) continue; f m[3] = { 0, 0, 0 }; for (i j = a; j < b; j++) for (i z = 0; z < 3; z++) m[z] += v[C->vn[j] * 3 + z]; for (i z = 0; z < 3; z++) v[k * 3 + z] += (m[z] / (b - a) - v[k * 3 + z]) * C->relax; }
}
