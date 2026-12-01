/* ============================================================================
   Clustering Lab: Module 6, single vs. complete vs. average linkage.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;

  UI.module('m6', function () {
    var Lab = window.Lab;

    /* ------------------------------------------------ A. linkage explorer */
    var PRESETS = {
      base:  { G: [[1.5, 6.5], [2.5, 8], [3, 5.5]], H: [[6, 4], [7.5, 5.5], [8.5, 2.5], [6.5, 1.5]] },
      tails: { G: [[1, 9], [2, 7.5], [3.5, 5.5]], H: [[5, 4.5], [6.5, 3], [8, 1.5], [9, 0.5]] },
      round: { G: [[2, 6], [3, 7], [3, 5]], H: [[6.5, 6], [7.5, 7], [7.5, 5], [8.5, 6]] }
    };
    var G = PRESETS.base.G.map(function (p) { return p.slice(); }), H = PRESETS.base.H.map(function (p) { return p.slice(); });
    var lmethod = 'single', lmetric = 'euclidean', f = null;
    var svg = $('#lk-svg');
    Lab.seg($('#lk-method'), function () { return lmethod; }, function (v) { lmethod = v; renderA(); });
    Lab.seg($('#lk-metric'), function () { return lmetric; }, function (v) { lmetric = v; renderA(); });
    $('#lk-presets').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var p = PRESETS[b.dataset.p]; G = p.G.map(function (q) { return q.slice(); }); H = p.H.map(function (q) { return q.slice(); }); renderA();
    });
    UI.drag(svg, function (ev, pt) {
      if (!f) return null;
      var all = G.concat(H), best = -1, bd = 14;
      all.forEach(function (p, i) { var d = Math.hypot(f.sx(p[0]) - pt.x, f.sy(p[1]) - pt.y); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return null;
      var arr = best < G.length ? G : H, k = best < G.length ? best : best - G.length;
      return function (p2) {
        var x = Math.round(f.ix(p2.x) * 2) / 2, y = Math.round(f.iy(p2.y) * 2) / 2;
        x = Math.max(0, Math.min(10, x)); y = Math.max(0, Math.min(10, y));
        if (arr[k][0] !== x || arr[k][1] !== y) { arr[k] = [x, y]; renderA(); }
      };
    });

    function renderA() {
      var P = G.concat(H), D = M.distMatrix(P, lmetric), gi = G.map(function (_, i) { return i; }), hi = H.map(function (_, j) { return G.length + j; });
      var L = { single: M.linkage(D, gi, hi, 'single'), complete: M.linkage(D, gi, hi, 'complete'), average: M.linkage(D, gi, hi, 'average') };
      var cur = L[lmethod];
      f = UI.frame(svg, { W: 520, H: 440, x: [0, 10], y: [0, 10], equal: true, m: { l: 34, r: 10, t: 10, b: 30 }, nx: 10, ny: 10, xlabel: 'x₁', ylabel: 'x₂' });
      svg.setAttribute('viewBox', '0 0 520 440');
      var name = function (i) { return i < G.length ? 'g' + (i + 1) : 'h' + (i - G.length + 1); };
      UI.blob(f.g, G.map(function (p) { return [f.sx(p[0]), f.sy(p[1])]; }), UI.col(0), 16);
      UI.blob(f.g, H.map(function (p) { return [f.sx(p[0]), f.sy(p[1])]; }), UI.col(1), 16);
      cur.pairs.forEach(function (p) {
        var a = P[p.i], b = P[p.j], cls = lmethod === 'average' ? 'avg' : (p === cur.best ? (lmethod === 'single' ? 'near' : 'far') : 'faint');
        var line = UI.el('line', { x1: f.sx(a[0]), y1: f.sy(a[1]), x2: f.sx(b[0]), y2: f.sy(b[1]), 'class': 'lk ' + cls }, f.g);
        if (lmetric === 'manhattan' && cls !== 'faint') { /* show the L1 path as an elbow */
          line.remove();
          UI.el('path', { d: 'M' + f.sx(a[0]) + ' ' + f.sy(a[1]) + 'H' + f.sx(b[0]) + 'V' + f.sy(b[1]), 'class': 'lk ' + cls, fill: 'none' }, f.g);
        }
        if (cls !== 'faint') {
          var mx = (f.sx(a[0]) + f.sx(b[0])) / 2, my = (f.sy(a[1]) + f.sy(b[1])) / 2;
          UI.el('text', { x: mx, y: my - 5, 'text-anchor': 'middle', 'class': 'lklab ' + cls }, f.top).textContent = UI.fmt(p.d, 2);
        }
      });
      P.forEach(function (p, i) {
        var x = f.sx(p[0]), y = f.sy(p[1]);
        UI.el('circle', { cx: x, cy: y, r: 8, fill: UI.col(i < G.length ? 0 : 1), 'class': 'pt grab', 'data-tip': name(i) + ' = (' + p[0] + ', ' + p[1] + ')' }, f.top);
        UI.el('text', { x: x + 10, y: y - 8, 'class': 'ptlab' }, f.top).textContent = name(i);
      });

      /* distance table */
      var th = '<table class="dmat lt"><tr><th>' + UI.tx('d_{ii\'}') + '</th>' + H.map(function (_, j) { return '<th class="gb">h' + (j + 1) + '</th>'; }).join('') + '</tr>';
      G.forEach(function (_, i) {
        th += '<tr><th class="ga">g' + (i + 1) + '</th>';
        H.forEach(function (_, j) {
          var p = cur.pairs[i * H.length + j], cls = lmethod === 'average' ? 'band' : p === cur.best ? 'min' : '';
          th += '<td class="' + cls + '">' + UI.fmt(p.d, 3) + '</td>';
        });
        th += '</tr>';
      });
      UI.html($('#lk-table'), th + '</table>');

      var gen = {
        single: '(21.6)\\quad d_{SL}(G,H) = \\min_{i\\in G,\\ i\'\\in H} d_{ii\'}',
        complete: '(21.7)\\quad d_{CL}(G,H) = \\max_{i\\in G,\\ i\'\\in H} d_{ii\'}',
        average: '(21.8)\\quad d_{avg}(G,H) = \\frac{1}{n_G\\, n_H}\\sum_{i\\in G}\\sum_{i\'\\in H} d_{ii\'}'
      }[lmethod];
      var ds = cur.pairs.map(function (p) { return UI.fmt(p.d, 2); });
      var rows = [];
      for (var q = 0; q < ds.length; q += H.length) rows.push(ds.slice(q, q + H.length));
      var sub = lmethod === 'average' ?
        '\\begin{aligned} d_{avg} = \\tfrac{1}{' + G.length + '\\cdot ' + H.length + '}\\big(&' + rows.map(function (r) { return r.join('+'); }).join('\\\\ &+') + '\\big)\\end{aligned}' :
        '\\begin{aligned} ' + (lmethod === 'single' ? 'd_{SL} = \\min' : 'd_{CL} = \\max') + '\\{&' + rows.map(function (r) { return r.join(',\\ '); }).join(',\\\\ &') + '\\}\\end{aligned}';
      var res = lmethod === 'average' ? '= \\frac{' + UI.fmt(cur.sum, 3) + '}{' + (G.length * H.length) + '} = ' + UI.fmt(cur.value, 3) : '= ' + UI.fmt(cur.value, 3);
      var plain = lmethod === 'single' ? 'the <b>closest</b> pair, ' + name(cur.best.i) + '–' + name(cur.best.j) + ' (orange). Only this one number matters; moving any other point (without making a new closest pair) changes nothing.'
        : lmethod === 'complete' ? 'the <b>farthest</b> pair, ' + name(cur.best.i) + '–' + name(cur.best.j) + ' (red). If G and H merge, every point is within ' + UI.fmt(cur.value, 2) + ' of every other: this is the diameter of G ∪ H across the two groups.'
        : 'the mean of <b>all ' + (G.length * H.length) + '</b> cross distances. Every point has a say.';
      UI.html($('#lk-calc'), '<div class="tex-block" data-tex="' + UI.esc(gen) + '"></div><div class="tex-block" data-tex="' + UI.esc(sub) + '"></div><div class="tex-block" data-tex="' + UI.esc(res) + '"></div><p>It uses ' + plain + '</p>');
      $('#lk-tiles').innerHTML = ['single', 'complete', 'average'].map(function (k) {
        return '<div class="stat ' + (k === lmethod ? 'on' : '') + '"><span>' + k + '</span><b>' + UI.fmt(L[k].value, 3) + '</b></div>';
      }).join('');
      $('#lk-order').innerHTML = 'Always ' + UI.fmt(L.single.value, 2) + ' ≤ ' + UI.fmt(L.average.value, 2) + ' ≤ ' + UI.fmt(L.complete.value, 2) + ': a minimum ≤ a mean ≤ a maximum.';
    }
    renderA();

    /* ------------------------------------------------ B. side by side on the same data */
    var K = 3, showMST = true;
    var methods = ['single', 'complete', 'average'];
    var sc = {}, dsv = {};
    methods.forEach(function (m) { sc[m] = new Lab.Scatter($('#cmp-' + m), { W: 330, H: 300, small: true, m: { l: 22, r: 6, t: 6, b: 18 } }); dsv[m] = $('#cmpd-' + m); });
    Lab.dataButtons($('#cmp-data'));
    Lab.bindShared($('#cmp-metric'), null);
    $('#cmp-k').oninput = function () { K = +this.value; renderB(); };
    $('#cmp-mst').onchange = function () { showMST = this.checked; renderB(); };

    function diam(D, g) { var m = 0; for (var a = 0; a < g.length; a++) for (var b = a + 1; b < g.length; b++) m = Math.max(m, D[g[a]][g[b]]); return m; }
    function gap(D, groups) {
      var m = Infinity;
      for (var a = 0; a < groups.length; a++) for (var b = a + 1; b < groups.length; b++) groups[a].forEach(function (i) { groups[b].forEach(function (j) { m = Math.min(m, D[i][j]); }); });
      return m;
    }
    function renderB() {
      var N = Lab.P.length, D = Lab.D();
      K = Math.max(1, Math.min(K, Math.max(1, N)));
      $('#cmp-k').max = Math.max(1, Math.min(10, N)); $('#cmp-k').value = K; $('#cmp-kv').textContent = K;
      var rows = [], mst = N > 1 ? M.mst(D).edges : [];
      var cutSet = {};
      if (N > 1) mst.slice().sort(function (a, b) { return b.w - a.w; }).slice(0, K - 1).forEach(function (e) { cutSet[e.u + '-' + e.v] = 1; });
      methods.forEach(function (m) {
        var tr = Lab.tree(m), cc = M.cutColors(N, tr.merges, K), groups = M.clustersAtStep(N, tr.merges, N - K);
        sc[m].render({ P: Lab.P, color: function (i) { return UI.col(cc.point[i]); }, labels: false,
          blobs: groups.filter(function (g) { return g.length > 1; }).map(function (g) { return { mem: g, color: UI.col(cc.point[g[0]]) }; }),
          mst: m === 'single' && showMST ? mst.map(function (e) { return { u: e.u, v: e.v, cut: !!cutSet[e.u + '-' + e.v] }; }) : null });
        Lab.drawDendro(dsv[m], N, tr.merges, { W: 330, H: 150, K: K, small: true, cutH: N > 1 ? (function () {
          var lo = N - K - 1 >= 0 ? tr.merges[N - K - 1].height : 0, hi = N - K < tr.merges.length ? tr.merges[N - K].height : tr.merges[tr.merges.length - 1].height * 1.08;
          return (lo + hi) / 2;
        })() : null });
        var sizes = groups.map(function (g) { return g.length; }).sort(function (a, b) { return b - a; });
        rows.push({ m: m, sizes: sizes, diam: Math.max.apply(null, groups.map(function (g) { return diam(D, g); })), gap: K > 1 ? gap(D, groups) : NaN });
      });
      var bestD = Math.min.apply(null, rows.map(function (r) { return r.diam; })), bestG = Math.max.apply(null, rows.map(function (r) { return r.gap; }));
      var h = '<table class="data"><tr><th>linkage</th><th>cluster sizes</th><th>largest diameter (max within-cluster d)</th><th>smallest gap (min between-cluster d)</th></tr>';
      rows.forEach(function (r) {
        h += '<tr><td>' + r.m + '</td><td>' + r.sizes.join(' · ') + '</td><td class="' + (Math.abs(r.diam - bestD) < 1e-9 ? 'win' : '') + '">' + UI.fmt(r.diam, 3) + '</td><td class="' + (Math.abs(r.gap - bestG) < 1e-9 ? 'win' : '') + '">' + (isNaN(r.gap) ? '—' : UI.fmt(r.gap, 3)) + '</td></tr>';
      });
      $('#cmp-table').innerHTML = h + '</table>';
      var same = rows.every(function (r) { return r.sizes.join() === rows[0].sizes.join(); });
      $('#cmp-verdict').innerHTML = same ? 'At K = ' + K + ' the three linkages give clusters of the same sizes here; try K = 2 or the <b>chain</b> or <b>elongated</b> data.' :
        'Same points, same distances, different answers. Green marks the best value in each column: complete linkage aims for small diameters, single linkage for big gaps.';
      renderMST(D, N, mst);
    }

    /* ------------------------------------------------ C1. MST check (live) */
    function renderMST(D, N, mst) {
      if (N < 2) { $('#mst-check').innerHTML = ''; return; }
      var hs = Lab.tree('single').merges.map(function (m) { return m.height; });
      var ws = mst.map(function (e) { return e.w; }).sort(function (a, b) { return a - b; });
      var match = hs.every(function (v, i) { return Math.abs(v - ws[i]) < 1e-9; });
      var fromMST = M.singleFromMST(D), sameTree = M.signature(fromMST.merges).join('|') === M.signature(Lab.tree('single').merges).join('|');
      var show = function (arr) { return arr.slice(0, 10).map(function (v) { return UI.fmt(v, 2); }).join(', ') + (arr.length > 10 ? ', …' : ''); };
      $('#mst-check').innerHTML = '<p><b>Single-link merge heights:</b> <span class="num">' + show(hs) + '</span></p>' +
        '<p><b>MST edge lengths, sorted:</b> <span class="num">' + show(ws) + '</span></p>' +
        '<p class="' + (match ? 'okline' : 'badline') + '">' + (!match ? '✗ mismatch' : sameTree ? '✓ Identical for all ' + (N - 1) + ' merges, and adding MST edges shortest-first (Kruskal) rebuilds the same tree.' :
          '✓ Identical heights for all ' + (N - 1) + ' merges. (Some distances tie here, so Kruskal may join equal-length edges in a different order; the partitions at every height are the same.)') + '</p>';
    }

    /* ------------------------------------------------ C2. chaining demo */
    $('#chain-go').onclick = function () { Lab.seed = 4; Lab.load('chain', false); K = 2; renderB(); document.getElementById('cmp-anchor').scrollIntoView({ behavior: 'smooth', block: 'start' }); };

    /* ------------------------------------------------ C3. invariance */
    var invSeed = 11, invKey = 'sq', invP = null;
    function invData(seed) { var r = M.rng(seed), P = []; for (var i = 0; i < 7; i++) P.push([M.round1(0.5 + 9 * r()), M.round1(0.5 + 9 * r())]); return P; }
    invP = invData(invSeed);
    $('#inv-f').onchange = function () { invKey = this.value; renderInv(); };
    $('#inv-new').onclick = function () { invSeed = 1 + Math.floor(Math.random() * 99999); invP = invData(invSeed); renderInv(); };
    $('#inv-find').onclick = function () {
      var fn = M.transforms[invKey].f;
      for (var s = invSeed + 1; s < invSeed + 5000; s++) {
        var P = invData(s), D = M.distMatrix(P);
        if (M.signature(M.hac(D, 'average').merges).join('|') !== M.signature(M.hac(M.transformD(D, fn), 'average').merges).join('|')) { invSeed = s; invP = P; renderInv(); return; }
      }
      $('#inv-msg').textContent = 'No counterexample in 5000 tries for this transform (as expected if it is affine).';
    };
    function renderInv() {
      $('#inv-msg').textContent = '';
      var D = M.distMatrix(invP), T = M.transforms[invKey], D2 = M.transformD(D, T.f), N = invP.length;
      var h = '<table class="data"><tr><th>linkage</th><th>merge order unchanged?</th><th>first difference</th></tr>';
      var trees = {};
      ['single', 'complete', 'average'].forEach(function (m) {
        var a = M.hac(D, m), b = M.hac(D2, m), s1 = M.signature(a.merges), s2 = M.signature(b.merges), k = M.firstDifference(s1, s2);
        trees[m] = [a, b];
        h += '<tr><td>' + m + '</td><td class="' + (k < 0 ? 'win' : 'lose') + '">' + (k < 0 ? '✓ same tree' : '✗ different') + '</td><td>' + (k < 0 ? '—' : 'merge ' + (k + 1) + ': {' + s1[k].split(',').map(function (x) { return +x + 1; }).join(',') + '} vs {' + s2[k].split(',').map(function (x) { return +x + 1; }).join(',') + '}') + '</td></tr>';
      });
      UI.html($('#inv-table'), h + '</table>');
      UI.html($('#inv-tex'), UI.tx(T.tex));
      Lab.drawDendro($('#inv-d1'), N, trees.average[0].merges, { W: 330, H: 190, K: 3 });
      Lab.drawDendro($('#inv-d2'), N, trees.average[1].merges, { W: 330, H: 190, K: 3 });
      var sv = $('#inv-pts');
      var fr = UI.frame(sv, { W: 220, H: 190, x: [0, 10], y: [0, 10], equal: true, m: { l: 20, r: 6, t: 6, b: 16 }, nx: 3, ny: 3 });
      sv.setAttribute('viewBox', '0 0 220 190');
      var cc = M.cutColors(N, trees.average[0].merges, 3);
      invP.forEach(function (p, i) {
        UI.el('circle', { cx: fr.sx(p[0]), cy: fr.sy(p[1]), r: 5, fill: UI.col(cc.point[i]), 'class': 'pt' }, fr.top);
        UI.el('text', { x: fr.sx(p[0]) + 7, y: fr.sy(p[1]) - 5, 'class': 'ptlab' }, fr.top).textContent = i + 1;
      });
    }
    renderInv();

    Lab.on(function () { renderB(); });
    renderB();
  });
})();
