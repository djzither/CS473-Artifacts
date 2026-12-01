/* ============================================================================
   Clustering Lab: shared point set, scatter widget, dendrogram renderer,
   Module 5 (HAC simulator) and Module 7 (dendrogram with a cut line).
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;
  var MAXN = 30;

  /* ---------- the shared data set (simulator, linkage comparison, dendrogram, K-means) ---------- */
  var Lab = { P: M.makeDataset('compact', 4), kind: 'compact', seed: 4, metric: 'euclidean', method: 'average', subs: [], _cache: {} };
  Lab.on = function (fn) { Lab.subs.push(fn); };
  Lab.emit = function (src) { Lab._cache = {}; Lab.subs.forEach(function (fn) { fn(src); }); };
  Lab.D = function () { return Lab._cache.D || (Lab._cache.D = M.distMatrix(Lab.P, Lab.metric)); };
  Lab.tree = function (method) {
    method = method || Lab.method;
    var k = 't_' + method;
    return Lab._cache[k] || (Lab._cache[k] = M.hac(Lab.D(), method));
  };
  Lab.load = function (kind, newSeed) {
    if (newSeed) Lab.seed = 1 + Math.floor(Math.random() * 9999);
    Lab.kind = kind; Lab.P = M.makeDataset(kind, Lab.seed); Lab.emit('data');
  };
  Lab.members = function (N, merges, node) { return node < N ? [node] : merges[node - N].members; };
  Lab.MAXN = MAXN;
  window.Lab = Lab;

  /* Wire a group of dataset buttons: <button data-kind="compact"> … */
  Lab.dataButtons = function (host) {
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.kind) Lab.load(b.dataset.kind, b.dataset.kind === Lab.kind);
      else if (b.dataset.clear) { Lab.P = []; Lab.emit('data'); }
    });
  };
  /* Wire a segmented control: <div class="seg" data-key="metric"><button data-v="euclidean"> */
  Lab.seg = function (host, get, set) {
    function sync() { $$('button', host).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === get())); }); }
    host.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; set(b.dataset.v); sync(); });
    sync(); return sync;
  };
  Lab.segSyncs = [];
  Lab.bindShared = function (metricHost, methodHost) {
    if (metricHost) Lab.segSyncs.push(Lab.seg(metricHost, function () { return Lab.metric; }, function (v) { Lab.metric = v; Lab.emit('metric'); }));
    if (methodHost) Lab.segSyncs.push(Lab.seg(methodHost, function () { return Lab.method; }, function (v) { Lab.method = v; Lab.emit('method'); }));
  };
  Lab.on(function () { Lab.segSyncs.forEach(function (s) { s(); }); });

  /* ---------- scatter widget ----------
     o: { W, H, editable, mode() -> 'edit'|'remove', onHover(i|-1) }
     render(spec) with spec: { P, color(i), blobs:[{mem, color}], links:[{i,j,cls,label}], rings:{i:cls}, mst:[{u,v}], dim(i), centroids } */
  function Scatter(svg, o) {
    var self = this; this.svg = svg; this.o = o; this.f = null; this.P = [];
    if (o.editable) {
      UI.drag(svg, function (ev, pt) {
        var f = self.f; if (!f) return null;
        var hit = self.pick(pt);
        if (o.mode && o.mode() === 'remove') {
          if (hit >= 0) { Lab.P.splice(hit, 1); Lab.emit('data'); }
          return null;
        }
        if (hit < 0) {
          if (pt.x < f.m.l || pt.x > f.m.l + f.pw || pt.y < f.m.t || pt.y > f.m.t + f.ph) return null;
          if (Lab.P.length >= MAXN) { if (o.onFull) o.onFull(); return null; }
          Lab.P.push([M.round1(f.ix(pt.x)), M.round1(f.iy(pt.y))]); Lab.emit('data');
          return null;
        }
        svg.classList.add('dragging');
        var mv = function (p2) {
          var x = Math.max(0, Math.min(10, M.round1(self.f.ix(p2.x)))), y = Math.max(0, Math.min(10, M.round1(self.f.iy(p2.y))));
          if (Lab.P[hit][0] === x && Lab.P[hit][1] === y) return;
          Lab.P[hit] = [x, y]; Lab.emit('drag');
        };
        mv.end = function () { svg.classList.remove('dragging'); };
        return mv;
      });
    }
    if (o.onHover) {
      svg.addEventListener('pointermove', function (ev) { if (!self.f) return; o.onHover(self.pick(UI.svgPt(svg, ev))); });
      svg.addEventListener('pointerleave', function () { o.onHover(-1); });
    }
  }
  Scatter.prototype.pick = function (pt) {
    var f = this.f, best = -1, bd = 13;
    this.P.forEach(function (p, i) { var d = Math.hypot(f.sx(p[0]) - pt.x, f.sy(p[1]) - pt.y); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  Scatter.prototype.render = function (s) {
    var o = this.o, W = o.W || 520, H = o.H || 470, svg = this.svg;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var f = this.f = UI.frame(svg, { W: W, H: H, x: [0, 10], y: [0, 10], equal: true, m: o.m || { l: 34, r: 10, t: 10, b: 30 }, nx: 5, ny: 5, xlabel: o.small ? null : 'x₁', ylabel: o.small ? null : 'x₂' });
    var P = this.P = s.P, g = f.g;
    if (s.blobs) s.blobs.forEach(function (b) {
      UI.blob(g, b.mem.map(function (i) { return [f.sx(P[i][0]), f.sy(P[i][1])]; }), b.color, o.small ? 9 : 13, b.cls);
    });
    if (s.mst) s.mst.forEach(function (e) {
      UI.el('line', { x1: f.sx(P[e.u][0]), y1: f.sy(P[e.u][1]), x2: f.sx(P[e.v][0]), y2: f.sy(P[e.v][1]), 'class': 'mstedge' + (e.cut ? ' cut' : '') }, g);
    });
    if (s.links) s.links.forEach(function (L) {
      var a = P[L.i], b = P[L.j];
      UI.el('line', { x1: f.sx(a[0]), y1: f.sy(a[1]), x2: f.sx(b[0]), y2: f.sy(b[1]), 'class': 'lk ' + (L.cls || '') }, g);
      if (L.label) {
        var mx = (f.sx(a[0]) + f.sx(b[0])) / 2, my = (f.sy(a[1]) + f.sy(b[1])) / 2;
        UI.el('text', { x: mx, y: my - 4, 'text-anchor': 'middle', 'class': 'lklab ' + (L.cls || '') }, f.top).textContent = L.label;
      }
    });
    if (s.centroids) s.centroids.forEach(function (c) {
      var x = f.sx(c.p[0]), y = f.sy(c.p[1]);
      UI.el('path', { d: 'M' + (x - 9) + ' ' + y + 'H' + (x + 9) + 'M' + x + ' ' + (y - 9) + 'V' + (y + 9), stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round' }, f.top);
      UI.el('path', { d: 'M' + (x - 8) + ' ' + y + 'H' + (x + 8) + 'M' + x + ' ' + (y - 8) + 'V' + (y + 8), stroke: c.color, 'stroke-width': 4, 'stroke-linecap': 'round', 'data-tip': 'centroid (' + UI.fmt(c.p[0], 2) + ', ' + UI.fmt(c.p[1], 2) + ')' }, f.top);
    });
    var r = o.small ? 5 : 7;
    P.forEach(function (p, i) {
      var x = f.sx(p[0]), y = f.sy(p[1]);
      if (s.rings && s.rings[i]) UI.el('circle', { cx: x, cy: y, r: r + 5, 'class': 'ring ' + s.rings[i] }, f.top);
      var c = UI.el('circle', { cx: x, cy: y, r: r, fill: s.color ? s.color(i) : '#64748b', 'class': 'pt' + (s.dim && s.dim(i) ? ' dim' : ''),
        'data-tip': 'point ' + (i + 1) + ' = (' + p[0] + ', ' + p[1] + ')' }, f.top);
      if (o.editable) c.classList.add('grab');
      if (s.labels !== false && !o.small) UI.el('text', { x: x + r + 2, y: y - r + 1, 'class': 'ptlab' }, f.top).textContent = i + 1;
    });
    if (!P.length) UI.el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'class': 'axt' }, f.top).textContent = o.editable ? 'Click to add points' : 'No points';
    return f;
  };
  Lab.Scatter = Scatter;

  /* ---------- dendrogram renderer ----------
     o: { W, H, K (cut colors) | null, cutH, upto (merges shown), next (index of the merge previewed), hoverNode, onCut(h), onHoverNode(node|-1), yMax } */
  function drawDendro(svg, N, merges, o) {
    var W = o.W || 520, H = o.H || 300;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    UI.clear(svg);
    if (N < 2) {
      UI.el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', 'class': 'axt' }, svg).textContent = 'Need at least 2 points';
      return null;
    }
    var maxH = o.yMax || Math.max(1e-9, merges[merges.length - 1].height) * 1.08;
    var f = UI.frame(svg, { W: W, H: H, x: [0, N], y: [0, maxH], m: o.m || { l: 44, r: 10, t: 12, b: o.small ? 14 : 30 }, xt: [], ny: 5, ylabel: o.small ? null : 'merge height (dissimilarity)', grid: true });
    var order = M.leafOrder(N, merges), xpos = [], ypos = [];
    order.forEach(function (leaf, k) { xpos[leaf] = k + 0.5; ypos[leaf] = 0; });
    var upto = o.upto === undefined ? merges.length : o.upto;
    var cc = o.K ? M.cutColors(N, merges, o.K) : null;
    merges.forEach(function (m, t) { xpos[N + t] = (xpos[m.a] + xpos[m.b]) / 2; ypos[N + t] = m.height; });
    var g = f.g;
    merges.forEach(function (m, t) {
      var n = N + t, shown = t < upto, isNext = t === o.next;
      if (!shown && !isNext) return;
      var color = '#8a94a6', w = 2;
      if (cc && n < cc.firstAbove) color = UI.col(cc.col[n]);
      if (o.upto !== undefined && shown) color = '#334155';
      if (o.upto !== undefined && t === upto - 1) { color = '#e8590c'; w = 3; }
      var d = 'M' + f.sx(xpos[m.a]) + ' ' + f.sy(ypos[m.a]) + 'V' + f.sy(m.height) + 'H' + f.sx(xpos[m.b]) + 'V' + f.sy(ypos[m.b]);
      var p = UI.el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round', 'class': isNext ? 'dnext' : '' }, g);
      if (o.hoverNode === n) p.setAttribute('stroke-width', 4.5);
      if (o.onHoverNode) {
        var hit = UI.el('rect', { x: f.sx(Math.min(xpos[m.a], xpos[m.b])) - 3, y: f.sy(m.height) - 5, width: Math.abs(f.sx(xpos[m.b]) - f.sx(xpos[m.a])) + 6, height: 10, 'class': 'hit',
          'data-tip': 'merge ' + (t + 1) + ': ' + UI.cname(m.members) + ' at height ' + UI.fmt(m.height, 3) }, f.top);
        hit.addEventListener('pointerenter', function () { o.onHoverNode(n); });
        hit.addEventListener('pointerleave', function () { o.onHoverNode(-1); });
      }
    });
    /* leaves */
    order.forEach(function (leaf) {
      var x = f.sx(xpos[leaf]), color = cc ? UI.col(cc.point[leaf]) : '#475569';
      UI.el('circle', { cx: x, cy: f.sy(0), r: o.small ? 2.5 : 3.5, fill: color }, f.top);
      if (!o.small && N <= 30) UI.el('text', { x: x, y: f.sy(0) + 16, 'text-anchor': 'middle', 'class': 'tick' + (o.hoverLeaf === leaf ? ' strong' : '') }, f.top).textContent = leaf + 1;
    });
    if (o.cutH !== undefined && o.cutH !== null) {
      var yc = f.sy(Math.min(o.cutH, maxH));
      UI.el('line', { x1: f.m.l, x2: f.m.l + f.pw, y1: yc, y2: yc, 'class': 'cutline' }, f.top);
      UI.el('rect', { x: f.m.l + f.pw - 62, y: yc - 21, width: 60, height: 17, rx: 4, 'class': 'cutlab-bg' }, f.top);
      UI.el('text', { x: f.m.l + f.pw - 32, y: yc - 9, 'text-anchor': 'middle', 'class': 'cutlab' }, f.top).textContent = 'K = ' + o.K;
    }
    return { f: f, xpos: xpos, maxH: maxH };
  }
  Lab.drawDendro = drawDendro;
  /* drag handler wired once per svg: re-binding on every render would stack listeners */
  Lab.cutDendro = function (svg, getArgs) {
    var state = { f: null, maxH: 1 };
    UI.drag(svg, function (ev, pt) {
      if (!state.f) return null;
      if (ev.target.classList && ev.target.classList.contains('hit')) return null;
      var a = getArgs();
      var mv = function (p2) { a.onCut(Math.max(0, Math.min(state.maxH, state.f.iy(p2.y)))); };
      mv(pt); return mv;
    });
    return state;
  };

  var METHOD_NAME = { single: 'single', complete: 'complete', average: 'average' };
  var METHOD_TEX = { single: 'd_{SL}', complete: 'd_{CL}', average: 'd_{avg}' };
  Lab.METHOD_TEX = METHOD_TEX;

  /* Substituted linkage formula for two groups, as TeX. Long lists are abbreviated. */
  Lab.linkageTex = function (D, A, B, method) {
    var L = M.linkage(D, A, B, method), ds = L.pairs.map(function (p) { return UI.fmt(p.d, 2); });
    var list = ds.length <= 8 ? ds.join(', ') : ds.slice(0, 6).join(', ') + ', \\dots\\ (' + ds.length + '\\text{ pairs})';
    var v = UI.fmt(L.value, 3);
    if (method === 'single') return METHOD_TEX.single + ' = \\min\\{' + list + '\\} = ' + v;
    if (method === 'complete') return METHOD_TEX.complete + ' = \\max\\{' + list + '\\} = ' + v;
    return METHOD_TEX.average + ' = \\frac{1}{' + A.length + '\\cdot' + B.length + '}\\,(' + (ds.length <= 6 ? ds.join(' + ') : UI.fmt(L.sum, 2)) + ') = \\frac{' + UI.fmt(L.sum, 2) + '}{' + (A.length * B.length) + '} = ' + v;
  };
  /* The linkage-defining segments between two groups. */
  Lab.linkLines = function (D, A, B, method, labels) {
    var L = M.linkage(D, A, B, method);
    if (method === 'average') return L.pairs.map(function (p) { return { i: p.i, j: p.j, cls: 'avg', label: labels && L.pairs.length <= 12 ? UI.fmt(p.d, 2) : null }; });
    return L.pairs.filter(function (p) { return p !== L.best; }).map(function (p) { return { i: p.i, j: p.j, cls: 'faint' }; })
      .concat([{ i: L.best.i, j: L.best.j, cls: method === 'single' ? 'near' : 'far', label: labels ? UI.fmt(L.best.d, 2) : null }]);
  };

  /* ================================================================ MODULE 5: simulator */
  UI.module('m5', function () {
    var t = 0, timer = null, mode = 'edit';
    var sc = new Scatter($('#h-svg'), { W: 520, H: 470, editable: true, mode: function () { return mode; }, onFull: function () { $('#h-msg').textContent = 'At most ' + MAXN + ' points.'; } });
    Lab.dataButtons($('#h-data'));
    Lab.bindShared($('#h-metric'), $('#h-method'));
    Lab.seg($('#h-mode'), function () { return mode; }, function (v) { mode = v; $('#h-svg').classList.toggle('removing', v === 'remove'); });

    function stop() { if (timer) { clearInterval(timer); timer = null; } $('#h-play').textContent = '▶ Play'; }
    $('#h-back').onclick = function () { stop(); t = Math.max(0, t - 1); render(); };
    $('#h-fwd').onclick = function () { stop(); t = Math.min(Math.max(0, Lab.P.length - 1), t + 1); render(); };
    $('#h-reset').onclick = function () { stop(); t = 0; render(); };
    $('#h-end').onclick = function () { stop(); t = Math.max(0, Lab.P.length - 1); render(); };
    $('#h-play').onclick = function () {
      if (timer) { stop(); return; }
      if (t >= Lab.P.length - 1) t = 0;
      $('#h-play').textContent = '❚❚ Pause';
      var tick = function () { if (t >= Lab.P.length - 1) { stop(); return; } t++; render(); };
      timer = setInterval(tick, +$('#h-speed').value);
    };
    $('#h-speed').oninput = function () { if (timer) { stop(); $('#h-play').click(); } };
    document.addEventListener('keydown', function (ev) {
      if ($('#m5').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (ev.key === 'ArrowRight') { $('#h-fwd').click(); ev.preventDefault(); }
      if (ev.key === 'ArrowLeft') { $('#h-back').click(); ev.preventDefault(); }
    });

    function render() {
      var N = Lab.P.length, D = Lab.D(), tree = Lab.tree(), merges = tree.merges, method = Lab.method;
      t = Math.max(0, Math.min(t, Math.max(0, N - 1)));
      $('#h-msg').textContent = '';
      $('#h-step').textContent = N < 2 ? 'add points' : 'step ' + t + ' / ' + (N - 1);
      $('#h-back').disabled = t === 0; $('#h-fwd').disabled = t >= N - 1;
      var clusters = M.clustersAtStep(N, merges, t), k = clusters.length;
      var cc = M.cutColors(N, merges, Math.max(1, N - t));
      var next = t < N - 1 ? merges[t] : null, A = [], B = [];
      if (next) { A = Lab.members(N, merges, next.a); B = Lab.members(N, merges, next.b); }
      var rings = {}; A.forEach(function (i) { rings[i] = 'ra'; }); B.forEach(function (i) { rings[i] = 'rb'; });
      var size = {}; clusters.forEach(function (c) { c.forEach(function (i) { size[i] = c.length; }); });
      sc.render({
        P: Lab.P,
        color: function (i) { return size[i] > 1 ? UI.col(cc.point[i]) : '#94a3b8'; },
        blobs: clusters.filter(function (c) { return c.length > 1; }).map(function (c) { return { mem: c, color: UI.col(cc.point[c[0]]) }; }),
        links: next ? Lab.linkLines(D, A, B, method, A.length * B.length <= 6) : [],
        rings: rings
      });

      /* explanation */
      var h = '';
      if (N < 2) h = '<p>Add at least two points (click the plot) or load a data set.</p>';
      else if (!next) {
        h = '<p class="phase done">Done.</p><p>All ' + N + ' points are in one cluster after ' + (N - 1) + ' merges. Read the full history in the dendrogram below, or step back with ←.</p>';
      } else {
        var cand = [];
        for (var i = 0; i < k; i++) for (var j = i + 1; j < k; j++) cand.push({ i: i, j: j, d: M.linkage(D, clusters[i], clusters[j], method).value });
        cand.sort(function (x, y) { return x.d - y.d || x.i - y.i || x.j - y.j; });
        var second = cand.length > 1 ? cand[1] : null;
        h += '<p class="phase">Step ' + (t + 1) + ' of ' + (N - 1) + ' &middot; ' + k + ' clusters right now</p>';
        h += '<ol class="algo">' +
          '<li>Compute the ' + method + '-linkage dissimilarity for every pair of current clusters: ' + (k * (k - 1) / 2) + ' numbers, shown in the matrix.</li>' +
          '<li>Find the smallest one. It is ' + UI.tx('d(G,H) = ' + UI.fmt(next.height, 3)) + ' between <b class="ga">G = ' + UI.cname(A) + '</b> and <b class="gb">H = ' + UI.cname(B) + '</b>.</li>' +
          '<li>Merge them into one cluster of ' + (A.length + B.length) + ' points; the dendrogram records the merge at height ' + UI.fmt(next.height, 3) + '.</li></ol>';
        h += '<div class="calc">' + UI.td(Lab.linkageTex(D, A, B, method)) + '</div>';
        if (second) {
          h += '<p class="why-line"><b>Why this pair?</b> The runner-up is ' + UI.cname(clusters[second.i]) + ' & ' + UI.cname(clusters[second.j]) + ' at ' + UI.fmt(second.d, 3) +
            (Math.abs(second.d - next.height) < 1e-9 ? ': a tie, broken by the lowest point number.' : ', which is ' + UI.fmt(second.d - next.height, 3) + ' larger.') + '</p>';
        }
        h += '<p class="note">' + (method === 'single' ? 'Single linkage looks only at the <b>closest</b> pair (orange line).' :
          method === 'complete' ? 'Complete linkage looks only at the <b>farthest</b> pair (red line): every point in G ∪ H will be within this distance of every other.' :
          'Average linkage averages <b>every</b> cross pair (all ' + (A.length * B.length) + ' lines).') + '</p>';
      }
      UI.html($('#h-explain'), h);

      /* cluster-level dissimilarity matrix */
      var mh = '';
      if (N >= 2 && k >= 2) {
        var ai = -1, bi = -1;
        clusters.forEach(function (c, q) { if (next && c[0] === A[0]) ai = q; if (next && c[0] === B[0]) bi = q; });
        mh = '<table class="dmat' + (k > 12 ? ' tiny' : '') + '"><tr><th></th>' + clusters.map(function (c, q) { return '<th class="' + (q === ai ? 'ga' : q === bi ? 'gb' : '') + '">' + UI.cname(c) + '</th>'; }).join('') + '</tr>';
        clusters.forEach(function (ci, p) {
          mh += '<tr><th class="' + (p === ai ? 'ga' : p === bi ? 'gb' : '') + '">' + UI.cname(ci) + '</th>';
          clusters.forEach(function (cj, q) {
            if (p === q) { mh += '<td class="diag">0</td>'; return; }
            var v = M.linkage(D, ci, cj, method).value, cls = ((p === ai && q === bi) || (p === bi && q === ai)) ? 'min' : (p === ai || p === bi || q === ai || q === bi) ? 'band' : '';
            mh += '<td class="' + cls + '">' + UI.fmt(v, 2) + '</td>';
          });
          mh += '</tr>';
        });
        mh += '</table>';
      } else mh = '<p class="note">The matrix appears once there are two or more clusters.</p>';
      $('#h-matrix').innerHTML = mh;
      $('#h-mcap').textContent = k >= 2 ? k + ' × ' + k + ' · ' + method + ' linkage · ' + (Lab.metric === 'euclidean' ? 'Euclidean' : 'Manhattan') : '';

      drawDendro($('#h-dendro'), N, merges, { W: 760, H: 250, upto: t, next: next ? t : undefined, yMax: N > 1 ? merges[N - 2].height * 1.08 : 1 });
    }
    Lab.on(function (src) { if (src === 'data') { stop(); t = 0; } render(); });
    render();
  });

  /* ================================================================ MODULE 7: dendrogram + cut */
  UI.module('m7', function () {
    var cutH = null, hoverNode = -1, hoverPt = -1;
    var sc = new Scatter($('#d-svg'), { W: 500, H: 450, editable: true, mode: function () { return 'edit'; },
      onHover: function (i) { if (i !== hoverPt) { hoverPt = i; render(); } } });
    Lab.dataButtons($('#d-data'));
    Lab.bindShared($('#d-metric'), $('#d-method'));
    var dstate = Lab.cutDendro($('#d-dendro'), function () { return { onCut: function (h) { cutH = h; render(); } }; });
    $('#d-range').oninput = function () { var tr = Lab.tree(), N = Lab.P.length; if (N < 2) return; cutH = (+this.value / 1000) * tr.merges[N - 2].height * 1.08; render(); };
    $('#d-k').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var N = Lab.P.length, m = Lab.tree().merges, K = Math.min(+b.dataset.k, N);
      if (N < 2) return;
      /* place the line in the middle of the gap that gives K clusters */
      var lo = N - K - 1 >= 0 ? m[N - K - 1].height : 0, hi = N - K < m.length ? m[N - K].height : m[m.length - 1].height * 1.08;
      cutH = (lo + hi) / 2; render();
    });
    function render() {
      var N = Lab.P.length, tree = Lab.tree(), merges = tree.merges;
      if (N < 2) { sc.render({ P: Lab.P }); drawDendro($('#d-dendro'), N, merges, { W: 640, H: 450 }); $('#d-stats').innerHTML = ''; $('#d-table').innerHTML = ''; return; }
      var maxH = merges[N - 2].height;
      if (cutH === null) cutH = (function () { /* default: the biggest gap */
        var best = 0, bh = maxH * 1.04;
        for (var q = 0; q < N - 2; q++) { var gap = merges[q + 1].height - merges[q].height; if (gap > best) { best = gap; bh = (merges[q + 1].height + merges[q].height) / 2; } }
        return bh;
      })();
      cutH = Math.min(cutH, maxH * 1.08);
      var K = M.kAtHeight(merges, N, cutH), cc = M.cutColors(N, merges, K);
      var groups = M.clustersAtStep(N, merges, N - K);
      var hl = hoverNode >= 0 ? Lab.members(N, merges, hoverNode) : hoverPt >= 0 ? [hoverPt] : null;
      var rings = {}; if (hl) hl.forEach(function (i) { rings[i] = 'rh'; });
      sc.render({ P: Lab.P, color: function (i) { return UI.col(cc.point[i]); }, rings: rings,
        blobs: groups.filter(function (g) { return g.length > 1; }).map(function (g) { return { mem: g, color: UI.col(cc.point[g[0]]) }; }),
        dim: hl ? function (i) { return hl.indexOf(i) < 0; } : null });
      var out = drawDendro($('#d-dendro'), N, merges, { W: 640, H: 450, K: K, cutH: cutH, hoverNode: hoverNode, hoverLeaf: hoverPt,
        onHoverNode: function (n) { if (n !== hoverNode) { hoverNode = n; render(); } } });
      dstate.f = out.f; dstate.maxH = out.maxH;
      $('#d-range').value = Math.round(1000 * cutH / (maxH * 1.08));
      $$('#d-k button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.k === K)); });
      var below = merges.filter(function (m) { return m.height <= cutH + 1e-12; }).length;
      var lo = below ? merges[below - 1].height : 0, hi = below < merges.length ? merges[below].height : Infinity;
      $('#d-stats').innerHTML = UI.stat('clusters K', K, 'c1') + UI.stat('cut height', UI.fmt(cutH, 3)) + UI.stat('merges kept', below + ' of ' + (N - 1)) +
        UI.stat('same K for h in', '[' + UI.fmt(lo, 2) + ', ' + (isFinite(hi) ? UI.fmt(hi, 2) : '∞') + ')');
      UI.html($('#d-explain'), '<p>The line crosses <b>' + K + '</b> vertical branch' + (K === 1 ? '' : 'es') + ', so there are ' + K + ' clusters. ' + UI.tx('K = N - \\#\\{\\text{merges below the line}\\} = ' + N + ' - ' + below + ' = ' + K) + '.' +
        ' Any cut height in ' + UI.tx('[' + UI.fmt(lo, 2) + ',\\ ' + (isFinite(hi) ? UI.fmt(hi, 2) : '\\infty') + ')') + ' gives this same partition; a long range means a stable, well-separated choice.</p>');
      var th = '<table class="data"><tr><th>merge</th><th>joins</th><th>height</th><th>size</th></tr>';
      merges.forEach(function (m, q) {
        var A = Lab.members(N, merges, m.a), B = Lab.members(N, merges, m.b);
        th += '<tr class="' + (m.height <= cutH + 1e-12 ? '' : 'above') + (hoverNode === N + q ? ' sel' : '') + '"><td>' + (q + 1) + '</td><td>' + UI.cname(A) + ' + ' + UI.cname(B) + '</td><td>' + UI.fmt(m.height, 3) + '</td><td>' + m.size + '</td></tr>';
      });
      $('#d-table').innerHTML = th + '</table>';
    }
    Lab.on(function (src) { if (src === 'data' || src === 'metric' || src === 'method') cutH = null; hoverNode = -1; render(); });
    render();
  });
})();
