/* Math checks for the Mixtures & Spectral Lab.   Run:  node test-math.js */

var M = require('./model.js');
['./model-a.js', './model-b.js', './model-c.js'].forEach(function (f) { try { require(f); } catch (e) { console.log('  (could not load ' + f + ': ' + e.message + ')'); } });
var Q = require('./questions.js').build(M);
var pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (detail !== undefined ? '   -> ' + detail : '')); }
}
function close(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9); }
function randSym(r, n) { var A = M.zeros(n, n); for (var i = 0; i < n; i++) for (var j = i; j < n; j++) A[i][j] = A[j][i] = 2 * r() - 1; return A; }
function randGraph(r, n, p) { var W = M.zeros(n, n); for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (r() < p) W[i][j] = W[j][i] = 0.1 + r(); return W; }

console.log('\nLinear algebra');
(function () {
  var r = M.rng(1), worst = 0, worstO = 0;
  for (var t = 0; t < 20; t++) {
    var n = 2 + Math.floor(r() * 9), A = randSym(r, n), E = M.eigSym(A);
    E.vals.forEach(function (l, j) { var Av = M.matvec(A, E.vecs[j]); Av.forEach(function (v, i) { worst = Math.max(worst, Math.abs(v - l * E.vecs[j][i])); }); });
    for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) worstO = Math.max(worstO, Math.abs(M.dot(E.vecs[a], E.vecs[b]) - (a === b ? 1 : 0)));
    for (var k = 1; k < n; k++) if (E.vals[k] < E.vals[k - 1] - 1e-12) worst = Infinity;
  }
  ok('Jacobi eigSym: ‖Av − λv‖ < 1e-9, sorted ascending (20 random symmetric matrices)', worst < 1e-9, worst);
  ok('Jacobi eigSym: eigenvectors orthonormal', worstO < 1e-9, worstO);
  var S = [[2, 1], [1, 2]], e = M.eig2(S);
  ok('eig2([[2,1],[1,2]]) = 3, 1 with v1 = (1,1)/√2', close(e.vals[0], 3) && close(e.vals[1], 1) && close(e.vecs[0][0], Math.SQRT1_2) && close(e.vecs[0][1], Math.SQRT1_2));
  var S2 = M.covFrom(1.3, 0.6, -0.7), e2 = M.eig2(S2), J = M.eigSym(S2);
  ok('eig2 agrees with eigSym', close(e2.vals[0], J.vals[1], 1e-10) && close(e2.vals[1], J.vals[0], 1e-10));
  ok('trace = λ1 + λ2 and det = λ1 λ2', close(e2.vals[0] + e2.vals[1], S2[0][0] + S2[1][1]) && close(e2.vals[0] * e2.vals[1], M.det2(S2)));
  ok('isPD2 rejects [[1,2],[2,1]] and accepts [[4,1],[1,1]]', !M.isPD2([[1, 2], [2, 1]]) && M.isPD2([[4, 1], [1, 1]]));
})();

console.log('\nGaussians');
(function () {
  ok('mvnlog at the mean with I: −log 2π', close(M.mvnlog([0, 0], [0, 0], [[1, 0], [0, 1]]), -Math.log(2 * Math.PI)));
  var S = [[1.5, 0.4], [0.4, 0.8]], mu = [0.3, -0.2], h = 0.05, tot = 0;
  for (var x = -8; x <= 8; x += h) for (var y = -8; y <= 8; y += h) tot += M.mvn([x, y], mu, S) * h * h;
  ok('2-D Gaussian integrates to 1 (grid sum)', close(tot, 1, 1e-3), tot);
  var P1 = { pi: [0.3, 0.7], mu: [-1, 2], v: [0.5, 1.5] }, tot1 = 0;
  for (var t = -20; t <= 20; t += 0.001) tot1 += M.gmm1pdf(t, P1) * 0.001;
  ok('1-D mixture density integrates to 1 because Σπ = 1', close(tot1, 1, 1e-4), tot1);
  var pts = M.ellipse(mu, S, 2, 32), md = pts.map(function (p) { return M.maha2(p, mu, S); });
  ok('ellipse(k=2) points have Mahalanobis² = 4', md.every(function (v) { return close(v, 4, 1e-9); }));
})();

