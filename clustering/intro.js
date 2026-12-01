/* ============================================================================
   Clustering Lab: Module 1, what clustering is (§21.1).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;

  UI.module('m1', function () {
    /* ---------- A. unlabeled dots become clusters ---------- */
    var seed = 7, colored = false, els = null;
    function build() {
      var P = M.makeDataset('compact', seed), D = M.distMatrix(P), tr = M.hac(D, 'average'), N = P.length;
      var cc = M.cutColors(N, tr.merges, 3), groups = M.clustersAtStep(N, tr.merges, N - 3), svg = $('#i-svg');
      var f = UI.frame(svg, { W: 520, H: 420, x: [0, 10], y: [0, 10], equal: true, m: { l: 30, r: 10, t: 10, b: 28 }, nx: 5, ny: 5, xlabel: 'feature 1', ylabel: 'feature 2' });
      svg.setAttribute('viewBox', '0 0 520 420');
      els = { blobs: [], pts: [] };
      groups.forEach(function (g) {
        var b = UI.blob(f.g, g.map(function (i) { return [f.sx(P[i][0]), f.sy(P[i][1])]; }), UI.col(cc.point[g[0]]), 16, 'introblob');
        els.blobs.push(b);
      });
      P.forEach(function (p, i) {
        var c = UI.el('circle', { cx: f.sx(p[0]), cy: f.sy(p[1]), r: 7, 'class': 'pt introdot' }, f.top);
        c.dataset.color = UI.col(cc.point[i]);
        els.pts.push(c);
      });
      apply();
    }
    function apply() {
      els.pts.forEach(function (c) { c.style.fill = colored ? c.dataset.color : '#64748b'; });
      els.blobs.forEach(function (b) { b.style.opacity = colored ? 1 : 0; });
      $('#i-go').textContent = colored ? 'Hide the clusters' : 'Cluster it ▸';
      $('#i-cap').innerHTML = colored ? 'Average-linkage HAC, cut at K = 3. The colors are <b>names the algorithm invented</b>: “blue” means nothing beyond “these points go together.”' :
        'What the algorithm receives: ' + els.pts.length + ' points, no labels, no colors, no answer key.';
    }
    $('#i-go').onclick = function () { colored = !colored; apply(); };
    $('#i-new').onclick = function () { seed = 1 + Math.floor(Math.random() * 9999); colored = false; build(); };
    build();

    /* ---------- B. feature matrix vs. dissimilarity matrix ---------- */
    var P5 = [[1, 1], [2, 1], [5, 4], [6, 5], [9, 1]], names = ['A', 'B', 'C', 'D', 'E'], metric = 'euclidean', hov = null;
    window.Lab.seg($('#i-metric'), function () { return metric; }, function (v) { metric = v; renderB(); });
    $('#i-D').addEventListener('pointerover', function (ev) { var t = ev.target.closest('td[data-i]'); hov = t ? [+t.dataset.i, +t.dataset.j] : null; drawMini(); });
    $('#i-D').addEventListener('pointerleave', function () { hov = null; drawMini(); });
    function renderB() {
      var x = '<table class="data narrow"><tr><th>n</th><th>' + UI.tx('x_{n1}') + '</th><th>' + UI.tx('x_{n2}') + '</th></tr>' +
        P5.map(function (p, i) { return '<tr><td>' + names[i] + '</td><td>' + p[0] + '</td><td>' + p[1] + '</td></tr>'; }).join('') + '</table>';
      UI.html($('#i-X'), x);
      var D = M.distMatrix(P5, metric);
      var d = '<table class="dmat"><tr><th></th>' + names.map(function (n) { return '<th>' + n + '</th>'; }).join('') + '</tr>' +
        D.map(function (r, i) { return '<tr><th>' + names[i] + '</th>' + r.map(function (v, j) { return '<td data-i="' + i + '" data-j="' + j + '" class="' + (i === j ? 'diag' : 'hov') + '">' + UI.fmt(v, 2) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      UI.html($('#i-D'), d);
      UI.html($('#i-Dnote'), metric === 'euclidean' ? UI.tx('d_{ij} = \\sqrt{(x_{i1}-x_{j1})^2 + (x_{i2}-x_{j2})^2}') + ', e.g. ' + UI.tx('d_{AC} = \\sqrt{4^2+3^2} = 5') :
        UI.tx('d_{ij} = |x_{i1}-x_{j1}| + |x_{i2}-x_{j2}|') + ', e.g. ' + UI.tx('d_{AC} = 4 + 3 = 7'));
      drawMini();
    }
    function drawMini() {
      var svg = $('#i-mini'), f = UI.frame(svg, { W: 260, H: 170, x: [0, 10], y: [0, 6], equal: true, m: { l: 22, r: 6, t: 6, b: 18 }, nx: 5, ny: 3 });
      svg.setAttribute('viewBox', '0 0 260 170');
      if (hov && hov[0] !== hov[1]) {
        var a = P5[hov[0]], b = P5[hov[1]], D = M.distMatrix(P5, metric);
        if (metric === 'manhattan') UI.el('path', { d: 'M' + f.sx(a[0]) + ' ' + f.sy(a[1]) + 'H' + f.sx(b[0]) + 'V' + f.sy(b[1]), 'class': 'lk near', fill: 'none' }, f.g);
        else UI.el('line', { x1: f.sx(a[0]), y1: f.sy(a[1]), x2: f.sx(b[0]), y2: f.sy(b[1]), 'class': 'lk near' }, f.g);
        UI.el('text', { x: (f.sx(a[0]) + f.sx(b[0])) / 2, y: (f.sy(a[1]) + f.sy(b[1])) / 2 - 6, 'text-anchor': 'middle', 'class': 'lklab near' }, f.top).textContent = 'd = ' + UI.fmt(D[hov[0]][hov[1]], 2);
      }
      P5.forEach(function (p, i) {
        UI.el('circle', { cx: f.sx(p[0]), cy: f.sy(p[1]), r: 5, 'class': 'pt', fill: hov && hov.indexOf(i) >= 0 ? '#e8590c' : '#475569' }, f.top);
        UI.el('text', { x: f.sx(p[0]) + 7, y: f.sy(p[1]) - 6, 'class': 'ptlab' }, f.top).textContent = names[i];
      });
    }
    renderB();

    /* ---------- C. why evaluation is hard: two defensible answers ---------- */
    (function () {
      var r = M.rng(21), P = [];
      [[2.0, 7.8], [3.9, 7.0], [6.2, 3.0], [8.1, 2.3]].forEach(function (c) { for (var k = 0; k < 4; k++) P.push([M.round1(c[0] + 0.38 * M.gauss(r)), M.round1(c[1] + 0.38 * M.gauss(r))]); });
      var tr = M.hac(M.distMatrix(P), 'average');
      [['#i-k2', 2], ['#i-k4', 4]].forEach(function (q) {
        var svg = $(q[0]), cc = M.cutColors(P.length, tr.merges, q[1]), groups = M.clustersAtStep(P.length, tr.merges, P.length - q[1]);
        var f = UI.frame(svg, { W: 260, H: 230, x: [0, 10], y: [0, 10], equal: true, m: { l: 20, r: 6, t: 6, b: 16 }, nx: 3, ny: 3 });
        svg.setAttribute('viewBox', '0 0 260 230');
        groups.forEach(function (g) { UI.blob(f.g, g.map(function (i) { return [f.sx(P[i][0]), f.sy(P[i][1])]; }), UI.col(cc.point[g[0]]), 11); });
        P.forEach(function (p, i) { UI.el('circle', { cx: f.sx(p[0]), cy: f.sy(p[1]), r: 5, fill: UI.col(cc.point[i]), 'class': 'pt' }, f.top); });
      });
    })();
  });
})();
