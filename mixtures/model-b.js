/* ============================================================================
   Mixtures lab, modules 4-7: extra math (no DOM). Extends window.MX / model.js.
   ========================================================================= */
(function (root) {
  'use strict';
  var M = (typeof module !== 'undefined' && module.exports) ? require('./model.js') : root.MX;

  /* ---------- Module 4: K-means vs restricted EM from the same initial means ---------- */
  /* One K-means iteration history: [{mu, z, J}], entry 0 = assignment to the initial means. */
  M.kmRun = function (X, mu0, iters) {
    var mu = mu0.map(function (m) { return m.slice(); }), hist = [], z = null;
    for (var it = 0; it < (iters || 100); it++) {
      var z2 = M.kmAssign(X, mu), same = z && z2.every(function (v, i) { return v === z[i]; });
      z = z2;
      hist.push({ mu: mu.map(function (m) { return m.slice(); }), z: z.slice(), J: M.kmCost(X, z, mu) });
      if (same) break;
      mu = M.kmUpdate(X, z, mu.length, mu);
    }
    return hist;
  };
  /* EM with optional restrictions.
     opt.identity: covariances fixed at sigma^2 I (else full, re-estimated)
     opt.sigma:    the sigma for identity (also the starting spread when identity is off)
     opt.equalPi:  pi_k = 1/K always
     opt.hard:     one-hot responsibilities (argmax of the log joint)
     returns hist [{P, R, ll, z}] where entry t holds the E-step computed with the params of iteration t */
  M.emRun = function (X, mu0, opt) {
    opt = opt || {};
    var K = mu0.length, s2 = (opt.sigma || 1) * (opt.sigma || 1);
    var P = { K: K, pi: M.range(K).map(function () { return 1 / K; }), mu: mu0.map(function (m) { return m.slice(); }), S: M.range(K).map(function () { return [[s2, 0], [0, s2]]; }) };
    var hist = [];
    for (var it = 0; it < (opt.iters || 150); it++) {
      var E = M.gmmE(X, P, { hard: !!opt.hard });
      hist.push({ P: P, R: E.R, ll: E.ll, z: E.R.map(M.argmax) });
      var Pn = M.gmmM(X, E.R, { cov: opt.identity ? 'fixed' : 'full', fixedVar: s2, equalPi: !!opt.equalPi, reg: 1e-3 }, P);
      var ch = 0;
      for (var k = 0; k < K; k++) ch = Math.max(ch, Math.abs(Pn.mu[k][0] - P.mu[k][0]), Math.abs(Pn.mu[k][1] - P.mu[k][1]), Math.abs(Pn.pi[k] - P.pi[k]),
        Math.abs(Pn.S[k][0][0] - P.S[k][0][0]), Math.abs(Pn.S[k][0][1] - P.S[k][0][1]), Math.abs(Pn.S[k][1][1] - P.S[k][1][1]));
      P = Pn;
      if (ch < 1e-10) { var E2 = M.gmmE(X, P, { hard: !!opt.hard }); hist.push({ P: P, R: E2.R, ll: E2.ll, z: E2.R.map(M.argmax) }); break; }
    }
    return hist;
  };
  /* fraction of points with the same cluster index (no relabelling: both runs start from the same means) */
  M.agreement = function (z1, z2) { var c = 0; z1.forEach(function (v, i) { if (v === z2[i]) c++; }); return c / z1.length; };
  /* soft responsibilities with shared sigma^2 I and equal weights: softmax(-d_k^2 / (2 sigma^2)) */
  M.softAssign = function (x, mu, sigma) {
    var a = mu.map(function (m) { return -M.sqd(x, m) / (2 * sigma * sigma); }), l = M.logsumexp(a);
    return a.map(function (v) { return Math.exp(v - l); });
  };
  /* sum_n log p(x_n, z_n | theta) for hard z, Sigma = sigma^2 I, pi = 1/K. Equals -J/(2 sigma^2) - N (D/2) log(2 pi sigma^2) - N log K. */
  M.hardObjective = function (X, z, mu, sigma) {
    var K = mu.length, S = [[sigma * sigma, 0], [0, sigma * sigma]], s = 0;
    X.forEach(function (x, n) { s += Math.log(1 / K) + M.mvnlog(x, mu[z[n]], S); });
    return s;
  };

  /* ---------- Module 5: covariance ---------- */
  /* clamp the off-diagonal so [[a,b],[b,c]] stays positive definite: |b| <= (1 - margin) sqrt(ac) */
  M.clampCov = function (a, b, c, margin) {
    var lim = (1 - (margin === undefined ? 0.02 : margin)) * Math.sqrt(Math.max(a, 0) * Math.max(c, 0));
    return Math.max(-lim, Math.min(lim, b));
  };
  /* Sigma = R(theta) diag(l1, l2) R(theta)^T */
  M.covFromEig = function (l1, l2, theta) {
    var c = Math.cos(theta), s = Math.sin(theta);
    return [[l1 * c * c + l2 * s * s, (l1 - l2) * c * s], [(l1 - l2) * c * s, l1 * s * s + l2 * c * c]];
  };
  /* three clusters with different sizes and orientations */
  M.covData = function (seed) {
    var r = M.rng(seed || 4), X = [], y = [];
    var C = [{ mu: [-2, 1.2], S: M.covFromEig(1.3, 0.06, 0.5), n: 70 }, { mu: [1.6, 1.4], S: M.covFromEig(0.25, 0.2, 0), n: 45 }, { mu: [0.3, -1.6], S: M.covFromEig(1.1, 0.08, -0.35), n: 65 }];
    C.forEach(function (c, k) { for (var i = 0; i < c.n; i++) { X.push(M.sampleMVN(r, c.mu, c.S)); y.push(k); } });
    return { X: X, y: y };
  };
  /* fit every covariance type: [{cov, P, ll, z, p, bic}] */
  M.covFits = function (X, K, seed) {
    return ['full', 'tied', 'diag', 'spherical'].map(function (cov) {
      var f = M.gmmFit(X, K, { cov: cov, seed: seed || 1, restarts: 8, reg: 1e-4 }), p = M.nParams(K, 2, cov);
      return { cov: cov, P: f.P, ll: f.ll, z: f.z, p: p, bic: M.bic(f.ll, p, X.length) };
    });
  };

  /* ---------- Module 6: label switching and model selection ---------- */
  /* reverse the component order of a 1-D GMM (for K = 2, the label swap) */
  M.swap1 = function (P) { return { pi: P.pi.slice().reverse(), mu: P.mu.slice().reverse(), v: P.v.slice().reverse() }; };
  /* per-component posterior mean of mu over samples (as labelled) */
  M.sampleMeans = function (samples) {
    var K = samples[0].mu.length, m = M.zeros(K);
    samples.forEach(function (s) { for (var k = 0; k < K; k++) m[k] += s.mu[k] / samples.length; });
    return m;
  };
  /* number of label switches in a K = 2 trace (sign changes of mu_1 - mu_2) */
  M.countSwitches = function (samples) {
    var c = 0; for (var i = 1; i < samples.length; i++) if ((samples[i].mu[0] < samples[i].mu[1]) !== (samples[i - 1].mu[0] < samples[i - 1].mu[1])) c++; return c;
  };
  /* maximum-likelihood 1-D GMM by EM, quantile initialisation plus random restarts */
  M.gmm1Fit = function (x, K, opt) {
    opt = opt || {};
    var r = M.rng(opt.seed || 5), N = x.length, srt = x.slice().sort(function (a, b) { return a - b; });
    var mx = M.sum(x) / N, vx = M.sum(x.map(function (v) { return (v - mx) * (v - mx); })) / N, best = null;
    for (var t = 0; t < (opt.restarts || 6); t++) {
      var P = { pi: M.range(K).map(function () { return 1 / K; }),
        mu: M.range(K).map(function (k) { return t === 0 ? srt[Math.min(N - 1, Math.floor((k + 0.5) * N / K))] : x[Math.floor(r() * N)]; }),
        v: M.range(K).map(function () { return vx / K; }) }, prev = -Infinity, E;
      for (var it = 0; it < 400; it++) {
        E = M.gmm1E(x, P);
        if (Math.abs(E.ll - prev) < 1e-9) break;
        prev = E.ll; P = M.gmm1M(x, E.R, { reg: 1e-3 * vx });
      }
      var ll = M.gmm1LL(x, P);
      if (!best || ll > best.ll) best = { P: P, ll: ll };
    }
    best.p = 3 * K - 1; best.bic = M.bic(best.ll, best.p, N);
    return best;
  };
  /* log p(x_n | theta_s) for every sample s (used to show one point's WAIC contribution) */
  M.pointLogLiks = function (xn, samples) {
    return samples.map(function (s) { return M.logsumexp(s.mu.map(function (m, k) { return Math.log(s.pi[k]) + M.nlogpdf(xn, m, s.v[k]); })); });
  };

  /* ---------- Module 7: mixtures of Bernoullis ---------- */
  /* every quantity for one binary vector x under P = {pi, mu}:
     lik[k] = prod_d mu_kd^x_d (1-mu_kd)^(1-x_d); joint[k] = pi_k lik[k]; px = sum_k joint[k]; R[k] = joint[k]/px */
  M.bmmPost = function (x, P) {
    var lik = P.mu.map(function (m) { return M.bernLik(x, m).lik; });
    var joint = lik.map(function (l, k) { return P.pi[k] * l; }), px = M.sum(joint);
    return { lik: lik, joint: joint, px: px, R: joint.map(function (j) { return j / px; }) };
  };
  /* covariance between features a, b implied by the mixture: E[x_a x_b] - E[x_a] E[x_b]
     with E[x_a] = sum_k pi_k mu_ka and E[x_a x_b] = sum_k pi_k mu_ka mu_kb (a != b) */
  M.bmmCov = function (P, a, b) {
    var ea = 0, eb = 0, eab = 0;
    P.mu.forEach(function (m, k) { ea += P.pi[k] * m[a]; eb += P.pi[k] * m[b]; eab += P.pi[k] * m[a] * m[b]; });
    return { ea: ea, eb: eb, eab: eab, cov: eab - ea * eb };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(this);