console.log('\nGMM: E-step, M-step, EM');
(function () {
  var D = M.makeData('overlap', 3), X = D.X, P = M.gmmInit(X, 2, 'kmeans++', 2), E = M.gmmE(X, P);
  ok('responsibilities: every row sums to 1', E.R.every(function (r) { return close(M.sum(r), 1, 1e-12); }));
  ok('E-step log-likelihood = gmmLL', close(E.ll, M.gmmLL(X, P), 1e-9));
  var Eh = M.gmmE(X, P, { hard: true });
  ok('hard E-step is one-hot at the argmax', Eh.R.every(function (r, n) { return M.sum(r) === 1 && r[M.argmax(E.R[n])] === 1; }));
  var lls = [], Pc = M.gmmInit(X, 3, 'bad', 1), dec = 0;
  for (var t = 0; t < 60; t++) { var Et = M.gmmE(X, Pc); lls.push(Et.ll); Pc = M.gmmM(X, Et.R, {}, Pc); }
  for (t = 1; t < lls.length; t++) dec = Math.min(dec, lls[t] - lls[t - 1]);
  ok('EM never decreases ℓ (60 iterations from a bad start, K = 3)', dec > -1e-8, dec);
  var all = true;
  M.DATASETS.forEach(function (d) {
    var Xd = M.makeData(d.id, 5).X, Pd = M.gmmInit(Xd, d.K, 'random', 4), prev = -Infinity;
    ['full', 'tied', 'diag', 'spherical'].forEach(function (cov) {
      Pd = M.gmmInit(Xd, d.K, 'random', 4); prev = -Infinity;
      for (var i = 0; i < 25; i++) { var Ei = M.gmmE(Xd, Pd); if (Ei.ll < prev - 1e-7) all = false; prev = Ei.ll; Pd = M.gmmM(Xd, Ei.R, { cov: cov }, Pd); }
    });
  });
  ok('EM monotone for full / tied / diag / spherical on all six data sets', all);
  /* M-step with one-hot responsibilities = per-class MLE */
  var R1 = D.y.map(function (y) { return [y === 0 ? 1 : 0, y === 1 ? 1 : 0]; }), Pm = M.gmmM(X, R1, { reg: 0 });
  var c0 = X.filter(function (_, i) { return D.y[i] === 0; }), mc = M.meanCov(c0);
  ok('M-step with one-hot R: μ = class mean, Σ = class MLE covariance, π = class share',
    close(Pm.mu[0][0], mc.mu[0]) && close(Pm.mu[0][1], mc.mu[1]) && close(Pm.S[0][0][1], mc.S[0][1]) && close(Pm.pi[0], c0.length / X.length));
  var Pt = M.gmmM(X, E.R, { cov: 'tied', reg: 0 }), Pf = M.gmmM(X, E.R, { reg: 0 });
  ok('tied Σ = Σ_k (N_k/N) Σ_k(full)', close(Pt.S[0][0][1], (Pf.Nk[0] * Pf.S[0][0][1] + Pf.Nk[1] * Pf.S[1][0][1]) / X.length) && close(Pt.S[0][0][0], Pt.S[1][0][0]));
  var Pdg = M.gmmM(X, E.R, { cov: 'diag', reg: 0 }), Psp = M.gmmM(X, E.R, { cov: 'spherical', reg: 0 });
  ok('diag keeps the variances and zeros the covariance', close(Pdg.S[0][0][0], Pf.S[0][0][0]) && Pdg.S[0][0][1] === 0);
  ok('spherical uses the mean of the two variances', close(Psp.S[1][0][0], (Pf.S[1][0][0] + Pf.S[1][1][1]) / 2) && close(Psp.S[1][0][0], Psp.S[1][1][1]));
  ok('equalPi forces π_k = 1/K', M.gmmM(X, E.R, { equalPi: true }).pi.every(function (p) { return close(p, 0.5); }));
  ok('nParams(K=3, D=2): full 17, tied 11, diag 14, spherical 11', M.nParams(3, 2, 'full') === 17 && M.nParams(3, 2, 'tied') === 11 && M.nParams(3, 2, 'diag') === 14 && M.nParams(3, 2, 'spherical') === 11);
  var perm = { K: 2, pi: [P.pi[1], P.pi[0]], mu: [P.mu[1], P.mu[0]], S: [P.S[1], P.S[0]] };
  ok('label switching: swapping the two components leaves ℓ unchanged', close(M.gmmLL(X, P), M.gmmLL(X, perm), 1e-9));
})();

