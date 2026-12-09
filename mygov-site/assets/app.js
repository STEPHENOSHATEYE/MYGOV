/* Shared helpers for every page. No dependencies. */
(function () {
  'use strict';
  var D = window.CS_DATA;
  var KEY = 'cs.apps.v1';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var ICON = { // Hugeicons free set (Stroke Rounded), MIT
    check: "<path d=\"M5 14.5C5 14.5 6.5 14.5 8.5 18C8.5 18 14.0588 8.83333 19 7\"/>",
    clock: "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 8V12L14 14\"/>",
    alert: "<path d=\"M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z\"/><path d=\"M12 9V13\"/><path d=\"M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z\"/>",
    dot: "<circle cx=\"12\" cy=\"12\" r=\"10\"/>",
    bell: "<path d=\"M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18\"/><path d=\"M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z\"/>"
  };

  function svg(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addWorkingDays(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; }
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function naira(n) { return n ? '₦' + Number(n).toLocaleString('en-NG') : 'Free'; }
  function service(id) {
    for (var i = 0; i < D.services.length; i++) if (D.services[i].id === id) return D.services[i];
    return null;
  }
  function stored() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function saveApp(app) {
    var s = stored(); s[app.ref] = app;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ }
  }
  function allApps() {
    var s = stored(), out = [], seen = {};
    D.applications.forEach(function (a) { out.push(s[a.ref] || a); seen[a.ref] = 1; });
    Object.keys(s).forEach(function (k) { if (!seen[k]) out.push(s[k]); });
    return out;
  }
  function normRef(v) {
    var t = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    var m = t.match(/^([A-Z]{2})(\d{4})(\d{4})$/);
    return m ? m[1] + '-' + m[2] + '-' + m[3] : String(v || '').toUpperCase().trim();
  }
  function findApp(ref) {
    var r = normRef(ref), list = allApps();
    for (var i = 0; i < list.length; i++) if (list[i].ref === r) return list[i];
    return null;
  }
  function clearDevice() {
    try {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('cs.') === 0 && k !== 'cs.a11y' && k !== 'cs.lang') localStorage.removeItem(k); });
      sessionStorage.clear();
    } catch (e) { /* ignore */ }
  }
  function status(app) {
    if (app.state === 'action') return { label: 'Action needed', cls: 'badge-action', icon: 'alert' };
    if (app.stage >= 2) return { label: D.stages[app.stage] === 'Ready' ? 'Ready' : 'Approved', cls: 'badge-done', icon: 'check' };
    return { label: D.stages[app.stage], cls: 'badge-progress', icon: 'clock' };
  }
  function badge(app) {
    var s = status(app);
    return '<span class="badge ' + s.cls + '">' + svg(s.icon) + esc(s.label) + '</span>';
  }
  function timeline(app) {
    var html = '<ol class="timeline">';
    D.stages.forEach(function (name, i) {
      var ev = null;
      (app.events || []).forEach(function (e) { if (e.stage === i) ev = e; });
      var cls = 'todo', ic = 'dot', state = 'Not started';
      if (i < app.stage || (i === app.stage && app.state === 'done')) { cls = 'done'; ic = 'check'; state = 'Done'; }
      else if (i === app.stage && app.state === 'action') { cls = 'action'; ic = 'alert'; state = 'Action needed'; }
      else if (i === app.stage) { cls = 'current'; ic = 'clock'; state = 'In progress'; }
      var label = name === 'Ready' ? (app.collect ? 'Ready for collection' : 'Ready to download') : name;
      /* Keep it calm: finished steps show only a date; the step you're on says what's happening. */
      var now = cls === 'current' || cls === 'action';
      html += '<li class="' + cls + '"><span class="dot">' + svg(ic) + '</span><strong>' + esc(label) + '</strong>' +
        (now ? '<span class="state">' + state + '</span>' : '<span class="visually-hidden">: ' + state + '</span>') +
        (ev ? '<div class="when">' + fmtDate(ev.date) + (now ? ' · ' + esc(ev.text) : '') + '</div>' : '') +
        '</li>';
    });
    return html + '</ol>';
  }
  function maskPhone(p) { var d = String(p || '').replace(/\D/g, ''); return d ? '••••• ••' + d.slice(-2) : ''; }
  function user() { try { return JSON.parse(sessionStorage.getItem('cs.user')); } catch (e) { return null; } }
  function signIn(acc) {
    try {
      sessionStorage.setItem('cs.user', JSON.stringify(acc));
      var all = JSON.parse(localStorage.getItem('cs.accounts') || '{}'); all[acc.key] = acc;
      localStorage.setItem('cs.accounts', JSON.stringify(all));
    } catch (e) { /* storage blocked */ }
  }
  function findAccount(key) { try { return (JSON.parse(localStorage.getItem('cs.accounts') || '{}'))[key] || null; } catch (e) { return null; } }
  function safeNext() { // only same-site pages, so the link can't send people elsewhere
    var n = new URLSearchParams(location.search).get('next') || '';
    return /^[a-z-]+\.html(\?[a-z]+=[a-z0-9-]+)?$/.test(n) ? n : '';
  }
  function newCode() { return String(Math.floor(100000 + Math.random() * 900000)); }

  window.CS = {
    data: D, svg: svg, esc: esc, fmtDate: fmtDate, today: today, addWorkingDays: addWorkingDays, naira: naira,
    service: service, allApps: allApps, saveApp: saveApp, findApp: findApp, normRef: normRef, status: status,
    badge: badge, timeline: timeline, maskPhone: maskPhone, newCode: newCode, clearDevice: clearDevice, user: user, signIn: signIn, findAccount: findAccount, safeNext: safeNext,
    params: new URLSearchParams(location.search)
  };

  function signOut() {
    clearDevice();
    location.href = 'index.html?signedout=1';
  }
  window.CS.signOut = signOut;
  // Accessible tabs: arrow keys move between tabs; optional hash like #tab-az selects one
  window.CS.tabs = function (list, onSelect) {
    var tabs = [].slice.call(list.querySelectorAll('[role="tab"]'));
    function select(t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus();
      if (onSelect) onSelect(t);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (j === null) return;
        j = (j + tabs.length) % tabs.length; select(tabs[j], true); e.preventDefault();
      });
    });
    return function (id) { var t = document.getElementById(id); if (t && tabs.indexOf(t) > -1) select(t); };
  };

  var LANG_NOTE = {
    ha: 'Hausa: this page isn’t translated yet. For help in Hausa, call ',
    yo: 'Yorùbá: this page isn’t translated yet. For help in Yorùbá, call ',
    ig: 'Igbo: this page isn’t translated yet. For help, call ',
    pcm: 'Pidgin: we never finish translate this page. For help, call '
  };

  document.addEventListener('DOMContentLoaded', function () {
    var html = document.documentElement;
    if (user()) html.classList.add('signed-in'); else html.classList.remove('signed-in');

    // Disclosure menus: Services, Help, Language, Accessibility, Account
    var buttons = [].slice.call(document.querySelectorAll('[aria-controls][aria-expanded]:not(.menu-toggle):not([data-search-toggle])'));
    function closeAll(except) {
      buttons.forEach(function (b) {
        if (b === except) return;
        b.setAttribute('aria-expanded', 'false');
        var p = document.getElementById(b.getAttribute('aria-controls')); if (p) p.hidden = true;
      });
    }
    buttons.forEach(function (b) {
      var panel = document.getElementById(b.getAttribute('aria-controls'));
      if (!panel || !panel.classList.contains('menu-panel')) return;
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = b.getAttribute('aria-expanded') !== 'true';
        closeAll(b);
        b.setAttribute('aria-expanded', String(open)); panel.hidden = !open;
      });
      panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); b.focus(); } });
      b.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.has-menu')) closeAll(); });
    document.addEventListener('focusin', function (e) { if (!e.target.closest('.has-menu')) closeAll(); });

    // Mobile menu
    var toggle = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); document.body.classList.toggle('nav-open', open);
        toggle.querySelector('.tool-label').textContent = open ? 'Close' : 'Menu';
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('open')) { toggle.click(); toggle.focus(); }
      });
    }

    // Search panel
    var st = document.querySelector('[data-search-toggle]'), sp = document.getElementById('search-panel');
    if (st && sp) st.addEventListener('click', function () {
      var open = sp.hidden; sp.hidden = !open; st.setAttribute('aria-expanded', String(open));
      if (open) document.getElementById('site-q').focus();
    });

    // Accessibility settings, saved on this device
    function a11y() { try { return JSON.parse(localStorage.getItem('cs.a11y')) || {}; } catch (e) { return {}; } }
    function applyA11y(a) {
      ['large', 'contrast', 'underline', 'motion'].forEach(function (k) { html.classList.toggle('a11y-' + k, !!a[k]); });
      [].forEach.call(document.querySelectorAll('[data-a11y]'), function (sw) { sw.setAttribute('aria-checked', String(!!a[sw.getAttribute('data-a11y')])); });
    }
    applyA11y(a11y());
    document.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-a11y]');
      if (sw) {
        var a = a11y(), k = sw.getAttribute('data-a11y'); a[k] = !a[k];
        try { localStorage.setItem('cs.a11y', JSON.stringify(a)); } catch (er) { /* blocked */ }
        applyA11y(a);
      }
      if (e.target.closest('[data-a11y-reset]')) {
        try { localStorage.removeItem('cs.a11y'); } catch (er) { /* blocked */ }
        applyA11y({});
      }
      if (e.target.closest('[data-signout]')) signOut();
    });

    // Language
    function lang() { try { return localStorage.getItem('cs.lang') || 'en'; } catch (e) { return 'en'; } }
    function applyLang(l) {
      [].forEach.call(document.querySelectorAll('[data-lang]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
      [].forEach.call(document.querySelectorAll('[data-lang-code]'), function (c) { c.textContent = l.toUpperCase(); });
      [].forEach.call(document.querySelectorAll('select[data-lang-select]'), function (sel) { sel.value = l; });
      var note = document.getElementById('lang-note');
      if (note) {
        note.hidden = l === 'en';
        if (l !== 'en') note.firstChild.innerHTML = esc(LANG_NOTE[l]) + '<a href="tel:08000000000">' + esc(D.helpline) + '</a>. <button type="button" class="btn-link" data-lang="en">Back to English</button>';
      }
    }
    applyLang(lang());
    document.addEventListener('change', function (e) {
      if (!e.target.matches || !e.target.matches('select[data-lang-select]')) return;
      try { localStorage.setItem('cs.lang', e.target.value); } catch (er) { /* blocked */ }
      applyLang(e.target.value);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]'); if (!b) return;
      var l = b.getAttribute('data-lang');
      try { localStorage.setItem('cs.lang', l); } catch (er) { /* blocked */ }
      applyLang(l); closeAll();
    });
  });
})();
