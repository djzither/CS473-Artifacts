/* Math checks for the Clustering Lab.   Run:  node test-math.js */

var M = require('./model.js');
var Q = require('./questions.js');
var pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (detail !== undefined ? '   -> ' + detail : '')); }
}
function close(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-9); }
function randPts(seed, n) { var r = M.rng(seed), P = []; for (var i = 0; i < n; i++) P.push([10 * r(), 10 * r()]); return P; }

console.log('\nMurphy Fig. 21.1 example (17 objects, 3 clusters, 3 classes)');
var ex = M.murphyExample(), T = M.contingency(ex.clu, ex.cls);
var pu = M.purity(T);
ok('purity = (5 + 4 + 3)/17 = 0.71', close(pu.value, 12 / 17));
ok('cluster purities 5/6, 4/6, 3/5', close(pu.per[0].p, 5 / 6) && close(pu.per[1].p, 4 / 6) && close(pu.per[2].p, 3 / 5));
var R = M.rand(T);
ok('TP = 20, FP = 20, FN = 24, TN = 72', R.TP === 20 && R.FP === 20 && R.FN === 24 && R.TN === 72, [R.TP, R.FP, R.FN, R.TN].join(','));
ok('Rand index = 92/136 = 0.68', close(R.RI, 92 / 136));
ok('ARI = (20 − 40·44/136)/(42 − 40·44/136) ≈ 0.243', close(R.ARI, (20 - 40 * 44 / 136) / (42 - 40 * 44 / 136)) && close(R.ARI, 0.2429, 1e-3));
ok('ARI via RI: (RI − E[RI])/(1 − E[RI]) agrees', close((R.RI - R.ERI) / (1 - R.ERI), R.ARI));
var MI = M.mutualInfo(T);
ok('NMI ≈ 0.36 (Manning et al.)', close(MI.NMI, 0.36, 0.006), MI.NMI);
ok('I = H(V) − H(V|U) ≥ 0 and I ≤ min(H(U), H(V))', MI.I > 0 && MI.I <= Math.min(MI.HU, MI.HV) + 1e-12);
ok('NMI is independent of the log base', close(M.mutualInfo(T, Math.E).NMI, MI.NMI));

console.log('\nPair counts against brute force');
for (var s = 1; s <= 30; s++) {
  var r = M.rng(s), n = 5 + Math.floor(r() * 20), clu = [], cls = [];
  for (var i = 0; i < n; i++) { clu.push(Math.floor(r() * 4)); cls.push(Math.floor(r() * 3)); }
  var c = { TP: 0, FP: 0, FN: 0, TN: 0 };
  for (i = 0; i < n; i++) for (var j = i + 1; j < n; j++) c[M.pairCategory(clu, cls, i, j)]++;
  var Rr = M.rand(M.contingency(clu, cls));
  if (!(c.TP === Rr.TP && c.FP === Rr.FP && c.FN === Rr.FN && c.TN === Rr.TN)) { ok('pair counts seed ' + s, false); break; }
  if (s === 30) ok('TP/FP/FN/TN from the contingency table match O(N²) pair enumeration (30 random cases)', true);
}

console.log('\nEdge cases');
var single = []; for (i = 0; i < 17; i++) single.push(i);
var Ts = M.contingency(single, ex.cls);
ok('singletons: purity = 1', close(M.purity(Ts).value, 1));
ok('singletons: FP = 0, TP = 0', M.rand(Ts).FP === 0 && M.rand(Ts).TP === 0);
ok('singletons: NMI < 1 though purity = 1', M.mutualInfo(Ts).NMI < 0.8);
var same = M.contingency(ex.cls, ex.cls);
ok('perfect clustering: RI = ARI = NMI = 1', close(M.rand(same).RI, 1) && close(M.rand(same).ARI, 1) && close(M.mutualInfo(same).NMI, 1));
var indep = M.contingencyFromTable([[2, 2], [3, 3]]);
ok('independent table: I = 0, NMI = 0', close(M.mutualInfo(indep).I, 0) && close(M.mutualInfo(indep).NMI, 0));
var base = M.chanceBaseline(ex.clu, ex.cls, 2000, 9);
var mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
ok('shuffled labels: mean ARI ≈ 0', Math.abs(mean(base.ARI)) < 0.02, mean(base.ARI));
ok('shuffled labels: mean RI ≈ E[RI] (well above 0)', close(mean(base.RI), R.ERI, 0.01), mean(base.RI) + ' vs ' + R.ERI);

