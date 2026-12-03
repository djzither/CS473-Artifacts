/* ============================================================================
   Module 3: Expectation-Maximization. A 6-point hand calculation and an
   animated 2-D EM with ghosts, inspection and a live log-likelihood.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$, tx = UI.tx, td = UI.td, f = UI.fx;

  UI.module('m3', function () {
    var sec = document.getElementById('m3');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 3 &middot; &sect;21.4.1 Fitting a GMM with EM</p>',
      '<h2>Expectation&ndash;Maximization: guess the labels, refit, repeat</h2>',
      '<p class="lede-s">We know what a GMM is. Now we must <i>fit</i> one: find ' + tx('\\theta=\\{\\pi_k,\\mu_k,\\Sigma_k\\}') + ' from unlabeled points. EM does it with two easy steps that each solve half of a chicken-and-egg problem.</p></div>',

      '<div class="grid2">',
      '<div class="card"><h3>' + UI.stage('problem') + 'Maximize the likelihood</h3>',
      '<p>We want the parameters that make the observed data most probable:</p>',
      td('\\ell(\\theta)=\\log\\prod_{n=1}^N p(x_n\\mid\\theta)=\\sum_{n=1}^N\\log\\sum_{k=1}^K\\pi_k\\,\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k).'),
      '<p><b>If we knew the labels</b> ' + tx('z_n') + ', this would be trivial: split the data by label and fit one Gaussian per group (' + tx('\\pi_k') + ' = fraction of points, ' + tx('\\mu_k') + ' = group mean, ' + tx('\\Sigma_k') + ' = group covariance). The trouble is the <b>sum inside the log</b>.</p></div>',
      '<div class="card"><h3>' + UI.stage('fail') + 'Why setting the gradient to zero does not work</h3>',
      '<p>Differentiate ' + tx('\\ell') + ' with respect to ' + tx('\\mu_k') + '. Chain rule on ' + tx('\\log(\\cdot)') + ', then ' + tx('\\nabla_\\mu\\mathcal N(x\\mid\\mu,\\Sigma)=\\mathcal N(x\\mid\\mu,\\Sigma)\\,\\Sigma^{-1}(x-\\mu)') + ':</p>',
      td('\\frac{\\partial\\ell}{\\partial\\mu_k}=\\sum_n\\frac{\\pi_k\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)}{\\sum_j\\pi_j\\mathcal N(x_n\\mid\\mu_j,\\Sigma_j)}\\,\\Sigma_k^{-1}(x_n-\\mu_k)'), td('\\phantom{\\frac{\\partial\\ell}{\\partial\\mu_k}}=\\sum_n r_{nk}\\,\\Sigma_k^{-1}(x_n-\\mu_k).'),
      '<p>Setting it to 0 gives ' + tx('\\mu_k=\\sum_n r_{nk}x_n/\\sum_n r_{nk}') + '. Looks like a solution, but ' + tx('r_{nk}') + ' itself depends on ' + tx('\\mu_k') + ' (and on every other parameter). The equation is <b>implicit</b>: the answer appears on both sides. Gradient ascent works but needs step sizes and constraints (' + tx('\\sum\\pi_k=1') + ', ' + tx('\\Sigma_k\\succ0') + '). K-means&rsquo; hard labels ignore the shapes entirely.</p></div>',
      '</div>',

      '<div class="card"><h3>' + UI.stage('intuition') + 'Break the circle: freeze one half, solve the other</h3>',
      '<div class="a-cycle"><div class="a-cbox"><b>E-step</b> (Expectation)<br>Freeze ' + tx('\\theta') + '. Compute every ' + tx('r_{nk}') + ': a soft guess of the labels.<br><span class="note">needs ' + tx('\\theta') + ' to evaluate ' + tx('\\pi_k\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)') + '</span></div>',
      '<div class="a-carrow">&rarr;<br><small>r</small></div>',
      '<div class="a-cbox"><b>M-step</b> (Maximization)<br>Freeze the ' + tx('r_{nk}') + '. Fit each Gaussian to all points, weighting point ' + tx('n') + ' by ' + tx('r_{nk}') + '. Closed form.<br><span class="note">needs ' + tx('r') + ' as the weights</span></div>',
      '<div class="a-carrow">&rarr;<br><small>θ</small></div><div class="a-cbox a-loop">repeat until ' + tx('\\ell') + ' stops rising</div></div>',
      '<p><b>Why they depend on each other:</b> the E-step cannot run without parameters (whose Gaussians do we evaluate?), and the M-step cannot run without weights (which points belong to which Gaussian?). So we start from a <i>guess</i> for one of them. Each step makes the other one better informed, and the guarantee (below) is that the likelihood never goes down.</p></div>',

      /* ---------------- hand calculation ---------------- */
      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('example') + 'By hand: 6 points, 2 clusters, every number shown</h3><span class="tag" id="c1-phase"></span></div>',
      '<p class="lede-s">Data ' + tx('x=(' + M.EM_TOY.x.join(',\\ ') + ')') + '. Choose a starting guess, then press <b>E-step</b> and <b>M-step</b> in turn and follow the tables with a calculator.</p>',
      '<div class="a-ctlrow">',
      UI.slider('c1-mu1', 'initial μ₁', -2, 10, 0.5, M.EM_TOY.init.mu[0]), UI.slider('c1-mu2', 'initial μ₂', -2, 10, 0.5, M.EM_TOY.init.mu[1]),
      UI.slider('c1-v', 'initial σ₁² = σ₂²', 0.25, 6, 0.25, M.EM_TOY.init.v[0]), UI.slider('c1-pi', 'initial π₁', 0.1, 0.9, 0.05, M.EM_TOY.init.pi[0]),
      '</div>',
      '<div class="btn-row"><button class="btn btn-main" id="c1-e">E-step</button><button class="btn btn-main" id="c1-m">M-step</button><button class="btn" id="c1-both">Full iteration</button><button class="btn" id="c1-reset">⟲ Reset to the guess</button><span class="stepc" id="c1-it"></span></div>',
      '<svg id="c1-svg" class="plot" viewBox="0 0 760 220"></svg>',
      '<div id="c1-out"></div>',
      '</div>',

      /* ---------------- 2-D animated ---------------- */
      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'EM in 2-D, one half-step at a time</h3><span class="tag" id="c2-phase"></span></div>',
      '<div class="a-ctlrow">',
      '<label class="ctl"><span>data</span><select id="c2-data" class="a-select"><option value="overlap">overlapping</option><option value="variances">different variances</option><option value="elliptical">elliptical</option><option value="spherical">spherical</option><option value="moons">moons</option></select></label>',
      UI.slider('c2-K', 'K', 1, 5, 1, 2),
      '<label class="ctl"><span>initialization</span><select id="c2-init" class="a-select"><option value="kmeans++">k-means++ seeds</option><option value="random">random data points</option><option value="bad">bad: all in one corner</option><option value="manual">manual: drag the means</option></select></label>',
      '<div class="btn-row sm"><button class="btn" id="c2-reroll">New random init</button></div>',
      '</div>',
      '<div class="btn-row"><button class="btn btn-main" id="c2-e">E-step</button><button class="btn btn-main" id="c2-m">M-step</button><span id="c2-player"></span><span class="stepc" id="c2-it"></span></div>',
      '<div class="grid-pr"><div class="col"><svg id="c2-svg" class="plot" viewBox="0 0 560 430"></svg>',
      '<p class="note">Gray points = no E-step yet. After an E-step each point is the responsibility-weighted blend of cluster colors. Dashed faint ellipses and arrows = parameters before the last M-step. <b>Click a point</b> to inspect it; <b>drag a center</b> to move ' + tx('\\mu_k') + ' by hand (this restarts the history).</p></div>',
      '<div class="col"><div class="callout" id="c2-say"></div><div id="c2-inspect"></div></div></div>',
      '<div class="grid2"><div><h4 class="mini-h">Parameters (Δ = change in the last M-step)</h4><div id="c2-params" class="tablewrap"></div></div>',
      '<div><h4 class="mini-h">Log-likelihood ' + tx('\\ell(\\theta)') + ' after each M-step</h4><svg id="c2-ll" class="plot" viewBox="0 0 460 220"></svg><p class="note" id="c2-mono"></p></div></div>',
      '</div>',

      /* ---------------- equations ---------------- */
      '<div class="a-stack">',
      '<div class="card"><h3>' + UI.stage('eq') + 'The two steps</h3>',
      '<p><b>E-step</b> (with ' + tx('\\theta^{(t)}') + ' fixed):</p>',
      td('r_{nk}=\\frac{\\pi_k^{(t)}\\,\\mathcal N(x_n\\mid\\mu_k^{(t)},\\Sigma_k^{(t)})}{\\sum_j\\pi_j^{(t)}\\,\\mathcal N(x_n\\mid\\mu_j^{(t)},\\Sigma_j^{(t)})}'),
      '<p><b>M-step</b> (with the ' + tx('r_{nk}') + ' fixed), using ' + tx('N_k=\\sum_n r_{nk}') + ', the &ldquo;effective number of points&rdquo; in cluster ' + tx('k') + ':</p>',
      td('\\pi_k=\\frac{N_k}{N},\\qquad\\mu_k=\\frac{1}{N_k}\\sum_n r_{nk}\\,x_n,\\qquad\\Sigma_k=\\frac{1}{N_k}\\sum_n r_{nk}\\,(x_n-\\mu_k)(x_n-\\mu_k)^{\\top}'),
      '<p>These are exactly the single-Gaussian MLE formulas, with every point counted ' + tx('r_{nk}') + ' times instead of once.</p></div>',
      '<div class="card"><h3>' + UI.stage('vars') + 'Where the M-step comes from (no skipped algebra)</h3>',
      '<p>Freeze ' + tx('r_{nk}') + ' and maximize the <b>expected complete-data log-likelihood</b>, i.e. the log-likelihood we would have if labels were known, averaged over our soft guess:</p>',
      td('Q(\\theta)=\\sum_n\\sum_k r_{nk}\\big[\\log\\pi_k+\\log\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)\\big].'),
      '<p>The log now sits directly on each Gaussian, so the terms separate.</p>',
      '<p><b>Means.</b> ' + tx('\\log\\mathcal N=-\\tfrac12(x_n-\\mu_k)^{\\top}\\Sigma_k^{-1}(x_n-\\mu_k)+\\text{const}') + ', so</p>',
      td('\\begin{aligned}\\frac{\\partial Q}{\\partial\\mu_k}&=\\sum_n r_{nk}\\Sigma_k^{-1}(x_n-\\mu_k)=0\\\\ \\Rightarrow\\ \\Sigma_k^{-1}\\Big(\\sum_n r_{nk}x_n-N_k\\mu_k\\Big)&=0\\\\ \\Rightarrow\\ \\mu_k&=\\frac{\\sum_n r_{nk}x_n}{N_k}\\quad(\\Sigma_k^{-1}\\text{ is invertible}).\\end{aligned}'),
      '<p>This time ' + tx('r_{nk}') + ' is a <i>constant</i>, so this is an explicit solution, not an implicit one.</p>',
      '<p><b>Weights.</b> Maximize ' + tx('\\sum_k N_k\\log\\pi_k') + ' subject to ' + tx('\\sum_k\\pi_k=1') + '. Lagrangian ' + tx('\\sum_k N_k\\log\\pi_k+\\lambda(1-\\sum_k\\pi_k)') + ':</p>',
      td('\\begin{aligned}\\frac{N_k}{\\pi_k}-\\lambda=0\\ &\\Rightarrow\\ \\pi_k=\\frac{N_k}{\\lambda}\\\\ \\textstyle\\sum_k\\pi_k=1\\ &\\Rightarrow\\ \\lambda=\\textstyle\\sum_kN_k=N\\\\ &\\Rightarrow\\ \\pi_k=\\frac{N_k}{N}.\\end{aligned}'),
      '<p><b>Covariances.</b> The same weighted-MLE argument (differentiate with respect to ' + tx('\\Sigma_k^{-1}') + ' using ' + tx('\\partial\\log|A|/\\partial A=A^{-\\top}') + ') gives the weighted scatter matrix above.</p>',
      '<div class="vars"><span>' + tx('t') + '</span><span>iteration counter</span><span>' + tx('r_{nk}') + '</span><span>soft label from the E-step, frozen during the M-step</span><span>' + tx('N_k') + '</span><span>sum of responsibilities: a soft count, need not be an integer</span><span>' + tx('Q') + '</span><span>the surrogate objective the M-step maximizes</span></div>',
      '</div></div>',

      '<div class="card"><h3>' + UI.stage('meaning') + 'Why the likelihood can never go down</h3>',
      '<p>For any responsibilities ' + tx('r_{n\\cdot}') + ' (a distribution over ' + tx('k') + '), Jensen&rsquo;s inequality on the concave ' + tx('\\log') + ' gives a lower bound:</p>',
      td('\\log\\sum_k\\pi_k\\mathcal N_k(x_n)=\\log\\sum_k r_{nk}\\frac{\\pi_k\\mathcal N_k(x_n)}{r_{nk}}\\ \\ge\\ \\sum_k r_{nk}\\log\\frac{\\pi_k\\mathcal N_k(x_n)}{r_{nk}} .'),
      '<p>The <b>E-step</b> picks the ' + tx('r_{nk}') + ' that make this an equality (the ratio inside becomes the constant ' + tx('p(x_n)') + '): the bound <i>touches</i> ' + tx('\\ell') + ' at ' + tx('\\theta^{(t)}') + '. The <b>M-step</b> raises the bound (it maximizes ' + tx('Q') + ', and the bound is ' + tx('Q') + ' plus an entropy term that does not depend on ' + tx('\\theta') + '). So</p>',
      td('\\ell(\\theta^{(t+1)})\\ \\ge\\ \\text{bound}(\\theta^{(t+1)})\\ \\ge\\ \\text{bound}(\\theta^{(t)})\\ =\\ \\ell(\\theta^{(t)}).'),
      '<p>Consequences you can see in the demos: ' + tx('\\ell') + ' rises fast at first, then flattens; it converges to a <b>local</b> maximum that depends on the initialization (try &ldquo;bad&rdquo;); and an E-step alone never changes ' + tx('\\ell') + ', because it does not change ' + tx('\\theta') + '. One practical caveat: a component that shrinks onto a single point would send ' + tx('\\ell\\to\\infty') + ' (a degenerate optimum), so this page adds ' + tx('10^{-3}I') + ' to each 2-D covariance.</p></div>',
      '<div id="c-q"></div>'
    ].join(''));

    /* ================================================================ hand calculation (1-D) */
    var X = M.EM_TOY.x, N = X.length;
    var h1 = { P: null, R: null, E: null, phase: 'E', it: 0, lls: [], prevP: null };
    function guess() {
      var p1 = +$('#c1-pi').value, v = +$('#c1-v').value;
      return { pi: [p1, 1 - p1], mu: [+$('#c1-mu1').value, +$('#c1-mu2').value], v: [v, v] };
    }
    function reset1() { h1.P = guess(); h1.R = null; h1.E = null; h1.phase = 'E'; h1.it = 0; h1.lls = [M.gmm1LL(X, h1.P)]; h1.prevP = null; h1.last = 'init'; render1(); }
    function eStep1() { h1.E = M.gmm1E(X, h1.P); h1.R = h1.E.R; h1.phase = 'M'; h1.last = 'E'; render1(); }
    function mStep1() { h1.prevP = h1.P; h1.P = M.gmm1M(X, h1.R); h1.phase = 'E'; h1.it++; h1.lls.push(M.gmm1LL(X, h1.P)); h1.last = 'M'; render1(); }
    function render1() {
      $('#c1-e').disabled = h1.phase !== 'E'; $('#c1-m').disabled = h1.phase !== 'M';
      $('#c1-phase').textContent = 'next: ' + (h1.phase === 'E' ? 'E-step' : 'M-step');
      $('#c1-it').textContent = 'iterations completed: ' + h1.it + ' · ℓ = ' + f(h1.lls[h1.lls.length - 1], 4);
      /* plot */
      var P = h1.P, F = UI.frame($('#c1-svg'), { W: 760, H: 220, x: [-2, 12], y: [0, 0.5], m: { l: 44, r: 10, t: 8, b: 30 }, xlabel: 'x', ny: 3 });
      var xs = M.range(281).map(function (i) { return -2 + 14 * i / 280; });
      function path(fn) { return xs.map(function (x, j) { return (j ? 'L' : 'M') + F.sx(x).toFixed(1) + ' ' + F.sy(Math.min(fn(x), 0.5)).toFixed(1); }).join(''); }
      if (h1.prevP) [0, 1].forEach(function (k) { UI.el('path', { d: path(function (x) { return h1.prevP.pi[k] * M.npdf(x, h1.prevP.mu[k], h1.prevP.v[k]); }), fill: 'none', stroke: UI.col(k), 'stroke-width': 1.2, 'stroke-dasharray': '4 4', opacity: 0.6 }, F.g); });
      [0, 1].forEach(function (k) { UI.el('path', { d: path(function (x) { return P.pi[k] * M.npdf(x, P.mu[k], P.v[k]); }), fill: 'none', stroke: UI.col(k), 'stroke-width': 2.4 }, F.g); });
      UI.el('path', { d: path(function (x) { return M.gmm1pdf(x, P); }), fill: 'none', stroke: '#14213d', 'stroke-width': 1.6, opacity: 0.6 }, F.g);
      X.forEach(function (x, n) {
        var fill = h1.R ? UI.blend(h1.R[n]) : '#9aa5b8';
        UI.el('circle', { cx: F.sx(x), cy: F.sy(0) - 10, r: 8, fill: fill, stroke: '#fff', 'stroke-width': 2 }, F.top);
        UI.el('text', { x: F.sx(x), y: F.sy(0) - 24, 'text-anchor': 'middle', 'class': 'plab' }, F.top).textContent = 'x' + (n + 1);
      });
      [0, 1].forEach(function (k) { UI.el('path', { d: 'M' + F.sx(P.mu[k]) + ' ' + F.m.t + 'V' + F.sy(0), stroke: UI.col(k), 'stroke-dasharray': '2 3', 'stroke-width': 1.5 }, F.g); });
      /* tables */
      var o = '<div class="grid2">';
      o += '<div><h4 class="mini-h">Current parameters ' + tx('\\theta^{(' + h1.it + ')}') + '</h4><table class="data narrow"><tr><th>k</th><th>π_k</th><th>μ_k</th><th>σ_k²</th></tr>' +
        [0, 1].map(function (k) { return '<tr><td>' + UI.dotc(k) + (k + 1) + '</td><td>' + f(P.pi[k], 4) + '</td><td>' + f(P.mu[k], 4) + '</td><td>' + f(P.v[k], 4) + '</td></tr>'; }).join('') + '</table></div>';
      o += '<div><h4 class="mini-h">Log-likelihood history</h4><p class="num">' + h1.lls.map(function (l, i) { return 'ℓ(θ<sup>(' + i + ')</sup>) = ' + f(l, 4); }).join('<br>') + '</p>' +
        (h1.lls.length > 1 ? '<p class="okline">' + (h1.lls.every(function (l, i) { return i === 0 || l >= h1.lls[i - 1] - 1e-10; }) ? '✓ never decreased' : '✗ decreased?!') + '</p>' : '') + '</div></div>';

      if (h1.last === 'init') {
        o += '<div class="callout">Press <b>E-step</b>. With ' + tx('\\theta^{(0)}') + ' fixed we will evaluate both weighted Gaussians at each of the 6 points.</div>';
      }
      if (h1.last === 'E' || h1.last === 'M') {
        var E = h1.last === 'E' ? h1.E : M.gmm1E(X, h1.prevP), Pe = h1.last === 'E' ? P : h1.prevP;
        o += '<h4 class="mini-h">' + (h1.last === 'E' ? 'E-step just computed' : 'The E-step that fed this M-step') + ': responsibilities with ' + tx('\\theta^{(' + (h1.last === 'E' ? h1.it : h1.it - 1) + ')}') + '</h4>';
        o += '<div class="tablewrap"><table class="data click" id="c1-etab"><tr><th>n</th><th>x_n</th><th>π₁𝒩(x_n|μ₁,σ₁²)</th><th>π₂𝒩(x_n|μ₂,σ₂²)</th><th>denominator p(x_n)</th><th>r_n1</th><th>r_n2</th><th>log p(x_n)</th></tr>';
        X.forEach(function (x, n) {
          o += '<tr data-n="' + n + '"' + (n === (h1.selN || 0) ? ' class="sel"' : '') + '><td>' + (n + 1) + '</td><td>' + x + '</td><td>' + f(E.num[n][0], 5) + '</td><td>' + f(E.num[n][1], 5) + '</td><td>' + f(E.den[n], 5) + '</td><td>' + f(E.R[n][0], 4) + '</td><td>' + f(E.R[n][1], 4) + '</td><td>' + f(Math.log(E.den[n]), 4) + '</td></tr>';
        });
        o += '<tr class="tot"><td colspan="5">sum = ℓ(θ)</td><td>' + f(M.sum(E.R.map(function (r) { return r[0]; })), 4) + '</td><td>' + f(M.sum(E.R.map(function (r) { return r[1]; })), 4) + '</td><td>' + f(E.ll, 4) + '</td></tr></table></div>';
        var n0 = h1.selN || 0, x0 = X[n0];
        o += '<p class="note">Click a row to expand it. Row ' + (n0 + 1) + ' in full:</p><ol class="calc-steps">';
        [0, 1].forEach(function (k) {
          var z2 = (x0 - Pe.mu[k]) * (x0 - Pe.mu[k]) / (2 * Pe.v[k]);
          o += '<li>' + tx('\\pi_' + (k + 1) + '\\mathcal N(' + x0 + '\\mid' + f(Pe.mu[k], 3) + ',' + f(Pe.v[k], 3) + ')=' + f(Pe.pi[k], 3) + '\\cdot\\frac{1}{\\sqrt{2\\pi\\cdot' + f(Pe.v[k], 3) + '}}e^{-(' + x0 + '-' + f(Pe.mu[k], 3) + ')^2/(2\\cdot' + f(Pe.v[k], 3) + ')}=' + f(Pe.pi[k], 3) + '\\cdot' + f(1 / Math.sqrt(2 * Math.PI * Pe.v[k]), 4) + '\\cdot e^{-' + f(z2, 4) + '}=' + f(E.num[n0][k], 5)) + '</li>';
        });
        o += '<li>' + tx('p(x_' + (n0 + 1) + ')=' + f(E.num[n0][0], 5) + '+' + f(E.num[n0][1], 5) + '=' + f(E.den[n0], 5) + ',\\quad r_{' + (n0 + 1) + '1}=' + f(E.num[n0][0], 5) + '/' + f(E.den[n0], 5) + '=' + f(E.R[n0][0], 4) + ',\\quad r_{' + (n0 + 1) + '2}=' + f(E.R[n0][1], 4)) + '</li></ol>';
      }
      if (h1.last === 'M') {
        var R = h1.R, Q = h1.P;
        o += '<h4 class="mini-h">M-step just computed ' + tx('\\theta^{(' + h1.it + ')}') + ' from those responsibilities</h4><ol class="calc-steps">';
        [0, 1].forEach(function (k) {
          var rk = R.map(function (r) { return r[k]; }), Nk = M.sum(rk), K1 = k + 1;
          o += '<li>' + UI.dotc(k) + '<b>Cluster ' + K1 + '.</b><br>' +
            tx('N_' + K1 + '=' + rk.map(function (r) { return f(r, 3); }).join('+') + '=' + f(Nk, 4)) + '<br>' +
            tx('\\mu_' + K1 + '=\\frac{' + rk.map(function (r, n) { return f(r, 3) + '\\cdot' + X[n]; }).join('+') + '}{' + f(Nk, 4) + '}=\\frac{' + f(M.dot(rk, X), 4) + '}{' + f(Nk, 4) + '}=' + f(Q.mu[k], 4)) + '<br>' +
            tx('\\sigma_' + K1 + '^2=\\frac{' + rk.map(function (r, n) { return f(r, 3) + '(' + X[n] + '-' + f(Q.mu[k], 2) + ')^2'; }).join('+') + '}{' + f(Nk, 4) + '}=' + f(Q.v[k], 4)) + '<br>' +
            tx('\\pi_' + K1 + '=N_' + K1 + '/N=' + f(Nk, 4) + '/' + N + '=' + f(Q.pi[k], 4)) + '</li>';
        });
        o += '</ol><p class="note">Notice ' + tx('N_1+N_2=' + f(M.sum(Q.Nk), 4)) + ' = N, because each row of responsibilities sums to 1.</p>';
      }
      UI.html($('#c1-out'), o);
      var et = $('#c1-etab');
      if (et) et.addEventListener('click', function (ev) { var tr = ev.target.closest('tr[data-n]'); if (!tr) return; h1.selN = +tr.dataset.n; render1(); });
    }
    ['c1-mu1', 'c1-mu2', 'c1-v', 'c1-pi'].forEach(function (id) { $('#' + id).addEventListener('input', function () { $('#' + id + '-v').textContent = this.value; reset1(); }); });
    $('#c1-e').onclick = eStep1; $('#c1-m').onclick = mStep1;
    $('#c1-both').onclick = function () { if (h1.phase === 'E') eStep1(); mStep1(); };
    $('#c1-reset').onclick = reset1;
    reset1();

    /* ================================================================ 2-D animated EM */
    var OPT = { reg: 1e-3 };
    var s = { id: 'overlap', K: 2, init: 'kmeans++', seed: 3, X: [], y: [], P: null, R: null, prev: null, phase: 'E', it: 0, lls: [], last: 'init', pick: -1, converged: false };
    function newData() { var D = M.makeData(s.id, 11, 0.6); s.X = D.X; s.y = D.y; }
    function reset2() {
      var meth = s.init === 'manual' ? 'kmeans++' : s.init;
      s.P = M.gmmInit(s.X, s.K, meth, s.seed);
      if (s.init === 'manual' && s.manual && s.manual.length === s.K) s.P.mu = s.manual.map(function (m) { return m.slice(); });
      s.R = null; s.prev = null; s.phase = 'E'; s.it = 0; s.lls = [M.gmmLL(s.X, s.P)]; s.last = 'init'; s.converged = false;
      render2();
    }
    function e2() { s.R = M.gmmE(s.X, s.P).R; s.phase = 'M'; s.last = 'E'; render2(); }
    function m2() {
      s.prev = s.P; s.P = M.gmmM(s.X, s.R, OPT, s.P); s.phase = 'E'; s.it++; s.last = 'M';
      var ll = M.gmmLL(s.X, s.P); s.lls.push(ll);
      var d = ll - s.lls[s.lls.length - 2]; s.converged = Math.abs(d) < 1e-6 * Math.max(1, Math.abs(ll));
      render2();
    }
    function half() { if (s.converged && s.phase === 'E') return false; if (s.phase === 'E') e2(); else m2(); return !(s.converged && s.phase === 'E'); }
    var player = UI.player($('#c2-player'), { step: half, reset: function () { reset2(); }, interval: 420 });

    var F2 = null;
    function drawEll(F, mu, S, k, attrs) {
      [1, 2].forEach(function (sg) {
        var d = M.ellipse(mu, S, sg, 64).map(function (q, i) { return (i ? 'L' : 'M') + F.sx(q[0]).toFixed(1) + ' ' + F.sy(q[1]).toFixed(1); }).join('');
        var a = { d: d, fill: 'none', stroke: UI.col(k), 'stroke-width': sg === 1 ? 2.2 : 1.2 }; for (var key in attrs) a[key] = attrs[key];
        if (sg === 2 && !attrs['stroke-dasharray']) a['stroke-dasharray'] = '6 4';
        UI.el('path', a, F.top);
      });
    }
    function render2() {
      var P = s.P, X2 = s.X;
      $('#c2-e').disabled = s.phase !== 'E'; $('#c2-m').disabled = s.phase !== 'M';
      $('#c2-phase').textContent = s.converged ? 'converged' : 'next: ' + (s.phase === 'E' ? 'E-step' : 'M-step');
      $('#c2-it').textContent = 'iteration ' + s.it + ' · ℓ = ' + f(s.lls[s.lls.length - 1], 3);
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      X2.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      F2 = UI.frame($('#c2-svg'), { W: 560, H: 430, x: [x0 - 0.6, x1 + 0.6], y: [y0 - 0.6, y1 + 0.6], equal: true, m: { l: 36, r: 8, t: 8, b: 28 } });
      X2.forEach(function (p, i) {
        UI.el('circle', { cx: F2.sx(p[0]), cy: F2.sy(p[1]), r: i === s.pick ? 6.5 : 4, fill: s.R ? UI.blend(s.R[i]) : '#9aa5b8', 'class': 'pt', stroke: i === s.pick ? '#14213d' : '#fff', 'stroke-width': i === s.pick ? 2.5 : 1 }, F2.g);
      });
      if (s.prev && s.last === 'M') {
        s.prev.mu.forEach(function (m, k) {
          drawEll(F2, m, s.prev.S[k], k, { opacity: 0.4, 'stroke-dasharray': '3 4', 'stroke-width': 1.3 });
          UI.el('line', { x1: F2.sx(m[0]), y1: F2.sy(m[1]), x2: F2.sx(P.mu[k][0]), y2: F2.sy(P.mu[k][1]), stroke: UI.col(k), 'stroke-width': 2, 'marker-end': 'url(#a-arrow' + k + ')' }, F2.top);
          UI.el('circle', { cx: F2.sx(m[0]), cy: F2.sy(m[1]), r: 4, fill: '#fff', stroke: UI.col(k), 'stroke-width': 2 }, F2.top);
        });
      }
      var defs = UI.el('defs', {}, $('#c2-svg'));
      P.mu.forEach(function (m, k) {
        var mk = UI.el('marker', { id: 'a-arrow' + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
        UI.el('path', { d: 'M0 0L10 5L0 10Z', fill: UI.col(k) }, mk);
      });
      P.mu.forEach(function (m, k) { drawEll(F2, m, P.S[k], k, {}); });
      P.mu.forEach(function (m, k) {
        UI.el('circle', { cx: F2.sx(m[0]), cy: F2.sy(m[1]), r: 8, fill: UI.col(k), stroke: '#fff', 'stroke-width': 2.5, 'class': 'a-handle' }, F2.top);
        UI.el('text', { x: F2.sx(m[0]) + 10, y: F2.sy(m[1]) - 9, 'class': 'plab' }, F2.top).textContent = 'π' + (k + 1) + '=' + f(P.pi[k], 2);
      });
      /* narration */
      var say = s.last === 'init' ? '<b>Initialized</b> (' + $('#c2-init').selectedOptions[0].textContent + '). All covariances start as the same round blob, all weights ' + tx('1/K') + '. Next: an E-step computes responsibilities from these guesses.'
        : s.last === 'E' ? '<b>E-step done.</b> ' + tx('\\theta') + ' did not move, so ' + tx('\\ell') + ' did not change. Every point now carries a soft label (its color). Next: the M-step refits each Gaussian using those colors as weights.'
          : '<b>M-step done.</b> Each Gaussian moved to the weighted mean of &ldquo;its&rdquo; points and reshaped to their weighted spread (dashed = before). ' +
          tx('\\Delta\\ell=' + f(s.lls[s.lls.length - 1] - s.lls[s.lls.length - 2], 5)) + (s.converged ? ' &mdash; essentially zero: <b>converged</b> to a (local) maximum.' : '. The new Gaussians make the old responsibilities stale, so next comes another E-step.');
      UI.html($('#c2-say'), say);
      /* parameters */
      var h = '<table class="data"><tr><th>k</th><th>π_k</th><th>Δπ</th><th>μ_k</th><th>|Δμ|</th><th>Σ_k = [a b; b c]</th></tr>';
      P.mu.forEach(function (m, k) {
        var dp = s.prev && s.last === 'M' ? P.pi[k] - s.prev.pi[k] : null, dm = s.prev && s.last === 'M' ? Math.sqrt(M.sqd(m, s.prev.mu[k])) : null, S = P.S[k];
        h += '<tr><td>' + UI.dotc(k) + (k + 1) + '</td><td>' + f(P.pi[k], 3) + '</td><td>' + (dp === null ? '—' : (dp >= 0 ? '+' : '') + f(dp, 3)) + '</td><td>(' + f(m[0], 2) + ', ' + f(m[1], 2) + ')</td><td>' + (dm === null ? '—' : f(dm, 3)) + '</td><td>[' + f(S[0][0], 2) + ' ' + f(S[0][1], 2) + '; ' + f(S[0][1], 2) + ' ' + f(S[1][1], 2) + ']</td></tr>';
      });
      $('#c2-params').innerHTML = h + '</table>';
      drawLL(); inspect();
    }
    function drawLL() {
      var L = s.lls, lo = Math.min.apply(null, L), hi = Math.max.apply(null, L), pad = Math.max(1, (hi - lo) * 0.08);
      var F = UI.frame($('#c2-ll'), { W: 460, H: 220, x: [0, Math.max(5, L.length - 1)], y: [lo - pad, hi + pad], xlabel: 'iteration t', ylabel: 'ℓ(θ⁽ᵗ⁾)', m: { l: 62, r: 10, t: 10, b: 36 }, ny: 4 });
      UI.el('path', { d: L.map(function (v, i) { return (i ? 'L' : 'M') + F.sx(i) + ' ' + F.sy(v); }).join(''), fill: 'none', stroke: '#2563eb', 'stroke-width': 2.2 }, F.g);
      L.forEach(function (v, i) { UI.el('circle', { cx: F.sx(i), cy: F.sy(v), r: 3.5, fill: '#2563eb', stroke: '#fff', 'stroke-width': 1.2, 'data-tip': 't = ' + i + '<br>ℓ = ' + f(v, 4) }, F.top); });
      var mono = L.every(function (v, i) { return i === 0 || v >= L[i - 1] - 1e-9 * Math.abs(v); });
      UI.html($('#c2-mono'), L.length > 1 ? (mono ? '<span class="okline">✓ ℓ never decreased</span> over ' + (L.length - 1) + ' iterations (total gain ' + f(L[L.length - 1] - L[0], 3) + ').' : '<span class="badline">✗ ℓ decreased</span>') : 'Run some iterations to fill this plot.');
    }
    function inspect() {
      var host = $('#c2-inspect');
      if (s.pick < 0) { UI.html(host, '<p class="note">Click a point to inspect its responsibilities.</p>'); return; }
      var x = s.X[s.pick], R = M.respDetail(x, s.P);
      var h = '<h4 class="mini-h">Point ' + (s.pick + 1) + ' ' + tx('x=(' + f(x[0], 2) + ',\\ ' + f(x[1], 2) + ')') + ' under the current ' + tx('\\theta') + '</h4><table class="data"><tr><th>k</th><th>Δ² (Mahalanobis)</th><th>π_k𝒩_k</th><th>r_k</th></tr>';
      R.r.forEach(function (v, k) { h += '<tr><td>' + UI.dotc(k) + (k + 1) + '</td><td>' + f(R.maha[k], 3) + '</td><td>' + f(R.num[k], 5) + '</td><td><span class="a-bar sm"><i style="width:' + (100 * v).toFixed(1) + '%;background:' + UI.col(k) + '"></i></span> ' + f(v, 3) + '</td></tr>'; });
      h += '<tr class="tot"><td colspan="2">denominator p(x)</td><td>' + f(R.den, 5) + '</td><td>Σ = ' + f(M.sum(R.r), 3) + '</td></tr></table>';
      if (s.phase === 'M' && s.R) h += '<p class="note">These are exactly the responsibilities the E-step stored for this point; in the M-step it will contribute ' + R.r.map(function (v, k) { return f(v, 2) + ' of a point to cluster ' + (k + 1); }).join(', ') + '.</p>';
      else if (s.R) h += '<p class="note">The parameters changed since the last E-step, so these fresh values differ from the stored colors until the next E-step.</p>';
      UI.html(host, h);
    }
    UI.drag($('#c2-svg'), function (ev, pt) {
      if (!F2) return null;
      var best = -1, bd = 13 * 13;
      s.P.mu.forEach(function (m, k) { var d = Math.pow(F2.sx(m[0]) - pt.x, 2) + Math.pow(F2.sy(m[1]) - pt.y, 2); if (d < bd) { bd = d; best = k; } });
      if (best >= 0) {
        player.stop();
        return function (p) {
          s.P.mu[best] = [F2.ix(p.x), F2.iy(p.y)];
          s.manual = s.P.mu.map(function (m) { return m.slice(); });
          s.R = null; s.prev = null; s.phase = 'E'; s.it = 0; s.lls = [M.gmmLL(s.X, s.P)]; s.last = 'init'; s.converged = false;
          render2();
        };
      }
      var bi = -1, b2 = 10 * 10;
      s.X.forEach(function (q, i) { var d = Math.pow(F2.sx(q[0]) - pt.x, 2) + Math.pow(F2.sy(q[1]) - pt.y, 2); if (d < b2) { b2 = d; bi = i; } });
      s.pick = bi; render2(); return null;
    });
    $('#c2-e').onclick = function () { player.stop(); e2(); };
    $('#c2-m').onclick = function () { player.stop(); m2(); };
    $('#c2-data').onchange = function () { player.stop(); s.id = this.value; s.pick = -1; s.manual = null; newData(); reset2(); };
    $('#c2-K').addEventListener('input', function () { $('#c2-K-v').textContent = this.value; player.stop(); s.K = +this.value; s.manual = null; reset2(); });
    $('#c2-init').onchange = function () { player.stop(); s.init = this.value; s.manual = null; reset2(); };
    $('#c2-reroll').onclick = function () { player.stop(); s.seed = 1 + Math.floor(Math.random() * 9999); s.manual = null; reset2(); };
    newData(); reset2();

    /* ================================================================ checks */
    var qh = $('#c-q');
    UI.miniQ(qh, { key: 'm3.mstep', prompt: '<p>After an E-step on 4 points, cluster 1 has responsibilities ' + tx('r_{\\cdot1}=(1,\\ 0.5,\\ 0.5,\\ 0)') + ' for points ' + tx('x=(0,\\ 2,\\ 4,\\ 10)') + '. What is the M-step mean ' + tx('\\mu_1') + '?</p>',
      answer: 1.5, tol: 1e-6,
      hints: ['First the soft count ' + tx('N_1=\\sum_n r_{n1}') + '.', tx('N_1=2') + ' and ' + tx('\\sum_n r_{n1}x_n=0+1+2+0') + '.'],
      explain: '<p>' + tx('N_1=1+0.5+0.5+0=2') + ', ' + tx('\\sum_n r_{n1}x_n=1\\cdot0+0.5\\cdot2+0.5\\cdot4+0\\cdot10=3') + ', so ' + tx('\\mu_1=3/2=1.5') + '. Also ' + tx('\\pi_1=N_1/N=2/4=0.5') + '. The point at 10 has zero weight and does not pull the mean at all.</p>' });
    UI.miniQ(qh, { key: 'm3.estep-ll', prompt: '<p>You run an E-step but no M-step. What happens to ' + tx('\\ell(\\theta)') + '?</p>',
      options: ['Nothing: ' + tx('\\ell') + ' depends only on ' + tx('\\theta') + ', and the E-step does not change ' + tx('\\theta') + '.', 'It increases.', 'It decreases.', 'It becomes the lower bound.'],
      correct: 0,
      hints: ['Look at the formula ' + tx('\\ell(\\theta)=\\sum_n\\log\\sum_k\\pi_k\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)') + '. Where do responsibilities appear?'],
      explain: '<p>' + tx('\\ell') + ' contains no ' + tx('r_{nk}') + '. The E-step changes the <i>lower bound</i> (it makes it touch ' + tx('\\ell') + '), not ' + tx('\\ell') + ' itself. In the demo, ' + tx('\\ell') + ' only moves after an M-step.</p>' });
    UI.miniQ(qh, { key: 'm3.local', prompt: '<p><b>Predict, then run:</b> on the overlapping data with K = 2, start from &ldquo;bad: all in one corner&rdquo;. Will EM end at a higher, equal or lower ' + tx('\\ell') + ' than from k-means++ seeds?</p>',
      options: ['Equal or lower: EM only climbs to a local maximum, and a bad start can stall in a worse one (or take far longer).', 'Always strictly higher, because it has further to climb.', 'EM fails with an error.', 'Exactly equal, because EM finds the global maximum.'],
      correct: 0,
      hints: ['The monotonicity guarantee says &ldquo;never down&rdquo;. Does it say &ldquo;reaches the top&rdquo;?'],
      explain: '<p>EM is hill climbing on ' + tx('\\ell') + ': it never goes down, but it can stop on any stationary point. With 2 clusters on this data the bad start usually reaches the same peak after many more iterations; with more clusters (try K = 4) it often stalls lower. That is why practical code runs several restarts and keeps the best ' + tx('\\ell') + '.</p>' });
  });
})();
