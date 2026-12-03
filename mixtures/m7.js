/* ============================================================================
   Module 7: mixtures of Bernoullis (Murphy §21.4.2).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, tx = UI.tx, td = UI.td, $ = UI.$, $$ = UI.$$;

  /* a number for TeX: 4 significant digits, scientific as a x 10^{b} */
  function tn(v) {
    if (v === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(v)));
    if (e >= -3) return String(+v.toPrecision(4));
    var m = v / Math.pow(10, e); return (+m.toFixed(3)) + '\\times10^{' + e + '}';
  }
  UI.module('m7', function () {
    var BX = window.BX, f = BX.f, sec = document.getElementById('m7'), items = M.SHOP_ITEMS, D = items.length;
    UI.html(sec, '' +
      '<div class="mhead"><p class="kicker">Module 7 &middot; &sect;21.4.2 &middot; Mixtures of Bernoullis</p>' +
      '<h2>Clustering yes/no data: shoppers as coin flips</h2>' +
      '<p class="lede-s">Not all data is continuous. A shopping basket is a list of yes/no answers: bought diapers? bought beer? The mixture idea carries over unchanged; only the per-cluster distribution changes from a Gaussian to a product of coin flips.</p>' +
      '<p class="path"><span>problem</span><span>why Gaussians fail</span><span>intuition</span><span>demo</span><span>equation</span><span>variables</span><span>worked example</span><span>meaning</span><span>check</span></p></div>' +

      '<div class="grid3"><div class="card"><h3>' + UI.stage('problem') + 'Segment customers</h3><p>Each customer ' + tx('n') + ' is a vector ' + tx('x_n\\in\\{0,1\\}^{' + D + '}') + ' over ' + items.join(', ') + '. We want customer types without being told them.</p></div>' +
      '<div class="card"><h3>' + UI.stage('fail') + 'A Gaussian is the wrong shape</h3><p>A Gaussian puts density on 0.37 diapers and on &minus;2 beers, and its &ldquo;mean&rdquo; is a point in a continuous space. K-means&rsquo; squared distance treats &ldquo;bought kale but not chips&rdquo; and the reverse as equally far from everything. We want a distribution over <i>binary</i> vectors.</p></div>' +
      '<div class="card"><h3>' + UI.stage('intuition') + 'Each type owns a set of biased coins</h3><p>A &ldquo;new parent&rdquo; type has a diaper coin that lands heads 90% of the time, a beer coin at 30%, and so on. To generate a customer: pick a type with probability ' + tx('\\pi_k') + ', then flip each of that type&rsquo;s coins once. Clustering = guessing which set of coins produced each basket.</p></div></div>' +

      '<div class="card"><h3>' + UI.stage('eq') + 'The model, and why the probabilities multiply</h3>' +
      td('p(x\\mid z=k) = \\prod_{d=1}^{D}\\operatorname{Ber}(x_d\\mid\\mu_{kd}) = \\prod_{d=1}^{D}\\mu_{kd}^{\\,x_d}(1-\\mu_{kd})^{1-x_d},\\qquad p(x) = \\sum_{k=1}^K \\pi_k \\prod_{d=1}^D \\mu_{kd}^{\\,x_d}(1-\\mu_{kd})^{1-x_d}') +
      '<div class="grid2"><div class="vars">' +
      '<span>' + tx('x_d\\in\\{0,1\\}') + '</span><span>did the customer buy item ' + tx('d') + '.</span>' +
      '<span>' + tx('\\mu_{kd}\\in[0,1]') + '</span><span>probability that a type-' + tx('k') + ' customer buys item ' + tx('d') + '. Row ' + tx('\\mu_k') + ' is the type&rsquo;s <b>prototype</b>; it plays the role of the Gaussian mean.</span>' +
      '<span>' + tx('\\mu^{x}(1-\\mu)^{1-x}') + '</span><span>a compact way to write &ldquo;' + tx('\\mu') + ' if ' + tx('x=1') + ', ' + tx('1-\\mu') + ' if ' + tx('x=0') + '&rdquo;: exactly one factor survives because the other has exponent 0.</span>' +
      '<span>' + tx('\\pi_k') + '</span><span>share of customers of type ' + tx('k') + '; same role as in a GMM.</span>' +
      '<span>' + tx('K\\cdot D') + '</span><span>parameters in the prototypes (plus ' + tx('K-1') + ' weights). No covariance at all: that is what the product buys.</span></div>' +
      '<div class="explain"><p><b>Why multiply?</b> The model assumes the features are <b>conditionally independent given the type</b>: once you know someone is a party host, learning they bought beer tells you nothing more about chips. For independent events, ' + tx('P(A\\cap B)=P(A)P(B)') + ', so</p>' +
      td('p(x_1,\\dots,x_D\\mid z=k) = p(x_1\\mid z=k)\\,p(x_2\\mid z=k)\\cdots p(x_D\\mid z=k)') +
      '<p>This is the same move as a diagonal-covariance Gaussian, which also factorizes over dimensions. It does <i>not</i> say items are independent overall: averaging over the hidden type creates correlation. Beer and chips go together because party hosts buy both.</p>' +
      '<p id="b7-corr"></p><div class="btn-row sm"><label class="mini">item a <select id="b7-ia"></select></label><label class="mini">item b <select id="b7-ib"></select></label></div></div></div></div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Build a basket, edit the coins, watch the likelihood</h3><div class="btn-row sm"><button class="btn" id="b7-reset">Reset prototypes</button></div></div>' +
      '<p class="note">Click items to put them in the basket (dark = bought). The sliders are ' + tx('\\mu_{kd}') + ' and ' + tx('\\pi_k') + ' (weights are renormalized to sum to 1).</p>' +
      '<div class="b-items" id="b7-basket"></div>' +
      '<div class="tablewrap"><table class="b-protos" id="b7-protos"></table></div>' +
      '<div class="tablewrap"><table class="data b-terms" id="b7-terms"></table></div>' +
      '<svg id="b7-rbar" class="b-bar" viewBox="0 0 560 64"></svg>' +
      '<ol class="calc-steps" id="b7-steps"></ol></div>' +

      '<div class="grid-pr"><div class="card"><h3>' + UI.stage('example') + 'By hand: three items, two types</h3>' +
      '<p>Items (beer, chips, kale), basket ' + tx('x=(1,1,0)') + '. Type A: ' + tx('\\mu_A=(0.9,0.8,0.1)') + ', type B: ' + tx('\\mu_B=(0.2,0.3,0.7)') + ', ' + tx('\\pi_A=0.4,\\ \\pi_B=0.6') + '.</p><ol class="calc-steps" id="b7-hand"></ol></div>' +
      '<div class="col"><div class="card"><h3>' + UI.stage('meaning') + 'Reading the result</h3><ul class="plain">' +
      '<li>A missing item is evidence too: the factor ' + tx('1-\\mu_{kd}') + ' punishes a type that almost always buys it.</li>' +
      '<li>Each factor is below 1, so with hundreds of features the product underflows. Real code adds logs: ' + tx('\\log p(x\\mid k)=\\sum_d [x_d\\log\\mu_{kd}+(1-x_d)\\log(1-\\mu_{kd})]') + ' and normalizes with log-sum-exp, exactly like the GMM E-step.</li>' +
      '<li>A prototype entry of exactly 0 or 1 vetoes a type forever after one contrary observation. That is why EM below adds a small pseudo-count option and clamps to ' + tx('[0.001, 0.999]') + '.</li></ul></div><div id="b7-q1"></div></div></div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'EM discovers the customer types</h3>' +
      '<div class="btn-row sm"><label class="mini">K <select id="b7-K"><option>2</option><option selected>3</option><option>4</option></select></label><label class="chk"><input type="checkbox" id="b7-pc"> Beta(2,2) pseudo-counts</label><button class="btn" id="b7-init">New random start</button></div></div>' +
      '<div class="btn-row"><div id="b7-play"></div><span class="stepc" id="b7-phase"></span></div>' +
      '<div class="grid-pr"><div><p class="mini-h">80 customers (columns), sorted by their most responsible cluster; color strip = that cluster, faded = less certain</p><svg id="b7-data" class="b-trace" viewBox="0 0 600 190"></svg>' +
      '<p class="mini-h">Learned prototypes ' + tx('\\mu_k') + ' (darker = more likely to buy)</p><div class="b-protoimg" id="b7-pimg"></div></div>' +
      '<div><svg id="b7-ll" class="b-trace" viewBox="0 0 360 220"></svg><div class="stats" id="b7-stats"></div></div></div>' +
      '<div class="grid2"><div class="explain"><p><b>E-step</b> (same as a GMM, Bernoulli product instead of Gaussian):</p>' + td('r_{nk} = \\frac{\\pi_k\\prod_d \\mu_{kd}^{x_{nd}}(1-\\mu_{kd})^{1-x_{nd}}}{\\sum_j \\pi_j\\prod_d \\mu_{jd}^{x_{nd}}(1-\\mu_{jd})^{1-x_{nd}}}') + '</div>' +
      '<div class="explain"><p><b>M-step</b>: the prototype is the responsibility-weighted fraction of buyers, the Bernoulli version of a weighted mean:</p>' + td('N_k=\\sum_n r_{nk},\\quad \\pi_k = \\frac{N_k}{N},\\quad \\mu_{kd} = \\frac{\\sum_n r_{nk}\\,x_{nd}}{N_k}\\ \\Big(\\text{or } \\frac{\\sum_n r_{nk}x_{nd}+a-1}{N_k+2a-2}\\text{ with Beta}(a,a)\\Big)') + '</div></div></div>' +

      '<div class="card"><h3>' + UI.stage('meaning') + 'Same framework, different coin: Bernoulli mixture vs. Gaussian mixture</h3>' +
      '<div class="tablewrap"><table class="data b-left b-map"><tr><th></th><th>Gaussian mixture (&sect;21.4.1)</th><th>Bernoulli mixture (&sect;21.4.2)</th></tr>' +
      '<tr><td>data</td><td>' + tx('x_n\\in\\mathbb R^D') + '</td><td>' + tx('x_n\\in\\{0,1\\}^D') + '</td></tr>' +
      '<tr><td>latent</td><td colspan="2">' + tx('z_n\\sim\\operatorname{Cat}(\\pi)') + ', identical</td></tr>' +
      '<tr><td>component</td><td>' + tx('\\mathcal N(x\\mid\\mu_k,\\Sigma_k)') + '</td><td>' + tx('\\prod_d\\operatorname{Ber}(x_d\\mid\\mu_{kd})') + '</td></tr>' +
      '<tr><td>parameters per cluster</td><td>mean ' + tx('\\mu_k') + ', covariance ' + tx('\\Sigma_k') + '</td><td>prototype ' + tx('\\mu_k\\in[0,1]^D') + ' (mean of a Bernoulli vector)</td></tr>' +
      '<tr><td>E-step</td><td colspan="2">' + tx('r_{nk}=\\pi_k p(x_n\\mid z_n=k)/\\sum_j\\pi_j p(x_n\\mid z_n=j)') + ', identical</td></tr>' +
      '<tr><td>M-step for ' + tx('\\pi') + '</td><td colspan="2">' + tx('\\pi_k=N_k/N') + ', identical</td></tr>' +
      '<tr><td>M-step for the mean</td><td colspan="2">' + tx('\\mu_k=\\frac1{N_k}\\sum_n r_{nk}x_n') + ', <b>literally the same formula</b>; for binary data it is a vector of buying rates</td></tr>' +
      '<tr><td>shape parameter</td><td>' + tx('\\Sigma_k=\\frac1{N_k}\\sum_n r_{nk}(x_n-\\mu_k)(x_n-\\mu_k)^\\top') + '</td><td>none: the variance ' + tx('\\mu_{kd}(1-\\mu_{kd})') + ' is fixed by the mean</td></tr>' +
      '<tr><td>within-cluster dependence</td><td>full ' + tx('\\Sigma_k') + ' can model it</td><td>none (conditional independence), like a diagonal GMM</td></tr>' +
      '<tr><td>failure modes</td><td>singular ' + tx('\\Sigma_k') + ', local optima, label switching</td><td>' + tx('\\mu_{kd}\\in\\{0,1\\}') + ' veto, local optima, label switching</td></tr></table></div>' +
      '<p class="note">Swap the component distribution and the whole EM recipe goes along: any exponential-family component (Poisson for counts, categorical for words) gives an M-step that is a responsibility-weighted average of sufficient statistics.</p></div>' +
      '<div class="grid2"><div id="b7-q2"></div><div id="b7-q3"></div></div>');

    /* ---------- correlation from mixing ---------- */
    var opt = items.map(function (it, d) { return '<option value="' + d + '">' + it + '</option>'; }).join('');
    $('#b7-ia').innerHTML = opt; $('#b7-ib').innerHTML = opt; $('#b7-ia').value = 2; $('#b7-ib').value = 3;
    var data = M.makeShoppers(5, 80);

    /* ---------- basket demo ---------- */
    var proto, piw, basket = [1, 1, 0, 0, 0, 0];
    function resetProto() { proto = M.SHOP_TYPES.map(function (t) { return t.mu.slice(); }); piw = [0.35, 0.35, 0.3]; }
    function P() { var s = M.sum(piw); return { pi: piw.map(function (w) { return w / s; }), mu: proto }; }
    function buildProtos() {
      var h = '<tr><th>type</th><th>π<sub>k</sub> weight</th>' + items.map(function (it) { return '<th>' + it + '</th>'; }).join('') + '</tr>';
      M.SHOP_TYPES.forEach(function (t, k) {
        h += '<tr><th style="color:' + UI.col(k) + ';text-align:left">' + t.name + '</th><td><input type="range" min="0.02" max="1" step="0.01" value="' + piw[k] + '" data-pi="' + k + '"><span class="val" id="b7-pv' + k + '"></span></td>' +
          proto[k].map(function (m, d) { return '<td><input type="range" min="0.01" max="0.99" step="0.01" value="' + m + '" data-k="' + k + '" data-d="' + d + '"><span class="val" id="b7-v' + k + '-' + d + '">' + m.toFixed(2) + '</span></td>'; }).join('') + '</tr>';
      });
      $('#b7-protos').innerHTML = h;
    }
    function drawBasket() {
      $('#b7-basket').innerHTML = items.map(function (it, d) { return '<button class="b-item" data-d="' + d + '" aria-pressed="' + (basket[d] ? 'true' : 'false') + '">' + it + '<small>x<sub>' + (d + 1) + '</sub> = ' + basket[d] + '</small></button>'; }).join('');
    }
    function compute() {
      var p = P(), post = M.bmmPost(basket, p);
      p.pi.forEach(function (v, k) { $('#b7-pv' + k).textContent = 'π=' + v.toFixed(2); });
      var h = '<tr><th>type k</th>' + items.map(function (it, d) { return '<th>' + it + '</th>'; }).join('') + '<th>p(x|k)</th><th>π<sub>k</sub>p(x|k)</th><th>r<sub>k</sub></th></tr>';
      M.SHOP_TYPES.forEach(function (t, k) {
        var tm = M.bernLik(basket, proto[k]).terms;
        h += '<tr><td style="color:' + UI.col(k) + ';font-weight:700">' + t.name + '</td>' + tm.map(function (v, d) { return '<td class="' + (basket[d] ? 'on' : '') + '" title="' + (basket[d] ? 'μ' : '1 − μ') + '">' + (basket[d] ? '' : '1−') + proto[k][d].toFixed(2) + '</td>'; }).join('') +
          '<td>' + UI.fmt(post.lik[k], 4) + '</td><td>' + UI.fmt(post.joint[k], 4) + '</td><td><b>' + post.R[k].toFixed(3) + '</b></td></tr>';
      });
      $('#b7-terms').innerHTML = h;
      var svg = $('#b7-rbar'); UI.clear(svg); var x0 = 10;
      post.R.forEach(function (r, k) { UI.el('rect', { x: x0, y: 12, width: 540 * r, height: 28, fill: UI.col(k) }, svg); if (r > 0.08) UI.el('text', { x: x0 + 6, y: 31, 'class': 'barlab' }, svg).textContent = M.SHOP_TYPES[k].name + ' ' + r.toFixed(2); x0 += 540 * r; });
      UI.el('text', { x: 10, y: 58, 'class': 'tick' }, svg).textContent = 'responsibilities r_k = p(z = k | x)';
      var k0 = M.argmax(post.R), tm0 = M.bernLik(basket, proto[k0]).terms;
      UI.html($('#b7-steps'),
        '<li>Likelihood under ' + M.SHOP_TYPES[k0].name + ': multiply one factor per item, ' + tx('\\mu') + ' for bought, ' + tx('1-\\mu') + ' for not: ' + tx(tm0.map(function (v) { return v.toFixed(2); }).join('\\times') + ' = ' + tn(post.lik[k0])) + '.</li>' +
        '<li>Numerators ' + tx('\\pi_k\\,p(x\\mid k)') + ': ' + tx(post.joint.map(function (j, k) { return f(p.pi[k], 2) + '\\times' + tn(post.lik[k]) + '=' + tn(j); }).join(',\\ ')) + '.</li>' +
        '<li>Denominator = mixture likelihood ' + tx('p(x)=\\sum_k\\pi_k p(x\\mid k) = ' + tn(post.px)) + ' (log: ' + tx(f(Math.log(post.px), 4)) + ').</li>' +
        '<li>Divide: ' + tx(post.R.map(function (r, k) { return 'r_{' + (k + 1) + '}=' + f(r, 3); }).join(',\\ ')) + '. The basket most likely came from <b style="color:' + UI.col(k0) + '">' + M.SHOP_TYPES[k0].name + '</b>.</li>');
      var a = +$('#b7-ia').value, b = +$('#b7-ib').value, c = M.bmmCov(p, a, b), emp = (function () { var ea = 0, eb = 0, eab = 0; data.X.forEach(function (x) { ea += x[a]; eb += x[b]; eab += x[a] * x[b]; }); var n = data.X.length; return eab / n - ea * eb / n / n; })();
      UI.html($('#b7-corr'), a === b ? 'Pick two different items.' : '<b>Live check</b> with the prototypes below: within each type ' + tx('\\operatorname{Cov}(x_a,x_b\\mid z)=0') + '. Mixed over types, ' +
        tx('\\operatorname{Cov}(x_a,x_b) = \\sum_k\\pi_k\\mu_{ka}\\mu_{kb} - \\big(\\sum_k\\pi_k\\mu_{ka}\\big)\\big(\\sum_k\\pi_k\\mu_{kb}\\big) = ' + f(c.eab, 3) + ' - ' + f(c.ea, 3) + '\\times' + f(c.eb, 3) + ' = ' + f(c.cov, 4)) +
        ' for ' + items[a] + ' and ' + items[b] + ' (in the 80 simulated customers: ' + f(emp, 4) + ').');
    }
    $('#b7-basket').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; basket[+b.dataset.d] ^= 1; drawBasket(); compute(); });
    $('#b7-protos').addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.dataset.pi !== undefined) piw[+t.dataset.pi] = +t.value;
      else { proto[+t.dataset.k][+t.dataset.d] = +t.value; $('#b7-v' + t.dataset.k + '-' + t.dataset.d).textContent = (+t.value).toFixed(2); }
      compute();
    });
    $('#b7-reset').onclick = function () { resetProto(); buildProtos(); compute(); };
    $('#b7-ia').onchange = compute; $('#b7-ib').onchange = compute;
    resetProto(); buildProtos(); drawBasket(); compute();

    /* ---------- worked example by hand ---------- */
    (function () {
      var x = [1, 1, 0], A = [0.9, 0.8, 0.1], Bm = [0.2, 0.3, 0.7], la = M.bernLik(x, A).lik, lb = M.bernLik(x, Bm).lik, ja = 0.4 * la, jb = 0.6 * lb;
      UI.html($('#b7-hand'),
        '<li>Type A: ' + tx('p(x\\mid A)=0.9\\cdot0.8\\cdot(1-0.1) = 0.9\\cdot0.8\\cdot0.9 = ' + f(la, 3)) + '.</li>' +
        '<li>Type B: ' + tx('p(x\\mid B)=0.2\\cdot0.3\\cdot(1-0.7) = 0.2\\cdot0.3\\cdot0.3 = ' + f(lb, 3)) + '.</li>' +
        '<li>Weight by the priors: ' + tx('0.4\\cdot' + f(la, 3) + ' = ' + f(ja, 4)) + ' and ' + tx('0.6\\cdot' + f(lb, 3) + ' = ' + f(jb, 4)) + '.</li>' +
        '<li>Mixture likelihood: ' + tx('p(x) = ' + f(ja, 4) + ' + ' + f(jb, 4) + ' = ' + f(ja + jb, 4)) + '.</li>' +
        '<li>Responsibilities: ' + tx('r_A = ' + f(ja, 4) + '/' + f(ja + jb, 4) + ' = ' + f(ja / (ja + jb), 3)) + ', ' + tx('r_B = ' + f(jb / (ja + jb), 3)) + '.</li>' +
        '<li><b>Meaning:</b> B is more common a priori (0.6), but the basket is ' + f(la / lb, 1) + ' times more likely under A, which outweighs the prior ratio ' + tx('0.6/0.4=1.5') + '.</li>');
    })();

    /* ---------- EM on the shoppers ---------- */
    var X = data.X, N = X.length, K, Pm, R = null, lls = [], phase, iter, eseed = 1;
    function initEM() {
      K = +$('#b7-K').value; var r = M.rng(eseed++);
      Pm = { pi: M.range(K).map(function () { return 1 / K; }), mu: M.range(K).map(function () { return M.range(D).map(function () { return 0.3 + 0.4 * r(); }); }) };
      R = null; lls = []; phase = 'E'; iter = 0; drawEM();
    }
    function stepEM() {
      if (phase === 'E') { var E = M.bmmE(X, Pm); R = E.R; lls.push(E.ll); phase = 'M'; }
      else { Pm = M.bmmM(X, R, $('#b7-pc').checked ? 2 : 1); phase = 'E'; iter++; }
      drawEM();
      var n = lls.length; return !(phase === 'M' && n > 2 && Math.abs(lls[n - 1] - lls[n - 2]) < 1e-7);
    }
    function drawEM() {
      var z = R ? R.map(M.argmax) : X.map(function () { return -1; }), conf = R ? R.map(function (r) { return Math.max.apply(null, r); }) : X.map(function () { return 1; });
      var order = M.range(N).sort(function (a, b) { return (z[a] - z[b]) || (conf[b] - conf[a]) || a - b; });
      var svg = $('#b7-data'); UI.clear(svg); var x0 = 88, cw = (600 - x0 - 4) / N, ch = 22;
      items.forEach(function (it, d) { UI.el('text', { x: x0 - 6, y: 30 + d * ch + 15, 'text-anchor': 'end', 'class': 'tick' }, svg).textContent = it; });
      order.forEach(function (n, i) {
        UI.el('rect', { x: x0 + i * cw, y: 6, width: cw - 0.5, height: 16, fill: z[n] < 0 ? '#cbd5e1' : UI.col(z[n]), opacity: 0.25 + 0.75 * conf[n] }, svg);
        X[n].forEach(function (v, d) { UI.el('rect', { x: x0 + i * cw, y: 30 + d * ch, width: cw - 0.5, height: ch - 3, fill: v ? '#14213d' : '#eef2f8' }, svg); });
      });
      UI.html($('#b7-pimg'), Pm.mu.map(function (m, k) {
        var best = M.argmin(M.SHOP_TYPES.map(function (t) { return M.sqd(t.mu, m); }));
        return '<figure><b style="color:' + UI.col(k) + '">cluster ' + (k + 1) + ' · π = ' + Pm.pi[k].toFixed(2) + '</b><div class="row">' + m.map(function (v, d) { return '<i title="' + items[d] + '" style="background:rgba(20,33,61,' + v.toFixed(3) + ');color:' + (v > 0.5 ? '#fff' : '#14213d') + '">' + v.toFixed(2) + '</i>'; }).join('') + '</div><span>closest true type: ' + M.SHOP_TYPES[best].name + '</span></figure>';
      }).join(''));
      var F = UI.frame($('#b7-ll'), { W: 360, H: 220, x: [0, Math.max(6, lls.length)], y: lls.length ? [Math.min.apply(null, lls) - 5, Math.max.apply(null, lls) + 5] : [-300, -200], m: { l: 46, r: 10, t: 10, b: 30 }, xlabel: 'E-step number', ylabel: 'log-likelihood ℓ' });
      if (lls.length) { UI.el('path', { d: BX.path(lls.map(function (l, i) { return [i + 1, l]; }), F), fill: 'none', stroke: 'var(--pc1)', 'stroke-width': 2 }, F.g); lls.forEach(function (l, i) { UI.el('circle', { cx: F.sx(i + 1), cy: F.sy(l), r: 3, fill: 'var(--pc1)' }, F.g); }); }
      var acc = R ? M.matchAccuracy(z, data.y, Math.max(K, 3)) : null;
      $('#b7-stats').innerHTML = UI.stat('iteration', iter) + UI.stat('ℓ', lls.length ? f(lls[lls.length - 1], 2) : '—', 'c1') + (acc !== null && K === 3 ? UI.stat('agreement with true types', Math.round(100 * acc) + '%', 'ok') : '') +
        (R && K === 3 ? '<p class="note" style="grid-column:1/-1">Even the true prototypes cannot reach 100%: some baskets (say, beer only) are plausible under two types, and the argmax picks one. Run to convergence; a lower final ℓ than another start means a local optimum.</p>' : '');
      $('#b7-phase').innerHTML = 'next: <b>' + (phase === 'E' ? 'E-step' : 'M-step') + '</b> ' + (phase === 'E' ? '(recompute responsibilities from the current prototypes)' : '(re-estimate π and prototypes from the responsibilities)');
    }
    UI.player($('#b7-play'), { interval: 500, step: stepEM, reset: function () { eseed--; initEM(); } });
    $('#b7-K').onchange = initEM; $('#b7-init').onclick = initEM;
    initEM();

    UI.miniQ($('#b7-q1'), { key: 'm7.lik', prompt: '<p>A type has prototype ' + tx('\\mu=(0.9,\\ 0.2,\\ 0.7)') + '. What is ' + tx('p(x\\mid\\mu)') + ' for ' + tx('x=(1,0,1)') + '?</p>', answer: 0.504, tol: 0.0005,
      hints: ['One factor per item: ' + tx('\\mu_d') + ' if bought, ' + tx('1-\\mu_d') + ' if not.', tx('0.9\\times(1-0.2)\\times0.7') + '.'],
      explain: '<p>' + tx('0.9\\cdot0.8\\cdot0.7 = 0.504') + '. Item 2 was not bought, so its factor is ' + tx('1-0.2=0.8') + '.</p>' });
    UI.miniQ($('#b7-q2'), { key: 'm7.indep', prompt: '<p>In a Bernoulli mixture, beer and chips are conditionally independent given the type. Which is true about the <i>marginal</i> (type unknown) relationship?</p>',
      options: ['They are independent too, because the model multiplies their probabilities.', 'They can be strongly correlated, because both depend on the hidden type.', 'They are always negatively correlated.', 'The model cannot say anything about it.'], correct: 1,
      hints: ['Look at the live covariance line in the &ldquo;why multiply&rdquo; card.', 'Write ' + tx('E[x_ax_b]=\\sum_k\\pi_k\\mu_{ka}\\mu_{kb}') + ' versus ' + tx('E[x_a]E[x_b]') + '.'],
      explain: '<p>' + tx('\\operatorname{Cov}(x_a,x_b)=\\sum_k\\pi_k\\mu_{ka}\\mu_{kb}-(\\sum_k\\pi_k\\mu_{ka})(\\sum_k\\pi_k\\mu_{kb})') + ', which is positive when the same types like both items. Mixing conditionally independent components is how the model captures dependence without a covariance matrix.</p>' });
    UI.miniQ($('#b7-q3'), { key: 'm7.mstep', prompt: '<p>Four customers have responsibilities ' + tx('r_{n1} = (1,\\ 0.5,\\ 0.5,\\ 0)') + ' for cluster 1 and bought kale ' + tx('x_{n,\\text{kale}}=(1,\\ 1,\\ 0,\\ 1)') + '. What is the M-step ' + tx('\\mu_{1,\\text{kale}}') + ' (maximum likelihood)?</p>', answer: 0.75, tol: 0.001,
      hints: [tx('N_1=\\sum_n r_{n1}') + '.', tx('\\mu_{1,\\text{kale}} = \\sum_n r_{n1}x_{n,\\text{kale}}/N_1') + '.'],
      explain: '<p>' + tx('N_1 = 1+0.5+0.5+0 = 2') + '. ' + tx('\\sum_n r_{n1}x_n = 1\\cdot1+0.5\\cdot1+0.5\\cdot0+0\\cdot1 = 1.5') + '. So ' + tx('\\mu_{1,\\text{kale}} = 1.5/2 = 0.75') + ': the responsibility-weighted share of kale buyers. Same formula as the GMM mean.</p>' });
  });
})();