console.log('\nLinkage (Eqs. 21.6–21.8)');
var P4 = [[0, 0], [1, 0], [4, 0], [4, 3]], D4 = M.distMatrix(P4);
ok('single = 3', close(M.linkage(D4, [0, 1], [2, 3], 'single').value, 3));
ok('complete = 5', close(M.linkage(D4, [0, 1], [2, 3], 'complete').value, 5));
ok('average = (4 + 5 + 3 + √18)/4', close(M.linkage(D4, [0, 1], [2, 3], 'average').value, (12 + Math.sqrt(18)) / 4));
ok('Manhattan complete = 7', close(M.linkage(M.distMatrix(P4, 'manhattan'), [0, 1], [2, 3], 'complete').value, 7));

console.log('\nAgglomerative clustering');
['single', 'complete', 'average'].forEach(function (meth) {
  var good = true, mono = true, lwExact = true, heapOK = true;
  for (var s = 1; s <= 25; s++) {
    var P = randPts(100 + s, 6 + (s % 15)), D = M.distMatrix(P, s % 2 ? 'euclidean' : 'manhattan');
    var h = M.hac(D, meth), N = P.length;
    if (h.merges.length !== N - 1 || h.merges[N - 2].size !== N) good = false;
    for (var t = 1; t < h.merges.length; t++) if (h.merges[t].height < h.merges[t - 1].height - 1e-9) mono = false;
    /* Lance–Williams heights agree with linkage computed directly from the members */
    for (t = 0; t < h.merges.length; t++) {
      var cl = M.clustersAtStep(N, h.merges, t), m = h.merges[t];
      var A = memberSet(N, h.merges, m.a), B = memberSet(N, h.merges, m.b);
      if (!close(M.linkage(D, A, B, meth).value, m.height, 1e-9)) lwExact = false;
      var best = Infinity;
      for (var i2 = 0; i2 < cl.length; i2++) for (var j2 = i2 + 1; j2 < cl.length; j2++) best = Math.min(best, M.linkage(D, cl[i2], cl[j2], meth).value);
      if (!close(best, m.height, 1e-9)) lwExact = false;
    }
    var hh = M.hacHeap(D, meth);
    if (M.signature(hh.merges).join('|') !== M.signature(h.merges).join('|')) heapOK = false;
  }
  ok(meth + ': N − 1 merges ending in one cluster', good);
  ok(meth + ': merge heights never decrease (monotone dendrogram)', mono);
  ok(meth + ': every merge is the global minimum of the linkage recomputed from points', lwExact);
  ok(meth + ': priority-queue version gives the same tree', heapOK);
});
function memberSet(N, merges, node) { return node < N ? [node] : merges[node - N].members; }

console.log('\nSingle linkage = minimum spanning tree');
var mstOK = true, kruskalOK = true;
for (s = 1; s <= 25; s++) {
  var P = randPts(300 + s, 5 + s), D = M.distMatrix(P), h = M.hac(D, 'single'), m = M.singleFromMST(D);
  var a = h.merges.map(function (x) { return x.height; }), b = m.edges.map(function (e) { return e.w; }).sort(function (x, y) { return x - y; });
  if (!a.every(function (v, k) { return close(v, b[k]); })) mstOK = false;
  if (M.signature(m.merges).join('|') !== M.signature(h.merges).join('|')) kruskalOK = false;
}
ok('sorted MST edge weights = single-link merge heights', mstOK);
ok('Kruskal on the MST reproduces the single-link tree', kruskalOK);

