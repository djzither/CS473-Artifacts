/* ============================================================================
   Clustering Lab: exam questions (no DOM). Numeric answers are computed with
   model.js so the key can never drift from the math on the page.
   build(M) -> [{ id, topic, type:'num'|'mc', prompt, answer, tol, options, correct, steps:[html] }]
   ========================================================================= */
(function (root) {
  'use strict';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function tx(s) { return '<span class="tex" data-tex="' + esc(s) + '"></span>'; }
  function f3(x) { return (Math.round(x * 1000) / 1000).toString(); }
  function texTable(n, rl, cl) {
    var h = '\\begin{array}{c|' + cl.map(function () { return 'c'; }).join('') + '}\\ & ' + cl.join(' & ') + '\\\\\\hline ';
    h += n.map(function (r, i) { return rl[i] + ' & ' + r.join(' & '); }).join('\\\\ ');
    return '<div class="tex-block" data-tex="' + esc(h + '\\end{array}') + '"></div>';
  }

  function build(M) {
    var Q = [], id = 0;
    function add(q) { q.id = ++id; Q.push(q); }

    /* ---------- concepts ---------- */
    add({ topic: 'Concepts', type: 'mc',
      prompt: '<p>Why is clustering called <b>unsupervised</b> learning?</p>',
      options: ['The algorithm is never given class labels; it must find groups from the inputs (or dissimilarities) alone.',
        'It uses labels, but only for a random subset of the points.',
        'It has no hyperparameters to tune.',
        'It minimizes a loss with no regularizer.'],
      correct: 0,
      steps: ['Supervised learning fits a map <i>x</i> → <i>y</i> from labeled pairs. In clustering (§21.1) we only see <i>x</i><sub>n</sub> (or a dissimilarity matrix <i>D</i>), and the &ldquo;labels&rdquo; (cluster ids) are invented by the algorithm.',
        'Option B describes semi-supervised learning. Options C and D are false: HAC has the linkage and metric to choose, K-means has K.'] });

    add({ topic: 'Concepts', type: 'mc',
      prompt: '<p>Agglomerative clustering is given only an ' + tx('N\\times N') + ' dissimilarity matrix ' + tx('D') + ', with no feature vectors. Which method can still run?</p>',
      options: ['K-means, because it only needs distances.', 'Hierarchical agglomerative clustering with single, complete or average linkage.',
        'Neither; both need raw feature vectors.', 'Only K-medians.'],
      correct: 1,
      steps: ['All three linkages (Eqs. 21.6–21.8) are functions of the entries ' + tx('d_{ii\'}') + ' alone, so HAC works on ' + tx('D') + ' directly.',
        'K-means needs feature vectors to average into centroids ' + tx('\\mu_k = \\frac{1}{N_k}\\sum_{n\\in k} x_n') + '; a matrix of distances has no &ldquo;mean point&rdquo;.'] });

    /* ---------- purity ---------- */
    var tabP = [[5, 1, 0], [1, 4, 1], [2, 0, 3]], TP0 = M.contingencyFromTable(tabP), pu = M.purity(TP0);
    add({ topic: 'Purity', type: 'num', answer: pu.value, tol: 0.006,
      prompt: '<p>Rows are clusters, columns are true classes (counts ' + tx('N_{ij}') + '). Compute the overall purity (Eq. 21.1) to 3 decimals.</p>' +
        texTable(tabP, ['u_1', 'u_2', 'u_3'], ['\\times', '\\circ', '\\diamond']),
      steps: ['Cluster sizes: ' + tx('N_1 = 6,\\ N_2 = 6,\\ N_3 = 5') + ', ' + tx('N = 17') + '.',
        'Cluster purities ' + tx('p_i = \\max_j N_{ij}/N_i') + ': ' + tx('5/6,\\ 4/6,\\ 3/5') + '.',
        'Weight by size: ' + tx('\\tfrac{6}{17}\\cdot\\tfrac56 + \\tfrac{6}{17}\\cdot\\tfrac46 + \\tfrac{5}{17}\\cdot\\tfrac35 = \\tfrac{5+4+3}{17} = \\tfrac{12}{17} \\approx ' + f3(pu.value)) + '.',
        'Shortcut: purity = (sum of each row&rsquo;s maximum) / N.'] });

    add({ topic: 'Purity', type: 'mc',
      prompt: '<p>Putting each of the ' + tx('N') + ' points in its own cluster gives purity 1. What is the best reason this is a bad clustering?</p>',
      options: ['Purity ignores how many clusters were used, so it rewards over-splitting; the clustering groups nothing.',
        'Purity is only defined for 2 classes.', 'Singleton clusters have purity 0, not 1.', 'Purity punishes large clusters.'],
      correct: 0,
      steps: ['Each singleton has one point, so ' + tx('\\max_j p_{ij} = 1') + ' for every cluster and the weighted average is 1.',
        'Purity only checks that each cluster is homogeneous. It never checks that points of the same class end up together, so it cannot see that we split every class apart. Rand index (FN pairs) and NMI do penalize this.'] });

    /* ---------- Rand ---------- */
    var tabR = [[3, 1], [0, 2]], TR = M.contingencyFromTable(tabR), RR = M.rand(TR);
    add({ topic: 'Rand index', type: 'num', answer: RR.TP, tol: 0.01,
      prompt: '<p>Six points: cluster ' + tx('u_1') + ' has 3 of class A and 1 of class B; cluster ' + tx('u_2') + ' has 2 of class B. How many <b>true positive</b> pairs are there?</p>' +
        texTable(tabR, ['u_1', 'u_2'], ['A', 'B']),
      steps: ['A TP pair is in the same cluster <i>and</i> the same class: count ' + tx('\\binom{N_{ij}}{2}') + ' in every cell.',
        tx('\\binom32 + \\binom12 + \\binom02 + \\binom22 = 3 + 0 + 0 + 1 = ' + RR.TP) + '.'] });
    add({ topic: 'Rand index', type: 'num', answer: RR.RI, tol: 0.006,
      prompt: '<p>Same table as the previous question. Compute the Rand index ' + tx('R = \\frac{TP+TN}{TP+FP+FN+TN}') + ' (Eq. 21.2) to 3 decimals.</p>' + texTable(tabR, ['u_1', 'u_2'], ['A', 'B']),
      steps: ['Total pairs ' + tx('\\binom62 = 15') + '.',
        'Pairs together in a cluster: ' + tx('TP+FP = \\binom42+\\binom22 = 7') + ', so ' + tx('FP = 7 - 4 = 3') + '.',
        'Pairs together in a class: ' + tx('TP+FN = \\binom32+\\binom32 = 6') + ', so ' + tx('FN = 6 - 4 = 2') + '.',
        tx('TN = 15 - 4 - 3 - 2 = 6') + '.',
        tx('R = \\frac{4+6}{15} = ' + f3(RR.RI)) + '.'] });
    add({ topic: 'Rand index', type: 'num', answer: 92 / 136, tol: 0.006,
      prompt: '<p>A clustering has ' + tx('TP=20,\\ FP=20,\\ FN=24,\\ TN=72') + '. What is the Rand index (3 decimals)?</p>',
      steps: [tx('R = \\frac{TP+TN}{TP+FP+FN+TN} = \\frac{20+72}{136} = ' + f3(92 / 136)) + '.', 'This is Murphy&rsquo;s Fig. 21.1 example.'] });
    add({ topic: 'Adjusted Rand', type: 'mc',
      prompt: '<p>You shuffle cluster labels at random (keeping cluster sizes). The Rand index of the shuffled clustering is about 0.57. Why does Murphy introduce the <b>adjusted</b> Rand index (Eq. 21.3)?</p>',
      options: ['Because random clusterings already score well above 0 on R, mostly from TN pairs; ARI rescales so chance ≈ 0 and perfect = 1.',
        'Because R can be negative.', 'Because R ignores true negatives.', 'Because R needs the number of clusters to equal the number of classes.'],
      correct: 0,
      steps: ['Most pairs are &ldquo;different class, different cluster&rdquo; even at random, so TN alone pushes R up.',
        tx('AR = \\frac{\\text{index} - \\mathbb E[\\text{index}]}{\\max\\text{index} - \\mathbb E[\\text{index}]}') + ' subtracts what chance would score, so a random labeling gives about 0, and only better-than-chance agreement is positive.'] });

    /* ---------- MI ---------- */
    add({ topic: 'Mutual information', type: 'mc',
      prompt: '<p>For a clustering ' + tx('U') + ' and true classes ' + tx('V') + ', ' + tx('\\mathbb I(U,V) = 0') + '. What does that mean?</p>',
      options: ['Knowing a point’s cluster tells you nothing about its class: the class mix is the same in every cluster.',
        'The clustering is perfect.', 'Every cluster is a single point.', 'There are as many clusters as classes.'],
      correct: 0,
      steps: [tx('\\mathbb I(U,V) = \\sum_{i,j} p_{UV}(i,j)\\log\\frac{p_{UV}(i,j)}{p_U(i)p_V(j)}') + ' is 0 exactly when ' + tx('p_{UV}(i,j) = p_U(i)p_V(j)') + ' for all cells, i.e. cluster and class are independent.',
        'Equivalently ' + tx('H(V\\mid U) = H(V)') + ': learning the cluster removes no uncertainty about the class.'] });
    var HU = M.entropy([2 / 8, 2 / 8, 4 / 8]);
    add({ topic: 'Mutual information', type: 'num', answer: HU, tol: 0.006,
      prompt: '<p>A clustering of ' + tx('N=8') + ' points has cluster sizes 2, 2 and 4. Compute the entropy ' + tx('H(U) = -\\sum_i p_U(i)\\log_2 p_U(i)') + ' in bits.</p>',
      steps: [tx('p_U = (\\tfrac28, \\tfrac28, \\tfrac48) = (0.25, 0.25, 0.5)') + '.',
        tx('H(U) = -[0.25\\log_2 0.25 + 0.25\\log_2 0.25 + 0.5\\log_2 0.5] = 0.5 + 0.5 + 0.5 = ' + f3(HU)) + ' bits.'] });
    var MIa = M.mutualInfo(M.contingencyFromTable([[4, 0], [0, 4]])), MIb = M.mutualInfo(M.contingencyFromTable([[2, 0], [2, 0], [0, 2], [0, 2]]));
    add({ topic: 'Mutual information', type: 'mc',
      prompt: '<p>Two classes of 4 points each. Clustering A uses 2 clusters that match the classes exactly. Clustering B splits each class in half (4 pure clusters). Which statement is true?</p>',
      options: ['Both have ' + tx('\\mathbb I = 1') + ' bit, but NMI is 1 for A and ' + f3(MIb.NMI) + ' for B.',
        'B has higher MI and higher NMI.', 'A and B have the same NMI.', 'B has lower MI than A.'],
      correct: 0,
      steps: ['In both, the cluster determines the class, so ' + tx('H(V\\mid U)=0') + ' and ' + tx('\\mathbb I = H(V) = 1') + ' bit (computed: A ' + f3(MIa.I) + ', B ' + f3(MIb.I) + ').',
        'NMI divides by ' + tx('[H(U)+H(V)]/2') + '. For A: ' + tx('(1+1)/2 = 1') + ' so NMI = 1. For B: ' + tx('H(U) = 2') + ', so ' + tx('(2+1)/2 = 1.5') + ' and NMI = ' + tx('1/1.5 \\approx ' + f3(MIb.NMI)) + '.',
        'This is why Eq. 21.5 normalizes: raw MI cannot see that B used needlessly many clusters.'] });

    /* ---------- linkage calculations ---------- */
    var P4 = [[0, 0], [1, 0], [4, 0], [4, 3]], D4 = M.distMatrix(P4), G = [0, 1], H = [2, 3];
    var setup = '<p>' + tx('G = \\{(0,0),\\,(1,0)\\}') + ' and ' + tx('H = \\{(4,0),\\,(4,3)\\}') + ', Euclidean distance.</p>';
    var all4 = 'The four cross distances: ' + tx('d((0,0),(4,0)) = 4,\\ d((0,0),(4,3)) = 5,\\ d((1,0),(4,0)) = 3,\\ d((1,0),(4,3)) = \\sqrt{18} \\approx 4.243') + '.';
    add({ topic: 'Linkage', type: 'num', answer: M.linkage(D4, G, H, 'single').value, tol: 0.006,
      prompt: setup + '<p>Compute the <b>single-linkage</b> distance ' + tx('d_{SL}(G,H)') + ' (Eq. 21.6).</p>',
      steps: [all4, tx('d_{SL} = \\min\\{4, 5, 3, 4.243\\} = 3') + ' (the closest pair).'] });
    add({ topic: 'Linkage', type: 'num', answer: M.linkage(D4, G, H, 'complete').value, tol: 0.006,
      prompt: setup + '<p>Compute the <b>complete-linkage</b> distance ' + tx('d_{CL}(G,H)') + ' (Eq. 21.7).</p>',
      steps: [all4, tx('d_{CL} = \\max\\{4, 5, 3, 4.243\\} = 5') + ' (the farthest pair).'] });
    var avg4 = M.linkage(D4, G, H, 'average').value;
    add({ topic: 'Linkage', type: 'num', answer: avg4, tol: 0.006,
      prompt: setup + '<p>Compute the <b>average-linkage</b> distance ' + tx('d_{avg}(G,H)') + ' (Eq. 21.8) to 3 decimals.</p>',
      steps: [all4, tx('d_{avg} = \\frac{1}{n_G n_H}\\sum_{i\\in G}\\sum_{i\'\\in H} d_{ii\'} = \\frac{4+5+3+4.243}{2\\cdot 2} = \\frac{16.243}{4} \\approx ' + f3(avg4))] });
    add({ topic: 'Linkage', type: 'num', answer: M.linkage(M.distMatrix(P4, 'manhattan'), G, H, 'complete').value, tol: 0.006,
      prompt: setup.replace('Euclidean', '<b>Manhattan</b>') + '<p>Compute ' + tx('d_{CL}(G,H)') + ' with ' + tx('d(x,x\') = |x_1-x_1\'| + |x_2-x_2\'|') + '.</p>',
      steps: ['Manhattan cross distances: ' + tx('4,\\ 4+3 = 7,\\ 3,\\ 3+3 = 6') + '.', tx('d_{CL} = \\max\\{4,7,3,6\\} = 7') + '.'] });

    /* ---------- next merge ---------- */
    var Dline = [[0, 1, 2.6, 5], [1, 0, 1.6, 4], [2.6, 1.6, 0, 2.4], [5, 4, 2.4, 0]];
    var mat = '<div class="tex-block" data-tex="' + esc('D=\\begin{array}{c|cccc} & A & B & C & D\\\\\\hline A&0&1&2.6&5\\\\B&1&0&1.6&4\\\\C&2.6&1.6&0&2.4\\\\D&5&4&2.4&0\\end{array}') + '"></div>';
    var hs = M.hac(Dline, 'single'), hc = M.hac(Dline, 'complete'), ha = M.hac(Dline, 'average');
    var name = function (m) { return '{' + m.members.map(function (i) { return 'ABCD'[i]; }).join(', ') + '}'; };
    var opts = ['{A, B} with C', '{C, D}', '{A, B} with D', 'B with C'];
    var key = function (m) { var s = name(m); return s === '{A, B, C}' ? 0 : s === '{C, D}' ? 1 : s === '{A, B, D}' ? 2 : 3; };
    add({ topic: 'Next merge', type: 'mc',
      prompt: '<p>Four points with dissimilarities</p>' + mat + '<p>The first merge is ' + tx('\\{A,B\\}') + ' at height 1. Using <b>single</b> linkage, what is merged next?</p>',
      options: opts, correct: key(hs.merges[1]),
      steps: ['Update the row for ' + tx('\\{A,B\\}') + ' with the minimum: ' + tx('d(\\{A,B\\},C) = \\min(2.6, 1.6) = 1.6') + ', ' + tx('d(\\{A,B\\},D) = \\min(5,4) = 4') + '.',
        'Remaining candidates: ' + tx('1.6,\\ 4,\\ d(C,D)=2.4') + '. The smallest is 1.6, so ' + tx('\\{A,B\\}') + ' merges with C at height ' + f3(hs.merges[1].height) + '.'] });
    add({ topic: 'Next merge', type: 'mc',
      prompt: '<p>Same matrix as before:</p>' + mat + '<p>Using <b>complete</b> linkage, after ' + tx('\\{A,B\\}') + ' merges at height 1, what is merged next?</p>',
      options: opts, correct: key(hc.merges[1]),
      steps: ['Complete linkage uses the maximum: ' + tx('d(\\{A,B\\},C) = \\max(2.6, 1.6) = 2.6') + ', ' + tx('d(\\{A,B\\},D) = \\max(5,4) = 5') + '.',
        'Candidates ' + tx('2.6,\\ 5,\\ d(C,D)=2.4') + '. Now ' + tx('\\{C,D\\}') + ' wins at ' + f3(hc.merges[1].height) + '. Same data, different linkage, different tree.'] });
    add({ topic: 'Next merge', type: 'num', answer: ha.merges[1].height, tol: 0.006,
      prompt: '<p>Same matrix:</p>' + mat + '<p>Using <b>average</b> linkage, at what height does the second merge happen?</p>',
      steps: [tx('d(\\{A,B\\},C) = \\tfrac{2.6+1.6}{2} = 2.1') + ', ' + tx('d(\\{A,B\\},D) = \\tfrac{5+4}{2} = 4.5') + ', ' + tx('d(C,D) = 2.4') + '.',
        'The minimum is 2.1, so ' + tx('\\{A,B\\}') + ' joins C at height ' + f3(ha.merges[1].height) + '.'] });

    /* ---------- dendrograms ---------- */
    var heights = [0.5, 1.0, 1.2, 3.0, 3.4, 7.8], kcut = 7 - heights.filter(function (h) { return h <= 2; }).length;
    add({ topic: 'Dendrograms', type: 'num', answer: kcut, tol: 0.01,
      prompt: '<p>HAC on ' + tx('N = 7') + ' points merges at heights ' + tx('0.5,\\ 1.0,\\ 1.2,\\ 3.0,\\ 3.4,\\ 7.8') + '. If you cut the dendrogram with a horizontal line at height 2.0, how many clusters do you get?</p>',
      steps: ['Every merge below the line is kept, every merge above it is undone.',
        'Three merges (0.5, 1.0, 1.2) are below 2.0. Each merge reduces the count by one: ' + tx('K = N - 3 = 7 - 3 = ' + kcut) + '.',
        'Equivalently, count the vertical lines the cut crosses.'] });
    add({ topic: 'Dendrograms', type: 'mc',
      prompt: '<p>For the same merge heights (0.5, 1.0, 1.2, 3.0, 3.4, 7.8), which number of clusters does the dendrogram most strongly suggest?</p>',
      options: ['K = 2: the jump from 3.4 to 7.8 is by far the largest gap', 'K = 7', 'K = 4: the jump from 1.2 to 3.0', 'K = 1, always'],
      correct: 0,
      steps: ['A long vertical stretch with no merges means the clusters at that level are well separated: any cut in that range gives the same answer.',
        'The gaps are 0.5, 0.2, 1.8, 0.4, 4.4. The biggest (3.4 → 7.8) is crossed by 2 vertical lines, so K = 2. The 1.2 → 3.0 gap (K = 4) is a weaker second choice.'] });

    /* ---------- complexity ---------- */
    add({ topic: 'Complexity', type: 'mc',
      prompt: '<p>Why does the naive agglomerative algorithm take ' + tx('O(N^3)') + ' time?</p>',
      options: ['There are N − 1 merges, and before each one we scan all O(N²) pairs of current clusters for the minimum.',
        'Computing the N × N matrix D takes O(N³).', 'Each linkage computation takes O(N³).', 'Sorting the merge heights takes O(N³).'],
      correct: 0,
      steps: ['Building ' + tx('D') + ' costs ' + tx('O(N^2)') + ' once.',
        'Step ' + tx('t') + ' has ' + tx('k = N-t') + ' clusters and scans ' + tx('k(k-1)/2') + ' pairs; summing over ' + tx('k = N,\\dots,2') + ' gives about ' + tx('N^3/6 = O(N^3)') + '.',
        'Updating the merged row with Lance–Williams is only ' + tx('O(N)') + ' per step.'] });
    add({ topic: 'Complexity', type: 'mc',
      prompt: '<p>How can single linkage be computed in ' + tx('O(N^2)') + ' time?</p>',
      options: ['Its merges are exactly the edges of a minimum spanning tree, taken shortest first, and Prim’s algorithm builds the MST in O(N²) on a dense matrix.',
        'By using a priority queue.', 'By sorting the points by x-coordinate.', 'It cannot; single linkage is O(N³).'],
      correct: 0,
      steps: ['Single linkage merges the two groups joined by the shortest remaining edge between different groups, which is Kruskal&rsquo;s MST rule.',
        'So the dendrogram is the MST with edges sorted by length. Prim builds the MST in ' + tx('O(N^2)') + '; sorting ' + tx('N-1') + ' edges adds ' + tx('O(N\\log N)') + '. (SLINK achieves the same bound.)',
        'A priority queue gives ' + tx('O(N^2\\log N)') + ' for any linkage, which is not the bound asked for.'] });
    add({ topic: 'Complexity', type: 'mc',
      prompt: '<p>Which statement best contrasts K-means with hierarchical agglomerative clustering?</p>',
      options: ['K-means needs K and feature vectors, costs O(NKD) per iteration and depends on initialization; HAC needs only D, builds a whole tree for every K, and is deterministic but costs O(N²) memory and up to O(N³) time.',
        'Both need K in advance.', 'HAC is always faster than K-means.', 'K-means produces a dendrogram.'],
      correct: 0,
      steps: ['K-means represents each cluster by a centroid and reassigns points; it returns one flat partition for the chosen K.',
        'HAC never computes centroids for these linkages. It merges groups bottom-up, and the dendrogram encodes the partitions for every K at once.'] });

    /* ---------- invariance ---------- */
    add({ topic: 'Linkage', type: 'mc',
      prompt: '<p>You replace every dissimilarity by ' + tx('d^2') + '. Which linkages are guaranteed to produce the same dendrogram shape (same merge order)?</p>',
      options: ['Single and complete, but not average.', 'All three.', 'Only average.', 'None of them.'],
      correct: 0,
      steps: ['Single and complete linkage only take a min or a max, which depends only on the <i>order</i> of the distances. A strictly increasing ' + tx('f') + ' keeps that order, so every comparison comes out the same (only the heights relabel).',
        'Average linkage compares means, and ' + tx('\\overline{f(d)} \\ne f(\\bar d)') + ' in general: e.g. means of ' + tx('\\{1, 5\\}') + ' and ' + tx('\\{3.5, 3.5\\}') + ' are 3 vs 3.5, but after squaring they are 13 vs 12.25. The order flips.'] });
    return Q;
  }

  var API = { build: build };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.CQ = API;
})(this);
