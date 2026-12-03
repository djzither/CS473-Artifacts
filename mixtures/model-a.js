/* ============================================================================
   Mixtures lab, modules 1-3: extra math (no DOM). Extends window.MX / module.exports.
   ========================================================================= */
(function (root) {
  'use strict';
  var M = (typeof module !== 'undefined' && module.exports) ? require('./model.js') : root.MX;

  /* mixture density p(x) = sum_k pi_k N(x | mu_k, S_k) for a 2-D GMM */
  M.gmmPdf = function (x, P) {
    var s = 0;
    for (var k = 0; k < P.pi.length; k++) s += P.pi[k] * M.mvn(x, P.mu[k], P.S[k]);
    return s;
  };

  /* every ingredient of one point's responsibilities in a 2-D GMM:
     maha_k = (x - mu_k)^T S_k^-1 (x - mu_k), det_k = |S_k|,
     dens_k = N(x | mu_k, S_k), num_k = pi_k dens_k, den = sum_k num_k, r_k = num_k / den */
  M.respDetail = function (x, P) {
    var K = P.pi.length, out = { maha: [], det: [], dens: [], num: [], den: 0, r: [] };
    for (var k = 0; k < K; k++) {
      var m = M.maha2(x, P.mu[k], P.S[k]), d = M.det2(P.S[k]);
      var dens = Math.exp(-0.5 * m) / (2 * Math.PI * Math.sqrt(d));
      out.maha.push(m); out.det.push(d); out.dens.push(dens); out.num.push(P.pi[k] * dens);
    }
    out.den = M.sum(out.num);
    out.r = out.num.map(function (v) { return out.den > 0 ? v / out.den : 1 / K; });
    return out;
  };

  /* same for a 1-D mixture P1 = { pi, mu, v } */
  M.respDetail1 = function (x, P) {
    var dens = P.mu.map(function (m, k) { return M.npdf(x, m, P.v[k]); });
    var num = dens.map(function (d, k) { return P.pi[k] * d; }), den = M.sum(num);
    return { dens: dens, num: num, den: den, r: num.map(function (v) { return v / den; }) };
  };

  /* trapezoid integral of a 1-D function on [a, b] with n panels */
  M.integrate = function (f, a, b, n) {
    n = n || 2000; var h = (b - a) / n, s = 0.5 * (f(a) + f(b));
    for (var i = 1; i < n; i++) s += f(a + i * h);
    return s * h;
  };

  /* the hand-calculation toy problem used in Module 3 */
  M.EM_TOY = { x: [1, 2, 3, 6, 7, 9], init: { pi: [0.5, 0.5], mu: [2, 5], v: [1, 1] } };

  /* run n full EM iterations on a 1-D mixture; returns [{P, ll}] with entry 0 = start */
  M.em1Trace = function (x, P, n) {
    var out = [{ P: P, ll: M.gmm1LL(x, P) }];
    for (var i = 0; i < n; i++) {
      var E = M.gmm1E(x, P); P = M.gmm1M(x, E.R);
      out.push({ P: P, ll: M.gmm1LL(x, P) });
    }
    return out;
  };

  /* K-means decision rule between two centroids is linear:
     ||x - a||^2 < ||x - b||^2  <=>  2 (b - a)^T x < ||b||^2 - ||a||^2.  Returns {w, c} with w^T x = c on the boundary. */
  M.bisector = function (a, b) {
    return { w: [2 * (b[0] - a[0]), 2 * (b[1] - a[1])], c: (b[0] * b[0] + b[1] * b[1]) - (a[0] * a[0] + a[1] * a[1]) };
  };

  /* best one-to-one relabelling of predicted clusters z (0..K-1) onto true labels y (0..C-1).
     Returns { map: map[k] = matched true label (or a fresh label >= C), z: relabelled, acc } */
  M.alignLabels = function (z, y, K) {
    var C = 0; y.forEach(function (v) { C = Math.max(C, v + 1); });
    var L = Math.max(K, C), cnt = M.zeros(K, L), best = -1, bestMap = null;
    z.forEach(function (v, i) { cnt[v][y[i]]++; });
    (function perm(arr, l) {
      if (l === K) { var c = 0; for (var k = 0; k < K; k++) c += cnt[k][arr[k]]; if (c > best) { best = c; bestMap = arr.slice(0, K); } return; }
      for (var i = l; i < arr.length; i++) { var t = arr[l]; arr[l] = arr[i]; arr[i] = t; perm(arr, l + 1); t = arr[l]; arr[l] = arr[i]; arr[i] = t; }
    })(M.range(L), 0);
    return { map: bestMap, z: z.map(function (v) { return bestMap[v]; }), acc: best / z.length };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(this);
