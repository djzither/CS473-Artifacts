/* ============================================================================
   Module 10: Biclustering (Murphy §21.6).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$;

  UI.module('m10', function () {
    var f2 = function (v) { return UI.fx(v, 2); };
    var sec = document.getElementById('m10');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 10 · §21.6 Biclustering · §21.6.1 Basic biclustering · §21.6.2 Nested partitioning</p>',
      '<h2>Biclustering: cluster the rows and the columns at the same time</h2>',
      '<p class="lede-s">So far every method clustered <i>rows</i> (data points) using <i>all</i> columns (features). Some data has structure in both directions: groups of users who like groups of movies, or groups of genes active under groups of conditions. ',
      'Biclustering looks for <b>blocks</b>, meaning a set of rows that behave alike on a set of columns.</p>',
      '<div class="path"><span>problem</span><span>why row clustering is not enough</span><span>reorder by hand</span><span>block model</span><span>fitting</span><span>crosscat</span></div></div>',

      '<div class="card"><h3>' + UI.stage('problem') + UI.stage('fail') + UI.stage('intuition') + 'A ratings table that looks like noise</h3>',
      '<div class="grid3"><p class="pill"><b>Problem.</b> 15 users rated 12 movies (1&ndash;5 stars). The rows and columns arrive in random order, so the table looks like confetti. Are there taste groups? Which movies go together?</p>',
      '<p class="pill"><b>Why ordinary clustering is not enough.</b> K-means on rows groups users, but the columns stay scrambled, and it learns a separate mean for every movie in every group. It does not tell you that <i>Alien</i> and <i>Arrival</i> behave alike. Clustering columns separately ignores the user groups.</p>',
      '<p class="pill"><b>Intuition.</b> A matrix with hidden blocks becomes a checkerboard once you <b>permute rows and columns</b> so that similar ones sit next to each other. Clustering both sides is the same as finding the permutation that reveals the checkerboard.</p></div></div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Reorder the table yourself</h3><span class="tag" id="c10-tag"></span></div>',
      '<p class="lede-s"><b>Drag</b> a user name (left) up or down, or a movie name (top) left or right, to move that row or column. <b>Click</b> a user name to see how the block model scores it. Or use the buttons.</p>',
      '<div class="btn-row sm">',
      '<button class="btn" id="c10-shuffle">Shuffle</button>',
      '<button class="btn" id="c10-sortr">Sort rows by average rating</button>',
      '<button class="btn" id="c10-rows">Ordinary clustering (rows only)</button>',
      '<button class="btn btn-main" id="c10-bi">Bicluster: reveal blocks</button>',
      '<label class="mini">row groups <select id="c10-kr"><option>2</option><option selected>3</option><option>4</option></select></label>',
      '<label class="mini">column groups <select id="c10-kc"><option>2</option><option selected>3</option><option>4</option></select></label>',
      '<label class="mini">noise <select id="c10-noise"><option value="0.3">low</option><option value="0.6" selected>medium</option><option value="1.1">high</option></select></label>',
      '<button class="btn btn-quiet" id="c10-new">New data</button></div>',
      '<div class="grid-pr"><div class="col"><div class="c-heatwrap"><svg id="c10-heat" class="c-heat" role="img" aria-label="Users by movies rating heat map"></svg></div>',
      '<div class="legend" id="c10-legend"></div></div>',
      '<div class="col"><div class="stats" id="c10-stats"></div><div id="c10-theta"></div><div class="calc" id="c10-rowcalc"></div></div></div>',
      '<div class="explain" id="c10-note"></div></div>',

      '<div class="card"><h3>' + UI.stage('eq') + UI.stage('vars') + 'The basic biclustering model (§21.6.1)</h3>',
      '<div class="grid2"><div class="col">',
      UI.td('r_i\\in\\{1,\\dots,K_r\\},\\qquad c_j\\in\\{1,\\dots,K_c\\}'),
      UI.td('p(x_{ij}\\mid r_i=k,\\ c_j=l)=p(x_{ij}\\mid\\theta_{kl})'),
      '<p class="explain3">Each row gets one row cluster and each column gets one column cluster. A cell&rsquo;s distribution depends only on the <i>pair</i> of clusters, its <b>block</b>. Murphy keeps ' + UI.tx('p(x\\mid\\theta_{kl})') + ' generic (Bernoulli for binary data, and so on). For star ratings we use a Gaussian with block mean ' + UI.tx('\\theta_{kl}') + ', so maximizing the likelihood with hard assignments means minimizing</p>',
      UI.td('\\text{SSE}=\\sum_{i,j}\\big(x_{ij}-\\theta_{r_i c_j}\\big)^2'),
      '</div><div class="vars">',
      UI.tx('x_{ij}') + '<span>the observed entry: user i&rsquo;s rating of movie j.</span>',
      UI.tx('r_i') + '<span>user i&rsquo;s <b>row cluster</b> (taste group). Latent, like ' + UI.tx('z_n') + ' in a mixture.</span>',
      UI.tx('c_j') + '<span>movie j&rsquo;s <b>column cluster</b> (genre). Latent too. This is what ordinary clustering does not have.</span>',
      UI.tx('\\theta_{kl}') + '<span>parameter of block (k, l): here, the typical rating that taste group k gives genre l. Only ' + UI.tx('K_rK_c') + ' numbers summarize the whole table.</span>',
      '<span><b>Fitting</b></span><span>Alternate, as in K-means: (1) fix the column clusters and θ, and move each row to the cluster with the smallest squared error; (2) update θ as block averages; (3) do the same for columns; repeat until SSE stops falling. Murphy fits the Bayesian version by Gibbs sampling. Putting Dirichlet-process priors on both sides (the infinite relational model) also lets the data choose ' + UI.tx('K_r') + ' and ' + UI.tx('K_c') + '.</span>',
      '</div></div>',
      '<div class="callout"><b>' + UI.stage('meaning') + 'Ordinary vs. biclustering, side by side.</b> Ordinary clustering of the rows uses a centroid with one number per movie per group (' + UI.tx('K_r\\times C') + ' parameters) and leaves the columns unexplained. Biclustering ties columns together as well, so it needs only ' + UI.tx('K_r\\times K_c') + ' block means. ',
      'It also gives a <i>description</i> on both axes: &ldquo;group 2 loves romance and dislikes action.&rdquo; Compare the SSE and parameter counts in the panel above.</div>',
      '<div id="c10-q-bi"></div></div>',

      '<div class="card"><h3>' + UI.stage('meaning') + 'Nested partitioning: when one row clustering is not enough (§21.6.2)</h3>',
      '<div class="grid2"><div class="explain"><p>Basic biclustering forces <b>one</b> clustering of the rows that must explain <b>every</b> column group. But people can be similar in one respect and different in another. Two users may share a taste in movies but not in music. ',
      'Murphy&rsquo;s <b>nested partitioning</b> (the <i>crosscat</i> model of Shafto et al. and Mansinghka et al.) first partitions the <b>columns into views</b>, and then gives <b>each view its own clustering of the rows</b>.</p>',
      '<p>So a row can be in cluster 1 for the &ldquo;movie&rdquo; view and in cluster 3 for the &ldquo;demographics&rdquo; view. Biclustering is the special case with a single view. Like the infinite relational model, crosscat uses Dirichlet-process priors and is fitted by MCMC, so the number of views and clusters is inferred.</p></div>',
      '<div class="c-cc" id="c10-cc"></div></div>',
      '<div id="c10-q-cc"></div></div>'
    ].join(''));

    /* ---------------- state */
    var data, rowOrd, colOrd, fit = null, rowsFit = null, view = 'shuffled', selRow = null, seed = 9;
    function newData() {
      data = M.makeRatings(seed, +$('#c10-noise').value);
      rowOrd = M.range(data.A.length); colOrd = M.range(data.movies.length); fit = null; rowsFit = null; view = 'shuffled'; selRow = null;
    }
    newData();

    var CW = 40, CH = 25, LW = 50, TH = 112, svg = $('#c10-heat');
    function ratingColor(v) { var t = (v - 1) / 4, a = [238, 242, 248], b = [29, 78, 216]; return 'rgb(' + a.map(function (x, k) { return Math.round(x + (b[k] - x) * t); }).join(',') + ')'; }
    function draw() {
      var R = rowOrd.length, C = colOrd.length, W = LW + C * CW + 8, H = TH + R * CH + 8;
      UI.clear(svg); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.maxWidth = W + 'px';
      var gc = UI.el('g', {}, svg), gl = UI.el('g', {}, svg), gb = UI.el('g', {}, svg);
      rowOrd.forEach(function (i, ri) {
        colOrd.forEach(function (j, ci) {
          var v = data.A[i][j], x = LW + ci * CW, y = TH + ri * CH;
          UI.el('rect', { x: x, y: y, width: CW - 1, height: CH - 1, fill: ratingColor(v), 'class': 'c-cell' + (selRow === i ? ' c-selrow' : ''), 'data-tip': UI.esc(data.users[i] + ' rated ' + data.movies[j] + ': ' + v + '★' + (fit ? ' · block (' + (fit.rz[i] + 1) + ',' + (fit.cz[j] + 1) + '), θ = ' + f2(fit.theta[fit.rz[i]][fit.cz[j]]) : '')) }, gc);
          UI.el('text', { x: x + CW / 2 - 0.5, y: y + CH / 2 + 4, 'text-anchor': 'middle', 'class': 'c-celltxt' + (v >= 4 ? ' dark' : '') }, gc).textContent = v;
        });
        var rc = fit && view === 'bi' ? UI.col(fit.rz[i]) : rowsFit && view === 'rows' ? UI.col(rowsFit.z[i]) : '#46536b';
        var t = UI.el('text', { x: LW - 8, y: TH + ri * CH + CH / 2 + 4, 'text-anchor': 'end', 'class': 'c-rowlab' + (selRow === i ? ' sel' : ''), fill: rc, 'data-row': ri }, gl);
        t.textContent = data.users[i];
      });
      colOrd.forEach(function (j, ci) {
        var cc = fit && view === 'bi' ? UI.col(fit.cz[j]) : '#46536b', x = LW + ci * CW + CW / 2 + 4, y = TH - 8;
        var t = UI.el('text', { x: x, y: y, transform: 'rotate(-60 ' + x + ' ' + y + ')', 'class': 'c-collab', fill: cc, 'data-col': ci }, gl);
        t.textContent = data.movies[j];
      });
      /* block boundaries where the cluster label changes along the current order */
      if (view === 'bi' && fit) {
        for (var ri = 1; ri < R; ri++) if (fit.rz[rowOrd[ri]] !== fit.rz[rowOrd[ri - 1]]) UI.el('line', { x1: LW - 2, x2: LW + C * CW, y1: TH + ri * CH - 0.5, y2: TH + ri * CH - 0.5, 'class': 'c-bound' }, gb);
        for (var ci = 1; ci < C; ci++) if (fit.cz[colOrd[ci]] !== fit.cz[colOrd[ci - 1]]) UI.el('line', { y1: TH - 2, y2: TH + R * CH, x1: LW + ci * CW - 0.5, x2: LW + ci * CW - 0.5, 'class': 'c-bound' }, gb);
      }
      if (view === 'rows' && rowsFit) {
        for (ri = 1; ri < R; ri++) if (rowsFit.z[rowOrd[ri]] !== rowsFit.z[rowOrd[ri - 1]]) UI.el('line', { x1: LW - 2, x2: LW + C * CW, y1: TH + ri * CH - 0.5, y2: TH + ri * CH - 0.5, 'class': 'c-bound' }, gb);
      }
      $('#c10-legend').innerHTML = '<span>rating</span>' + [1, 2, 3, 4, 5].map(function (v) { return '<span><span class="c-rsw" style="background:' + ratingColor(v) + '"></span>' + v + '★</span>'; }).join('') +
        (view === 'bi' ? '<span>· label colors = row / column cluster</span>' : view === 'rows' ? '<span>· user colors = K-means row cluster</span>' : '');
      $('#c10-tag').textContent = { shuffled: 'raw order', manual: 'your order', rows: 'rows clustered, columns untouched', bi: 'rows and columns clustered' }[view];
      stats();
    }
    function stats() {
      var A = data.A, Kr = +$('#c10-kr').value, Kc = +$('#c10-kc').value, tss = M.totalSS(A), C = A[0].length;
      var h = UI.stat('total SS (around mean)', f2(tss));
      if (rowsFit) h += UI.stat('rows-only SSE (' + rowsFit.K + '×' + C + ' = ' + rowsFit.K * C + ' means)', f2(rowsFit.sse) + ' · ' + Math.round(100 * (1 - rowsFit.sse / tss)) + '% explained');
      if (fit) h += UI.stat('bicluster SSE (' + fit.Kr + '×' + fit.Kc + ' = ' + fit.Kr * fit.Kc + ' means)', f2(fit.sse) + ' · ' + Math.round(100 * (1 - fit.sse / tss)) + '% explained', 'ok');
      if (fit) h += UI.stat('recovered groups (users / movies)', Math.round(100 * M.matchAccuracy(fit.rz, data.trueRow, Math.max(fit.Kr, 3))) + '% / ' + Math.round(100 * M.matchAccuracy(fit.cz, data.trueCol, Math.max(fit.Kc, 3))) + '%');
      $('#c10-stats').innerHTML = h;
      if (fit) {
        var th = '<table class="c-theta"><tr><th>θ<sub>kl</sub></th>' + M.range(fit.Kc).map(function (l) { var names = colOrd.filter(function (j) { return fit.cz[j] === l; }).map(function (j) { return data.movies[j]; }); return '<th style="color:' + UI.col(l) + '" data-tip="' + UI.esc(names.join(', ')) + '">movies ' + (l + 1) + '</th>'; }).join('') + '</tr>';
        fit.theta.forEach(function (row, k) {
          th += '<tr><th style="color:' + UI.col(k) + '">users ' + (k + 1) + '</th>' + row.map(function (v) { return '<td style="background:' + ratingColor(v) + ';color:' + (v >= 3.8 ? '#fff' : 'var(--ink)') + '">' + f2(v) + '</td>'; }).join('') + '</tr>';
        });
        UI.html($('#c10-theta'), '<h3 class="mini-h">Block means θ (hover a header for its members)</h3>' + th + '</table>');
      } else $('#c10-theta').innerHTML = '';
      rowCalc();
    }
    function rowCalc() {
      var host = $('#c10-rowcalc');
      if (selRow === null) { host.innerHTML = '<p><b>Click a user name</b> to see the row-assignment step of the fitting algorithm for that user.</p>'; return; }
      var i = selRow, u = data.users[i];
      if (!fit) {
        host.innerHTML = '<p><b>' + u + '</b>: ratings ' + data.A[i].join(', ') + '. Run <b>Bicluster</b> first; then this panel shows how the algorithm decides ' + u + '&rsquo;s row cluster.</p>'; return;
      }
      var costs = M.rowCosts(data.A, i, fit.cz, fit.theta), best = M.argmin(costs);
      var h = '<p><b>Row step for ' + u + '.</b> Hold the column clusters ' + UI.tx('c_j') + ' and the block means fixed. For each row cluster ' + UI.tx('k') + ', add up the squared errors along the row:</p>' + UI.td('\\text{cost}_k=\\sum_j\\big(x_{ij}-\\theta_{k,c_j}\\big)^2') + '<table class="data narrow"><tr><th>k</th><th>terms (first 4 movies in current order)</th><th>cost<sub>k</sub></th></tr>';
      costs.forEach(function (c, k) {
        var terms = colOrd.slice(0, 4).map(function (j) { return '(' + data.A[i][j] + '−' + f2(fit.theta[k][fit.cz[j]]) + ')²'; }).join(' + ');
        h += '<tr class="' + (k === best ? 'best' : '') + '"><td>' + UI.cchip(k, String(k + 1)) + '</td><td>' + terms + ' + …</td><td>' + f2(c) + '</td></tr>';
      });
      h += '</table><p>' + u + ' goes to row cluster <b style="color:' + UI.col(best) + '">' + (best + 1) + '</b>, the smallest cost. ' + (best === fit.rz[i] ? 'This matches the fitted assignment: the algorithm has converged.' : '') + ' The column step is the same with the roles of rows and columns swapped.</p>';
      UI.html(host, h);
    }

    /* ---------------- drag rows / columns; click a row label to select */
    UI.drag(svg, function (ev, pt) {
      var rl = ev.target.closest('[data-row]'), cl = ev.target.closest('[data-col]');
      if (!rl && !cl) return null;
      var isRow = !!rl, from = +(isRow ? rl.getAttribute('data-row') : cl.getAttribute('data-col')), start = isRow ? pt.y : pt.x, moved = false;
      svg.classList.add('dragging');
      var mv = function (p) {
        var delta = (isRow ? p.y : p.x) - start, step = isRow ? CH : CW;
        if (Math.abs(delta) > 4) moved = true;
        var shift = Math.round(delta / step); if (!shift) return;
        var arr = isRow ? rowOrd : colOrd, to = Math.max(0, Math.min(arr.length - 1, from + shift));
        if (to === from) return;
        var it = arr.splice(from, 1)[0]; arr.splice(to, 0, it);
        start += (to - from) * step; from = to; if (view === 'shuffled') view = 'manual'; draw();
      };
      mv.end = function () { svg.classList.remove('dragging'); if (!moved && isRow) { selRow = rowOrd[from]; draw(); } };
      return mv;
    });

    $('#c10-shuffle').onclick = function () { var r = M.rng(Date.now() % 99991); rowOrd = M.shuffle(rowOrd, r); colOrd = M.shuffle(colOrd, r); view = fit ? 'manual' : 'shuffled'; draw(); };
    $('#c10-sortr').onclick = function () { var mean = data.A.map(function (r) { return M.sum(r) / r.length; }); rowOrd = M.argsort(mean.map(function (m) { return -m; })); view = 'manual'; draw(); note('sort'); };
    $('#c10-rows').onclick = function () {
      var K = +$('#c10-kr').value, rf = M.rowsKmeans(data.A, K, 1); rowsFit = { z: rf.z, sse: rf.sse, K: K };
      var mean = data.A.map(function (r) { return M.sum(r) / r.length; });
      rowOrd = M.clusterOrder(rf.z, mean); view = 'rows'; draw(); note('rows');
    };
    $('#c10-bi').onclick = function () {
      var Kr = +$('#c10-kr').value, Kc = +$('#c10-kc').value, b = M.bicluster(data.A, Kr, Kc, { seed: 1 });
      fit = { rz: b.rz, cz: b.cz, theta: b.theta, sse: b.sse, Kr: Kr, Kc: Kc };
      if (!rowsFit || rowsFit.K !== Kr) { var rf = M.rowsKmeans(data.A, Kr, 1); rowsFit = { z: rf.z, sse: rf.sse, K: Kr }; }
      var rmean = data.A.map(function (r) { return M.sum(r) / r.length; }), cmean = M.range(data.movies.length).map(function (j) { return M.sum(data.A.map(function (r) { return r[j]; })) / data.A.length; });
      rowOrd = M.clusterOrder(b.rz, rmean); colOrd = M.clusterOrder(b.cz, cmean); view = 'bi'; draw(); note('bi');
    };
    ['#c10-kr', '#c10-kc'].forEach(function (id) { $(id).onchange = function () { if (view === 'bi') $('#c10-bi').onclick(); else if (view === 'rows') $('#c10-rows').onclick(); }; });
    $('#c10-noise').onchange = function () { newData(); draw(); note(); };
    $('#c10-new').onclick = function () { seed = seed * 7 + 3; newData(); draw(); note(); };

    function note(kind) {
      var h = kind && {
        sort: '<p>Sorting by average rating puts generous raters on top. It is a single ordering on one axis and does not reveal groups, because users with different tastes can have the same average.</p>',
        rows: '<p><b>Ordinary clustering:</b> K-means grouped the <i>users</i> (colored names, separated by lines), but the <i>movies</i> are still scrambled. You can see that users within a group agree, but not <i>on what</i>. The centroid of each group has one value per movie, a separate number for every column.</p>',
        bi: fit && '<p><b>Biclustering:</b> rows and columns were clustered jointly, and the table becomes a checkerboard of ' + fit.Kr + '×' + fit.Kc + ' blocks, each nearly one color. Each block is summarized by one number θ<sub>kl</sub>. Try more groups than really exist (4 × 4): SSE drops only a little, and a block gets split, the same overfitting trade-off as choosing K in a mixture.</p>'
      }[kind];
      UI.html($('#c10-note'), h || '<p>The table is in a random order. Try to reveal structure by dragging, then compare with the buttons.</p>');
    }
    draw(); note();

    /* crosscat sketch */
    (function cc() {
      var h = '<svg viewBox="0 0 360 170" class="plot" role="img" aria-label="Crosscat: columns split into two views, each with its own row clustering">';
      var views = [{ x: 10, cols: 3, rows: [0, 0, 1, 1, 1, 2, 2, 2], name: 'view 1: movie columns' }, { x: 190, cols: 2, rows: [0, 1, 1, 0, 1, 0, 0, 1], name: 'view 2: demographic columns' }];
      views.forEach(function (v, vi) {
        h += '<text x="' + v.x + '" y="14" class="c-cct">' + v.name + '</text>';
        var ord = M.clusterOrder(v.rows);
        ord.forEach(function (r, ri) { for (var c = 0; c < v.cols; c++) h += '<rect x="' + (v.x + c * 34) + '" y="' + (22 + ri * 17) + '" width="32" height="15" fill="' + UI.alpha(UI.col(v.rows[r] + vi * 3), 0.25 + 0.15 * ((r + c) % 3)) + '"/>'; h += '<text x="' + (v.x + v.cols * 34 + 4) + '" y="' + (33 + ri * 17) + '" class="c-cct">row ' + (r + 1) + '</text>'; });
      });
      h += '</svg><p class="note">The same 8 rows, grouped differently in each view. Row order differs between views because each view has its own row clustering.</p>';
      $('#c10-cc').innerHTML = h;
    })();

    UI.miniQ($('#c10-q-bi'), {
      key: 'm10.bicluster',
      prompt: '<p>A 100 × 40 matrix is fitted with 4 row clusters. How many cluster-mean parameters does <b>ordinary</b> row clustering (K-means) use, and how many does a biclustering with ' + UI.tx('K_r=4,\\ K_c=5') + ' use? Enter the difference (ordinary minus bicluster).</p>',
      answer: 4 * 40 - 4 * 5, tol: 1e-9,
      hints: ['K-means centroids live in the column space: one value per column per cluster.', 'Ordinary: 4 × 40. Bicluster: one θ per block, 4 × 5.'],
      explain: '<p>Ordinary: ' + UI.tx('4\\times40=160') + ' centroid entries. Bicluster: ' + UI.tx('4\\times5=20') + ' block means. Difference ' + UI.tx('=140') + '. The bicluster model is far more compressed, because columns in the same column cluster share parameters. That is a gain when the block structure is real, and a bias when it is not.</p>'
    });
    UI.miniQ($('#c10-q-cc'), {
      key: 'm10.crosscat',
      prompt: '<p>What can nested partitioning (crosscat) represent that basic biclustering cannot?</p>',
      options: ['Different clusterings of the rows for different groups (views) of columns.',
        'Clusters of columns.',
        'Real-valued entries.',
        'A fixed, user-chosen number of clusters.'],
      correct: 0,
      hints: ['Basic biclustering already clusters columns (B is not new).', 'In basic biclustering each row has a single r<sub>i</sub>. In crosscat, how many row labels does each row have?'],
      explain: '<p>In basic biclustering each row has one cluster label used for every column cluster. Crosscat first splits the columns into views and gives each row a separate cluster label <i>per view</i>, so &ldquo;similar on movies&rdquo; and &ldquo;similar on demographics&rdquo; can disagree. Both models infer the number of clusters with DP priors, so D is wrong.</p>'
    });
  });
})();
