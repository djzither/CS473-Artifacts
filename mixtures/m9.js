/* ============================================================================
   Module 9: Normalized cuts and random walks (Murphy §21.5.1, §21.5.4).
   Uses window.CGraph from m8.js.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$;

  var POS = [[0.05, 0.22], [0.05, 0.8], [0.27, 0.05], [0.31, 0.62], [0.62, 0.36], [0.66, 0.9], [0.88, 0.1], [0.9, 0.6], [1, 0.98]];
  var EDGES = [[0, 1, 1], [0, 2, 1], [0, 3, 0.8], [1, 3, 1], [2, 3, 0.9], [4, 5, 1], [4, 6, 1], [5, 7, 0.9], [6, 7, 1], [4, 7, 0.8], [3, 4, 0.25], [3, 5, 0.15], [7, 8, 0.2]];
  var START_SIDE = [0, 0, 0, 0, 0, 1, 1, 1, 1];

  UI.module('m9', function () {
    var CG = window.CGraph, sub = CG.sub, f2 = function (v) { return UI.fx(v, 2); }, f3 = function (v) { return UI.fx(v, 3); }, f4 = function (v) { return UI.fx(v, 4); };
    var sec = document.getElementById('m9');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 9 · §21.5.1 Normalized cuts · §21.5.4 Connections: random walks and kernel PCA</p>',
      '<h2>Normalized cuts: what spectral clustering is really optimizing</h2>',
      '<p class="lede-s">Module 8 showed that eigenvectors find connected pieces. Here we ask what <i>objective</i> they optimize when the pieces are not perfectly separate. ',
      'The answer is the normalized cut. It is easiest to see in two pictures: scissors cutting edges, and a random walker who rarely leaves home.</p>',
      '<div class="path"><span>cut</span><span>why min-cut isolates nodes</span><span>degree &amp; volume</span><span>Ncut</span><span>random walker</span><span>kernel PCA</span></div></div>',

      '<div class="card"><h3>' + UI.stage('problem') + 'Split a graph into two groups by cutting as little as possible</h3>',
      '<div class="grid2"><div class="explain"><p>We want to split the nodes into ' + UI.tx('A') + ' and ' + UI.tx('\\bar A') + ' so that strongly connected nodes stay together. The obvious objective is the total weight of the edges we cut:</p>',
      UI.td('\\operatorname{cut}(A,\\bar A)=\\sum_{i\\in A}\\sum_{j\\in\\bar A} w_{ij}'),
      '<p>' + UI.stage('fail') + '<b>Minimizing it alone fails.</b> The cheapest cut usually snips off a single weakly attached node. In the graph below, node 9 hangs on by one edge of weight 0.2. Cutting it off costs 0.2, which is less than separating the two real groups (0.25 + 0.15 = 0.40). The min cut answers &ldquo;which node is loneliest?&rdquo; when we wanted &ldquo;what are the clusters?&rdquo;</p></div>',
      '<div class="explain"><p>' + UI.stage('intuition') + '<b>Fix: charge a cut relative to the size of what it separates.</b> Cutting 0.2 off a group whose total connection strength is 0.2 removes <i>all</i> of that group&rsquo;s connections, a 100% cut. Cutting 0.4 between two groups each holding about 10 units of connection strength removes only about 4%. ',
      'Normalizing by <b>volume</b> (total degree) of each side makes tiny groups expensive automatically.</p>',
      UI.td('\\operatorname{Ncut}(A,\\bar A)=\\frac12\\left(\\frac{\\operatorname{cut}(A,\\bar A)}{\\operatorname{vol}(A)}+\\frac{\\operatorname{cut}(\\bar A,A)}{\\operatorname{vol}(\\bar A)}\\right)'),
      '<p class="note">Murphy writes the K-way version ' + UI.tx('\\operatorname{Ncut}(A_1,\\dots,A_K)=\\frac12\\sum_k \\operatorname{cut}(A_k,\\bar A_k)/\\operatorname{vol}(A_k)') + '. Some texts drop the ' + UI.tx('\\frac12') + ', which only rescales it.</p></div></div></div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Cut it yourself</h3><span class="tag">click a node to switch its side · click an edge to change its weight</span></div>',
      '<div class="grid-pr"><div class="col"><svg id="c9-g" class="plot c-graph" role="img" aria-label="Graph with two sides A and B"></svg>',
      '<div class="legend"><span><span class="dotc" style="background:' + UI.col(0) + '"></span>side A</span><span><span class="dotc" style="background:' + UI.col(1) + '"></span>side B (Ā)</span><span><span class="sw c-cutsw"></span>cut edge</span></div>',
      '<div class="btn-row sm"><button class="btn" id="c9-mincut">Show best min cut</button><button class="btn" id="c9-minncut">Show best Ncut</button><button class="btn btn-quiet" id="c9-reset">Reset graph</button></div>',
      '<div id="c9-edit"></div></div>',
      '<div class="col"><div class="calc" id="c9-calc"></div><div class="stats three" id="c9-stats"></div></div></div>',
      '<div class="grid2"><div class="col"><h3 class="mini-h">All 2-way splits ranked by <b>cut</b> (smallest first)</h3><div id="c9-rank-cut" class="tablewrap"></div></div>',
      '<div class="col"><h3 class="mini-h">All 2-way splits ranked by <b>Ncut</b></h3><div id="c9-rank-ncut" class="tablewrap"></div></div></div>',
      '<p class="note">With 9 nodes there are ' + UI.tx('2^{8}-1=255') + ' splits; we score every one by brute force. Click a row to apply it. Real graphs have far too many splits (minimizing Ncut is NP-hard), which is why spectral clustering solves a <i>relaxed</i> version with eigenvectors instead.</p>',
      '<div id="c9-q-single"></div></div>',

      '<div class="card"><h3>' + UI.stage('vars') + UI.stage('example') + 'Weighted degree and volume, with numbers</h3>',
      '<div class="grid2"><div class="col"><div class="vars">',
      UI.tx('d_i=\\sum_j w_{ij}') + '<span><b>weighted degree</b>: total weight of node i&rsquo;s edges. A node with many strong edges has a large degree.</span>',
      UI.tx('\\operatorname{vol}(A)=\\sum_{i\\in A} d_i') + '<span><b>volume</b>: the total degree of a group, its &ldquo;amount of connection.&rdquo; Unlike ' + UI.tx('|A|') + ' (the number of nodes), it counts how strongly the nodes are wired.</span>',
      UI.tx('\\operatorname{vol}(V)') + '<span>volume of the whole graph. Each edge adds its weight to <i>two</i> degrees, so ' + UI.tx('\\operatorname{vol}(V)=2\\sum_{\\text{edges}}w_{ij}') + '.</span>',
      UI.tx('\\operatorname{cut}(A,\\bar A)') + '<span>weight crossing between the sides. Note ' + UI.tx('\\operatorname{vol}(A)=2\\,w(A\\text{ internal})+\\operatorname{cut}(A,\\bar A)') + ', so ' + UI.tx('\\operatorname{cut}/\\operatorname{vol}') + ' is the <i>fraction</i> of A&rsquo;s connection strength that leaves A.</span>',
      '</div></div><div class="col"><div id="c9-degtab" class="tablewrap"></div><div id="c9-volcalc" class="calc"></div></div></div>',
      '<div id="c9-q-ncut"></div></div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'A random walker: why clusters trap it</h3><span class="tag">P = D⁻¹W</span></div>',
      '<p class="lede-s">' + UI.stage('intuition') + 'Put a walker on a node. At each step it picks one of its edges with probability proportional to the weight: ' + UI.tx('P_{ij}=w_{ij}/d_i') + '. Inside a cluster most of the weight points back into the cluster, so the walker wanders around for a long time before it crosses. ',
      'A good cluster is a place a random walker finds hard to leave. The sides A and B are the ones you chose above.</p>',
      '<div class="grid-pr"><div class="col"><svg id="c9-w" class="plot c-graph" role="img" aria-label="Random walker on the graph"></svg>',
      '<div class="btn-row sm"><div id="c9-player"></div><button class="btn" id="c9-ff">Fast-forward 5,000 steps</button></div><p class="note" id="c9-wstep"></p></div>',
      '<div class="col"><figure class="mat"><figcaption>' + UI.tx('P=D^{-1}W') + ' <span class="dim">rows sum to 1; current row highlighted</span></figcaption><div class="mwrap" id="c9-P"></div></figure>',
      '<svg id="c9-bars" class="plot" role="img" aria-label="Visit frequencies compared with the stationary distribution"></svg>',
      '<div class="legend"><span><span class="sw pc1"></span>fraction of time at node</span><span><span class="sw c-pisw"></span>stationary π<sub>i</sub> = d<sub>i</sub> / vol(V)</span></div></div></div>',
      '<div class="stats" id="c9-wstats"></div>',
      '<div class="grid2"><div class="col"><h3>' + UI.stage('eq') + 'The bridge to Ncut</h3>',
      '<ol class="calc-steps"><li>In the long run the walker sits at node ' + UI.tx('i') + ' with probability ' + UI.tx('\\pi_i=d_i/\\operatorname{vol}(V)') + '. Check: ' + UI.tx('\\sum_i\\pi_iP_{ij}=\\sum_i\\frac{d_i}{\\operatorname{vol}V}\\frac{w_{ij}}{d_i}=\\frac{d_j}{\\operatorname{vol}V}=\\pi_j') + '.</li>',
      '<li>Given that it is in ' + UI.tx('A') + ', it is at ' + UI.tx('i\\in A') + ' with probability ' + UI.tx('\\pi_i/\\pi(A)=d_i/\\operatorname{vol}(A)') + '.</li>',
      '<li>So the chance its next step leaves ' + UI.tx('A') + ' is' + UI.td('P(\\bar A\\mid A)=\\sum_{i\\in A}\\frac{d_i}{\\operatorname{vol}(A)}\\sum_{j\\in\\bar A}\\frac{w_{ij}}{d_i}=\\frac{\\operatorname{cut}(A,\\bar A)}{\\operatorname{vol}(A)}') + '</li>',
      '<li>Therefore ' + UI.tx('\\operatorname{Ncut}(A,\\bar A)=\\tfrac12\\big[P(\\bar A\\mid A)+P(A\\mid\\bar A)\\big]') + ' (Meilă &amp; Shi, 2001). <b>Minimizing Ncut means choosing sides that the walker rarely leaves.</b></li></ol></div>',
      '<div class="col"><div class="calc" id="c9-walkcalc"></div><div id="c9-q-walk"></div></div></div></div>',

      '<div class="card"><h3>' + UI.stage('meaning') + 'Connections: the random-walk Laplacian and kernel PCA</h3>',
      '<div class="grid2"><div class="explain">',
      '<p><b>Random-walk Laplacian.</b> ' + UI.tx('L_{\\text{rw}}=D^{-1}L=I-D^{-1}W=I-P') + '. If ' + UI.tx('Pv=\\mu v') + ' then ' + UI.tx('L_{\\text{rw}}v=(1-\\mu)v') + ', so the <i>smallest</i> eigenvalues of ' + UI.tx('L_{\\text{rw}}') + ' are the <i>largest</i> of ' + UI.tx('P') + '. Those are the slowest-mixing directions of the walk: functions that stay nearly constant for many steps because the walker stays inside a cluster. ',
      UI.tx('L_{\\text{rw}}') + ' and ' + UI.tx('L_{\\text{sym}}') + ' have the same eigenvalues (they are similar matrices, ' + UI.tx('L_{\\text{rw}}=D^{-1/2}L_{\\text{sym}}D^{1/2}') + '), and their eigenvectors are related by ' + UI.tx('v=D^{-1/2}u') + '.</p>',
      '<p><b>Kernel PCA.</b> Kernel PCA embeds the data using the <i>top</i> eigenvectors of a (centered) kernel matrix ' + UI.tx('K_{ij}=\\kappa(x_i,x_j)') + '. Spectral clustering uses the <i>bottom</i> eigenvectors of ' + UI.tx('L_{\\text{sym}}=I-D^{-1/2}WD^{-1/2}') + ', which are the <i>top</i> eigenvectors of ' + UI.tx('D^{-1/2}WD^{-1/2}') + '. ',
      'That is a kernel matrix too: the Gaussian similarity ' + UI.tx('W') + ', normalized by degree. So the spectral embedding is kernel PCA with a degree-normalized (and usually k-NN sparsified) kernel, without centering, followed by row normalization and K-means. The same family includes Laplacian eigenmaps (§20.4).</p></div>',
      '<div class="col"><h3 class="mini-h">For the graph above</h3><div id="c9-eigtab" class="tablewrap"></div><p class="note">Every eigenvalue of ' + UI.tx('P') + ' equals 1 minus an eigenvalue of ' + UI.tx('L_{\\text{rw}}') + ' (= of ' + UI.tx('L_{\\text{sym}}') + '). The eigenvalue 1 of ' + UI.tx('P') + ' (constant vector) is the walker&rsquo;s &ldquo;stay forever&rdquo; mode. The next one near 1 is the two-cluster mode.</p></div></div></div>'
    ].join(''));

    /* ---------------- state */
    var G, side, selEdge = null, W, d, bests;
    function reset() {
      G = { n: POS.length, pos: POS.map(function (p) { return p.slice(); }), edges: EDGES.map(function (e) { return { i: e[0], j: e[1], w: e[2] }; }) };
      side = START_SIDE.slice(); selEdge = null;
    }
    reset();
    function inA() { return side.map(function (s) { return s === 0; }); }
    function setName(z, lab) { var o = []; z.forEach(function (v, i) { if (v === lab) o.push(i + 1); }); return '{' + o.join(',') + '}'; }

    function compute() { W = M.graphW(G.n, G.edges); d = M.degree(W); bests = M.bestBipartitions(W); }
    function cutEdge(e) { return side[e.i] !== side[e.j]; }

    function drawCutGraph() {
      CG.draw($('#c9-g'), G, {
        nodeFill: function (i) { return UI.alpha(UI.col(side[i]), 0.85); }, nodeClass: function () { return 'onfill'; },
        nodeSub: function (i) { return 'd=' + f2(d[i]); },
        edgeClass: function (e, k) { return (cutEdge(e) ? 'cut ' : '') + (selEdge === k ? 'sel' : ''); }
      });
    }
    function ncutParts() {
      var a = inA(), c = M.cut(W, a), vA = M.vol(W, a), vB = M.vol(W, a.map(function (x) { return !x; }));
      return { c: c, vA: vA, vB: vB, ncut: vA > 0 && vB > 0 ? 0.5 * (c / vA + c / vB) : NaN };
    }
    function drawCalc() {
      var p = ncutParts(), ce = G.edges.filter(cutEdge), A = [], B = [];
      side.forEach(function (s, i) { (s === 0 ? A : B).push(i); });
      /* a sum written as symbols, then numbers, then the total; long sums wrap every 4 terms */
      var wrap = function (ts) { var o = []; for (var k = 0; k < ts.length; k += 4) o.push(ts.slice(k, k + 4).join('+')); return o.length ? o.join('\\\\ &\\quad+') : '0'; };
      var sumBlock = function (lhs, sym, num, tot) {
        return UI.td('\\begin{aligned}' + lhs + ' &= ' + wrap(sym) + (num.length ? '\\\\ &= ' + wrap(num) : '') + '\\\\ &= \\mathbf{' + tot + '}\\end{aligned}');
      };
      var h = '<p><b>A</b> = ' + setName(side, 0) + ', &nbsp;<b>Ā</b> = ' + setName(side, 1) + '</p>' +
        sumBlock('\\operatorname{cut}(A,\\bar A)', ce.map(function (e) { return 'w_{' + (e.i + 1) + ',' + (e.j + 1) + '}'; }), ce.map(function (e) { return f2(e.w); }), f3(p.c)) +
        sumBlock('\\operatorname{vol}(A)', A.map(function (i) { return 'd_{' + (i + 1) + '}'; }), A.map(function (i) { return f2(d[i]); }), f2(p.vA)) +
        sumBlock('\\operatorname{vol}(\\bar A)', B.map(function (i) { return 'd_{' + (i + 1) + '}'; }), B.map(function (i) { return f2(d[i]); }), f2(p.vB));
      if (isFinite(p.ncut)) h += UI.td('\\begin{aligned}\\operatorname{Ncut} &= \\tfrac12\\Big(\\tfrac{' + f3(p.c) + '}{' + f2(p.vA) + '}+\\tfrac{' + f3(p.c) + '}{' + f2(p.vB) + '}\\Big)\\\\ &= \\tfrac12(' + f4(p.c / p.vA) + '+' + f4(p.c / p.vB) + ')=\\mathbf{' + f4(p.ncut) + '}\\end{aligned}');
      else h += '<p class="c-bad">One side is empty, so this is not a split and Ncut is undefined. Click a node to move it.</p>';
      UI.html($('#c9-calc'), h);
      var mc = bests.minCut, mn = bests.minNcut;
      $('#c9-stats').innerHTML = UI.stat('your cut', f3(p.c), Math.abs(p.c - mc.cut) < 1e-9 ? 'ok' : '') + UI.stat('your Ncut', isFinite(p.ncut) ? f4(p.ncut) : '—', Math.abs(p.ncut - mn.ncut) < 1e-9 ? 'ok' : '') +
        UI.stat('nodes in A / Ā', A.length + ' / ' + B.length);
    }
    function rankTable(host, key) {
      var all = bests.all.slice().sort(function (a, b) { return a[key] - b[key]; }).slice(0, 7);
      var h = '<table class="data click"><tr><th>side containing 9</th><th>other side</th><th>cut</th><th>Ncut</th></tr>' + all.map(function (b, r) {
        var cur = b.z.every(function (v, i) { return v === side[i]; }) || b.z.every(function (v, i) { return v !== side[i]; });
        return '<tr class="' + (cur ? 'sel' : '') + (r === 0 ? ' best' : '') + '" data-z="' + b.z.join('') + '"><td>' + setName(b.z, 1) + '</td><td>' + setName(b.z, 0) + '</td><td>' + f3(b.cut) + '</td><td>' + f4(b.ncut) + '</td></tr>';
      }).join('') + '</table>';
      host.innerHTML = h;
    }
    function drawEdit() {
      var host = $('#c9-edit');
      if (selEdge === null) { host.innerHTML = ''; return; }
      var e = G.edges[selEdge];
      host.innerHTML = '<div class="c-wedit"><label class="ctl grow"><span>weight w<sub>' + (e.i + 1) + ',' + (e.j + 1) + '</sub> = <b id="c9-w-v">' + f2(e.w) + '</b></span><input type="range" id="c9-wsl" min="0.05" max="2" step="0.05" value="' + e.w + '"></label><button class="btn btn-quiet" id="c9-wdone">Done</button></div>';
      $('#c9-wsl').oninput = function () { e.w = +this.value; $('#c9-w-v').textContent = f2(e.w); refresh(true); };
      $('#c9-wdone').onclick = function () { selEdge = null; refresh(); };
    }
    function drawDeg() {
      var h = '<table class="data"><tr><th>node</th><th>edges (weights)</th><th>d<sub>i</sub></th><th>side</th></tr>';
      for (var i = 0; i < G.n; i++) {
        var nb = []; for (var j = 0; j < G.n; j++) if (W[i][j] > 0) nb.push((j + 1) + ' (' + f2(W[i][j]) + ')');
        h += '<tr><td>' + (i + 1) + '</td><td>' + nb.join(', ') + '</td><td>' + f2(d[i]) + '</td><td>' + UI.cchip(side[i], side[i] === 0 ? 'A' : 'Ā') + '</td></tr>';
      }
      $('#c9-degtab').innerHTML = h + '</table>';
      var tot = 0; G.edges.forEach(function (e) { tot += e.w; });
      var p = ncutParts();
      UI.html($('#c9-volcalc'), UI.td('\\operatorname{vol}(V)=\\sum_i d_i=' + f2(M.sum(d)) + '=2\\times\\underbrace{' + f2(tot) + '}_{\\text{total edge weight}}') +
        '<p>Fraction of A&rsquo;s connection strength that crosses: ' + UI.tx('\\operatorname{cut}/\\operatorname{vol}(A)=' + f3(p.c) + '/' + f2(p.vA) + '=' + (p.vA ? f4(p.c / p.vA) : '—')) +
        '. Isolating node 9 alone would give ' + UI.tx('d_9/d_9=1') + ': 100% of its connections cut.</p>');
    }
    function refresh(keepEdit) { compute(); drawCutGraph(); drawCalc(); rankTable($('#c9-rank-cut'), 'cut'); rankTable($('#c9-rank-ncut'), 'ncut'); if (!keepEdit) drawEdit(); drawDeg(); drawWalkGraph(); drawWalkStats(); drawEigTab(); }

    $('#c9-g').addEventListener('click', function (ev) {
      var n = ev.target.closest('[data-node]'), e = ev.target.closest('[data-edge]');
      if (n) { var i = +n.getAttribute('data-node'); side[i] = 1 - side[i]; refresh(true); }
      else if (e) { selEdge = +e.getAttribute('data-edge'); refresh(); }
    });
    sec.addEventListener('click', function (ev) {
      var tr = ev.target.closest('tr[data-z]'); if (!tr) return;
      side = tr.getAttribute('data-z').split('').map(Number); refresh(true);
    });
    $('#c9-mincut').onclick = function () { side = bests.minCut.z.slice(); refresh(true); };
    $('#c9-minncut').onclick = function () { side = bests.minNcut.z.slice(); refresh(true); };
    $('#c9-reset').onclick = function () { reset(); resetWalk(); refresh(); };

    /* ---------------- random walker */
    var r = M.rng(2026), cur = 0, path = [0], visits, lastMsg = '';
    function resetWalk() { cur = 0; path = [0]; lastMsg = 'The walker starts at node 1. Press Step or Play.'; }
    resetWalk();
    var wsvg = $('#c9-w'), walker = null;
    function drawWalkGraph() {
      CG.draw(wsvg, G, {
        nodeFill: function (i) { return UI.alpha(UI.col(side[i]), 0.3 + (i === cur ? 0.6 : 0)); },
        nodeClass: function (i) { return i === cur ? 'sel' : ''; },
        edgeClass: function (e) { return (cutEdge(e) ? 'cut ' : '') + ((e.i === cur || e.j === cur) ? 'c-active' : ''); }
      });
      var p = CG.px(G.pos[cur]);
      walker = UI.el('g', { 'class': 'c-walker', style: 'transform:translate(' + p[0] + 'px,' + p[1] + 'px)' }, wsvg);
      UI.el('circle', { cx: 0, cy: 0, r: 8 }, walker);
      UI.html($('#c9-P'), UI.matrix(M.transition(W), { d: 2, rows: M.range(G.n).map(function (i) { return i + 1; }), cols: M.range(G.n).map(function (i) { return i + 1; }),
        cls: function (i, j) { return i === cur ? (W[i][j] > 0 ? 'hl-cell' : 'hl-row') : ''; },
        attr: function (i, j) { return 'data-tip="' + UI.esc(W[i][j] > 0 ? 'P' + sub(i, j) + ' = w' + sub(i, j) + '/d' + sub(i) + ' = ' + f2(W[i][j]) + '/' + f2(d[i]) + ' = ' + f3(W[i][j] / d[i]) : 'no edge ' + (i + 1) + '–' + (j + 1) + ' → 0') + '"'; } }));
    }
    function stepWalk(quiet) {
      var P = M.transition(W), from = cur, u = r();
      cur = M.walkStep(P, cur, u); path.push(cur);
      if (path.length > 200000) path = path.slice(-100000);
      if (!quiet) {
        var row = []; for (var j = 0; j < G.n; j++) if (P[from][j] > 0) row.push((j + 1) + ': ' + f2(P[from][j]));
        lastMsg = 'Step ' + (path.length - 1) + ': at node ' + (from + 1) + ', the choices are {' + row.join(', ') + '}. Moved to <b>' + (cur + 1) + '</b>' +
          (side[from] !== side[cur] ? ' <span class="c-bad">(crossed the cut!)</span>' : '') + '.';
      }
    }
    function drawWalkStats() {
      var n = G.n, cnt = M.zeros(n); path.forEach(function (i) { cnt[i]++; });
      var T = path.length, pi = M.stationary(W);
      var F = CG.frame($('#c9-bars'), { W: 420, H: 190, m: { l: 40, r: 8, t: 8, b: 28 }, x: [0.4, n + 0.6], y: [0, Math.max(0.25, Math.max.apply(null, pi) * 1.25)], xt: M.range(n).map(function (i) { return i + 1; }), ny: 3, xlabel: 'node' });
      for (var i = 0; i < n; i++) {
        var fr = cnt[i] / T;
        UI.el('rect', { x: F.sx(i + 1) - 11, y: F.sy(fr), width: 22, height: Math.max(0, F.sy(0) - F.sy(fr)), fill: UI.col(side[i]), 'fill-opacity': 0.75 }, F.g);
        UI.el('line', { x1: F.sx(i + 1) - 15, x2: F.sx(i + 1) + 15, y1: F.sy(pi[i]), y2: F.sy(pi[i]), 'class': 'c-pi' }, F.g);
      }
      var a = inA(), st = M.walkStats(path, a), theory = M.escapeProb(W, a), timeA = 0;
      path.forEach(function (i) { if (a[i]) timeA++; });
      var vA = M.vol(W, a), vV = M.sum(d);
      $('#c9-wstats').innerHTML = UI.stat('steps', T - 1) + UI.stat('time in A', (100 * timeA / T).toFixed(1) + '%') + UI.stat('π(A) = vol(A)/vol(V)', (100 * vA / vV).toFixed(1) + '%') +
        UI.stat('leave rate from A (observed)', st.fromA ? f4(st.rate) : '—') + UI.stat('cut(A,Ā)/vol(A) (theory)', f4(theory), 'c1') + UI.stat('mean stay in A ≈ 1/rate', theory > 0 ? f2(1 / theory) + ' steps' : '∞');
      $('#c9-wstep').innerHTML = lastMsg;
      var b = a.map(function (x) { return !x; }), stB = M.walkStats(path, b), thB = M.escapeProb(W, b), p = ncutParts();
      UI.html($('#c9-walkcalc'), '<p><b>Live numbers for your split</b> (' + (T - 1) + ' steps so far)</p>' +
        UI.td('P(\\bar A\\mid A)=\\frac{\\operatorname{cut}}{\\operatorname{vol}(A)}=\\frac{' + f3(p.c) + '}{' + f2(p.vA) + '}=' + f4(theory) + '\\quad(\\text{observed } ' + (st.fromA ? f4(st.rate) : '-') + ')') +
        UI.td('P(A\\mid\\bar A)=\\frac{' + f3(p.c) + '}{' + f2(p.vB) + '}=' + f4(thB) + '\\quad(\\text{observed } ' + (stB.fromA ? f4(stB.rate) : '-') + ')') +
        (isFinite(p.ncut) ? UI.td('\\tfrac12\\,(' + f4(theory) + '+' + f4(thB) + ')=' + f4(0.5 * (theory + thB)) + '=\\operatorname{Ncut}\\ \\checkmark') : '') +
        '<p class="note">Observed rates converge to the theory as the walk gets longer. Use fast-forward.</p>');
    }
    function moveWalker() {
      var p = CG.px(G.pos[cur]);
      drawWalkGraph();
      /* animate from the previous node */
      var prev = path.length > 1 ? path[path.length - 2] : cur, q = CG.px(G.pos[prev]);
      walker.style.transition = 'none'; walker.style.transform = 'translate(' + q[0] + 'px,' + q[1] + 'px)';
      walker.getBoundingClientRect();
      walker.style.transition = 'transform 0.35s ease'; walker.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    }
    UI.player($('#c9-player'), {
      interval: 550,
      step: function () { stepWalk(false); moveWalker(); drawWalkStats(); return true; },
      reset: function () { resetWalk(); drawWalkGraph(); drawWalkStats(); }
    });
    $('#c9-ff').onclick = function () { for (var t = 0; t < 5000; t++) stepWalk(true); lastMsg = 'Fast-forwarded. Now at node ' + (cur + 1) + '.'; drawWalkGraph(); drawWalkStats(); };

    function drawEigTab() {
      var Es = M.eigSym(M.laplacian(W, 'sym')), n = G.n;
      var h = '<table class="data"><tr><th>k</th><th>λ<sub>k</sub>(L<sub>sym</sub>) = λ<sub>k</sub>(L<sub>rw</sub>)</th><th>μ<sub>k</sub>(P) = 1 − λ<sub>k</sub></th></tr>';
      for (var k = 0; k < n; k++) h += '<tr' + (k === 1 ? ' class="sel"' : '') + '><td>' + (k + 1) + '</td><td>' + f4(Es.vals[k]) + '</td><td>' + f4(1 - Es.vals[k]) + '</td></tr>';
      $('#c9-eigtab').innerHTML = h + '</table>';
    }

    refresh();

    UI.miniQ($('#c9-q-single'), {
      key: 'm9.singleton',
      prompt: '<p>Node ' + UI.tx('v') + ' has degree ' + UI.tx('d_v=0.01') + ' (a nearly isolated outlier). What is the smallest possible value of Ncut for the split ' + UI.tx('A=\\{v\\}') + '?</p>',
      options: ['At least ½, whatever d_v is, because cut({v}, rest) = d_v = vol({v}), so the first term equals 1.',
        'About 0.01, because only 0.01 of weight is cut.',
        '0, because the node is almost disconnected.',
        'It depends on the number of nodes N.'],
      correct: 0,
      hints: ['All of v&rsquo;s edges go to the other side. So what is cut({v}, rest)?', 'vol({v}) = d_v. Divide.'],
      explain: '<ol><li>Every edge of ' + UI.tx('v') + ' crosses the cut, so ' + UI.tx('\\operatorname{cut}=d_v') + '.</li><li>' + UI.tx('\\operatorname{vol}(\\{v\\})=d_v') + ', so the first term is ' + UI.tx('d_v/d_v=1') + '.</li><li>' + UI.tx('\\operatorname{Ncut}=\\tfrac12(1+d_v/\\operatorname{vol}(\\bar A))\\ge\\tfrac12') + '. The ordinary cut would be 0.01, the cheapest possible, which is why min cut loves outliers and Ncut does not.</li></ol>'
    });
    UI.miniQ($('#c9-q-ncut'), {
      key: 'm9.ncut',
      prompt: '<p>A split has ' + UI.tx('\\operatorname{cut}(A,\\bar A)=0.4') + ', ' + UI.tx('\\operatorname{vol}(A)=8') + ' and ' + UI.tx('\\operatorname{vol}(\\bar A)=12') + '. Compute ' + UI.tx('\\operatorname{Ncut}') + ' (Murphy&rsquo;s convention with the ½). Give 4 decimals.</p>',
      answer: 0.5 * (0.4 / 8 + 0.4 / 12), tol: 6e-4,
      hints: ['Two fractions: 0.4/8 and 0.4/12.', '0.4/8 = 0.05 and 0.4/12 ≈ 0.0333. Add them, then halve.'],
      explain: '<p>' + UI.tx('\\operatorname{Ncut}=\\tfrac12(0.4/8+0.4/12)=\\tfrac12(0.05+0.0\\overline3)=\\tfrac12(0.08\\overline3)\\approx0.0417') + '. In random-walk terms, a walker in A leaves with probability 5% per step, and a walker in Ā with probability 3.3%.</p>'
    });
    UI.miniQ($('#c9-q-walk'), {
      key: 'm9.walk',
      prompt: '<p>Why does a random walker started inside a good cluster tend to stay there?</p>',
      options: ['At each node it follows an edge with probability w<sub>ij</sub>/d<sub>i</sub>, and in a good cluster most of each node&rsquo;s weight points inside, so the per-step escape probability cut(A,Ā)/vol(A) is small.',
        'Because the walker remembers where it started.',
        'Because nodes inside a cluster have smaller degrees.',
        'Because P is symmetric.'],
      correct: 0,
      hints: ['The walk is memoryless; look only at P.', 'Average the per-node exit probability over A using the stationary weights d<sub>i</sub>/vol(A).'],
      explain: '<p>The walk is Markov (no memory), and ' + UI.tx('P=D^{-1}W') + ' is generally <i>not</i> symmetric. The escape probability from A at stationarity is ' + UI.tx('\\operatorname{cut}(A,\\bar A)/\\operatorname{vol}(A)') + '. A small Ncut means both sides have small escape probabilities, so the walker stays put.</p>'
    });
  });
})();
