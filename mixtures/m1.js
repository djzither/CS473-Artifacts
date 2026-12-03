/* ============================================================================
   Module 1: Why K-means is limited. Six data sets, three algorithms, one page.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, tx = UI.tx, td = UI.td;

  var SIGMA = { spherical: 0.5, elliptical: 0.4, variances: 0.3, overlap: 0.4, circles: 0.3, moons: 0.3 };
  var KNN = { spherical: 10, elliptical: 8, variances: 10, overlap: 10, circles: 10, moons: 10 };

  /* why each algorithm behaves as it does on each data set (the verdict badge itself comes from the measured accuracy) */
  var WHY = {
    spherical: {
      km: 'Round, equally sized, well separated blobs are <i>exactly</i> what K-means assumes. Every point really is closest to its own blob&rsquo;s center.',
      gmm: 'A GMM can represent round blobs too (a spherical covariance is a special case of a full one), so it agrees with K-means here.',
      sp: 'Each blob is a densely connected piece of the similarity graph with almost no edges between blobs, so the graph splits cleanly.'
    },
    elliptical: {
      km: 'The clusters are long, thin and parallel. K-means measures plain Euclidean distance, so a point at the far end of an ellipse is closer to the <i>neighboring</i> centroid than to its own. The straight bisector borders cut across the ellipses.',
      gmm: 'Each component learns a tilted covariance. Distance is measured in Mahalanobis units: moving along the long axis is &ldquo;cheap&rdquo;, moving across it is &ldquo;expensive&rdquo;, which matches the data.',
      sp: 'Hard case for the graph: the ellipses are close relative to how sparse their tips are, so tip points link to the wrong ellipse. Try a smaller kNN or σ and watch the result change.'
    },
    variances: {
      km: 'K-means puts the border halfway between centroids. The big, diffuse cluster&rsquo;s outer points sit closer to the small clusters&rsquo; centers, so they are stolen.',
      gmm: 'A wide Gaussian is low and broad, a tight Gaussian is tall and narrow. A point a few units from a tight cluster has almost zero density under it, so the broad component claims it. Variance is part of the model.',
      sp: 'Works when σ suits the dense blobs; the diffuse cluster is held together by kNN edges.'
    },
    overlap: {
      km: 'The true clusters overlap, so no method can be 100% right. K-means draws a hard line and says nothing about how unsure it is near that line.',
      gmm: 'The GMM&rsquo;s responsibilities are near 0.5 in the overlap (see the blended colors). It is wrong about as often as K-means, but it <i>knows where</i> it might be wrong.',
      sp: 'Overlap means many strong edges between the groups, so there is no cheap cut. Spectral clustering has no advantage here.'
    },
    circles: {
      km: 'Both rings have (almost) the same center. Any K-means border is a straight line, so it slices both rings in half.',
      gmm: 'One Gaussian is one bump. A ring is not a bump, so EM also ends up splitting the plane in halves.',
      sp: 'Neighbors along each ring are linked, and no edge crosses the gap between rings. The graph has two connected pieces, which the eigenvectors find.'
    },
    moons: {
      km: 'The moons are not convex. A K-means cluster is always convex (an intersection of half-planes), so the straight border cuts the tips off.',
      gmm: 'Better, since ellipses can tilt, but a crescent is not an ellipse. The tips usually go to the wrong component.',
      sp: 'Chains of nearby points follow each crescent. Connectivity, not distance to a center, defines the cluster.'
    }
  };

  UI.module('m1', function () {
    var sec = document.getElementById('m1');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 1 &middot; &sect;21.3 recap, previews of &sect;21.4 and &sect;21.5</p>',
      '<h2>Why K-means is limited</h2>',
      '<p class="lede-s">K-means is fast and simple, and it is right whenever the clusters look like round blobs of similar size. This module shows exactly <i>which</i> assumption breaks on other shapes, and previews the two fixes that the rest of the lab builds: Gaussian mixtures (shapes and sizes) and spectral clustering (connectivity).</p></div>',

      '<div class="grid2">',
      '<div class="card"><h3>' + UI.stage('problem') + 'Find the groups without labels</h3>',
      '<p>We have points ' + tx('x_1,\\dots,x_N\\in\\mathbb R^2') + ' and want ' + tx('K') + ' groups. Nobody tells us the answer. Any algorithm must therefore bring its own idea of what a &ldquo;group&rdquo; is. That idea is the algorithm&rsquo;s hidden assumption.</p></div>',
      '<div class="card"><h3>' + UI.stage('fail') + 'K-means&rsquo; hidden assumption</h3>',
      '<p>K-means assigns every point to its nearest center in <b>plain Euclidean distance</b>. That quietly assumes clusters are <b>round</b> (distance counts the same in every direction), <b>equally spread</b> (no cluster gets a &ldquo;wider reach&rdquo;) and <b>convex blobs around a center</b>. Break any of the three and K-means breaks.</p></div>',
      '</div>',

      '<div class="card"><h3>' + UI.stage('intuition') + 'Three ideas of what a cluster is</h3>',
      '<div class="grid3 small-gap">',
      '<p class="pill"><b>K-means:</b> a cluster is a <i>center</i>. You belong to the nearest center.</p>',
      '<p class="pill"><b>Gaussian mixture:</b> a cluster is a <i>probability bump</i> with its own center, shape (covariance) and size (weight). You belong to the bump most likely to have produced you.</p>',
      '<p class="pill"><b>Spectral clustering:</b> a cluster is a <i>well-connected region</i> of a similarity graph. You belong with the points you can reach by short hops.</p>',
      '</div></div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'The playground: same data, three algorithms</h3><span class="tag" id="a1-status"></span></div>',
      '<div class="seg a-wrapseg" id="a1-data">' + M.DATASETS.map(function (d) { return '<button data-v="' + d.id + '">' + d.name + '</button>'; }).join('') + '</div>',
      '<div class="a-ctlrow">',
      UI.slider('a1-K', 'K (clusters asked for)', 1, 6, 1, 3),
      UI.slider('a1-sig', 'spectral σ', 0.1, 1.2, 0.05, 0.5),
      '<label class="ctl"><span>spectral graph</span><select id="a1-knn" class="a-select"><option value="0">fully connected</option><option value="5">5 nearest neighbors</option><option value="8">8 nearest neighbors</option><option value="10">10 nearest neighbors</option><option value="15">15 nearest neighbors</option></select></label>',
      '<div class="btn-row sm"><button class="btn" id="a1-new">New sample</button><label class="chk"><input type="checkbox" id="a1-reg" checked> shade regions</label><label class="chk"><input type="checkbox" id="a1-edges" checked> show graph</label></div>',
      '</div>',
      '<div class="a-quad">',
      '<figure class="a-fig"><figcaption>Ground truth <span class="muted">(hidden from the algorithms)</span></figcaption><svg id="a1-truth" class="plot" viewBox="0 0 420 330"></svg></figure>',
      '<figure class="a-fig"><figcaption>K-means <span id="a1-acc-km" class="a-acc"></span></figcaption><svg id="a1-km" class="plot" viewBox="0 0 420 330"></svg></figure>',
      '<figure class="a-fig"><figcaption>Gaussian mixture (EM) <span id="a1-acc-gmm" class="a-acc"></span></figcaption><svg id="a1-gmm" class="plot" viewBox="0 0 420 330"></svg></figure>',
      '<figure class="a-fig"><figcaption>Spectral clustering <span id="a1-acc-sp" class="a-acc"></span></figcaption><svg id="a1-sp" class="plot" viewBox="0 0 420 330"></svg></figure>',
      '</div>',
      '<p class="note">Accuracy = fraction of points whose cluster matches the true group, after the best relabelling (cluster names are arbitrary). Colors are matched to the truth the same way. Shaded regions: K-means&rsquo; nearest-center cells and the GMM&rsquo;s most-probable-component regions. Black &times; = K-means centers; ellipses = GMM 1σ and 2σ contours; gray lines = spectral similarity graph. <b>Click any plot</b> to drop a probe point that is analyzed below.</p>',
      '<div class="grid3 small-gap" id="a1-why"></div>',
      '</div>',

      '<div class="grid2">',
      '<div class="card"><h3>' + UI.stage('eq') + 'Where K-means&rsquo; straight borders come from</h3>',
      '<p>K-means minimizes the within-cluster squared distance</p>',
      td('J(\\mu,z)=\\sum_{n=1}^{N}\\lVert x_n-\\mu_{z_n}\\rVert^2 .'),
      '<p>For fixed centers the best label is the nearest center. The border between centers ' + tx('\\mu_a') + ' and ' + tx('\\mu_b') + ' is where both distances are equal. Expand both squares:</p>',
      td('\\lVert x\\rVert^2-2\\mu_a^{\\top}x+\\lVert\\mu_a\\rVert^2=\\lVert x\\rVert^2-2\\mu_b^{\\top}x+\\lVert\\mu_b\\rVert^2'),
      '<p>The ' + tx('\\lVert x\\rVert^2') + ' terms cancel, which is the whole story: what is left is <b>linear</b> in ' + tx('x') + ':</p>',
      td('2(\\mu_b-\\mu_a)^{\\top}x=\\lVert\\mu_b\\rVert^2-\\lVert\\mu_a\\rVert^2 .'),
      '<p>A line (the perpendicular bisector). Each cluster is an intersection of half-planes, hence a convex polygon. No convex polygon can hold a ring or a crescent.</p>',
      '<h4 class="mini-h">' + UI.stage('vars') + '</h4><div class="vars">',
      '<span>' + tx('x_n') + '</span><span>data point ' + tx('n') + ' (here in ' + tx('\\mathbb R^2') + ')</span>',
      '<span>' + tx('\\mu_k') + '</span><span>center of cluster ' + tx('k') + '; the mean of its points</span>',
      '<span>' + tx('z_n') + '</span><span>hard label of point ' + tx('n') + ', one of ' + tx('1,\\dots,K') + '</span>',
      '<span>' + tx('\\lVert\\cdot\\rVert^2') + '</span><span>squared Euclidean distance: every direction counts the same; this is the &ldquo;round&rdquo; assumption</span>',
      '</div></div>',

      '<div class="card"><h3>' + UI.stage('example') + 'Your probe point, by the numbers</h3>',
      '<div id="a1-probe"></div>',
      '<h4 class="mini-h">' + UI.stage('meaning') + '</h4>',
      '<p id="a1-meaning" class="explain"></p>',
      '</div>',
      '</div>',

      '<div class="card"><h3>' + UI.stage('meaning') + 'What the playground teaches</h3>',
      '<div class="tablewrap"><table class="data cmp"><tr><th>data</th><th>K-means fails because&hellip;</th><th>the fix</th></tr>',
      '<tr><td>elliptical</td><td>distance is round; clusters are not</td><td>GMM with a full covariance per cluster (Module 5)</td></tr>',
      '<tr><td>different variances</td><td>the border is always halfway</td><td>GMM: each component has its own spread and weight</td></tr>',
      '<tr><td>overlapping</td><td>hard labels hide uncertainty</td><td>GMM soft responsibilities (Module 2)</td></tr>',
      '<tr><td>circles, moons</td><td>clusters must be convex</td><td>spectral clustering: connectivity instead of distance (Module 8)</td></tr>',
      '</table></div></div>',
      '<div id="a1-q"></div>'
    ].join(''));

    var st = { id: 'spherical', seed: 7, K: 3, sig: 0.5, knn: 10, probe: null, data: null, km: null, gmm: null, sp: null, Fs: {} };
    var svgs = { truth: $('#a1-truth'), km: $('#a1-km'), gmm: $('#a1-gmm'), sp: $('#a1-sp') };

    function bounds(X) {
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      X.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      var px = (x1 - x0) * 0.08 + 0.2, py = (y1 - y0) * 0.08 + 0.2;
      return { x: [x0 - px, x1 + px], y: [y0 - py, y1 + py] };
    }
    function frame(svg) { var b = bounds(st.data.X); return UI.frame(svg, { W: 420, H: 330, x: b.x, y: b.y, equal: true, m: { l: 34, r: 8, t: 8, b: 26 } }); }
    /* paint a label field into the plot */
    function regions(F, lab, alpha) {
      var cw = 105, ch = Math.round(cw * F.ph / F.pw), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var ctx = cv.getContext('2d'), img = ctx.createImageData(cw, ch);
      for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
        var x = F.x0 + (i + 0.5) / cw * (F.x1 - F.x0), y = F.y1 - (j + 0.5) / ch * (F.y1 - F.y0), c = UI.rgb(UI.col(lab(x, y))), q = 4 * (j * cw + i);
        img.data[q] = c[0]; img.data[q + 1] = c[1]; img.data[q + 2] = c[2]; img.data[q + 3] = Math.round(255 * alpha);
      }
      ctx.putImageData(img, 0, 0);
      UI.el('image', { x: F.m.l, y: F.m.t, width: F.pw, height: F.ph, href: cv.toDataURL(), preserveAspectRatio: 'none' }, F.g);
    }
    function dots(F, fill) {
      st.data.X.forEach(function (p, i) { UI.el('circle', { cx: F.sx(p[0]), cy: F.sy(p[1]), r: 3.4, fill: fill(i), 'class': 'pt', 'stroke-width': 0.8 }, F.g); });
    }
    function probeMark(F) {
      if (!st.probe) return;
      var x = F.sx(st.probe[0]), y = F.sy(st.probe[1]);
      UI.el('circle', { cx: x, cy: y, r: 7, fill: '#fff', stroke: '#14213d', 'stroke-width': 2.5 }, F.top);
      UI.el('circle', { cx: x, cy: y, r: 2, fill: '#14213d' }, F.top);
    }
    function cross(F, m, color) {
      var x = F.sx(m[0]), y = F.sy(m[1]), d = 'M' + (x - 7) + ' ' + (y - 7) + 'L' + (x + 7) + ' ' + (y + 7) + 'M' + (x + 7) + ' ' + (y - 7) + 'L' + (x - 7) + ' ' + (y + 7);
      UI.el('path', { d: d, stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round' }, F.top);
      UI.el('path', { d: d, stroke: color || '#14213d', 'stroke-width': 3, 'stroke-linecap': 'round' }, F.top);
    }
    function poly(F, pts, attrs) { var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + F.sx(p[0]).toFixed(1) + ' ' + F.sy(p[1]).toFixed(1); }).join(''); attrs.d = d; return UI.el('path', attrs, F.top); }

    function verdict(acc) { return acc >= 0.95 ? ['ok', 'succeeds'] : acc >= 0.8 ? ['mid', 'partly'] : ['bad', 'fails']; }

    function draw() {
      var D = st.data, y = D.y, K = st.K, reg = $('#a1-reg').checked;
      /* truth */
      var F = st.Fs.truth = frame(svgs.truth); dots(F, function (i) { return UI.col(y[i]); }); probeMark(F);
      /* K-means */
      F = st.Fs.km = frame(svgs.km);
      var kmMap = st.km.align.map;
      if (reg) regions(F, function (a, b) { return kmMap[M.kmAssign([[a, b]], st.km.mu)[0]]; }, 0.13);
      dots(F, function (i) { return UI.col(st.km.align.z[i]); });
      st.km.mu.forEach(function (m) { cross(F, m); });
      probeMark(F);
      /* GMM */
      F = st.Fs.gmm = frame(svgs.gmm);
      var g = st.gmm, gMap = g.align.map;
      if (reg) regions(F, function (a, b) { return gMap[M.argmax(M.gmmE([[a, b]], g.P).R[0])]; }, 0.13);
      dots(F, function (i) { var w = []; g.R[i].forEach(function (r, k) { w[gMap[k]] = (w[gMap[k]] || 0) + r; }); for (var t = 0; t < w.length; t++) w[t] = w[t] || 0; return UI.blend(w); });
      g.P.mu.forEach(function (m, k) {
        [1, 2].forEach(function (s) { poly(F, M.ellipse(m, g.P.S[k], s, 72), { fill: 'none', stroke: UI.col(gMap[k]), 'stroke-width': s === 1 ? 2.2 : 1.3, 'stroke-dasharray': s === 1 ? '' : '5 4' }); });
      });
      probeMark(F);
      /* spectral */
      F = st.Fs.sp = frame(svgs.sp);
      if ($('#a1-edges').checked) {
        var W = st.sp.W, mx = 0, n = W.length, i, j;
        for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (W[i][j] > mx) mx = W[i][j];
        var path = '';
        for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (W[i][j] > 0.08 * mx) path += 'M' + F.sx(D.X[i][0]).toFixed(1) + ' ' + F.sy(D.X[i][1]).toFixed(1) + 'L' + F.sx(D.X[j][0]).toFixed(1) + ' ' + F.sy(D.X[j][1]).toFixed(1);
        UI.el('path', { d: path, stroke: '#94a3b8', 'stroke-width': 0.6, 'stroke-opacity': 0.55, fill: 'none' }, F.g);
      }
      dots(F, function (i) { return UI.col(st.sp.align.z[i]); });
      probeMark(F);

      [['km', st.km.align.acc], ['gmm', g.align.acc], ['sp', st.sp.align.acc]].forEach(function (a) {
        var v = verdict(a[1]); $('#a1-acc-' + a[0]).innerHTML = '<span class="a-badge a-' + v[0] + '">' + Math.round(100 * a[1]) + '% &middot; ' + v[1] + '</span>';
      });
      var names = { km: 'K-means', gmm: 'Gaussian mixture', sp: 'Spectral' };
      UI.html($('#a1-why'), ['km', 'gmm', 'sp'].map(function (a) {
        var acc = a === 'km' ? st.km.align.acc : a === 'gmm' ? g.align.acc : st.sp.align.acc, v = verdict(acc);
        return '<div class="a-why a-' + v[0] + '"><b>' + names[a] + ' ' + v[1] + ' (' + Math.round(100 * acc) + '%).</b> ' + WHY[st.id][a] +
          (K !== D.K ? ' <i>(You asked for K = ' + K + ' but the data has ' + D.K + ' groups, so accuracy is capped.)</i>' : '') + '</div>';
      }).join(''));
      probeText();
    }

    function probeText() {
      var host = $('#a1-probe');
      if (!st.probe) { UI.html(host, '<p class="note">Click any of the four plots to drop a probe point. You will see its squared distance to every K-means center and its GMM responsibilities, side by side.</p>'); $('#a1-meaning').innerHTML = ''; return; }
      var p = st.probe, mu = st.km.mu, map = st.km.align.map, d2 = mu.map(function (m) { return M.sqd(p, m); }), kb = M.argmin(d2);
      var h = '<p>Probe ' + tx('x=(' + UI.fx(p[0], 2) + ',\\ ' + UI.fx(p[1], 2) + ')') + '. <b>K-means</b> computes ' + tx('\\lVert x-\\mu_k\\rVert^2=(x_1-\\mu_{k1})^2+(x_2-\\mu_{k2})^2') + ' for each center:</p><ol class="calc-steps">';
      mu.forEach(function (m, k) {
        h += '<li>' + UI.dotc(map[k]) + tx('(' + UI.fx(p[0], 2) + '-' + UI.fx(m[0], 2) + ')^2+(' + UI.fx(p[1], 2) + '-' + UI.fx(m[1], 2) + ')^2=' + UI.fx(d2[k], 3)) + (k === kb ? ' &larr; smallest' : '') + '</li>';
      });
      h += '</ol>';
      var r = M.gmmE([p], st.gmm.P).R[0], gm = st.gmm.align.map, kg = M.argmax(r);
      h += '<p><b>GMM</b> instead asks how probable each component makes ' + tx('x') + ' (Module 2 shows the full calculation):</p><div class="a-bars">';
      r.forEach(function (v, k) { h += '<div class="a-barrow">' + UI.dotc(gm[k]) + '<span class="a-bar"><i style="width:' + (100 * v).toFixed(1) + '%;background:' + UI.col(gm[k]) + '"></i></span><span class="num">' + UI.fx(v, 3) + '</span></div>'; });
      h += '</div>';
      UI.html($('#a1-probe'), h);
      var same = map[kb] === gm[kg];
      $('#a1-meaning').innerHTML = same
        ? 'Both algorithms put the probe in the same cluster. ' + (r[kg] < 0.8 ? 'But the GMM is only ' + Math.round(100 * r[kg]) + '% sure, a nuance K-means cannot express.' : 'The GMM is confident too (' + Math.round(100 * r[kg]) + '%).')
        : '<b>They disagree.</b> K-means only compares raw distances. The GMM also weighs each cluster&rsquo;s spread, orientation and size, so a point that is nearer to one <i>center</i> can still be far more probable under another <i>Gaussian</i>.';
    }

    function compute(which) {
      $('#a1-status').textContent = 'computing…';
      setTimeout(function () {
        var D = st.data, K = st.K;
        if (which !== 'sp') {
          var km = M.kmeans(D.X, K, { seed: st.seed, restarts: 8 }); km.align = M.alignLabels(km.z, D.y, K); st.km = km;
          var g = M.gmmFit(D.X, K, { seed: st.seed, restarts: 10 }); g.align = M.alignLabels(g.z, D.y, K); st.gmm = g;
        }
        var t0 = performance.now();
        var sp = M.spectral(D.X, K, { sigma: st.sig, knn: st.knn, seed: st.seed }); sp.align = M.alignLabels(sp.z, D.y, K); st.sp = sp;
        $('#a1-status').textContent = 'N = ' + D.X.length + ' · spectral ' + Math.round(performance.now() - t0) + ' ms';
        draw();
      }, 20);
    }
    function load(id) {
      st.id = id; st.data = M.makeData(id, st.seed, 0.8); st.K = st.data.K; st.sig = SIGMA[id]; st.knn = KNN[id]; st.probe = null;
      $('#a1-K').value = st.K; $('#a1-K-v').textContent = st.K;
      $('#a1-sig').value = st.sig; $('#a1-sig-v').textContent = st.sig;
      $('#a1-knn').value = String(st.knn);
      UI.$$('#a1-data button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === id)); });
      compute();
    }

    $('#a1-data').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) load(b.dataset.v); });
    $('#a1-K').addEventListener('input', function () { $('#a1-K-v').textContent = this.value; });
    $('#a1-K').addEventListener('change', function () { st.K = +this.value; compute(); });
    $('#a1-sig').addEventListener('input', function () { $('#a1-sig-v').textContent = this.value; });
    $('#a1-sig').addEventListener('change', function () { st.sig = +this.value; compute('sp'); });
    $('#a1-knn').addEventListener('change', function () { st.knn = +this.value; compute('sp'); });
    $('#a1-new').addEventListener('click', function () { st.seed = 1 + Math.floor(Math.random() * 9999); var K = st.K; st.data = M.makeData(st.id, st.seed, 0.8); st.K = K; st.probe = null; compute(); });
    $('#a1-reg').addEventListener('change', draw);
    $('#a1-edges').addEventListener('change', draw);
    Object.keys(svgs).forEach(function (key) {
      svgs[key].addEventListener('click', function (ev) {
        var F = st.Fs[key]; if (!F) return;
        var p = UI.svgPt(svgs[key], ev); st.probe = [F.ix(p.x), F.iy(p.y)]; draw();
      });
    });

    var qh = $('#a1-q');
    UI.miniQ(qh, { key: 'm1.bisector', prompt: '<p>K-means has two centers ' + tx('\\mu_a=(0,0)') + ' and ' + tx('\\mu_b=(4,2)') + '. Using ' + tx('2(\\mu_b-\\mu_a)^{\\top}x=\\lVert\\mu_b\\rVert^2-\\lVert\\mu_a\\rVert^2') + ', the border is ' + tx('8x_1+4x_2=c') + '. What is ' + tx('c') + '?</p>',
      answer: 20, tol: 1e-6,
      hints: ['Only the right-hand side is needed: ' + tx('\\lVert\\mu_b\\rVert^2-\\lVert\\mu_a\\rVert^2') + '.', tx('\\lVert(4,2)\\rVert^2=4^2+2^2') + '.'],
      explain: '<p>' + tx('2(\\mu_b-\\mu_a)=(8,4)') + ' and ' + tx('\\lVert\\mu_b\\rVert^2-\\lVert\\mu_a\\rVert^2=16+4-0=20') + ', so the border is ' + tx('8x_1+4x_2=20') + '. Check: the midpoint ' + tx('(2,1)') + ' gives ' + tx('16+4=20') + ' ✓. It is a straight line no matter where the data are.</p>' });
    UI.miniQ(qh, { key: 'm1.circles', prompt: '<p>Why can <b>no</b> choice of K-means centers separate two concentric rings?</p>',
      options: ['Every K-means cluster is an intersection of half-planes, hence convex; a ring is not convex and the inner disk sits inside the outer ring&rsquo;s hull.',
        'K-means needs K to equal the number of points.',
        'The rings have different numbers of points.',
        'K-means can separate them if you run it long enough.'],
      correct: 0,
      hints: ['What shape is the set of points closer to ' + tx('\\mu_a') + ' than to every other center?', 'Is the outer ring convex? Does any convex set containing the outer ring also contain the inner one?'],
      explain: '<p>Each K-means cell is ' + tx('\\{x:\\lVert x-\\mu_a\\rVert\\le\\lVert x-\\mu_j\\rVert\\ \\forall j\\}') + ', an intersection of half-planes, so it is convex. Any convex set containing the whole outer ring contains its convex hull, which contains the inner ring. So the outer ring can never be one K-means cluster on its own. Spectral clustering avoids this by using connectivity instead (Module 8).</p>' });
    UI.miniQ(qh, { key: 'm1.variance', prompt: '<p>On the &ldquo;different variances&rdquo; data, why does the GMM give outer points of the big cluster to the big cluster even though they are nearer the small clusters&rsquo; centers?</p>',
      options: ['A tight Gaussian&rsquo;s density falls off very fast, so a point a few units away has far higher density under the broad Gaussian.',
        'The GMM uses Manhattan distance.',
        'The GMM ignores the means.',
        'The GMM always prefers the cluster with the most points, whatever the distance.'],
      correct: 0,
      hints: ['Compare ' + tx('\\exp(-d^2/2\\sigma^2)') + ' for ' + tx('\\sigma=0.2') + ' and ' + tx('\\sigma=1.2') + ' at ' + tx('d=1.5') + '.'],
      explain: '<p>At distance 1.5: ' + tx('e^{-1.5^2/(2\\cdot0.04)}\\approx e^{-28}') + ' for the tight cluster versus ' + tx('e^{-1.5^2/(2\\cdot1.44)}\\approx e^{-0.78}') + ' for the broad one (the ' + tx('1/\\sigma^2') + ' prefactors cannot close a gap of ' + tx('e^{27}') + '). The variance is part of each cluster&rsquo;s &ldquo;reach&rdquo;. The weight matters too, but here the shape does most of the work.</p>' });

    load('spherical');
  });
})();
