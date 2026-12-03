/* ============================================================================
   Module 6: label switching and model selection (Murphy §21.4.1.2–21.4.1.3).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, tx = UI.tx, td = UI.td, $ = UI.$;

  UI.module('m6', function () {
    var BX = window.BX, f = BX.f, sec = document.getElementById('m6');
    UI.html(sec, '' +
      '<div class="mhead"><p class="kicker">Module 6 &middot; &sect;21.4.1.2 Unidentifiability and label switching &middot; &sect;21.4.1.3 Bayesian model selection</p>' +
      '<h2>Names don&rsquo;t matter, and neither does one more cluster (usually)</h2>' +
      '<p class="lede-s">Two awkward facts about mixtures. First, the labels &ldquo;cluster 1&rdquo; and &ldquo;cluster 2&rdquo; are arbitrary, which quietly breaks Bayesian averaging. Second, the likelihood always prefers more clusters, so we need a referee that charges for complexity.</p>' +
      '<p class="path"><span>problem</span><span>why it fails</span><span>intuition</span><span>demo</span><span>equation</span><span>variables</span><span>worked example</span><span>meaning</span><span>check</span></p></div>' +

      /* ---------- A: label switching ---------- */
      '<div class="grid2"><div class="card"><h3>' + UI.stage('problem') + 'Which cluster is &ldquo;cluster 1&rdquo;?</h3><p>Fit a two-component mixture to heights of adults. One component lands near the women&rsquo;s mean, the other near the men&rsquo;s. ' +
      'Nothing in the model says which should be called 1. If you swap every parameter of component 1 with component 2, you describe <i>exactly the same distribution</i>.</p></div>' +
      '<div class="card"><h3>' + UI.stage('intuition') + 'Swapping name tags</h3><p>Picture two people wearing name tags. Swap the tags and the room looks identical. The likelihood only &ldquo;sees&rdquo; the room, so it cannot prefer one assignment of tags. ' +
      'With ' + tx('K') + ' components there are ' + tx('K!') + ' tag assignments, so every good parameter setting has ' + tx('K!-1') + ' twins with the same likelihood. The parameters are <b>unidentifiable</b>.</p></div></div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Swap the labels; the likelihood does not move</h3><div class="btn-row sm"><button class="btn btn-main" id="b6-swap">⇄ Swap labels 1 ↔ 2</button><button class="btn" id="b6-sym">Make symmetric (σ₁ = σ₂, π₁ = ½)</button></div></div>' +
      '<div class="grid-pr"><div><svg id="b6-dens" class="plot" viewBox="0 0 560 280"></svg><p class="note">Gray bars = 120 data points (histogram). Colored curves = ' + tx('\\pi_k\\mathcal N(x\\mid\\mu_k,\\sigma_k^2)') + '; black = their sum ' + tx('p(x\\mid\\theta)') + '.</p></div>' +
      '<div class="col"><div class="ctrls">' + UI.slider('b6-m1', tx('\\mu_1'), -3, 3, 0.01, -1) + UI.slider('b6-m2', tx('\\mu_2'), -3, 3, 0.01, 1.5) +
      UI.slider('b6-s1', tx('\\sigma_1'), 0.2, 2, 0.01, 0.65) + UI.slider('b6-s2', tx('\\sigma_2'), 0.2, 2, 0.01, 0.65) + UI.slider('b6-p1', tx('\\pi_1'), 0.05, 0.95, 0.01, 0.5) + '</div>' +
      '<div class="stats" id="b6-ll"></div></div></div>' +
      '<div class="grid2"><div><svg id="b6-surf" class="plot" viewBox="0 0 400 340"></svg></div><div class="explain">' +
      '<p><b>The log-likelihood surface over ' + tx('(\\mu_1,\\mu_2)') + '</b>, with ' + tx('\\sigma_1,\\sigma_2,\\pi_1') + ' held at the slider values. Dark = high ' + tx('\\ell') + '. The filled dot is the current ' + tx('(\\mu_1,\\mu_2)') + ', the ring is its mirror ' + tx('(\\mu_2,\\mu_1)') + '.</p>' +
      '<p>Press &ldquo;Make symmetric&rdquo;: the surface becomes a mirror image across the diagonal ' + tx('\\mu_1=\\mu_2') + ' (dashed), with <b>two equally high peaks</b>. When the variances or weights differ, the mirror of a peak is only a peak after you also swap ' + tx('\\sigma') + ' and ' + tx('\\pi') + ', which is what the swap button does.</p>' +
      '<p>Along the diagonal the two components are identical: that ridge is the saddle a sampler must cross to switch labels.</p></div></div></div>' +

      '<div class="grid2"><div class="card"><h3>' + UI.stage('eq') + 'Why the swap is exact</h3>' +
      td('p(x\\mid\\theta) = \\sum_{k=1}^K \\pi_k\\,\\mathcal N(x\\mid\\mu_k,\\sigma_k^2)') +
      '<p>For any permutation ' + tx('\\tau') + ' of ' + tx('\\{1,\\dots,K\\}') + ', define ' + tx('\\theta^\\tau') + ' by ' + tx('\\pi^\\tau_k=\\pi_{\\tau(k)},\\ \\mu^\\tau_k=\\mu_{\\tau(k)},\\ \\sigma^\\tau_k=\\sigma_{\\tau(k)}') + '. Then</p>' +
      td('p(x\\mid\\theta^\\tau) = \\sum_{k}\\pi_{\\tau(k)}\\mathcal N(x\\mid\\mu_{\\tau(k)},\\sigma^2_{\\tau(k)}) = \\sum_{j}\\pi_j\\mathcal N(x\\mid\\mu_j,\\sigma_j^2) = p(x\\mid\\theta)') +
      '<p>The middle step just renames the summation index ' + tx('j=\\tau(k)') + ', which hits every component exactly once. Addition is commutative, so the order of the terms is irrelevant. Multiply over ' + tx('n') + ' and the full likelihood is invariant. With a symmetric prior (the same prior on every component), the posterior is invariant too.</p></div>' +
      '<div class="card"><h3>' + UI.stage('example') + 'One point, term by term</h3><p>For ' + tx('x=0.5') + ' with the slider parameters:</p><ol class="calc-steps" id="b6-ex"></ol></div></div>' +

      /* ---------- B: averaging ---------- */
      '<div class="card"><h3>' + UI.stage('fail') + 'Why label switching breaks Bayesian averaging</h3>' +
      '<p>Bayesian inference returns many posterior samples ' + tx('\\theta^{(1)},\\dots,\\theta^{(S)}') + ', and the natural summary of ' + tx('\\mu_1') + ' is its posterior mean ' + tx('\\frac1S\\sum_s\\mu_1^{(s)}') + '. ' +
      'But the posterior has ' + tx('K!') + ' identical modes. A sampler that explores it properly visits all of them, so ' + tx('\\mu_1^{(s)}') + ' is sometimes the left component and sometimes the right one. ' +
      'Average those and you get a number in the middle that describes neither component. EM does not have this problem because it returns one point estimate, sitting in one mode.</p>' +
      '<div class="card-h"><div class="btn-row sm"><button class="btn btn-main" id="b6-run">Run Gibbs sampler (800 iterations)</button>' +
      '<label class="mini">relabelling move probability <select id="b6-perm"><option value="0">0 (plain Gibbs)</option><option value="0.03">0.03</option><option value="0.1" selected>0.10</option><option value="0.3">0.30</option></select></label>' +
      '<label class="chk"><input type="checkbox" id="b6-order"> apply ordering constraint ' + tx('\\mu_1<\\mu_2') + '</label></div><span class="tag" id="b6-gstat"></span></div>' +
      '<div class="grid-pr"><div><svg id="b6-trace" class="b-trace" viewBox="0 0 620 260"></svg></div><div><svg id="b6-hist" class="b-trace" viewBox="0 0 360 260"></svg></div></div>' +
      '<div class="stats" id="b6-means"></div>' +
      '<div class="callout warn"><b>Honest note on the relabelling move.</b> With well-separated components, plain Gibbs almost never crosses the low-likelihood ridge between the two modes, so you rarely see a switch (set the probability to 0 and run). ' +
      'That is a <i>mixing failure</i>, not a fix: the true posterior still has both modes. Because the posterior is exactly symmetric, randomly permuting the labels is a valid MCMC move (acceptance probability 1). We add it to show what an ideally mixing sampler does.</div>' +
      '<div class="grid2"><div class="card"><h3>' + UI.stage('intuition', '3 · Intuition') + 'The ordering constraint in 1-D</h3>' +
      '<p>Break the symmetry by decree: only accept parameters with ' + tx('\\mu_1<\\mu_2<\\dots<\\mu_K') + '. Each of the ' + tx('K!') + ' twins has exactly one member satisfying it (sort the means), so the constrained posterior has a single copy of each mode. In practice you apply it after sampling: sort every sample by its means.</p>' +
      td('\\tilde\\theta^{(s)} = \\theta^{(s)} \\text{ relabelled so that } \\mu^{(s)}_{1}<\\mu^{(s)}_{2}') +
      '<p>Tick the checkbox: the traces separate, the histogram of ' + tx('\\mu_1') + ' becomes unimodal, and the posterior means land on the true components.</p></div>' +
      '<div class="card"><h3>' + UI.stage('meaning') + 'What survives, and what doesn&rsquo;t</h3><ul class="plain">' +
      '<li><b>Label-free quantities are safe</b>: the predictive density ' + tx('\\frac1S\\sum_s p(x\\mid\\theta^{(s)})') + ', the number of clusters, &ldquo;are points ' + tx('n') + ' and ' + tx('m') + ' in the same cluster?&rdquo;. They do not change under relabelling. <span id="b6-pred"></span></li>' +
      '<li><b>Label-dependent quantities are not</b>: ' + tx('\\mathbb E[\\mu_1]') + ', ' + tx('p(z_n=1)') + '.</li>' +
      '<li><b>Ordering works in 1-D when the components are well separated.</b> If two means overlap, sorting by them chops the posterior in an arbitrary place; in ' + tx('D>1') + ' there is no natural order at all. Then one uses relabelling algorithms that match each sample to a reference, or sticks to label-free summaries.</li></ul></div></div>' +
      '<div class="grid2"><div id="b6-q1"></div><div id="b6-q2"></div></div>' +

      /* ---------- C: model selection ---------- */
      '<div class="mhead"><p class="kicker">&sect;21.4.1.3 &middot; Bayesian model selection</p><h2>How many clusters? Fit versus complexity</h2></div>' +
      '<div class="grid2"><div class="card"><h3>' + UI.stage('problem') + 'Choose ' + tx('K') + '</h3><p>Same data, ' + tx('K=1,\\dots,5') + '. We want the ' + tx('K') + ' that will predict <i>new</i> data best, not the one that memorizes this sample.</p>' +
      '<h4 class="mini-h">' + UI.stage('fail') + 'Maximum likelihood always says &ldquo;more&rdquo;</h4><div class="tablewrap"><table class="data" id="b6-ml"></table></div>' +
      '<p class="note">A ' + tx('K+1') + ' mixture contains every ' + tx('K') + ' mixture (set one weight to 0), so its best likelihood can only be higher. In the limit, one tiny Gaussian per point gives ' + tx('\\ell\\to\\infty') + '.</p></div>' +
      '<div class="card"><h3>' + UI.stage('intuition') + 'The Bayesian Occam&rsquo;s razor</h3>' +
      '<p>A model is a bet: its prior spreads probability over all datasets it could produce. A simple model bets on few datasets, so if the data is one of them it gets a big payout. A flexible model can produce almost anything, so it spreads its bet thin and each particular dataset gets little. ' +
      'The <b>marginal likelihood</b> measures the payout:</p>' + td('p(\\mathcal D\\mid K) = \\int p(\\mathcal D\\mid\\theta, K)\\,p(\\theta\\mid K)\\,d\\theta') +
      '<p>It averages the fit over the prior instead of taking the best fit, so unused flexibility is penalized automatically. It is hard to compute for mixtures (the ' + tx('K!') + ' modes don&rsquo;t help), so we use approximations: BIC, or WAIC, which uses the posterior samples we already have.</p></div></div>' +

      '<div class="card"><h3>' + UI.stage('eq') + 'WAIC: fit minus effective number of parameters</h3>' +
      td('\\text{WAIC} = -2\\big(\\text{lppd} - p_{\\text{WAIC}}\\big),\\qquad \\text{lppd} = \\sum_{n=1}^N \\log\\Big(\\frac1S\\sum_{s=1}^S p(x_n\\mid\\theta^{(s)})\\Big),\\qquad p_{\\text{WAIC}} = \\sum_{n=1}^N \\operatorname{Var}_s\\big[\\log p(x_n\\mid\\theta^{(s)})\\big]') +
      '<div class="vars"><span>' + tx('\\theta^{(s)}') + '</span><span>posterior sample ' + tx('s') + ' (here from Gibbs sampling): one full set ' + tx('\\{\\pi_k,\\mu_k,\\sigma_k^2\\}') + '.</span>' +
      '<span>' + tx('p(x_n\\mid\\theta^{(s)})') + '</span><span>the mixture density of point ' + tx('n') + ' under that sample: ' + tx('\\sum_k\\pi_k^{(s)}\\mathcal N(x_n\\mid\\mu^{(s)}_k,\\sigma^{2(s)}_k)') + '. Label-free, so label switching is harmless here.</span>' +
      '<span>lppd</span><span><b>fit</b>: log pointwise predictive density, how well the averaged model predicts each point. Higher is better; it grows with ' + tx('K') + '.</span>' +
      '<span>' + tx('p_{\\text{WAIC}}') + '</span><span><b>complexity</b>: if the samples disagree a lot about how likely ' + tx('x_n') + ' is, the model is flexible enough to bend toward that point. The variance counts that bending. It acts like an effective number of parameters.</span>' +
      '<span>' + tx('-2') + '</span><span>puts WAIC on the &ldquo;deviance&rdquo; scale of AIC/BIC, so <b>lower is better</b>. ' + tx('\\text{lppd}-p_{\\text{WAIC}}') + ' estimates the expected log density of a <i>new</i> point (the out-of-sample fit).</span></div></div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'WAIC and BIC for ' + tx('K=1,\\dots,5') + '</h3><div class="btn-row sm"><label class="mini">data <select id="b6-ds">' +
      '<option value="1">true K = 1</option><option value="2" selected>true K = 2</option><option value="3">true K = 3</option><option value="o">2 overlapping</option></select></label>' +
      '<button class="btn btn-main" id="b6-waic">Run</button><span class="stepc" id="b6-prog"></span></div></div>' +
      '<div class="grid-pr"><div><svg id="b6-bars" class="b-trace b-bars" viewBox="0 0 620 300"></svg><p class="note">Left of each group: ' + tx('-2\\,\\text{lppd}') + ' (blue, misfit). Middle: ' + tx('2p_{\\text{WAIC}}') + ' (orange, complexity charge). Right: WAIC, their sum (gray). The black line is BIC from EM. Lowest WAIC is starred.</p></div>' +
      '<div><svg id="b6-data2" class="plot" viewBox="0 0 360 200"></svg><div class="tablewrap"><table class="data" id="b6-wtab"></table></div></div></div>' +
      '<div class="callout" id="b6-wverdict"></div></div>' +
      '<div class="grid-pr"><div class="card"><h3>' + UI.stage('example') + 'One point&rsquo;s contribution to WAIC</h3><div class="ctl">' + UI.slider('b6-n', 'data point ' + tx('n'), 1, 120, 1, 1) + '</div><div id="b6-pt"></div></div>' +
      '<div class="card"><h3>' + UI.stage('meaning') + 'How to read it</h3><ul class="plain">' +
      '<li>Going from too few to the right ' + tx('K') + ', lppd jumps a lot and ' + tx('p_{\\text{WAIC}}') + ' rises a little: WAIC drops.</li>' +
      '<li>Past the right ' + tx('K') + ', the extra components have nothing real to explain. lppd barely improves, while ' + tx('p_{\\text{WAIC}}') + ' keeps growing: WAIC flattens or rises.</li>' +
      '<li>WAIC is a noisy estimate. Differences of a couple of units are not meaningful; prefer the simpler model when it is that close.</li>' +
      '<li>Another route Murphy mentions: fit a generous ' + tx('K') + ' with a sparse Dirichlet prior on ' + tx('\\pi') + ' (' + tx('\\alpha<1') + '), so unneeded components get weight near 0.</li></ul></div></div>' +
      '<div class="grid2"><div id="b6-q3"></div><div id="b6-q4"></div></div>');

    /* ---------- A: swap demo ---------- */
    var x = M.mix1Data(3, [{ pi: 0.5, mu: -1, v: 0.4 }, { pi: 0.5, mu: 1.5, v: 0.4 }], 120);
    var ids = ['b6-m1', 'b6-m2', 'b6-s1', 'b6-s2', 'b6-p1'], swapped = false, llBefore = null;
    function P1() { return { pi: [+$('#b6-p1').value, 1 - $('#b6-p1').value], mu: [+$('#b6-m1').value, +$('#b6-m2').value], v: [Math.pow($('#b6-s1').value, 2), Math.pow($('#b6-s2').value, 2)] }; }
    function setP(P) { $('#b6-m1').value = P.mu[0]; $('#b6-m2').value = P.mu[1]; $('#b6-s1').value = Math.sqrt(P.v[0]); $('#b6-s2').value = Math.sqrt(P.v[1]); $('#b6-p1').value = P.pi[0]; }
    function hist(F, xs, lo, hi, bw) {
      var nb = Math.round((hi - lo) / bw), c = M.zeros(nb);
      xs.forEach(function (v) { var b = Math.floor((v - lo) / bw); if (b >= 0 && b < nb) c[b]++; });
      c.forEach(function (n, b) { var h = n / (xs.length * bw); UI.el('rect', { x: F.sx(lo + b * bw) + 0.5, y: F.sy(h), width: Math.max(0, F.sx(lo + (b + 1) * bw) - F.sx(lo + b * bw) - 1), height: F.sy(0) - F.sy(h), fill: '#cbd5e1' }, F.g); });
    }
    function curve(F, fn, lo, hi, attrs) { var pts = []; for (var i = 0; i <= 200; i++) { var t = lo + (hi - lo) * i / 200; pts.push([t, fn(t)]); } attrs.d = BX.path(pts, F); attrs.fill = 'none'; UI.el('path', attrs, F.g); }
    function drawA() {
      ids.forEach(function (id) { $('#' + id + '-v').textContent = (+$('#' + id).value).toFixed(2); });
      var P = P1(), F = UI.frame($('#b6-dens'), { W: 560, H: 280, x: [-4, 4], y: [0, 0.75], m: { l: 40, r: 10, t: 10, b: 30 }, xlabel: 'x' });
      hist(F, x, -4, 4, 0.25);
      [0, 1].forEach(function (k) { curve(F, function (t) { return P.pi[k] * M.npdf(t, P.mu[k], P.v[k]); }, -4, 4, { stroke: UI.col(k), 'stroke-width': 2.5 }); });
      curve(F, function (t) { return M.gmm1pdf(t, P); }, -4, 4, { stroke: '#14213d', 'stroke-width': 2, 'stroke-dasharray': '6 3' });
      [0, 1].forEach(function (k) { UI.el('text', { x: F.sx(P.mu[k]), y: F.sy(P.pi[k] * M.npdf(P.mu[k], P.mu[k], P.v[k])) - 6, 'text-anchor': 'middle', 'class': 'plab', fill: UI.col(k), style: 'fill:' + UI.col(k) }, F.top).textContent = 'k=' + (k + 1); });
      var ll = M.gmm1LL(x, P), llS = M.gmm1LL(x, M.swap1(P));
      $('#b6-ll').innerHTML = UI.stat('ℓ(θ)', ll.toFixed(10)) + UI.stat('ℓ(θ with labels swapped)', llS.toFixed(10)) + UI.stat('difference', (ll - llS).toExponential(1), Math.abs(ll - llS) < 1e-9 ? 'ok' : '') +
        (llBefore !== null ? UI.stat('ℓ before your last swap', llBefore.toFixed(10), 'ok') : '');
      /* surface */
      var G = UI.frame($('#b6-surf'), { W: 400, H: 340, x: [-3, 3], y: [-3, 3], equal: true, m: { l: 36, r: 10, t: 10, b: 32 }, xlabel: 'μ₁', ylabel: 'μ₂' });
      /* evaluate l on the same grid UI.heat walks (rows top to bottom, columns left to right), then shade by l - max l */
      var lmax = -Infinity, grid = [], res = 56, rows = Math.round(res * G.ph / G.pw);
      for (var j = 0; j < rows; j++) for (var i = 0; i < res; i++) { var a = G.x0 + (i + 0.5) / res * (G.x1 - G.x0), b = G.y1 - (j + 0.5) / rows * (G.y1 - G.y0), l = M.gmm1LL(x, { pi: P.pi, mu: [a, b], v: P.v }); grid.push(l); lmax = Math.max(lmax, l); }
      var q = 0;
      UI.heat(G, function () { var l = grid[q++]; return Math.max(0, 1 + (l - lmax) / 80); }, { res: res, color: function (t) { return [20, 33, 61, Math.round(230 * Math.pow(t, 3))]; } });
      UI.el('line', { x1: G.sx(-3), y1: G.sy(-3), x2: G.sx(3), y2: G.sy(3), stroke: '#fff', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, G.top);
      UI.el('circle', { cx: G.sx(P.mu[0]), cy: G.sy(P.mu[1]), r: 7, fill: UI.col(0), stroke: '#fff', 'stroke-width': 2 }, G.top);
      UI.el('circle', { cx: G.sx(P.mu[1]), cy: G.sy(P.mu[0]), r: 7, fill: 'none', stroke: UI.col(1), 'stroke-width': 3 }, G.top);
      /* worked example at x = 0.5 */
      var t = 0.5, a1 = P.pi[0] * M.npdf(t, P.mu[0], P.v[0]), a2 = P.pi[1] * M.npdf(t, P.mu[1], P.v[1]);
      UI.html($('#b6-ex'),
        '<li>Component 1: ' + tx('\\pi_1\\mathcal N(0.5\\mid ' + f(P.mu[0], 2) + ',' + f(P.v[0], 3) + ') = ' + f(P.pi[0], 2) + '\\times' + f(M.npdf(t, P.mu[0], P.v[0]), 4) + ' = ' + f(a1, 4)) + '.</li>' +
        '<li>Component 2: ' + tx('\\pi_2\\mathcal N(0.5\\mid ' + f(P.mu[1], 2) + ',' + f(P.v[1], 3) + ') = ' + f(P.pi[1], 2) + '\\times' + f(M.npdf(t, P.mu[1], P.v[1]), 4) + ' = ' + f(a2, 4)) + '.</li>' +
        '<li>Original labels: ' + tx('p(0.5) = ' + f(a1, 4) + ' + ' + f(a2, 4) + ' = ' + f(a1 + a2, 4)) + '.</li>' +
        '<li>Swapped labels: the new component 1 is the old component 2, so ' + tx('p(0.5) = ' + f(a2, 4) + ' + ' + f(a1, 4) + ' = ' + f(a1 + a2, 4)) + '. Same two numbers, other order.</li>' +
        '<li>The responsibilities swap too: ' + tx('r_1 = ' + f(a1 / (a1 + a2), 3)) + ' becomes ' + tx('r_2') + '. The <i>partition</i> of the data is unchanged; only its names changed.</li>');
    }
    ids.forEach(function (id) { $('#' + id).oninput = function () { llBefore = null; drawA(); }; });
    $('#b6-swap').onclick = function () { var P = P1(); llBefore = M.gmm1LL(x, P); setP(M.swap1(P)); drawA(); };
    $('#b6-sym').onclick = function () { var s = (+$('#b6-s1').value + +$('#b6-s2').value) / 2; $('#b6-s1').value = s; $('#b6-s2').value = s; $('#b6-p1').value = 0.5; llBefore = null; drawA(); };
    drawA();

    /* ---------- B: Gibbs traces ---------- */
    var samples = null, gseed = 11;
    function drawTrace() {
      var tsvg = $('#b6-trace'), hsvg = $('#b6-hist');
      if (!samples) { UI.clear(tsvg); UI.clear(hsvg); UI.el('text', { x: 310, y: 130, 'text-anchor': 'middle', 'class': 'axt' }, tsvg).textContent = 'Press “Run Gibbs sampler”.'; return; }
      var ord = $('#b6-order').checked, S = ord ? M.orderSamples(samples) : samples;
      var F = UI.frame(tsvg, { W: 620, H: 260, x: [0, S.length], y: [-2.5, 3], m: { l: 40, r: 10, t: 12, b: 32 }, xlabel: 'sample (after burn-in)', ylabel: 'μ' });
      [0, 1].forEach(function (k) { UI.el('path', { d: BX.path(S.map(function (s, i) { return [i, s.mu[k]]; }), F), fill: 'none', stroke: UI.col(k), 'stroke-width': 1.1, opacity: 0.9 }, F.g); });
      [-1, 1.5].forEach(function (m) { UI.el('line', { x1: F.sx(0), x2: F.sx(S.length), y1: F.sy(m), y2: F.sy(m), stroke: '#14213d', 'stroke-dasharray': '3 4' }, F.g); });
      UI.el('text', { x: F.sx(S.length) - 4, y: F.sy(1.5) - 5, 'text-anchor': 'end', 'class': 'tick' }, F.top).textContent = 'true means −1 and 1.5';
      var H = UI.frame(hsvg, { W: 360, H: 260, x: [-2.5, 3], y: [0, 2.2], m: { l: 34, r: 10, t: 12, b: 32 }, xlabel: 'μ₁ samples (blue) and μ₂ (orange)' });
      [0, 1].forEach(function (k) {
        var bw = 0.1, nb = 55, c = M.zeros(nb); S.forEach(function (s) { var b = Math.floor((s.mu[k] + 2.5) / bw); if (b >= 0 && b < nb) c[b]++; });
        c.forEach(function (n, b) { var h = n / (S.length * bw); if (n) UI.el('rect', { x: H.sx(-2.5 + b * bw), y: H.sy(h), width: H.sx(bw) - H.sx(0), height: H.sy(0) - H.sy(h), fill: UI.alpha(UI.col(k), 0.55) }, H.g); });
      });
      var nm = M.sampleMeans(samples), om = M.sampleMeans(M.orderSamples(samples));
      $('#b6-means').innerHTML = UI.stat('label switches in the trace', M.countSwitches(samples)) +
        UI.stat('naive mean of μ₁, μ₂', f(nm[0], 2) + ', ' + f(nm[1], 2), 'c2') + UI.stat('ordered mean of μ₁, μ₂', f(om[0], 2) + ', ' + f(om[1], 2), 'ok') + UI.stat('truth', '−1, 1.5');
      /* predictive density from raw vs ordered samples */
      var md = 0; for (var t = -4; t <= 4; t += 0.25) { var a = 0, b = 0, Os = M.orderSamples(samples); samples.forEach(function (s, i) { a += M.gmm1pdf(t, s); b += M.gmm1pdf(t, Os[i]); }); md = Math.max(md, Math.abs(a - b) / samples.length); }
      $('#b6-pred').innerHTML = 'Check with this run: the largest difference between the predictive density from raw and from ordered samples is <b>' + md.toExponential(1) + '</b>.';
    }
    $('#b6-run').onclick = function () {
      $('#b6-gstat').textContent = 'sampling…';
      setTimeout(function () {
        samples = M.gibbs1(x, 2, { iters: 800, seed: gseed++, permute: +$('#b6-perm').value });
        $('#b6-gstat').textContent = samples.length + ' samples kept (200 burn-in dropped), seed ' + (gseed - 1);
        drawTrace();
      }, 20);
    };
    $('#b6-order').onchange = drawTrace;
    drawTrace();

    /* ---------- C: WAIC ---------- */
    var DS = { '1': [{ pi: 1, mu: 0, v: 1 }], '2': [{ pi: 0.5, mu: -1.3, v: 0.35 }, { pi: 0.5, mu: 1.4, v: 0.45 }], '3': [{ pi: 0.35, mu: -2, v: 0.2 }, { pi: 0.35, mu: 0.3, v: 0.3 }, { pi: 0.3, mu: 2.3, v: 0.2 }], o: [{ pi: 0.5, mu: -0.6, v: 0.5 }, { pi: 0.5, mu: 0.8, v: 0.5 }] };
    var xw, res = null, waicSamples = {}, job = 0;
    function loadDS() {
      xw = M.mix1Data(17, DS[$('#b6-ds').value], 120); res = null;
      var F = UI.frame($('#b6-data2'), { W: 360, H: 200, x: [-4, 4], y: [0, 0.8], m: { l: 34, r: 10, t: 10, b: 30 }, xlabel: 'the data (120 points)' });
      hist(F, xw, -4, 4, 0.25);
      var ml = M.range(5).map(function (k) { return M.gmm1Fit(xw, k + 1); });
      $('#b6-ml').innerHTML = '<tr><th>K</th>' + ml.map(function (_, k) { return '<th>' + (k + 1) + '</th>'; }).join('') + '</tr><tr><td>max ℓ (EM)</td>' + ml.map(function (r) { return '<td>' + f(r.ll, 1) + '</td>'; }).join('') + '</tr>';
      ml.forEach(function (r, k) { ml[k].K = k + 1; });
      loadDS.ml = ml;
      drawBars(); drawPoint();
    }
    function drawBars() {
      var svg = $('#b6-bars'), ml = loadDS.ml;
      if (!res) { UI.clear(svg); UI.el('text', { x: 310, y: 150, 'text-anchor': 'middle', 'class': 'axt' }, svg).textContent = 'Press “Run” (about a second): 5 Gibbs runs, one per K.'; $('#b6-wtab').innerHTML = ''; $('#b6-wverdict').innerHTML = ''; return; }
      var hi = 0, lo = Infinity; res.forEach(function (r) { if (!r) return; hi = Math.max(hi, r.waic, -2 * r.lppd, ml[r.K - 1].bic); lo = Math.min(lo, -2 * r.lppd); });
      var y0 = Math.floor((lo - 30) / 10) * 10, F = UI.frame(svg, { W: 620, H: 300, x: [0.4, 5.6], y: [y0, hi + 10], m: { l: 50, r: 10, t: 12, b: 32 }, xt: [1, 2, 3, 4, 5], xlabel: 'K' });
      var best = null; res.forEach(function (r) { if (r && (!best || r.waic < best.waic)) best = r; });
      res.forEach(function (r) {
        if (!r) return; var cx = F.sx(r.K), w = 26;
        UI.el('rect', { x: cx - 1.5 * w, y: F.sy(-2 * r.lppd), width: w - 2, height: F.sy(y0) - F.sy(-2 * r.lppd), 'class': 'lppd' }, F.g);
        UI.el('rect', { x: cx - 0.5 * w, y: F.sy(y0 + 2 * r.pwaic), width: w - 2, height: F.sy(y0) - F.sy(y0 + 2 * r.pwaic), 'class': 'pw' }, F.g);
        UI.el('rect', { x: cx + 0.5 * w, y: F.sy(r.waic), width: w - 2, height: F.sy(y0) - F.sy(r.waic), 'class': 'waic' }, F.g);
        if (r === best) UI.el('text', { x: cx + w, y: F.sy(r.waic) - 6, 'text-anchor': 'middle', 'class': 'plab' }, F.top).textContent = '★';
      });
      UI.el('path', { d: BX.path(ml.map(function (m) { return [m.K, m.bic]; }), F), fill: 'none', stroke: '#14213d', 'stroke-width': 2 }, F.top);
      ml.forEach(function (m) { UI.el('circle', { cx: F.sx(m.K), cy: F.sy(m.bic), r: 3.5, fill: '#14213d' }, F.top); });
      var bb = M.argmin(ml.map(function (m) { return m.bic; }));
      $('#b6-wtab').innerHTML = '<tr><th>K</th><th>lppd</th><th>p<sub>WAIC</sub></th><th>WAIC</th><th>BIC</th></tr>' + res.map(function (r) {
        return r ? '<tr' + (r === best ? ' class="best"' : '') + '><td>' + r.K + '</td><td>' + f(r.lppd, 1) + '</td><td>' + f(r.pwaic, 2) + '</td><td>' + f(r.waic, 1) + '</td><td>' + f(ml[r.K - 1].bic, 1) + '</td></tr>' : '';
      }).join('');
      if (res.filter(Boolean).length === 5) {
        var tk = $('#b6-ds').value;
        UI.html($('#b6-wverdict'), '<b>WAIC picks K = ' + best.K + ', BIC picks K = ' + (bb + 1) + '</b> (data generated with ' + (tk === 'o' ? '2 heavily overlapping components' : tk + ' component' + (tk === '1' ? '' : 's')) + '). ' +
          'From K = 1 to 5, lppd rose by ' + f(res[4].lppd - res[0].lppd, 1) + ' while ' + tx('p_{\\text{WAIC}}') + ' rose from ' + f(res[0].pwaic, 1) + ' to ' + f(res[4].pwaic, 1) + '.' +
          (tk === 'o' ? ' With heavy overlap, one wide Gaussian explains the data almost as well, so a smaller K can win: model selection finds the K that predicts best, not the true number of generating components.' : ''));
      }
    }
    function drawPoint() {
      var host = $('#b6-pt'), S = waicSamples[2];
      $('#b6-n-v').textContent = $('#b6-n').value;
      if (!S) { host.innerHTML = '<p class="note">Run the WAIC demo first; this uses the K = 2 samples.</p>'; return; }
      var n = +$('#b6-n').value - 1, lp = M.pointLogLiks(xw[n], S), Sn = lp.length, lse = M.logsumexp(lp) - Math.log(Sn), m = M.sum(lp) / Sn, v = 0;
      lp.forEach(function (a) { v += (a - m) * (a - m); }); v /= Sn - 1;
      UI.html(host, '<ol class="calc-steps"><li>' + tx('x_{' + (n + 1) + '} = ' + f(xw[n], 3)) + '. For each of the ' + tx('S=' + Sn) + ' samples compute ' + tx('\\log p(x_n\\mid\\theta^{(s)})') + '. The first six:</li>' +
        '<li><div class="b-ptrow">' + lp.slice(0, 6).map(function (a, i) { return '<span>s=' + (i + 1) + ': ' + f(a, 4) + '</span>'; }).join('') + '<span>…</span></div></li>' +
        '<li>Average the <i>densities</i>, then take the log: ' + tx('\\log\\frac1S\\sum_s e^{\\log p_s} = ' + f(lse, 4)) + '. This is point ' + tx('n') + '&rsquo;s share of lppd.</li>' +
        '<li>Variance of the <i>log</i> densities: mean ' + tx(f(m, 4)) + ', ' + tx('\\operatorname{Var}_s = \\frac{1}{S-1}\\sum_s(\\log p_s - ' + f(m, 4) + ')^2 = ' + f(v, 5)) + '. This is its share of ' + tx('p_{\\text{WAIC}}') + '.</li>' +
        '<li>Its WAIC contribution: ' + tx('-2(' + f(lse, 4) + ' - ' + f(v, 5) + ') = ' + f(-2 * (lse - v), 4)) + '. Summing over all 120 points gives the K = 2 row of the table. ' +
        (v > 0.05 ? 'This point has a large variance: the posterior is unsure about it, typically a point between components or in a tail.' : 'Small variance: every posterior sample agrees how likely this point is.') + '</li></ol>');
    }
    $('#b6-ds').onchange = function () { waicSamples = {}; job++; $('#b6-prog').textContent = ''; loadDS(); };
    $('#b6-n').oninput = drawPoint;
    $('#b6-waic').onclick = function () {
      var my = ++job; res = [null, null, null, null, null]; waicSamples = {};
      (function next(K) {
        if (my !== job) return;
        if (K > 5) { $('#b6-prog').textContent = 'done'; drawPoint(); return; }
        $('#b6-prog').textContent = 'sampling K = ' + K + '…';
        setTimeout(function () {
          if (my !== job) return;
          var S = M.gibbs1(xw, K, { iters: 700, seed: 40 + K, burn: 200 }), w = M.waic(xw, S);
          waicSamples[K] = S; w.K = K; res[K - 1] = w; drawBars(); next(K + 1);
        }, 30);
      })(1);
    };
    loadDS();

    UI.miniQ($('#b6-q1'), { key: 'm6.modes', prompt: '<p>A 3-component Gaussian mixture is fitted and has a single best parameter setting up to relabelling. How many parameter settings have exactly that maximum likelihood?</p>', answer: 6, tol: 1e-9,
      hints: ['Each relabelling is a permutation of ' + tx('\\{1,2,3\\}') + '.', 'Count permutations of 3 objects.'],
      explain: '<p>' + tx('3! = 6') + ': the identity plus five relabellings, each giving the same likelihood (assuming the three components are distinct).</p>' });
    UI.miniQ($('#b6-q2'), { key: 'm6.average', prompt: '<p>A perfectly mixing sampler for two well-separated components spends half its samples with ' + tx('\\mu_1\\approx-1,\\ \\mu_2\\approx2') + ' and half with the labels swapped. What is the naive posterior mean of ' + tx('\\mu_1') + '?</p>', answer: 0.5, tol: 0.01,
      hints: ['Half the ' + tx('\\mu_1') + ' samples are near ' + tx('-1') + ', half near ' + tx('2') + '.'],
      explain: '<p>' + tx('\\tfrac12(-1)+\\tfrac12(2)=0.5') + ', a value where neither component lives. ' + tx('\\mathbb E[\\mu_2]') + ' is also 0.5. Sorting each sample (' + tx('\\mu_1<\\mu_2') + ') first gives ' + tx('-1') + ' and ' + tx('2') + '.</p>' });
    UI.miniQ($('#b6-q3'), { key: 'm6.waic', prompt: '<p>In ' + tx('\\text{WAIC}=-2(\\text{lppd}-p_{\\text{WAIC}})') + ', which statement is right?</p>',
      options: ['lppd penalizes complexity and ' + tx('p_{\\text{WAIC}}') + ' measures fit.', 'lppd measures fit; ' + tx('p_{\\text{WAIC}}') + ' is a complexity penalty computed from how much the posterior samples disagree about each point.', ' ' + tx('p_{\\text{WAIC}}') + ' is always exactly the number of parameters.', 'Higher WAIC is better.'], correct: 1,
      hints: ['Which term grows when the model fits the training points better?', 'What does a variance across posterior samples measure?'],
      explain: '<p>lppd is the in-sample log predictive density: fit. ' + tx('p_{\\text{WAIC}}') + ' sums per-point variances of ' + tx('\\log p(x_n\\mid\\theta^{(s)})') + ': the more flexible the model, the more the samples disagree. It is an <i>effective</i> parameter count, often below the nominal one (see the table). Lower WAIC is better because of the ' + tx('-2') + '.</p>' });
    UI.miniQ($('#b6-q4'), { key: 'm6.ml', prompt: '<p>Why can&rsquo;t we choose ' + tx('K') + ' by maximizing the training log-likelihood?</p>',
      options: ['Because EM may not find the maximum.', 'Because the maximum likelihood is non-decreasing in ' + tx('K') + ' (a ' + tx('K+1') + ' mixture can imitate any ' + tx('K') + ' mixture), and is unbounded if a component collapses on a point.', 'Because the likelihood is not label-invariant.', 'Because the likelihood is negative.'], correct: 1,
      hints: ['Can a 3-component mixture represent every 2-component mixture?', 'What happens to ' + tx('\\mathcal N(x_n\\mid x_n,\\sigma^2)') + ' as ' + tx('\\sigma\\to0') + '?'],
      explain: '<p>Setting one weight to 0 nests the smaller model, so the best ' + tx('\\ell') + ' can only go up with ' + tx('K') + ' (see the ML row above). Worse, a component centred on one point with ' + tx('\\sigma\\to0') + ' sends ' + tx('\\ell\\to\\infty') + '. We need a criterion that estimates performance on new data: marginal likelihood, BIC, WAIC or held-out likelihood.</p>' });
  });
})();
