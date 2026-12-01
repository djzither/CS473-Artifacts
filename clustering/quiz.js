/* ============================================================================
   Clustering Lab: Module 9 (practice quiz) and the mastery checklist.
   ========================================================================= */
(function () {
  'use strict';
  var M = window.CM, $ = UI.$, $$ = UI.$$;
  var KEY = 'clu473-quiz-v1', CKEY = 'clu473-mastery-v1';

  UI.module('m9', function () {
    var Q = window.CQ.build(M), rec = UI.store.get(KEY, {}), filter = 'all';
    var topics = []; Q.forEach(function (q) { if (topics.indexOf(q.topic) < 0) topics.push(q.topic); });
    $('#qz-filter').innerHTML = '<button class="btn" data-t="all" aria-pressed="true">All (' + Q.length + ')</button>' +
      topics.map(function (t) { return '<button class="btn" data-t="' + t + '">' + t + '</button>'; }).join('');
    $('#qz-filter').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return; filter = b.dataset.t;
      $$('#qz-filter button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $$('.qcard').forEach(function (c) { c.hidden = filter !== 'all' && c.dataset.topic !== filter; });
    });
    $('#qz-reset').onclick = function () { rec = {}; UI.store.set(KEY, rec); build(); };

    function build() {
      var host = $('#qz-list'), h = '';
      Q.forEach(function (q) {
        h += '<article class="card qcard" id="q' + q.id + '" data-topic="' + q.topic + '"' + (filter !== 'all' && filter !== q.topic ? ' hidden' : '') + '>' +
          '<div class="card-h"><h3>Question ' + q.id + '</h3><span class="tag">' + q.topic + '</span></div>' +
          '<div class="qprompt">' + q.prompt + '</div>';
        if (q.type === 'num') {
          h += '<div class="ansrow"><input type="text" inputmode="decimal" placeholder="your answer" aria-label="answer to question ' + q.id + '"><button class="btn btn-main" data-check>Check</button>' +
            '<button class="btn btn-quiet" data-show disabled>Show solution</button></div>';
        } else {
          var order = UI.shuffle(q.options.map(function (_, i) { return i; }), q.id * 7919);
          h += '<div class="opts">' + order.map(function (i) {
            return '<label class="opt"><input type="radio" name="q' + q.id + '" value="' + i + '"><span>' + q.options[i] + '</span></label>';
          }).join('') + '</div><div class="ansrow"><button class="btn btn-main" data-check>Check</button><button class="btn btn-quiet" data-show disabled>Show solution</button></div>';
        }
        h += '<p class="feedback" aria-live="polite"></p><div class="solution" hidden><h4>Step by step</h4><ol>' + q.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div></article>';
      });
      UI.html(host, h);
      Q.forEach(function (q) {
        var card = $('#q' + q.id), r = rec[q.id];
        if (r) { $('[data-show]', card).disabled = false; mark(card, q, r.last); }
      });
      score();
    }
    function mark(card, q, ok) {
      var fb = $('.feedback', card);
      fb.className = 'feedback ' + (ok ? 'ok' : 'no');
      fb.textContent = ok ? '✓ Correct.' : '✗ Not quite. The worked solution is below.';
      if (!ok) $('.solution', card).hidden = false;
      if (q.type === 'mc') $$('.opt', card).forEach(function (o) {
        var v = +$('input', o).value, picked = $('input', o).checked;
        o.classList.toggle('is-right', ok && picked);
        o.classList.toggle('is-wrong', !ok && picked);
      });
    }
    $('#qz-list').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var card = b.closest('.qcard'), q = Q[+card.id.slice(1) - 1];
      if (b.hasAttribute('data-show')) { var sol = $('.solution', card); sol.hidden = !sol.hidden; b.textContent = sol.hidden ? 'Show solution' : 'Hide solution'; return; }
      if (!b.hasAttribute('data-check')) return;
      var ok;
      if (q.type === 'num') {
        var raw = $('input', card).value.trim().replace(',', '.'), v;
        if (/^-?\d+\s*\/\s*\d+$/.test(raw)) { var pr = raw.split('/'); v = +pr[0] / +pr[1]; } else v = parseFloat(raw);
        if (!isFinite(v)) { $('.feedback', card).className = 'feedback no'; $('.feedback', card).textContent = 'Enter a number (decimals or a fraction like 12/17).'; return; }
        ok = Math.abs(v - q.answer) <= q.tol;
      } else {
        var c = $('input:checked', card);
        if (!c) { $('.feedback', card).className = 'feedback no'; $('.feedback', card).textContent = 'Pick an option first.'; return; }
        ok = +c.value === q.correct;
      }
      var r = rec[q.id] || { first: ok, tries: 0 };
      r.tries++; r.last = ok; if (ok) r.solved = true; rec[q.id] = r; UI.store.set(KEY, rec);
      $('[data-show]', card).disabled = false;
      $('.solution', card).hidden = ok;
      $('[data-show]', card).textContent = ok ? 'Show solution' : 'Hide solution';
      mark(card, q, ok);
      score();
    });
    function score() {
      var att = 0, first = 0, solved = 0, by = {};
      Q.forEach(function (q) {
        var r = rec[q.id]; by[q.topic] = by[q.topic] || { n: 0, ok: 0 }; by[q.topic].n++;
        if (r) { att++; if (r.first) { first++; by[q.topic].ok++; } if (r.solved) solved++; }
      });
      $('#qz-score').innerHTML = UI.stat('attempted', att + ' / ' + Q.length) + UI.stat('right first try', first, 'ok') + UI.stat('solved', solved, 'c1');
      $('#qz-topics').innerHTML = Object.keys(by).map(function (t) {
        var b = by[t], pct = b.ok / b.n;
        return '<div class="trow2"><span>' + t + '</span><span class="tbar"><i style="width:' + (100 * pct).toFixed(0) + '%"></i></span><span class="tstat">' + b.ok + '/' + b.n + '</span></div>';
      }).join('');
    }
    build();
  });

  /* ---------------- mastery checklist (cheat-sheet tab) ---------------- */
  UI.module('sheet', function () {
    var items = [
      'Explain why clustering is unsupervised and what “input = X or D” means',
      'Compute purity from a table of counts, and explain why singletons score 1',
      'Classify any pair of objects as TP, TN, FP or FN',
      'Get TP, FP, FN, TN from binomials of the table, not by listing pairs',
      'Compute the Rand index and explain why a random clustering scores well',
      'Compute the adjusted Rand index from E[index] and max index',
      'Compute p_UV, p_U, p_V, entropies and I(U,V) for a small table',
      'Explain why NMI normalizes MI, and what I = 0 means',
      'Run HAC by hand on a 4–5 point dissimilarity matrix',
      'Compute single, complete and average linkage between two groups',
      'Explain chaining, compactness, and why average is a compromise',
      'Connect single linkage to the minimum spanning tree',
      'Explain why single/complete are invariant to increasing transforms of d and average is not',
      'Read K off a dendrogram for a given cut height; pick K from the largest gap',
      'Justify O(N³), O(N² log N) and O(N²); contrast HAC with K-means'
    ];
    var st = UI.store.get(CKEY, {});
    var host = $('#mastery');
    host.innerHTML = items.map(function (t, i) { return '<label class="mitem"><input type="checkbox" data-i="' + i + '"' + (st[i] ? ' checked' : '') + '><span>' + t + '</span></label>'; }).join('');
    host.addEventListener('change', function (ev) { var i = ev.target.dataset.i; if (i === undefined) return; st[i] = ev.target.checked; UI.store.set(CKEY, st); prog(); });
    $('#mastery-reset').onclick = function () { st = {}; UI.store.set(CKEY, st); $$('#mastery input').forEach(function (c) { c.checked = false; }); prog(); };
    function prog() {
      var n = items.filter(function (_, i) { return st[i]; }).length;
      $('#mastery-bar').style.width = (100 * n / items.length) + '%';
      $('#mastery-n').textContent = n + ' / ' + items.length + ' skills';
    }
    prog();
  });
})();
