/* ============================================================================
   Clustering Lab: Modules 2–4, evaluating a clustering against true classes.
   A "board" shows predicted clusters as boxes and true classes as glyphs.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;

  /* ---------- presets: { clu, cls } ---------- */
  function rep(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
  var PRESETS = {
    murphy: function () { return M.murphyExample(); },
    perfect: function () { var e = M.murphyExample(); return { clu: e.cls.slice(), cls: e.cls.slice() }; },
    singletons: function () { var e = M.murphyExample(); return { clu: e.cls.map(function (_, i) { return i; }), cls: e.cls.slice() }; },
    onebig: function () { var e = M.murphyExample(); return { clu: rep(e.cls.length, 0), cls: e.cls.slice() }; },
    independent: function () { /* every cluster has the same class mix → I = 0 */
      var clu = [], cls = [];
      [0, 1, 2].forEach(function (c) { [[0, 2], [1, 2], [2, 1]].forEach(function (kn) { for (var i = 0; i < kn[1]; i++) { clu.push(c); cls.push(kn[0]); } }); });
      return { clu: clu, cls: cls };
    },
    split: function () { /* pure but over-split: each class in two clusters */
      var e = M.murphyExample(), seen = {}, clu = e.cls.map(function (k) { seen[k] = (seen[k] || 0) + 1; return 2 * k + (seen[k] % 2); });
      return { clu: clu, cls: e.cls.slice() };
    },
    shuffle: function () {
      var e = M.murphyExample(), lab = e.clu.slice(), r = M.rng(1 + Math.floor(Math.random() * 1e6));
      for (var i = lab.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = lab[i]; lab[i] = lab[j]; lab[j] = t; }
      return { clu: lab, cls: e.cls.slice() };
    }
  };

  /* ---------- the board ----------
     opts: { nums, onChange(), onPick(i), info(rowIndex, members) -> string, selected() -> [i] } */
  function Board(svg, state, opts) {
    var self = this; this.svg = svg; this.s = state; this.o = opts; this.boxes = []; this.pos = [];
    var drag = null;
    svg.addEventListener('pointerdown', function (ev) {
      var t = ev.target.closest && ev.target.closest('[data-pt]'); if (!t) return;
      var i = +t.getAttribute('data-pt'), p = UI.svgPt(svg, ev);
      drag = { i: i, x0: p.x, y0: p.y, moved: false, ghost: null };
      svg.setPointerCapture(ev.pointerId); ev.preventDefault();
    });
    svg.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      var p = UI.svgPt(svg, ev);
      if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 5) {
        drag.moved = true;
        drag.ghost = UI.el('g', { 'class': 'ghost-pt' }, svg);
        UI.glyph(drag.ghost, self.s.cls[drag.i], 0, 0, 9);
      }
      if (drag.moved) {
        drag.ghost.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')');
        var b = self.boxAt(p); self.boxes.forEach(function (bx) { bx.el.classList.toggle('over', bx === b); });
      }
    });
    var end = function (ev) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved) { if (opts.onPick) opts.onPick(d.i); return; }
      if (d.ghost) d.ghost.remove();
      var b = self.boxAt(UI.svgPt(svg, ev));
      if (b) {
        var id = b.id === 'new' ? Math.max.apply(null, self.s.clu) + 1 : b.id;
        if (self.s.clu[d.i] !== id) { self.s.clu[d.i] = id; if (opts.onChange) opts.onChange(); return; }
      }
      self.render();
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  }
  Board.prototype.boxAt = function (p) {
    for (var k = 0; k < this.boxes.length; k++) { var b = this.boxes[k]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; }
    return null;
  };
  Board.prototype.render = function () {
    var s = this.s, o = this.o, svg = this.svg, W = 760, cell = 27, pad = 12, head = 30, gapX = 12, gapY = 14;
    UI.clear(svg);
    var ids = []; s.clu.forEach(function (c) { if (ids.indexOf(c) < 0) ids.push(c); }); ids.sort(function (a, b) { return a - b; });
    var groups = ids.map(function (id) { return s.clu.map(function (c, i) { return c === id ? i : -1; }).filter(function (i) { return i >= 0; }).sort(function (a, b) { return s.cls[a] - s.cls[b] || a - b; }); });
    var many = ids.length > 8, items = ids.map(function (id, r) { return { id: id, r: r, mem: groups[r] }; }).concat([{ id: 'new', mem: [] }]);
    var x = 0, y = 0, rowH = 0, sel = o.selected ? o.selected() : [];
    this.boxes = [];
    var self = this;
    items.forEach(function (it) {
      var n = it.mem.length, cols = many ? Math.max(1, Math.min(2, n)) : Math.max(2, Math.min(4, Math.ceil(Math.sqrt(n)))), rows = Math.max(1, Math.ceil(n / cols));
      var w = Math.max(many ? 62 : 104, cols * cell + 2 * pad), h = head + rows * cell + pad;
      if (it.id === 'new') { w = many ? 62 : 104; h = head + cell + pad; }
      if (x + w > W) { x = 0; y += rowH + gapY; rowH = 0; }
      var g = UI.el('g', {}, svg);
      var rect = UI.el('rect', { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: 10, 'class': 'cbox' + (it.id === 'new' ? ' newbox' : '') }, g);
      if (it.id === 'new') {
        UI.el('text', { x: x + w / 2, y: y + h / 2 + 4, 'text-anchor': 'middle', 'class': 'cbox-new' }, g).textContent = '+ new';
      } else {
        UI.el('rect', { x: x + 8, y: y + 9, width: 10, height: 10, rx: 3, fill: UI.col(it.r) }, g);
        UI.el('text', { x: x + 23, y: y + 18, 'class': 'cbox-t' }, g).textContent = 'u' + (it.r + 1);
        if (o.info && !many) UI.el('text', { x: x + w - 8, y: y + 18, 'text-anchor': 'end', 'class': 'cbox-i' }, g).textContent = o.info(it.r, it.mem);
        it.mem.forEach(function (i, k) {
          var cx = x + pad + (k % cols) * cell + cell / 2, cy = y + head + Math.floor(k / cols) * cell + cell / 2 - 2;
          var pg = UI.el('g', { 'data-pt': i, 'class': 'bpt', 'data-tip': 'object ' + (i + 1) + ': class ' + UI.CLS[s.cls[i]].name + ', cluster u' + (it.r + 1) }, g);
          UI.el('circle', { cx: cx, cy: cy, r: 12, 'class': 'bhit' + (sel.indexOf(i) >= 0 ? ' bsel' : '') }, pg);
          UI.glyph(pg, s.cls[i], cx, cy, 7.5);
          if (o.nums) UI.el('text', { x: cx + 9, y: cy + 11, 'class': 'bnum' }, pg).textContent = i + 1;
          self.pos[i] = [cx, cy];
        });
      }
      self.boxes.push({ id: it.id, x: x, y: y, w: w, h: h, el: rect });
      x += w + gapX; rowH = Math.max(rowH, h);
    });
    var H = y + rowH + 2, used = 0;
    this.boxes.forEach(function (b) { used = Math.max(used, b.x + b.w); });
    used = Math.max(used + 2, 300);
    svg.setAttribute('viewBox', '0 0 ' + used + ' ' + H);
    svg.style.width = Math.round(used * 1.45) + 'px';
  };

  function legend() {
    return '<div class="legend">' + [0, 1, 2].map(function (k) { return '<span>' + UI.clsChip(k) + ' class ' + UI.CLS[k].name + '</span>'; }).join('') +
      '<span><i class="boxsw"></i> box = predicted cluster</span><span class="muted">drag a glyph to another box (or “+ new”)</span></div>';
  }
  function presetButtons(host, keys, apply) {
    var names = { murphy: 'Murphy Fig. 21.1', perfect: 'Perfect', singletons: 'Every point alone', onebig: 'One big cluster', independent: 'Independent (I = 0)', split: 'Pure but over-split', shuffle: 'Random shuffle' };
    host.innerHTML = keys.map(function (k) { return '<button class="btn" data-p="' + k + '">' + names[k] + '</button>'; }).join('');
    host.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (b) apply(PRESETS[b.dataset.p]()); });
  }
  function relabel(s) { /* compact cluster ids to 0..R-1 in order */
    var ids = []; s.clu.forEach(function (c) { if (ids.indexOf(c) < 0) ids.push(c); }); ids.sort(function (a, b) { return a - b; });
    s.clu = s.clu.map(function (c) { return ids.indexOf(c); });
  }
  function f3(x) { return UI.fmt(x, 3); }

  /* ================================================================ MODULE 2: purity */
  UI.module('m2', function () {
    var s = PRESETS.murphy(), board;
    function info(r, mem) {
      if (!mem.length) return '';
      var c = [0, 0, 0, 0]; mem.forEach(function (i) { c[s.cls[i]]++; });
      return 'p = ' + Math.max.apply(null, c) + '/' + mem.length;
    }
    board = new Board($('#pu-board'), s, { info: info, onChange: render });
    $('#pu-legend').innerHTML = legend();
    presetButtons($('#pu-presets'), ['murphy', 'perfect', 'singletons', 'onebig', 'shuffle'], function (n) { s.clu = n.clu; s.cls = n.cls; render(); });
    $('#pu-trap').onclick = function () { var n = PRESETS.singletons(); s.clu = n.clu; s.cls = n.cls; render(); $('#pu-board').scrollIntoView({ behavior: 'smooth', block: 'center' }); };

    function render() {
      relabel(s); board.s = s; board.render();
      var T = M.contingency(s.clu, s.cls), P = M.purity(T), N = T.N;
      var cols = T.cols;
      var h = '<table class="data"><tr><th>cluster</th>' + cols.map(function (k) { return '<th>' + UI.tx('N_{i' + UI.clsTex(k) + '}') + '</th>'; }).join('') +
        '<th>' + UI.tx('N_i') + '</th><th>' + UI.tx('\\max_j N_{ij}') + '</th><th>' + UI.tx('p_i') + '</th><th>' + UI.tx('N_i/N') + '</th></tr>';
      T.n.forEach(function (row, i) {
        var q = P.per[i];
        h += '<tr><td><i class="dotc" style="background:' + UI.col(i) + '"></i>u' + (i + 1) + '</td>' + row.map(function (v, j) { return '<td class="' + (j === q.argmax ? 'maxc' : '') + '">' + v + '</td>'; }).join('') +
          '<td>' + q.Ni + '</td><td>' + q.max + '</td><td>' + f3(q.p) + '</td><td>' + q.Ni + '/' + N + '</td></tr>';
      });
      UI.html($('#pu-table'), h + '</table>');
      var R = T.n.length, terms = P.per.map(function (q) { return '\\tfrac{' + q.Ni + '}{' + N + '}\\cdot\\tfrac{' + q.max + '}{' + q.Ni + '}'; });
      var sub = R <= 5 ? terms.join(' + ') : terms.slice(0, 3).join(' + ') + ' + \\cdots';
      UI.html($('#pu-calc'),
        UI.td('\\text{purity} = \\sum_i \\frac{N_i}{N}\\,p_i = ' + sub) +
        UI.td('= \\frac{' + (R <= 8 ? P.per.map(function (q) { return q.max; }).join('+') : P.sumMax) + '}{' + N + '} = ' + f3(P.value)) +
        '<p class="note">The <i>N<sub>i</sub></i> cancel: purity is just “how many objects belong to their cluster’s majority class,” divided by <i>N</i>.</p>');
      var Rr = M.rand(T), MI = M.mutualInfo(T);
      $('#pu-stats').innerHTML = UI.stat('purity', f3(P.value), 'c1') + UI.stat('clusters R', R) + UI.stat('objects N', N) +
        UI.stat('ARI (for contrast)', f3(Rr.ARI)) + UI.stat('NMI (for contrast)', f3(MI.NMI));
      var single = R === N;
      $('#pu-trapnote').className = 'callout' + (single ? ' warn' : '');
      UI.html($('#pu-trapnote'), single ?
        '<b>Every point alone: purity = ' + f3(P.value) + '.</b> Each singleton is trivially “pure”, so Eq. 21.1 gives the maximum. But nothing was grouped: the ' + T.b.length + ' classes are shredded into ' + N + ' pieces. The ARI (' + f3(Rr.ARI) + ') and NMI (' + f3(MI.NMI) + ') beside it are not fooled.' :
        '<b>The trap.</b> Purity only asks “is each cluster dominated by one class?” It never asks “is each class kept together?”. So splitting clusters can only raise purity, and putting every point in its own cluster scores a perfect 1. Try it with the button.');
    }
    render();
  });

  /* ================================================================ MODULE 3: Rand index and ARI */
  UI.module('m3', function () {
    var s = PRESETS.murphy(), sel = [], cell = 'TP', board, chance = null;
    board = new Board($('#ri-board'), s, { nums: true, selected: function () { return sel; },
      onPick: function (i) {
        if (sel.length >= 2 || sel.indexOf(i) >= 0) sel = [i]; else sel.push(i);
        if (sel.length === 2) cell = M.pairCategory(s.clu, s.cls, sel[0], sel[1]);
        render();
      },
      onChange: function () { chance = null; render(); } });
    $('#ri-legend').innerHTML = legend().replace('drag a glyph to another box (or “+ new”)', 'click two objects to classify the pair; drag to move');
    presetButtons($('#ri-presets'), ['murphy', 'perfect', 'singletons', 'onebig', 'shuffle'], function (n) { s.clu = n.clu; s.cls = n.cls; sel = []; chance = null; render(); });
    $('#ri-cm').addEventListener('click', function (ev) { var t = ev.target.closest('[data-cell]'); if (t) { cell = t.dataset.cell; render(); } });
    $('#ri-chance-go').onclick = function () { chance = M.chanceBaseline(s.clu, s.cls, 1000, 1 + Math.floor(Math.random() * 1e6)); renderChance(); };

    var C2 = function (n) { return '\\tbinom{' + n + '}{2}'; };
    function render() {
      relabel(s); board.s = s; board.render();
      var T = M.contingency(s.clu, s.cls), R = M.rand(T), N = T.N;
      /* pair inspector */
      var ph;
      if (sel.length < 2) ph = '<p class="note">' + (sel.length ? 'Now click a second object.' : 'Click any two objects in the board above.') + '</p>';
      else {
        var i = sel[0], j = sel[1], cat = M.pairCategory(s.clu, s.cls, i, j), sc = s.clu[i] === s.clu[j], sk = s.cls[i] === s.cls[j];
        var why = { TP: 'they share a class <b>and</b> the clustering put them together. Correct “together” decision.',
          TN: 'they are in different classes <b>and</b> different clusters. Correct “apart” decision.',
          FP: 'the clustering put them together, but they are in <b>different</b> classes. A wrong “together” decision.',
          FN: 'they share a class, but the clustering <b>separated</b> them. A wrong “apart” decision.' }[cat];
        ph = '<div class="pairrow"><span class="pairobj">object ' + (i + 1) + ': ' + UI.clsChip(s.cls[i]) + ' in u' + (s.clu[i] + 1) + '</span><span class="pairobj">object ' + (j + 1) + ': ' + UI.clsChip(s.cls[j]) + ' in u' + (s.clu[j] + 1) + '</span></div>' +
          '<table class="mini2"><tr><td>same class?</td><td><b>' + (sk ? 'yes' : 'no') + '</b></td><td>same cluster?</td><td><b>' + (sc ? 'yes' : 'no') + '</b></td></tr></table>' +
          '<p><span class="catbadge ' + cat + '">' + cat + '</span> because ' + why + '</p>';
      }
      UI.html($('#ri-pair'), ph);

      /* pair confusion matrix */
      var cm = function (k, label) { return '<td data-cell="' + k + '" class="cmc ' + k + (cell === k ? ' on' : '') + '"><span>' + k + '</span><b>' + R[k] + '</b><i>' + label + '</i></td>'; };
      $('#ri-cm').innerHTML = '<table class="cm"><tr><th></th><th>same class</th><th>different class</th></tr>' +
        '<tr><th>same cluster</th>' + cm('TP', 'right to group') + cm('FP', 'wrongly grouped') + '</tr>' +
        '<tr><th>different cluster</th>' + cm('FN', 'wrongly split') + cm('TN', 'right to split') + '</tr></table>';
      var sumN = [], terms = [];
      T.n.forEach(function (r) { r.forEach(function (v) { if (v >= 2) { sumN.push(C2(v)); terms.push(M.choose2(v)); } }); });
      var der = {
        TP: '\\begin{aligned}TP &= \\textstyle\\sum_{i,j}\\tbinom{N_{ij}}{2}' + (sumN.length ? (sumN.length <= 8 ? '\\\\ &= ' + sumN.join('+') : '') + '\\\\ &= ' + terms.join('+') : '') + ' = ' + R.TP + '\\end{aligned}',
        FP: 'FP = \\underbrace{\\textstyle\\sum_i \\tbinom{N_i}{2}}_{\\text{pairs in a cluster}} - TP = ' + R.A + ' - ' + R.TP + ' = ' + R.FP,
        FN: 'FN = \\underbrace{\\textstyle\\sum_j \\tbinom{N_{\\cdot j}}{2}}_{\\text{pairs in a class}} - TP = ' + R.B + ' - ' + R.TP + ' = ' + R.FN,
        TN: 'TN = \\tbinom{N}{2} - TP - FP - FN = ' + R.M + ' - ' + R.TP + ' - ' + R.FP + ' - ' + R.FN + ' = ' + R.TN
      };
      UI.html($('#ri-der'), UI.td(der[cell]) + '<p class="note">Click a cell to see how its count comes from the table of counts (no need to list all ' + R.M + ' pairs).</p>');

      /* contingency with marginals */
      var h = '<table class="data"><tr><th></th>' + T.cols.map(function (k) { return '<th>' + UI.CLS[k].name + '</th>'; }).join('') + '<th>' + UI.tx('N_i') + '</th><th>' + UI.tx('\\binom{N_i}{2}') + '</th></tr>';
      T.n.forEach(function (r, i) { h += '<tr><td>u' + (i + 1) + '</td>' + r.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '<td>' + T.a[i] + '</td><td>' + M.choose2(T.a[i]) + '</td></tr>'; });
      h += '<tr class="tot"><td>' + UI.tx('N_{\\cdot j}') + '</td>' + T.b.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '<td>' + N + '</td><td>' + R.A + '</td></tr>';
      h += '<tr class="tot"><td>' + UI.tx('\\binom{N_{\\cdot j}}{2}') + '</td>' + T.b.map(function (v) { return '<td>' + M.choose2(v) + '</td>'; }).join('') + '<td>' + R.M + '</td><td></td></tr>';
      UI.html($('#ri-cont'), h + '</table>');

      UI.html($('#ri-calc'),
        UI.td('R = \\frac{TP+TN}{TP+FP+FN+TN} = \\frac{' + R.TP + '+' + R.TN + '}{' + R.M + '} = ' + f3(R.RI) + '\\qquad(21.2)') +
        '<p>Under chance (random labels with these cluster and class sizes) the expected TP is</p>' +
        UI.td('\\mathbb E[TP] = \\frac{\\sum_i\\binom{N_i}{2}\\,\\sum_j\\binom{N_{\\cdot j}}{2}}{\\binom N2} = \\frac{' + R.A + '\\cdot' + R.B + '}{' + R.M + '} = ' + f3(R.expTP) + ',\\qquad \\max TP = \\tfrac12(' + R.A + '+' + R.B + ') = ' + f3(R.maxTP)) +
        UI.td('AR = \\frac{\\text{index}-\\mathbb E[\\text{index}]}{\\max\\text{index}-\\mathbb E[\\text{index}]} = \\frac{' + R.TP + '-' + f3(R.expTP) + '}{' + f3(R.maxTP) + '-' + f3(R.expTP) + '} = ' + f3(R.ARI) + '\\qquad(21.3)') +
        '<p class="note">Same number from the Rand index itself: ' + UI.tx('\\mathbb E[R] = ' + f3(R.ERI)) + ', ' + UI.tx('AR = \\frac{R-\\mathbb E[R]}{1-\\mathbb E[R]} = \\frac{' + f3(R.RI) + '-' + f3(R.ERI) + '}{1-' + f3(R.ERI) + '} = ' + f3(R.ARI)) + '. (Adjusting TP or R gives the same AR because R is a linear function of TP once the cluster and class sizes are fixed.)</p>');
      $('#ri-stats').innerHTML = UI.stat('Rand index R', f3(R.RI), 'c1') + UI.stat('chance level E[R]', f3(R.ERI)) + UI.stat('adjusted AR', f3(R.ARI), 'c2') + UI.stat('pairs', R.M);
      renderChance();
    }
    function renderChance() {
      var svg = $('#ri-chance');
      var T = M.contingency(s.clu, s.cls), R = M.rand(T);
      var f = UI.frame(svg, { W: 760, H: 220, x: [-0.4, 1], y: [0, 1], m: { l: 40, r: 14, t: 14, b: 34 }, xlabel: 'score', yt: [], grid: false, nx: 7 });
      svg.setAttribute('viewBox', '0 0 760 220');
      if (!chance) {
        UI.el('text', { x: 380, y: 100, 'text-anchor': 'middle', 'class': 'axt' }, f.top).textContent = 'Press the button to shuffle the cluster labels 1000 times.';
      } else {
        var bins = 70, lo = -0.4, w = 1.4 / bins;
        var hist = function (arr) { var h = new Array(bins).fill(0); arr.forEach(function (v) { var b = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w))); h[b]++; }); return h; };
        var hR = hist(chance.RI), hA = hist(chance.ARI), mx = Math.max(Math.max.apply(null, hR), Math.max.apply(null, hA));
        [[hA, 'histA'], [hR, 'histR']].forEach(function (pair) {
          pair[0].forEach(function (c, b) {
            if (!c) return;
            var x = f.sx(lo + b * w), x2 = f.sx(lo + (b + 1) * w), y = f.sy(0.92 * c / mx);
            UI.el('rect', { x: x, y: y, width: Math.max(1, x2 - x - 1), height: f.sy(0) - y, 'class': pair[1] }, f.g);
          });
        });
        var mean = function (a) { return a.reduce(function (p, q) { return p + q; }, 0) / a.length; };
        UI.html($('#ri-chance-note'), 'Shuffled labels: mean R = <b>' + f3(mean(chance.RI)) + '</b> (formula: ' + f3(R.ERI) + '), mean AR = <b>' + f3(mean(chance.ARI)) + '</b>. ' +
          'A random clustering already gets a Rand index far above 0, mostly from easy TN pairs. The adjusted index centers chance at 0, so your score of ' + f3(R.ARI) + ' means “this much better than luck.”');
      }
      [[R.RI, 'R', 'markR'], [R.ARI, 'AR', 'markA']].forEach(function (q) {
        var x = f.sx(q[0]);
        UI.el('line', { x1: x, x2: x, y1: f.m.t, y2: f.sy(0), 'class': q[2] }, f.top);
        UI.el('text', { x: x + 4, y: f.m.t + 12, 'class': 'plab' }, f.top).textContent = 'your ' + q[1] + ' = ' + f3(q[0]);
      });
      if (!chance) $('#ri-chance-note').textContent = '';
    }
    render();
  });

  /* ================================================================ MODULE 4: mutual information */
  UI.module('m4', function () {
    var s = PRESETS.murphy(), board;
    board = new Board($('#mi-board'), s, { onChange: render });
    $('#mi-legend').innerHTML = legend();
    presetButtons($('#mi-presets'), ['perfect', 'murphy', 'split', 'singletons', 'independent', 'onebig', 'shuffle'], function (n) { s.clu = n.clu; s.cls = n.cls; render(); });

    function render() {
      relabel(s); board.s = s; board.render();
      var T = M.contingency(s.clu, s.cls), I = M.mutualInfo(T), N = T.N, mx = 0;
      I.pUV.forEach(function (r) { r.forEach(function (v) { mx = Math.max(mx, v); }); });
      var h = '<table class="joint"><tr><th>' + UI.tx('p_{UV}(i,j)') + '</th>' + T.cols.map(function (k) { return '<th>' + UI.CLS[k].name + ' ' + UI.tx('v_' + (k + 1)) + '</th>'; }).join('') + '<th class="marg">' + UI.tx('p_U(i)') + '</th></tr>';
      I.pUV.forEach(function (r, i) {
        h += '<tr><th>u' + (i + 1) + '</th>' + r.map(function (p, j) {
          var term = I.terms[i][j];
          return '<td style="background:rgba(37,99,235,' + (0.08 + 0.55 * p / (mx || 1)).toFixed(3) + ')" data-tip="' + UI.esc(T.n[i][j] + '/' + N + ' = ' + f3(p) + '; term p·log₂(p/(p_U·p_V)) = ' + f3(term)) + '">' +
            T.n[i][j] + '/' + N + '<small>' + (p ? (term >= 0 ? '+' : '') + f3(term) : '·') + '</small></td>';
        }).join('') + '<td class="marg">' + T.a[i] + '/' + N + '</td></tr>';
      });
      h += '<tr><th class="marg">' + UI.tx('p_V(j)') + '</th>' + T.b.map(function (v) { return '<td class="marg">' + v + '/' + N + '</td>'; }).join('') + '<td class="marg">1</td></tr></table>';
      UI.html($('#mi-joint'), h);

      var nz = [];
      I.pUV.forEach(function (r, i) { r.forEach(function (p, j) { if (p > 0) nz.push('\\tfrac{' + T.n[i][j] + '}{' + N + '}\\log_2\\tfrac{' + T.n[i][j] + '/' + N + '}{(' + T.a[i] + '/' + N + ')(' + T.b[j] + '/' + N + ')}'); }); });
      var shown = nz.length <= 3 ? nz.join(' + ') : nz.slice(0, 2).join(' + ') + ' + \\cdots\\ (' + nz.length + '\\text{ nonzero cells})';
      var ent = function (sizes) { return sizes.length <= 4 ? '-\\textstyle\\sum ' + '(' + sizes.map(function (v) { return '\\tfrac{' + v + '}{' + N + '}'; }).join(',') + ')\\log_2(\\cdot)' : '-\\textstyle\\sum_i p\\log_2 p'; };
      var nzShow = nz.length <= 2 ? nz.join('\\\\ &\\quad + ') : nz.slice(0, 2).join('\\\\ &\\quad + ') +'\\\\ &\\quad + \\cdots\\ (' + nz.length + '\\text{ nonzero cells; see the table})';
      UI.html($('#mi-calc'),
        UI.td('\\begin{aligned}\\mathbb I(U,V) &= \\textstyle\\sum_{i,j} p_{UV}(i,j)\\log_2\\frac{p_{UV}(i,j)}{p_U(i)p_V(j)}\\quad(21.4)\\\\ &= ' + nzShow + '\\\\ &= ' + f3(I.I) + '\\text{ bits}\\end{aligned}') +
        UI.td('\\begin{aligned}H(U) &= ' + ent(T.a) + ' = ' + f3(I.HU) + '\\\\ H(V) &= ' + ent(T.b) + ' = ' + f3(I.HV) + '\\end{aligned}') +
        UI.td('\\begin{aligned}NMI &= \\frac{\\mathbb I(U,V)}{(H(U)+H(V))/2}\\quad(21.5)\\\\ &= \\frac{' + f3(I.I) + '}{(' + f3(I.HU) + '+' + f3(I.HV) + ')/2} = ' + f3(I.NMI) + '\\end{aligned}'));
      $('#mi-stats').innerHTML = UI.stat('I(U,V) bits', f3(I.I), 'c1') + UI.stat('NMI', f3(I.NMI), 'c2') + UI.stat('H(V) class', f3(I.HV)) + UI.stat('H(U) cluster', f3(I.HU)) + UI.stat('H(V | U) left over', f3(I.HVgivenU));

      /* the "information bar": H(V) = I + H(V|U) */
      var svg = $('#mi-bar'), W = 760, Hh = 96, scale = (W - 140) / Math.max(1e-9, Math.log2(4), I.HU, I.HV);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); UI.clear(svg);
      var row = function (y, label, parts) {
        UI.el('text', { x: 0, y: y + 15, 'class': 'axt' }, svg).textContent = label;
        var x = 120;
        parts.forEach(function (p) {
          var w = p.v * scale;
          if (w > 0.5) UI.el('rect', { x: x, y: y, width: w, height: 22, rx: 4, 'class': p.cls }, svg);
          if (w > 70) UI.el('text', { x: x + w / 2, y: y + 15, 'text-anchor': 'middle', 'class': 'barlab' }, svg).textContent = p.t + ' ' + f3(p.v);
          x += w;
        });
      };
      row(8, 'class H(V)', [{ v: I.I, cls: 'bI', t: 'I =' }, { v: I.HVgivenU, cls: 'bR', t: 'H(V|U) =' }]);
      row(48, 'cluster H(U)', [{ v: I.I, cls: 'bI', t: 'I =' }, { v: I.HU - I.I, cls: 'bU', t: 'H(U|V) =' }]);
      UI.html($('#mi-read'), I.I < 1e-9 ? '<b>Zero information.</b> Every cluster has the same class mix, so knowing the cluster does not change your guess about the class at all: ' + UI.tx('p_{UV}=p_Up_V') + ' in every cell.' :
        Math.abs(I.HVgivenU) < 1e-9 ? '<b>The cluster pins down the class</b> (' + UI.tx('H(V\\mid U)=0') + '), so I = H(V) = ' + f3(I.I) + ' bits.' + (I.NMI < 0.999 ? ' But the clustering spends extra bits: H(U) = ' + f3(I.HU) + ' > H(V), so NMI = ' + f3(I.NMI) + ' < 1. Raw MI would not notice the over-splitting; NMI does.' : ' NMI = 1: perfect agreement.') :
        'Before seeing the cluster you need ' + f3(I.HV) + ' bits on average to name the class. After seeing it, ' + f3(I.HVgivenU) + ' bits remain. The cluster told you ' + f3(I.I) + ' bits.');
    }
    render();
  });
})();