console.log('\nK-means is a special case of EM');
(function () {
  var X = M.makeData('spherical', 8).X, init = [X[0].slice(), X[70].slice(), X[150].slice()];
  var km = M.kmeans(X, 3, { init: init });
  var P = { K: 3, pi: [1 / 3, 1 / 3, 1 / 3], mu: init.map(function (m) { return m.slice(); }), S: [0, 1, 2].map(function () { return [[1, 0], [0, 1]]; }) }, E;
  for (var t = 0; t < 100; t++) { E = M.gmmE(X, P, { hard: true }); P = M.gmmM(X, E.R, { cov: 'fixed', fixedVar: 1, equalPi: true }, P); }
  var z = E.R.map(M.argmax);
  ok('hard EM + σ²I + equal π from the same init: identical assignments to K-means', z.every(function (v, i) { return v === km.z[i]; }));
  ok('…and identical means', P.mu.every(function (m, k) { return close(m[0], km.mu[k][0], 1e-12) && close(m[1], km.mu[k][1], 1e-12); }));
  var Xo = M.makeData('overlap', 2).X, mu = [[-0.5, 0], [0.6, 0.4]], s = 0.02;
  var Es = M.gmmE(Xo, { K: 2, pi: [0.5, 0.5], mu: mu, S: [[[s, 0], [0, s]], [[s, 0], [0, s]]] }), za = M.kmAssign(Xo, mu);
  ok('soft E-step with σ² = 0.02 already matches nearest-centroid on ≥ 97% of points', Es.R.filter(function (r, i) { return M.argmax(r) === za[i]; }).length / Xo.length >= 0.97);
  var ok2 = true, r = M.rng(3);
  for (var i = 0; i < 200; i++) {
    var d1 = r() * 5, d2 = r() * 5, sig2 = 0.1 + r(), rk = 1 / (1 + Math.exp(-(d2 - d1) / (2 * sig2)));
    var E2 = M.gmmE([[Math.sqrt(d1), 0]], { K: 2, pi: [0.5, 0.5], mu: [[0, 0], [Math.sqrt(d1) - Math.sqrt(d2), 0]], S: [[[sig2, 0], [0, sig2]], [[sig2, 0], [0, sig2]]] });
    if (!close(E2.R[0][0], rk, 1e-9)) ok2 = false;
  }
  ok('r₁ = 1/(1 + exp(−(d₂² − d₁²)/2σ²)) for equal weights and σ²I (200 random cases)', ok2);
})();

console.log('\n1-D GMM by hand');
(function () {
  var x = [1, 2, 4, 5], R = [[0.9, 0.1], [0.8, 0.2], [0.2, 0.8], [0.1, 0.9]], P = M.gmm1M(x, R);
  ok('N₁ = 2.0, μ₁ = 3.8/2 = 1.9, π₁ = 0.5', close(P.Nk[0], 2) && close(P.mu[0], 1.9) && close(P.pi[0], 0.5));
  ok('σ₁² = Σ r (x − 1.9)² / 2 = 1.29', close(P.v[0], (0.9 * 0.81 + 0.8 * 0.01 + 0.2 * 4.41 + 0.1 * 9.61) / 2));
  var E = M.gmm1E([1], { pi: [0.6, 0.4], mu: [0, 3], v: [1, 1] });
  ok('r₁(x=1) = 0.6e^{−1/2} / (0.6e^{−1/2} + 0.4e^{−2})', close(E.R[0][0], 0.6 * Math.exp(-0.5) / (0.6 * Math.exp(-0.5) + 0.4 * Math.exp(-2))));
  var xe = [0, 1, 5, 6], Pe = { pi: [0.5, 0.5], mu: [1, 5], v: [1, 1] }, l0 = M.gmm1LL(xe, Pe), l1 = M.gmm1LL(xe, M.gmm1M(xe, M.gmm1E(xe, Pe).R));
  ok('one EM step on (0,1,5,6) increases ℓ', l1 > l0, [l0, l1]);
})();

