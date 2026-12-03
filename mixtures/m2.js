/* ============================================================================
   Module 2: Gaussian mixture models. 1-D weighted sum, 2-D editor,
   responsibilities step by step, hard vs. soft.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$, tx = UI.tx, td = UI.td, f = UI.fx;

  UI.module('m2', function () {
    var sec = document.getElementById('m2');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 2 &middot; &sect;21.4.1 Mixtures of Gaussians</p>',
      '<h2>Gaussian mixture models: many bumps, one density</h2>',
      '<p class="lede-s">A GMM says: every cluster is a Gaussian with its own center, shape and size, and the data density is a <b>weighted sum</b> of those Gaussians. This module builds that sentence piece by piece, then uses it to compute how much each cluster &ldquo;owns&rdquo; a point.</p></div>',

      '<div class="grid2">',
      '<div class="card"><h3>' + UI.stage('problem') + 'Describe data with several humps</h3><p>Heights of adults, response times of two kinds of users, pixel intensities of foreground and background: one histogram, several humps. We want a <b>probability density</b> ' + tx('p(x)') + ' for such data, so we can score points, sample new ones and ask &ldquo;which hump did this come from?&rdquo;</p></div>',
      '<div class="card"><h3>' + UI.stage('fail') + 'One Gaussian, or K-means, is not enough</h3><p>A single Gaussian has one hump: the best single Gaussian (gray dashed curve below) puts its peak in the valley between humps, where there is little data. K-means does find the humps, but it gives no density and no notion of shape, spread or uncertainty.</p></div>',
      '</div>',

      '<div class="card"><h3>' + UI.stage('intuition') + 'A two-stage dice game (why we weight, then sum)</h3>',
      '<p>Imagine nature generates each point in two stages: <b>(1)</b> roll a ' + tx('K') + '-sided die whose side ' + tx('k') + ' comes up with probability ' + tx('\\pi_k') + ' (that picks the cluster ' + tx('z=k') + '); <b>(2)</b> draw ' + tx('x') + ' from that cluster&rsquo;s Gaussian ' + tx('\\mathcal N(\\mu_k,\\Sigma_k)') + '. The chance of seeing ' + tx('x') + ' is the chance of <i>each route</i> to ' + tx('x') + ', added up:</p>',
      td('p(x)=\\sum_{k=1}^K \\underbrace{p(z=k)}_{\\text{pick cluster}}\\;\\underbrace{p(x\\mid z=k)}_{\\text{draw from it}}=\\sum_{k=1}^K\\pi_k\\,\\mathcal N(x\\mid\\mu_k,\\Sigma_k).'),
      '<p>That is just the law of total probability. <b>Multiply</b> because both stages must happen (an &ldquo;and&rdquo;). <b>Sum</b> because the routes through different clusters are mutually exclusive (an &ldquo;or&rdquo;). And the weights must add to 1: each ' + tx('\\mathcal N_k') + ' integrates to 1, so without weights the sum would integrate to ' + tx('K') + ', not a valid density. The live check below proves it numerically.</p></div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + '1-D mixture: the weighted pieces and their sum</h3>',
      '<div class="seg" id="b1-K"><button data-v="1">K = 1</button><button data-v="2">2</button><button data-v="3">3</button><button data-v="4">4</button></div></div>',
      '<div class="grid-pr"><div class="col"><svg id="b1-svg" class="plot" viewBox="0 0 640 300"></svg>',
      '<div class="btn-row sm"><label class="chk"><input type="checkbox" id="b1-raw"> show unweighted ' + tx('\\mathcal N_k') + ' (dashed)</label><label class="chk"><input type="checkbox" id="b1-one" checked> best single Gaussian (gray)</label></div>',
      '<div class="stats" id="b1-int"></div>',
      '<p class="note"><b>Click the plot</b> to choose a point ' + tx('x_0') + ' and see its responsibilities.</p></div>',
      '<div class="col" id="b1-ctl"></div></div>',
      '<div id="b1-resp"></div>',
      '</div>',

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + '2-D mixture: drag the means, shape the covariances</h3>',
      '<div class="btn-row sm"><div class="seg" id="b2-K"><button data-v="1">K = 1</button><button data-v="2">2</button><button data-v="3">3</button><button data-v="4">4</button></div>',
      '<div class="seg" id="b2-mode"><button data-v="soft">soft</button><button data-v="hard">hard</button></div></div></div>',
      '<div class="grid-pr"><div class="col"><svg id="b2-svg" class="plot" viewBox="0 0 560 440"></svg>',
      '<p class="note">Shading = mixture density ' + tx('p(x)') + '. Ellipses = 1σ and 2σ contours of each ' + tx('\\mathcal N_k') + ' (thicker for larger ' + tx('\\pi_k') + '). <b>Drag</b> a center to move ' + tx('\\mu_k') + '; <b>click</b> a point (or anywhere) to inspect it. Points are 200 draws from the mixture itself, so they move with it.</p></div>',
      '<div class="col"><div><p class="mini-h">Edit component</p><div class="seg" id="b2-sel"></div></div><div class="ctrls" id="b2-ctl"></div><div id="b2-sig"></div><div class="callout" id="b2-mode-note"></div></div></div>',
      '<div id="b2-resp"></div>',
      '</div>',

      '<div class="a-stack">',
      '<div class="card"><h3>' + UI.stage('eq') + 'The model and the responsibility</h3>',
      td('p(x\\mid\\theta)=\\sum_{k=1}^K\\pi_k\\,\\mathcal N(x\\mid\\mu_k,\\Sigma_k),'), td('\\mathcal N(x\\mid\\mu,\\Sigma)=\\frac{\\exp\\!\\big(-\\tfrac12(x-\\mu)^{\\top}\\Sigma^{-1}(x-\\mu)\\big)}{(2\\pi)^{D/2}\\,|\\Sigma|^{1/2}}'),
      '<p>The <b>responsibility</b> is Bayes&rsquo; rule applied to the dice game: given that we <i>saw</i> ' + tx('x_n') + ', how likely is it that cluster ' + tx('k') + ' produced it?</p>',
      td('r_{nk}\\;=\\;p(z_n=k\\mid x_n,\\theta)\\;=\\;\\frac{p(z_n=k)\\,p(x_n\\mid z_n=k)}{p(x_n)}'), td('\\phantom{r_{nk}}\\;=\\;\\frac{\\pi_k\\,\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)}{\\sum_{j=1}^K\\pi_j\\,\\mathcal N(x_n\\mid\\mu_j,\\Sigma_j)}'),
      '<p>Numerator: the probability of the single route through cluster ' + tx('k') + '. Denominator: all routes, which is exactly the mixture density ' + tx('p(x_n)') + '. So the responsibilities of a point always sum to 1.</p>',
      '<p><b>Hard</b> clustering keeps only ' + tx('\\hat z_n=\\arg\\max_k r_{nk}') + '; <b>soft</b> clustering keeps the whole vector ' + tx('(r_{n1},\\dots,r_{nK})') + '.</p></div>',
      '<div class="card"><h3>' + UI.stage('vars') + 'Every symbol, and why it is there</h3><div class="vars">',
      '<span>' + tx('K') + '</span><span>number of components (clusters). Chosen by us; Module 6 discusses how.</span>',
      '<span>' + tx('\\pi_k') + '</span><span>mixing weight = prior probability of cluster ' + tx('k') + '. ' + tx('\\pi_k\\ge0,\\ \\sum_k\\pi_k=1') + ' so that ' + tx('p(x)') + ' integrates to 1. Lets clusters have different sizes.</span>',
      '<span>' + tx('\\mu_k') + '</span><span>center of component ' + tx('k') + ' (a vector in ' + tx('\\mathbb R^D') + ').</span>',
      '<span>' + tx('\\Sigma_k') + '</span><span>covariance: the spread (diagonal) and tilt (off-diagonal) of component ' + tx('k') + '. Must be symmetric positive definite (Module 5).</span>',
      '<span>' + tx('(x-\\mu)^{\\top}\\Sigma^{-1}(x-\\mu)') + '</span><span>squared <b>Mahalanobis</b> distance: Euclidean distance after undoing the cluster&rsquo;s stretching. K-means uses ' + tx('\\Sigma=I') + '.</span>',
      '<span>' + tx('|\\Sigma|^{1/2}') + '</span><span>normalizer: a wider Gaussian spreads the same total probability over more area, so its peak is lower.</span>',
      '<span>' + tx('z_n') + '</span><span>the hidden cluster of point ' + tx('n') + ' (never observed: that is what makes this unsupervised).</span>',
      '<span>' + tx('r_{nk}') + '</span><span>responsibility: posterior probability that ' + tx('z_n=k') + '.</span>',
      '<span>' + tx('\\theta') + '</span><span>all parameters ' + tx('\\{\\pi_k,\\mu_k,\\Sigma_k\\}_{k=1}^K') + '.</span>',
      '</div></div>',
      '</div>',

      '<div class="card"><h3>' + UI.stage('example') + 'Worked example (computed from the 1-D mixture above at your ' + tx('x_0') + ')</h3><div id="b1-worked"></div>',
      '<h4 class="mini-h">' + UI.stage('meaning') + '</h4><div class="explain" id="b1-mean"></div></div>',

      '<div id="b-q"></div>'
    ].join(''));

    /* ================================================================ 1-D */
    var COL1 = [{ mu: -2, s: 0.8, w: 0.45 }, { mu: 1.5, s: 1.1, w: 0.55 }, { mu: 4, s: 0.6, w: 0.3 }, { mu: -4.5, s: 0.5, w: 0.2 }];
    var s1 = { K: 2, x0: 0.2 };
    function P1() {
      var c = COL1.slice(0, s1.K), W = M.sum(c.map(function (q) { return q.w; }));
      return { pi: c.map(function (q) { return q.w / W; }), mu: c.map(function (q) { return q.mu; }), v: c.map(function (q) { return q.s * q.s; }) };
    }
    function ctl1() {
      var h = '';
      for (var k = 0; k < s1.K; k++) {
        h += '<div class="a-comp" style="border-left-color:' + UI.col(k) + '"><b style="color:' + UI.col(k) + '">Component ' + (k + 1) + '</b>' +
          UI.slider('b1-mu' + k, 'μ', -6, 6, 0.1, COL1[k].mu) + UI.slider('b1-s' + k, 'σ', 0.2, 3, 0.05, COL1[k].s) + UI.slider('b1-w' + k, 'raw weight w', 0.02, 1, 0.01, COL1[k].w) +
          '<span class="note">' + tx('\\pi_' + (k + 1) + '=w_' + (k + 1) + '/\\sum_j w_j') + ' = <b id="b1-pi' + k + '"></b></span></div>';
      }
      UI.html($('#b1-ctl'), h);
      for (k = 0; k < s1.K; k++) (function (k) {
        ['mu', 's', 'w'].forEach(function (p) {
          $('#b1-' + p + k).addEventListener('input', function () { COL1[k][p] = +this.value; $('#b1-' + p + k + '-v').textContent = this.value; draw1(); });
        });
      })(k);
      $$('#b1-K button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === s1.K)); });
    }
    var F1 = null;
    function draw1() {
      var P = P1(), svg = $('#b1-svg'), xs = [], i, n = 360, a = -7, b = 7, ymax = 0;
      for (i = 0; i <= n; i++) xs.push(a + (b - a) * i / n);
      var tot = xs.map(function (x) { return M.gmm1pdf(x, P); });
      var mean = M.sum(P.pi.map(function (p, k) { return p * P.mu[k]; })), vari = M.sum(P.pi.map(function (p, k) { return p * (P.v[k] + P.mu[k] * P.mu[k]); })) - mean * mean;
      var raw = $('#b1-raw').checked, one = $('#b1-one').checked;
      tot.forEach(function (v) { ymax = Math.max(ymax, v); });
      if (raw) P.mu.forEach(function (m, k) { ymax = Math.max(ymax, M.npdf(m, m, P.v[k])); });
      F1 = UI.frame(svg, { W: 640, H: 300, x: [a, b], y: [0, ymax * 1.1], xlabel: 'x', ylabel: 'density', m: { l: 52, r: 12, t: 10, b: 38 } });
      function path(fn) { return xs.map(function (x, j) { return (j ? 'L' : 'M') + F1.sx(x).toFixed(1) + ' ' + F1.sy(Math.min(fn(x), ymax * 1.1)).toFixed(1); }).join(''); }
      P.mu.forEach(function (m, k) {
        var d = path(function (x) { return P.pi[k] * M.npdf(x, m, P.v[k]); });
        UI.el('path', { d: d + 'L' + F1.sx(b) + ' ' + F1.sy(0) + 'L' + F1.sx(a) + ' ' + F1.sy(0) + 'Z', fill: UI.alpha(UI.col(k), 0.16), stroke: 'none' }, F1.g);
        UI.el('path', { d: d, fill: 'none', stroke: UI.col(k), 'stroke-width': 2 }, F1.g);
        if (raw) UI.el('path', { d: path(function (x) { return M.npdf(x, m, P.v[k]); }), fill: 'none', stroke: UI.col(k), 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, F1.g);
      });
      if (one) UI.el('path', { d: path(function (x) { return M.npdf(x, mean, vari); }), fill: 'none', stroke: '#8a94a6', 'stroke-width': 2, 'stroke-dasharray': '7 5' }, F1.g);
      UI.el('path', { d: path(function (x) { return M.gmm1pdf(x, P); }), fill: 'none', stroke: '#14213d', 'stroke-width': 3 }, F1.g);
      UI.el('line', { x1: F1.sx(s1.x0), x2: F1.sx(s1.x0), y1: F1.sy(0), y2: F1.sy(ymax * 1.1), stroke: '#14213d', 'stroke-dasharray': '3 3' }, F1.top);
      UI.el('text', { x: F1.sx(s1.x0) + 5, y: F1.m.t + 12, 'class': 'plab' }, F1.top).textContent = 'x₀ = ' + f(s1.x0, 2);
      P.mu.forEach(function (m, k) { UI.el('circle', { cx: F1.sx(s1.x0), cy: F1.sy(P.pi[k] * M.npdf(s1.x0, m, P.v[k])), r: 4.5, fill: UI.col(k), stroke: '#fff', 'stroke-width': 1.5 }, F1.top); });
      UI.el('circle', { cx: F1.sx(s1.x0), cy: F1.sy(M.gmm1pdf(s1.x0, P)), r: 5, fill: '#14213d', stroke: '#fff', 'stroke-width': 1.5 }, F1.top);
      for (var k = 0; k < s1.K; k++) { var el = $('#b1-pi' + k); if (el) el.textContent = f(P.pi[k], 3); }
      var I1 = M.integrate(function (x) { return M.gmm1pdf(x, P); }, -40, 40, 4000);
      var I2 = M.integrate(function (x) { var s = 0; for (var j = 0; j < s1.K; j++) s += M.npdf(x, P.mu[j], P.v[j]); return s; }, -40, 40, 4000);
      UI.html($('#b1-int'), UI.stat('∫ Σₖ πₖ𝒩ₖ dx (weighted)', f(I1, 4), 'ok') + UI.stat('∫ Σₖ 𝒩ₖ dx (no weights)', f(I2, 4), I2 > 1.01 ? 'c2' : '') + UI.stat('Σₖ πₖ', f(M.sum(P.pi), 4)));
      resp1(P);
    }
    function resp1(P) {
      var x = s1.x0, R = M.respDetail1(x, P), h = '<div class="tablewrap"><table class="data"><tr><th>k</th><th>π_k</th><th>𝒩(x₀ | μ_k, σ_k²)</th><th>numerator π_k𝒩_k</th><th>r_k = numerator / denominator</th></tr>';
      P.mu.forEach(function (m, k) {
        h += '<tr><td>' + UI.dotc(k) + (k + 1) + '</td><td>' + f(P.pi[k], 4) + '</td><td>' + f(R.dens[k], 5) + '</td><td>' + f(R.num[k], 5) + '</td><td><span class="a-bar sm"><i style="width:' + (100 * R.r[k]).toFixed(1) + '%;background:' + UI.col(k) + '"></i></span> ' + f(R.r[k], 4) + '</td></tr>';
      });
      h += '<tr class="tot"><td colspan="3">denominator = Σ numerators = p(x₀)</td><td>' + f(R.den, 5) + '</td><td>Σ r_k = ' + f(M.sum(R.r), 4) + '</td></tr></table></div>';
      UI.html($('#b1-resp'), h);
      /* worked example */
      var w = '<ol class="calc-steps">';
      w += '<li><b>Weights.</b> ' + tx(P.pi.map(function (p, k) { return '\\pi_' + (k + 1) + '=' + f(p, 3); }).join(',\\ ')) + ' (they sum to 1).</li>';
      P.mu.forEach(function (m, k) {
        var z = (x - m) / Math.sqrt(P.v[k]);
        w += '<li><b>Component ' + (k + 1) + ' density.</b> ' + tx('\\mathcal N(' + f(x, 2) + '\\mid' + f(m, 2) + ',' + f(P.v[k], 3) + ')=\\frac{1}{\\sqrt{2\\pi\\cdot' + f(P.v[k], 3) + '}}\\exp\\!\\Big(-\\frac{(' + f(x, 2) + '-' + f(m, 2) + ')^2}{2\\cdot' + f(P.v[k], 3) + '}\\Big)=' + f(1 / Math.sqrt(2 * Math.PI * P.v[k]), 4) + '\\cdot e^{' + f(-0.5 * z * z, 4) + '}=' + f(R.dens[k], 5)) + '</li>';
      });
      w += '<li><b>Numerators</b> (weight times density): ' + tx(P.mu.map(function (m, k) { return f(P.pi[k], 3) + '\\times' + f(R.dens[k], 5) + '=' + f(R.num[k], 5); }).join(',\\quad ')) + '</li>';
      w += '<li><b>Denominator</b> (add all routes): ' + tx('p(x_0)=' + R.num.map(function (v) { return f(v, 5); }).join('+') + '=' + f(R.den, 5)) + '</li>';
      w += '<li><b>Normalize:</b> ' + tx(R.num.map(function (v, k) { return 'r_' + (k + 1) + '=' + f(v, 5) + '/' + f(R.den, 5) + '=' + f(R.r[k], 4); }).join(',\\quad ')) + '</li></ol>';
      UI.html($('#b1-worked'), w);
      var kb = M.argmax(R.r), nearest = M.argmin(P.mu.map(function (m) { return Math.abs(x - m); }));
      UI.html($('#b1-mean'), '<p>At ' + tx('x_0=' + f(x, 2)) + ' component ' + UI.cchip(kb, String(kb + 1)) + ' takes ' + Math.round(100 * R.r[kb]) + '% of the responsibility. ' +
        (kb !== nearest ? '<b>Notice:</b> that is <i>not</i> the component with the nearest mean (' + (nearest + 1) + '). Its weight or its spread wins out, which K-means could never express.' :
          'It is also the component with the nearest mean, so here GMM and K-means would agree on the hard label.') +
        ' The responsibilities are a <b>probability distribution over clusters for this one point</b>: they answer &ldquo;who made this point?&rdquo;, not &ldquo;how likely is the point?&rdquo;. That second question is answered by the denominator ' + tx('p(x_0)=' + f(R.den, 4)) + '.</p>');
    }
    $('#b1-K').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; s1.K = +b.dataset.v; ctl1(); draw1(); });
    $('#b1-raw').addEventListener('change', draw1); $('#b1-one').addEventListener('change', draw1);
    $('#b1-svg').addEventListener('click', function (ev) { if (!F1) return; var p = UI.svgPt($('#b1-svg'), ev); s1.x0 = Math.max(-7, Math.min(7, F1.ix(p.x))); draw1(); });
    ctl1(); draw1();

    /* ================================================================ 2-D */
    var COMP = [
      { mu: [-1.6, -0.6], s1: 0.9, s2: 0.5, rho: 0.35, w: 0.4 },
      { mu: [1.4, 0.9], s1: 0.55, s2: 1.0, rho: -0.45, w: 0.35 },
      { mu: [0.1, 2.6], s1: 0.6, s2: 0.4, rho: 0, w: 0.25 },
      { mu: [1.9, -1.9], s1: 0.5, s2: 0.5, rho: 0.6, w: 0.2 }
    ];
    var s2 = { K: 3, sel: 0, mode: 'soft', pick: [0.1, 0.2] };
    var r0 = M.rng(42), DRAWS = M.range(200).map(function () { return [r0(), M.randn(r0), M.randn(r0)]; });
    function P2() {
      var c = COMP.slice(0, s2.K), W = M.sum(c.map(function (q) { return q.w; }));
      return { K: s2.K, pi: c.map(function (q) { return q.w / W; }), mu: c.map(function (q) { return q.mu.slice(); }), S: c.map(function (q) { return M.covFrom(q.s1, q.s2, q.rho); }) };
    }
    function samples(P) {
      return DRAWS.map(function (d) {
        var k = 0, c = P.pi[0]; while (d[0] > c && k < P.K - 1) { k++; c += P.pi[k]; }
        var S = P.S[k], l11 = Math.sqrt(S[0][0]), l21 = S[0][1] / l11, l22 = Math.sqrt(Math.max(S[1][1] - l21 * l21, 0));
        return [P.mu[k][0] + l11 * d[1], P.mu[k][1] + l21 * d[1] + l22 * d[2]];
      });
    }
    function ctl2() {
      $('#b2-sel').innerHTML = M.range(s2.K).map(function (k) { return '<button data-v="' + k + '" aria-pressed="' + (k === s2.sel) + '" style="color:' + (k === s2.sel ? '#fff' : UI.col(k)) + '">' + (k + 1) + '</button>'; }).join('');
      var c = COMP[s2.sel];
      UI.html($('#b2-ctl'), '<div class="a-comp" style="border-left-color:' + UI.col(s2.sel) + '">' +
        UI.slider('b2-s1', 'σ₁ (spread along x₁)', 0.15, 2, 0.05, c.s1) + UI.slider('b2-s2', 'σ₂ (spread along x₂)', 0.15, 2, 0.05, c.s2) +
        UI.slider('b2-rho', 'ρ (correlation)', -0.95, 0.95, 0.05, c.rho) + UI.slider('b2-w', 'raw weight w', 0.02, 1, 0.01, c.w) + '</div>');
      [['s1', 'b2-s1'], ['s2', 'b2-s2'], ['rho', 'b2-rho'], ['w', 'b2-w']].forEach(function (p) {
        $('#' + p[1]).addEventListener('input', function () { COMP[s2.sel][p[0]] = +this.value; $('#' + p[1] + '-v').textContent = this.value; draw2(); });
      });
      $$('#b2-K button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === s2.K)); });
      $$('#b2-mode button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === s2.mode)); });
    }
    var F2 = null, X2 = [], drawPending = false;
    function draw2() {
      if (drawPending) return; drawPending = true;
      requestAnimationFrame(function () { drawPending = false; render2(); });
    }
    function render2() {
      var P = P2(), svg = $('#b2-svg');
      F2 = UI.frame(svg, { W: 560, H: 440, x: [-4.5, 4.5], y: [-4, 4.2], equal: true, xlabel: 'x₁', ylabel: 'x₂', m: { l: 40, r: 10, t: 10, b: 34 } });
      UI.heat(F2, function (x, y) { return M.gmmPdf([x, y], P); }, { res: 110, color: function (t) { return [20, 33, 61, Math.round(150 * Math.pow(t, 0.75))]; } });
      X2 = samples(P);
      var E = M.gmmE(X2, P);
      X2.forEach(function (p, i) {
        var r = E.R[i], fill = s2.mode === 'soft' ? UI.blend(r) : UI.col(M.argmax(r));
        UI.el('circle', { cx: F2.sx(p[0]), cy: F2.sy(p[1]), r: 3.3, fill: fill, 'class': 'pt', 'stroke-width': 0.8 }, F2.g);
      });
      P.mu.forEach(function (m, k) {
        [1, 2].forEach(function (s) {
          var pts = M.ellipse(m, P.S[k], s, 72), d = pts.map(function (q, i) { return (i ? 'L' : 'M') + F2.sx(q[0]).toFixed(1) + ' ' + F2.sy(q[1]).toFixed(1); }).join('');
          UI.el('path', { d: d, fill: 'none', stroke: UI.col(k), 'stroke-width': (s === 1 ? 1.4 : 0.9) + 3 * P.pi[k], 'stroke-dasharray': s === 1 ? '' : '6 4' }, F2.top);
        });
      });
      P.mu.forEach(function (m, k) {
        UI.el('circle', { cx: F2.sx(m[0]), cy: F2.sy(m[1]), r: k === s2.sel ? 9 : 7.5, fill: UI.col(k), stroke: '#fff', 'stroke-width': 2.5, 'class': 'a-handle', 'data-k': k }, F2.top);
        UI.el('text', { x: F2.sx(m[0]) + 10, y: F2.sy(m[1]) - 9, 'class': 'plab' }, F2.top).textContent = 'μ' + (k + 1) + ' · π=' + f(P.pi[k], 2);
      });
      var px = F2.sx(s2.pick[0]), py = F2.sy(s2.pick[1]);
      UI.el('circle', { cx: px, cy: py, r: 8, fill: 'none', stroke: '#14213d', 'stroke-width': 2.5 }, F2.top);
      UI.el('path', { d: 'M' + (px - 13) + ' ' + py + 'h7M' + (px + 6) + ' ' + py + 'h7M' + px + ' ' + (py - 13) + 'v7M' + px + ' ' + (py + 6) + 'v7', stroke: '#14213d', 'stroke-width': 2 }, F2.top);
      UI.html($('#b2-sig'), '<p class="mini-h">' + UI.dotc(s2.sel) + 'Component ' + (s2.sel + 1) + ': ' + tx('\\Sigma_' + (s2.sel + 1) + '=\\begin{bmatrix}\\sigma_1^2 & \\rho\\sigma_1\\sigma_2\\\\ \\rho\\sigma_1\\sigma_2 & \\sigma_2^2\\end{bmatrix}=' + UI.bmat(P.S[s2.sel], 3)) + '</p><p class="note">Built from ' + tx('\\sigma_1,\\sigma_2>0') + ' and ' + tx('|\\rho|<1') + ', so ' + tx('|\\Sigma|=\\sigma_1^2\\sigma_2^2(1-\\rho^2)>0') + ': it is always a valid covariance. |Σ| = ' + f(M.det2(P.S[s2.sel]), 4) + '.</p>');
      $('#b2-mode-note').innerHTML = s2.mode === 'soft'
        ? '<b>Soft:</b> each point&rsquo;s color is the responsibility-weighted blend of cluster colors. Mixed colors sit where clusters overlap: honest uncertainty.'
        : '<b>Hard:</b> each point gets the color of its most responsible cluster, ' + tx('\\hat z_n=\\arg\\max_k r_{nk}') + '. The uncertainty is thrown away.';
      resp2(P);
    }
    function resp2(P) {
      var x = s2.pick, R = M.respDetail(x, P), h = '<h4 class="mini-h">Responsibilities of the selected point ' + tx('x=(' + f(x[0], 2) + ',\\ ' + f(x[1], 2) + ')') + ', step by step</h4><ol class="calc-steps">';
      P.mu.forEach(function (m, k) {
        var Si = M.inv2(P.S[k]), dx = [x[0] - m[0], x[1] - m[1]];
        h += '<li>' + UI.dotc(k) + '<b>Component ' + (k + 1) + '.</b> ' +
          tx('x-\\mu_' + (k + 1) + '=(' + f(dx[0], 3) + ',\\ ' + f(dx[1], 3) + '),\\quad \\Sigma_' + (k + 1) + '^{-1}=' + UI.bmat(Si, 3)) + '<br>' +
          tx('\\Delta^2=(x-\\mu)^{\\top}\\Sigma^{-1}(x-\\mu)=' + f(R.maha[k], 4) + ',\\quad |\\Sigma_' + (k + 1) + '|=' + f(R.det[k], 4)) + '<br>' +
          tx('\\mathcal N_' + (k + 1) + '=\\frac{e^{-\\Delta^2/2}}{2\\pi\\sqrt{|\\Sigma|}}=\\frac{' + f(Math.exp(-0.5 * R.maha[k]), 5) + '}{' + f(2 * Math.PI * Math.sqrt(R.det[k]), 4) + '}=' + f(R.dens[k], 5) + ',\\qquad \\text{numerator}=\\pi_' + (k + 1) + '\\mathcal N_' + (k + 1) + '=' + f(P.pi[k], 3) + '\\times' + f(R.dens[k], 5) + '=' + f(R.num[k], 5)) + '</li>';
      });
      h += '<li><b>Denominator</b> ' + tx('p(x)=\\sum_j\\pi_j\\mathcal N_j=' + R.num.map(function (v) { return f(v, 5); }).join('+') + '=' + f(R.den, 5)) + '</li>';
      h += '<li><b>Normalized:</b> ' + tx(R.r.map(function (v, k) { return 'r_' + (k + 1) + '=' + f(v, 4); }).join(',\\ ')) + '. Hard label: cluster ' + (M.argmax(R.r) + 1) + '.</li></ol><div class="a-bars">';
      R.r.forEach(function (v, k) { h += '<div class="a-barrow">' + UI.dotc(k) + '<span class="a-bar"><i style="width:' + (100 * v).toFixed(1) + '%;background:' + UI.col(k) + '"></i></span><span class="num">' + f(v, 4) + '</span></div>'; });
      UI.html($('#b2-resp'), h + '</div>');
    }
    $('#b2-K').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; s2.K = +b.dataset.v; s2.sel = Math.min(s2.sel, s2.K - 1); ctl2(); draw2(); });
    $('#b2-sel').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; s2.sel = +b.dataset.v; ctl2(); draw2(); });
    $('#b2-mode').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; s2.mode = b.dataset.v; ctl2(); draw2(); });
    var svg2 = $('#b2-svg');
    UI.drag(svg2, function (ev, pt) {
      if (!F2) return null;
      var P = P2(), best = -1, bd = 14 * 14;
      P.mu.forEach(function (m, k) { var d = Math.pow(F2.sx(m[0]) - pt.x, 2) + Math.pow(F2.sy(m[1]) - pt.y, 2); if (d < bd) { bd = d; best = k; } });
      if (best >= 0) {
        s2.sel = best; ctl2();
        return function (p) { COMP[best].mu = [Math.max(-4.3, Math.min(4.3, F2.ix(p.x))), Math.max(-3.9, Math.min(4.1, F2.iy(p.y)))]; draw2(); };
      }
      /* not on a handle: select the nearest sample point within 10 px, else the clicked location */
      var bi = -1, bd2 = 10 * 10;
      X2.forEach(function (q, i) { var d = Math.pow(F2.sx(q[0]) - pt.x, 2) + Math.pow(F2.sy(q[1]) - pt.y, 2); if (d < bd2) { bd2 = d; bi = i; } });
      s2.pick = bi >= 0 ? X2[bi].slice() : [F2.ix(pt.x), F2.iy(pt.y)]; draw2();
      return null;
    });
    ctl2(); draw2();

    /* ================================================================ checks */
    var qh = $('#b-q');
    UI.miniQ(qh, { key: 'm2.resp', prompt: '<p>A 1-D mixture has ' + tx('\\pi=(0.25,0.75)') + '. At a point ' + tx('x') + ' the component densities are ' + tx('\\mathcal N_1(x)=0.40') + ' and ' + tx('\\mathcal N_2(x)=0.10') + '. What is ' + tx('r_1') + '?</p>',
      answer: 0.1 / 0.175, tol: 0.005,
      hints: ['Numerators first: ' + tx('\\pi_k\\mathcal N_k(x)') + '.', 'Numerators are ' + tx('0.10') + ' and ' + tx('0.075') + '. Now divide by their sum.'],
      explain: '<p>' + tx('r_1=\\frac{0.25\\cdot0.40}{0.25\\cdot0.40+0.75\\cdot0.10}=\\frac{0.100}{0.175}\\approx0.571') + '. Component 1 explains the point 4&times; better, but cluster 2 is 3&times; more common a priori; after weighting, cluster 1 still wins, barely.</p>' });
    UI.miniQ(qh, { key: 'm2.weights', prompt: '<p>Why must the mixing weights satisfy ' + tx('\\sum_k\\pi_k=1') + '?</p>',
      options: ['So that ' + tx('p(x)=\\sum_k\\pi_k\\mathcal N_k(x)') + ' integrates to 1: each ' + tx('\\mathcal N_k') + ' integrates to 1, so the total integrates to ' + tx('\\sum_k\\pi_k') + '.',
        'So that the responsibilities are between 0 and 1.',
        'So that the means stay inside the data.',
        'It is a convention with no mathematical consequence.'],
      correct: 0,
      hints: ['Integrate ' + tx('\\sum_k\\pi_k\\mathcal N_k(x)') + ' term by term.'],
      explain: '<p>' + tx('\\int\\sum_k\\pi_k\\mathcal N_k(x)\\,dx=\\sum_k\\pi_k\\int\\mathcal N_k(x)\\,dx=\\sum_k\\pi_k') + '. A density must integrate to 1. (The responsibilities are normalized by their own denominator, so they would lie in [0, 1] anyway.) The 1-D demo shows the unweighted sum integrating to K.</p>' });
    UI.miniQ(qh, { key: 'm2.hard', prompt: '<p>A point has responsibilities ' + tx('(0.52,0.48)') + '. What information does hard clustering throw away?</p>',
      options: ['That the point is nearly a coin flip between the two clusters.', 'The location of the point.', 'The cluster means.', 'Nothing; hard and soft clustering are equivalent.'],
      correct: 0,
      hints: ['Hard clustering reports ' + tx('\\arg\\max_k r_{nk}') + ' only.'],
      explain: '<p>Hard clustering reports &ldquo;cluster 1&rdquo;, the same answer it would give for ' + tx('(0.99,0.01)') + '. Soft clustering keeps the confidence. In EM (Module 3) this matters: a 0.52/0.48 point contributes almost equally to both clusters&rsquo; updates.</p>' });
  });
})();
