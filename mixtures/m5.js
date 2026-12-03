/* ============================================================================
   Module 5: covariance matrices (Murphy §21.4.1; background §3.2).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, tx = UI.tx, td = UI.td, $ = UI.$, $$ = UI.$$;

  UI.module('m5', function () {
    var BX = window.BX, f = BX.f, sec = document.getElementById('m5');
    UI.html(sec, '' +
      '<div class="mhead"><p class="kicker">Module 5 &middot; &sect;21.4.1 &middot; Covariance matrices</p>' +
      '<h2>Four numbers that give a cluster its shape</h2>' +
      '<p class="lede-s">In a GMM each cluster carries a covariance matrix ' + tx('\\Sigma_k') + '. In two dimensions it is a symmetric ' + tx('2\\times2') + ' matrix, so three free numbers decide how wide the cluster is, how tall, and how tilted. ' +
      'This module makes those three numbers physical, then compares the four covariance families used in practice.</p>' +
      '<p class="path"><span>problem</span><span>why variances fail</span><span>intuition</span><span>demo</span><span>equation</span><span>variables</span><span>worked example</span><span>meaning</span><span>check</span></p></div>' +

      '<div class="grid2"><div class="card"><h3>' + UI.stage('problem') + 'Describe a tilted cloud</h3><p>Height and weight of adults: tall people tend to be heavier, so the cloud is a tilted ellipse. ' +
      'To write down a Gaussian for it we need its spread in every direction, not just along the axes.</p></div>' +
      '<div class="card"><h3>' + UI.stage('fail') + 'Two variances are not enough</h3><p>Knowing ' + tx('\\operatorname{Var}(x_1)') + ' and ' + tx('\\operatorname{Var}(x_2)') + ' gives an axis-aligned ellipse. It cannot say &ldquo;when ' + tx('x_1') + ' is high, ' + tx('x_2') + ' tends to be high too&rdquo;. ' +
      'That missing number is the covariance ' + tx('\\operatorname{Cov}(x_1,x_2)') + ', and K-means throws away even the two variances (it uses circles).</p></div></div>' +
      '<div class="callout">' + UI.stage('intuition') + '<b>A covariance matrix is a recipe for squashing and turning a circle.</b> Start with round noise ' + tx('z\\sim\\mathcal N(0,I)') + '. Stretch it by ' + tx('\\sqrt{\\lambda_1}') + ' along one axis and ' + tx('\\sqrt{\\lambda_2}') + ' along the other, then rotate. ' +
      'The eigenvalues are the stretches, the eigenvectors are the directions after rotating. The entries of ' + tx('\\Sigma') + ' are just a different way of writing the same three numbers.</div>' +

      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Drive a 2-D Gaussian</h3>' +
      '<div class="seg b-modes" id="b5-mode"><button data-v="sr" aria-pressed="true">σ₁, σ₂, ρ</button><button data-v="ent">matrix entries</button><button data-v="eig">eigenvalues + angle</button></div></div>' +
      '<div class="grid-pr"><div><svg id="b5-plot" class="plot" viewBox="0 0 520 470"></svg>' +
      '<p class="note">Heat = density. Ellipses = Mahalanobis distance 1, 2, 3. Blue and orange arrows = eigenvectors scaled by ' + tx('\\sqrt{\\lambda}') + ' (one standard deviation along each axis). Gray line = the probe direction ' + tx('v') + '.</p></div>' +
      '<div class="col"><div class="ctrls">' +
      '<div data-g="sr">' + UI.slider('b5-s1', tx('\\sigma_1'), 0.2, 2.5, 0.01, 1.4) + UI.slider('b5-s2', tx('\\sigma_2'), 0.2, 2.5, 0.01, 0.8) + UI.slider('b5-rho', tx('\\rho'), -0.98, 0.98, 0.01, 0.6) + '</div>' +
      '<div data-g="ent" hidden>' + UI.slider('b5-a', tx('\\Sigma_{11}'), 0.05, 6, 0.01, 1.96) + UI.slider('b5-c', tx('\\Sigma_{22}'), 0.05, 6, 0.01, 0.64) + UI.slider('b5-b', tx('\\Sigma_{12}=\\Sigma_{21}'), -3, 3, 0.01, 0.67) +
      '<p class="note" id="b5-range"></p></div>' +
      '<div data-g="eig" hidden>' + UI.slider('b5-l1', tx('\\lambda_1'), 0.05, 6, 0.01, 2.2) + UI.slider('b5-l2', tx('\\lambda_2'), 0.05, 6, 0.01, 0.4) + UI.slider('b5-th', tx('\\theta') + ' (deg)', -90, 90, 1, 30) + '</div>' +
      UI.slider('b5-phi', 'probe direction ' + tx('v') + ' angle (deg)', 0, 180, 1, 0) + '</div>' +
      '<div id="b5-read"></div><div class="b-checks" id="b5-valid"></div>' +
      '<div class="btn-row sm"><button class="btn" id="b5-bad">What would an invalid Σ mean?</button></div><div id="b5-badout"></div></div></div></div>' +

      '<div class="card"><h3>' + UI.stage('eq') + 'The equation and every entry</h3>' +
      td('\\mathcal N(x\\mid\\mu,\\Sigma) = \\frac{1}{2\\pi\\,|\\Sigma|^{1/2}}\\exp\\!\\Big(-\\tfrac12 (x-\\mu)^\\top\\Sigma^{-1}(x-\\mu)\\Big),\\qquad \\Sigma = \\begin{bmatrix}\\Sigma_{11} & \\Sigma_{12}\\\\ \\Sigma_{21} & \\Sigma_{22}\\end{bmatrix} = \\begin{bmatrix}\\sigma_1^2 & \\rho\\sigma_1\\sigma_2\\\\ \\rho\\sigma_1\\sigma_2 & \\sigma_2^2\\end{bmatrix}') +
      '<div class="grid2"><div class="vars">' +
      '<span>' + tx('\\Sigma_{11}=\\mathbb E[(x_1-\\mu_1)^2]') + '</span><span><b>Diagonal = variance.</b> The average squared distance from the mean in the ' + tx('x_1') + ' direction. Doubling it widens the cloud horizontally by ' + tx('\\sqrt2') + '.</span>' +
      '<span>' + tx('\\Sigma_{12}=\\mathbb E[(x_1-\\mu_1)(x_2-\\mu_2)]') + '</span><span><b>Off-diagonal = covariance.</b> Positive when ' + tx('x_1') + ' and ' + tx('x_2') + ' tend to be on the same side of their means at the same time (tilt up-right), negative for opposite sides (tilt down-right).</span>' +
      '<span>' + tx('\\Sigma_{21}=\\Sigma_{12}') + '</span><span><b>Symmetry</b> because ' + tx('(x_1-\\mu_1)(x_2-\\mu_2)=(x_2-\\mu_2)(x_1-\\mu_1)') + '. So only three numbers are free.</span>' +
      '<span>' + tx('\\rho=\\Sigma_{12}/\\sqrt{\\Sigma_{11}\\Sigma_{22}}') + '</span><span>The correlation: the covariance with the units removed, always in ' + tx('(-1,1)') + ' for a valid Gaussian.</span>' +
      '<span>' + tx('|\\Sigma|') + '</span><span>The determinant measures the area of the ellipse (area of the 1-sd ellipse is ' + tx('\\pi\\sqrt{|\\Sigma|}') + '). It normalizes the density, so a bigger ellipse has a lower peak.</span>' +
      '<span>' + tx('\\Sigma^{-1}') + '</span><span>Turns a displacement into a &ldquo;how unusual&rdquo; score: the Mahalanobis distance. Contours of equal density are where that score is constant: ellipses.</span></div>' +
      '<div class="explain"><p><b>Why the off-diagonal entry rotates the ellipse.</b> Every symmetric matrix factors as ' + tx('\\Sigma = U\\Lambda U^\\top') + ' with ' + tx('U=[u_1\\ u_2]') + ' orthonormal (a rotation) and ' + tx('\\Lambda=\\operatorname{diag}(\\lambda_1,\\lambda_2)') + '. Then</p>' +
      td('x = \\mu + U\\Lambda^{1/2} z,\\quad z\\sim\\mathcal N(0,I)\\quad\\Rightarrow\\quad \\operatorname{Cov}(x)=U\\Lambda^{1/2}\\,I\\,\\Lambda^{1/2}U^\\top = \\Sigma') +
      '<p>Read it right to left: round noise, stretch by ' + tx('\\sqrt{\\lambda_i}') + ', rotate by ' + tx('U') + '. If ' + tx('\\Sigma_{12}=0') + ' the matrix is already diagonal, ' + tx('U=I') + ', no rotation. A nonzero ' + tx('\\Sigma_{12}') + ' is exactly what forces ' + tx('U\\ne I') + '; the tilt angle solves</p>' +
      td('\\tan 2\\theta = \\frac{2\\Sigma_{12}}{\\Sigma_{11}-\\Sigma_{22}}') +
      '<p><b>Eigenvalues are variances along the eigen-directions.</b> For a unit vector ' + tx('v') + ', ' + tx('\\operatorname{Var}(v^\\top x)=v^\\top\\Sigma v') + '. Sweep the probe slider: the value always lies between ' + tx('\\lambda_2') + ' and ' + tx('\\lambda_1') + ' and hits them exactly at the eigenvectors. That is why ' + tx('\\lambda_1') + ' is the long axis.</p></div></div></div>' +

      '<div class="grid-pr"><div class="card"><h3>' + UI.stage('example') + 'Eigen-decomposition by hand</h3>' +
      '<p>Take ' + tx('\\Sigma=\\begin{bmatrix}2&1\\\\1&2\\end{bmatrix}') + '.</p><ol class="calc-steps">' +
      '<li>Characteristic polynomial: ' + tx('\\det(\\Sigma-\\lambda I) = (2-\\lambda)^2 - 1\\cdot1 = \\lambda^2-4\\lambda+3') + '.</li>' +
      '<li>Roots: ' + tx('\\lambda = \\frac{4\\pm\\sqrt{16-12}}{2} = \\frac{4\\pm2}{2}') + ', so ' + tx('\\lambda_1=3,\\ \\lambda_2=1') + '. Check: ' + tx('\\lambda_1+\\lambda_2=4=\\operatorname{tr}\\Sigma') + ', ' + tx('\\lambda_1\\lambda_2=3=|\\Sigma|') + '.</li>' +
      '<li>Eigenvector for 3: solve ' + tx('(\\Sigma-3I)u=0') + ': ' + tx('\\begin{bmatrix}-1&1\\\\1&-1\\end{bmatrix}u=0\\Rightarrow u_1=u_2') + ', so ' + tx('u_1=\\tfrac1{\\sqrt2}(1,1)') + '. For 1: ' + tx('\\begin{bmatrix}1&1\\\\1&1\\end{bmatrix}u=0\\Rightarrow u_2=\\tfrac1{\\sqrt2}(1,-1)') + '.</li>' +
      '<li>Angle: ' + tx('\\tan2\\theta = 2\\cdot1/(2-2)=\\infty') + ', so ' + tx('2\\theta=90^\\circ,\\ \\theta=45^\\circ') + ', matching ' + tx('u_1') + '.</li>' +
      '<li>Shape: the 1-sd ellipse has half-axes ' + tx('\\sqrt3\\approx1.732') + ' along the diagonal and ' + tx('1') + ' across it.</li></ol>' +
      '<div class="btn-row sm"><button class="btn" id="b5-load">Load this Σ into the demo</button></div>' +
      '<h4 class="mini-h">The same steps for the Σ in the demo right now</h4><ol class="calc-steps" id="b5-live"></ol></div>' +
      '<div class="col"><div class="card"><h3>' + UI.stage('meaning') + 'What the entries mean for clustering</h3><ul class="plain">' +
      '<li>A GMM cluster with a full ' + tx('\\Sigma_k') + ' can follow a stretched, tilted group. Distances to it are Mahalanobis, so a point far along the long axis can be &ldquo;closer&rdquo; than a point a little off the short axis.</li>' +
      '<li><b>Valid means positive definite.</b> ' + tx('v^\\top\\Sigma v') + ' is a variance, so it must be ' + tx('>0') + ' for every direction. For ' + tx('2\\times2') + ' that is ' + tx('\\Sigma_{11}>0') + ' and ' + tx('|\\Sigma|=\\Sigma_{11}\\Sigma_{22}-\\Sigma_{12}^2>0') + ', i.e. ' + tx('|\\Sigma_{12}|<\\sqrt{\\Sigma_{11}\\Sigma_{22}}') + ', i.e. ' + tx('|\\rho|<1') + '. The entries sliders enforce this by clamping ' + tx('\\Sigma_{12}') + '.</li>' +
      '<li>As ' + tx('|\\rho|\\to1') + ', ' + tx('\\lambda_2\\to0') + ': the ellipse collapses to a line and the density blows up. EM can fall into exactly this trap when one cluster grabs two or three collinear points, which is why implementations add a small ' + tx('\\epsilon I') + ' to ' + tx('\\Sigma_k') + '.</li></ul></div>' +
      '<div id="b5-q1"></div></div></div>' +

      '<div class="card"><div class="card-h"><h3>' + UI.stage('demo', '4 · Demo') + 'Full, tied, diagonal and spherical covariances on the same data</h3><div class="btn-row sm"><button class="btn" id="b5-new">New data</button></div></div>' +
      '<p class="lede-s">Fewer covariance parameters means a simpler model that is harder to overfit, but it can no longer follow tilted or unequal clusters. EM below runs with each restriction in the M-step (' + tx('K=3') + ', 8 restarts, best log-likelihood kept).</p>' +
      '<div class="b-four" id="b5-four"></div><div class="tablewrap"><table class="data" id="b5-ftab"></table></div>' +
      '<div class="grid2"><div class="explain">' +
      '<p><b>full</b> ' + tx('\\Sigma_k') + ': any ellipse per cluster. ' + tx('K\\cdot D(D+1)/2') + ' covariance numbers. Borders are quadratic curves.</p>' +
      '<p><b>tied</b> ' + tx('\\Sigma_k=\\Sigma') + ': one ellipse shape shared by all clusters. ' + tx('D(D+1)/2') + ' numbers. The quadratic terms cancel between clusters, so borders are straight lines (this is LDA&rsquo;s assumption).</p></div><div class="explain">' +
      '<p><b>diagonal</b> ' + tx('\\Sigma_k=\\operatorname{diag}(\\sigma^2_{k1},\\dots,\\sigma^2_{kD})') + ': axis-aligned ellipses. ' + tx('KD') + ' numbers. Cheap in high ' + tx('D') + ', but blind to tilt (watch the tilted clusters get split).</p>' +
      '<p><b>spherical</b> ' + tx('\\Sigma_k=\\sigma_k^2 I') + ': circles of different sizes. ' + tx('K') + ' numbers. One step away from K-means, which also fixes the size.</p></div></div>' +
      '<div class="callout" id="b5-verdict"></div></div>' +
      '<div class="grid2"><div id="b5-q2"></div><div id="b5-q3"></div></div>');

    /* ---------- the interactive Gaussian ---------- */
    var S = M.covFrom(1.4, 0.8, 0.6), mode = 'sr', clamped = false;
    var r = M.rng(21), Z = M.range(260).map(function () { return [M.randn(r), M.randn(r)]; });
    function setSliders() {
      var a = S[0][0], b = S[0][1], c = S[1][1], e = M.eig2(S), s1 = Math.sqrt(a), s2 = Math.sqrt(c);
      function put(id, v, d) { var el = $('#' + id); el.value = v; $('#' + id + '-v').textContent = (+v).toFixed(d === undefined ? 2 : d); }
      if (mode !== 'sr') { put('b5-s1', s1); put('b5-s2', s2); put('b5-rho', b / (s1 * s2)); }
      if (mode !== 'ent') { put('b5-a', a); put('b5-c', c); put('b5-b', b); }
      if (mode !== 'eig') { var th = e.angle * 180 / Math.PI; if (th > 90) th -= 180; if (th < -90) th += 180; put('b5-l1', e.vals[0]); put('b5-l2', e.vals[1]); put('b5-th', Math.round(th), 0); }
    }
    function fromControls() {
      clamped = false;
      if (mode === 'sr') S = M.covFrom(+$('#b5-s1').value, +$('#b5-s2').value, +$('#b5-rho').value);
      else if (mode === 'ent') {
        var a = +$('#b5-a').value, c = +$('#b5-c').value, b = +$('#b5-b').value, bc = M.clampCov(a, b, c);
        if (Math.abs(bc - b) > 1e-12) { clamped = true; $('#b5-b').value = bc; }
        S = [[a, bc], [bc, c]];
      } else {
        var l1 = +$('#b5-l1').value, l2 = +$('#b5-l2').value;
        S = M.covFromEig(l1, l2, +$('#b5-th').value * Math.PI / 180);
      }
      ['b5-s1', 'b5-s2', 'b5-rho', 'b5-a', 'b5-c', 'b5-b', 'b5-l1', 'b5-l2'].forEach(function (id) { $('#' + id + '-v').textContent = (+$('#' + id).value).toFixed(2); });
      $('#b5-th-v').textContent = $('#b5-th').value; $('#b5-phi-v').textContent = $('#b5-phi').value;
      setSliders(); draw();
    }
    function draw() {
      var e = M.eig2(S), F = UI.frame($('#b5-plot'), { W: 520, H: 470, x: [-4.2, 4.2], y: [-3.8, 3.8], equal: true, m: { l: 34, r: 10, t: 10, b: 28 } }), mu = [0, 0];
      UI.heat(F, function (x, y) { return M.mvn([x, y], mu, S); }, { res: 110, color: function (t) { return [37, 99, 235, Math.round(170 * Math.pow(t, 0.8))]; } });
      UI.el('line', { x1: F.sx(-5), x2: F.sx(5), y1: F.sy(0), y2: F.sy(0), stroke: '#c3cede' }, F.g);
      UI.el('line', { x1: F.sx(0), x2: F.sx(0), y1: F.sy(-5), y2: F.sy(5), stroke: '#c3cede' }, F.g);
      var l11 = Math.sqrt(S[0][0]), l21 = S[0][1] / l11, l22 = Math.sqrt(Math.max(S[1][1] - l21 * l21, 0));
      Z.forEach(function (z) { UI.el('circle', { cx: F.sx(l11 * z[0]), cy: F.sy(l21 * z[0] + l22 * z[1]), r: 2.2, fill: '#14213d', opacity: 0.45 }, F.g); });
      [1, 2, 3].forEach(function (k) { BX.ellipse(F, mu, S, k, '#14213d', k === 1 ? null : '4 4', k === 1 ? 2 : 1.2); });
      var phi = +$('#b5-phi').value * Math.PI / 180, v = [Math.cos(phi), Math.sin(phi)];
      UI.el('line', { x1: F.sx(-5 * v[0]), y1: F.sy(-5 * v[1]), x2: F.sx(5 * v[0]), y2: F.sy(5 * v[1]), stroke: '#6f7b91', 'stroke-width': 1.5, 'stroke-dasharray': '2 3' }, F.g);
      [0, 1].forEach(function (i) {
        var u = e.vecs[i], L = Math.sqrt(Math.max(e.vals[i], 0)), x2 = F.sx(L * u[0]), y2 = F.sy(L * u[1]);
        UI.el('line', { x1: F.sx(0), y1: F.sy(0), x2: x2, y2: y2, 'class': i ? 'arrow2' : 'arrow1' }, F.top);
        UI.el('circle', { cx: x2, cy: y2, r: 4, fill: i ? 'var(--pc2)' : 'var(--pc1)' }, F.top);
        UI.el('text', { x: x2 + 6, y: y2 - 6, 'class': 'plab ' + (i ? 'pc2' : 'pc1') }, F.top).textContent = '√λ' + (i ? '₂' : '₁') + ' = ' + L.toFixed(2);
      });
      var a = S[0][0], b = S[0][1], c = S[1][1], det = M.det2(S), th = e.angle * 180 / Math.PI, vv = v[0] * v[0] * a + 2 * v[0] * v[1] * b + v[1] * v[1] * c;
      if (th > 90) th -= 180;
      UI.html($('#b5-read'), '<div class="b-mat">' + td('\\Sigma=' + UI.bmat(S, 3)) + '</div><div class="stats">' +
        UI.stat('ρ', f(b / Math.sqrt(a * c), 3)) + UI.stat('|Σ| = Σ₁₁Σ₂₂ − Σ₁₂²', f(det, 3)) + UI.stat('λ₁', f(e.vals[0], 3), 'c1') + UI.stat('λ₂', f(e.vals[1], 3), 'c2') +
        UI.stat('u₁', '(' + f(e.vecs[0][0], 2) + ', ' + f(e.vecs[0][1], 2) + ')', 'c1') + UI.stat('tilt θ', f(th, 1) + '°') +
        UI.stat('vᵀΣv (probe)', f(vv, 3)) + UI.stat('λ₂ ≤ vᵀΣv ≤ λ₁', (vv >= e.vals[1] - 1e-9 && vv <= e.vals[0] + 1e-9) ? '✓' : '✗', 'ok') + '</div>');
      $('#b5-valid').innerHTML = '<span class="ok">✓ symmetric: Σ₁₂ = Σ₂₁ = ' + f(b, 3) + '</span>' +
        '<span class="' + (a > 0 ? 'ok' : 'no') + '">' + (a > 0 ? '✓' : '✗') + ' Σ₁₁ = ' + f(a, 3) + ' &gt; 0</span>' +
        '<span class="' + (det > 0 ? 'ok' : 'no') + '">' + (det > 0 ? '✓' : '✗') + ' |Σ| = ' + f(det, 4) + ' &gt; 0 &rArr; positive definite</span>';
      $('#b5-range').innerHTML = 'Allowed: |Σ₁₂| &lt; √(Σ₁₁Σ₂₂) = ' + f(Math.sqrt(a * c), 3) + (clamped ? ' &middot; <b class="badline">clamped: a larger value would make |Σ| ≤ 0</b>' : '');
      var tr = a + c, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
      UI.html($('#b5-live'),
        '<li>' + tx('\\operatorname{tr}\\Sigma = ' + f(a, 3) + ' + ' + f(c, 3) + ' = ' + f(tr, 3)) + ', ' + tx('|\\Sigma| = ' + f(a, 3) + '\\cdot' + f(c, 3) + ' - (' + f(b, 3) + ')^2 = ' + f(det, 4)) + '.</li>' +
        '<li>' + tx('\\lambda^2 - ' + f(tr, 3) + '\\lambda + ' + f(det, 4) + ' = 0 \\Rightarrow \\lambda = \\tfrac{' + f(tr, 3) + '}{2} \\pm \\sqrt{\\tfrac{' + f(tr, 3) + '^2}{4} - ' + f(det, 4) + '} = ' + f(tr / 2, 4) + ' \\pm ' + f(disc, 4)) + '.</li>' +
        '<li>' + tx('\\lambda_1 = ' + f(e.vals[0], 4) + ',\\ \\lambda_2 = ' + f(e.vals[1], 4)) + '; eigenvector ' + tx('u_1 \\propto (\\lambda_1-\\Sigma_{22},\\ \\Sigma_{12}) = (' + f(e.vals[0] - c, 3) + ',\\ ' + f(b, 3) + ')') + ', normalized ' + tx('(' + f(e.vecs[0][0], 3) + ',\\ ' + f(e.vecs[0][1], 3) + ')') + '.</li>' +
        '<li>' + tx('\\theta = \\tfrac12\\operatorname{atan2}(2\\Sigma_{12},\\ \\Sigma_{11}-\\Sigma_{22}) = \\tfrac12\\operatorname{atan2}(' + f(2 * b, 3) + ',\\ ' + f(a - c, 3) + ') = ' + f(Math.atan2(2 * b, a - c) * 90 / Math.PI, 2) + '^\\circ') + '.</li>');
    }
    UI.$$('[data-g] input, #b5-phi', sec).forEach(function (el) { el.addEventListener('input', fromControls); });
    $('#b5-mode').addEventListener('click', function (ev) {
      var btn = ev.target.closest('button'); if (!btn) return; mode = btn.dataset.v;
      $$('#b5-mode button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
      $$('[data-g]', sec).forEach(function (g) { g.hidden = g.dataset.g !== mode; });
      setSliders(); draw();
    });
    $('#b5-load').onclick = function () { S = [[2, 1], [1, 2]]; setSliders(); $('#b5-phi').value = 45; $('#b5-phi-v').textContent = '45'; draw(); };
    $('#b5-bad').onclick = function () {
      var B = [[1, 1.5], [1.5, 1]], e = M.eig2(B), v = [1 / Math.SQRT2, -1 / Math.SQRT2], q = M.dot(v, M.matvec(B, v));
      UI.html($('#b5-badout'), '<div class="callout warn"><p>Suppose someone typed ' + tx('\\Sigma=\\begin{bmatrix}1&1.5\\\\1.5&1\\end{bmatrix}') + '. Both variances are positive, yet ' + tx('|\\Sigma| = 1-2.25 = ' + f(M.det2(B), 2)) + ' and the eigenvalues are ' + tx(f(e.vals[0], 2) + ',\\ ' + f(e.vals[1], 2)) + '.</p>' +
        '<p>Along ' + tx('v=\\tfrac1{\\sqrt2}(1,-1)') + ': ' + tx('\\operatorname{Var}(v^\\top x) = v^\\top\\Sigma v = \\tfrac12(1 - 2\\cdot1.5 + 1) = ' + f(q, 2)) + '. A negative variance is impossible, the density would need ' + tx('|\\Sigma|^{-1/2}') + ' of a negative number, and the &ldquo;ellipse&rdquo; becomes a hyperbola. That is why the matrix sliders clamp ' + tx('|\\Sigma_{12}|') + ' below ' + tx('\\sqrt{\\Sigma_{11}\\Sigma_{22}}') + '.</p></div>');
    };
    setSliders(); fromControls();

    /* ---------- four covariance families ---------- */
    var dseed = 4;
    function fits() {
      var D = M.covData(dseed), B = BX.bounds(D.X, 0.5), Fs = M.covFits(D.X, 3, dseed), best = M.argmin(Fs.map(function (q) { return q.bic; })), bestLL = M.argmax(Fs.map(function (q) { return q.ll; }));
      var host = $('#b5-four'); host.innerHTML = '';
      Fs.forEach(function (q) {
        var fig = document.createElement('figure'); fig.innerHTML = '<svg class="plot" viewBox="0 0 300 260"></svg><figcaption>' + q.cov + '<small>ℓ = ' + f(q.ll, 1) + ' · p = ' + q.p + '</small></figcaption>'; host.appendChild(fig);
        var F = UI.frame(fig.querySelector('svg'), { W: 300, H: 260, x: B.x, y: B.y, equal: true, m: { l: 8, r: 8, t: 8, b: 8 }, xt: [], yt: [], grid: false });
        BX.regions(F, function (x, y) { return M.argmax(M.gmmLogJoint([[x, y]], q.P)[0]); }, 0.1);
        BX.pts(F, D.X, function (n) { return UI.col(q.z[n]); }, 2.6);
        q.P.mu.forEach(function (m, k) { BX.ellipse(F, m, q.P.S[k], 2, UI.col(k), null, 1.8); BX.mean(F, m, k); });
      });
      var cnt = { full: 'K·D(D+1)/2 = 9', tied: 'D(D+1)/2 = 3', diag: 'K·D = 6', spherical: 'K = 3' };
      $('#b5-ftab').innerHTML = '<tr><th>type</th><th>covariance numbers</th><th>+ means KD + weights K−1</th><th>total p</th><th>log-likelihood ℓ</th><th>BIC = −2ℓ + p log N</th></tr>' +
        Fs.map(function (q, i) { return '<tr' + (i === best ? ' class="best"' : '') + '><td>' + q.cov + '</td><td>' + cnt[q.cov] + '</td><td>6 + 2</td><td>' + q.p + '</td><td>' + f(q.ll, 2) + '</td><td>' + f(q.bic, 2) + (i === best ? ' ← lowest' : '') + '</td></tr>'; }).join('');
      UI.html($('#b5-verdict'), '<b>Reading the table (N = ' + D.X.length + ').</b> ' + Fs[bestLL].cov + ' has the highest likelihood, as the most flexible model must (every restricted model is a special case of full). ' +
        'BIC charges ' + tx('\\log N = ' + f(Math.log(D.X.length), 2)) + ' per parameter and picks <b>' + Fs[best].cov + '</b>. ' +
        (Fs[best].cov === 'full' ? 'Here the clusters really are tilted and differently shaped, so the extra parameters pay for themselves.' : 'Here the extra flexibility does not buy enough likelihood to justify its parameters.'));
    }
    $('#b5-new').onclick = function () { dseed++; fits(); };
    fits();

    UI.miniQ($('#b5-q1'), { key: 'm5.valid', prompt: '<p>Which of these is a valid 2-D covariance matrix?</p>',
      options: [tx('\\begin{bmatrix}1&2\\\\2&1\\end{bmatrix}'), tx('\\begin{bmatrix}4&-1.5\\\\-1.5&1\\end{bmatrix}'), tx('\\begin{bmatrix}2&1\\\\0.5&2\\end{bmatrix}'), tx('\\begin{bmatrix}-1&0\\\\0&3\\end{bmatrix}')], correct: 1,
      hints: ['Check three things: symmetric, positive diagonal, positive determinant.', 'Compute ' + tx('\\Sigma_{11}\\Sigma_{22}-\\Sigma_{12}^2') + ' for each symmetric candidate with positive diagonal.'],
      explain: '<p>(a) ' + tx('|\\Sigma| = 1-4=-3<0') + ', invalid. (b) ' + tx('4\\cdot1-2.25 = 1.75>0') + ' and positive diagonal: valid (' + tx('\\rho=-1.5/2=-0.75') + '). (c) not symmetric. (d) negative variance.</p>' });
    UI.miniQ($('#b5-q2'), { key: 'm5.eig', prompt: '<p>What is the largest eigenvalue of ' + tx('\\begin{bmatrix}3&1\\\\1&3\\end{bmatrix}') + '? What length is the long half-axis of the 1-sd ellipse?</p><p>Enter the eigenvalue.</p>', answer: 4, tol: 1e-6,
      hints: ['' + tx('\\lambda=\\tfrac{\\operatorname{tr}}2\\pm\\sqrt{\\tfrac{\\operatorname{tr}^2}4-|\\Sigma|}') + ' with ' + tx('\\operatorname{tr}=6,\\ |\\Sigma|=8') + '.'],
      explain: '<p>' + tx('\\lambda = 3\\pm\\sqrt{9-8} = 3\\pm1') + ', so ' + tx('\\lambda_1=4,\\ \\lambda_2=2') + ', eigenvector ' + tx('(1,1)/\\sqrt2') + '. The long half-axis is ' + tx('\\sqrt{\\lambda_1}=2') + ', the short one ' + tx('\\sqrt2') + '. Set the entries sliders to 3, 3, 1 to check.</p>' });
    UI.miniQ($('#b5-q3'), { key: 'm5.types', prompt: '<p>You have ' + tx('D=50') + ' features, ' + tx('K=10') + ' clusters and only 400 points. Which covariance family is the most defensible first choice, and why?</p>',
      options: ['Full: it is the most flexible.', 'Diagonal: it keeps per-feature scales with ' + tx('KD=500') + ' covariance numbers instead of ' + tx('K D(D+1)/2 = 12{,}750') + '.', 'Tied full: it has the fewest numbers.', 'Spherical with the same ' + tx('\\sigma') + ' for every cluster, which is always best.'], correct: 1,
      hints: ['Count covariance parameters for each family with ' + tx('D=50,K=10') + '.', 'A full ' + tx('50\\times50') + ' covariance estimated from about 40 points per cluster is singular.'],
      explain: '<p>Full needs ' + tx('10\\cdot50\\cdot51/2=12{,}750') + ' numbers, and each ' + tx('\\Sigma_k') + ' estimated from about 40 points in 50 dimensions has rank at most 39: it is singular. Tied full needs ' + tx('1275') + ', fewer than full but still a lot, and it forces all clusters to share one shape. Diagonal needs ' + tx('500') + ' and is always invertible, at the price of ignoring correlations. Fewest parameters is not automatically best; it is a trade-off, which is exactly what BIC/WAIC quantify.</p>' });
  });
})();