console.log('\nGraph Laplacians');
(function () {
  var r = M.rng(7), rows = true, psd = true, qf = true, comp = true, rw = true;
  for (var t = 0; t < 30; t++) {
    var n = 4 + Math.floor(r() * 7), W = randGraph(r, n, 0.35), L = M.laplacian(W), E = M.eigSym(L);
    L.forEach(function (row) { if (!close(M.sum(row), 0, 1e-12)) rows = false; });
    if (E.vals[0] < -1e-10) psd = false;
    var f = M.range(n).map(function () { return 2 * r() - 1; }), q = M.quadForm(W, f);
    if (!close(q.byMatrix, q.byPairs, 1e-10)) qf = false;
    var nz = E.vals.filter(function (v) { return Math.abs(v) < 1e-9; }).length;
    if (nz !== M.components(W).count) comp = false;
    var d = M.degree(W);
    if (d.every(function (v) { return v > 0; })) {
      var Es = M.eigSym(M.laplacian(W, 'sym')), Lrw = M.laplacian(W, 'rw');
      Es.vals.forEach(function (l, j) { var v = Es.vecs[j].map(function (u, i) { return u / Math.sqrt(d[i]); }), Lv = M.matvec(Lrw, v); Lv.forEach(function (a, i) { if (!close(a, l * v[i], 1e-8)) rw = false; }); });
    }
  }
  ok('rows of L = D − W sum to 0 (30 random graphs)', rows);
  ok('L is positive semidefinite', psd);
  ok('fᵀLf = Σ_{i<j} w_ij (f_i − f_j)² (30 random graphs and f)', qf);
  ok('# zero eigenvalues of L = # connected components', comp);
  ok('L_rw (D^{−1/2}u) = λ (D^{−1/2}u) for every eigenpair (λ, u) of L_sym', rw);
  var W = M.zeros(6, 6); W[0][1] = W[1][0] = 1; W[1][2] = W[2][1] = 1; W[3][4] = W[4][3] = 2; W[4][5] = W[5][4] = 1;
  var E = M.eigSym(M.laplacian(W)), v0 = E.vecs[0], v1 = E.vecs[1];
  var flat = function (v) { return close(v[0], v[1], 1e-9) && close(v[1], v[2], 1e-9) && close(v[3], v[4], 1e-9) && close(v[4], v[5], 1e-9); };
  ok('two components: both zero-eigenvalue eigenvectors are constant on each component', flat(v0) && flat(v1));
  var lam = [1e-3, 1e-2, 5e-2].map(function (eps) { var W2 = W.map(function (rw2) { return rw2.slice(); }); W2[2][3] = W2[3][2] = eps; return M.eigSym(M.laplacian(W2)).vals[1]; });
  ok('a weak bridge ε lifts λ₂ off 0 roughly in proportion to ε', lam[0] > 0 && close(lam[1] / lam[0], 10, 0.6) && lam[2] > lam[1], lam.join(', '));
})();

