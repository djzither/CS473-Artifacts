/* ============================================================================
   Clustering Lab: Module 8, computational cost and the K-means contrast.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;

  UI.module('m8', function () {
    var Lab = window.Lab;
    function randPts(n, seed) { var r = M.rng(seed), P = []; for (var i = 0; i < n; i++) P.push([10 * r(), 10 * r()]); return P; }
    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

    /* ---------- one run at a chosen N ---------- */
    $('#cx-n').oninput = function () { $('#cx-nv').textContent = this.value; };
    $('#cx-run').onclick = function () {
      var N = +$('#cx-n').value, D = M.distMatrix(randPts(N, N * 7 + 1));
      var t0 = now(), a = M.hac(D, 'average'), t1 = now(), b = M.hacHeap(D, 'average'), t2 = now(), c = M.singleFromMST(D), t3 = now();
      var same = M.signature(a.merges).join('|') === M.signature(b.merges).join('|');
      var big = function (v) { return UI.big(v); };
      $('#cx-out').innerHTML = '<table class="data"><tr><th>algorithm</th><th>work counted</th><th>count</th><th>formula estimate</th><th>time</th></tr>' +
        '<tr><td>naive scan (any linkage)</td><td>pair comparisons</td><td>' + big(a.comps) + '</td><td>N³/6 ≈ ' + big(Math.pow(N, 3) / 6) + '</td><td>' + (t1 - t0).toFixed(1) + ' ms</td></tr>' +
        '<tr><td>priority queue (any linkage)</td><td>heap ops × log₂(size)</td><td>' + big(b.logCost) + '</td><td>N² log₂N ≈ ' + big(N * N * Math.log2(N)) + '</td><td>' + (t2 - t1).toFixed(1) + ' ms</td></tr>' +
        '<tr><td>MST / Prim (single only)</td><td>comparisons</td><td>' + big(c.comps) + '</td><td>N² = ' + big(N * N) + '</td><td>' + (t3 - t2).toFixed(1) + ' ms</td></tr></table>' +
        '<p class="note">' + (same ? '✓ The naive and priority-queue runs built the identical average-linkage tree.' : '✗ trees differ') + ' Times depend on your machine; the counts do not. The heap stores up to ≈ ' + big(N * N) + ' entries, which is the O(N²) memory every exact HAC needs.</p>';
    };

    /* ---------- growth chart ---------- */
    var series = null;
    function sweep() {
      var Ns = [16, 32, 64, 128, 256], out = { N: Ns, naive: [], heap: [], mst: [] };
      Ns.forEach(function (N) {
        var D = M.distMatrix(randPts(N, N + 3));
        out.naive.push(M.hac(D, 'average').comps); out.heap.push(M.hacHeap(D, 'average').logCost); out.mst.push(M.mst(D).comps);
      });
      series = out; drawChart();
    }
    function drawChart() {
      var svg = $('#cx-chart'), lx = function (v) { return Math.log10(v); };
      var f = UI.frame(svg, { W: 760, H: 330, x: [lx(12), lx(340)], y: [1, 8], m: { l: 58, r: 120, t: 12, b: 40 },
        xt: [16, 32, 64, 128, 256].map(lx), yt: [1, 2, 3, 4, 5, 6, 7, 8], xfmt: function (v) { return Math.round(Math.pow(10, v)); }, yfmt: function (v) { return '10' + String.fromCharCode([8304, 185, 178, 179, 8308, 8309, 8310, 8311, 8312][v]); },
        xlabel: 'N (log scale)', ylabel: 'operations (log scale)' });
      svg.setAttribute('viewBox', '0 0 760 330');
      var defs = [['naive', 'c-naive', 'naive  ~N³'], ['heap', 'c-heap', 'heap  ~N² log N'], ['mst', 'c-mst', 'MST  ~N²']];
      defs.forEach(function (d) {
        var pts = series.N.map(function (N, k) { return [f.sx(lx(N)), f.sy(lx(series[d[0]][k]))]; });
        UI.el('path', { d: 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), 'class': 'cline ' + d[1] }, f.g);
        pts.forEach(function (p, k) { UI.el('circle', { cx: p[0], cy: p[1], r: 4, 'class': 'cdot ' + d[1], 'data-tip': d[2].split(' ')[0] + ' at N = ' + series.N[k] + ': ' + UI.big(series[d[0]][k]) }, f.top); });
        var last = pts[pts.length - 1];
        UI.el('text', { x: last[0] + 8, y: last[1] + (d[0] === 'heap' ? 12 : d[0] === 'naive' ? -4 : 4), 'class': 'plab ' + d[1] }, f.top).textContent = d[2];
      });
      var s = function (k) { return Math.log2(series[k][4] / series[k][3]); };
      $('#cx-slopes').innerHTML = 'Doubling N from 128 to 256 multiplied the work by <b>' + Math.pow(2, s('naive')).toFixed(1) + '×</b> (naive, ≈ 2³ = 8), <b>' +
        Math.pow(2, s('heap')).toFixed(1) + '×</b> (heap, ≈ 4 · log 256 / log 128 ≈ 4.6) and <b>' + Math.pow(2, s('mst')).toFixed(1) + '×</b> (MST, ≈ 2² = 4). On a log–log plot the slope is the exponent.';
    }
    sweep();

    /* ---------- K-means vs HAC on the shared data ---------- */
    var K = 3, kseed = 1;
    var s1 = new Lab.Scatter($('#km-svg'), { W: 360, H: 330, small: true, m: { l: 22, r: 6, t: 6, b: 18 } });
    var s2 = new Lab.Scatter($('#km-hac'), { W: 360, H: 330, small: true, m: { l: 22, r: 6, t: 6, b: 18 } });
    $('#km-k').oninput = function () { K = +this.value; render(); };
    $('#km-seed').onclick = function () { kseed++; render(); };
    Lab.dataButtons($('#km-data'));
    Lab.bindShared(null, $('#km-method'));
    function render() {
      var N = Lab.P.length;
      if (N < 2) { s1.render({ P: Lab.P }); s2.render({ P: Lab.P }); return; }
      K = Math.min(K, N); $('#km-k').max = Math.min(8, N); $('#km-kv').textContent = K;
      var km = M.kmeans(Lab.P, K, kseed), tr = Lab.tree(), cc = M.cutColors(N, tr.merges, K);
      var groups = function (lab) { var g = {}; lab.forEach(function (c, i) { (g[c] = g[c] || []).push(i); }); return Object.keys(g).map(function (k) { return g[k]; }); };
      /* match K-means colors to the HAC colors by overlap so the same group gets the same color when possible */
      var map = {}, used = {};
      groups(km.labels).sort(function (a, b) { return b.length - a.length; }).forEach(function (g) {
        var votes = {}; g.forEach(function (i) { votes[cc.point[i]] = (votes[cc.point[i]] || 0) + 1; });
        var best = -1, bv = -1; Object.keys(votes).forEach(function (c) { if (!used[c] && votes[c] > bv) { bv = votes[c]; best = +c; } });
        if (best < 0) { best = 0; while (used[best]) best++; }
        used[best] = 1; map[km.labels[g[0]]] = best;
      });
      s1.render({ P: Lab.P, labels: false, color: function (i) { return UI.col(map[km.labels[i]]); },
        blobs: groups(km.labels).filter(function (g) { return g.length > 1; }).map(function (g) { return { mem: g, color: UI.col(map[km.labels[g[0]]]) }; }),
        centroids: km.centroids.map(function (c, k) { return { p: c, color: UI.col(map[k] === undefined ? -1 : map[k]) }; }) });
      var hg = M.clustersAtStep(N, tr.merges, N - K);
      s2.render({ P: Lab.P, labels: false, color: function (i) { return UI.col(cc.point[i]); },
        blobs: hg.filter(function (g) { return g.length > 1; }).map(function (g) { return { mem: g, color: UI.col(cc.point[g[0]]) }; }) });
      $('#km-info').innerHTML = 'K-means: ' + km.iterations + ' iterations, within-cluster sum of squares ' + UI.fmt(km.inertia, 2) + ' (init #' + kseed + '). ' +
        Lab.method + ' linkage: one deterministic tree, cut at K = ' + K + '.';
    }
    Lab.on(function () { render(); });
    render();
  });
})();
