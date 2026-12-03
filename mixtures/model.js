/* ============================================================================
   Mixtures & Spectral Clustering Lab: the math, with no DOM.
   window.MX in the browser; module.exports in node (test-math.js).

   Conventions
     points        X = [[x, y], ...]  (2-D unless stated)
     2x2 matrices  [[a, b], [b, c]]
     GMM params    P = { K, pi:[K], mu:[K][2], S:[K][2][2] }
     1-D GMM       P1 = { pi:[K], mu:[K], v:[K] }   (v = variance)
     graphs        W = symmetric N x N weight matrix, zero diagonal
   ========================================================================= */
(function (root) {
  'use strict';
  var M = {};

  /* ------------------------------------------------------------ random */
  M.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  M.randn = function (r) { var u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  /* Gamma(shape k, scale 1), Marsaglia & Tsang */
  M.gamma = function (r, k) {
    if (k < 1) { var u0 = 0; while (u0 === 0) u0 = r(); return M.gamma(r, k + 1) * Math.pow(u0, 1 / k); }
    var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      var x, v;
      do { x = M.randn(r); v = 1 + c * x; } while (v <= 0);
      v = v * v * v; var u = r();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  };
  M.dirichlet = function (r, a) { var g = a.map(function (ai) { return M.gamma(r, ai); }), s = M.sum(g); return g.map(function (x) { return x / s; }); };
  M.categorical = function (r, p) { var u = r() * M.sum(p), c = 0; for (var i = 0; i < p.length; i++) { c += p[i]; if (u < c) return i; } return p.length - 1; };
  M.shuffle = function (a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  /* ------------------------------------------------------------ small helpers */
  M.sum = function (a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; };
  M.range = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; };
  M.zeros = function (n, m) { var A = []; for (var i = 0; i < n; i++) { A.push(m === undefined ? 0 : new Array(m).fill(0)); } return A; };
  M.eye = function (n) { var A = M.zeros(n, n); for (var i = 0; i < n; i++) A[i][i] = 1; return A; };
  M.argmax = function (a) { var b = 0; for (var i = 1; i < a.length; i++) if (a[i] > a[b]) b = i; return b; };
  M.argmin = function (a) { var b = 0; for (var i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; };
  M.argsort = function (a) { return M.range(a.length).sort(function (i, j) { return a[i] - a[j] || i - j; }); };
  M.logsumexp = function (a) {
    var m = -Infinity, i; for (i = 0; i < a.length; i++) if (a[i] > m) m = a[i];
    if (m === -Infinity) return m;
    var s = 0; for (i = 0; i < a.length; i++) s += Math.exp(a[i] - m);
    return m + Math.log(s);
  };
  M.sqd = function (a, b) { var s = 0; for (var i = 0; i < a.length; i++) { var d = a[i] - b[i]; s += d * d; } return s; };
  M.matmul = function (A, B) {
    var n = A.length, m = B[0].length, k = B.length, C = M.zeros(n, m);
    for (var i = 0; i < n; i++) for (var t = 0; t < k; t++) { var a = A[i][t]; if (a === 0) continue; for (var j = 0; j < m; j++) C[i][j] += a * B[t][j]; }
    return C;
  };
  M.matvec = function (A, x) { return A.map(function (r) { var s = 0; for (var j = 0; j < x.length; j++) s += r[j] * x[j]; return s; }); };
  M.dot = function (a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  M.transpose = function (A) { return A[0].map(function (_, j) { return A.map(function (r) { return r[j]; }); }); };

  /* ------------------------------------------------------------ Gaussians */
  M.npdf = function (x, mu, v) { return Math.exp(-0.5 * (x - mu) * (x - mu) / v) / Math.sqrt(2 * Math.PI * v); };
  M.nlogpdf = function (x, mu, v) { return -0.5 * (x - mu) * (x - mu) / v - 0.5 * Math.log(2 * Math.PI * v); };
  M.det2 = function (S) { return S[0][0] * S[1][1] - S[0][1] * S[1][0]; };
  M.inv2 = function (S) { var d = M.det2(S); return [[S[1][1] / d, -S[0][1] / d], [-S[1][0] / d, S[0][0] / d]]; };
  M.maha2 = function (x, mu, S) {
    var P = M.inv2(S), dx = x[0] - mu[0], dy = x[1] - mu[1];
    return P[0][0] * dx * dx + 2 * P[0][1] * dx * dy + P[1][1] * dy * dy;
  };
  M.mvnlog = function (x, mu, S) { return -0.5 * M.maha2(x, mu, S) - Math.log(2 * Math.PI) - 0.5 * Math.log(M.det2(S)); };
  M.mvn = function (x, mu, S) { return Math.exp(M.mvnlog(x, mu, S)); };
  M.isPD2 = function (S) { return S[0][0] > 0 && S[1][1] > 0 && M.det2(S) > 0; };
  /* eigen-decomposition of a symmetric 2x2: vals descending, unit vecs */
  M.eig2 = function (S) {
    var a = S[0][0], b = S[0][1], c = S[1][1];
    var tr = a + c, disc = Math.sqrt(Math.max(0, (a - c) * (a - c) / 4 + b * b));
    var l1 = tr / 2 + disc, l2 = tr / 2 - disc, v1;
    if (Math.abs(b) > 1e-12) v1 = [l1 - c, b]; else v1 = a >= c ? [1, 0] : [0, 1];
    var n = Math.hypot(v1[0], v1[1]); v1 = [v1[0] / n, v1[1] / n];
    if (v1[0] < 0 || (v1[0] === 0 && v1[1] < 0)) v1 = [-v1[0], -v1[1]];
    return { vals: [l1, l2], vecs: [v1, [-v1[1], v1[0]]], angle: Math.atan2(v1[1], v1[0]) };
  };
  /* covariance from (sigma1, sigma2, rho) */
  M.covFrom = function (s1, s2, rho) { return [[s1 * s1, rho * s1 * s2], [rho * s1 * s2, s2 * s2]]; };
  /* polyline of the k-sigma (Mahalanobis k) contour */
  M.ellipse = function (mu, S, k, n) {
    var e = M.eig2(S), a = k * Math.sqrt(Math.max(e.vals[0], 0)), b = k * Math.sqrt(Math.max(e.vals[1], 0)), u = e.vecs[0], v = e.vecs[1], out = [];
    n = n || 64;
    for (var i = 0; i <= n; i++) { var t = 2 * Math.PI * i / n, ca = a * Math.cos(t), sb = b * Math.sin(t); out.push([mu[0] + ca * u[0] + sb * v[0], mu[1] + ca * u[1] + sb * v[1]]); }
    return out;
  };
  M.sampleMVN = function (r, mu, S) {
    var l11 = Math.sqrt(S[0][0]), l21 = S[0][1] / l11, l22 = Math.sqrt(Math.max(S[1][1] - l21 * l21, 0));
    var z1 = M.randn(r), z2 = M.randn(r);
    return [mu[0] + l11 * z1, mu[1] + l21 * z1 + l22 * z2];
  };
  M.meanCov = function (X) {
    var n = X.length, m = [0, 0];
    X.forEach(function (x) { m[0] += x[0] / n; m[1] += x[1] / n; });
    var S = [[0, 0], [0, 0]];
    X.forEach(function (x) { var dx = x[0] - m[0], dy = x[1] - m[1]; S[0][0] += dx * dx / n; S[0][1] += dx * dy / n; S[1][1] += dy * dy / n; });
    S[1][0] = S[0][1];
    return { mu: m, S: S };
  };

  /* ------------------------------------------------------------ symmetric eigen (cyclic Jacobi)
     returns { vals: ascending, vecs: vecs[j] = unit eigenvector for vals[j] } */
  M.eigSym = function (A0) {
    var n = A0.length, A = A0.map(function (r) { return r.slice(); }), V = M.eye(n), i, j, k;
    var scale = 0; for (i = 0; i < n; i++) for (j = 0; j < n; j++) scale += A[i][j] * A[i][j];
    for (var sweep = 0; sweep < 80; sweep++) {
      var off = 0;
      for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
      if (off <= 1e-26 * (scale || 1)) break;
      for (var p = 0; p < n; p++) for (var q = p + 1; q < n; q++) {
        var apq = A[p][q]; if (Math.abs(apq) < 1e-300) continue;
        var theta = (A[q][q] - A[p][p]) / (2 * apq);
        var t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        var c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (k = 0; k < n; k++) { var akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
        for (k = 0; k < n; k++) { var apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
        for (k = 0; k < n; k++) { var vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    var vals = M.range(n).map(function (d) { return A[d][d]; }), order = M.argsort(vals);
    return {
      vals: order.map(function (d) { return vals[d]; }),
      vecs: order.map(function (d) {
        var v = V.map(function (r) { return r[d]; });
        /* deterministic sign: largest-magnitude entry positive (ties -> first) */
        var b = 0; for (var z = 1; z < n; z++) if (Math.abs(v[z]) > Math.abs(v[b]) + 1e-9) b = z;
        return v[b] < 0 ? v.map(function (x) { return -x; }) : v;
      })
    };
  };

  /* ------------------------------------------------------------ data sets (2-D) */
  M.DATASETS = [
    { id: 'spherical', name: 'Spherical clusters', K: 3 },
    { id: 'elliptical', name: 'Elliptical clusters', K: 3 },
    { id: 'variances', name: 'Different variances', K: 3 },
    { id: 'overlap', name: 'Overlapping clusters', K: 2 },
    { id: 'circles', name: 'Concentric circles', K: 2 },
    { id: 'moons', name: 'Two interlocking moons', K: 2 }
  ];
  M.makeData = function (id, seed, scale) {
    var r = M.rng(seed || 7), X = [], y = [], s = scale || 1;
    function blob(n, mu, S, lab) { for (var i = 0; i < n; i++) { X.push(M.sampleMVN(r, mu, S)); y.push(lab); } }
    function rot(S, ang) { var c = Math.cos(ang), sn = Math.sin(ang), R = [[c, -sn], [sn, c]]; return M.matmul(M.matmul(R, S), M.transpose(R)); }
    var n = Math.round(60 * s);
    if (id === 'spherical') {
      blob(n, [-2, -1.2], [[0.3, 0], [0, 0.3]], 0); blob(n, [2, -1.2], [[0.3, 0], [0, 0.3]], 1); blob(n, [0, 2], [[0.3, 0], [0, 0.3]], 2);
    } else if (id === 'elliptical') {
      var E = rot([[2.6, 0], [0, 0.045]], Math.PI / 6);
      blob(n, [-0.55, 0.95], E, 0); blob(n, [0, 0], E, 1); blob(n, [0.55, -0.95], E, 2);
    } else if (id === 'variances') {
      blob(Math.round(110 * s), [-1.3, 0], [[1.35, 0], [0, 1.35]], 0);
      blob(Math.round(35 * s), [1.9, 1.15], [[0.05, 0], [0, 0.05]], 1);
      blob(Math.round(35 * s), [1.9, -1.15], [[0.05, 0], [0, 0.05]], 2);
    } else if (id === 'overlap') {
      blob(Math.round(90 * s), [-0.75, -0.2], [[0.75, 0.35], [0.35, 0.6]], 0);
      blob(Math.round(90 * s), [0.85, 0.45], [[0.5, -0.2], [-0.2, 0.7]], 1);
    } else if (id === 'circles') {
      var m = Math.round(70 * s);
      for (var i = 0; i < m; i++) { var t = 2 * Math.PI * r(); var rr = 0.85 + 0.1 * M.randn(r); X.push([rr * Math.cos(t), rr * Math.sin(t)]); y.push(0); }
      for (i = 0; i < Math.round(110 * s); i++) { t = 2 * Math.PI * r(); rr = 2.3 + 0.1 * M.randn(r); X.push([rr * Math.cos(t), rr * Math.sin(t)]); y.push(1); }
    } else if (id === 'moons') {
      var mm = Math.round(85 * s);
      for (i = 0; i < mm; i++) { t = Math.PI * r(); X.push([1.6 * Math.cos(t) - 0.8 + 0.1 * M.randn(r), 1.6 * Math.sin(t) - 0.35 + 0.1 * M.randn(r)]); y.push(0); }
      for (i = 0; i < mm; i++) { t = Math.PI * r(); X.push([1.6 - 1.6 * Math.cos(t) - 0.8 + 0.1 * M.randn(r), 0.35 - 1.6 * Math.sin(t) + 0.1 * M.randn(r)]); y.push(1); }
    }
    return { X: X, y: y, K: (M.DATASETS.filter(function (d) { return d.id === id; })[0] || { K: 2 }).K, id: id };
  };

  /* ------------------------------------------------------------ K-means (any dimension) */
  M.kmAssign = function (X, mu) {
    return X.map(function (x) { var b = 0, bd = Infinity; for (var k = 0; k < mu.length; k++) { var d = M.sqd(x, mu[k]); if (d < bd) { bd = d; b = k; } } return b; });
  };
  M.kmUpdate = function (X, z, K, prev) {
    var D = X[0].length, mu = M.zeros(K, D), n = M.zeros(K);
    X.forEach(function (x, i) { n[z[i]]++; for (var d = 0; d < D; d++) mu[z[i]][d] += x[d]; });
    return mu.map(function (m, k) { return n[k] ? m.map(function (v) { return v / n[k]; }) : (prev ? prev[k].slice() : m); });
  };
  M.kmCost = function (X, z, mu) { var J = 0; X.forEach(function (x, i) { J += M.sqd(x, mu[z[i]]); }); return J; };
  M.kmeanspp = function (X, K, r) {
    var mu = [X[Math.floor(r() * X.length)].slice()];
    while (mu.length < K) {
      var d = X.map(function (x) { var b = Infinity; mu.forEach(function (m) { b = Math.min(b, M.sqd(x, m)); }); return b; });
      var tot = M.sum(d);
      mu.push(tot > 0 ? X[M.categorical(r, d)].slice() : X[Math.floor(r() * X.length)].slice());
    }
    return mu;
  };
  M.kmeans = function (X, K, opt) {
    opt = opt || {};
    var r = M.rng(opt.seed || 1), best = null, restarts = opt.restarts || 8;
    for (var t = 0; t < restarts; t++) {
      var mu = opt.init ? opt.init.map(function (m) { return m.slice(); }) : M.kmeanspp(X, K, r), z = null, it;
      for (it = 0; it < (opt.maxIter || 100); it++) {
        var z2 = M.kmAssign(X, mu);
        var same = z && z2.every(function (v, i) { return v === z[i]; });
        z = z2; mu = M.kmUpdate(X, z, K, mu);
        if (same) break;
      }
      var J = M.kmCost(X, z, mu);
      if (!best || J < best.J - 1e-12) best = { z: z, mu: mu, J: J, iters: it + 1 };
      if (opt.init) break;
    }
    return best;
  };

  /* ------------------------------------------------------------ Gaussian mixtures (2-D) */
  M.gmmLogJoint = function (X, P) {
    return X.map(function (x) { return P.mu.map(function (m, k) { return Math.log(P.pi[k]) + M.mvnlog(x, m, P.S[k]); }); });
  };
  /* E-step. opt.hard -> one-hot argmax responsibilities (still reports the true log-likelihood). */
  M.gmmE = function (X, P, opt) {
    var L = M.gmmLogJoint(X, P), ll = 0;
    var R = L.map(function (row) {
      var lse = M.logsumexp(row); ll += lse;
      if (opt && opt.hard) { var b = M.argmax(row); return row.map(function (_, k) { return k === b ? 1 : 0; }); }
      return row.map(function (v) { return Math.exp(v - lse); });
    });
    return { R: R, ll: ll, L: L };
  };
  M.gmmLL = function (X, P) { var ll = 0; M.gmmLogJoint(X, P).forEach(function (row) { ll += M.logsumexp(row); }); return ll; };
  /* M-step. opt.cov in full|tied|diag|spherical|fixed (fixed uses opt.fixedVar * I);
     opt.equalPi forces pi_k = 1/K; opt.reg is added to every diagonal. */
  M.gmmM = function (X, R, opt, prev) {
    opt = opt || {};
    var N = X.length, K = R[0].length, reg = opt.reg === undefined ? 1e-6 : opt.reg, cov = opt.cov || 'full';
    var Nk = M.zeros(K), mu = M.zeros(K, 2), S = [], k;
    for (var n = 0; n < N; n++) for (k = 0; k < K; k++) { var r = R[n][k]; Nk[k] += r; mu[k][0] += r * X[n][0]; mu[k][1] += r * X[n][1]; }
    for (k = 0; k < K; k++) {
      if (Nk[k] > 1e-10) { mu[k][0] /= Nk[k]; mu[k][1] /= Nk[k]; } else mu[k] = prev ? prev.mu[k].slice() : X[k % N].slice();
    }
    var Sk = [];
    for (k = 0; k < K; k++) {
      var s = [[0, 0], [0, 0]];
      for (n = 0; n < N; n++) { var w = R[n][k], dx = X[n][0] - mu[k][0], dy = X[n][1] - mu[k][1]; s[0][0] += w * dx * dx; s[0][1] += w * dx * dy; s[1][1] += w * dy * dy; }
      Sk.push(s);
    }
    for (k = 0; k < K; k++) {
      var T;
      if (cov === 'tied') {
        T = [[0, 0], [0, 0]]; Sk.forEach(function (s2) { T[0][0] += s2[0][0] / N; T[0][1] += s2[0][1] / N; T[1][1] += s2[1][1] / N; });
      } else if (cov === 'fixed') {
        var fv = opt.fixedVar || 1; T = [[fv, 0], [0, fv]];
      } else if (Nk[k] > 1e-10) {
        T = [[Sk[k][0][0] / Nk[k], Sk[k][0][1] / Nk[k]], [0, Sk[k][1][1] / Nk[k]]];
        if (cov === 'diag') T[0][1] = 0;
        if (cov === 'spherical') { var v = (T[0][0] + T[1][1]) / 2; T = [[v, 0], [0, v]]; }
      } else T = prev ? [[prev.S[k][0][0], prev.S[k][0][1]], [0, prev.S[k][1][1]]] : [[1, 0], [0, 1]];
      T[1][0] = T[0][1];
      if (cov !== 'fixed') { T[0][0] += reg; T[1][1] += reg; }
      S.push(T);
    }
    var pi = Nk.map(function (v) { return opt.equalPi ? 1 / K : Math.max(v / N, 1e-12); });
    return { K: K, pi: pi, mu: mu, S: S, Nk: Nk };
  };
  M.gmmInit = function (X, K, method, seed) {
    var r = M.rng(seed || 1), mc = M.meanCov(X), mu;
    if (method === 'random') mu = M.range(K).map(function () { return X[Math.floor(r() * X.length)].slice(); });
    else if (method === 'bad') {
      var lo = X.reduce(function (a, x) { return x[0] + x[1] < a[0] + a[1] ? x : a; }, X[0]);
      mu = M.range(K).map(function (k) { return [lo[0] + 0.15 * k, lo[1] + 0.1 * ((k * 7) % 3)]; });
    } else mu = M.kmeanspp(X, K, r);
    var v = (mc.S[0][0] + mc.S[1][1]) / 2;
    return { K: K, pi: M.range(K).map(function () { return 1 / K; }), mu: mu, S: M.range(K).map(function () { return [[v, 0], [0, v]]; }) };
  };
  M.gmmFit = function (X, K, opt) {
    opt = opt || {};
    var best = null, restarts = opt.restarts || 10;
    for (var t = 0; t < restarts; t++) {
      var P = opt.init || M.gmmInit(X, K, opt.method || 'kmeans++', (opt.seed || 1) * 31 + t), lls = [], E;
      for (var it = 0; it < (opt.maxIter || 300); it++) {
        E = M.gmmE(X, P, opt); lls.push(E.ll);
        if (it > 0 && Math.abs(lls[it] - lls[it - 1]) < (opt.tol || 1e-7) * Math.max(1, Math.abs(lls[it]))) break;
        P = M.gmmM(X, E.R, opt, P);
      }
      E = M.gmmE(X, P, opt);
      var res = { P: P, R: E.R, ll: E.ll, lls: lls, iters: lls.length, z: E.R.map(M.argmax) };
      if (!best || res.ll > best.ll) best = res;
      if (opt.init) break;
    }
    return best;
  };
  /* free parameters of a K-component GMM in D dims */
  M.nParams = function (K, D, cov) {
    var c = { full: K * D * (D + 1) / 2, tied: D * (D + 1) / 2, diag: K * D, spherical: K, fixed: 0 }[cov || 'full'];
    return (K - 1) + K * D + c;
  };
  M.bic = function (ll, p, N) { return -2 * ll + p * Math.log(N); };

  /* ------------------------------------------------------------ 1-D GMM (hand-calculation scale) */
  M.gmm1E = function (x, P) {
    var K = P.pi.length, ll = 0, num = [], den = [], R = [];
    x.forEach(function (xi) {
      var a = M.range(K).map(function (k) { return P.pi[k] * M.npdf(xi, P.mu[k], P.v[k]); });
      var s = M.sum(a); ll += Math.log(s); num.push(a); den.push(s); R.push(a.map(function (v) { return v / s; }));
    });
    return { R: R, ll: ll, num: num, den: den };
  };
  M.gmm1M = function (x, R, opt) {
    var K = R[0].length, N = x.length, Nk = M.zeros(K), mu = M.zeros(K), v = M.zeros(K), k;
    x.forEach(function (xi, n) { for (k = 0; k < K; k++) { Nk[k] += R[n][k]; mu[k] += R[n][k] * xi; } });
    for (k = 0; k < K; k++) mu[k] /= Nk[k];
    x.forEach(function (xi, n) { for (k = 0; k < K; k++) v[k] += R[n][k] * (xi - mu[k]) * (xi - mu[k]); });
    for (k = 0; k < K; k++) v[k] = v[k] / Nk[k] + ((opt && opt.reg) || 0);
    return { pi: Nk.map(function (a) { return a / N; }), mu: mu, v: v, Nk: Nk };
  };
  M.gmm1LL = function (x, P) { return M.gmm1E(x, P).ll; };
  M.gmm1pdf = function (t, P) { var s = 0; for (var k = 0; k < P.pi.length; k++) s += P.pi[k] * M.npdf(t, P.mu[k], P.v[k]); return s; };

  /* ------------------------------------------------------------ graphs and spectral clustering */
  M.affinity = function (X, opt) {
    opt = opt || {};
    var N = X.length, sig = opt.sigma || 0.5, W = M.zeros(N, N), D2 = M.zeros(N, N), i, j;
    for (i = 0; i < N; i++) for (j = i + 1; j < N; j++) { D2[i][j] = D2[j][i] = M.sqd(X[i], X[j]); }
    var keep = null;
    if (opt.knn) {
      keep = M.zeros(N, N);
      for (i = 0; i < N; i++) {
        var ord = M.argsort(D2[i]).filter(function (j2) { return j2 !== i; }).slice(0, opt.knn);
        ord.forEach(function (j2) { keep[i][j2] = 1; keep[j2][i] = 1; });
      }
    }
    for (i = 0; i < N; i++) for (j = i + 1; j < N; j++) {
      if (keep && !keep[i][j]) continue;
      W[i][j] = W[j][i] = Math.exp(-D2[i][j] / (2 * sig * sig));
    }
    return W;
  };
  M.degree = function (W) { return W.map(function (r) { return M.sum(r); }); };
  M.laplacian = function (W, kind) {
    var N = W.length, d = M.degree(W), L = M.zeros(N, N), i, j;
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
      if (kind === 'sym') {
        if (i === j) L[i][j] = d[i] > 0 ? 1 - W[i][i] / d[i] : 0;
        else L[i][j] = d[i] > 0 && d[j] > 0 ? -W[i][j] / Math.sqrt(d[i] * d[j]) : 0;
      } else if (kind === 'rw') {
        L[i][j] = (i === j ? (d[i] > 0 ? 1 : 0) : 0) - (d[i] > 0 ? W[i][j] / d[i] : 0);
      } else L[i][j] = (i === j ? d[i] : 0) - W[i][j];
    }
    return L;
  };
  /* f^T L f two ways: the matrix product, and 1/2 sum_ij w_ij (f_i - f_j)^2 */
  M.quadForm = function (W, f) {
    var L = M.laplacian(W, 'unnorm'), byMat = M.dot(f, M.matvec(L, f)), terms = [], half = 0;
    for (var i = 0; i < W.length; i++) for (var j = i + 1; j < W.length; j++) if (W[i][j]) { var t = W[i][j] * (f[i] - f[j]) * (f[i] - f[j]); terms.push({ i: i, j: j, w: W[i][j], t: t }); half += t; }
    return { byMatrix: byMat, byPairs: half, terms: terms };
  };
  M.components = function (W) {
    var N = W.length, lab = new Array(N).fill(-1), c = 0;
    for (var s = 0; s < N; s++) {
      if (lab[s] >= 0) continue;
      var st = [s]; lab[s] = c;
      while (st.length) { var u = st.pop(); for (var v = 0; v < N; v++) if (W[u][v] > 0 && lab[v] < 0) { lab[v] = c; st.push(v); } }
      c++;
    }
    return { labels: lab, count: c };
  };
  /* spectral clustering. opt.laplacian: 'sym' (Ng-Jordan-Weiss, rows normalized) or 'unnorm' */
  M.spectral = function (X, K, opt) {
    opt = opt || {};
    var W = opt.W || M.affinity(X, opt), kind = opt.laplacian || 'sym', L = M.laplacian(W, kind), E = M.eigSym(L);
    var U = W.map(function (_, i) { return M.range(K).map(function (k) { return E.vecs[k][i]; }); });
    var Y = U.map(function (row) { if (kind !== 'sym') return row.slice(); var n = Math.hypot.apply(null, row); return n > 0 ? row.map(function (v) { return v / n; }) : row.slice(); });
    var km = M.kmeans(Y, K, { seed: opt.seed || 3, restarts: 10 });
    return { W: W, L: L, vals: E.vals, vecs: E.vecs, U: U, Y: Y, z: km.z };
  };
  M.cut = function (W, inA) { var s = 0; for (var i = 0; i < W.length; i++) if (inA[i]) for (var j = 0; j < W.length; j++) if (!inA[j]) s += W[i][j]; return s; };
  M.vol = function (W, inA) { var d = M.degree(W), s = 0; for (var i = 0; i < W.length; i++) if (inA[i]) s += d[i]; return s; };
  /* K-way cut and normalized cut of a labelling z (Murphy: 1/2 sum_k cut(A_k, not A_k) [/ vol(A_k)]) */
  M.ncut = function (W, z, K) {
    var parts = [], cutTot = 0, ncut = 0;
    for (var k = 0; k < K; k++) {
      var inA = z.map(function (v) { return v === k; }), c = M.cut(W, inA), v = M.vol(W, inA);
      parts.push({ k: k, size: inA.filter(Boolean).length, cut: c, vol: v, ratio: v > 0 ? c / v : Infinity });
      cutTot += c / 2; ncut += v > 0 ? c / v / 2 : Infinity;
    }
    return { cut: cutTot, ncut: ncut, parts: parts };
  };
  /* every two-way split of a small graph (node N-1 is always in B, so each split appears once) */
  M.bipartitions = function (W) {
    var N = W.length, out = [];
    for (var mask = 1; mask < (1 << (N - 1)); mask++) {
      var z = M.range(N).map(function (i) { return (i < N - 1 && (mask >> i) & 1) ? 0 : 1; });
      var r = M.ncut(W, z, 2);
      out.push({ z: z, cut: r.cut, ncut: r.ncut });
    }
    return out;
  };
  M.transition = function (W) { var d = M.degree(W); return W.map(function (r, i) { return r.map(function (w) { return d[i] > 0 ? w / d[i] : 0; }); }); };
  M.stationary = function (W) { var d = M.degree(W), v = M.sum(d); return d.map(function (x) { return x / v; }); };
  /* P(walker leaves A in one step | it is in A, distributed as the stationary law) = cut(A, not A)/vol(A) */
  M.escapeProb = function (W, inA) { var v = M.vol(W, inA); return v > 0 ? M.cut(W, inA) / v : 0; };

  /* ------------------------------------------------------------ mixtures of Bernoullis */
  M.bernLik = function (x, mu) {
    var terms = x.map(function (xd, d) { return xd ? mu[d] : 1 - mu[d]; }), lik = 1, ll = 0;
    terms.forEach(function (t) { lik *= t; ll += Math.log(t); });
    return { terms: terms, lik: lik, ll: ll };
  };
  M.bmmE = function (X, P) {
    var ll = 0;
    var R = X.map(function (x) {
      var a = P.mu.map(function (m, k) { return Math.log(P.pi[k]) + M.bernLik(x, m).ll; });
      var lse = M.logsumexp(a); ll += lse;
      return a.map(function (v) { return Math.exp(v - lse); });
    });
    return { R: R, ll: ll };
  };
  /* M-step with a Beta(a, a) pseudo-count (a = 1 -> maximum likelihood); clamped away from 0 and 1 */
  M.bmmM = function (X, R, a) {
    a = a === undefined ? 1 : a;
    var K = R[0].length, D = X[0].length, N = X.length, Nk = M.zeros(K), mu = M.zeros(K, D);
    X.forEach(function (x, n) { for (var k = 0; k < K; k++) { Nk[k] += R[n][k]; for (var d = 0; d < D; d++) mu[k][d] += R[n][k] * x[d]; } });
    mu = mu.map(function (m, k) { return m.map(function (s) { var p = (s + a - 1) / (Nk[k] + 2 * a - 2); return Math.min(1 - 1e-3, Math.max(1e-3, isFinite(p) ? p : 0.5)); }); });
    return { pi: Nk.map(function (v) { return Math.max(v / N, 1e-12); }), mu: mu, Nk: Nk };
  };
  M.bmmFit = function (X, K, opt) {
    opt = opt || {};
    var best = null, D = X[0].length;
    for (var t = 0; t < (opt.restarts || 6); t++) {
      var r = M.rng((opt.seed || 1) * 97 + t);
      var P = { pi: M.range(K).map(function () { return 1 / K; }), mu: M.range(K).map(function () { return M.range(D).map(function () { return 0.25 + 0.5 * r(); }); }) };
      var lls = [], E;
      for (var it = 0; it < (opt.maxIter || 200); it++) {
        E = M.bmmE(X, P); lls.push(E.ll);
        if (it > 0 && Math.abs(lls[it] - lls[it - 1]) < 1e-8) break;
        P = M.bmmM(X, E.R, opt.a);
      }
      E = M.bmmE(X, P);
      if (!best || E.ll > best.ll) best = { P: P, R: E.R, ll: E.ll, lls: lls };
    }
    return best;
  };
  M.SHOP_ITEMS = ['Diapers', 'Baby wipes', 'Beer', 'Chips', 'Kale', 'Protein bars'];
  M.SHOP_TYPES = [
    { name: 'New parents', mu: [0.9, 0.85, 0.3, 0.25, 0.15, 0.1] },
    { name: 'Party hosts', mu: [0.05, 0.1, 0.9, 0.85, 0.1, 0.15] },
    { name: 'Gym regulars', mu: [0.05, 0.05, 0.1, 0.15, 0.8, 0.9] }
  ];
  M.makeShoppers = function (seed, n, pi) {
    var r = M.rng(seed || 5), X = [], y = [];
    pi = pi || [0.35, 0.35, 0.3];
    for (var i = 0; i < (n || 60); i++) {
      var k = M.categorical(r, pi);
      X.push(M.SHOP_TYPES[k].mu.map(function (p) { return r() < p ? 1 : 0; })); y.push(k);
    }
    return { X: X, y: y };
  };

  /* ------------------------------------------------------------ Bayesian 1-D GMM: Gibbs sampling and WAIC
     prior: pi ~ Dir(alpha), sigma_k^2 ~ IG(a0, b0), mu_k | sigma_k^2 ~ N(m0, sigma_k^2 / kappa0) */
  M.gibbs1 = function (x, K, opt) {
    opt = opt || {};
    var r = M.rng(opt.seed || 11), N = x.length, iters = opt.iters || 600;
    var mx = M.sum(x) / N, vx = M.sum(x.map(function (v) { return (v - mx) * (v - mx); })) / N;
    var pr = { alpha: opt.alpha || 1, m0: mx, k0: opt.k0 || 0.05, a0: opt.a0 || 2, b0: opt.b0 || vx * 0.5 };
    var srt = x.slice().sort(function (a, b) { return a - b; });
    var mu = M.range(K).map(function (k) { return srt[Math.min(N - 1, Math.floor((k + 0.5) * N / K))]; });
    var v = M.range(K).map(function () { return vx / K; }), pi = M.range(K).map(function () { return 1 / K; });
    var samples = [], z = new Array(N);
    for (var it = 0; it < iters; it++) {
      var Nk = M.zeros(K), sx = M.zeros(K), k, n;
      for (n = 0; n < N; n++) {
        var lp = M.range(K).map(function (j) { return Math.log(pi[j]) + M.nlogpdf(x[n], mu[j], v[j]); }), l = M.logsumexp(lp);
        z[n] = M.categorical(r, lp.map(function (a) { return Math.exp(a - l); }));
        Nk[z[n]]++; sx[z[n]] += x[n];
      }
      pi = M.dirichlet(r, Nk.map(function (c) { return c + pr.alpha; }));
      for (k = 0; k < K; k++) {
        var xb = Nk[k] ? sx[k] / Nk[k] : 0, ss = 0;
        for (n = 0; n < N; n++) if (z[n] === k) ss += (x[n] - xb) * (x[n] - xb);
        var kn = pr.k0 + Nk[k], mn = (pr.k0 * pr.m0 + Nk[k] * xb) / kn;
        var an = pr.a0 + Nk[k] / 2, bn = pr.b0 + 0.5 * ss + pr.k0 * Nk[k] * (xb - pr.m0) * (xb - pr.m0) / (2 * kn);
        v[k] = bn / M.gamma(r, an);
        mu[k] = mn + Math.sqrt(v[k] / kn) * M.randn(r);
      }
      /* optional relabelling move: the posterior is symmetric under permutations, so this is a valid
         MCMC move with acceptance probability 1. It shows what an ideal sampler would do. */
      if (opt.permute && r() < opt.permute) {
        var perm = M.shuffle(M.range(K), r);
        mu = perm.map(function (p) { return mu[p]; }); v = perm.map(function (p) { return v[p]; }); pi = perm.map(function (p) { return pi[p]; });
      }
      samples.push({ pi: pi.slice(), mu: mu.slice(), v: v.slice() });
    }
    return samples.slice(opt.burn === undefined ? Math.floor(iters / 4) : opt.burn);
  };
  /* sort each sample's components by mean: the identifiability constraint mu_1 < mu_2 < ... */
  M.orderSamples = function (samples) {
    return samples.map(function (s) {
      var o = M.argsort(s.mu);
      return { pi: o.map(function (k) { return s.pi[k]; }), mu: o.map(function (k) { return s.mu[k]; }), v: o.map(function (k) { return s.v[k]; }) };
    });
  };
  /* WAIC = -2 (lppd - p_waic), lppd = sum_n log mean_s p(x_n | theta_s), p_waic = sum_n var_s log p(x_n | theta_s) */
  M.waic = function (x, samples) {
    var S = samples.length, lppd = 0, pw = 0;
    x.forEach(function (xi) {
      var lp = samples.map(function (s) { return M.logsumexp(s.mu.map(function (m, k) { return Math.log(s.pi[k]) + M.nlogpdf(xi, m, s.v[k]); })); });
      lppd += M.logsumexp(lp) - Math.log(S);
      var m = M.sum(lp) / S, vv = 0; lp.forEach(function (a) { vv += (a - m) * (a - m); }); pw += vv / (S - 1);
    });
    return { lppd: lppd, pwaic: pw, elpd: lppd - pw, waic: -2 * (lppd - pw) };
  };
  M.mix1Data = function (seed, comps, n) {
    var r = M.rng(seed || 3), x = [];
    for (var i = 0; i < (n || 120); i++) { var k = M.categorical(r, comps.map(function (c) { return c.pi; })); x.push(comps[k].mu + Math.sqrt(comps[k].v) * M.randn(r)); }
    return x;
  };

  /* ------------------------------------------------------------ biclustering: block model fitted by alternating hard assignments
     A_ij ~ N(theta_{r_i, c_j}, s^2); minimizes SSE = sum_ij (A_ij - theta_{r_i c_j})^2 */
  M.blockMeans = function (A, rz, cz, Kr, Kc) {
    var s = M.zeros(Kr, Kc), n = M.zeros(Kr, Kc);
    A.forEach(function (row, i) { row.forEach(function (a, j) { s[rz[i]][cz[j]] += a; n[rz[i]][cz[j]]++; }); });
    return s.map(function (r, k) { return r.map(function (v, l) { return n[k][l] ? v / n[k][l] : 0; }); });
  };
  M.blockSSE = function (A, rz, cz, th) { var e = 0; A.forEach(function (row, i) { row.forEach(function (a, j) { var d = a - th[rz[i]][cz[j]]; e += d * d; }); }); return e; };
  M.bicluster = function (A, Kr, Kc, opt) {
    opt = opt || {};
    var best = null, R = A.length, C = A[0].length;
    for (var t = 0; t < (opt.restarts || 12); t++) {
      var r = M.rng((opt.seed || 1) * 131 + t);
      var rz = M.range(R).map(function () { return Math.floor(r() * Kr); }), cz = M.range(C).map(function () { return Math.floor(r() * Kc); });
      var th = M.blockMeans(A, rz, cz, Kr, Kc), prev = Infinity, sse;
      for (var it = 0; it < 50; it++) {
        rz = A.map(function (row) { return M.argmin(M.range(Kr).map(function (k) { var e = 0; row.forEach(function (a, j) { var d = a - th[k][cz[j]]; e += d * d; }); return e; })); });
        th = M.blockMeans(A, rz, cz, Kr, Kc);
        cz = M.range(C).map(function (j) { return M.argmin(M.range(Kc).map(function (l) { var e = 0; A.forEach(function (row, i) { var d = row[j] - th[rz[i]][l]; e += d * d; }); return e; })); });
        th = M.blockMeans(A, rz, cz, Kr, Kc);
        sse = M.blockSSE(A, rz, cz, th);
        if (prev - sse < 1e-9) break;
        prev = sse;
      }
      if (!best || sse < best.sse) best = { rz: rz, cz: cz, theta: th, sse: sse };
    }
    return best;
  };
  M.MOVIES = ['Alien', 'Arrival', 'Blade Runner', 'Interstellar', 'Notting Hill', 'The Notebook', 'Amélie', 'Pride & Prejudice', 'Die Hard', 'Mad Max', 'John Wick', 'Top Gun'];
  M.MOVIE_GENRE = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
  M.GENRES = ['Sci-fi', 'Romance', 'Action'];
  /* users x movies ratings (1..5) from a planted 3 x 3 block structure, rows and columns shuffled */
  M.makeRatings = function (seed, noise) {
    var r = M.rng(seed || 9), users = 15, theta = [[4.6, 1.6, 2.6], [1.5, 4.7, 1.8], [2.8, 1.4, 4.6]];
    var uz = M.range(users).map(function (i) { return i % 3; }), A = [];
    uz.forEach(function (g) {
      A.push(M.MOVIE_GENRE.map(function (c) { return Math.max(1, Math.min(5, Math.round(theta[g][c] + (noise === undefined ? 0.6 : noise) * M.randn(r)))); }));
    });
    var rp = M.shuffle(M.range(users), r), cp = M.shuffle(M.range(M.MOVIES.length), r);
    return {
      A: rp.map(function (i) { return cp.map(function (j) { return A[i][j]; }); }),
      users: rp.map(function (i) { return 'U' + (i + 1); }),
      movies: cp.map(function (j) { return M.MOVIES[j]; }),
      trueRow: rp.map(function (i) { return uz[i]; }),
      trueCol: cp.map(function (j) { return M.MOVIE_GENRE[j]; })
    };
  };

  /* ------------------------------------------------------------ cluster agreement up to relabelling */
  M.matchAccuracy = function (z, y, K) {
    var best = 0;
    (function perm(arr, l) {
      if (l === arr.length) { var c = 0; z.forEach(function (v, i) { if (arr[v] === y[i]) c++; }); best = Math.max(best, c / z.length); return; }
      for (var i = l; i < arr.length; i++) { var t = arr[l]; arr[l] = arr[i]; arr[i] = t; perm(arr, l + 1); t = arr[l]; arr[l] = arr[i]; arr[i] = t; }
    })(M.range(K), 0);
    return best;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.MX = M;
})(this);
