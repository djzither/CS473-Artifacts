/* ============================================================================
   Module 8: Spectral clustering (Murphy §21.5, §21.5.2-21.5.3).
   Also defines window.CGraph, the small weighted-graph renderer used by m9.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.MX, $ = UI.$, $$ = UI.$$;

  /* ------------------------------------------------------------ shared graph renderer */
  var CG = window.CGraph = { VW: 460, VH: 320, pad: 34 };
  CG.px = function (p, o) { var W = (o && o.W) || CG.VW, H = (o && o.H) || CG.VH, pd = (o && o.pad) || CG.pad; return [pd + p[0] * (W - 2 * pd), pd + p[1] * (H - 2 * pd)]; };
  CG.unpx = function (x, y, o) {
    var W = (o && o.W) || CG.VW, H = (o && o.H) || CG.VH, pd = (o && o.pad) || CG.pad;
    var cl = function (v) { return Math.max(0, Math.min(1, v)); };
    return [cl((x - pd) / (W - 2 * pd)), cl((y - pd) / (H - 2 * pd))];
  };
  /* G = { n, pos:[[0..1, 0..1]], edges:[{i, j, w}] }
     o = { W, H, nodeFill(i), nodeText(i), nodeSub(i), nodeClass(i), edgeClass(e, k), edgeLabel, r } */
  CG.draw = function (svg, G, o) {
    o = o || {};
    var W = o.W || CG.VW, H = o.H || CG.VH, r = o.r || 17;
    UI.clear(svg); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var ge = UI.el('g', {}, svg), gl = UI.el('g', {}, svg), gn = UI.el('g', {}, svg);
    G.edges.forEach(function (e, k) {
      var a = CG.px(G.pos[e.i], o), b = CG.px(G.pos[e.j], o);
      var g = UI.el('g', { 'data-edge': k, 'class': 'c-edge ' + (o.edgeClass ? o.edgeClass(e, k) : '') }, ge);
      UI.el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'class': 'c-ehit' }, g);
      UI.el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'class': 'c-eline', 'stroke-width': (1.4 + 2.6 * Math.min(e.w, 2) / 2).toFixed(2) }, g);
      if (o.edgeLabel !== false) {
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        var t = UI.el('text', { x: mx, y: my + 4, 'text-anchor': 'middle', 'class': 'c-elab', 'data-edge': k }, gl);
        t.textContent = UI.fmt(e.w, 2);
      }
    });
    for (var i = 0; i < G.n; i++) {
      var p = CG.px(G.pos[i], o);
      var g = UI.el('g', { 'data-node': i, 'class': 'c-node ' + (o.nodeClass ? o.nodeClass(i) : '') }, gn);
      UI.el('circle', { cx: p[0], cy: p[1], r: r, fill: o.nodeFill ? o.nodeFill(i) : '#fff' }, g);
      UI.el('text', { x: p[0], y: p[1] + 4.5, 'text-anchor': 'middle', 'class': 'c-nlab' }, g).textContent = o.nodeText ? o.nodeText(i) : String(i + 1);
      if (o.nodeSub) { var s = o.nodeSub(i); if (s !== null && s !== undefined) UI.el('text', { x: p[0], y: p[1] + r + 14, 'text-anchor': 'middle', 'class': 'c-nsub' }, g).textContent = s; }
    }
    return { nodes: gn, edges: ge };
  };
  /* diverging fill for eigenvector entries: blue for +, orange for - */
  CG.div = function (v, vmax) {
    var t = Math.min(1, Math.abs(v) / (vmax || 1));
    if (Math.abs(v) < 1e-9) return '#f4f6fa';
    return v > 0 ? UI.alpha('#2563eb', 0.12 + 0.68 * t) : UI.alpha('#e8590c', 0.12 + 0.68 * t);
  };
  /* UI.frame draws in viewBox units but does not set the viewBox itself */
  CG.frame = function (svg, o) { svg.setAttribute('viewBox', '0 0 ' + o.W + ' ' + o.H); return UI.frame(svg, o); };
  CG.sub = function (i, j) { return '<sub>' + (i + 1) + (j === undefined ? '' : (j + 1)) + '</sub>'; };
  var sub = CG.sub, f2 = function (v) { return UI.fx(v, 2); }, f3 = function (v) { return UI.fx(v, 3); };

  /* ------------------------------------------------------------ presets for the graph lab */
  function E(list) { return list.map(function (t) { return { i: t[0], j: t[1], w: t[2] }; }); }
  var TRI = [[0.12, 0.2], [0.1, 0.82], [0.38, 0.5], [0.62, 0.5], [0.9, 0.18], [0.88, 0.82]];
  var PRESETS = [
    { name: 'Two clusters + weak bridge', n: 6, pos: TRI, edges: E([[0, 1, 1], [0, 2, 0.8], [1, 2, 1], [3, 4, 1], [3, 5, 0.9], [4, 5, 1], [2, 3, 0.1]]) },
    { name: 'Two components', n: 6, pos: TRI, edges: E([[0, 1, 1], [0, 2, 0.8], [1, 2, 1], [3, 4, 1], [3, 5, 0.9], [4, 5, 1]]) },
    { name: 'Three components', n: 6, pos: [[0.1, 0.25], [0.3, 0.75], [0.45, 0.2], [0.55, 0.8], [0.72, 0.25], [0.92, 0.7]], edges: E([[0, 1, 1], [2, 3, 0.6], [4, 5, 1.5]]) },
    { name: 'Path 1–2–3–4–5', n: 5, pos: [[0.05, 0.5], [0.28, 0.3], [0.5, 0.55], [0.72, 0.3], [0.95, 0.5]], edges: E([[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1]]) },
    { name: 'Complete graph K4', n: 4, pos: [[0.15, 0.15], [0.85, 0.15], [0.85, 0.85], [0.15, 0.85]], edges: E([[0, 1, 1], [0, 2, 1], [0, 3, 1], [1, 2, 1], [1, 3, 1], [2, 3, 1]]) }
  ];
  function clone(P) { return { n: P.n, pos: P.pos.map(function (p) { return p.slice(); }), edges: P.edges.map(function (e) { return { i: e.i, j: e.j, w: e.w }; }) }; }

  UI.module('m8', function () {
    var sec = document.getElementById('m8');
    UI.html(sec, [
      '<div class="mhead"><p class="kicker">Module 8 · §21.5 Spectral clustering · §21.5.2 Eigenvectors of the graph Laplacian · §21.5.3 Example</p>',
      '<h2>Spectral clustering: cluster by connection, not by distance</h2>',
      '<p class="lede-s">K-means and Gaussian mixtures ask &ldquo;which <i>center</i> is this point near?&rdquo; Spectral clustering asks a different question: ',
      '&ldquo;which points can I reach from this one by hopping between close neighbors?&rdquo; It turns that question into linear algebra on a graph. ',
      'This module builds the algebra on a graph small enough to check by hand, then runs it on real 2-D data.</p>',
      '<div class="path"><span>problem</span><span>why distance fails</span><span>graph intuition</span><span>W, D, L</span><span>quadratic form</span><span>zero eigenvalues = components</span><span>weak bridge</span><span>full pipeline</span></div></div>',

      /* ---- problem / fail / intuition */
      '<div class="card"><div class="card-h"><h3>' + UI.stage('problem') + 'Two rings, one center</h3><span class="tag">concentric circles</span></div>',
      '<div class="grid2"><div class="c-two">',
      '<figure><svg id="c8-km" class="plot" role="img" aria-label="K-means on the two rings"></svg><figcaption>K-means on raw (x, y)</figcaption></figure>',
      '<figure><svg id="c8-knn" class="plot" role="img" aria-label="Nearest-neighbor graph on the two rings"></svg><figcaption>6-nearest-neighbor graph</figcaption></figure></div>',
      '<div class="explain">',
      '<p><b>The problem.</b> The rings are obviously two groups, but both rings have <i>the same center</i>. Any method that summarizes a cluster by a center ',
      '(K-means) or by a center plus an ellipse (a GMM) has nothing to work with. It cuts the picture in half with a straight line, as on the left.</p>',
      '<p>' + UI.stage('fail') + 'K-means minimizes ' + UI.tx('\\sum_n \\lVert x_n-\\mu_{z_n}\\rVert^2') + ', which produces Voronoi cells, and those are convex. A ring is not convex, and the outer ring surrounds the inner one, so no convex partition can work. A GMM&rsquo;s clusters are also convex (ellipses), so it fails in the same way.</p>',
      '<p>' + UI.stage('intuition') + 'Look at the right panel. Connect each point to its few nearest neighbors. Every point on the inner ring can reach every other point on the inner ring by short hops, and it never needs to jump to the outer ring. ',
      '<b>Clusters are the connected pieces of the neighbor graph.</b> The rest of this module shows how eigenvectors find those pieces automatically, even when the pieces are joined by a few weak edges.</p>',
      '<p class="note" id="c8-knn-note"></p></div></div></div>',

      /* ---- graph lab */
      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'Graph lab: build W, D and L by hand</h3><span class="tag">every matrix updates live</span></div>',
      '<p class="lede-s">Drag nodes to move them. Click a node or an edge to see where its numbers come from. Hover any matrix cell for its formula. ',
      'Use <b>Connect</b> mode to add an edge (click two nodes) and <b>Delete</b> mode to remove nodes or edges.</p>',
      '<div class="grid-pr"><div class="col">',
      '<div class="btn-row sm"><div class="seg" id="c8-mode"><button data-v="select" aria-pressed="true">Select / drag</button><button data-v="connect">Connect</button><button data-v="delete">Delete</button></div>',
      '<button class="btn" id="c8-add">+ Node</button></div>',
      '<svg id="c8-g" class="plot c-graph" role="img" aria-label="Editable weighted graph"></svg>',
      '<div class="btn-row sm" id="c8-presets"></div>',
      '<div class="btn-row sm"><span class="mini">Color nodes by</span><div class="seg" id="c8-color"><button data-v="comp" aria-pressed="true">component</button><button data-v="vec">eigenvector</button></div><span class="mini" id="c8-veclab"></span></div>',
      '<div id="c8-edit"></div>',
      '</div><div class="col"><div class="card c-inner"><h3>Where the numbers come from</h3><div id="c8-explain" class="explain"></div></div></div></div>',

      '<div class="c-mats" id="c8-mats"></div>',
      '<div class="grid2"><div class="col"><h3 class="mini-h">Eigenvalues</h3><div id="c8-vals"></div></div>',
      '<div class="col"><h3 class="mini-h">Eigenvectors of ' + UI.tx('L') + ' (columns; click one to paint the graph)</h3><div id="c8-vecs" class="tablewrap"></div><p class="note" id="c8-vecnote"></p></div></div>',
      '</div>',

      /* ---- definitions */
      '<div class="card"><h3>' + UI.stage('eq') + UI.stage('vars') + 'The three matrices, and why each one is needed</h3>',
      '<div class="grid2"><div class="col">',
      UI.td('W_{ij}=w_{ij}\\ge 0,\\quad W=W^\\top,\\quad w_{ii}=0'),
      UI.td('d_i=\\sum_{j=1}^N w_{ij},\\qquad D=\\operatorname{diag}(d_1,\\dots,d_N)'),
      UI.td('L = D-W,\\qquad L_{\\text{sym}} = D^{-1/2}LD^{-1/2} = I-D^{-1/2}WD^{-1/2}'),
      '</div><div class="vars">',
      UI.tx('w_{ij}') + '<span><b>similarity</b> of nodes i and j. For data, ' + UI.tx('w_{ij}=\\exp(-\\lVert x_i-x_j\\rVert^2/2\\sigma^2)') + ' (often only kept for nearest neighbors). Symmetric because similarity has no direction. Zero means &ldquo;not connected.&rdquo;</span>',
      UI.tx('d_i') + '<span><b>weighted degree</b>: the total connection strength of node i (the row sum of W). It measures how &ldquo;central&rdquo; or well connected a node is.</span>',
      UI.tx('L') + '<span><b>graph Laplacian</b>. The diagonal holds the degree and the off-diagonal entries hold minus the weights, so every row sums to 0. That zero row sum is the whole trick: it makes ' + UI.tx('L\\mathbf 1=0') + '.</span>',
      UI.tx('L_{\\text{sym}}') + '<span><b>normalized Laplacian</b>. Scaling by ' + UI.tx('1/\\sqrt{d_id_j}') + ' stops high-degree nodes from dominating. Ng, Jordan &amp; Weiss use it, and it is tied to the normalized cut in Module 9.</span>',
      '</div></div></div>',

      /* ---- quadratic form */
      '<div class="card"><div class="card-h"><h3>' + UI.stage('eq') + 'The key identity: ' + UI.tx('f^\\top L f = \\tfrac12\\sum_{i,j} w_{ij}(f_i-f_j)^2') + '</h3></div>',
      '<p class="lede-s">' + UI.stage('intuition') + 'Think of ' + UI.tx('f') + ' as a label (a number) painted on every node. ' + UI.tx('f^\\top L f') + ' adds up the &ldquo;disagreement&rdquo; across edges: each edge charges its weight times the squared difference of the labels at its ends. ',
      'Strong edges between different labels are expensive. A labelling that is constant on each tightly connected group is cheap. Here is the derivation, with no steps skipped:</p>',
      '<div class="grid2"><ol class="calc-steps">',
      '<li>Split ' + UI.tx('L=D-W') + ':' + UI.td('f^\\top Lf = f^\\top D f - f^\\top W f') + '</li>',
      '<li>Write both as sums (D is diagonal, so only ' + UI.tx('i=j') + ' survives in the first):' + UI.td('= \\sum_i d_i f_i^2 - \\sum_{i,j} w_{ij} f_i f_j') + '</li>',
      '<li>Write the first sum twice and halve it. Rename the index ' + UI.tx('i\\to j') + ' in the second copy:' + UI.td('= \\tfrac12\\Big(\\sum_i d_i f_i^2 - 2\\sum_{i,j} w_{ij} f_i f_j + \\sum_j d_j f_j^2\\Big)') + '</li>',
      '<li>Substitute the degree ' + UI.tx('d_i=\\sum_j w_{ij}') + ' in the first sum and ' + UI.tx('d_j=\\sum_i w_{ij}') + ' in the last. The second uses ' + UI.tx('W=W^\\top') + ':' + UI.td('= \\tfrac12\\Big(\\sum_{i,j} w_{ij} f_i^2 - 2\\sum_{i,j} w_{ij} f_i f_j + \\sum_{i,j} w_{ij} f_j^2\\Big)') + '</li>',
      '<li>Collect under one sum and complete the square:' + UI.td('= \\tfrac12\\sum_{i,j} w_{ij}\\big(f_i^2-2f_if_j+f_j^2\\big) = \\tfrac12\\sum_{i,j} w_{ij}(f_i-f_j)^2') + '</li>',
      '<li>Every edge appears twice, as ' + UI.tx('(i,j)') + ' and as ' + UI.tx('(j,i)') + ', so the ' + UI.tx('\\tfrac12') + ' cancels: ' + UI.tx('f^\\top Lf=\\sum_{\\text{edges }\\{i,j\\}} w_{ij}(f_i-f_j)^2\\ \\ge 0') + '.</li>',
      '</ol><div class="col">',
      '<p class="explain3">' + UI.stage('example') + 'Type any ' + UI.tx('f') + ' (one number per node of the graph above), or use a button. Both sides are evaluated independently.</p>',
      '<div id="c8-f" class="c-fin"></div>',
      '<div class="btn-row sm" id="c8-fbtn"><button class="btn" data-f="const">constant 1</button><button class="btn" data-f="ind">indicator of node 1&rsquo;s component</button><button class="btn" data-f="u2">u₂ (Fiedler)</button><button class="btn" data-f="rand">random integers</button></div>',
      '<div id="c8-qf" class="calc"></div></div></div>',
      '<div class="callout"><b>' + UI.stage('meaning') + 'Three consequences.</b> (1) ' + UI.tx('f^\\top Lf\\ge 0') + ' for every ' + UI.tx('f') + ', so ' + UI.tx('L') + ' is positive semi-definite and all its eigenvalues are ' + UI.tx('\\ge 0') + '. ',
      '(2) ' + UI.tx('f=\\mathbf 1') + ' gives 0, so ' + UI.tx('\\lambda_1=0') + ' always, with eigenvector ' + UI.tx('\\mathbf 1/\\sqrt N') + '. (3) Small ' + UI.tx('f^\\top Lf') + ' means ' + UI.tx('f') + ' barely changes across strong edges, so it is nearly constant inside clusters. Spectral clustering looks for exactly those vectors.</div>',
      '<div id="c8-q-quad"></div></div>',

      /* ---- zero eigenvalues = components */
      '<div class="card"><h3>' + UI.stage('eq') + 'Why #(zero eigenvalues) = #(connected components)</h3>',
      '<div class="grid2"><ol class="calc-steps">',
      '<li><b>Indicators are in the null space.</b> Let ' + UI.tx('A') + ' be a component and ' + UI.tx('\\mathbf 1_A') + ' its indicator. For ' + UI.tx('i\\in A') + ': ' + UI.tx('(L\\mathbf 1_A)_i = d_i - \\sum_{j\\in A} w_{ij} = 0') + ', because no edge leaves ' + UI.tx('A') + ', so all of ' + UI.tx('d_i') + ' comes from inside ' + UI.tx('A') + '. For ' + UI.tx('i\\notin A') + ': ' + UI.tx('(L\\mathbf 1_A)_i = -\\sum_{j\\in A} w_{ij} = 0') + ' for the same reason.</li>',
      '<li><b>They are independent.</b> The indicators of ' + UI.tx('k') + ' components have disjoint supports, so they are orthogonal. Hence ' + UI.tx('\\dim\\operatorname{null}(L)\\ge k') + '.</li>',
      '<li><b>Nothing else is in the null space.</b> If ' + UI.tx('Lf=0') + ' then ' + UI.tx('f^\\top Lf=\\sum_{\\text{edges}} w_{ij}(f_i-f_j)^2=0') + '. A sum of non-negative terms is 0 only if every term is 0, so ' + UI.tx('f_i=f_j') + ' on every edge with ' + UI.tx('w_{ij}>0') + '.</li>',
      '<li><b>Equal along edges means constant on components.</b> Inside a component every pair of nodes is joined by a path. Equality passes along each edge of the path, so ' + UI.tx('f') + ' is constant on each component: ' + UI.tx('f=\\sum_k c_k\\mathbf 1_{A_k}') + '. Hence ' + UI.tx('\\dim\\operatorname{null}(L)\\le k') + '.</li>',
      '<li>Together: the eigenvalue 0 has multiplicity exactly ' + UI.tx('k') + ', and its eigenspace is ' + UI.tx('\\operatorname{span}\\{\\mathbf 1_{A_1},\\dots,\\mathbf 1_{A_k}\\}') + '. The same holds for ' + UI.tx('L_{\\text{sym}}') + ' with indicators ' + UI.tx('D^{1/2}\\mathbf 1_{A_k}') + '.</li>',
      '</ol><div class="col"><div class="callout"><b>A subtle point you can watch above.</b> When there are several components, an eigen-solver may return <i>any</i> orthonormal basis of the null space, for example ' + UI.tx('(\\mathbf 1_A+\\mathbf 1_B)/\\sqrt N') + ' and ' + UI.tx('(\\mathbf 1_A-\\mathbf 1_B)/\\sqrt N') + ' instead of the indicators themselves. ',
      'Every such vector is still <b>constant on each component</b>, so the rows of ' + UI.tx('U=[u_1,\\dots,u_k]') + ' are identical within a component and different across components. K-means on those rows recovers the components exactly.</div>',
      '<div id="c8-zcheck" class="calc"></div><div id="c8-q-zero"></div></div></div></div>',

      /* ---- weak bridge */
      '<div class="card"><div class="card-h"><h3>' + UI.stage('demo') + 'A weak bridge: from &ldquo;disconnected&rdquo; to &ldquo;almost disconnected&rdquo;</h3><span class="tag">two triangles joined by edge 3–4</span></div>',
      '<p class="lede-s">Real data is never perfectly disconnected: a few weak edges always link the clusters. What happens to the eigenvalues and eigenvectors when we add one weak edge of weight ' + UI.tx('\\varepsilon') + '?</p>',
      '<label class="ctl c-wide"><span>bridge weight ' + UI.tx('\\varepsilon') + ' = <b id="c8-eps-v">0</b></span><input type="range" id="c8-eps" min="0" max="1" step="0.01" value="0"></label>',
      '<div class="grid3"><figure class="cmpfig"><svg id="c8-bg" class="plot" role="img" aria-label="Two triangles joined by a bridge"></svg><figcaption>nodes colored by the Fiedler vector ' + UI.tx('u_2') + '</figcaption></figure>',
      '<figure class="cmpfig"><svg id="c8-bl" class="plot" role="img" aria-label="Second eigenvalue as a function of epsilon"></svg><figcaption>' + UI.tx('\\lambda_2(\\varepsilon)') + ' (solid) vs. first-order ' + UI.tx('2\\varepsilon/3') + ' (dashed)</figcaption></figure>',
      '<figure class="cmpfig"><svg id="c8-bv" class="plot" role="img" aria-label="Fiedler vector entries"></svg><figcaption>entries of ' + UI.tx('u_2') + ' per node</figcaption></figure></div>',
      '<div id="c8-bvals" class="chips"></div><div id="c8-bnote" class="explain"></div>',
      '<div class="callout"><b>Where 2ε/3 comes from.</b> At ' + UI.tx('\\varepsilon=0') + ' the second eigenvector can be taken as ' + UI.tx('f=(1,1,1,-1,-1,-1)/\\sqrt6') + '. Adding the bridge adds ' + UI.tx('\\varepsilon(e_3-e_4)(e_3-e_4)^\\top') + ' to ' + UI.tx('L') + '. ',
      'First-order perturbation theory says the eigenvalue moves by ' + UI.tx('f^\\top\\Delta L f=\\varepsilon(f_3-f_4)^2=\\varepsilon\\,(2/\\sqrt6)^2=2\\varepsilon/3') + '. For small ' + UI.tx('\\varepsilon') + ' the solid curve hugs the dashed line. For larger ' + UI.tx('\\varepsilon') + ' the eigenvector itself bends (nodes 3 and 4 move toward 0), and the true ' + UI.tx('\\lambda_2') + ' falls below the linear guess.</div>',
      '<div id="c8-q-bridge"></div></div>',

      /* ---- algorithm */
      '<div class="card"><h3>' + UI.stage('eq') + 'The algorithm (Ng, Jordan &amp; Weiss, as in Murphy §21.5)</h3>',
      '<ol class="calc-steps"><li>Build the similarity graph ' + UI.tx('W') + ' (Gaussian weights, optionally only between k nearest neighbors).</li>',
      '<li>Compute ' + UI.tx('D') + ' and ' + UI.tx('L_{\\text{sym}}=I-D^{-1/2}WD^{-1/2}') + '.</li>',
      '<li>Take the ' + UI.tx('K') + ' eigenvectors with the <i>smallest</i> eigenvalues as the columns of ' + UI.tx('U\\in\\mathbb R^{N\\times K}') + '.</li>',
      '<li>Normalize every row of ' + UI.tx('U') + ' to unit length: ' + UI.tx('y_i = U_{i,:}/\\lVert U_{i,:}\\rVert') + '. Point ' + UI.tx('x_i') + ' now lives at ' + UI.tx('y_i\\in\\mathbb R^K') + '.</li>',
      '<li>Run K-means on ' + UI.tx('y_1,\\dots,y_N') + ' and give ' + UI.tx('x_i') + ' the cluster of ' + UI.tx('y_i') + '.</li></ol></div>',

      /* ---- pipeline */
      '<div class="card feature"><div class="card-h"><h3>' + UI.stage('demo') + 'The full pipeline, side by side</h3><span class="tag" id="c8-time"></span></div>',
      '<div class="btn-row sm c-ctrls">',
      '<label class="mini">data <select id="c8-ds"></select></label>',
      '<label class="mini">K <select id="c8-K"><option>2</option><option>3</option><option>4</option></select></label>',
      '<label class="mini">graph <select id="c8-knn-sel"><option value="0">fully connected</option><option value="5">5-NN</option><option value="10" selected>10-NN</option><option value="15">15-NN</option></select></label>',
      '<label class="mini">Laplacian <select id="c8-lap"><option value="sym">L_sym + row norm (NJW)</option><option value="unnorm">L = D − W</option></select></label>',
      '<label class="ctl grow"><span>' + UI.tx('\\sigma') + ' = <b id="c8-sig-v">0.30</b></span><input type="range" id="c8-sig" min="0.08" max="1.5" step="0.02" value="0.3"></label>',
      '<label class="mini">embedding axes <select id="c8-ax"></select></label></div>',
      '<div class="grid4 c-pipe">',
      '<figure class="cmpfig"><figcaption>1 · original data</figcaption><svg id="c8-p1" class="plot" role="img" aria-label="Original data"></svg></figure>',
      '<figure class="cmpfig"><figcaption>2 · similarity graph W</figcaption><svg id="c8-p2" class="plot" role="img" aria-label="Similarity graph"></svg></figure>',
      '<figure class="cmpfig"><figcaption>3 · eigenvector embedding</figcaption><svg id="c8-p3" class="plot" role="img" aria-label="Eigenvector embedding"></svg></figure>',
      '<figure class="cmpfig"><figcaption>4 · final clustering</figcaption><svg id="c8-p4" class="plot" role="img" aria-label="Final spectral clustering"></svg></figure></div>',
      '<p class="note">Hover a point in any panel to find the same point in the other three.</p>',
      '<div class="grid2"><div class="col"><h3 class="mini-h">Smallest eigenvalues (the eigengap after λ<sub>K</sub> suggests K)</h3><svg id="c8-spec" class="plot slim" role="img" aria-label="Smallest eigenvalues"></svg></div>',
      '<div class="col"><div class="stats" id="c8-stats"></div><div class="explain" id="c8-pipe-note"></div></div></div>',
      '<div class="callout"><b>' + UI.stage('meaning') + 'Why K-means is easy in panel 3.</b> If the graph split into exactly ' + UI.tx('K') + ' components, the first ' + UI.tx('K') + ' eigenvectors would be constant on each component, as proved above. Every point of a component would then map to the <i>same</i> row of ' + UI.tx('U') + ', so each cluster collapses to a single dot. ',
      'Real graphs are only <i>nearly</i> disconnected, so the dots spread out a little (the perturbation you saw with the weak bridge). After row normalization, the clusters sit near ' + UI.tx('K') + ' nearly orthogonal directions on the unit sphere. Those tight, well-separated blobs are the ideal case for K-means, even though the original clusters were rings or moons.</div>',
      '<div id="c8-q-pipe"></div></div>'
    ].join(''));

    /* ================================================================ intro panels */
    (function intro() {
      var D = M.makeData('circles', 7, 0.8), km = M.kmeans(D.X, 2, { seed: 3 });
      var Wk = M.affinity(D.X, { sigma: 0.4, knn: 6 }), comp = M.components(Wk);
      [['#c8-km', function (i) { return UI.col(km.z[i]); }, false], ['#c8-knn', function (i) { return UI.col(comp.labels[i] % 8); }, true]].forEach(function (cfg) {
        var F = CG.frame($(cfg[0]), { W: 300, H: 300, m: { l: 6, r: 6, t: 6, b: 6 }, x: [-2.8, 2.8], y: [-2.8, 2.8], equal: true, grid: false, xt: [], yt: [] });
        if (cfg[2]) for (var i = 0; i < D.X.length; i++) for (var j = i + 1; j < D.X.length; j++) if (Wk[i][j] > 0)
          UI.el('line', { x1: F.sx(D.X[i][0]), y1: F.sy(D.X[i][1]), x2: F.sx(D.X[j][0]), y2: F.sy(D.X[j][1]), 'class': 'c-dedge' }, F.g);
        D.X.forEach(function (x, i) { UI.el('circle', { cx: F.sx(x[0]), cy: F.sy(x[1]), r: 3.6, fill: cfg[1](i), 'class': 'pt' }, F.g); });
      });
      $('#c8-knn-note').innerHTML = 'Right panel: the 6-NN graph has <b>' + comp.count + '</b> connected component' + (comp.count === 1 ? '' : 's') + ' (colored). K-means on the left agrees with the true rings on only <b>' +
        Math.round(100 * M.matchAccuracy(km.z, D.y, 2)) + '%</b> of points (50% is chance).';
    })();

    /* ================================================================ graph lab */
    var G = clone(PRESETS[0]), sel = null, mode = 'select', pending = null, colorBy = 'comp', vecK = 1, fvec = [1, 1, 1, -1, -1, -1], S = {};
    var gsvg = $('#c8-g');

    $('#c8-presets').innerHTML = PRESETS.map(function (p, k) { return '<button class="btn" data-p="' + k + '">' + p.name + '</button>'; }).join('');
    $('#c8-presets').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      G = clone(PRESETS[+b.dataset.p]); sel = null; pending = null; vecK = Math.min(1, G.n - 1); fvec = M.range(G.n).map(function (i) { return i < G.n / 2 ? 1 : -1; });
      update();
    });
    function segWire(id, cb) {
      $(id).addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        $$(id + ' button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        cb(b.dataset.v);
      });
    }
    segWire('#c8-mode', function (v) { mode = v; pending = null; drawGraph(); });
    segWire('#c8-color', function (v) { colorBy = v; drawGraph(); });
    $('#c8-add').onclick = function () {
      if (G.n >= 6) return;
      var spots = [[0.5, 0.08], [0.5, 0.92], [0.25, 0.5], [0.75, 0.5], [0.05, 0.05], [0.95, 0.95]], pos = spots[0];
      for (var s = 0; s < spots.length; s++) { var ok = G.pos.every(function (p) { return Math.hypot(p[0] - spots[s][0], p[1] - spots[s][1]) > 0.15; }); if (ok) { pos = spots[s]; break; } }
      G.pos.push(pos.slice()); G.n++; fvec.push(0); sel = { type: 'node', i: G.n - 1 }; update();
    };

    function edgeIndex(i, j) { for (var k = 0; k < G.edges.length; k++) { var e = G.edges[k]; if ((e.i === i && e.j === j) || (e.i === j && e.j === i)) return k; } return -1; }
    function removeNode(i) {
      if (G.n <= 2) return;
      G.edges = G.edges.filter(function (e) { return e.i !== i && e.j !== i; }).map(function (e) { return { i: e.i > i ? e.i - 1 : e.i, j: e.j > i ? e.j - 1 : e.j, w: e.w }; });
      G.pos.splice(i, 1); fvec.splice(i, 1); G.n--; sel = null; if (vecK >= G.n) vecK = G.n - 1;
    }

    UI.drag(gsvg, function (ev, pt) {
      var nEl = ev.target.closest('[data-node]'), eEl = ev.target.closest('[data-edge]');
      if (nEl) {
        var i = +nEl.getAttribute('data-node');
        if (mode === 'delete') { removeNode(i); update(); return null; }
        if (mode === 'connect') {
          if (pending === null) { pending = i; sel = { type: 'node', i: i }; update(); }
          else if (pending !== i) { var k = edgeIndex(pending, i); if (k < 0) { G.edges.push({ i: pending, j: i, w: 1 }); k = G.edges.length - 1; } sel = { type: 'edge', k: k }; pending = null; update(); }
          return null;
        }
        sel = { type: 'node', i: i }; update();
        var moved = false;
        var mv = function (p) { G.pos[i] = CG.unpx(p.x, p.y); moved = true; drawGraph(); };
        mv.end = function () { if (moved) drawGraph(); };
        return mv;
      }
      if (eEl) {
        var k2 = +eEl.getAttribute('data-edge');
        if (mode === 'delete') { G.edges.splice(k2, 1); sel = null; update(); return null; }
        sel = { type: 'edge', k: k2 }; pending = null; update(); return null;
      }
      sel = null; pending = null; update(); return null;
    });

    function compute() {
      var W = M.graphW(G.n, G.edges), d = M.degree(W), L = M.laplacian(W, 'unnorm'), Ls = M.laplacian(W, 'sym');
      S = { W: W, d: d, L: L, Ls: Ls, E: M.eigSym(L), Es: M.eigSym(Ls), comp: M.components(W), Dm: W.map(function (r, i) { return r.map(function (_, j) { return i === j ? d[i] : 0; }); }) };
    }
    function nodeFill(i) {
      if (colorBy === 'vec') { var v = S.E.vecs[vecK], mx = Math.max.apply(null, v.map(Math.abs)); return CG.div(v[i], mx); }
      return UI.alpha(UI.col(S.comp.labels[i]), 0.85);
    }
    function drawGraph() {
      CG.draw(gsvg, G, {
        nodeFill: nodeFill,
        nodeClass: function (i) { return (sel && sel.type === 'node' && sel.i === i ? 'sel ' : '') + (pending === i ? 'pending ' : '') + (colorBy === 'comp' ? 'onfill' : ''); },
        nodeSub: colorBy === 'vec' ? function (i) { return f2(S.E.vecs[vecK][i]); } : null,
        edgeClass: function (e, k) { return sel && sel.type === 'edge' && sel.k === k ? 'sel' : ''; }
      });
      gsvg.classList.toggle('c-mode-connect', mode === 'connect'); gsvg.classList.toggle('c-mode-delete', mode === 'delete');
      $('#c8-veclab').innerHTML = colorBy === 'vec' ? 'painting ' + UI.tx('u_{' + (vecK + 1) + '}') + ' (λ = ' + f3(S.E.vals[vecK]) + '): blue +, orange −' : '';
      UI.renderTex($('#c8-veclab'));
    }

    /* --- explanations */
    function nbrs(i) { var o = []; for (var j = 0; j < G.n; j++) if (S.W[i][j] > 0) o.push(j); return o; }
    function degTxt(i) {
      var nb = nbrs(i);
      if (!nb.length) return 'd' + sub(i) + ' = Σ<sub>j</sub> w' + sub(i) + '<sub>j</sub> = 0 (node ' + (i + 1) + ' has no edges)';
      return 'd' + sub(i) + ' = ' + nb.map(function (j) { return 'w' + sub(i, j); }).join(' + ') + ' = ' + nb.map(function (j) { return f2(S.W[i][j]); }).join(' + ') + ' = <b>' + f2(S.d[i]) + '</b>';
    }
    function tipW(i, j) { return i === j ? 'w' + sub(i, i) + ' = 0: no self-loops' : S.W[i][j] > 0 ? 'w' + sub(i, j) + ' = weight of edge ' + (i + 1) + '–' + (j + 1) + ' = ' + f2(S.W[i][j]) : 'no edge between ' + (i + 1) + ' and ' + (j + 1) + ' → 0'; }
    function tipD(i, j) { return i !== j ? 'D is diagonal: every off-diagonal entry is 0' : 'D' + sub(i, i) + ' = ' + degTxt(i); }
    function tipL(i, j) { return i === j ? 'L' + sub(i, i) + ' = d' + sub(i) + ' − w' + sub(i, i) + ' = ' + f2(S.d[i]) + ' − 0 = ' + f2(S.L[i][i]) : 'L' + sub(i, j) + ' = −w' + sub(i, j) + ' = ' + f2(S.L[i][j]); }
    function tipLs(i, j) {
      if (i === j) return S.d[i] > 0 ? '(L<sub>sym</sub>)' + sub(i, i) + ' = 1 − w' + sub(i, i) + '/d' + sub(i) + ' = 1' : 'isolated node: d = 0, entry set to 0';
      if (!(S.W[i][j] > 0)) return '(L<sub>sym</sub>)' + sub(i, j) + ' = −w' + sub(i, j) + '/√(d' + sub(i) + 'd' + sub(j) + ') = 0 (no edge)';
      return '(L<sub>sym</sub>)' + sub(i, j) + ' = −w' + sub(i, j) + '/√(d' + sub(i) + '·d' + sub(j) + ') = −' + f2(S.W[i][j]) + '/√(' + f2(S.d[i]) + '·' + f2(S.d[j]) + ') = ' + f3(S.Ls[i][j]);
    }
    function explain() {
      var h = '', ex = $('#c8-explain'), ed = $('#c8-edit');
      if (!sel) {
        h = '<p>Click a <b>node</b> to see its degree and its row of every matrix. Click an <b>edge</b> to edit its weight and see the four cells it creates. Hover any matrix cell below for its formula.</p>' +
          '<p>Right now: <b>' + G.n + '</b> nodes, <b>' + G.edges.length + '</b> edges, <b>' + S.comp.count + '</b> connected component' + (S.comp.count > 1 ? 's' : '') + ', total volume ' + UI.tx('\\operatorname{vol}(V)=\\sum_i d_i') + ' = <b>' + f2(M.sum(S.d)) + '</b>.</p>';
        ed.innerHTML = '';
      } else if (sel.type === 'node') {
        var i = sel.i, nb = nbrs(i);
        h = '<p><b>Node ' + (i + 1) + '</b> (highlighted row and column ' + (i + 1) + ' below).</p><ul class="plain">' +
          '<li><b>W, row ' + (i + 1) + ':</b> ' + (nb.length ? nb.map(function (j) { return 'w' + sub(i, j) + ' = ' + f2(S.W[i][j]); }).join(', ') + '; every other entry is 0.' : 'all zeros (isolated).') + '</li>' +
          '<li><b>D:</b> ' + degTxt(i) + ' (the row sum of W).</li>' +
          '<li><b>L, row ' + (i + 1) + ':</b> L' + sub(i, i) + ' = d' + sub(i) + ' = ' + f2(S.d[i]) + (nb.length ? '; ' + nb.map(function (j) { return 'L' + sub(i, j) + ' = −' + f2(S.W[i][j]); }).join(', ') : '') + '. Row sum = ' + f2(S.d[i]) + ' − ' + f2(S.d[i]) + ' = 0.</li>' +
          '<li><b>L<sub>sym</sub>, row ' + (i + 1) + ':</b> ' + (nb.length ? nb.map(function (j) { return tipLs(i, j); }).join('; ') : 'zeros') + '.</li></ul>';
        ed.innerHTML = '<div class="btn-row sm"><span class="mini">node ' + (i + 1) + '</span><button class="btn" id="c8-delnode">Delete node ' + (i + 1) + '</button></div>';
        $('#c8-delnode').onclick = function () { removeNode(i); update(); };
      } else {
        var e = G.edges[sel.k], a = e.i, b = e.j;
        h = '<p><b>Edge ' + (a + 1) + '–' + (b + 1) + '</b>, weight ' + f2(e.w) + '. It writes into <b>eight</b> cells (highlighted):</p><ul class="plain">' +
          '<li><b>W:</b> w' + sub(a, b) + ' = w' + sub(b, a) + ' = ' + f2(e.w) + ' (symmetric).</li>' +
          '<li><b>D:</b> it adds ' + f2(e.w) + ' to both degrees. ' + degTxt(a) + '; ' + degTxt(b) + '.</li>' +
          '<li><b>L:</b> L' + sub(a, b) + ' = L' + sub(b, a) + ' = −' + f2(e.w) + ', and it adds +' + f2(e.w) + ' to both L' + sub(a, a) + ' and L' + sub(b, b) + '. In fact the edge contributes the rank-one matrix w(e<sub>' + (a + 1) + '</sub>−e<sub>' + (b + 1) + '</sub>)(e<sub>' + (a + 1) + '</sub>−e<sub>' + (b + 1) + '</sub>)<sup>T</sup> to L.</li>' +
          '<li><b>L<sub>sym</sub>:</b> ' + tipLs(a, b) + '.</li></ul>';
        ed.innerHTML = '<div class="c-wedit"><label class="ctl grow"><span>weight w' + sub(a, b) + ' = <b id="c8-w-v">' + f2(e.w) + '</b></span><input type="range" id="c8-w" min="0.05" max="2" step="0.05" value="' + e.w + '"></label><button class="btn" id="c8-deledge">Remove edge</button></div>';
        $('#c8-w').oninput = function () { e.w = +this.value; $('#c8-w-v').textContent = f2(e.w); compute(); drawGraph(); drawMats(); drawEig(); drawQF(); UI.html(ex, explainHTMLCache()); };
        $('#c8-deledge').onclick = function () { G.edges.splice(sel.k, 1); sel = null; update(); };
      }
      UI.html(ex, h);
      lastExplain = h;
    }
    var lastExplain = '';
    function explainHTMLCache() {
      /* rebuild the edge explanation with fresh numbers while the slider moves */
      var e = G.edges[sel.k], a = e.i, b = e.j;
      return '<p><b>Edge ' + (a + 1) + '–' + (b + 1) + '</b>, weight ' + f2(e.w) + '. It writes into <b>eight</b> cells (highlighted):</p><ul class="plain">' +
        '<li><b>W:</b> w' + sub(a, b) + ' = w' + sub(b, a) + ' = ' + f2(e.w) + '.</li><li><b>D:</b> ' + degTxt(a) + '; ' + degTxt(b) + '.</li>' +
        '<li><b>L:</b> L' + sub(a, b) + ' = L' + sub(b, a) + ' = −' + f2(e.w) + '; L' + sub(a, a) + ' = ' + f2(S.d[a]) + ', L' + sub(b, b) + ' = ' + f2(S.d[b]) + '.</li><li><b>L<sub>sym</sub>:</b> ' + tipLs(a, b) + '.</li></ul>';
    }

    /* --- matrices */
    function drawMats() {
      var n = G.n, lab = M.range(n).map(function (i) { return String(i + 1); });
      var hiNode = sel && sel.type === 'node' ? sel.i : -1, e = sel && sel.type === 'edge' ? G.edges[sel.k] : null;
      function cls(kind) {
        return function (i, j) {
          if (hiNode >= 0) {
            if (i !== hiNode && j !== hiNode) return '';
            if (i === j) return kind === 'W' ? 'hl-row' : 'hl-cell';
            if (kind === 'D') return 'hl-row';
            return S.W[i][j] > 0 ? 'hl-cell' : 'hl-row';
          }
          if (e) {
            var off = (i === e.i && j === e.j) || (i === e.j && j === e.i), diag = i === j && (i === e.i || i === e.j);
            if (kind === 'W') return off ? 'hl-cell' : '';
            if (kind === 'D') return diag ? 'hl-cell' : '';
            return off || diag ? 'hl-cell' : '';
          }
          return '';
        };
      }
      function attr(tf) { return function (i, j) { return 'data-tip="' + UI.esc(tf(i, j)) + '"'; }; }
      var mats = [
        ['W', 'similarity (weights)', S.W, 'W', tipW],
        ['D', 'degrees (row sums of W)', S.Dm, 'D', tipD],
        ['L = D - W', 'Laplacian', S.L, 'L', tipL],
        ['L_{\\text{sym}}', 'normalized Laplacian', S.Ls, 'S', tipLs]
      ];
      UI.html($('#c8-mats'), mats.map(function (m) {
        return '<figure class="mat"><figcaption>' + UI.tx(m[0]) + ' <span class="dim">' + m[1] + '</span></figcaption><div class="mwrap">' +
          UI.matrix(m[2], { d: 2, rows: lab, cols: lab, cls: cls(m[3]), attr: attr(m[4]) }) + '</div></figure>';
      }).join(''));
    }

    /* --- eigen */
    function drawEig() {
      var n = G.n, z = M.zeroCount(S.E.vals, 1e-9), k = S.comp.count;
      var chips = function (vals, name) {
        return '<div class="chips c-eigchips"><span class="mini">' + name + '</span>' + vals.map(function (v, j) {
          return '<span class="c-eig' + (Math.abs(v) < 1e-9 ? ' zero' : '') + '">λ<sub>' + (j + 1) + '</sub> = ' + f3(v) + '</span>';
        }).join('') + '</div>';
      };
      UI.html($('#c8-vals'), chips(S.E.vals, 'L:') + chips(S.Es.vals, 'L<sub>sym</sub>:') +
        '<p class="' + (z === k ? 'c-ok' : 'c-bad') + '">' + z + ' zero eigenvalue' + (z === 1 ? '' : 's') + ' of L &nbsp;=&nbsp; ' + k + ' connected component' + (k === 1 ? '' : 's') + (z === k ? ' ✓' : '') + '</p>' +
        '<p class="note">Zero means |λ| &lt; 10<sup>−9</sup>. Try deleting the bridge edge, or adding an edge between components, and watch both counts move together. ' + UI.tx('L_{\\text{sym}}') + ' has the same number of zeros, and all its eigenvalues lie in [0, 2].</p>');
      var vmax = 0; S.E.vecs.forEach(function (v) { v.forEach(function (x) { vmax = Math.max(vmax, Math.abs(x)); }); });
      var h = '<table class="c-vtab"><tr><th>node</th>' + S.E.vecs.map(function (_, j) {
        return '<th class="c-vh' + (j === vecK ? ' on' : '') + '" data-k="' + j + '">u<sub>' + (j + 1) + '</sub><small>λ=' + f2(S.E.vals[j]) + '</small></th>';
      }).join('') + '</tr>';
      for (var i = 0; i < n; i++) {
        h += '<tr><th>' + UI.dotc(S.comp.labels[i]) + (i + 1) + '</th>' + S.E.vecs.map(function (v, j) {
          return '<td class="' + (j === vecK ? 'on' : '') + '" data-k="' + j + '" style="background:' + CG.div(v[i], vmax) + '">' + f2(v[i]) + '</td>';
        }).join('') + '</tr>';
      }
      UI.html($('#c8-vecs'), h + '</table>');
      $('#c8-vecnote').innerHTML = 'Row dots show each node&rsquo;s component. Columns with λ = 0 are constant within every component; check any zero-λ column.';
      /* constancy check of the zero-eigenvalue eigenvectors */
      var spread = 0;
      for (var q = 0; q < z; q++) for (var c = 0; c < k; c++) {
        var vals = []; for (i = 0; i < n; i++) if (S.comp.labels[i] === c) vals.push(S.E.vecs[q][i]);
        spread = Math.max(spread, Math.max.apply(null, vals) - Math.min.apply(null, vals));
      }
      UI.html($('#c8-zcheck'), '<p><b>Live check on the graph above:</b> ' + z + ' zero eigenvalue' + (z === 1 ? '' : 's') + ', ' + k + ' component' + (k === 1 ? '' : 's') + '.</p>' +
        '<p>Largest spread of a zero-eigenvalue eigenvector inside one component: <b>' + UI.fmt(spread, 3) + '</b> ' + (spread < 1e-6 ? '<span class="okmark">✓ constant on components</span>' : '') + '.</p>' +
        '<p class="note">Change the graph in the lab above and this check updates.</p>');
    }
    $('#c8-vecs').addEventListener('click', function (ev) {
      var c = ev.target.closest('[data-k]'); if (!c) return; vecK = +c.dataset.k; colorBy = 'vec';
      $$('#c8-color button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.v === 'vec')); });
      drawGraph(); drawEig();
    });

    /* --- quadratic form */
    function drawQF() {
      var n = G.n;
      while (fvec.length < n) fvec.push(0); fvec.length = n;
      var host = $('#c8-f');
      if (host.children.length !== n) {
        host.innerHTML = M.range(n).map(function (i) { return '<label class="c-fcell"><span>f' + sub(i) + '</span><input type="number" step="0.1" data-i="' + i + '"></label>'; }).join('');
      }
      $$('input', host).forEach(function (inp, i) { if (document.activeElement !== inp) inp.value = +fvec[i].toFixed(3); });
      var f = fvec, d = S.d, W = S.W;
      var fDf = 0, fWf = 0, byMat = 0, i, j;
      for (i = 0; i < n; i++) { fDf += d[i] * f[i] * f[i]; for (j = 0; j < n; j++) { fWf += W[i][j] * f[i] * f[j]; byMat += f[i] * S.L[i][j] * f[j]; } }
      var qf = M.quadForm(W, f);
      var terms = qf.terms.map(function (t) { return UI.fx(t.w, 2) + '(' + UI.fx(f[t.i], 2) + ' - ' + (f[t.j] < 0 ? '(' + UI.fx(f[t.j], 2) + ')' : UI.fx(f[t.j], 2)) + ')^2'; });
      /* long sums wrap onto aligned rows of three terms */
      var rows = function (lhs, ts, res) {
        var out = [], k;
        for (k = 0; k < ts.length; k += 3) out.push(ts.slice(k, k + 3).join('+'));
        if (!out.length) out = ['0'];
        return UI.td('\\begin{aligned}' + lhs + ' &= ' + out.join('\\\\ &\\quad + ') + '\\\\ &= ' + res + '\\end{aligned}');
      };
      var dterms = M.range(n).map(function (q) { return UI.fx(d[q], 2) + '\\cdot ' + (f[q] < 0 ? '(' + UI.fx(f[q], 2) + ')' : UI.fx(f[q], 2)) + '^2'; });
      UI.html($('#c8-qf'),
        '<p><b>Left side, through the matrices</b></p>' +
        rows('f^\\top Df=\\sum_i d_if_i^2', dterms, f3(fDf)) +
        UI.td('f^\\top Wf=\\sum_{i,j}w_{ij}f_if_j=2\\!\\!\\sum_{\\text{edges}}\\!\\! w_{ij}f_if_j=' + f3(fWf)) +
        UI.td('f^\\top Lf=' + f3(fDf) + '-' + (fWf < 0 ? '(' + f3(fWf) + ')' : f3(fWf)) + '=\\mathbf{' + f3(byMat) + '}') +
        '<p><b>Right side, edge by edge</b></p>' +
        rows('\\sum_{\\text{edges}}w_{ij}(f_i-f_j)^2', terms, '\\mathbf{' + f3(qf.byPairs) + '}') +
        '<p class="' + (Math.abs(byMat - qf.byPairs) < 1e-9 ? 'c-ok' : 'c-bad') + '">' + (Math.abs(byMat - qf.byPairs) < 1e-9 ? '✓ Both sides agree.' : 'Mismatch!') + '</p>');
    }
    $('#c8-f').addEventListener('input', function (ev) { var i = +ev.target.dataset.i, v = parseFloat(ev.target.value); if (isFinite(v)) { fvec[i] = v; drawQF(); } });
    $('#c8-fbtn').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var t = b.dataset.f, n = G.n;
      if (t === 'const') fvec = M.range(n).map(function () { return 1; });
      else if (t === 'ind') fvec = M.range(n).map(function (i) { return S.comp.labels[i] === S.comp.labels[0] ? 1 : 0; });
      else if (t === 'u2') fvec = S.E.vecs[Math.min(1, n - 1)].map(function (v) { return +v.toFixed(3); });
      else { var r = M.rng(Date.now() % 100000); fvec = M.range(n).map(function () { return Math.floor(r() * 7) - 3; }); }
      drawQF();
    });

    function update() { compute(); drawGraph(); explain(); drawMats(); drawEig(); drawQF(); }
    update();

    UI.miniQ($('#c8-q-quad'), {
      key: 'm8.quad',
      prompt: '<p>A path graph 1–2–3 has weights ' + UI.tx('w_{12}=2') + ' and ' + UI.tx('w_{23}=3') + '. Let ' + UI.tx('f=(1,1,0)') + '. What is ' + UI.tx('f^\\top Lf') + '?</p>',
      answer: 3, tol: 1e-6,
      hints: ['Use the edge form: one term per edge, ' + UI.tx('w_{ij}(f_i-f_j)^2') + '.', 'Edge 1–2: ' + UI.tx('2(1-1)^2=0') + '. Now do edge 2–3.'],
      explain: '<ol><li>' + UI.tx('f^\\top Lf=\\sum_{\\text{edges}}w_{ij}(f_i-f_j)^2') + '.</li><li>Edge 1–2: ' + UI.tx('2\\,(1-1)^2=0') + '. Edge 2–3: ' + UI.tx('3\\,(1-0)^2=3') + '.</li><li>Total ' + UI.tx('=3') + '. Check with matrices: ' + UI.tx('L=\\begin{bmatrix}2&-2&0\\\\-2&5&-3\\\\0&-3&3\\end{bmatrix}') + ', ' + UI.tx('Lf=(0,3,-3)') + ', ' + UI.tx('f^\\top Lf=0+3+0=3') + '. The only cost is the one edge whose ends disagree.</li></ol>'
    });
    UI.miniQ($('#c8-q-zero'), {
      key: 'm8.zero',
      prompt: '<p>A 7-node graph has Laplacian eigenvalues ' + UI.tx('0,\\ 0,\\ 0,\\ 0.8,\\ 1.9,\\ 3.0,\\ 4.3') + '. What can you conclude?</p>',
      options: ['The graph has exactly 3 connected components, and the three zero-eigenvalue eigenvectors are constant on each of them.',
        'The graph has 3 nodes with degree 0.',
        'The graph has 4 connected components (one per non-zero eigenvalue).',
        'Nothing; eigenvalues of L do not relate to connectivity.'],
      correct: 0,
      hints: ['How many times does 0 appear?', 'The multiplicity of eigenvalue 0 equals the number of connected components. An isolated node is one component, but components can be larger.'],
      explain: '<p>The multiplicity of 0 is 3, so there are 3 connected components and the null space is ' + UI.tx('\\operatorname{span}\\{\\mathbf 1_{A_1},\\mathbf 1_{A_2},\\mathbf 1_{A_3}\\}') + '. Nothing says the components are single nodes (B is wrong), and non-zero eigenvalues do not count components (C is wrong).</p>'
    });

    /* ================================================================ weak bridge */
    var BG = { n: 6, pos: [[0.05, 0.12], [0.05, 0.88], [0.36, 0.5], [0.64, 0.5], [0.95, 0.12], [0.95, 0.88]], edges: [] };
    var curve = M.range(51).map(function (t) { var e = t / 50; return [e, M.fiedler(M.bridgeW(e)).lambda2]; });
    function drawBridge() {
      var eps = +$('#c8-eps').value; $('#c8-eps-v').textContent = eps.toFixed(2);
      var W = M.bridgeW(eps), F = M.fiedler(W), v = F.vec, vmax = Math.max.apply(null, v.map(Math.abs));
      BG.edges = []; for (var i = 0; i < 6; i++) for (var j = i + 1; j < 6; j++) if (W[i][j] > 0) BG.edges.push({ i: i, j: j, w: W[i][j] });
      CG.draw($('#c8-bg'), BG, { W: 300, H: 240, pad: 28, r: 15, nodeFill: function (i) { return CG.div(v[i], vmax); }, nodeSub: function (i) { return f2(v[i]); },
        edgeClass: function (e) { return e.i === 2 && e.j === 3 ? 'bridge' : ''; } });
      if (eps === 0) { var a = CG.px(BG.pos[2], { W: 300, H: 240, pad: 28 }), b = CG.px(BG.pos[3], { W: 300, H: 240, pad: 28 }); UI.el('line', { x1: a[0] + 15, y1: a[1], x2: b[0] - 15, y2: b[1], 'class': 'c-nobridge' }, $('#c8-bg').firstChild); }
      /* lambda2 curve */
      var Fr = CG.frame($('#c8-bl'), { W: 300, H: 240, m: { l: 44, r: 10, t: 10, b: 34 }, x: [0, 1], y: [0, 0.7], xlabel: 'ε', ylabel: 'λ₂' });
      UI.el('path', { d: 'M' + Fr.sx(0) + ' ' + Fr.sy(0) + 'L' + Fr.sx(1) + ' ' + Fr.sy(M.bridgeLambda2Approx(1)), 'class': 'lt' }, Fr.g);
      UI.el('path', { d: curve.map(function (p, k) { return (k ? 'L' : 'M') + Fr.sx(p[0]).toFixed(1) + ' ' + Fr.sy(p[1]).toFixed(1); }).join(''), 'class': 'l1' }, Fr.g);
      UI.el('circle', { cx: Fr.sx(eps), cy: Fr.sy(F.lambda2), r: 5.5, 'class': 'best' }, Fr.g);
      /* fiedler bars */
      var Fb = CG.frame($('#c8-bv'), { W: 300, H: 240, m: { l: 44, r: 10, t: 10, b: 34 }, x: [0.4, 6.6], y: [-0.6, 0.6], xt: [1, 2, 3, 4, 5, 6], yt: [-0.5, -0.25, 0, 0.25, 0.5], xlabel: 'node', ylabel: 'u₂ entry' });
      v.forEach(function (x, i) {
        var y0 = Fb.sy(0), y1 = Fb.sy(x);
        UI.el('rect', { x: Fb.sx(i + 1) - 14, y: Math.min(y0, y1), width: 28, height: Math.max(1, Math.abs(y1 - y0)), fill: x >= 0 ? '#2563eb' : '#e8590c', 'fill-opacity': 0.8 }, Fb.g);
      });
      UI.el('line', { x1: Fb.sx(0.4), x2: Fb.sx(6.6), y1: Fb.sy(0), y2: Fb.sy(0), 'class': 'marker' }, Fb.g);
      $('#c8-bvals').innerHTML = '<span class="mini">eigenvalues of L:</span>' + F.vals.map(function (l, j) { return '<span class="c-eig' + (Math.abs(l) < 1e-9 ? ' zero' : '') + (j === 1 ? ' fied' : '') + '">λ<sub>' + (j + 1) + '</sub> = ' + f3(l) + '</span>'; }).join('');
      UI.html($('#c8-bnote'), eps === 0 ?
        '<p><b>ε = 0: two components.</b> Two zero eigenvalues. The second eigenvector (taken orthogonal to ' + UI.tx('\\mathbf 1') + ') is exactly ' + UI.tx('\\pm 1/\\sqrt6\\approx\\pm0.408') + ', <b>piecewise constant</b>: one value per triangle.</p>' :
        '<p><b>ε = ' + eps.toFixed(2) + ':</b> one component, so only ' + UI.tx('\\lambda_1=0') + '. The old second zero has lifted to ' + UI.tx('\\lambda_2=' + f3(F.lambda2)) + ' (first-order guess ' + f3(M.bridgeLambda2Approx(eps)) + '). ' +
        'The Fiedler vector is no longer exactly constant per triangle. The bridge nodes 3 and 4 are pulled toward each other (' + f3(v[2]) + ' and ' + f3(v[3]) + '), but the <b>sign</b> still splits {1,2,3} from {4,5,6}. ' +
        'This is why spectral clustering still works on <i>nearly</i> disconnected graphs: the eigenvectors are perturbed only a little, and thresholding or K-means on them recovers the groups.</p>');
    }
    $('#c8-eps').addEventListener('input', drawBridge);
    drawBridge();
    UI.miniQ($('#c8-q-bridge'), {
      key: 'm8.bridge',
      prompt: '<p>Two components are joined by a single new edge of small weight ' + UI.tx('\\varepsilon') + '. What happens to the Laplacian&rsquo;s eigenvalues?</p>',
      options: ['One of the two zero eigenvalues stays at 0; the other becomes a small positive λ₂ that grows roughly in proportion to ε, and its eigenvector still has opposite signs on the two groups.',
        'Both zero eigenvalues become positive.',
        'Nothing changes until ε is larger than the weakest edge inside a component.',
        'λ₂ becomes negative, signalling the bridge.'],
      correct: 0,
      hints: ['Is the new graph connected? How many zero eigenvalues must it have?', 'L stays positive semi-definite. For the bridge, ' + UI.tx('f^\\top\\Delta L f=\\varepsilon(f_a-f_b)^2') + '.'],
      explain: '<p>The graph is now connected, so exactly one eigenvalue is 0 (eigenvector ' + UI.tx('\\mathbf 1') + '). ' + UI.tx('L') + ' is PSD, so nothing goes negative. To first order ' + UI.tx('\\lambda_2\\approx\\varepsilon(f_a-f_b)^2') + ' with ' + UI.tx('f') + ' the old piecewise-constant vector, which is proportional to ε. The eigenvector changes continuously, so its sign pattern still separates the groups.</p>'
    });

    /* ================================================================ pipeline */
    $('#c8-ds').innerHTML = M.DATASETS.map(function (d) { return '<option value="' + d.id + '"' + (d.id === 'circles' ? ' selected' : '') + '>' + d.name + '</option>'; }).join('');
    var P = {}, timer = null;
    function axesOptions(K) {
      var cur = $('#c8-ax').value, opts = [];
      for (var a = 0; a < K; a++) for (var b = a + 1; b < K; b++) opts.push([a, b]);
      $('#c8-ax').innerHTML = opts.map(function (o) { var v = o[0] + ',' + o[1]; return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>u' + (o[0] + 1) + ' vs u' + (o[1] + 1) + '</option>'; }).join('');
      if (opts.length === 1 || !opts.some(function (o) { return o[0] + ',' + o[1] === cur; })) {
        var def = K >= 3 ? '1,2' : '0,1'; $('#c8-ax').value = def;
      }
    }
    function schedule() { $('#c8-time').textContent = 'computing…'; clearTimeout(timer); timer = setTimeout(runPipe, 180); }
    function runPipe() {
      var ds = $('#c8-ds').value, K = +$('#c8-K').value, knn = +$('#c8-knn-sel').value, sig = +$('#c8-sig').value, lap = $('#c8-lap').value;
      var D = M.makeData(ds, 7, 0.8), t0 = performance.now();
      var sp = M.spectral(D.X, K, { sigma: sig, knn: knn, laplacian: lap, seed: 3 });
      var dt = performance.now() - t0, km = M.kmeans(D.X, K, { seed: 3 });
      P = { D: D, sp: sp, K: K, km: km, lap: lap, knn: knn, sig: sig, dt: dt, comp: M.components(sp.W).count };
      axesOptions(K); drawPipe();
    }
    function bounds(X, pad) {
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      X.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      var dx = (x1 - x0) || 1, dy = (y1 - y0) || 1;
      return { x: [x0 - pad * dx, x1 + pad * dx], y: [y0 - pad * dy, y1 + pad * dy] };
    }
    function scatter(svg, X, fill, edges) {
      var b = bounds(X, 0.08);
      var F = CG.frame(svg, { W: 300, H: 300, m: { l: 6, r: 6, t: 6, b: 6 }, x: b.x, y: b.y, equal: true, grid: false, xt: [], yt: [] });
      if (edges) edges(F);
      X.forEach(function (x, i) { UI.el('circle', { cx: F.sx(x[0]), cy: F.sy(x[1]), r: 3.4, fill: fill(i), 'class': 'pt c-pp', 'data-n': i }, F.g); });
      return F;
    }
    function drawPipe() {
      var D = P.D, sp = P.sp, K = P.K, X = D.X, z = sp.z, N = X.length;
      var ax = $('#c8-ax').value.split(',').map(Number);
      scatter($('#c8-p1'), X, function () { return '#64748b'; });
      scatter($('#c8-p2'), X, function () { return '#64748b'; }, function (F) {
        var list = [];
        for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) if (sp.W[i][j] > 0.02) list.push([sp.W[i][j], i, j]);
        list.sort(function (a, b) { return b[0] - a[0]; }); list = list.slice(0, 2600);
        list.forEach(function (l) { UI.el('line', { x1: F.sx(X[l[1]][0]), y1: F.sy(X[l[1]][1]), x2: F.sx(X[l[2]][0]), y2: F.sy(X[l[2]][1]), stroke: '#1e293b', 'stroke-opacity': (0.08 + 0.5 * l[0]).toFixed(2), 'stroke-width': 0.8 }, F.g); });
      });
      var Y = (P.lap === 'sym' ? sp.Y : sp.U).map(function (r) { return [r[ax[0]], r[ax[1]]]; });
      var jit = M.rng(5);
      Y = Y.map(function (p) { return [p[0] + (jit() - 0.5) * 1e-3, p[1] + (jit() - 0.5) * 1e-3]; });
      scatter($('#c8-p3'), Y, function (i) { return UI.col(z[i]); });
      scatter($('#c8-p4'), X, function (i) { return UI.col(z[i]); });
      /* spectrum */
      var m = Math.min(10, sp.vals.length), vm = Math.max(sp.vals[m - 1], 1e-3) * 1.1;
      var Fs = CG.frame($('#c8-spec'), { W: 420, H: 170, m: { l: 46, r: 10, t: 10, b: 30 }, x: [0.4, m + 0.6], y: [0, vm], xt: M.range(m).map(function (q) { return q + 1; }), ny: 3, xlabel: 'index k' });
      for (var q = 0; q < m; q++) UI.el('rect', { x: Fs.sx(q + 1) - 9, y: Fs.sy(Math.max(sp.vals[q], 0)), width: 18, height: Math.max(1, Fs.sy(0) - Fs.sy(Math.max(sp.vals[q], 0))), fill: q < K ? '#2563eb' : '#cbd5e1' }, Fs.g);
      UI.el('line', { x1: Fs.sx(K + 0.5), x2: Fs.sx(K + 0.5), y1: Fs.sy(0), y2: Fs.sy(vm), 'class': 'split' }, Fs.g);
      var gap = sp.vals[K] - sp.vals[K - 1];
      var accS = M.matchAccuracy(z, D.y, Math.max(K, D.K)), accK = M.matchAccuracy(P.km.z, D.y, Math.max(K, D.K));
      $('#c8-stats').innerHTML = UI.stat('spectral agreement', Math.round(100 * accS) + '%', accS > 0.95 ? 'ok' : '') + UI.stat('K-means on raw x', Math.round(100 * accK) + '%') +
        UI.stat('graph components', P.comp) + UI.stat('λ' + K + ' → λ' + (K + 1), UI.fmt(sp.vals[K - 1], 4) + ' → ' + UI.fmt(sp.vals[K], 4));
      $('#c8-time').textContent = 'N = ' + N + ' · eigen-decomposition ' + Math.round(P.dt) + ' ms';
      $('#c8-pipe-note').innerHTML = '<p>Agreement is the best match of cluster labels to the generating labels over all relabelings. ' +
        (P.comp >= K ? 'The graph has <b>' + P.comp + '</b> components, at least K, so the first K eigenvalues are ≈ 0 and the embedding collapses each component to a point.' :
          'The graph is connected into ' + P.comp + ' piece' + (P.comp > 1 ? 's' : '') + '; clusters are found through the <i>nearly</i>-zero eigenvalues.') +
        ' In panel 3 all ' + N + ' points sit on top of each other in a few tight spots: that is the collapse described below.' +
        ' Try σ too small with the fully connected graph (everything becomes isolated) or too large (everything links to everything) and watch the embedding blur.</p>';
    }
    ['#c8-ds', '#c8-K', '#c8-knn-sel', '#c8-lap'].forEach(function (id) { $(id).addEventListener('change', schedule); });
    $('#c8-sig').addEventListener('input', function () { $('#c8-sig-v').textContent = (+this.value).toFixed(2); schedule(); });
    $('#c8-ax').addEventListener('change', drawPipe);
    /* linked hover */
    var pipe = $('.c-pipe', sec);
    pipe.addEventListener('pointerover', function (ev) {
      var t = ev.target.closest('[data-n]'); if (!t) return;
      $$('.c-hov', pipe).forEach(function (e) { e.classList.remove('c-hov'); });
      $$('[data-n="' + t.getAttribute('data-n') + '"]', pipe).forEach(function (e) { e.classList.add('c-hov'); e.parentNode.appendChild(e); });
    });
    pipe.addEventListener('pointerleave', function () { $$('.c-hov', pipe).forEach(function (e) { e.classList.remove('c-hov'); }); });
    runPipe();

    UI.miniQ($('#c8-q-pipe'), {
      key: 'm8.pipeline',
      prompt: '<p>On the two-moons data, K-means on raw coordinates fails, but K-means on the rows of ' + UI.tx('U') + ' succeeds. What is the best explanation?</p>',
      options: ['In the eigenvector embedding, each nearly-disconnected piece of the graph maps to an almost constant row of U, so the clusters become tight, separated blobs, which is exactly K-means&rsquo; ideal case.',
        'The eigenvectors rotate the data so that the moons become linearly separable along the x-axis of the original space.',
        'Spectral clustering uses a better initialization for K-means.',
        'The Laplacian removes noise points so fewer points remain.'],
      correct: 0,
      hints: ['What do zero-eigenvalue eigenvectors look like on a disconnected graph?', 'Points in the same component get identical (or nearly identical) rows of U.'],
      explain: '<p>The embedding is a <i>change of representation</i>: ' + UI.tx('x_i\\mapsto y_i=U_{i,:}/\\lVert U_{i,:}\\rVert') + '. For a graph that is nearly a union of ' + UI.tx('K') + ' components, the first ' + UI.tx('K') + ' eigenvectors are nearly piecewise constant, so all ' + UI.tx('y_i') + ' in a cluster are close to one point, and different clusters are near-orthogonal. K-means is then trivial. The original coordinates are not linearly transformed (B), and the initialization is not the point (C).</p>'
    });
  });
})();
