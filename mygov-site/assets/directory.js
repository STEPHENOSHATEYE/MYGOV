/* All services: tabs (by topic, A to Z, by agency) and search in your own words. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data, esc = CS.esc;
  var form = document.getElementById('dir-form'), q = document.getElementById('dir-q');
  var browse = document.getElementById('dir-browse'), search = document.getElementById('dir-search');
  var results = document.getElementById('dir-results'), count = document.getElementById('dir-count'), empty = document.getElementById('dir-empty');
  var topicName = {}; D.topics.forEach(function (t) { topicName[t.id] = t.name; });
  var SYN = { license: 'licence', driving: 'driver', baby: 'birth', newborn: 'birth', tin: 'taxpayer', wedding: 'marriage', plot: 'land',
    shop: 'business', school: 'education', fees: 'scholarship', car: 'vehicle', hospital: 'health', id: 'indigene', house: 'land', tax: 'tax', fine: 'fine' };

  var select = CS.tabs(document.querySelector('#dir-browse [role="tablist"]'), function (t) {
    var v = t.id.replace('tab-', '');
    try { history.replaceState(null, '', v === 'topic' ? 'services.html' : '?view=' + v + location.hash); } catch (e) { /* file:// */ }
  });
  var view = CS.params.get('view');
  if (view) select('tab-' + view);
  if (location.hash && document.querySelector(location.hash)) document.querySelector(location.hash).scrollIntoView();

  function score(s, words) {
    var hay = (s.name + ' ' + s.short + ' ' + s.summary + ' ' + s.agency + ' ' + topicName[s.topic] + ' ' + (s.keywords || '')).toLowerCase(), sc = 0;
    words.forEach(function (w) {
      w = SYN[w] || w;
      if (hay.indexOf(w) > -1) sc += 2;
      else if (w.length > 4 && hay.indexOf(w.slice(0, -1)) > -1) sc += 1;
    });
    return sc;
  }
  function row(s) {
    var tags = (s.mode === 'Online' ? '<span class="tag tag-online">Online</span>' : '<span class="tag tag-office">Partly online</span>') +
      (s.account ? '<span class="tag tag-account">Account needed</span>' : '');
    return '<li data-who="' + s.who.join(' ') + '"><a class="service-row" href="service-' + s.id + '.html"><span class="body"><h2 class="row-title">' + esc(s.name) + '</h2>' +
      '<span class="row-summary">' + esc(s.summary) + '</span><span class="meta"><span>' + esc(topicName[s.topic]) + '</span><span>' + esc(s.agency) +
      '</span><span>' + esc(s.feeText) + '</span></span><span class="row-tags">' + tags + '</span></span><span class="chevron" aria-hidden="true"></span></a></li>';
  }
  function run(v) {
    var words = v.toLowerCase().split(/[^a-z0-9’']+/).filter(function (w) { return w.length > 1; });
    if (!words.length) { search.hidden = true; browse.hidden = false; return; }
    var hits = D.services.map(function (s) { return { s: s, sc: score(s, words) }; })
      .filter(function (x) { var w = document.getElementById('dir-who'); return x.sc > 0 && (!w || !w.value || x.s.who.indexOf(w.value) > -1); }).sort(function (a, b) { return b.sc - a.sc; });
    results.innerHTML = hits.map(function (x) { return row(x.s); }).join('');
    count.textContent = hits.length + (hits.length === 1 ? ' service matches ' : ' services match ') + '“' + v + '”';
    empty.hidden = hits.length > 0;
    search.hidden = false; browse.hidden = true;
    if (CS.dirFilter) CS.dirFilter();
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault(); run(q.value.trim());
    try { history.replaceState(null, '', '?q=' + encodeURIComponent(q.value.trim())); } catch (er) { /* file:// */ }
    count.focus();
  });
  count.setAttribute('tabindex', '-1');
  document.getElementById('dir-clear').addEventListener('click', function () {
    q.value = ''; run(''); q.focus();
    try { history.replaceState(null, '', 'services.html'); } catch (er) { /* file:// */ }
  });
  var pre = CS.params.get('q');
  if (pre) { q.value = pre; run(pre); }
});

/* A to Z letters and "Show services for" work together on every list on this page */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data;
  var chips = [].slice.call(document.querySelectorAll('button.az-chip'));
  var who = document.getElementById('dir-who'), note = document.getElementById('who-note');
  var azCount = document.getElementById('az-count'), agCount = document.getElementById('agency-count');
  if (!who) return;
  var letter = '';
  var names = {}; D.audiences.forEach(function (a) { names[a.id] = a.name; });
  function fits(li) { return !who.value || (li.getAttribute('data-who') || '').split(' ').indexOf(who.value) > -1; }
  function plural(n) { return n + (n === 1 ? ' service' : ' services'); }
  function apply() {
    var forWho = who.value ? ' for ' + names[who.value].toLowerCase() : '';
    var n = 0;
    [].forEach.call(document.querySelectorAll('#az-list > li'), function (li) {
      var on = fits(li) && (!letter || li.getAttribute('data-letter') === letter); li.hidden = !on; if (on) n++;
    });
    azCount.textContent = plural(n) + (letter ? ' starting with ' + letter : '') + forWho;
    var m = 0, ags = 0;
    [].forEach.call(document.querySelectorAll('.agency-block'), function (b) {
      var k = 0;
      [].forEach.call(b.querySelectorAll('li'), function (li) { var on = fits(li); li.hidden = !on; if (on) k++; });
      b.hidden = !k; m += k; if (k) ags++;
    });
    agCount.textContent = plural(m) + ' from ' + ags + (ags === 1 ? ' agency' : ' agencies') + forWho;
    [].forEach.call(document.querySelectorAll('#dir-results > li'), function (li) { li.hidden = !fits(li); });
    // Letters with nothing left can't be chosen
    chips.forEach(function (c) {
      var L = c.getAttribute('data-letter'); if (!L) return;
      var any = [].some.call(document.querySelectorAll('#az-list > li[data-letter="' + L + '"]'), fits);
      c.disabled = !any;
    });
    if (note) {
      note.hidden = !who.value;
      if (who.value) note.innerHTML = 'Topic pages list every service. <button type="button" class="btn-link" id="who-az">See only the ' +
        plural(document.querySelectorAll('#az-list > li[data-who~="' + who.value + '"]').length) + forWho + ', from A to Z</button>';
      var b = document.getElementById('who-az');
      if (b) b.addEventListener('click', function () { document.getElementById('tab-az').click(); document.getElementById('tab-az').focus(); });
    }
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      letter = c.getAttribute('data-letter');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      apply();
    });
  });
  who.addEventListener('change', function () {
    var q = document.getElementById('dir-q'), sr = document.getElementById('dir-search');
    if (sr && !sr.hidden && q.value.trim()) document.getElementById('dir-form').requestSubmit();
    var cur = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; })[0];
    apply();
    if (cur && cur.disabled) chips[chips.length - 1].click();
  });
  window.CS.dirFilter = apply;
  apply();
});