console.log('\nCuts and random walks');
(function () {
  var W = M.zeros(7, 7); function e(i, j, v) { W[i][j] = W[j][i] = v; }
  e(0, 1, 1); e(1, 2, 1); e(0, 2, 1); e(3, 4, 1); e(4, 5, 1); e(3, 5, 1); e(2, 3, 0.3); e(5, 6, 0.2);
  var z = [0, 0, 0, 1, 1, 1, 1], inA = z.map(function (v) { return v === 0; }), nc = M.ncut(W, z, 2);
  ok('two-way: cut = cut(A, Ā) = 0.3 (the ½ undoes double counting)', close(nc.cut, 0.3));
  ok('vol(A) = Σ_{i∈A} d_i = 6.3', close(M.vol(W, inA), 6.3));
  ok('Ncut = ½(0.3/6.3 + 0.3/6.7)', close(nc.ncut, 0.5 * (0.3 / 6.3 + 0.3 / 6.7)));
  var bp = M.bipartitions(W), mc = bp.reduce(function (a, b) { return b.cut < a.cut ? b : a; }), mn = bp.reduce(function (a, b) { return b.ncut < a.ncut ? b : a; });
  ok('2^(N−1) − 1 = 63 distinct bipartitions enumerated', bp.length === 63);
  ok('minimum cut isolates the pendant node 7', mc.z.filter(function (v) { return v === mc.z[6]; }).length === 1 && close(mc.cut, 0.2));
  ok('minimum Ncut separates the two triangles', mn.z[0] === mn.z[1] && mn.z[1] === mn.z[2] && mn.z[2] !== mn.z[3] && mn.z[3] === mn.z[6]);
  var P = M.transition(W), pi = M.stationary(W), piP = M.range(7).map(function (j) { var s = 0; for (var i = 0; i < 7; i++) s += pi[i] * P[i][j]; return s; });
  ok('P = D⁻¹W is row-stochastic', P.every(function (row) { return close(M.sum(row), 1, 1e-12); }));
  ok('π_i = d_i / vol(V) is stationary: πP = π', piP.every(function (v, j) { return close(v, pi[j], 1e-12); }));
  var num = 0, den = 0; for (var i = 0; i < 7; i++) if (inA[i]) { den += pi[i]; for (var j = 0; j < 7; j++) if (!inA[j]) num += pi[i] * P[i][j]; }
  ok('P(leave A | in A, stationary) = cut(A, Ā)/vol(A)', close(num / den, M.escapeProb(W, inA), 1e-12));
  ok('Ncut (two sides) = ½ (escape(A) + escape(Ā))', close(nc.ncut, 0.5 * (M.escapeProb(W, inA) + M.escapeProb(W, inA.map(function (b) { return !b; })))));
})();

console.log('\nSpectral clustering vs. K-means vs. GMM on the playground data');
(function () {
  var c = M.makeData('circles', 7), m = M.makeData('moons', 7), el = M.makeData('elliptical', 7);
  var sc = M.spectral(c.X, 2, { sigma: 0.35, knn: 10 }), sm = M.spectral(m.X, 2, { sigma: 0.35, knn: 10 });
  ok('spectral (σ = 0.35, 10-NN) separates concentric circles perfectly', M.matchAccuracy(sc.z, c.y, 2) === 1);
  ok('spectral separates the two moons perfectly', M.matchAccuracy(sm.z, m.y, 2) === 1);
  ok('K-means fails on the circles (accuracy < 70%)', M.matchAccuracy(M.kmeans(c.X, 2, { seed: 2 }).z, c.y, 2) < 0.7);
  ok('GMM beats K-means on elliptical clusters', M.matchAccuracy(M.gmmFit(el.X, 3, { seed: 2 }).z, el.y, 3) > M.matchAccuracy(M.kmeans(el.X, 3, { seed: 2 }).z, el.y, 3) + 0.3);
  ok('NJW embedding rows have unit length', sc.Y.every(function (y) { return close(Math.hypot(y[0], y[1]), 1, 1e-9); }));
})();

