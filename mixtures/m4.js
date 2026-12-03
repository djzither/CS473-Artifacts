/* ============================================================================
   Module 4: K-means as a special case of EM (Murphy §21.4.1.1).
   Also defines window.BX, small plotting helpers shared by modules 4-7.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, tx = UI.tx, td = UI.td, $ = UI.$;

  /* ---------- shared helpers for modules 4-7 ---------- */
  var BX = window.BX = {};
  BX.bounds = function (X, pad) {
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pad = pad === undefined ? 0.6 : pad;
    X.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: [x0 - pad, x1 + pad], y: [y0 - pad, y1 + pad] };
  };
  /* colour each pixel by the cluster fn(x, y) returns (a faint tint) */
  BX.regions = function (F, fn, alpha) {
    var cw = 110, ch = Math.max(2, Math.round(cw * F.ph / F.pw)), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(cw, ch), a = Math.round(255 * (alpha || 0.13));
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var x = F.x0 + (i + 0.5) / cw * (F.x1 - F.x0), y = F.y1 - (j + 0.5) / ch * (F.y1 - F.y0), c = UI.rgb(UI.col(fn(x, y))), q = 4 * (j * cw + i);
      img.data[q] = c[0]; img.data[q + 1] = c[1]; img.data[q + 2] = c[2]; img.data[q + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
    UI.el('image', { x: F.m.l, y: F.m.t, width: F.pw, height: F.ph, href: cv.toDataURL(), preserveAspectRatio: 'none' }, F.g);
  };
  BX.path = function (pts, F) { return 'M' + pts.map(function (p) { return F.sx(p[0]).toFixed(1) + ' ' + F.sy(p[1]).toFixed(1); }).join('L'); };
  BX.ellipse = function (F, mu, S, k, color, dash, width) {
    UI.el('path', { d: BX.path(M.ellipse(mu, S, k, 72), F) + 'Z', fill: 'none', stroke: color, 'stroke-width': width || 2, 'stroke-dasharray': dash || null, opacity: 0.9 }, F.g);
  };
  BX.mean = function (F, mu, k, label) {
    var x = F.sx(mu[0]), y = F.sy(mu[1]), r = 8;
    UI.el('path', { d: 'M' + x + ' ' + (y - r) + 'L' + (x + r) + ' ' + y + 'L' + x + ' ' + (y + r) + 'L' + (x - r) + ' ' + y + 'Z', fill: UI.col(k), stroke: '#fff', 'stroke-width': 2 }, F.top);
    if (label) UI.el('text', { x: x + 10, y: y - 8, 'class': 'plab' }, F.top).textContent = label;
  };
  BX.pts = function (F, X, colorOf, r) {
    X.forEach(function (p, n) { UI.el('circle', { cx: F.sx(p[0]), cy: F.sy(p[1]), r: r || 3.6, fill: colorOf(n), 'class': 'pt' }, F.g); });
  };
  BX.f = function (x, d) { return UI.fx(x, d === undefined ? 3 : d); };

  UI.module('m4', function () {
    var sec = document.getElementById('m4');
    UI.html(sec, '' +
      '<div class="mhead"><p class="kicker">Module 4 &middot; &sect;21.4.1.1 &middot; K-means is a special case of EM</p>' +
      '<h2>K-means is EM wearing three blindfolds</h2>' +
      '<p class="lede-s">You have met two clustering algorithms that both alternate between &ldquo;assign points&rdquo; and &ldquo;move the centers&rdquo;. That is not a coincidence. ' +
      'K-means is exactly EM for a Gaussian mixture after you forbid three things: shaped clusters, unequal cluster sizes, and partial membership. Turn the restrictions on one at a time below and watch EM turn into K-means.</p>' +
      '<p class="path"><span>problem</span><span>why it matters</span><span>intuition</span><span>demo</span><span>derivation</span><span>worked example</span><span>meaning</span><span>check</span></p></div>' +

      '<div class="grid2">' +
      '<div class="card"><h3>' + UI.stage('problem') + 'Two algorithms that look like twins</h3>' +
      '<p>K-means: assign each point to its nearest center, then move each center to the mean of its points. EM for a GMM: compute each point&rsquo;s responsibilities, then re-estimate ' +
      tx('\\pi_k, \\mu_k, \\Sigma_k') + ' as weighted averages. Same two-beat rhythm. <b>Is K-means just a special case?</b> If yes, everything we know about EM (it never decreases its objective, it converges to a local optimum, it depends on initialization) transfers to K-means for free.</p></div>' +
      '<div class="card"><h3>' + UI.stage('fail') + 'What K-means cannot express</h3>' +
      '<ul class="plain"><li><b>No shape:</b> distance is plain Euclidean, so every cluster is implicitly a circle of the same size.</li>' +
      '<li><b>No size:</b> a cluster with 10 points and one with 1000 points get the same vote at the border.</li>' +
      '<li><b>No doubt:</b> a point halfway between two centers is assigned 100% to one of them.</li></ul>' +
      '<p class="note">Each bullet is one restriction. Removing it gives back one piece of the GMM.</p></div></div>' +

      '<div class="callout">' + UI.stage('intuition') + '<b>The picture to keep in your head.</b> A GMM cluster is an ellipse with a size (' + tx('\\pi_k') + ') and a shape (' + tx('\\Sigma_k') + '), and points belong to it partially. ' +
      'Force every ellipse to be the same circle (' + tx('\\Sigma_k=\\sigma^2 I') + '), force every size to be equal (' + tx('\\pi_k = 1/K') + '), and force every point to pick one cluster (hard assignment). ' +
      'What is left is &ldquo;closest center wins&rdquo;. That is K-means.</div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Same data, same starting means, two algorithms</h3>' +
      '<div class="btn-row sm"><label class="mini">data <select id="b4-data"></select></label><button class="btn" id="b4-init">New starting means</button></div></div>' +
      '<div class="b-toggles">' +
      '<label class="chk"><input type="checkbox" id="b4-id" checked> Identity-type covariance ' + tx('\\Sigma_k=\\sigma^2 I') + ' (fixed)</label>' +
      '<label class="chk"><input type="checkbox" id="b4-pi" checked> Equal mixture weights ' + tx('\\pi_k = 1/K') + '</label>' +
      '<label class="chk"><input type="checkbox" id="b4-hard" checked> Hard assignments ' + tx('r_{nk}\\in\\{0,1\\}') + '</label>' +
      '<div class="ctl b-sig">' + UI.slider('b4-sig', tx('\\sigma'), 0.05, 2, 0.05, 0.7) + '</div></div>' +
      '<div class="btn-row"><div id="b4-play"></div><span class="stepc" id="b4-step"></span></div>' +
      '<div class="twopanel b-two"><figure><svg id="b4-km" class="plot" viewBox="0 0 460 380"></svg><figcaption>K-means (Lloyd&rsquo;s algorithm)</figcaption></figure>' +
      '<figure><svg id="b4-em" class="plot" viewBox="0 0 460 380"></svg><figcaption>EM for a GMM with the restrictions you picked</figcaption></figure></div>' +
      '<p class="note">Shading = the region each cluster would win. Point color = responsibility-weighted blend of cluster colors (pure color = hard). Diamonds = means; ellipses on the right = 2-standard-deviation contours of each ' + tx('\\Sigma_k') + '.</p>' +
      '<div class="stats" id="b4-stats"></div><div class="callout" id="b4-verdict"></div>' +
      '<div class="tablewrap"><table class="data b-left b-rtab" id="b4-rtab"></table></div></div>' +

      '<div class="card"><h3>' + UI.stage('eq') + 'The derivation, with every algebraic step</h3>' +
      '<ol class="steps">' +
      '<li><h4>Write the restricted model</h4><p>Latent cluster ' + tx('z_n\\in\\{1,\\dots,K\\}') + ', equal prior, one shared spherical covariance:</p>' +
      td('p(z_n = k) = \\pi_k = \\tfrac1K, \\qquad p(x_n \\mid z_n = k) = \\mathcal N(x_n \\mid \\mu_k, \\sigma^2 I)') + '</li>' +
      '<li><h4>Expand the Gaussian</h4><p>The general density in ' + tx('D') + ' dimensions is ' + tx('\\mathcal N(x\\mid\\mu,\\Sigma)=(2\\pi)^{-D/2}|\\Sigma|^{-1/2}\\exp\\!\\big(-\\tfrac12(x-\\mu)^\\top\\Sigma^{-1}(x-\\mu)\\big)') + '. With ' + tx('\\Sigma=\\sigma^2 I') + ':</p>' +
      td('|\\sigma^2 I| = (\\sigma^2)^D,\\qquad (\\sigma^2 I)^{-1} = \\sigma^{-2} I,\\qquad (x-\\mu)^\\top \\sigma^{-2} I\\,(x-\\mu) = \\frac{\\lVert x-\\mu\\rVert^2}{\\sigma^2}') +
      td('\\Rightarrow\\; \\mathcal N(x\\mid\\mu_k,\\sigma^2 I) = (2\\pi)^{-D/2}(\\sigma^2)^{-D/2}\\exp\\!\\Big(-\\frac{\\lVert x-\\mu_k\\rVert^2}{2\\sigma^2}\\Big) = (2\\pi\\sigma^2)^{-D/2}\\exp\\!\\Big(-\\frac{\\lVert x-\\mu_k\\rVert^2}{2\\sigma^2}\\Big)') + '</li>' +
      '<li><h4>Take the log of the joint</h4>' +
      td('\\log p(x_n, z_n = k) = \\log \\pi_k + \\log \\mathcal N(x_n\\mid\\mu_k,\\sigma^2 I) = \\underbrace{-\\log K - \\tfrac D2\\log(2\\pi\\sigma^2)}_{\\text{same for every }k} \\;-\\; \\frac{\\lVert x_n-\\mu_k\\rVert^2}{2\\sigma^2}') + '</li>' +
      '<li><h4>Hard assignment = nearest center</h4><p>Adding the same constant to every candidate does not change which one is largest, and multiplying by the positive number ' + tx('2\\sigma^2') + ' does not either. A minus sign turns max into min:</p>' +
      td('\\hat z_n = \\arg\\max_k \\log p(x_n, z_n = k) = \\arg\\max_k \\Big(-\\frac{\\lVert x_n-\\mu_k\\rVert^2}{2\\sigma^2}\\Big) = \\arg\\min_k \\lVert x_n-\\mu_k\\rVert^2') +
      '<p>That is the K-means assignment step. Notice where each restriction was used: equal ' + tx('\\pi_k') + ' made ' + tx('\\log\\pi_k') + ' a constant, and the shared ' + tx('\\sigma^2 I') + ' made the determinant term a constant and the quadratic form a plain squared distance.</p></li>' +
      '<li><h4>Soft assignment and the limit ' + tx('\\sigma\\to0') + '</h4><p>Without the hard restriction, the E-step gives</p>' +
      td('r_{nk} = \\frac{\\frac1K(2\\pi\\sigma^2)^{-D/2} e^{-d_{nk}/(2\\sigma^2)}}{\\sum_j \\frac1K(2\\pi\\sigma^2)^{-D/2} e^{-d_{nj}/(2\\sigma^2)}} = \\frac{e^{-d_{nk}/(2\\sigma^2)}}{\\sum_j e^{-d_{nj}/(2\\sigma^2)}},\\qquad d_{nk} = \\lVert x_n-\\mu_k\\rVert^2') +
      '<p>The constants cancel between numerator and denominator. Now divide top and bottom by ' + tx('e^{-d_{\\min}/(2\\sigma^2)}') + ' where ' + tx('d_{\\min}=\\min_j d_{nj}') + ':</p>' +
      td('r_{nk} = \\frac{e^{-(d_{nk}-d_{\\min})/(2\\sigma^2)}}{\\sum_j e^{-(d_{nj}-d_{\\min})/(2\\sigma^2)}}') +
      '<p>Every exponent is ' + tx('\\le 0') + '. For the nearest center it is exactly 0, so that term is ' + tx('e^0=1') + '. For any farther center ' + tx('d_{nj}-d_{\\min}>0') + ', so as ' + tx('\\sigma\\to0') + ' the exponent goes to ' + tx('-\\infty') + ' and the term goes to 0. ' +
      'The responsibilities become ' + tx('1') + ' for the nearest center and ' + tx('0') + ' for the rest: soft EM becomes hard EM. (Murphy gets K-means from this limit; the hard toggle above is the same thing reached directly.)</p></li>' +
      '<li><h4>M-step: the weighted mean becomes the centroid</h4>' +
      td('\\mu_k = \\frac{\\sum_n r_{nk}\\,x_n}{\\sum_n r_{nk}} \\;\\xrightarrow{\\;r_{nk}\\in\\{0,1\\}\\;}\\; \\frac{1}{N_k}\\sum_{n:\\,\\hat z_n = k} x_n') +
      '<p>With ' + tx('\\pi_k') + ' and ' + tx('\\Sigma_k') + ' frozen, the means are the only parameters left to update, and their update is the K-means update.</p></li>' +
      '<li><h4>The objectives match too</h4><p>Plug the hard assignments into the complete-data log-likelihood:</p>' +
      td('\\sum_n \\log p(x_n, \\hat z_n) = -\\frac{1}{2\\sigma^2}\\underbrace{\\sum_n \\lVert x_n-\\mu_{\\hat z_n}\\rVert^2}_{J\\ \\text{(K-means distortion)}} \\;-\\; N\\tfrac D2\\log(2\\pi\\sigma^2) - N\\log K') +
      '<p>Maximizing the left side is minimizing ' + tx('J') + '. The demo checks this identity with your data: see &ldquo;objective check&rdquo; in the stats.</p></li></ol></div>' +

      '<div class="grid-pr"><div class="card"><h3>' + UI.stage('example') + 'One point, two centers, by hand</h3>' +
      '<p>Take ' + tx('x=(1,1)') + ', ' + tx('\\mu_1=(0,0)') + ', ' + tx('\\mu_2=(3,2)') + ', equal weights and ' + tx('\\Sigma_k=\\sigma^2 I') + '. Move ' + tx('\\sigma') + ' and every line recomputes.</p>' +
      '<div class="ctl">' + UI.slider('b4-ex', tx('\\sigma'), 0.1, 3, 0.05, 1) + '</div><ol class="calc-steps" id="b4-exsteps"></ol>' +
      '<svg id="b4-exbar" class="b-bar" viewBox="0 0 460 70"></svg></div>' +
      '<div class="col"><div class="card"><h3>' + UI.stage('meaning') + 'What this buys you</h3>' +
      '<ul class="plain"><li><b>K-means inherits EM&rsquo;s guarantees:</b> each step cannot increase ' + tx('J') + ', so it converges, but only to a local optimum. Try &ldquo;New starting means&rdquo;.</li>' +
      '<li><b>K-means inherits the GMM&rsquo;s failures with the restrictions on:</b> it can only carve the plane with straight perpendicular bisectors. Pick &ldquo;Elliptical clusters&rdquo; and turn the covariance restriction off to see EM bend the borders.</li>' +
      '<li><b>Each restriction is a dial.</b> Equal weights move the border to the exact midpoint; unequal weights push it toward the smaller cluster. Shared circles make borders straight; free covariances make them curved (quadratic).</li></ul></div>' +
      '<div id="b4-q1"></div></div></div>' +
      '<div class="grid2"><div id="b4-q2"></div><div id="b4-q3"></div></div>');

    /* ---------- demo ---------- */
    var sets = M.DATASETS.filter(function (d) { return ['spherical', 'elliptical', 'variances', 'overlap'].indexOf(d.id) >= 0; });
    $('#b4-data').innerHTML = sets.map(function (d) { return '<option value="' + d.id + '">' + d.name + '</option>'; }).join('');
    var D, B, mu0, km, em, t = 0, seed = 3;
    function data() { D = M.makeData($('#b4-data').value, 7, 0.5); B = BX.bounds(D.X); newInit(); }
    function newInit() { mu0 = M.kmeanspp(D.X, D.K, M.rng(seed++)); run(); t = 0; draw(); }
    function opts() { return { identity: $('#b4-id').checked, equalPi: $('#b4-pi').checked, hard: $('#b4-hard').checked, sigma: +$('#b4-sig').value }; }
    function run() { km = M.kmRun(D.X, mu0); em = M.emRun(D.X, mu0, opts()); }
    function last() { return Math.max(km.length, em.length) - 1; }

    function draw() {
      var o = opts(), a = km[Math.min(t, km.length - 1)], b = em[Math.min(t, em.length - 1)];
      $('#b4-sig-v').textContent = o.sigma.toFixed(2);
      var F = UI.frame($('#b4-km'), { W: 460, H: 380, x: B.x, y: B.y, equal: true, m: { l: 34, r: 10, t: 10, b: 28 } });
      BX.regions(F, function (x, y) { return M.kmAssign([[x, y]], a.mu)[0]; });
      BX.pts(F, D.X, function (n) { return UI.col(a.z[n]); });
      a.mu.forEach(function (m, k) { BX.mean(F, m, k); });
      var G = UI.frame($('#b4-em'), { W: 460, H: 380, x: B.x, y: B.y, equal: true, m: { l: 34, r: 10, t: 10, b: 28 } });
      var P = b.P;
      BX.regions(G, function (x, y) { return M.argmax(M.gmmLogJoint([[x, y]], P)[0]); });
      BX.pts(G, D.X, function (n) { return UI.blend(b.R[n]); });
      P.mu.forEach(function (m, k) { BX.ellipse(G, m, P.S[k], 2, UI.col(k), '5 4'); BX.mean(G, m, k); });

      var done = t >= last();
      $('#b4-step').innerHTML = 'iteration <b>' + t + '</b> of ' + last() + (done ? ' &middot; <span class="okline">both converged</span>' : '');
      var md = 0; a.mu.forEach(function (m, k) { md = Math.max(md, Math.abs(m[0] - P.mu[k][0]), Math.abs(m[1] - P.mu[k][1])); });
      var ag = M.agreement(a.z, b.z), N = D.X.length;
      var objKM = -a.J / (2 * o.sigma * o.sigma) - N * Math.log(2 * Math.PI * o.sigma * o.sigma) - N * Math.log(D.K), objH = M.hardObjective(D.X, a.z, a.mu, o.sigma);
      $('#b4-stats').innerHTML = UI.stat('K-means distortion J', BX.f(a.J, 2), 'c1') + UI.stat('EM log-likelihood ℓ', BX.f(b.ll, 2), 'c2') +
        UI.stat('same cluster index', Math.round(100 * ag) + '%', ag === 1 ? 'ok' : '') + UI.stat('max |μ<sub>EM</sub> − μ<sub>KM</sub>|', md < 5e-13 ? '0' : BX.f(md, 4), md < 1e-9 ? 'ok' : '') +
        UI.stat('objective check', Math.abs(objKM - objH) < 1e-8 ? '✓ = −J/2σ² + c' : '✗', 'ok');
      var all = o.identity && o.equalPi && o.hard, fa = km[km.length - 1], fb = em[em.length - 1], fag = M.agreement(fa.z, fb.z), fmd = 0;
      fa.mu.forEach(function (m, k) { fmd = Math.max(fmd, Math.abs(m[0] - fb.P.mu[k][0]), Math.abs(m[1] - fb.P.mu[k][1])); });
      var v = $('#b4-verdict');
      v.className = 'callout ' + (all ? 'good' : 'warn');
      if (all) v.innerHTML = '<b>All three restrictions on: EM is K-means.</b> At convergence ' + Math.round(100 * fag) + '% of points have the same cluster and the means differ by ' + (fmd < 5e-13 ? 'exactly 0' : BX.f(fmd, 6)) +
        '. Step through: at every iteration the two pictures are identical. Move ' + tx('\\sigma') + ': nothing changes, because with hard assignments and a shared ' + tx('\\sigma') + ' only distance comparisons matter.';
      else {
        var w = [];
        if (!o.identity) w.push('each cluster learns its own covariance ' + tx('\\Sigma_k') + ' (ellipses, curved borders)');
        if (!o.equalPi) w.push('cluster sizes ' + tx('\\pi_k') + ' are learned (borders shift toward the smaller cluster)');
        if (!o.hard) w.push('points are shared between clusters (blended colors)' + (o.identity ? '; shrink ' + tx('\\sigma') + ' toward 0 to watch the blends harden' : ''));
        v.innerHTML = '<b>EM has freedom K-means lacks:</b> ' + w.join('; ') + '. Final agreement with K-means: ' + Math.round(100 * fag) + '% of points, max mean difference ' + BX.f(fmd, 3) + '.';
      }
      UI.renderTex(v);
      var rows = [['Covariance', o.identity ? tx('\\sigma^2 I') + ', fixed' : 'full ' + tx('\\Sigma_k') + ', re-estimated', 'distance is Euclidean / Mahalanobis'],
        ['Weights', o.equalPi ? tx('1/K') + ', fixed' : tx('N_k/N') + ', re-estimated', 'border at midpoint / shifted by ' + tx('\\log\\pi_k')],
        ['Assignments', o.hard ? 'one-hot argmax' : 'soft ' + tx('r_{nk}\\in[0,1]'), 'every point counts fully once / fractionally everywhere']];
      UI.html($('#b4-rtab'), '<tr><th>piece</th><th>EM right now</th><th>effect</th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join(''));
    }
    var player = UI.player($('#b4-play'), { interval: 600, step: function () { if (t >= last()) return false; t++; draw(); return t < last(); }, reset: function () { t = 0; draw(); } });
    $('#b4-data').onchange = function () { player.stop(); data(); };
    $('#b4-init').onclick = function () { player.stop(); newInit(); };
    ['#b4-id', '#b4-pi', '#b4-hard'].forEach(function (s) { $(s).onchange = function () { run(); t = Math.min(t, last()); draw(); }; });
    $('#b4-sig').oninput = function () { run(); t = Math.min(t, last()); draw(); };
    data();

    /* ---------- worked example ---------- */
    function ex() {
      var s = +$('#b4-ex').value, x = [1, 1], mu = [[0, 0], [3, 2]], d1 = M.sqd(x, mu[0]), d2 = M.sqd(x, mu[1]), s2 = s * s;
      var e1 = -d1 / (2 * s2), e2 = -d2 / (2 * s2), a1 = Math.exp(e1), a2 = Math.exp(e2), r = M.softAssign(x, mu, s);
      $('#b4-ex-v').textContent = s.toFixed(2);
      UI.html($('#b4-exsteps'),
        '<li>Squared distances: ' + tx('d_1 = (1-0)^2+(1-0)^2 = ' + d1) + ', ' + tx('d_2 = (1-3)^2+(1-2)^2 = 4+1 = ' + d2) + '.</li>' +
        '<li>Exponents ' + tx('-d_k/(2\\sigma^2)') + ' with ' + tx('2\\sigma^2 = ' + BX.f(2 * s2, 4)) + ': ' + tx('-' + d1 + '/' + BX.f(2 * s2, 4) + ' = ' + BX.f(e1, 4)) + ' and ' + tx('-' + d2 + '/' + BX.f(2 * s2, 4) + ' = ' + BX.f(e2, 4)) + '.</li>' +
        '<li>Numerators (the shared constants ' + tx('\\tfrac1K(2\\pi\\sigma^2)^{-1}') + ' cancel): ' + tx('e^{' + BX.f(e1, 4) + '} = ' + UI.fmt(a1, 5)) + ', ' + tx('e^{' + BX.f(e2, 4) + '} = ' + UI.fmt(a2, 5)) + '.</li>' +
        '<li>Denominator: ' + tx(UI.fmt(a1, 5) + ' + ' + UI.fmt(a2, 5) + ' = ' + UI.fmt(a1 + a2, 5)) + '.</li>' +
        '<li>Responsibilities: ' + tx('r_1 = ' + BX.f(r[0], 4)) + ', ' + tx('r_2 = ' + BX.f(r[1], 4)) + '. Equivalently ' + tx('r_1 = 1/(1+e^{-(d_2-d_1)/(2\\sigma^2)}) = 1/(1+e^{-' + BX.f((d2 - d1) / (2 * s2), 4) + '})') + '.</li>' +
        '<li><b>Meaning:</b> ' + (r[0] > 0.999 ? 'at this small ' + tx('\\sigma') + ' the point belongs to cluster 1 essentially completely: this is K-means.' : r[0] < 0.7 ? 'at this large ' + tx('\\sigma') + ' the clusters are so wide that the point is genuinely shared.' : 'cluster 1 is closer, so it gets most, but not all, of the point.') + '</li>');
      var svg = $('#b4-exbar'); UI.clear(svg);
      UI.el('rect', { x: 10, y: 18, width: 440 * r[0], height: 26, fill: UI.col(0) }, svg);
      UI.el('rect', { x: 10 + 440 * r[0], y: 18, width: 440 * r[1], height: 26, fill: UI.col(1) }, svg);
      UI.el('text', { x: 14, y: 12, 'class': 'tick' }, svg).textContent = 'r₁ = ' + r[0].toFixed(3);
      UI.el('text', { x: 446, y: 62, 'class': 'tick', 'text-anchor': 'end' }, svg).textContent = 'r₂ = ' + r[1].toFixed(3);
    }
    $('#b4-ex').oninput = ex; ex();

    /* ---------- checks ---------- */
    UI.miniQ($('#b4-q1'), { key: 'm4.restrictions', prompt: '<p>You keep ' + tx('\\Sigma_k=\\sigma^2I') + ' and hard assignments but let ' + tx('\\pi_k') + ' be learned. Compared with K-means, where does the border between a big cluster and a small cluster go?</p>',
      options: ['Exactly at the perpendicular bisector, as in K-means.', 'Still a straight line, but shifted toward the smaller cluster.', 'A curved (quadratic) border.', 'There is no border; every point is shared.'], correct: 1,
      hints: ['Write the log joint for two clusters and set them equal: the border is where ' + tx('\\log\\pi_1 - d_1/(2\\sigma^2) = \\log\\pi_2 - d_2/(2\\sigma^2)') + '.', 'Expand ' + tx('d_k=\\lVert x-\\mu_k\\rVert^2') + ': the ' + tx('\\lVert x\\rVert^2') + ' terms cancel. What kind of equation in ' + tx('x') + ' is left?'],
      explain: '<p>The border solves ' + tx('\\lVert x-\\mu_2\\rVert^2 - \\lVert x-\\mu_1\\rVert^2 = 2\\sigma^2\\log(\\pi_2/\\pi_1)') + '. The quadratic terms cancel, leaving ' + tx('2x^\\top(\\mu_1-\\mu_2) + \\lVert\\mu_2\\rVert^2-\\lVert\\mu_1\\rVert^2 = 2\\sigma^2\\log(\\pi_2/\\pi_1)') + ': a straight line parallel to the bisector. If ' + tx('\\pi_1>\\pi_2') + ' the right side is negative and the line moves toward ' + tx('\\mu_2') + ', so the big cluster claims more territory. Curved borders need unequal covariances.</p>' });
    UI.miniQ($('#b4-q2'), { key: 'm4.numeric', prompt: '<p>Using the example above (' + tx('x=(1,1),\\ \\mu_1=(0,0),\\ \\mu_2=(3,2)') + ', equal weights), compute the soft responsibility ' + tx('r_1') + ' when ' + tx('\\sigma = 1') + '. Give 3 decimals.</p>',
      answer: M.softAssign([1, 1], [[0, 0], [3, 2]], 1)[0], tol: 0.002,
      hints: ['The constants cancel, so ' + tx('r_1 = e^{-d_1/2}/(e^{-d_1/2}+e^{-d_2/2})') + ' with ' + tx('d_1=2,\\ d_2=5') + '.', 'Divide through by ' + tx('e^{-1}') + ': ' + tx('r_1 = 1/(1+e^{-1.5})') + '.'],
      explain: '<p>' + tx('r_1 = \\dfrac{e^{-1}}{e^{-1}+e^{-2.5}} = \\dfrac{1}{1+e^{-1.5}} = \\dfrac{1}{1+0.2231} = ' + BX.f(M.softAssign([1, 1], [[0, 0], [3, 2]], 1)[0], 4)) + '. Set the slider to 1 to confirm.</p>' });
    UI.miniQ($('#b4-q3'), { key: 'm4.limit', prompt: '<p>In the soft E-step with ' + tx('\\Sigma_k=\\sigma^2 I') + ' and equal weights, what happens to ' + tx('r_{nk}') + ' as ' + tx('\\sigma\\to\\infty') + '?</p>',
      options: ['It becomes one-hot, like K-means.', 'It tends to ' + tx('1/K') + ' for every cluster.', 'It tends to 0 for every cluster.', 'It is unchanged, because ' + tx('\\sigma') + ' cancels.'], correct: 1,
      hints: ['Look at ' + tx('r_{nk}\\propto e^{-d_{nk}/(2\\sigma^2)}') + '. What does every exponent tend to?', 'Every term tends to ' + tx('e^0=1') + '. Normalize.'],
      explain: '<p>Each exponent ' + tx('-d_{nk}/(2\\sigma^2)\\to0') + ', so every numerator tends to 1 and ' + tx('r_{nk}\\to 1/K') + '. Huge clusters overlap completely and nobody can tell them apart. Only the ' + tx('\\sigma\\to0') + ' limit gives K-means. The answer ' + tx('\\sigma') + ' &ldquo;cancels&rdquo; is true for the <i>hard</i> argmax, not for the soft responsibilities.</p>' });
  });
})();
