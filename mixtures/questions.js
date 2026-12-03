/* ============================================================================
   Mixtures & Spectral Lab: practice bank (no DOM). Every numeric key is computed
   with model.js, so the answers cannot drift from the math on the page.

   build(M) -> [{ id, mod, topic, type, prompt, hints[], steps[], ... }]
     type 'mc'      options[], correct
     type 'num'     answer, tol
     type 'derive'  self-graded: hints, then the full derivation in steps
     type 'predict' options[], correct, run(M) -> html computed live after answering
   ========================================================================= */
(function (root) {
  'use strict';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function tx(s) { return '<span class="tex" data-tex="' + esc(s) + '"></span>'; }
  function td(s) { return '<div class="tex-block" data-tex="' + esc(s) + '"></div>'; }
  function r4(x) { return (Math.round(x * 1e4) / 1e4).toString(); }
  function r3(x) { return (Math.round(x * 1e3) / 1e3).toString(); }

  function build(M) {
    var Q = [], id = 0;
    function add(q) { q.id = ++id; Q.push(q); }

    /* =============================================================== M1 */
    add({ mod: 'm1', topic: 'Concepts', type: 'mc',
      prompt: '<p>K-means assigns each point to its nearest centroid. What shape is the boundary between two K-means clusters?</p>',
      options: ['A straight line (the perpendicular bisector of the two centroids)', 'An ellipse around each centroid', 'A curve that follows the density of the data', 'A circle whose radius is the cluster variance'],
      correct: 0,
      hints: ['Write the condition ' + tx('\\|x-\\mu_1\\|^2 = \\|x-\\mu_2\\|^2') + ' and expand both sides.', 'The ' + tx('\\|x\\|^2') + ' terms cancel. What is left is linear in ' + tx('x') + '.'],
      steps: ['Boundary: ' + tx('\\|x-\\mu_1\\|^2=\\|x-\\mu_2\\|^2') + '.',
        'Expand: ' + tx('\\|x\\|^2-2\\mu_1^\\top x+\\|\\mu_1\\|^2=\\|x\\|^2-2\\mu_2^\\top x+\\|\\mu_2\\|^2') + '.',
        'Cancel ' + tx('\\|x\\|^2') + ': ' + tx('2(\\mu_2-\\mu_1)^\\top x = \\|\\mu_2\\|^2-\\|\\mu_1\\|^2') + ', a hyperplane (a line in 2-D) perpendicular to ' + tx('\\mu_2-\\mu_1') + ' through the midpoint.',
        'So K-means cells are convex polygons (a Voronoi diagram). It cannot carve out a ring or a crescent.'] });
    add({ mod: 'm1', topic: 'Concepts', type: 'mc',
      prompt: '<p>Which data set does a Gaussian mixture handle well but spectral clustering with a small bandwidth and K-means both find hard?</p>',
      options: ['Two heavily overlapping elliptical clusters', 'Two concentric circles', 'Two interlocking moons', 'Three well-separated round blobs'],
      correct: 0,
      hints: ['Spectral clustering needs a gap in connectivity. Does overlapping data have one?', 'A GMM can say “this point is 60% cluster 1” and can model stretched shapes.'],
      steps: ['Overlapping clusters have no low-density gap, so the similarity graph is one connected lump; spectral clustering has nothing to cut.',
        'K-means draws a straight bisector and ignores the different shapes.',
        'A GMM models each cluster’s covariance and gives soft responsibilities in the overlap, which is the honest answer there.',
        'Circles and moons are the opposite case: connectivity is clear but the shapes are not Gaussian, so spectral wins.'] });
    var circ = M.makeData('circles', 7);
    add({ mod: 'm1', topic: 'Predict', type: 'predict',
      prompt: '<p>Predict before you run: K-means with K = 2 on the concentric-circles data (' + circ.X.length + ' points). What accuracy (best label matching against the true rings) do you expect?</p>',
      options: ['About 100%', 'Roughly 50–65%', 'Exactly 0%', 'About 90%'],
      correct: 1,
      hints: ['Both rings share the same center. Where would the two centroids end up?', 'Any straight line through the middle splits both rings in half.'],
      steps: ['By symmetry both rings are centered at the origin, so each centroid sits on one side of the origin.',
        'The bisector is a line through the middle, which cuts each ring in two. Each cluster gets half of each ring.',
        'Best matching then scores about half right, somewhat above 50% only because the rings have different sizes.'],
      run: function (M2) {
        var km = M2.kmeans(circ.X, 2, { seed: 4 }), sp = M2.spectral(circ.X, 2, { sigma: 0.35, knn: 10 });
        return 'K-means accuracy: <b>' + (100 * M2.matchAccuracy(km.z, circ.y, 2)).toFixed(1) + '%</b>. Spectral clustering (σ = 0.35, 10-NN graph): <b>' + (100 * M2.matchAccuracy(sp.z, circ.y, 2)).toFixed(1) + '%</b>.';
      } });

    /* =============================================================== M2 */
    var P1 = { pi: [0.6, 0.4], mu: [0, 3], v: [1, 1] }, x1 = 1;
    var E1 = M.gmm1E([x1], P1);
    add({ mod: 'm2', topic: 'Responsibilities', type: 'num',
      prompt: '<p>A 1-D mixture has ' + tx('\\pi=(0.6,\\,0.4)') + ', ' + tx('\\mu=(0,\\,3)') + ', ' + tx('\\sigma^2=(1,\\,1)') + '. Compute the responsibility ' + tx('r_{1} = p(z=1\\mid x=1)') + ' (4 decimals).</p>',
      answer: E1.R[0][0], tol: 5e-4,
      hints: ['Numerator for component k: ' + tx('\\pi_k\\,\\mathcal N(1\\mid\\mu_k,1)') + '. The ' + tx('1/\\sqrt{2\\pi}') + ' factor is shared and cancels.',
        'Component 1: ' + tx('0.6\\,e^{-1/2}') + '. Component 2: ' + tx('0.4\\,e^{-4/2}') + '.'],
      steps: [tx('\\mathcal N(1\\mid 0,1)=\\tfrac{1}{\\sqrt{2\\pi}}e^{-1/2}=' + r4(M.npdf(1, 0, 1))) + ', ' + tx('\\mathcal N(1\\mid 3,1)=\\tfrac{1}{\\sqrt{2\\pi}}e^{-2}=' + r4(M.npdf(1, 3, 1))) + '.',
        'Numerators: ' + tx('0.6\\times' + r4(M.npdf(1, 0, 1)) + '=' + r4(E1.num[0][0])) + ' and ' + tx('0.4\\times' + r4(M.npdf(1, 3, 1)) + '=' + r4(E1.num[0][1])) + '.',
        'Denominator (the mixture density at 1): ' + tx('p(1)=' + r4(E1.den[0])) + '.',
        tx('r_1=' + r4(E1.num[0][0]) + '/' + r4(E1.den[0]) + '=' + r4(E1.R[0][0])) + '. The point is 1 unit from ' + tx('\\mu_1') + ' and 2 from ' + tx('\\mu_2') + ', and the prior also favors component 1.'] });
    add({ mod: 'm2', topic: 'Responsibilities', type: 'num',
      prompt: '<p>Same mixture as the previous question. What is the mixture density ' + tx('p(x=1)=\\sum_k \\pi_k\\mathcal N(1\\mid\\mu_k,\\sigma_k^2)') + '? (4 decimals)</p>',
      answer: E1.den[0], tol: 5e-4,
      hints: ['It is exactly the denominator of the responsibility.'],
      steps: [tx('p(1)=0.6\\,\\mathcal N(1|0,1)+0.4\\,\\mathcal N(1|3,1)=' + r4(E1.num[0][0]) + '+' + r4(E1.num[0][1]) + '=' + r4(E1.den[0])) + '.',
        'Why weight then sum: to generate a point you first pick a component with probability ' + tx('\\pi_k') + ', then draw from it. The sum rule adds the probability of every route to the same x.'] });
    add({ mod: 'm2', topic: 'Concepts', type: 'mc',
      prompt: '<p>Why must the mixture weights satisfy ' + tx('\\sum_k\\pi_k = 1') + '?</p>',
      options: ['So that ' + tx('p(x)') + ' integrates to 1: each Gaussian integrates to 1, so the mixture integrates to ' + tx('\\sum_k\\pi_k') + '.', 'So that the responsibilities are positive', 'So the covariance matrices stay positive definite', 'It is only a convention; any positive weights work'],
      correct: 0,
      hints: ['Integrate ' + tx('\\sum_k \\pi_k\\mathcal N(x|\\mu_k,\\Sigma_k)') + ' over all x and swap sum and integral.'],
      steps: [tx('\\int p(x)\\,dx=\\sum_k\\pi_k\\int\\mathcal N(x|\\mu_k,\\Sigma_k)\\,dx=\\sum_k\\pi_k\\cdot 1') + '.',
        'For a density this must equal 1, so ' + tx('\\sum_k\\pi_k=1') + '. The weights are also the prior ' + tx('p(z=k)') + ', a probability distribution over components.'] });

    /* =============================================================== M3 */
    var xs = [1, 2, 4, 5], Rm = [[0.9, 0.1], [0.8, 0.2], [0.2, 0.8], [0.1, 0.9]], Pm = M.gmm1M(xs, Rm);
    add({ mod: 'm3', topic: 'EM by hand', type: 'num',
      prompt: '<p>M-step. Data ' + tx('x=(1,2,4,5)') + ' with responsibilities for cluster 1 of ' + tx('r_{\\cdot 1}=(0.9,\\,0.8,\\,0.2,\\,0.1)') + '. Compute the new ' + tx('\\mu_1') + '.</p>',
      answer: Pm.mu[0], tol: 5e-4,
      hints: ['First ' + tx('N_1=\\sum_n r_{n1}') + '.', tx('\\mu_1=\\frac{1}{N_1}\\sum_n r_{n1}x_n') + ': a weighted average.'],
      steps: [tx('N_1=0.9+0.8+0.2+0.1=' + r4(Pm.Nk[0])) + '.',
        tx('\\sum_n r_{n1}x_n=0.9(1)+0.8(2)+0.2(4)+0.1(5)=' + r4(Pm.mu[0] * Pm.Nk[0])) + '.',
        tx('\\mu_1=' + r4(Pm.mu[0] * Pm.Nk[0]) + '/' + r4(Pm.Nk[0]) + '=' + r4(Pm.mu[0])) + '. The mean is pulled toward 1 and 2, which cluster 1 owns most strongly.'] });
    add({ mod: 'm3', topic: 'EM by hand', type: 'num',
      prompt: '<p>Same data and responsibilities. Compute the new variance ' + tx('\\sigma_1^2') + ' (use the new ' + tx('\\mu_1') + '; 4 decimals).</p>',
      answer: Pm.v[0], tol: 5e-4,
      hints: [tx('\\sigma_1^2=\\frac1{N_1}\\sum_n r_{n1}(x_n-\\mu_1)^2') + '.', 'Use ' + tx('\\mu_1=' + r4(Pm.mu[0])) + ' and ' + tx('N_1=' + r4(Pm.Nk[0])) + '.'],
      steps: ['Squared deviations from ' + tx('\\mu_1=' + r4(Pm.mu[0])) + ': ' + xs.map(function (x) { return tx('(' + x + '-' + r3(Pm.mu[0]) + ')^2=' + r4((x - Pm.mu[0]) * (x - Pm.mu[0]))); }).join(', ') + '.',
        'Weighted sum: ' + tx(xs.map(function (x, n) { return Rm[n][0] + '\\times' + r4((x - Pm.mu[0]) * (x - Pm.mu[0])); }).join('+') + '=' + r4(Pm.v[0] * Pm.Nk[0])) + '.',
        'Divide by ' + tx('N_1') + ': ' + tx('\\sigma_1^2=' + r4(Pm.v[0])) + '.'] });
    add({ mod: 'm3', topic: 'EM by hand', type: 'num',
      prompt: '<p>Same data and responsibilities. Compute the new mixture weight ' + tx('\\pi_1') + '.</p>',
      answer: Pm.pi[0], tol: 5e-4,
      hints: [tx('\\pi_k=N_k/N') + '.'],
      steps: [tx('\\pi_1=N_1/N=' + r4(Pm.Nk[0]) + '/4=' + r4(Pm.pi[0])) + '. It is the share of the data that cluster 1 is responsible for, counted fractionally.'] });
    add({ mod: 'm3', topic: 'Derivations', type: 'derive',
      prompt: '<p>Derive the M-step update for ' + tx('\\mu_k') + ' by maximizing the expected complete-data log-likelihood ' + tx('Q(\\theta)=\\sum_n\\sum_k r_{nk}\\left[\\log\\pi_k+\\log\\mathcal N(x_n|\\mu_k,\\Sigma_k)\\right]') + '.</p>',
      hints: ['Only the terms containing ' + tx('\\mu_k') + ' matter: ' + tx('-\\tfrac12\\sum_n r_{nk}(x_n-\\mu_k)^\\top\\Sigma_k^{-1}(x_n-\\mu_k)') + '.',
        'Use ' + tx('\\nabla_\\mu (x-\\mu)^\\top A(x-\\mu) = -2A(x-\\mu)') + ' for symmetric ' + tx('A') + '.',
        'Set the gradient to zero and multiply by ' + tx('\\Sigma_k') + '.'],
      steps: ['Terms with ' + tx('\\mu_k') + ': ' + tx('Q_k(\\mu_k)=-\\tfrac12\\sum_n r_{nk}(x_n-\\mu_k)^\\top\\Sigma_k^{-1}(x_n-\\mu_k)+\\text{const}') + '.',
        'Gradient: ' + tx('\\nabla_{\\mu_k}Q=\\sum_n r_{nk}\\Sigma_k^{-1}(x_n-\\mu_k)') + '.',
        'Set to 0 and multiply on the left by ' + tx('\\Sigma_k') + ': ' + tx('\\sum_n r_{nk}x_n-\\big(\\sum_n r_{nk}\\big)\\mu_k=0') + '.',
        'So ' + tx('\\mu_k=\\frac{\\sum_n r_{nk}x_n}{\\sum_n r_{nk}}=\\frac{1}{N_k}\\sum_n r_{nk}x_n') + '. The objective is concave in ' + tx('\\mu_k') + ' (negative-definite Hessian ' + tx('-N_k\\Sigma_k^{-1}') + '), so this is the maximum.'] });
    add({ mod: 'm3', topic: 'Derivations', type: 'derive',
      prompt: '<p>Derive ' + tx('\\pi_k = N_k/N') + ' from ' + tx('Q') + '. Why do you need a Lagrange multiplier?</p>',
      hints: ['The weights must satisfy ' + tx('\\sum_k\\pi_k=1') + '. Without the constraint the objective grows without bound as ' + tx('\\pi_k\\to\\infty') + '.',
        'Maximize ' + tx('\\sum_k N_k\\log\\pi_k+\\lambda(1-\\sum_k\\pi_k)') + '.'],
      steps: ['Terms with ' + tx('\\pi') + ': ' + tx('\\sum_n\\sum_k r_{nk}\\log\\pi_k=\\sum_k N_k\\log\\pi_k') + '.',
        'Lagrangian: ' + tx('\\mathcal L=\\sum_k N_k\\log\\pi_k+\\lambda\\big(1-\\sum_k\\pi_k\\big)') + '.',
        tx('\\partial\\mathcal L/\\partial\\pi_k=N_k/\\pi_k-\\lambda=0\\Rightarrow\\pi_k=N_k/\\lambda') + '.',
        'Sum over k: ' + tx('1=\\sum_k N_k/\\lambda=N/\\lambda') + ', so ' + tx('\\lambda=N') + ' and ' + tx('\\pi_k=N_k/N') + '.'] });
    var Xo = M.makeData('overlap', 3).X;
    add({ mod: 'm3', topic: 'Predict', type: 'predict',
      prompt: '<p>Predict: you run 40 EM iterations on a 2-D GMM from a deliberately bad initialization. Can the log-likelihood ever go <b>down</b> from one iteration to the next?</p>',
      options: ['No. Each EM iteration never decreases ' + tx('\\ell(\\theta)') + '.', 'Yes, often, when the initialization is bad.', 'Yes, but only in the first iteration.', 'Only when K is larger than the true number of clusters.'],
      correct: 0,
      hints: ['The E-step makes the lower bound touch ' + tx('\\ell') + ' at the current ' + tx('\\theta') + '. The M-step raises the bound.'],
      steps: ['E-step: with ' + tx('q(z_n)=p(z_n|x_n,\\theta^{t})') + ' the bound equals ' + tx('\\ell(\\theta^t)') + '.',
        'M-step: ' + tx('\\theta^{t+1}') + ' maximizes the bound, so bound' + tx('(\\theta^{t+1})\\ge') + ' bound' + tx('(\\theta^t)=\\ell(\\theta^t)') + '.',
        'The bound is always below ' + tx('\\ell') + ', so ' + tx('\\ell(\\theta^{t+1})\\ge\\text{bound}(\\theta^{t+1})\\ge\\ell(\\theta^t)') + '. Bad starts can reach a worse local optimum, but each step still climbs.'],
      run: function (M2) {
        var P = M2.gmmInit(Xo, 2, 'bad', 1), lls = [], worst = Infinity;
        for (var t = 0; t < 40; t++) { var E = M2.gmmE(Xo, P); lls.push(E.ll); P = M2.gmmM(Xo, E.R, {}, P); }
        for (t = 1; t < lls.length; t++) worst = Math.min(worst, lls[t] - lls[t - 1]);
        return 'ℓ went from <b>' + lls[0].toFixed(2) + '</b> to <b>' + lls[lls.length - 1].toFixed(2) + '</b>. Smallest change between consecutive iterations: <b>' + worst.toExponential(2) + '</b> (never negative beyond rounding).';
      } });

    /* =============================================================== M4 */
    var d1 = 1, d2 = 4, s2 = 1, rK = 1 / (1 + Math.exp(-(d2 - d1) / (2 * s2)));
    add({ mod: 'm4', topic: 'K-means limit', type: 'num',
      prompt: '<p>Two components with ' + tx('\\Sigma_k=\\sigma^2 I') + ', ' + tx('\\sigma^2=1') + ' and equal weights. A point has squared distances ' + tx('\\|x-\\mu_1\\|^2=1') + ' and ' + tx('\\|x-\\mu_2\\|^2=4') + '. Compute ' + tx('r_1') + ' (4 decimals).</p>',
      answer: rK, tol: 5e-4,
      hints: ['Equal weights and shared ' + tx('\\sigma^2I') + ': the normalizing constants cancel, leaving ' + tx('r_k\\propto\\exp(-\\|x-\\mu_k\\|^2/2\\sigma^2)') + '.',
        tx('r_1=\\dfrac{1}{1+\\exp(-(d_2^2-d_1^2)/2\\sigma^2)}') + '.'],
      steps: [tx('r_1=\\dfrac{e^{-1/2}}{e^{-1/2}+e^{-4/2}}=\\dfrac{1}{1+e^{-(4-1)/2}}=\\dfrac1{1+e^{-1.5}}=' + r4(rK)) + '.',
        'Shrink ' + tx('\\sigma^2') + ' to 0.1 and the exponent becomes ' + tx('-15') + ', so ' + tx('r_1\\approx 1') + ': the soft assignment hardens into the K-means rule “nearest centroid wins”.'] });
    add({ mod: 'm4', topic: 'Derivations', type: 'derive',
      prompt: '<p>Show that if ' + tx('\\Sigma_k=\\sigma^2I') + ' and ' + tx('\\pi_k=1/K') + ', then ' + tx('\\arg\\max_k r_{nk}=\\arg\\min_k\\|x_n-\\mu_k\\|^2') + ', and that as ' + tx('\\sigma\\to0') + ' the responsibilities become one-hot.</p>',
      hints: ['Take logs of the numerator ' + tx('\\pi_k\\mathcal N(x|\\mu_k,\\sigma^2I)') + ' and expand the Gaussian.', 'Which terms do not depend on k?', 'Divide numerator and denominator by the largest term.'],
      steps: [tx('\\log\\big[\\pi_k\\mathcal N(x_n|\\mu_k,\\sigma^2I)\\big]=\\log\\tfrac1K-\\tfrac D2\\log(2\\pi\\sigma^2)-\\tfrac{1}{2\\sigma^2}\\|x_n-\\mu_k\\|^2') + '.',
        'The first two terms are the same for every k, so maximizing over k is the same as minimizing ' + tx('\\|x_n-\\mu_k\\|^2') + '. The denominator of ' + tx('r_{nk}') + ' does not depend on k either.',
        'Let ' + tx('k^*') + ' be the closest centroid. Then ' + tx('r_{nk}=\\dfrac{\\exp(-\\|x_n-\\mu_k\\|^2/2\\sigma^2)}{\\sum_j\\exp(-\\|x_n-\\mu_j\\|^2/2\\sigma^2)}=\\dfrac{\\exp(-(d_k^2-d_{k^*}^2)/2\\sigma^2)}{\\sum_j\\exp(-(d_j^2-d_{k^*}^2)/2\\sigma^2)}') + '.',
        'For ' + tx('k\\ne k^*') + ', ' + tx('d_k^2-d_{k^*}^2>0') + ' (assuming no ties), so each such exponential goes to 0 as ' + tx('\\sigma\\to0') + '. The ' + tx('k^*') + ' term is ' + tx('e^0=1') + '. Hence ' + tx('r_{nk}\\to\\mathbb I(k=k^*)') + '.',
        'With hard responsibilities the M-step mean ' + tx('\\mu_k=\\sum_n r_{nk}x_n/N_k') + ' is the centroid of the points assigned to k: exactly the K-means update.'] });
    add({ mod: 'm4', topic: 'Concepts', type: 'mc',
      prompt: '<p>You run EM with hard assignments and equal weights, but <i>full</i> covariances. What does this algorithm minimize, compared with K-means?</p>',
      options: ['A sum of Mahalanobis distances plus log-determinant penalties, so clusters can be elliptical: it is not K-means', 'Exactly the K-means distortion', 'The normalized cut', 'Nothing: it does not converge'],
      correct: 0,
      hints: ['Write ' + tx('-\\log\\mathcal N(x|\\mu_k,\\Sigma_k)') + ' when ' + tx('\\Sigma_k') + ' is not ' + tx('\\sigma^2I') + '.'],
      steps: [tx('-\\log\\mathcal N(x|\\mu_k,\\Sigma_k)=\\tfrac12(x-\\mu_k)^\\top\\Sigma_k^{-1}(x-\\mu_k)+\\tfrac12\\log|\\Sigma_k|+\\text{const}') + '.',
        'Hard assignment picks the k with the smallest Mahalanobis distance plus ' + tx('\\tfrac12\\log|\\Sigma_k|') + '. This is “classification EM”; only with ' + tx('\\Sigma_k=\\sigma^2I') + ' does it reduce to Euclidean distance and K-means.'] });

    /* =============================================================== M5 */
    var S5 = [[2, 1], [1, 2]], e5 = M.eig2(S5);
    add({ mod: 'm5', topic: 'Covariance', type: 'num',
      prompt: '<p>Let ' + tx('\\Sigma=\\begin{bmatrix}2&1\\\\1&2\\end{bmatrix}') + '. What is the <b>largest</b> eigenvalue?</p>',
      answer: e5.vals[0], tol: 1e-3,
      hints: ['Solve ' + tx('\\det(\\Sigma-\\lambda I)=(2-\\lambda)^2-1=0') + '.'],
      steps: [tx('(2-\\lambda)^2=1\\Rightarrow\\lambda=2\\pm1') + ', so ' + tx('\\lambda_1=3,\\ \\lambda_2=1') + '.',
        'Eigenvector for 3: ' + tx('(1,1)/\\sqrt2') + ', so the long axis points at 45°. Its half-length at the 1-σ contour is ' + tx('\\sqrt3\\approx1.732') + '; the short axis is ' + tx('\\sqrt1=1') + '.'] });
    add({ mod: 'm5', topic: 'Covariance', type: 'mc',
      prompt: '<p>Which matrix is <b>not</b> a valid covariance matrix?</p>',
      options: [tx('\\begin{bmatrix}1&2\\\\2&1\\end{bmatrix}'), tx('\\begin{bmatrix}4&1\\\\1&1\\end{bmatrix}'), tx('\\begin{bmatrix}1&0\\\\0&9\\end{bmatrix}'), tx('\\begin{bmatrix}2&-1\\\\-1&2\\end{bmatrix}')],
      correct: 0,
      hints: ['A 2×2 covariance must be symmetric with positive diagonal and positive determinant (positive definite).'],
      steps: ['Determinants: ' + tx('1-4=-3') + ', ' + tx('4-1=3') + ', ' + tx('9') + ', ' + tx('4-1=3') + '.',
        'The first has a negative determinant: eigenvalues ' + tx('3') + ' and ' + tx('-1') + '. A negative variance along ' + tx('(1,-1)/\\sqrt2') + ' is impossible. Equivalently its correlation would be ' + tx('2/\\sqrt{1\\cdot1}=2>1') + '.'] });
    add({ mod: 'm5', topic: 'Model selection', type: 'num',
      prompt: '<p>How many free parameters does a GMM with ' + tx('K=3') + ' components and <b>full</b> covariances have in ' + tx('D=2') + ' dimensions?</p>',
      answer: M.nParams(3, 2, 'full'), tol: 0.01,
      hints: ['Weights: ' + tx('K-1') + ' (they sum to 1). Means: ' + tx('KD') + '. Each full covariance: ' + tx('D(D+1)/2') + '.'],
      steps: ['Weights ' + tx('3-1=2') + '; means ' + tx('3\\times2=6') + '; covariances ' + tx('3\\times3=9') + '.',
        'Total ' + tx('2+6+9=' + M.nParams(3, 2, 'full')) + '. Compare diagonal ' + M.nParams(3, 2, 'diag') + ', spherical ' + M.nParams(3, 2, 'spherical') + ', tied ' + M.nParams(3, 2, 'tied') + '.'] });

    /* =============================================================== M6 */
    add({ mod: 'm6', topic: 'Label switching', type: 'num',
      prompt: '<p>A mixture with ' + tx('K=4') + ' distinct components. How many different parameter vectors give exactly the same likelihood because of label switching?</p>',
      answer: 24, tol: 0.01,
      hints: ['Any relabelling (permutation) of the components leaves ' + tx('\\sum_k\\pi_k\\mathcal N(x|\\mu_k,\\Sigma_k)') + ' unchanged.'],
      steps: ['Sums do not care about order, so every one of the ' + tx('K!') + ' permutations of (component labels) gives the same ' + tx('p(x|\\theta)') + '.',
        tx('4!=24') + '. The likelihood (and, with a symmetric prior, the posterior) has 24 identical modes.'] });
    add({ mod: 'm6', topic: 'Label switching', type: 'mc',
      prompt: '<p>An MCMC sampler for a 2-component mixture with true means −2 and +2 mixes well, so it visits both labellings equally. You average the posterior samples of ' + tx('\\mu_1') + '. What do you get?</p>',
      options: ['About 0: the average of the two modes, which is not a good value for either component', 'About −2', 'About +2', 'The posterior mean is undefined, so the sampler crashes'],
      correct: 0,
      hints: ['Half the samples say ' + tx('\\mu_1\\approx-2') + ', half say ' + tx('\\mu_1\\approx+2') + '.'],
      steps: ['The marginal posterior of ' + tx('\\mu_1') + ' is bimodal and symmetric: half its mass near −2, half near +2.',
        'Its mean is ≈ 0, a value where there is no data. The fix in 1-D: impose ' + tx('\\mu_1<\\mu_2') + ' (sort each sample) before averaging, or summarize label-invariant quantities like the predictive density.'] });
    add({ mod: 'm6', topic: 'Model selection', type: 'num',
      prompt: '<p>A model has lppd = −160.0 and ' + tx('p_{\\text{WAIC}}=6.5') + '. Compute WAIC on the deviance scale, ' + tx('\\text{WAIC}=-2(\\text{lppd}-p_{\\text{WAIC}})') + '.</p>',
      answer: -2 * (-160 - 6.5), tol: 0.01,
      hints: ['Subtract the complexity penalty from the fit term first.'],
      steps: [tx('\\text{lppd}-p_{\\text{WAIC}}=-160-6.5=-166.5') + '.', tx('\\text{WAIC}=-2(-166.5)=333') + '. Lower is better on this scale.'] });
    add({ mod: 'm6', topic: 'Model selection', type: 'mc',
      prompt: '<p>Why can’t you choose K by maximizing the training log-likelihood of the MLE?</p>',
      options: ['It never decreases as K grows (a bigger mixture can copy a smaller one), so it always picks the largest K', 'It always picks K = 1', 'Because of label switching', 'Because EM does not compute it'],
      correct: 0,
      hints: ['Can a 4-component mixture represent every 3-component mixture?'],
      steps: ['Set one weight to 0 (or duplicate a component) and a K+1 mixture reproduces any K mixture, so the best ' + tx('\\ell') + ' is non-decreasing in K.',
        'Worse, a component can collapse onto one point (' + tx('\\sigma\\to0') + ') and send ' + tx('\\ell\\to\\infty') + '. We need a penalty for complexity: marginal likelihood, BIC, WAIC or held-out likelihood.'] });

    /* =============================================================== M7 */
    var mu7 = [0.9, 0.2, 0.7], x7 = [1, 0, 1], b7 = M.bernLik(x7, mu7);
    add({ mod: 'm7', topic: 'Bernoulli', type: 'num',
      prompt: '<p>A Bernoulli component has ' + tx('\\mu=(0.9,\\,0.2,\\,0.7)') + '. Compute ' + tx('p(x\\mid\\mu)') + ' for ' + tx('x=(1,0,1)') + '.</p>',
      answer: b7.lik, tol: 5e-4,
      hints: ['Each feature contributes ' + tx('\\mu_d') + ' if ' + tx('x_d=1') + ' and ' + tx('1-\\mu_d') + ' if ' + tx('x_d=0') + '.', 'Multiply the three factors: features are conditionally independent given the cluster.'],
      steps: ['Factors: ' + tx('0.9,\\ 1-0.2=0.8,\\ 0.7') + '.', tx('p(x|\\mu)=0.9\\times0.8\\times0.7=' + r4(b7.lik)) + '.'] });
    var Pb = { pi: [0.5, 0.5], mu: [[0.9, 0.2, 0.7], [0.1, 0.6, 0.3]] }, Eb = M.bmmE([x7], Pb);
    add({ mod: 'm7', topic: 'Bernoulli', type: 'num',
      prompt: '<p>Add a second component ' + tx('\\mu_2=(0.1,\\,0.6,\\,0.3)') + ' with equal weights. What is the responsibility of component 1 for ' + tx('x=(1,0,1)') + '? (4 decimals)</p>',
      answer: Eb.R[0][0], tol: 5e-4,
      hints: ['Component 2 likelihood: ' + tx('0.1\\times(1-0.6)\\times0.3') + '.', 'Equal weights cancel: ' + tx('r_1=L_1/(L_1+L_2)') + '.'],
      steps: [tx('L_1=0.504') + ', ' + tx('L_2=0.1\\times0.4\\times0.3=' + r4(M.bernLik(x7, Pb.mu[1]).lik)) + '.',
        tx('r_1=0.504/(0.504+' + r4(M.bernLik(x7, Pb.mu[1]).lik) + ')=' + r4(Eb.R[0][0])) + '. Same formula as a GMM, with a product of Bernoullis in place of the Gaussian.'] });

    /* =============================================================== M8 */
    /* graph: triangle 0-1-2 (weights 1, 1, 2) plus edge 3-4 (weight 3), node 5 isolated */
    var Wg = M.zeros(6, 6); function e(i, j, v) { Wg[i][j] = Wg[j][i] = v; }
    e(0, 1, 1); e(1, 2, 1); e(0, 2, 2); e(3, 4, 3);
    var Lg = M.laplacian(Wg), Eg = M.eigSym(Lg), nz = Eg.vals.filter(function (v) { return Math.abs(v) < 1e-9; }).length;
    add({ mod: 'm8', topic: 'Laplacian', type: 'num',
      prompt: '<p>A graph on 6 nodes has edges ' + tx('w_{12}=1,\\ w_{23}=1,\\ w_{13}=2,\\ w_{45}=3') + ' and node 6 has no edges. How many eigenvalues of ' + tx('L=D-W') + ' equal 0?</p>',
      answer: nz, tol: 0.01,
      hints: ['Count connected components. Does an isolated node count?'],
      steps: ['Components: {1,2,3}, {4,5}, {6}. That is ' + M.components(Wg).count + '.',
        'For each component the indicator vector ' + tx('\\mathbf 1_A') + ' satisfies ' + tx('L\\mathbf 1_A=0') + ' (an isolated node has a zero row in L). So 0 has multiplicity ' + nz + '. Computed eigenvalues: ' + Eg.vals.map(function (v) { return r3(Math.abs(v) < 1e-9 ? 0 : v); }).join(', ') + '.'] });
    add({ mod: 'm8', topic: 'Laplacian', type: 'num',
      prompt: '<p>Same graph. What is the diagonal entry ' + tx('L_{11}') + ' (node 1)?</p>',
      answer: Lg[0][0], tol: 1e-6,
      hints: [tx('L_{ii}=d_i-w_{ii}=d_i') + ', the weighted degree.'],
      steps: [tx('d_1=w_{12}+w_{13}=1+2=3') + ', so ' + tx('L_{11}=3') + '. Off-diagonals are ' + tx('-w_{ij}') + ', so every row of L sums to 0.'] });
    var f8 = [1, 2, 4], W3 = [[0, 1, 2], [1, 0, 1], [2, 1, 0]], qf = M.quadForm(W3, f8);
    add({ mod: 'm8', topic: 'Laplacian', type: 'num',
      prompt: '<p>Triangle with ' + tx('w_{12}=1,\\ w_{23}=1,\\ w_{13}=2') + ' and ' + tx('f=(1,2,4)') + '. Compute ' + tx('f^\\top L f') + '.</p>',
      answer: qf.byMatrix, tol: 1e-6,
      hints: ['Use the identity ' + tx('f^\\top Lf=\\sum_{i<j}w_{ij}(f_i-f_j)^2') + ' instead of building L.'],
      steps: [tx('w_{12}(1-2)^2=1') + ', ' + tx('w_{23}(2-4)^2=4') + ', ' + tx('w_{13}(1-4)^2=18') + '.',
        'Sum: ' + tx('1+4+18=' + qf.byPairs) + '. (The ' + tx('\\tfrac12\\sum_{i,j}') + ' form counts each edge twice, hence the ½.) A big value means f changes a lot across heavy edges.'] });
    add({ mod: 'm8', topic: 'Derivations', type: 'derive',
      prompt: '<p>Prove ' + tx('f^\\top Lf=\\tfrac12\\sum_{i,j}w_{ij}(f_i-f_j)^2') + ' for ' + tx('L=D-W') + ', and conclude that L is positive semidefinite.</p>',
      hints: ['Write ' + tx('f^\\top Df=\\sum_i d_if_i^2') + ' and ' + tx('f^\\top Wf=\\sum_{i,j}w_{ij}f_if_j') + '.', 'Use ' + tx('d_i=\\sum_j w_{ij}') + ' and split ' + tx('\\sum_i d_if_i^2') + ' into two equal halves, one written with i and one with j.'],
      steps: [tx('f^\\top Lf=f^\\top Df-f^\\top Wf=\\sum_i d_if_i^2-\\sum_{i,j}w_{ij}f_if_j') + '.',
        tx('\\sum_i d_if_i^2=\\sum_{i,j}w_{ij}f_i^2=\\tfrac12\\sum_{i,j}w_{ij}f_i^2+\\tfrac12\\sum_{i,j}w_{ij}f_j^2') + ' (swap the names i, j in the second half and use ' + tx('w_{ij}=w_{ji}') + ').',
        'So ' + tx('f^\\top Lf=\\tfrac12\\sum_{i,j}w_{ij}\\big(f_i^2-2f_if_j+f_j^2\\big)=\\tfrac12\\sum_{i,j}w_{ij}(f_i-f_j)^2') + '.',
        'Every term is ' + tx('\\ge0') + ' because ' + tx('w_{ij}\\ge0') + ', so ' + tx('f^\\top Lf\\ge0') + ' for all f: L is PSD and its eigenvalues are ' + tx('\\ge0') + '.',
        'Zero iff ' + tx('f_i=f_j') + ' whenever ' + tx('w_{ij}>0') + ', that is f is constant on each connected component. Hence ' + tx('\\dim\\ker L') + ' = number of components.'] });
    var Lsym = M.laplacian(W3, 'sym');
    add({ mod: 'm8', topic: 'Laplacian', type: 'num',
      prompt: '<p>Triangle with ' + tx('w_{12}=1,\\ w_{23}=1,\\ w_{13}=2') + '. Compute the entry ' + tx('(L_{\\text{sym}})_{13}') + ' of ' + tx('L_{\\text{sym}}=I-D^{-1/2}WD^{-1/2}') + ' (4 decimals).</p>',
      answer: Lsym[0][2], tol: 5e-4,
      hints: ['Off-diagonal: ' + tx('-w_{ij}/\\sqrt{d_id_j}') + '.', tx('d_1=3,\\ d_3=3') + '.'],
      steps: [tx('d_1=1+2=3,\\ d_3=1+2=3') + '.', tx('(L_{\\text{sym}})_{13}=-2/\\sqrt{3\\cdot3}=-2/3=' + r4(Lsym[0][2])) + '.'] });
    var moons = M.makeData('moons', 7);
    add({ mod: 'm8', topic: 'Predict', type: 'predict',
      prompt: '<p>Predict: build a 10-nearest-neighbour graph (σ = 0.35) on the two-moons data. The two smallest eigenvalues of ' + tx('L_{\\text{sym}}') + ' will be…</p>',
      options: ['Both close to 0, and much smaller than the third and fourth', 'Exactly 0 and 1', 'Both large (near 1)', 'Negative'],
      correct: 0,
      hints: ['Are the moons almost disconnected in a kNN graph?', 'L_sym is PSD.'],
      steps: ['Each moon is densely connected inside, with few or no edges between them. If the graph were exactly two components there would be two zero eigenvalues.',
        'With a few weak bridges the second eigenvalue is small but positive, and there is a gap before the third: the eigengap that suggests K = 2.'],
      run: function (M2) {
        var sp = M2.spectral(moons.X, 2, { sigma: 0.35, knn: 10 });
        return 'Smallest eigenvalues of L<sub>sym</sub>: <b>' + sp.vals.slice(0, 4).map(function (v) { return Math.abs(v) < 5e-5 ? '0.0000' : v.toFixed(4); }).join(', ') + '</b>. Clustering accuracy: <b>' + (100 * M2.matchAccuracy(sp.z, moons.y, 2)).toFixed(1) + '%</b>.';
      } });

    /* =============================================================== M9 */
    /* two triangles joined by a weak edge, plus a pendant node */
    var W9 = M.zeros(7, 7); function e9(i, j, v) { W9[i][j] = W9[j][i] = v; }
    e9(0, 1, 1); e9(1, 2, 1); e9(0, 2, 1); e9(3, 4, 1); e9(4, 5, 1); e9(3, 5, 1); e9(2, 3, 0.3); e9(5, 6, 0.2);
    var zA = [0, 0, 0, 1, 1, 1, 1], nc = M.ncut(W9, zA, 2);
    var bp = M.bipartitions(W9), minCut = bp.reduce(function (a, b) { return b.cut < a.cut ? b : a; }), minN = bp.reduce(function (a, b) { return b.ncut < a.ncut ? b : a; });
    add({ mod: 'm9', topic: 'Normalized cut', type: 'num',
      prompt: '<p>Two triangles {1,2,3} and {4,5,6} (all triangle edges weight 1) are joined by ' + tx('w_{34}=0.3') + ', and a pendant node 7 hangs off node 6 with ' + tx('w_{67}=0.2') + '. For ' + tx('A=\\{1,2,3\\}') + ', compute ' + tx('\\text{Ncut}(A,\\bar A)=\\tfrac12\\left(\\frac{\\text{cut}(A,\\bar A)}{\\text{vol}(A)}+\\frac{\\text{cut}(\\bar A,A)}{\\text{vol}(\\bar A)}\\right)') + ' (4 decimals).</p>',
      answer: nc.ncut, tol: 5e-4,
      hints: ['cut(A, Ā) is just the bridge weight.', 'vol(A) = sum of the degrees of 1, 2, 3: ' + tx('2+2+2.3') + '.', 'vol(Ā) = ' + tx('2.3+2+2.2+0.2') + '.'],
      steps: [tx('\\text{cut}(A,\\bar A)=w_{34}=' + r4(nc.parts[0].cut)) + '.',
        tx('\\text{vol}(A)=' + r4(nc.parts[0].vol)) + ', ' + tx('\\text{vol}(\\bar A)=' + r4(nc.parts[1].vol)) + '.',
        tx('\\text{Ncut}=\\tfrac12\\left(\\frac{0.3}{' + r4(nc.parts[0].vol) + '}+\\frac{0.3}{' + r4(nc.parts[1].vol) + '}\\right)=' + r4(nc.ncut)) + '.'] });
    add({ mod: 'm9', topic: 'Normalized cut', type: 'mc',
      prompt: '<p>Same graph. Which split has the smallest <b>ordinary</b> cut, and which has the smallest <b>normalized</b> cut?</p>',
      options: ['Min cut isolates node 7 (cut ' + r3(minCut.cut) + '); min Ncut separates the two triangles', 'Both separate the two triangles', 'Both isolate node 7', 'Min cut separates the triangles; min Ncut isolates node 7'],
      correct: 0, /* test-math.js checks min cut = {7} and min Ncut = the triangles */
      hints: ['Compare the cost of cutting the bridge (0.3) with cutting the pendant edge (0.2).', 'Now divide by the volume of the smaller side. vol({7}) = 0.2.'],
      steps: ['Ordinary cut: cutting ' + tx('w_{67}=0.2') + ' beats cutting the bridge 0.3, so min cut isolates a single node. That is the classic failure.',
        'Ncut for {7}: ' + tx('\\tfrac12(0.2/0.2+0.2/\\text{vol}(\\bar A))') + ' ≥ 0.5, huge, because vol({7}) is tiny.',
        'Ncut for the triangles: ' + r4(nc.ncut) + '. Normalizing by volume punishes small sides, so the balanced split wins. Brute force over all ' + bp.length + ' splits agrees.'] });
    var inA = [true, true, true, false, false, false, false], esc9 = M.escapeProb(W9, inA);
    add({ mod: 'm9', topic: 'Random walks', type: 'num',
      prompt: '<p>Same graph. A random walker moves with ' + tx('P=D^{-1}W') + ' and is in its stationary distribution. Given it is in ' + tx('A=\\{1,2,3\\}') + ', what is the probability its next step leaves A? (4 decimals)</p>',
      answer: esc9, tol: 5e-4,
      hints: ['Stationary probability of node i is ' + tx('d_i/\\text{vol}(V)') + '.', 'The result is ' + tx('\\text{cut}(A,\\bar A)/\\text{vol}(A)') + '.'],
      steps: [tx('P(\\text{leave}\\mid A)=\\dfrac{\\sum_{i\\in A}\\pi_i\\sum_{j\\notin A}P_{ij}}{\\sum_{i\\in A}\\pi_i}=\\dfrac{\\sum_{i\\in A}\\frac{d_i}{\\text{vol}V}\\sum_{j\\notin A}\\frac{w_{ij}}{d_i}}{\\text{vol}(A)/\\text{vol}V}=\\dfrac{\\text{cut}(A,\\bar A)}{\\text{vol}(A)}') + '.',
        tx('=0.3/' + r4(M.vol(W9, inA)) + '=' + r4(esc9)) + '. Ncut is the average of this escape probability over the two sides, so minimizing Ncut finds sets a walker rarely leaves.'] });
    add({ mod: 'm9', topic: 'Derivations', type: 'derive',
      prompt: '<p>Show that ' + tx('L_{\\text{rw}}=I-P') + ' and ' + tx('L_{\\text{sym}}') + ' have the same eigenvalues, and relate their eigenvectors.</p>',
      hints: [tx('L_{\\text{rw}}=D^{-1}L') + ', ' + tx('L_{\\text{sym}}=D^{-1/2}LD^{-1/2}') + '.', 'Try ' + tx('v=D^{-1/2}u') + '.'],
      steps: ['Suppose ' + tx('L_{\\text{sym}}u=\\lambda u') + '. Let ' + tx('v=D^{-1/2}u') + '.',
        tx('L_{\\text{rw}}v=D^{-1}LD^{-1/2}u=D^{-1/2}\\big(D^{-1/2}LD^{-1/2}\\big)u=D^{-1/2}\\lambda u=\\lambda v') + '.',
        'So the eigenvalues match and ' + tx('v=D^{-1/2}u') + '. Since ' + tx('L_{\\text{rw}}=I-P') + ', small eigenvalues of ' + tx('L_{\\text{rw}}') + ' are eigenvalues of P near 1: slowly mixing directions of the random walk, which are the clusters.'] });

    /* =============================================================== M10 */
    add({ mod: 'm10', topic: 'Biclustering', type: 'mc',
      prompt: '<p>What does biclustering do that ordinary clustering of the rows does not?</p>',
      options: ['It clusters rows and columns at the same time, so each block (user group × movie group) gets its own parameter', 'It uses two different distance metrics', 'It runs K-means twice and keeps the better result', 'It only works on binary matrices'],
      correct: 0,
      hints: ['Ordinary clustering of users treats every movie as one feature among many. What if only some movies matter for a group?'],
      steps: ['Basic biclustering (§21.6.1) assigns each row a cluster ' + tx('r_i') + ' and each column a cluster ' + tx('c_j') + ', with ' + tx('p(x_{ij}|r_i=k,c_j=l)') + ' depending on the block parameter ' + tx('\\theta_{kl}') + '.',
        'Rows are grouped by how they treat <i>groups</i> of columns, and columns by how groups of rows treat them, so the structure is a checkerboard of blocks. Reordering rows and columns by cluster reveals it.'] });
    var R10 = M.makeRatings(9), bc = M.bicluster(R10.A, 3, 3);
    add({ mod: 'm10', topic: 'Biclustering', type: 'num',
      prompt: '<p>The block model is fitted by alternating: assign each user to the best user-group, recompute block means, assign each movie, recompute. On the page’s ratings matrix (' + R10.A.length + ' users × ' + R10.A[0].length + ' movies, 3 × 3 blocks), how many block parameters ' + tx('\\theta_{kl}') + ' are there?</p>',
      answer: 9, tol: 0.01,
      hints: ['One mean per (user group, movie group) pair.'],
      steps: [tx('K_r\\times K_c=3\\times3=9') + '. The fitted block means here are ' + bc.theta.map(function (r) { return '(' + r.map(r3).join(', ') + ')'; }).join(', ') + '. The SSE is ' + r3(bc.sse) + '.'] });

    /* =============================================================== exam-style */
    var xe = [0, 1, 5, 6], Pe = { pi: [0.5, 0.5], mu: [1, 5], v: [1, 1] }, Ee = M.gmm1E(xe, Pe), Pe2 = M.gmm1M(xe, Ee.R);
    add({ mod: 'm3', topic: 'Exam', type: 'num',
      prompt: '<p><b>Exam.</b> Data ' + tx('x=(0,1,5,6)') + ', ' + tx('K=2') + ', initial ' + tx('\\pi=(0.5,0.5)') + ', ' + tx('\\mu=(1,5)') + ', ' + tx('\\sigma^2=(1,1)') + '. Run one full EM iteration (E then M). What is the new ' + tx('\\mu_1') + '? (4 decimals)</p>',
      answer: Pe2.mu[0], tol: 5e-4,
      hints: ['E-step: with equal weights and variances, ' + tx('r_{n1}=1/(1+e^{-((x_n-5)^2-(x_n-1)^2)/2})') + '.', 'For x = 0: ' + tx('((0-5)^2-(0-1)^2)/2=12') + ', so ' + tx('r_{11}=1/(1+e^{-12})') + '.', 'M-step: ' + tx('\\mu_1=\\sum_n r_{n1}x_n/\\sum_n r_{n1}') + '.'],
      steps: ['Responsibilities for cluster 1: ' + Ee.R.map(function (r, n) { return tx('r_{' + (n + 1) + '1}=' + r4(r[0])); }).join(', ') + '.',
        tx('N_1=' + r4(Pe2.Nk[0])) + ', ' + tx('\\sum_n r_{n1}x_n=' + r4(Pe2.mu[0] * Pe2.Nk[0])) + '.',
        tx('\\mu_1=' + r4(Pe2.mu[0])) + '. The far points 5 and 6 carry tiny weight (' + r4(Ee.R[2][0]) + ', ' + r4(Ee.R[3][0]) + '), so ' + tx('\\mu_1') + ' lands just above the plain average 0.5 of the near points.'] });
    add({ mod: 'm3', topic: 'Exam', type: 'num',
      prompt: '<p><b>Exam (continued).</b> Same setup. What is the log-likelihood ' + tx('\\ell(\\theta)=\\sum_n\\log p(x_n|\\theta)') + ' at the <b>initial</b> parameters? (3 decimals)</p>',
      answer: Ee.ll, tol: 2e-3,
      hints: [tx('p(x_n)=0.5\\,\\mathcal N(x_n|1,1)+0.5\\,\\mathcal N(x_n|5,1)') + '.', 'By symmetry ' + tx('p(0)=p(6)') + ' and ' + tx('p(1)=p(5)') + '.'],
      steps: ['Densities: ' + Ee.den.map(function (d, n) { return tx('p(' + xe[n] + ')=' + r4(d)); }).join(', ') + '.',
        tx('\\ell=\\sum_n\\log p(x_n)=' + r3(Ee.ll)) + '. After one EM step it rises to ' + r3(M.gmm1LL(xe, Pe2)) + ', as EM guarantees.'] });
    add({ mod: 'm8', topic: 'Exam', type: 'mc',
      prompt: '<p><b>Exam.</b> Spectral clustering (Ng–Jordan–Weiss): after computing the K smallest eigenvectors of ' + tx('L_{\\text{sym}}') + ' and stacking them as columns of ' + tx('U\\in\\mathbb R^{N\\times K}') + ', what do you cluster with K-means, and why does it work?</p>',
      options: ['The N rows of U, normalized to unit length. In the ideal disconnected case each row is (up to rotation) a scaled indicator of its component, so rows from the same cluster coincide', 'The K columns of U, because each eigenvector is a cluster center', 'The original data X, initialized at the eigenvectors', 'The eigenvalues, because each one is a cluster size'],
      correct: 0,
      hints: ['Each data point corresponds to one row of U.', 'With K disconnected components, the zero-eigenspace of ' + tx('L_{\\text{sym}}') + ' is spanned by ' + tx('D^{1/2}\\mathbf 1_{A_k}') + '.'],
      steps: ['Point n gets the new feature vector ' + tx('y_n=U_{n,:}\\in\\mathbb R^K') + '.',
        'In the ideal case the eigenspace is spanned by ' + tx('D^{1/2}\\mathbf1_{A_k}') + ', so ' + tx('y_n') + ' is ' + tx('\\sqrt{d_n}') + ' times a vector that depends only on n’s component. Normalizing rows removes the ' + tx('\\sqrt{d_n}') + ' factor and the rows of one cluster collapse to one point.',
        'Small perturbations (weak edges) only move these points a little, so K-means separates K tight, nearly orthogonal groups easily.'] });
    add({ mod: 'm4', topic: 'Exam', type: 'mc',
      prompt: '<p><b>Exam.</b> Which statement about K-means vs. EM for GMMs is <b>false</b>?</p>',
      options: ['EM with full covariances always reaches the global maximum of the likelihood', 'K-means is EM with hard assignments, equal weights and shared spherical covariance', 'K-means’ distortion and EM’s log-likelihood both never get worse from one iteration to the next', 'EM can use soft responsibilities that sum to 1 across clusters for each point'],
      correct: 0,
      hints: ['EM is a hill-climber. What happens with a bad start?'],
      steps: ['EM only guarantees monotone improvement to a stationary point (usually a local maximum). Different initializations can reach different optima, which is why we use restarts or k-means++ initialization.',
        'The other three statements are true.'] });

    return Q;
  }

  var api = { build: build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MQ = api;
})(this);
