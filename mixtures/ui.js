/* ============================================================================
   Mixtures & Spectral Lab: shared drawing helpers, cluster colors, sidebar
   navigation, mini check questions and progress storage.
   ========================================================================= */

(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var UI = {};

  UI.$ = function (s, r) { return (r || document).querySelector(s); };
  UI.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  UI.el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  UI.clear = function (n) { while (n.firstChild) n.removeChild(n.firstChild); };

  UI.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
  UI.tx = function (s) { return '<span class="tex" data-tex="' + UI.esc(s) + '"></span>'; };
  UI.td = function (s) { return '<div class="tex-block" data-tex="' + UI.esc(s) + '"></div>'; };
  UI.tex = function (node, src, display) {
    if (window.katex) { try { katex.render(src, node, { throwOnError: false, displayMode: !!display }); return; } catch (e) { /* fall through */ } }
    node.textContent = src; node.classList.add('tex-raw');
  };
  UI.renderTex = function (root) {
    UI.$$('[data-tex]', root || document).forEach(function (n) {
      if (n.getAttribute('data-done') === n.getAttribute('data-tex')) return;
      UI.tex(n, n.getAttribute('data-tex'), n.classList.contains('tex-block'));
      n.setAttribute('data-done', n.getAttribute('data-tex'));
    });
  };
  /* set innerHTML and render any TeX inside */
  UI.html = function (node, h) { node.innerHTML = h; UI.renderTex(node); };

  UI.fmt = function (x, d) {
    if (!isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
    d = d === undefined ? 3 : d;
    if (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0 && Math.abs(x) > 1e-12)) return x.toExponential(2).replace('e+', 'e');
    var v = +x.toFixed(d); if (Object.is(v, -0) || Math.abs(v) < Math.pow(10, -d) / 2) v = 0;
    return String(v);
  };
  UI.fx = function (x, d) { d = d === undefined ? 3 : d; var v = Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x; return v.toFixed(d); };
  UI.big = function (n) {
    if (n < 1e4) return String(Math.round(n));
    return Math.round(n).toLocaleString('en-US');
  };
  UI.sci = function (n) {
    if (n < 1e6) return UI.big(n);
    var e = Math.floor(Math.log10(n)), m = n / Math.pow(10, e);
    return m.toFixed(2) + ' × 10<sup>' + e + '</sup>';
  };
  UI.bytes = function (n) {
    var u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'], i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' ' + u[i];
  };

  /* nice tick values */
  UI.ticks = function (a, b, n) {
    n = n || 5; var span = b - a; if (span <= 0) return [a];
    var step = Math.pow(10, Math.floor(Math.log10(span / n))), err = n / span * step;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var out = [], t = Math.ceil(a / step) * step;
    for (; t <= b + step * 1e-9; t += step) out.push(+t.toFixed(12));
    return out;
  };

  /* A plot frame with axes. opts: W,H, m{l,r,t,b}, x[a,b], y[a,b], xlabel, ylabel, equal, xt, yt (tick arrays), grid */
  UI.frame = function (svg, o) {
    UI.clear(svg);
    var m = o.m || { l: 46, r: 14, t: 14, b: 38 };
    var W = o.W, H = o.H, x0 = o.x[0], x1 = o.x[1], y0 = o.y[0], y1 = o.y[1];
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    if (o.equal) {
      var kx = pw / (x1 - x0), ky = ph / (y1 - y0), k = Math.min(kx, ky);
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      x0 = cx - pw / k / 2; x1 = cx + pw / k / 2; y0 = cy - ph / k / 2; y1 = cy + ph / k / 2;
    }
    var sx = function (v) { return m.l + (v - x0) / (x1 - x0) * pw; };
    var sy = function (v) { return m.t + (1 - (v - y0) / (y1 - y0)) * ph; };
    var g = UI.el('g', {}, svg);
    var xt = o.xt || UI.ticks(x0, x1, o.nx || 6), yt = o.yt || UI.ticks(y0, y1, o.ny || 5);
    if (o.grid !== false) {
      yt.forEach(function (v) { UI.el('line', { x1: m.l, x2: W - m.r, y1: sy(v), y2: sy(v), 'class': 'grid' }, g); });
    }
    UI.el('line', { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, 'class': 'ax' }, g);
    UI.el('line', { x1: m.l, x2: m.l, y1: m.t, y2: m.t + ph, 'class': 'ax' }, g);
    var xf = o.xfmt || function (v) { return UI.fmt(v, 3); }, yf = o.yfmt || function (v) { return UI.fmt(v, 3); };
    xt.forEach(function (v) { if (v < x0 - 1e-9 || v > x1 + 1e-9) return; UI.el('text', { x: sx(v), y: m.t + ph + 15, 'text-anchor': 'middle', 'class': 'tick' }, g).textContent = xf(v); });
    yt.forEach(function (v) { if (v < y0 - 1e-9 || v > y1 + 1e-9) return; UI.el('text', { x: m.l - 6, y: sy(v) + 4, 'text-anchor': 'end', 'class': 'tick' }, g).textContent = yf(v); });
    if (o.xlabel) UI.el('text', { x: m.l + pw / 2, y: H - 4, 'text-anchor': 'middle', 'class': 'axt' }, g).textContent = o.xlabel;
    if (o.ylabel) UI.el('text', { x: 12, y: m.t + ph / 2, 'text-anchor': 'middle', 'class': 'axt', transform: 'rotate(-90 12 ' + (m.t + ph / 2) + ')' }, g).textContent = o.ylabel;
    var clipId = 'c' + Math.random().toString(36).slice(2);
    var defs = UI.el('defs', {}, svg), cp = UI.el('clipPath', { id: clipId }, defs);
    UI.el('rect', { x: m.l, y: m.t, width: pw, height: ph }, cp);
    var plot = UI.el('g', { 'clip-path': 'url(#' + clipId + ')' }, svg);
    var top = UI.el('g', {}, svg);
    return { sx: sx, sy: sy, ix: function (px) { return x0 + (px - m.l) / pw * (x1 - x0); }, iy: function (py) { return y0 + (1 - (py - m.t) / ph) * (y1 - y0); },
      g: plot, top: top, m: m, pw: pw, ph: ph, x0: x0, x1: x1, y0: y0, y1: y1, W: W, H: H };
  };

  /* Convert a pointer event to SVG viewBox coordinates. */
  UI.svgPt = function (svg, ev) {
    var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var m = svg.getScreenCTM(); if (!m) return { x: 0, y: 0 };
    var p = pt.matrixTransform(m.inverse()); return { x: p.x, y: p.y };
  };
  /* Generic drag helper: onStart(ev) returns a move(pt) function or null. */
  UI.drag = function (svg, onStart) {
    var move = null;
    svg.addEventListener('pointerdown', function (ev) {
      move = onStart(ev, UI.svgPt(svg, ev));
      if (move) { svg.setPointerCapture(ev.pointerId); ev.preventDefault(); }
    });
    svg.addEventListener('pointermove', function (ev) { if (move) move(UI.svgPt(svg, ev)); });
    var end = function () { if (move && move.end) move.end(); move = null; };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  };

  /* tooltips: any element with data-tip */
  var tip = null;
  function showTip(ev, html) {
    tip = tip || document.getElementById('tip');
    tip.innerHTML = html; tip.hidden = false;
    var x = ev.clientX + 14, y = ev.clientY + 14, r = tip.getBoundingClientRect();
    if (x + r.width > window.innerWidth - 8) x = ev.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = ev.clientY - r.height - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  document.addEventListener('pointerover', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-tip]');
    if (t) showTip(ev, t.getAttribute('data-tip'));
  });
  document.addEventListener('pointermove', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-tip]');
    if (t) showTip(ev, t.getAttribute('data-tip')); else if (tip) tip.hidden = true;
  });
  document.addEventListener('pointerdown', function () { if (tip) tip.hidden = true; });

  /* a "stat" tile */
  UI.stat = function (label, value, cls) { return '<div class="stat ' + (cls || '') + '"><span>' + label + '</span><b>' + value + '</b></div>'; };


  /* ---------- cluster colors (the same everywhere on the page) ---------- */
  UI.PAL = ['#2563eb', '#e8590c', '#0f9d6b', '#9b3fd6', '#d6336c', '#b8860b', '#0891b2', '#6d4c41'];
  UI.col = function (k) { return k < 0 ? '#9aa5b8' : UI.PAL[k % UI.PAL.length]; };
  /* true classes (evaluation tabs): shape + color */
  UI.CLS = [
    { name: '×', color: '#c92a2a', shape: 'x' },
    { name: '○', color: '#1c4fd6', shape: 'o' },
    { name: '◇', color: '#2b8a3e', shape: 'd' },
    { name: '△', color: '#9c36b5', shape: 't' }
  ];
  UI.glyph = function (g, k, x, y, r, attrs) {
    var c = UI.CLS[k % UI.CLS.length], e, a = attrs || {};
    var base = { fill: c.color, stroke: '#fff', 'stroke-width': 1.5 };
    if (c.shape === 'o') e = UI.el('circle', { cx: x, cy: y, r: r }, g);
    else if (c.shape === 'd') e = UI.el('path', { d: 'M' + x + ' ' + (y - r * 1.25) + 'L' + (x + r * 1.15) + ' ' + y + 'L' + x + ' ' + (y + r * 1.25) + 'L' + (x - r * 1.15) + ' ' + y + 'Z' }, g);
    else if (c.shape === 't') e = UI.el('path', { d: 'M' + x + ' ' + (y - r * 1.2) + 'L' + (x + r * 1.15) + ' ' + (y + r * 0.85) + 'L' + (x - r * 1.15) + ' ' + (y + r * 0.85) + 'Z' }, g);
    else { var q = r * 0.95; e = UI.el('path', { d: 'M' + (x - q) + ' ' + (y - q) + 'L' + (x + q) + ' ' + (y + q) + 'M' + (x + q) + ' ' + (y - q) + 'L' + (x - q) + ' ' + (y + q) }, g); base = { fill: 'none', stroke: c.color, 'stroke-width': 3.2, 'stroke-linecap': 'round' }; }
    for (var k2 in base) e.setAttribute(k2, base[k2]);
    for (k2 in a) e.setAttribute(k2, a[k2]);
    return e;
  };
  UI.clsTex = function (k) { return ['\times', '\circ', '\diamond', '\triangle'][k % 4]; };
  UI.clsChip = function (k) { var c = UI.CLS[k % UI.CLS.length]; return '<b class="clsname" style="color:' + c.color + '">' + c.name + '</b>'; };

  /* convex hull (monotone chain) of [x,y] pairs */
  UI.hull = function (pts) {
    var p = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (p.length < 3) return p;
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    var lo = [], up = [];
    p.forEach(function (q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (var i = p.length - 1; i >= 0; i--) { var q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  };
  /* a soft padded blob around a set of screen points */
  UI.blob = function (g, scr, color, pad, cls) {
    if (!scr.length) return null;
    var h = UI.hull(scr), d = 'M' + h.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z';
    return UI.el('path', { d: d, fill: color, 'fill-opacity': 0.13, stroke: color, 'stroke-opacity': 0.13, 'stroke-width': pad * 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'class': cls || '' }, g);
  };

  /* cluster name from its members (1-based point numbers) */
  UI.cname = function (mem) {
    if (mem.length <= 4) return '{' + mem.map(function (i) { return i + 1; }).join(',') + '}';
    return '{' + (mem[0] + 1) + ',' + (mem[1] + 1) + ',…}·' + mem.length;
  };

  /* seeded shuffle (deterministic) */
  UI.shuffle = function (arr, seed) {
    var a = arr.slice(), s = seed >>> 0 || 1;
    for (var i = a.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; var j = s % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  UI.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- color blending for soft assignments ---------- */
  function hex2rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  UI.rgb = hex2rgb;
  /* blend cluster colors by weights w (responsibilities) */
  UI.blend = function (w) {
    var c = [0, 0, 0], s = 0;
    w.forEach(function (wk, k) { var q = hex2rgb(UI.col(k)); s += wk; c[0] += wk * q[0]; c[1] += wk * q[1]; c[2] += wk * q[2]; });
    if (s <= 0) return '#9aa5b8';
    return 'rgb(' + Math.round(c[0] / s) + ',' + Math.round(c[1] / s) + ',' + Math.round(c[2] / s) + ')';
  };
  UI.alpha = function (hex, a) { var q = hex2rgb(hex); return 'rgba(' + q[0] + ',' + q[1] + ',' + q[2] + ',' + a + ')'; };
  /* a colored chip naming cluster k (1-based label) */
  UI.cchip = function (k, label) { return '<b style="color:' + UI.col(k) + '">' + (label || ('cluster ' + (k + 1))) + '</b>'; };
  UI.dotc = function (k) { return '<span class="dotc" style="background:' + UI.col(k) + '"></span>'; };

  /* ---------- HTML helpers ---------- */
  /* stage badge. kind: problem|fail|intuition|demo|eq|vars|example|meaning|check */
  UI.STAGES = { problem: '1 · Problem', fail: '2 · Why old methods fail', intuition: '3 · Intuition', demo: '4 · Demo', eq: '5 · Equation', vars: '6 · Every variable', example: '7 · Worked example', meaning: '8 · What it means', check: '9 · Check yourself' };
  UI.stage = function (kind, text) { return '<span class="stage s-' + kind + '">' + (text || UI.STAGES[kind] || kind) + '</span>'; };
  UI.slider = function (id, label, min, max, step, val) {
    return '<label class="ctl"><span>' + label + ' = <b id="' + id + '-v">' + val + '</b></span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></label>';
  };
  /* matrix as an HTML table. opt: { d: decimals, rows/cols: header labels, cls(i,j) -> extra class, attr(i,j) -> extra attrs } */
  UI.matrix = function (A, opt) {
    opt = opt || {};
    var d = opt.d === undefined ? 2 : opt.d, h = '<table class="mtab">';
    if (opt.cols) h += '<tr>' + (opt.rows ? '<th></th>' : '') + opt.cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>';
    A.forEach(function (row, i) {
      h += '<tr>' + (opt.rows ? '<th>' + opt.rows[i] + '</th>' : '');
      row.forEach(function (v, j) {
        var c = (opt.cls ? opt.cls(i, j, v) : '') || '';
        if (Math.abs(v) < 1e-10 && opt.dimZero !== false) c += ' zero';
        h += '<td class="' + c + '" data-i="' + i + '" data-j="' + j + '"' + (opt.attr ? ' ' + opt.attr(i, j, v) : '') + '>' + UI.fx(v, d) + '</td>';
      });
      h += '</tr>';
    });
    return h + '</table>';
  };
  /* TeX bmatrix from a numeric matrix */
  UI.bmat = function (A, d) {
    d = d === undefined ? 2 : d;
    return '\\begin{bmatrix}' + A.map(function (r) { return r.map(function (v) { return UI.fx(v, d); }).join(' & '); }).join('\\\\ ') + '\\end{bmatrix}';
  };

  /* ---------- progress storage (used by the mastery tracker) ---------- */
  UI.PKEY = 'mix473-progress-v1';
  UI.progress = function () { return UI.store.get(UI.PKEY, { checks: {}, quiz: {}, visited: {} }); };
  UI.saveProgress = function (p) { UI.store.set(UI.PKEY, p); UI.updateSideBars(); };
  UI.recordCheck = function (key, ok) { var p = UI.progress(); var r = p.checks[key] || { tries: 0 }; r.tries++; r.last = ok; if (ok) r.solved = true; p.checks[key] = r; UI.saveProgress(p); };
  UI.moduleCheckKeys = {};
  UI.updateSideBars = function () {
    if (!UI.masteryOf) return;
    UI.$$('.side a').forEach(function (a) { var b = a.querySelector('.mbar i'); if (b) b.style.width = Math.round(100 * UI.masteryOf(a.dataset.tab)) + '%'; });
  };

  /* ---------- a short "check yourself" question with progressive hints ----------
     q = { key, prompt, options:[html], correct: index, hints:[html], explain: html }
     For numeric answers use q.answer (number) and q.tol instead of options. */
  UI.miniQ = function (host, q) {
    var mod = q.key.split('.')[0];
    (UI.moduleCheckKeys[mod] = UI.moduleCheckKeys[mod] || []).indexOf(q.key) < 0 && UI.moduleCheckKeys[mod].push(q.key);
    var nm = 'mq-' + q.key.replace(/\W/g, '_'), h = '<div class="miniq"><div class="card-h"><b>' + UI.stage('check') + '</b><span class="done" hidden>✓ solved before</span></div><div class="qprompt">' + q.prompt + '</div>';
    if (q.options) h += '<div class="opts">' + q.options.map(function (o, i) { return '<label class="opt"><input type="radio" name="' + nm + '" value="' + i + '"><span>' + o + '</span></label>'; }).join('') + '</div>';
    else h += '<div class="ansrow"><input type="text" inputmode="decimal" placeholder="your answer" aria-label="answer"></div>';
    h += '<div class="btn-row sm"><button class="btn btn-main" data-a="check">Check</button>' + (q.hints && q.hints.length ? '<button class="btn" data-a="hint">Hint (' + q.hints.length + ')</button>' : '') + '<button class="btn btn-quiet" data-a="sol">Show solution</button></div>' +
      '<div class="hints"></div><p class="feedback" aria-live="polite"></p><div class="solution" hidden>' + q.explain + '</div></div>';
    var box = document.createElement('div'); host.appendChild(box); UI.html(box, h);
    var nh = 0, p = UI.progress();
    if (p.checks[q.key] && p.checks[q.key].solved) UI.$('.done', box).hidden = false;
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var fb = UI.$('.feedback', box), a = b.dataset.a;
      if (a === 'hint') {
        if (nh < q.hints.length) { var d = document.createElement('div'); d.className = 'hint'; d.innerHTML = '<b>Hint ' + (nh + 1) + ':</b> ' + q.hints[nh]; UI.$('.hints', box).appendChild(d); UI.renderTex(d); nh++; }
        b.textContent = nh < q.hints.length ? 'Next hint (' + (q.hints.length - nh) + ' left)' : 'No more hints'; b.disabled = nh >= q.hints.length;
      } else if (a === 'sol') { var s = UI.$('.solution', box); s.hidden = !s.hidden; b.textContent = s.hidden ? 'Show solution' : 'Hide solution'; }
      else if (a === 'check') {
        var ok;
        if (q.options) { var c = UI.$('input:checked', box); if (!c) { fb.className = 'feedback no'; fb.textContent = 'Pick an option first.'; return; } ok = +c.value === q.correct;
          UI.$$('.opt', box).forEach(function (o) { var inp = UI.$('input', o); o.classList.toggle('is-right', ok && inp.checked); o.classList.toggle('is-wrong', !ok && inp.checked); }); }
        else { var v = parseFloat(UI.$('input', box).value.replace(',', '.')); if (!isFinite(v)) { fb.className = 'feedback no'; fb.textContent = 'Enter a number.'; return; } ok = Math.abs(v - q.answer) <= (q.tol || 1e-3); }
        fb.className = 'feedback ' + (ok ? 'ok' : 'no');
        fb.textContent = ok ? '✓ Correct. Open the solution to compare your reasoning.' : '✗ Not yet. Try a hint, or open the solution when you are ready.';
        UI.recordCheck(q.key, ok); if (ok) UI.$('.done', box).hidden = false;
      }
    });
    return box;
  };

  /* ---------- play / pause / step / reset bar ----------
     opt = { step(): bool (false = finished), reset(), interval ms }. Returns { stop, el } */
  UI.player = function (host, opt) {
    host.classList.add('player');
    host.innerHTML = '<button class="btn" data-p="reset" title="Reset">⟲ Reset</button><button class="btn btn-main" data-p="play">▶ Play</button><button class="btn" data-p="step" title="Step forward">Step ▸</button>';
    var timer = null, playBtn = host.querySelector('[data-p=play]');
    function stop() { if (timer) clearInterval(timer); timer = null; playBtn.textContent = '▶ Play'; }
    function tick() { if (opt.step() === false) stop(); }
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.p === 'play') { if (timer) stop(); else { timer = setInterval(tick, opt.interval || 450); playBtn.textContent = '❚❚ Pause'; tick(); } }
      else if (b.dataset.p === 'step') { stop(); tick(); }
      else if (b.dataset.p === 'reset') { stop(); opt.reset(); }
    });
    return { stop: stop, playing: function () { return !!timer; } };
  };

  /* ---------- density heat map into an <image> on an svg frame ----------
     f(x, y) -> value >= 0; colorFn(v / vmax) -> [r, g, b, a] */
  UI.heat = function (F, f, opt) {
    opt = opt || {};
    var res = opt.res || 90, cw = res, ch = Math.max(2, Math.round(res * F.ph / F.pw));
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(cw, ch), vals = new Float64Array(cw * ch), vmax = 0;
    for (var j = 0; j < ch; j++) for (var i = 0; i < cw; i++) {
      var x = F.x0 + (i + 0.5) / cw * (F.x1 - F.x0), y = F.y1 - (j + 0.5) / ch * (F.y1 - F.y0), v = f(x, y);
      vals[j * cw + i] = v; if (v > vmax) vmax = v;
    }
    var colorFn = opt.color || function (t) { return [37, 99, 235, Math.round(200 * Math.pow(t, 0.7))]; };
    for (var q = 0; q < vals.length; q++) { var c = colorFn(vmax > 0 ? vals[q] / vmax : 0, q); img.data[4 * q] = c[0]; img.data[4 * q + 1] = c[1]; img.data[4 * q + 2] = c[2]; img.data[4 * q + 3] = c[3]; }
    ctx.putImageData(img, 0, 0);
    UI.el('image', { x: F.m.l, y: F.m.t, width: F.pw, height: F.ph, href: cv.toDataURL(), preserveAspectRatio: 'none', style: 'image-rendering:auto' }, F.g);
    return vmax;
  };

  /* ---------- sidebar navigation ---------- */
  var inits = {};
  UI.module = function (id, init) { inits[id] = { init: init, done: false }; };
  function show(id) {
    if (!document.getElementById(id)) id = 'm1';
    UI.$$('.module').forEach(function (s) { s.hidden = s.id !== id; });
    UI.$$('.side a').forEach(function (a) { if (a.dataset.tab === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var m = inits[id];
    if (m && !m.done) { m.done = true; try { m.init(); } catch (e) { console.error(e); } }
    UI.renderTex(document.getElementById(id));
    var p = UI.progress(); if (!p.visited[id]) { p.visited[id] = true; UI.saveProgress(p); }
    var cur = UI.$('.side a[aria-current]'); if (cur && cur.scrollIntoView && window.innerWidth <= 1000) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  UI.go = function (id) { if (location.hash !== '#' + id) location.hash = id; else show(id); };
  function start() {
    UI.renderTex(UI.$('.masthead'));
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); window.scrollTo({ top: 0 }); });
    show(location.hash.slice(1) || 'm1');
    UI.updateSideBars();
  }
  UI.start = start;
  window.UI = UI;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); });
  else setTimeout(start, 0);
})();
