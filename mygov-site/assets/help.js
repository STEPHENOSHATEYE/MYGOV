/* FAQ search: filters questions and answers as you type. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var q = document.getElementById('faq-q'), items = [].slice.call(document.querySelectorAll('#faq-list details'));
  var count = document.getElementById('faq-count'), empty = document.getElementById('faq-empty');
  function run() {
    var words = q.value.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; }), n = 0;
    items.forEach(function (d) {
      var t = d.textContent.toLowerCase();
      var hit = words.every(function (w) { return t.indexOf(w) > -1 || (w.length > 4 && t.indexOf(w.slice(0, -1)) > -1); });
      d.hidden = !hit; if (hit) n++;
      d.open = words.length > 0 && hit && n <= 3;
    });
    [].forEach.call(document.querySelectorAll('.faq-group'), function (g) { g.hidden = !g.querySelector('details:not([hidden])'); });
    count.textContent = (words.length ? n + ' of ' + items.length : items.length) + ' questions';
    empty.hidden = n > 0;
  }
  q.addEventListener('input', run);
  count.setAttribute('tabindex', '-1');
  if (q.form) q.form.addEventListener('submit', function (e) { e.preventDefault(); run(); count.focus(); });
  var pre = new URLSearchParams(location.search).get('q');
  if (pre) { q.value = pre; run(); }
});
