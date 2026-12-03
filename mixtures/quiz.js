/* ============================================================================
   Mixtures & Spectral Lab: Module 11 (practice and mastery) and the cheat sheet.
   Solutions stay hidden until you ask for them.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$;
  var MODS = [
    ['m1', 'Why K-means is limited'], ['m2', 'Gaussian mixtures'], ['m3', 'EM'], ['m4', 'K-means as EM'], ['m5', 'Covariance'],
    ['m6', 'Label switching & selection'], ['m7', 'Bernoulli mixtures'], ['m8', 'Spectral clustering'], ['m9', 'Ncut & random walks'], ['m10', 'Biclustering']
  ];
  var TYPES = { mc: 'Concept', num: 'Calculation', derive: 'Derivation', predict: 'Predict, then run' };
  var Q = window.MQ.build(M);

  /* remember how many check questions each module has, so the tracker knows the denominator before a module is opened */
  var origMiniQ = UI.miniQ;
  UI.miniQ = function (host, q) {
    var box = origMiniQ(host, q), mod = q.key.split('.')[0], p = UI.progress();
    p.nchecks = p.nchecks || {};
    var n = (UI.moduleCheckKeys[mod] || []).length;
    if ((p.nchecks[mod] || 0) < n) { p.nchecks[mod] = n; UI.saveProgress(p); }
    return box;
  };

  function stats(mod) {
    var p = UI.progress(), keys = Object.keys(p.checks).filter(function (k) { return k.split('.')[0] === mod; });
    var nC = Math.max((UI.moduleCheckKeys[mod] || []).length, (p.nchecks || {})[mod] || 0, keys.length);
    var sC = keys.filter(function (k) { return p.checks[k].solved; }).length;
    var qs = Q.filter(function (q) { return q.mod === mod; }), sQ = qs.filter(function (q) { return p.quiz[q.id] && p.quiz[q.id].solved; }).length;
    return { visited: !!p.visited[mod], nC: nC, sC: sC, nQ: qs.length, sQ: sQ };
  }
  UI.masteryOf = function (mod) {
    if (mod === 'm11' || mod === 'sheet') return 0;
    var s = stats(mod);
    return 0.1 * (s.visited ? 1 : 0) + 0.45 * (s.nC ? s.sC / s.nC : 0) + 0.45 * (s.nQ ? s.sQ / s.nQ : 0);
  };
  UI.updateSideBars();

  /* ------------------------------------------------------------------ Module 11 */
  UI.module('m11', function () {
    var sec = document.getElementById('m11'), modF = 'all', typeF = 'all';
    UI.html(sec,
      '<div class="mhead"><p class="kicker">Module 11 &middot; Practice and mastery</p><h2>Can you do it without the sliders?</h2>' +
      '<p class="lede-s">' + Q.length + ' questions across all ten modules: concepts, hand calculations, derivations, predict-then-run experiments and exam-style problems. ' +
      'Every numeric key is computed by the same code that runs the demos. <b>Nothing is revealed until you ask</b>: try first, then take hints one at a time, then reveal the solution step by step.</p></div>' +
      '<div class="grid-pr">' +
      '<div class="col"><div class="card"><div class="card-h"><h3>Filter</h3><span class="tag" id="qz-count"></span></div>' +
      '<div class="btn-row sm" id="qz-mod"></div><div class="btn-row sm" id="qz-type"></div></div><div id="qz-list" class="col"></div></div>' +
      '<div class="col sticky-side"><div class="card"><div class="card-h"><h3>Mastery tracker</h3><span class="tag" id="ms-all"></span></div>' +
      '<p class="note">Per module: 10% for opening it, 45% for its &ldquo;check yourself&rdquo; questions, 45% for its practice questions here. Saved in this browser only.</p>' +
      '<div id="ms-rows" class="q-rows"></div><div id="ms-weak"></div>' +
      '<div class="btn-row sm"><button class="btn btn-quiet" id="ms-reset">Reset all progress</button></div></div></div>' +
      '</div>');

    $('#qz-mod').innerHTML = '<button class="btn" data-m="all" aria-pressed="true">All modules</button>' +
      MODS.map(function (m) { return '<button class="btn" data-m="' + m[0] + '">' + m[0].slice(1) + '</button>'; }).join('');
    $('#qz-type').innerHTML = '<button class="btn" data-t="all" aria-pressed="true">All types</button>' +
      Object.keys(TYPES).map(function (t) { return '<button class="btn" data-t="' + t + '">' + TYPES[t] + '</button>'; }).join('') +
      '<button class="btn" data-t="exam">Exam-style</button>';
    $('#qz-mod').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; modF = b.dataset.m; $$('#qz-mod button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); filter(); });
    $('#qz-type').addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; typeF = b.dataset.t; $$('#qz-type button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); filter(); });
    $('#ms-reset').onclick = function () {
      if (!window.confirm('Clear every saved answer, check question and visit?')) return;
      UI.saveProgress({ checks: {}, quiz: {}, visited: {}, nchecks: UI.progress().nchecks || {} }); build(); tracker();
    };

    function filter() {
      var n = 0;
      $$('.qcard', sec).forEach(function (c) {
        var q = Q[+c.dataset.i], show = (modF === 'all' || q.mod === modF) && (typeF === 'all' || (typeF === 'exam' ? q.topic === 'Exam' : q.type === typeF));
        c.hidden = !show; if (show) n++;
      });
      $('#qz-count').textContent = n + ' shown';
    }

    function build() {
      var p = UI.progress(), h = '';
      Q.forEach(function (q, i) {
        var modName = MODS.filter(function (m) { return m[0] === q.mod; })[0][1];
        h += '<article class="card qcard" data-i="' + i + '"><div class="card-h"><h3>Q' + q.id + ' &middot; ' + (q.topic === 'Exam' ? 'Exam-style' : TYPES[q.type]) + '</h3>' +
          '<span class="tag">M' + q.mod.slice(1) + ' &middot; ' + modName + '</span></div><div class="qprompt">' + q.prompt + '</div>';
        if (q.type === 'mc' || q.type === 'predict') {
          var order = UI.shuffle(q.options.map(function (_, k) { return k; }), q.id * 7919);
          h += '<div class="opts">' + order.map(function (k) { return '<label class="opt"><input type="radio" name="qq' + q.id + '" value="' + k + '"><span>' + q.options[k] + '</span></label>'; }).join('') + '</div>';
        } else if (q.type === 'num') {
          h += '<div class="ansrow"><input type="text" inputmode="decimal" placeholder="your answer" aria-label="answer to question ' + q.id + '"></div>';
        } else {
          h += '<p class="note">Work it on paper first. Take hints if you are stuck, then reveal the derivation one step at a time and grade yourself honestly.</p>';
        }
        h += '<div class="btn-row sm">' +
          (q.type === 'derive' ? '<button class="btn btn-main" data-a="next">Reveal next step</button><button class="btn" data-a="self-ok">✓ I derived it</button><button class="btn" data-a="self-no">Not yet</button>'
            : '<button class="btn btn-main" data-a="check">Check</button>') +
          (q.hints && q.hints.length ? '<button class="btn" data-a="hint">Hint (' + q.hints.length + ')</button>' : '') +
          (q.type === 'predict' ? '<button class="btn" data-a="run" disabled title="Commit to a prediction first">▶ Run the simulation</button>' : '') +
          '<button class="btn btn-quiet" data-a="sol">Show full solution</button></div>' +
          '<div class="hints"></div><p class="feedback" aria-live="polite"></p><div class="q-run callout" hidden></div>' +
          '<div class="solution" hidden><h4>Step by step</h4><ol>' + q.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div>' +
          (p.quiz[q.id] && p.quiz[q.id].solved ? '<p class="note q-solved">✓ Solved before (' + p.quiz[q.id].tries + ' attempt' + (p.quiz[q.id].tries > 1 ? 's' : '') + ').</p>' : '') +
          '</article>';
      });
      UI.html($('#qz-list'), h);
      filter();
    }

    function record(q, ok) {
      var p = UI.progress(), r = p.quiz[q.id] || { tries: 0 };
      r.tries++; r.last = ok; if (ok) r.solved = true; p.quiz[q.id] = r; UI.saveProgress(p); tracker();
    }

    $('#qz-list').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var card = b.closest('.qcard'), q = Q[+card.dataset.i], fb = $('.feedback', card), a = b.dataset.a, sol = $('.solution', card);
      card.nHint = card.nHint || 0; card.nStep = card.nStep || 0;
      if (a === 'hint') {
        if (card.nHint < q.hints.length) { var d = document.createElement('div'); d.className = 'hint'; d.innerHTML = '<b>Hint ' + (card.nHint + 1) + ':</b> ' + q.hints[card.nHint]; $('.hints', card).appendChild(d); UI.renderTex(d); card.nHint++; }
        b.textContent = card.nHint < q.hints.length ? 'Next hint (' + (q.hints.length - card.nHint) + ' left)' : 'No more hints'; b.disabled = card.nHint >= q.hints.length;
      } else if (a === 'sol') {
        sol.hidden = !sol.hidden; $$('li', sol).forEach(function (li) { li.hidden = false; }); b.textContent = sol.hidden ? 'Show full solution' : 'Hide solution';
      } else if (a === 'next') {
        var lis = $$('li', sol);
        if (sol.hidden) { sol.hidden = false; lis.forEach(function (li, k) { li.hidden = k > 0; }); card.nStep = 1; }
        else { lis.forEach(function (li, k) { if (k === card.nStep) li.hidden = false; }); card.nStep++; }
        b.textContent = card.nStep >= lis.length ? 'All steps shown' : 'Reveal step ' + (card.nStep + 1) + ' of ' + lis.length; b.disabled = card.nStep >= lis.length;
      } else if (a === 'self-ok' || a === 'self-no') {
        var ok0 = a === 'self-ok'; record(q, ok0);
        fb.className = 'feedback ' + (ok0 ? 'ok' : 'no'); fb.textContent = ok0 ? '✓ Recorded as derived. Compare with the full solution.' : 'Recorded. Come back to it after rereading the module.';
      } else if (a === 'run') {
        var box = $('.q-run', card); box.hidden = false; box.innerHTML = '<b>Live result:</b> ' + q.run(M); UI.renderTex(box);
      } else if (a === 'check') {
        var ok;
        if (q.type === 'num') {
          var raw = $('input', card).value.trim().replace(',', '.'), v;
          if (/^-?\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/.test(raw)) { var pr = raw.split('/'); v = +pr[0] / +pr[1]; } else v = parseFloat(raw);
          if (!isFinite(v)) { fb.className = 'feedback no'; fb.textContent = 'Enter a number (a decimal or a fraction like 2/3).'; return; }
          ok = Math.abs(v - q.answer) <= q.tol;
        } else {
          var c = $('input:checked', card);
          if (!c) { fb.className = 'feedback no'; fb.textContent = 'Pick an option first.'; return; }
          ok = +c.value === q.correct;
          $$('.opt', card).forEach(function (o) { var inp = $('input', o); o.classList.toggle('is-right', ok && inp.checked); o.classList.toggle('is-wrong', !ok && inp.checked); });
          var run = $('[data-a=run]', card); if (run) { run.disabled = false; run.title = ''; }
        }
        record(q, ok);
        fb.className = 'feedback ' + (ok ? 'ok' : 'no');
        fb.textContent = ok ? '✓ Correct.' + (q.type === 'predict' ? ' Now run the simulation to see it happen.' : ' Open the solution to compare your reasoning.')
          : '✗ Not yet. Take a hint, or try again.' + (q.type === 'predict' ? ' You can also run the simulation and revise.' : '');
      }
    });

    function tracker() {
      var tot = 0, rows = '', weak = [];
      MODS.forEach(function (m) {
        var s = stats(m[0]), v = UI.masteryOf(m[0]); tot += v;
        if (v < 0.5) weak.push(m);
        rows += '<a class="q-trow" href="#' + m[0] + '"><span class="q-tn">' + m[0].slice(1) + '</span><span class="q-tname">' + m[1] +
          '<small>' + (s.visited ? 'opened' : 'not opened') + ' &middot; checks ' + s.sC + '/' + (s.nC || '?') + ' &middot; practice ' + s.sQ + '/' + s.nQ + '</small></span>' +
          '<span class="q-tpct">' + Math.round(100 * v) + '%</span><span class="tbar"><i style="width:' + Math.round(100 * v) + '%"></i></span></a>';
      });
      $('#ms-rows').innerHTML = rows;
      $('#ms-all').textContent = 'overall ' + Math.round(10 * tot) + '%';
      $('#ms-weak').innerHTML = weak.length ? '<div class="weak"><b>Focus next:</b><ul>' + weak.slice(0, 3).map(function (m) { return '<li><a href="#' + m[0] + '">Module ' + m[0].slice(1) + ': ' + m[1] + '</a></li>'; }).join('') + '</ul></div>' : '<div class="callout good"><b>Every module is above 50%.</b> Try the exam-style filter under time pressure.</div>';
      UI.updateSideBars();
    }

    build(); tracker();
  });

  /* ------------------------------------------------------------------ cheat sheet */
  UI.module('sheet', function () {
    var sec = document.getElementById('sheet'), tx = UI.tx, td = UI.td;
    function card(title, eq, means, when, traps) {
      return '<div class="card"><h3>' + title + '</h3>' + eq + '<p><b>Meaning.</b> ' + means + '</p><p><b>Use it when.</b> ' + when + '</p>' +
        '<p class="q-trap"><b>Common mistakes.</b> ' + traps + '</p></div>';
    }
    UI.html(sec,
      '<div class="mhead"><p class="kicker">Cheat sheet &middot; &sect;21.4&ndash;21.6</p><h2>Every equation, what it means, when to use it, how people get it wrong</h2>' +
      '<p class="lede-s">One page for exam review. Notation: ' + tx('N') + ' points, ' + tx('K') + ' clusters, ' + tx('D') + ' dimensions, ' + tx('r_{nk}') + ' responsibilities, ' + tx('W') + ' similarity matrix, ' + tx('d_i=\\sum_j w_{ij}') + '.</p></div>' +
      '<div class="cheat">' +
      card('Gaussian mixture', td('p(x\\mid\\theta)=\\sum_{k=1}^K\\pi_k\\,\\mathcal N(x\\mid\\mu_k,\\Sigma_k),\\quad \\pi_k\\ge0,\\ \\sum_k\\pi_k=1'),
        'Pick a component with probability ' + tx('\\pi_k') + ', then draw from its Gaussian. The density weights each Gaussian by how often it is chosen and adds them (sum rule over ' + tx('z') + ').',
        'Clusters are blob-shaped but may be stretched, tilted, unequal in size, or overlapping; you want soft memberships or a density.',
        'Forgetting that ' + tx('\\sum_k\\pi_k=1') + '; multiplying instead of summing the components; reading ' + tx('\\pi_k') + ' as a probability for one point (that is ' + tx('r_{nk}') + ').') +
      card('Responsibility (E-step)', td('r_{nk}=p(z_n=k\\mid x_n,\\theta)=\\frac{\\pi_k\\,\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)}{\\sum_{j}\\pi_j\\,\\mathcal N(x_n\\mid\\mu_j,\\Sigma_j)}'),
        'Bayes’ rule: prior ' + tx('\\pi_k') + ' times likelihood, normalized over clusters. Each row of ' + tx('R') + ' sums to 1.',
        'Soft clustering; the E-step of EM; computing posterior class probabilities.',
        'Normalizing over points instead of clusters; dropping ' + tx('|\\Sigma_k|^{-1/2}') + ' when covariances differ; underflow: compute in logs with log-sum-exp.') +
      card('M-step', td('N_k=\\sum_n r_{nk},\\quad \\pi_k=\\tfrac{N_k}{N},\\quad \\mu_k=\\tfrac{1}{N_k}\\sum_n r_{nk}x_n') + td('\\Sigma_k=\\tfrac1{N_k}\\sum_n r_{nk}(x_n-\\mu_k)(x_n-\\mu_k)^\\top'),
        'Weighted versions of the usual MLEs: every point contributes to every cluster in proportion to its responsibility.',
        'After each E-step. With hard ' + tx('r_{nk}\\in\\{0,1\\}') + ' these become ordinary counts, centroids and covariances.',
        'Using the old ' + tx('\\mu_k') + ' in ' + tx('\\Sigma_k') + '; dividing by ' + tx('N') + ' instead of ' + tx('N_k') + '; a component collapsing on one point (' + tx('|\\Sigma_k|\\to0') + ', ' + tx('\\ell\\to\\infty') + '): add a small ridge or a prior.') +
      card('EM and the log-likelihood', td('\\ell(\\theta)=\\sum_{n}\\log\\sum_k\\pi_k\\,\\mathcal N(x_n\\mid\\mu_k,\\Sigma_k)') + td('\\ell(\\theta^{t+1})\\ge\\ell(\\theta^{t})\\ \\text{ every iteration}'),
        'The log of a sum has no closed-form maximizer. EM alternates: E fixes the soft labels given the parameters, M fits parameters given the labels. Each needs the other’s output.',
        'Fitting any latent-variable model with easy complete-data MLEs. Monitor ' + tx('\\ell') + ': it must never decrease (a decrease means a bug).',
        'Expecting the global optimum (use restarts / k-means++ init); stopping on parameter change only; comparing ' + tx('\\ell') + ' across different K to choose K.') +
      card('K-means as a special case', td('\\Sigma_k=\\sigma^2I,\\quad \\pi_k=\\tfrac1K,\\quad \\sigma\\to0') + td('\\Rightarrow\\ r_{nk}\\to\\mathbb I\\big(k=\\arg\\min_j\\|x_n-\\mu_j\\|^2\\big)'),
        'With equal spherical covariances and weights, ' + tx('\\log\\pi_k\\mathcal N') + ' differs across k only by ' + tx('-\\|x-\\mu_k\\|^2/2\\sigma^2') + '. Shrinking ' + tx('\\sigma') + ' makes the softmax hard, and the M-step mean becomes the centroid.',
        'Explaining why K-means likes equal-size round clusters and straight borders.',
        'Thinking hard EM with full covariances is K-means (it uses Mahalanobis distance + ' + tx('\\log|\\Sigma_k|') + ').') +
      card('Covariance shapes', td('\\Sigma=V\\Lambda V^\\top,\\quad \\text{axes}\\ \\propto\\sqrt{\\lambda_i}\\ \\text{along}\\ v_i'),
        'Diagonal = variances along the axes; off-diagonal = covariance (tilt). Eigenvectors give the ellipse directions, eigenvalues the squared half-lengths. Valid iff symmetric and positive definite (2-D: ' + tx('\\Sigma_{11}>0') + ', ' + tx('\\det\\Sigma>0') + ').',
        'Choosing the covariance family. Parameters for ' + tx('K') + ' components in ' + tx('D') + ' dims: full ' + tx('KD(D+1)/2') + ', tied ' + tx('D(D+1)/2') + ', diagonal ' + tx('KD') + ', spherical ' + tx('K') + ' (plus ' + tx('KD') + ' means and ' + tx('K-1') + ' weights).',
        'Using ' + tx('\\sigma') + ' instead of ' + tx('\\sigma^2') + ' on the diagonal; ' + tx('|\\rho|\\ge1') + '; reading the axis length as ' + tx('\\lambda') + ' instead of ' + tx('\\sqrt\\lambda') + '.') +
      card('Label switching', td('p(x\\mid\\theta_1,\\dots,\\theta_K)=p(x\\mid\\theta_{\\sigma(1)},\\dots,\\theta_{\\sigma(K)})') + '<p class="note">for every one of the ' + tx('K!') + ' permutations ' + tx('\\sigma') + '</p>',
        'The likelihood (and a symmetric posterior) has ' + tx('K!') + ' identical modes. A good sampler hops between them, so per-label posterior averages are meaningless.',
        'Summarizing MCMC output for mixtures. In 1-D impose ' + tx('\\mu_1<\\mu_2<\\dots<\\mu_K') + ' (sort each sample); otherwise report label-invariant quantities (predictive density, co-clustering probabilities).',
        'Averaging ' + tx('\\mu_1') + ' across samples; assuming label 1 means the same cluster in every run.') +
      card('Choosing K: Bayes, BIC, WAIC', td('\\text{WAIC}=-2\\big(\\text{lppd}-p_{\\text{WAIC}}\\big)') + td('\\text{lppd}=\\sum_n\\log\\tfrac1S\\sum_s p(x_n\\mid\\theta^s)') + td('p_{\\text{WAIC}}=\\sum_n\\mathbb V_s\\big[\\log p(x_n\\mid\\theta^s)\\big]'),
        'The marginal likelihood ' + tx('p(\\mathcal D|K)') + ' automatically trades fit against complexity (Bayesian Occam’s razor) but is hard to compute for mixtures. WAIC estimates out-of-sample fit: lppd rewards fit, ' + tx('p_{\\text{WAIC}}') + ' (effective number of parameters) penalizes flexibility. BIC: ' + tx('-2\\ell+p\\log N') + '.',
        'Comparing K = 1, 2, 3, … (lower WAIC / BIC is better).',
        'Choosing K by training ' + tx('\\ell') + ' (always prefers bigger K); forgetting the −2 (sign conventions differ between books).') +
      card('Mixture of Bernoullis', td('p(x\\mid z=k)=\\prod_{d=1}^D\\mu_{kd}^{x_d}(1-\\mu_{kd})^{1-x_d}'),
        'Given the cluster, the binary features are independent, so their probabilities multiply. Each cluster is a prototype of “how likely is each feature to be on”.',
        'Binary data: purchases, binary images, presence/absence. EM is identical in shape: ' + tx('r_{nk}\\propto\\pi_k\\prod_d\\cdots') + ', ' + tx('\\mu_{kd}=\\sum_n r_{nk}x_{nd}/N_k') + '.',
        'Using ' + tx('\\mu_{kd}') + ' for a 0 (should be ' + tx('1-\\mu_{kd}') + '); probabilities of exactly 0 or 1 (one unseen pattern gives likelihood 0; use a Beta prior).') +
      card('Graph Laplacian', td('L=D-W,\\qquad f^\\top Lf=\\tfrac12\\sum_{i,j}w_{ij}(f_i-f_j)^2\\ \\ge 0'),
        tx('D=\\text{diag}(d_i)') + ' with ' + tx('d_i=\\sum_jw_{ij}') + '. The quadratic form measures how much ' + tx('f') + ' changes across strong edges. Rows sum to 0, so ' + tx('L\\mathbf1=0') + '.',
        'Number of zero eigenvalues = number of connected components; their eigenvectors are constant on each component (indicator vectors).',
        'Forgetting the ½ (or summing over ' + tx('i<j') + ' and keeping it); putting ' + tx('w_{ii}') + ' on the diagonal; expecting one zero eigenvalue when the graph is disconnected.') +
      card('Normalized Laplacians', td('L_{\\text{sym}}=I-D^{-1/2}WD^{-1/2},\\qquad L_{\\text{rw}}=I-D^{-1}W=I-P'),
        'Same eigenvalues; eigenvectors related by ' + tx('v=D^{-1/2}u') + '. ' + tx('(L_{\\text{sym}})_{ij}=-w_{ij}/\\sqrt{d_id_j}') + '. ' + tx('P') + ' is the random-walk transition matrix.',
        'Spectral clustering (NJW): take the K smallest eigenvectors of ' + tx('L_{\\text{sym}}') + ' as columns of ' + tx('U') + ', normalize each row, run K-means on the rows.',
        'Running K-means on the columns; skipping row normalization with ' + tx('L_{\\text{sym}}') + '; using the largest eigenvectors of L (largest are for ' + tx('W') + ' or ' + tx('P') + ', smallest for L).') +
      card('Cuts', td('\\text{cut}(A,B)=\\sum_{i\\in A,j\\in B}w_{ij},\\qquad \\text{vol}(A)=\\sum_{i\\in A}d_i') + td('\\text{Ncut}(A_1..A_K)=\\tfrac12\\sum_k\\frac{\\text{cut}(A_k,\\bar A_k)}{\\text{vol}(A_k)}'),
        'Min cut likes chopping off one weakly attached node. Dividing by volume makes tiny sides expensive, so Ncut prefers balanced, internally dense groups. Relaxing the discrete Ncut problem gives the Laplacian eigenvectors.',
        'Explaining why spectral clustering uses normalized Laplacians; evaluating a partition of a graph.',
        'Using set size instead of volume; forgetting that cut counts only edges that cross.') +
      card('Random-walk view', td('P(\\text{leave }A\\mid\\text{in }A)=\\frac{\\text{cut}(A,\\bar A)}{\\text{vol}(A)},\\quad \\pi_i=\\frac{d_i}{\\text{vol}(V)}'),
        'A walker that follows edge weights stays a long time inside a good cluster. Ncut = average escape probability of the sides, so minimizing Ncut finds sets the walk rarely leaves. Spectral clustering ≈ kernel PCA on a graph kernel built from ' + tx('W') + '.',
        'Building intuition for what the eigenvectors capture; diffusion maps; PageRank-like reasoning.',
        'Using ' + tx('W') + ' rows as probabilities without dividing by ' + tx('d_i') + '.') +
      card('Biclustering', td('p(x_{ij}\\mid r_i=k,\\,c_j=l)=p(x_{ij}\\mid\\theta_{kl})'),
        'Cluster rows and columns jointly; each (row group, column group) block has its own parameter. Reordering by cluster reveals a checkerboard. Nested partitioning (crosscat) lets different column groups induce different row partitions.',
        'Users × items, genes × conditions: when a group of rows is coherent only on a subset of columns.',
        'Clustering rows on all columns and hoping the column structure appears; forgetting it is fitted by alternating (like EM), so it has local optima.') +
      '</div>' +
      '<div class="card"><h3>Which algorithm?</h3><div class="tablewrap"><table class="data cmp"><tr><th>Data looks like…</th><th>Use</th><th>Why</th></tr>' +
      '<tr><td>Round, similar-size blobs</td><td>K-means</td><td>Cheapest; its assumptions hold.</td></tr>' +
      '<tr><td>Stretched, tilted, unequal or overlapping blobs</td><td>GMM (full or tied)</td><td>Covariances model shape; soft responsibilities in overlaps.</td></tr>' +
      '<tr><td>Rings, moons, manifolds; clusters = connected regions</td><td>Spectral clustering</td><td>Uses connectivity, not distance to a center.</td></tr>' +
      '<tr><td>Binary features</td><td>Mixture of Bernoullis</td><td>Same EM, product of Bernoullis.</td></tr>' +
      '<tr><td>Matrix whose row groups depend on column groups</td><td>Biclustering</td><td>Clusters both axes jointly.</td></tr>' +
      '</table></div></div>');
  });
})();