console.log('\nBernoulli mixtures');
(function () {
  var b = M.bernLik([1, 0, 1], [0.9, 0.2, 0.7]);
  ok('p(x|μ) = 0.9 · 0.8 · 0.7 = 0.504', close(b.lik, 0.504) && close(b.ll, Math.log(0.504)));
  var tot = 0, mu = [0.3, 0.6, 0.9, 0.1];
  for (var m = 0; m < 16; m++) tot += M.bernLik([0, 1, 2, 3].map(function (d) { return (m >> d) & 1; }), mu).lik;
  ok('Σ over all 2^D binary vectors of p(x|μ) = 1', close(tot, 1, 1e-12));
  var S = M.makeShoppers(5, 80), P = { pi: [1 / 3, 1 / 3, 1 / 3], mu: [[0.6, 0.5, 0.5, 0.4, 0.5, 0.5], [0.5, 0.4, 0.6, 0.5, 0.5, 0.4], [0.4, 0.5, 0.5, 0.5, 0.6, 0.6]] }, prev = -Infinity, mono = true;
  for (var t = 0; t < 40; t++) { var E = M.bmmE(S.X, P); if (E.ll < prev - 1e-9) mono = false; prev = E.ll; P = M.bmmM(S.X, E.R); }
  ok('Bernoulli-mixture EM never decreases ℓ', mono);
  var fit = M.bmmFit(S.X, 3);
  ok('Bernoulli EM recovers the three shopper types (≥ 80% matched)', M.matchAccuracy(fit.R.map(M.argmax), S.y, 3) >= 0.8);
})();

console.log('\nLabel switching, Gibbs sampling and WAIC');
(function () {
  var x = M.mix1Data(3, [{ pi: 0.5, mu: -1.5, v: 0.4 }, { pi: 0.5, mu: 1.5, v: 0.4 }], 100);
  var s = M.gibbs1(x, 2, { iters: 400, seed: 4, permute: 0.5 }), o = M.orderSamples(s);
  ok('orderSamples sorts every sample: μ₁ < μ₂', o.every(function (q) { return q.mu[0] <= q.mu[1]; }));
  var naive = M.sum(s.map(function (q) { return q.mu[0]; })) / s.length, ordered = M.sum(o.map(function (q) { return q.mu[0]; })) / o.length;
  ok('with relabelling moves, naive mean of μ₁ collapses toward 0; ordered mean ≈ −1.5', Math.abs(naive) < 0.6 && close(ordered, -1.5, 0.35), [naive, ordered]);
  var w1 = M.waic(x, s), w2 = M.waic(x, o);
  ok('WAIC is label-invariant (permuted vs. ordered samples give the same value)', close(w1.waic, w2.waic, 1e-8));
  ok('WAIC = −2(lppd − p_WAIC) and p_WAIC > 0', close(w1.waic, -2 * (w1.lppd - w1.pwaic)) && w1.pwaic > 0);
  var ws = [1, 2, 3].map(function (K) { return M.waic(x, M.gibbs1(x, K, { iters: 400, seed: 9 })).waic; });
  ok('WAIC prefers K = 2 over K = 1 on two-component data', ws[1] < ws[0], ws.join(', '));
})();

console.log('\nBiclustering');
(function () {
  var R = M.makeRatings(9), b = M.bicluster(R.A, 3, 3);
  ok('block model recovers the planted user groups and movie genres', M.matchAccuracy(b.rz, R.trueRow, 3) === 1 && M.matchAccuracy(b.cz, R.trueCol, 3) === 1);
  ok('SSE of the fitted blocks ≤ SSE of a random labelling', b.sse <= M.blockSSE(R.A, R.A.map(function (_, i) { return i % 3; }), R.A[0].map(function (_, j) { return j % 3; }), M.blockMeans(R.A, R.A.map(function (_, i) { return i % 3; }), R.A[0].map(function (_, j) { return j % 3; }), 3, 3)));
})();

