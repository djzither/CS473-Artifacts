/* ============================================================================
   Clustering Lab: the math, with no DOM.   Murphy PML §21.1–21.2
   Works in the browser (window.CM) and in node (module.exports).
   ========================================================================= */
(function (root) {
  'use strict';
  var M = {};

  /* ---------- random numbers ---------- */
  M.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  M.gauss = function (r) { var u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  M.round1 = function (v) { return Math.round(v * 10) / 10; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- distances (§21.1: the dissimilarity d_ij) ---------- */
  M.dist = function (a, b, metric) {
    var dx = a[0] - b[0], dy = a[1] - b[1];
    return metric === 'manhattan' ? Math.abs(dx) + Math.abs(dy) : Math.sqrt(dx * dx + dy * dy);
  };
  M.distMatrix = function (P, metric) {
    var N = P.length, D = [];
    for (var i = 0; i < N; i++) { D.push(new Array(N)); D[i][i] = 0; }
    for (i = 0; i < N; i++) for (var j = i + 1; j < N; j++) D[i][j] = D[j][i] = M.dist(P[i], P[j], metric);
    return D;
  };

  /* ---------- linkage between two groups (Eqs. 21.6–21.8) ----------
     returns { value, pairs:[{i,j,d}], best:{i,j,d}|null, sum } */
  M.linkage = function (D, G, H, method) {
    var pairs = [], sum = 0, lo = null, hi = null;
    G.forEach(function (i) {
      H.forEach(function (j) {
        var p = { i: i, j: j, d: D[i][j] }; pairs.push(p); sum += p.d;
        if (!lo || p.d < lo.d) lo = p;
        if (!hi || p.d > hi.d) hi = p;
      });
    });
    var v = method === 'single' ? lo.d : method === 'complete' ? hi.d : sum / pairs.length;
    return { value: v, pairs: pairs, best: method === 'single' ? lo : method === 'complete' ? hi : null, lo: lo, hi: hi, sum: sum };
  };

  /* Lance–Williams update for the three linkages: d(G∪H, K) from d(G,K), d(H,K). Exact for all three. */
  function lw(method, dgk, dhk, ng, nh) {
    if (method === 'single') return Math.min(dgk, dhk);
    if (method === 'complete') return Math.max(dgk, dhk);
    return (ng * dgk + nh * dhk) / (ng + nh);
  }

  /* ---------- naive agglomerative clustering (§21.2.1, Algorithm 21.1): O(N³) ----------
     Each step scans every pair of active clusters for the minimum (O(k²)), merges it, and
     updates one row of the cluster dissimilarity matrix (O(k)).
     Ties are broken by the lowest point index (scan order).
     merges[t] = { a, b, height, size, members }   nodes: leaves 0..N-1, merge t makes node N+t */
  M.hac = function (D, method) {
    var N = D.length, C = D.map(function (r) { return r.slice(); });
    var active = [], size = [], node = [], members = [], merges = [], comps = 0, updates = 0;
    for (var i = 0; i < N; i++) { active[i] = true; size[i] = 1; node[i] = i; members[i] = [i]; }
    for (var step = 0; step < N - 1; step++) {
      var bi = -1, bj = -1, bd = Infinity;
      for (i = 0; i < N; i++) {
        if (!active[i]) continue;
        for (var j = i + 1; j < N; j++) {
          if (!active[j]) continue;
          comps++;
          if (C[i][j] < bd - 1e-12) { bd = C[i][j]; bi = i; bj = j; }
        }
      }
      var ni = size[bi], nj = size[bj];
      for (var k = 0; k < N; k++) {
        if (!active[k] || k === bi || k === bj) continue;
        C[bi][k] = C[k][bi] = lw(method, C[bi][k], C[bj][k], ni, nj); updates++;
      }
      active[bj] = false;
      var mem = members[bi].concat(members[bj]).sort(function (x, y) { return x - y; });
      merges.push({ a: node[bi], b: node[bj], height: bd, size: ni + nj, members: mem });
      node[bi] = N + step; size[bi] = ni + nj; members[bi] = mem;
    }
    return { N: N, merges: merges, comps: comps, updates: updates, method: method };
  };

  /* ---------- priority-queue version: O(N² log N) ----------
     All pair distances go in a binary min-heap. Stale entries (involving a cluster that has since
     merged) are skipped when popped ("lazy deletion"). Each merge pushes O(N) new entries. */
  M.hacHeap = function (D, method) {
    var N = D.length, C = D.map(function (r) { return r.slice(); });
    var heap = [], heapOps = 0, logCost = 0;
    function less(x, y) { return x[0] < y[0] || (x[0] === y[0] && (x[1] < y[1] || (x[1] === y[1] && x[2] < y[2]))); }
    function push(e) {
      heap.push(e); heapOps++; logCost += Math.log2(heap.length + 1);
      var c = heap.length - 1;
      while (c > 0) { var p = (c - 1) >> 1; if (less(heap[c], heap[p])) { var t = heap[c]; heap[c] = heap[p]; heap[p] = t; c = p; } else break; }
    }
    function pop() {
      heapOps++; logCost += Math.log2(heap.length + 1);
      var top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last; var c = 0;
        for (;;) {
          var l = 2 * c + 1, r = l + 1, m = c;
          if (l < heap.length && less(heap[l], heap[m])) m = l;
          if (r < heap.length && less(heap[r], heap[m])) m = r;
          if (m === c) break;
          var t = heap[c]; heap[c] = heap[m]; heap[m] = t; c = m;
        }
      }
      return top;
    }
    var active = [], ver = [], size = [], node = [], members = [], merges = [];
    for (var i = 0; i < N; i++) { active[i] = true; ver[i] = 0; size[i] = 1; node[i] = i; members[i] = [i]; }
    for (i = 0; i < N; i++) for (var j = i + 1; j < N; j++) push([C[i][j], i, j, 0, 0]);
    for (var step = 0; step < N - 1; step++) {
      var e;
      do { e = pop(); } while (!(active[e[1]] && active[e[2]] && ver[e[1]] === e[3] && ver[e[2]] === e[4]));
      var bi = e[1], bj = e[2], ni = size[bi], nj = size[bj];
      active[bj] = false; ver[bi]++;
      var mem = members[bi].concat(members[bj]).sort(function (x, y) { return x - y; });
      merges.push({ a: node[bi], b: node[bj], height: e[0], size: ni + nj, members: mem });
      node[bi] = N + step; size[bi] = ni + nj; members[bi] = mem;
      for (var k = 0; k < N; k++) {
        if (!active[k] || k === bi) continue;
        C[bi][k] = C[k][bi] = lw(method, C[bi][k], C[bj][k], ni, nj);
        var a = Math.min(bi, k), b = Math.max(bi, k);
        push([C[bi][k], a, b, ver[a], ver[b]]);
      }
    }
    return { N: N, merges: merges, heapOps: heapOps, logCost: logCost };
  };

  /* ---------- minimum spanning tree (Prim, O(N²)) and single linkage from it ---------- */
  M.mst = function (D) {
    var N = D.length, inT = [], best = [], from = [], edges = [], comps = 0;
    if (!N) return { edges: edges, comps: 0 };
    for (var i = 0; i < N; i++) { inT[i] = false; best[i] = Infinity; from[i] = -1; }
    best[0] = 0;
    for (var it = 0; it < N; it++) {
      var u = -1;
      for (i = 0; i < N; i++) { if (!inT[i]) { comps++; if (u < 0 || best[i] < best[u]) u = i; } }
      inT[u] = true;
      if (from[u] >= 0) edges.push({ u: from[u], v: u, w: best[u] });
      for (var v = 0; v < N; v++) { if (!inT[v]) { comps++; if (D[u][v] < best[v]) { best[v] = D[u][v]; from[v] = u; } } }
    }
    return { edges: edges, comps: comps };
  };
  /* Single linkage = Kruskal on the MST edges, shortest first: the merge heights are the sorted MST weights. */
  M.singleFromMST = function (D) {
    var N = D.length, t = M.mst(D), E = t.edges.slice().sort(function (x, y) { return x.w - y.w; });
    var par = [], node = [], members = [];
    for (var i = 0; i < N; i++) { par[i] = i; node[i] = i; members[i] = [i]; }
    function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
    var merges = [];
    E.forEach(function (e, s) {
      var a = find(e.u), b = find(e.v);
      var mem = members[a].concat(members[b]).sort(function (x, y) { return x - y; });
      merges.push({ a: node[a], b: node[b], height: e.w, size: mem.length, members: mem });
      par[b] = a; node[a] = N + s; members[a] = mem;
    });
    return { N: N, merges: merges, comps: t.comps, edges: t.edges };
  };

  /* ---------- cutting the tree ---------- */
  /* Number of clusters after cutting at height h (merges at height ≤ h are kept). */
  M.kAtHeight = function (merges, N, h) {
    var c = 0; merges.forEach(function (m) { if (m.height <= h + 1e-12) c++; });
    return N - c;
  };
  /* Colors that stay put as K changes: the root is color 0; undoing a merge (going down the tree)
     lets the child holding the lower point index keep its parent's color, and the other child takes
     the next new color. Returns { col (per node), point (per leaf), K, firstAbove } */
  M.cutColors = function (N, merges, K) {
    K = clamp(Math.round(K), 1, Math.max(1, N));
    var total = N + merges.length, parent = [], minIdx = [], col = [];
    for (var n = 0; n < total; n++) { parent[n] = -1; col[n] = -1; minIdx[n] = n; }
    merges.forEach(function (m, t) { parent[m.a] = N + t; parent[m.b] = N + t; minIdx[N + t] = Math.min(minIdx[m.a], minIdx[m.b]); });
    var firstAbove = 2 * N - K; /* node ids ≥ this lie above the cut */
    if (total) col[total - 1] = 0;
    var next = 1;
    for (n = total - 1; n >= N && n >= firstAbove; n--) {
      var m = merges[n - N], c = col[n];
      var inh = minIdx[m.a] < minIdx[m.b] ? m.a : m.b, oth = inh === m.a ? m.b : m.a;
      col[inh] = c; col[oth] = next++;
    }
    for (n = Math.min(firstAbove, total) - 1; n >= 0; n--) if (col[n] < 0) col[n] = col[parent[n]];
    return { col: col, point: col.slice(0, N), K: K, firstAbove: firstAbove };
  };
  /* Clusters (lists of point indices) after the first t merges. */
  M.clustersAtStep = function (N, merges, t) {
    var par = [];
    for (var i = 0; i < N; i++) par[i] = i;
    function find(x) { while (par[x] !== x) x = par[x]; return x; }
    var rootOf = {};
    for (i = 0; i < N; i++) rootOf[i] = i;
    for (var s = 0; s < t; s++) {
      var m = merges[s], a = m.members[0];
      m.members.forEach(function (p) { par[find(p)] = find(a); });
    }
    var groups = {};
    for (i = 0; i < N; i++) { var r = find(i); (groups[r] = groups[r] || []).push(i); }
    return Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (x, y) { return x[0] - y[0]; });
  };
  /* Leaf order for drawing a dendrogram without crossings. */
  M.leafOrder = function (N, merges) {
    if (N === 0) return [];
    if (!merges.length) return [0];
    var out = [];
    (function walk(n) {
      if (n < N) { out.push(n); return; }
      var m = merges[n - N]; walk(m.a); walk(m.b);
    })(N + merges.length - 1);
    return out;
  };
  /* A merge-order signature: the member set created at each step. Equal signatures = same tree shape. */
  M.signature = function (merges) { return merges.map(function (m) { return m.members.join(','); }); };
  M.firstDifference = function (s1, s2) {
    for (var i = 0; i < Math.max(s1.length, s2.length); i++) if (s1[i] !== s2[i]) return i;
    return -1;
  };

  /* ---------- strictly increasing transforms of d ---------- */
  M.transforms = {
    sq:     { name: 'd²',        tex: 'f(d)=d^2',          f: function (d) { return d * d; } },
    sqrt:   { name: '√d',        tex: 'f(d)=\\sqrt d',     f: function (d) { return Math.sqrt(d); } },
    log1p:  { name: 'log(1+d)',  tex: 'f(d)=\\log(1+d)',   f: function (d) { return Math.log(1 + d); } },
    exp:    { name: 'eᵈ',        tex: 'f(d)=e^{d}',        f: function (d) { return Math.exp(d); } },
    affine: { name: '3d + 2',    tex: 'f(d)=3d+2',         f: function (d) { return 3 * d + 2; } }
  };
  M.transformD = function (D, f) { return D.map(function (r, i) { return r.map(function (v, j) { return i === j ? 0 : f(v); }); }); };

  /* ---------- K-means (for the comparison in the complexity tab) ---------- */
  M.kmeans = function (P, K, seed) {
    var N = P.length, r = M.rng(seed || 1);
    K = clamp(K, 1, N);
    var C = [P[Math.floor(r() * N)].slice()];
    while (C.length < K) { /* k-means++ */
      var d2 = P.map(function (p) { var b = Infinity; C.forEach(function (c) { b = Math.min(b, Math.pow(M.dist(p, c), 2)); }); return b; });
      var tot = d2.reduce(function (s, v) { return s + v; }, 0), u = r() * tot, k = 0;
      if (tot === 0) { C.push(P[C.length % N].slice()); continue; }
      while (u > d2[k] && k < N - 1) { u -= d2[k]; k++; }
      C.push(P[k].slice());
    }
    var lab = new Array(N).fill(0), it = 0, changed = true;
    while (changed && it < 100) {
      changed = false; it++;
      for (var i = 0; i < N; i++) {
        var bk = 0, bd = Infinity;
        for (var c = 0; c < K; c++) { var d = M.dist(P[i], C[c]); if (d < bd) { bd = d; bk = c; } }
        if (lab[i] !== bk) { lab[i] = bk; changed = true; }
      }
      for (c = 0; c < K; c++) {
        var sx = 0, sy = 0, n = 0;
        for (i = 0; i < N; i++) if (lab[i] === c) { sx += P[i][0]; sy += P[i][1]; n++; }
        if (n) C[c] = [sx / n, sy / n];
      }
    }
    var inertia = 0; for (i = 0; i < N; i++) inertia += Math.pow(M.dist(P[i], C[lab[i]]), 2);
    return { labels: lab, centroids: C, iterations: it, inertia: inertia };
  };

  /* ---------- evaluation (§21.1.1) ---------- */
  M.choose2 = function (n) { return n * (n - 1) / 2; };
  /* rows = predicted clusters u_i, columns = true classes v_j; n[i][j] = |u_i ∩ v_j| */
  M.contingency = function (clu, cls) {
    var rows = [], cols = [];
    clu.forEach(function (c) { if (rows.indexOf(c) < 0) rows.push(c); });
    cls.forEach(function (c) { if (cols.indexOf(c) < 0) cols.push(c); });
    rows.sort(function (a, b) { return a - b; }); cols.sort(function (a, b) { return a - b; });
    var n = rows.map(function () { return cols.map(function () { return 0; }); });
    clu.forEach(function (c, k) { n[rows.indexOf(c)][cols.indexOf(cls[k])]++; });
    var a = n.map(function (r) { return r.reduce(function (s, v) { return s + v; }, 0); });
    var b = cols.map(function (_, j) { return n.reduce(function (s, r) { return s + r[j]; }, 0); });
    return { n: n, rows: rows, cols: cols, a: a, b: b, N: clu.length };
  };
  M.contingencyFromTable = function (n) {
    var a = n.map(function (r) { return r.reduce(function (s, v) { return s + v; }, 0); });
    var b = n[0].map(function (_, j) { return n.reduce(function (s, r) { return s + r[j]; }, 0); });
    return { n: n, rows: n.map(function (_, i) { return i; }), cols: n[0].map(function (_, j) { return j; }), a: a, b: b, N: a.reduce(function (s, v) { return s + v; }, 0) };
  };
  /* Eq. 21.1:  p_ij = N_ij / N_i,  p_i = max_j p_ij,  purity = Σ_i (N_i / N) p_i */
  M.purity = function (T) {
    var per = T.n.map(function (r, i) {
      var mx = Math.max.apply(null, r), j = r.indexOf(mx);
      return { Ni: T.a[i], max: mx, argmax: j, p: T.a[i] ? mx / T.a[i] : 0 };
    });
    var tot = per.reduce(function (s, q) { return s + q.max; }, 0);
    return { per: per, value: T.N ? tot / T.N : 0, sumMax: tot };
  };
  /* Eqs. 21.2–21.3 via pair counts. */
  M.rand = function (T) {
    var C2 = M.choose2, Mtot = C2(T.N);
    var TP = 0; T.n.forEach(function (r) { r.forEach(function (v) { TP += C2(v); }); });
    var A = T.a.reduce(function (s, v) { return s + C2(v); }, 0); /* pairs together in the clustering = TP + FP */
    var B = T.b.reduce(function (s, v) { return s + C2(v); }, 0); /* pairs together in the classes    = TP + FN */
    var FP = A - TP, FN = B - TP, TN = Mtot - TP - FP - FN;
    var RI = Mtot ? (TP + TN) / Mtot : 1;
    var expTP = Mtot ? A * B / Mtot : 0, maxTP = (A + B) / 2;
    var ERI = Mtot ? 1 + (2 * expTP - A - B) / Mtot : 1;
    var den = maxTP - expTP, ARI = Math.abs(den) < 1e-12 ? 1 : (TP - expTP) / den;
    return { TP: TP, FP: FP, FN: FN, TN: TN, M: Mtot, A: A, B: B, RI: RI, ERI: ERI, expTP: expTP, maxTP: maxTP, ARI: ARI };
  };
  M.pairCategory = function (clu, cls, i, j) {
    var sc = clu[i] === clu[j], sk = cls[i] === cls[j];
    return sc && sk ? 'TP' : !sc && !sk ? 'TN' : sc ? 'FP' : 'FN';
  };
  M.log = function (x, base) { return Math.log(x) / Math.log(base || 2); };
  M.entropy = function (p, base) { var h = 0; p.forEach(function (q) { if (q > 0) h -= q * M.log(q, base); }); return h; };
  /* Eqs. 21.4–21.5 */
  M.mutualInfo = function (T, base) {
    base = base || 2;
    var N = T.N, pU = T.a.map(function (v) { return v / N; }), pV = T.b.map(function (v) { return v / N; });
    var pUV = T.n.map(function (r) { return r.map(function (v) { return v / N; }); });
    var I = 0, terms = pUV.map(function (r, i) {
      return r.map(function (p, j) { if (p === 0) return 0; var t = p * M.log(p / (pU[i] * pV[j]), base); I += t; return t; });
    });
    var HU = M.entropy(pU, base), HV = M.entropy(pV, base);
    var NMI = HU + HV === 0 ? 1 : I / ((HU + HV) / 2);
    if (Math.abs(I) < 1e-12) I = 0;
    return { pU: pU, pV: pV, pUV: pUV, terms: terms, I: I, HU: HU, HV: HV, NMI: Math.max(0, NMI), HVgivenU: HV - I };
  };
  /* Shuffle the cluster labels (keeping cluster sizes) to see what chance alone scores. */
  M.chanceBaseline = function (clu, cls, trials, seed) {
    var r = M.rng(seed || 3), out = { RI: [], ARI: [], NMI: [] }, lab = clu.slice();
    for (var t = 0; t < trials; t++) {
      for (var i = lab.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = lab[i]; lab[i] = lab[j]; lab[j] = x; }
      var T = M.contingency(lab, cls), R = M.rand(T);
      out.RI.push(R.RI); out.ARI.push(R.ARI); out.NMI.push(M.mutualInfo(T).NMI);
    }
    return out;
  };

  /* ---------- data sets (coordinates in [0, 10], one decimal so hand calculations are possible) ---------- */
  M.datasets = {
    compact: function (r) {
      var c = [[2.4, 7.4], [7.6, 7.0], [4.8, 2.4]], P = [];
      c.forEach(function (m) { for (var k = 0; k < 6; k++) P.push([m[0] + 0.65 * M.gauss(r), m[1] + 0.65 * M.gauss(r)]); });
      return P;
    },
    elongated: function (r) {
      var P = [];
      for (var k = 0; k < 8; k++) P.push([1.2 + k * 1.1 + 0.15 * M.gauss(r), 3.6 + 0.18 * M.gauss(r)]);
      for (k = 0; k < 8; k++) P.push([1.0 + k * 1.1 + 0.15 * M.gauss(r), 6.4 + 0.18 * M.gauss(r)]);
      return P;
    },
    chain: function (r) {
      var P = [];
      /* two blobs joined by a dense bridge, plus a small separate group above */
      for (var k = 0; k < 6; k++) P.push([2 + 0.55 * M.gauss(r), 5 + 0.55 * M.gauss(r)]);
      for (k = 0; k < 6; k++) P.push([8 + 0.55 * M.gauss(r), 5 + 0.55 * M.gauss(r)]);
      for (k = 0; k < 7; k++) P.push([3 + k * 0.667, 5 + 0.1 * M.gauss(r)]);
      for (k = 0; k < 3; k++) P.push([5 + 0.3 * M.gauss(r), 8.8 + 0.3 * M.gauss(r)]);
      return P;
    },
    random: function (r) {
      var P = [];
      for (var k = 0; k < 16; k++) P.push([0.8 + 8.4 * r(), 0.8 + 8.4 * r()]);
      return P;
    }
  };
  M.makeDataset = function (kind, seed) {
    var P = M.datasets[kind](M.rng(seed));
    return P.map(function (p) { return [clamp(M.round1(p[0]), 0.2, 9.8), clamp(M.round1(p[1]), 0.2, 9.8)]; });
  };

  /* ---------- Murphy's Fig. 21.1 example (after Manning et al. 2008) ----------
     three clusters of 17 objects: classes 0 = ×, 1 = ○, 2 = ◇ */
  M.murphyExample = function () {
    var clu = [], cls = [];
    function add(c, k, n) { for (var i = 0; i < n; i++) { clu.push(c); cls.push(k); } }
    add(0, 0, 5); add(0, 1, 1);
    add(1, 0, 1); add(1, 1, 4); add(1, 2, 1);
    add(2, 0, 2); add(2, 2, 3);
    return { clu: clu, cls: cls };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.CM = M;
})(this);
