/* Search or ask: one suggestion panel for every search box and the docked assistant bar.
   Understands everyday words, small typos, a few Hausa, Yoruba and Igbo terms (demo),
   and reference numbers. Runs in the page, so it needs no network.
   Follows the ARIA combobox pattern: arrows move, Enter picks, Escape closes. */
(function () {
'use strict';
var CS = window.CS = window.CS || {};

var STOP = ['a', 'an', 'the', 'my', 'i', 'to', 'for', 'of', 'and', 'or', 'in', 'on', 'how', 'do', 'can', 'what', 'where', 'need', 'want', 'get', 'is', 'me', 'please', 'apply', 'it', 'this', 'that', 'much', 'many', 'long', 'does', 'take', 'takes', 'cost', 'costs', 'price', 'pay', 'when', 'where', 'who', 'why', 'which', 'from', 'with', 'your', 'you', 'will', 'are', 'be', 'am', 'about', 'documents', 'document', 'required', 'bring', 'time', 'days', 'eligible', 'qualify', 'there', 'what', 'some', 'any', 'help'];
/* Everyday words and local terms mapped to words the services use. */
var SYN = {
  license: 'licence', licens: 'licence', lisence: 'licence', driving: 'driver', drivers: 'driver', car: 'vehicle', motor: 'vehicle', plate: 'vehicle',
  baby: 'birth', born: 'birth', newborn: 'birth', child: 'birth', paper: 'certificate', papers: 'certificate', cert: 'certificate',
  wedding: 'marriage', married: 'marriage', wife: 'marriage', husband: 'marriage', died: 'death', dead: 'death', burial: 'death',
  tin: 'taxpayer', plot: 'land', house: 'land', home: 'land', property: 'land', cofo: 'land', shop: 'business', company: 'business',
  school: 'school', university: 'scholarship', bursary: 'scholarship', loan: 'loan', hospital: 'health', jab: 'vaccination', vaccine: 'vaccination',
  id: 'indigene', origin: 'indigene', state: 'indigene', fine: 'fine', ticket: 'fine', bill: 'bill', signboard: 'signage', billboard: 'signage',
  /* Hausa */ haihuwa: 'birth', takarda: 'certificate', takardar: 'certificate', lasisi: 'licence', lasisin: 'licence', tuki: 'driver', aure: 'marriage',
  haraji: 'tax', fili: 'land', kasa: 'land', mota: 'vehicle', asibiti: 'health',
  /* Yoruba */ ibi: 'birth', omo: 'birth', igbeyawo: 'marriage', ile: 'land', ileya: 'land', ori: 'tax', oko: 'vehicle',
  /* Igbo */ omumu: 'birth', nwa: 'birth', asambodo: 'certificate', ala: 'land', utu: 'tax', ugbo: 'vehicle', alumdi: 'marriage'
};
var REF = /\b([a-z]{2,3})-?(\d{4})-?(\d{3,6})\b/i;

function norm(t) {
  return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
}
var PHRASES = [[/\bland (licen[cs]e|paper|papers|document|documents|cert|certificate)\b/g, 'land title'], [/\bc of o\b|\bcofo\b/g, 'land title'], [/\bbirth (paper|papers|cert)\b/g, 'birth certificate'], [/\bdriving (licen[cs]e)\b/g, 'driver licence']];
function phrases(t) { PHRASES.forEach(function (p) { t = t.replace(p[0], p[1]); }); return t; }
function words(t) { return phrases(norm(t)).split(/[^a-z0-9]+/).filter(function (w) { return w && STOP.indexOf(w) < 0; }); }
function near(a, b) { /* edit distance with an early exit */
  if (Math.abs(a.length - b.length) > 2) return 3;
  var prev = [], cur, i, j;
  for (j = 0; j <= b.length; j++) prev[j] = j;
  for (i = 1; i <= a.length; i++) {
    cur = [i];
    for (j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
var index = null;
function build() {
  var D = CS.data || window.CS_DATA, topicName = {};
  D.topics.forEach(function (t) { topicName[t.id] = t.name; });
  index = D.services.map(function (s) {
    return { s: s, title: words(s.name + ' ' + s.short), rest: words(s.keywords + ' ' + s.summary + ' ' + topicName[s.topic] + ' ' + s.agency) };
  });
}
function match(w, list) {
  var best = 0;
  for (var i = 0; i < list.length; i++) {
    var x = list[i];
    if (x === w) return 3;
    if (w.length > 2 && x.indexOf(w) === 0) best = Math.max(best, 2);
    else if (w.length > 3) { var d = near(w, x.slice(0, Math.max(w.length, Math.min(x.length, w.length + 1)))); if (d <= (w.length > 6 ? 2 : 1)) best = Math.max(best, 1); }
  }
  return best;
}
CS.findServices = function (text, max) {
  if (!index) build();
  var ws = words(text).map(function (w) { return SYN[w] || w; });
  if (!ws.length) return [];
  return index.map(function (x) {
    var sc = 0, hit = 0;
    ws.forEach(function (w) { var t = match(w, x.title), r = t ? 0 : match(w, x.rest); if (t || r) hit++; sc += t * 2 + r; });
    return { s: x.s, sc: hit ? sc + hit * 3 : 0 };
  }).filter(function (x) { return x.sc > 0; })
    .sort(function (a, b) { return b.sc - a.sc || (b.s.popular ? 1 : 0) - (a.s.popular ? 1 : 0); })
    .slice(0, max || 29).map(function (x) { return x.s; });
};

var n = 0;
CS.suggest = function (input, opts) {
  opts = opts || {};
  var esc = CS.esc || function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var id = 'sugg-' + (++n), host = input.closest('form') || input.parentNode;
  var panel = document.createElement('div');
  panel.className = 'suggest' + (opts.dock ? ' suggest-up' : ''); panel.hidden = true;
  panel.innerHTML = '<p class="suggest-head" aria-hidden="true">Services</p><ul class="suggest-list" role="listbox" id="' + id + '" aria-label="Suggestions"></ul>';
  host.classList.add('has-suggest'); host.appendChild(panel);
  var list = panel.querySelector('ul'), head = panel.querySelector('.suggest-head');
  var status = document.createElement('span'); status.className = 'visually-hidden'; status.setAttribute('role', 'status'); host.appendChild(status);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', id);
  input.setAttribute('autocomplete', 'off');
  var items = [], active = -1, timer;

  function ask(text) {
    close();
    if (CS.openChat) { if (opts.dock) input.value = ''; CS.openChat(text, input); }
  }
  function render() {
    var v = input.value.trim(); items = [];
    if (v.length < 2) { close(); return; }
    var ref = v.match(REF);
    if (ref) items.push({ href: 'track.html?ref=' + encodeURIComponent((ref[1] + '-' + ref[2] + '-' + ref[3]).toUpperCase()), icon: 'track',
      title: 'Track application ' + (ref[1] + '-' + ref[2] + '-' + ref[3]).toUpperCase(), hint: 'See where your application is' });
    CS.findServices(v, ref ? 2 : 3).forEach(function (s) {
      items.push({ href: 'service-' + s.id + '.html', icon: s.topic, title: s.name, hint: s.summary, tag: s.account });
    });
    items.push({ ask: v });
    var D = CS.data || window.CS_DATA, ic = (D && D.topicIcons) || {};
    head.hidden = items.length === 1;
    list.innerHTML = items.map(function (it, i) {
      if (it.ask !== undefined) return '<li role="option" id="' + id + '-' + i + '" class="suggest-ask" aria-selected="false">' +
        '<span class="suggest-ico ask" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg></span>' +
        '<span class="suggest-body"><span class="suggest-title">Ask the assistant: “' + esc(it.ask) + '”</span><span class="suggest-hint">Opens the chat with your question</span></span>' +
        (opts.dock ? '<kbd aria-hidden="true">Enter</kbd>' : '') + '</li>';
      var svg = it.icon === 'track' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' : (ic[it.icon] || '');
      return '<li role="option" id="' + id + '-' + i + '" aria-selected="false"><span class="suggest-ico" aria-hidden="true">' + svg + '</span>' +
        '<span class="suggest-body"><span class="suggest-title">' + esc(it.title) + '</span><span class="suggest-hint">' + esc(it.hint) + '</span></span>' +
        (it.tag === undefined ? '' : it.tag ? '<span class="badge-tag warn">Account needed</span>' : '<span class="badge-tag ok">No account needed</span>') + '</li>';
    }).join('');
    active = -1; input.removeAttribute('aria-activedescendant');
    panel.hidden = false; input.setAttribute('aria-expanded', 'true');
    var nServ = items.length - 1;
    clearTimeout(timer);
    timer = setTimeout(function () {
      status.textContent = (nServ ? nServ + (nServ === 1 ? ' suggestion' : ' suggestions') : 'No matching services. You can ask the assistant') + '. Use the up and down arrows to choose.';
    }, 600);
  }
  function close() {
    panel.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1;
  }
  function move(d) {
    if (panel.hidden) { render(); if (panel.hidden) return; }
    var lis = list.children;
    if (active > -1) lis[active].setAttribute('aria-selected', 'false');
    active += d;
    if (active >= lis.length) active = -1; else if (active < -1) active = lis.length - 1;
    if (active > -1) { lis[active].setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', lis[active].id); lis[active].scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  }
  function pick(i) {
    var it = items[i]; if (!it) return;
    if (it.ask !== undefined) ask(it.ask); else location.href = it.href;
  }
  input.addEventListener('input', render);
  input.addEventListener('focus', function () { if (input.value.trim().length > 1) render(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') { if (!panel.hidden) { e.preventDefault(); e.stopPropagation(); close(); } }
    else if (e.key === 'Enter' && !panel.hidden && active > -1) { e.preventDefault(); pick(active); }
  });
  list.addEventListener('mousedown', function (e) { e.preventDefault(); });
  list.addEventListener('click', function (e) {
    var li = e.target.closest('li'); if (li) pick(Array.prototype.indexOf.call(list.children, li));
  });
  host.addEventListener('submit', function () { close(); });
  input.addEventListener('blur', function () { setTimeout(close, 150); });
};

document.addEventListener('DOMContentLoaded', function () {
  ['site-q', 'home-q', 'dir-q'].forEach(function (i) { var el = document.getElementById(i); if (el) CS.suggest(el); });
});
})();