console.log('\nModules 1–3 helpers (model-a.js)');
(function () {
  var X = M.makeData('overlap', 3).X, P = M.gmmInit(X, 3, 'kmeans++', 5), E = M.gmmE(X, P), worst = 0;
  X.forEach(function (x, n) { var d = M.respDetail(x, P); d.r.forEach(function (r, k) { worst = Math.max(worst, Math.abs(r - E.R[n][k])); }); });
  ok('respDetail r_k matches gmmE for every point', worst < 1e-12, worst);
  ok('respDetail denominator = gmmPdf(x)', close(M.respDetail(X[0], P).den, M.gmmPdf(X[0], P), 1e-15));
  var P1 = { pi: [0.6, 0.4], mu: [0, 3], v: [1, 1] }, d1 = M.respDetail1(1, P1);
  ok('respDetail1 matches gmm1E', close(d1.r[0], M.gmm1E([1], P1).R[0][0], 1e-12));
  ok('integrate: ∫ mixture density over ℝ ≈ 1 (trapezoid)', close(M.integrate(function (t) { return M.gmm1pdf(t, P1); }, -15, 18, 4000), 1, 1e-6));
  var tr = M.em1Trace(M.EM_TOY.x, M.EM_TOY.init, 8), mono = true;
  for (var i = 1; i < tr.length; i++) if (tr[i].ll < tr[i - 1].ll - 1e-12) mono = false;
  ok('hand-calculation EM trace on (1,2,3,6,7,9) is monotone and ends near ℓ = −12.7235', mono && close(tr[tr.length - 1].ll, -12.7235, 1e-3), tr[tr.length - 1].ll);
  var b = M.bisector([0, 0], [2, 0]);
  ok('bisector of (0,0),(2,0) is x = 1', close(b.c / b.w[0], 1) && b.w[1] === 0);
  var y = [0, 0, 1, 1, 2, 2], z = [2, 2, 0, 0, 1, 1];
  ok('alignLabels finds the relabelling (acc 1)', M.alignLabels(z, y, 3).acc === 1);
})();

console.log('\nModules 4–7 helpers (model-b.js)');
(function () {
  var all = true;
  ['spherical', 'overlap', 'variances', 'elliptical'].forEach(function (id) {
    var X = M.makeData(id, 6).X, mu0 = [X[3].slice(), X[90].slice()].concat(id === 'overlap' ? [] : [X[160].slice()]);
    var km = M.kmRun(X, mu0, 50), em = M.emRun(X, mu0, { identity: true, sigma: 1, equalPi: true, hard: true, iters: 50 });
    var a = km[km.length - 1], b = em[em.length - 1];
    if (M.agreement(a.z, b.z) !== 1) all = false;
    a.mu.forEach(function (m, k) { if (!close(m[0], b.P.mu[k][0], 1e-10) || !close(m[1], b.P.mu[k][1], 1e-10)) all = false; });
  });
  ok('emRun with all three restrictions = kmRun (labels and means, 4 data sets)', all);
  var X = M.makeData('spherical', 2).X, z = M.kmAssign(X, [X[0], X[70], X[150]]), mu = M.kmUpdate(X, z, 3), J = M.kmCost(X, z, mu), s = 0.7;
  ok('hardObjective = −J/2σ² − N log(2πσ²) − N log K', close(M.hardObjective(X, z, mu, s), -J / (2 * s * s) - X.length * Math.log(2 * Math.PI * s * s) - X.length * Math.log(3), 1e-8));
  var sa = M.softAssign([1, 1], [[0, 0], [3, 1]], 1);
  ok('softAssign sums to 1 and favors the nearer mean', close(sa[0] + sa[1], 1) && sa[0] > sa[1]);
  var b = M.clampCov(1, 5, 4);
  ok('clampCov keeps |Σ₁₂| < √(Σ₁₁Σ₂₂)', Math.abs(b) < 2 && M.isPD2([[1, b], [b, 4]]));
  var C = M.covFromEig(3, 1, Math.PI / 4), e = M.eig2(C);
  ok('covFromEig(3, 1, 45°) = [[2,1],[1,2]]', close(C[0][0], 2) && close(C[0][1], 1) && close(e.vals[0], 3));
  var P1 = { pi: [0.3, 0.7], mu: [-1, 2], v: [1, 0.5] }, x = [-1, 0, 2, 3];
  ok('swap1 leaves the 1-D likelihood unchanged', close(M.gmm1LL(x, P1), M.gmm1LL(x, M.swap1(P1)), 1e-12));
  var bp = M.bmmPost([1, 0, 1], { pi: [0.5, 0.5], mu: [[0.9, 0.2, 0.7], [0.1, 0.5, 0.5]] });
  ok('bmmPost: p(x) = 0.5(0.504) + 0.5(0.025) = 0.2645', close(bp.px, 0.2645, 1e-12));
  var bc = M.bmmCov({ pi: [0.5, 0.5], mu: [[0.9, 0.2, 0.7], [0.1, 0.5, 0.5]] }, 0, 2);
  ok('bmmCov: items correlated through the cluster (cov = 0.04)', close(bc.cov, 0.04, 1e-12));
})();