console.log('\nInvariance to strictly increasing transforms');
var inv = { single: true, complete: true }, avgChanged = 0, affineOK = true;
for (s = 1; s <= 60; s++) {
  var P = randPts(500 + s, 8), D = M.distMatrix(P);
  ['single', 'complete'].forEach(function (meth) {
    Object.keys(M.transforms).forEach(function (k) {
      var D2 = M.transformD(D, M.transforms[k].f);
      if (M.signature(M.hac(D, meth).merges).join('|') !== M.signature(M.hac(D2, meth).merges).join('|')) inv[meth] = false;
    });
  });
  var sa = M.signature(M.hac(D, 'average').merges).join('|');
  if (sa !== M.signature(M.hac(M.transformD(D, M.transforms.sq.f), 'average').merges).join('|')) avgChanged++;
  if (sa !== M.signature(M.hac(M.transformD(D, M.transforms.affine.f), 'average').merges).join('|')) affineOK = false;
}
ok('single linkage: same tree under every transform', inv.single);
ok('complete linkage: same tree under every transform', inv.complete);
ok('average linkage: d → d² changes the tree on some data (' + avgChanged + '/60)', avgChanged > 0);
ok('average linkage: positive affine map 3d + 2 never changes the tree', affineOK);

console.log('\nCutting the tree');
var D = M.distMatrix(M.makeDataset('compact', 4)), N = D.length, h = M.hac(D, 'average');
var colorOK = true, stable = true;
for (var K = 1; K <= N; K++) {
  var cc = M.cutColors(N, h.merges, K), set = {};
  cc.point.forEach(function (v) { set[v] = 1; });
  if (Object.keys(set).length !== K) colorOK = false;
  var groups = M.clustersAtStep(N, h.merges, N - K);
  groups.forEach(function (g) { if (g.some(function (p) { return cc.point[p] !== cc.point[g[0]]; })) colorOK = false; });
  if (K > 1) {
    var prev = M.cutColors(N, h.merges, K - 1), moved = 0;
    for (var p = 0; p < N; p++) if (prev.point[p] !== cc.point[p]) moved++;
    var changedColors = {}; for (p = 0; p < N; p++) if (prev.point[p] !== cc.point[p]) changedColors[cc.point[p]] = 1;
    if (Object.keys(changedColors).length > 1 || (moved && !changedColors[K - 1])) stable = false;
  }
}
ok('cutting at K gives exactly K colors, one per cluster', colorOK);
ok('going from K − 1 to K only recolors the split-off part, with the new color K − 1', stable);
ok('three compact blobs: average linkage at K = 3 recovers the blobs', (function () {
  var c = M.cutColors(N, h.merges, 3).point;
  return [0, 6, 12].every(function (s0) { for (var q = s0; q < s0 + 6; q++) if (c[q] !== c[s0]) return false; return true; }) &&
    c[0] !== c[6] && c[6] !== c[12] && c[0] !== c[12];
})());
ok('kAtHeight is consistent with the merge heights', M.kAtHeight(h.merges, N, h.merges[N - 4].height) === 3);
ok('leaf order is a permutation', M.leafOrder(N, h.merges).slice().sort(function (x, y) { return x - y; }).join() === Array.apply(null, Array(N)).map(function (_, i) { return i; }).join());

console.log('\nComplexity counters');
var Pn = randPts(77, 60), Dn = M.distMatrix(Pn), hn = M.hac(Dn, 'average');
var expected = 0; for (var k = 60; k >= 2; k--) expected += k * (k - 1) / 2;
ok('naive scans Σ_{k=2}^{N} k(k−1)/2 ≈ N³/6 pairs', hn.comps === expected, hn.comps + ' vs ' + expected);
ok('Prim MST uses Θ(N²) comparisons', M.mst(Dn).comps <= 60 * 60 * 1.1);

console.log('\nK-means');
var km = M.kmeans(M.makeDataset('compact', 4), 3, 2);
ok('K-means finds 3 non-empty clusters on compact blobs', [0, 1, 2].every(function (c) { return km.labels.indexOf(c) >= 0; }));

console.log('\nQuiz answers');
var qs = Q.build(M);
ok('at least 15 questions', qs.length >= 15, qs.length);
qs.forEach(function (q) {
  if (q.type === 'num') ok('Q' + q.id + ' (' + q.topic + ') numeric answer is finite: ' + q.answer, isFinite(q.answer));
  else ok('Q' + q.id + ' (' + q.topic + ') has a correct option', q.correct >= 0 && q.correct < q.options.length);
});

console.log('\n' + pass + ' passed, ' + fail + ' failed\n');
process.exit(fail ? 1 : 0);
