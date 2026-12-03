/* ============================================================================
   Mixtures & Spectral Lab: extra math for modules 8-10 (spectral clustering,
   normalized cuts and random walks, biclustering). Extends MX; node-testable.
   ========================================================================= */
(function (root) {
  'use strict';
  var M = (typeof module !== 'undefined' && module.exports) ? require('./model.js') : root.MX;

  /* symmetric weight matrix from an edge list [{i, j, w}] on n nodes (zero diagonal; a repeated edge keeps the last weight) */
  M.graphW = function (n, edges) {
    var W = M.zeros(n, n);
    edges.forEach(function (e) { if (e.i !== e.j) { W[e.i][e.j] = e.w; W[e.j][e.i] = e.w; } });
    return W;
  };

  /* number of eigenvalues with |lambda| <= tol */
  M.zeroCount = function (vals, tol) {
    tol = tol === undefined ? 1e-9 : tol;
    return vals.filter(function (v) { return Math.abs(v) <= tol; }).length;
  };

  /* two unit-weight triangles {0,1,2} and {3,4,5} joined by one bridge edge 2-3 of weight eps */
  M.bridgeW = function (eps) {
    var e = [[0, 1], [0, 2], [1, 2], [3, 4], [3, 5], [4, 5]].map(function (p) { return { i: p[0], j: p[1], w: 1 }; });
    if (eps > 0) e.push({ i: 2, j: 3, w: eps });
    return M.graphW(6, e);
  };

  /* Fiedler pair of the unnormalized Laplacian: { lambda2, vec }.
     If lambda2 is (numerically) 0, the null space is degenerate and the solver may return any basis of it;
     we then return the unit vector in span{u1, u2} orthogonal to the constant vector.
     Sign convention: vec[0] >= 0. */
  M.fiedler = function (W) {
    var E = M.eigSym(M.laplacian(W, 'unnorm')), v = E.vecs[1].slice();
    if (Math.abs(E.vals[1]) < 1e-10) {
      var a = E.vecs[0], b = E.vecs[1], ca = M.sum(a), cb = M.sum(b);
      v = a.map(function (x, i) { return cb * x - ca * b[i]; });
      var nv = Math.sqrt(M.dot(v, v)); if (nv > 0) v = v.map(function (x) { return x / nv; });
    }
    if (v[0] < 0) v = v.map(function (x) { return -x; });
    return { lambda2: E.vals[1], vec: v, vals: E.vals };
  };

  /* first-order perturbation estimate of lambda2 for bridgeW(eps): f = (1_A - 1_B)/sqrt(6), lambda2 ~ eps (f_2 - f_3)^2 = 2 eps / 3 */
  M.bridgeLambda2Approx = function (eps) { return 2 * eps / 3; };

  /* best two-way splits by brute force: { minCut, minNcut } (entries as in M.bipartitions: { z, cut, ncut }) */
  M.bestBipartitions = function (W) {
    var all = M.bipartitions(W), mc = all[0], mn = all[0];
    all.forEach(function (b) { if (b.cut < mc.cut - 1e-12) mc = b; if (b.ncut < mn.ncut - 1e-12) mn = b; });
    return { minCut: mc, minNcut: mn, all: all };
  };

  /* one random-walk step from node i using a uniform number u in [0,1): next node ~ P[i] (P = D^-1 W) */
  M.walkStep = function (P, i, u) {
    var c = 0, row = P[i];
    for (var j = 0; j < row.length; j++) { c += row[j]; if (u < c) return j; }
    for (j = row.length - 1; j >= 0; j--) if (row[j] > 0) return j;
    return i;
  };
  /* simulate `steps` steps from `start`; returns the visited path (length steps + 1) */
  M.simulateWalk = function (W, start, steps, seed) {
    var P = M.transition(W), r = M.rng(seed || 1), path = [start], i = start;
    for (var t = 0; t < steps; t++) { i = M.walkStep(P, i, r()); path.push(i); }
    return path;
  };
  /* leave statistics of a path for side A: fromA = steps starting in A, leaves = steps A -> not A, rate = leaves / fromA */
  M.walkStats = function (path, inA) {
    var fromA = 0, leaves = 0;
    for (var t = 0; t + 1 < path.length; t++) if (inA[path[t]]) { fromA++; if (!inA[path[t + 1]]) leaves++; }
    return { fromA: fromA, leaves: leaves, rate: fromA ? leaves / fromA : 0 };
  };

  /* ordinary clustering of the rows of A with K-means: { z, mu, sse } */
  M.rowsKmeans = function (A, K, seed) {
    var km = M.kmeans(A, K, { seed: seed || 1, restarts: 12 });
    return { z: km.z, mu: km.mu, sse: km.J };
  };
  /* total sum of squares around the grand mean */
  M.totalSS = function (A) {
    var n = 0, s = 0; A.forEach(function (r) { r.forEach(function (a) { s += a; n++; }); });
    var m = s / n, t = 0; A.forEach(function (r) { r.forEach(function (a) { t += (a - m) * (a - m); }); });
    return t;
  };
  /* row-assignment costs for row i of A given column labels cz and block means theta:
     cost_k = sum_j (A_ij - theta[k][cz_j])^2 */
  M.rowCosts = function (A, i, cz, theta) {
    return theta.map(function (th) { var e = 0; A[i].forEach(function (a, j) { var d = a - th[cz[j]]; e += d * d; }); return e; });
  };
  /* permutation that sorts indices by label, then by key ascending, then by index */
  M.clusterOrder = function (labels, key) {
    return M.range(labels.length).sort(function (a, b) { return labels[a] - labels[b] || (key ? key[a] - key[b] : 0) || a - b; });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(this);