console.log('\nModules 8–10 helpers (model-c.js)');
(function () {
  var W = M.graphW(4, [{ i: 0, j: 1, w: 2 }, { i: 1, j: 2, w: 0.5 }]);
  ok('graphW builds a symmetric matrix with zero diagonal', W[0][1] === 2 && W[1][0] === 2 && W[2][1] === 0.5 && W[3][3] === 0);
  ok('zeroCount = number of components (isolated node 4 counts)', M.zeroCount(M.eigSym(M.laplacian(W)).vals) === 2);
  var f0 = M.fiedler(M.bridgeW(0)), f1 = M.fiedler(M.bridgeW(0.01));
  ok('bridgeW(0): λ₂ = 0 and the Fiedler vector is ±1/√6 on the two triangles', f0.lambda2 < 1e-10 && f0.vec.every(function (v) { return close(Math.abs(v), 1 / Math.sqrt(6), 1e-8); }));
  ok('bridgeW(0.01): λ₂ ≈ 2ε/3', close(f1.lambda2, M.bridgeLambda2Approx(0.01), 1e-4), f1.lambda2);
  var bb = M.bestBipartitions(M.bridgeW(0.2));
  ok('bestBipartitions on bridgeW(0.2): both pick the triangles, Ncut = 1/31', close(bb.minNcut.ncut, 1 / 31, 1e-12) && bb.minCut.z.join('') === '000111');
  var Wb = M.bridgeW(0.2), path = M.simulateWalk(Wb, 0, 100000, 3), st = M.walkStats(path, [true, true, true, false, false, false]);
  ok('simulated walk: leave-rate from A ≈ cut(A,Ā)/vol(A)', close(st.rate, M.escapeProb(Wb, [true, true, true, false, false, false]), 0.004), st.rate);
  var R = M.makeRatings(9), rk = M.rowsKmeans(R.A, 3, 1);
  ok('totalSS ≥ rows-only SSE ≥ 0', M.totalSS(R.A) >= rk.sse && rk.sse >= 0);
  var b = M.bicluster(R.A, 3, 3), costs = M.rowCosts(R.A, 0, b.cz, b.theta);
  ok('rowCosts: the fitted row cluster has the minimum cost', M.argmin(costs) === b.rz[0]);
  ok('clusterOrder groups equal labels together', M.clusterOrder([2, 0, 1, 0]).join(',') === '1,3,2,0');
})();

console.log('\nPractice bank');
(function () {
  ok('every numeric answer is finite', Q.filter(function (q) { return q.type === 'num'; }).every(function (q) { return isFinite(q.answer) && q.tol > 0; }));
  ok('every choice question has a valid key', Q.filter(function (q) { return q.options; }).every(function (q) { return q.correct >= 0 && q.correct < q.options.length; }));
  ok('every question has hints and a step-by-step solution', Q.every(function (q) { return q.hints && q.hints.length && q.steps && q.steps.length; }));
  ok('every predict question runs live', Q.filter(function (q) { return q.type === 'predict'; }).every(function (q) { return typeof q.run(M) === 'string'; }));
  ok('all ten modules have practice questions', ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10'].every(function (m) { return Q.some(function (q) { return q.mod === m; }); }));
})();

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
