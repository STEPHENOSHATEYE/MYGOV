/* Shared helpers for every page. No dependencies. */
(function () {
  'use strict';
  var D = window.CS_DATA;
  var KEY = 'cs.apps.v1';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* All icons are Hugeicons (free, Stroke Rounded, MIT), generated into data.js by build.py */
  var ICON = { check: 'tick', clock: 'clock1', alert: 'alert2', dot: 'circle', bell: 'bell2' };
  function svg(name) {
    var I = (D && D.chatIcons) || {};
    return I[ICON[name] || name] || '';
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
  /* Application progress, using the NDS Stepper (vertical). Icons are Hugeicons. */
  function timeline(app) {
    var html = '<ol class="nds-stepper nds-stepper--vertical" aria-label="Progress">';
    D.stages.forEach(function (name, i) {
      var ev = null;
      (app.events || []).forEach(function (e) { if (e.stage === i) ev = e; });
      var kind = 'upcoming', sr = 'Not started: ', marker = '<span class="nds-stepper__number">' + (i + 1) + '</span>';
      if (i < app.stage || (i === app.stage && app.state === 'done')) { kind = 'complete'; sr = 'Completed: '; marker = svg('check').replace('<svg', '<svg class="nds-stepper__icon"'); }
      else if (i === app.stage && app.state === 'action') { kind = 'error'; sr = 'Action needed: '; marker = svg('alert').replace('<svg', '<svg class="nds-stepper__icon"'); }
      else if (i === app.stage) { kind = 'current'; sr = 'In progress: '; }
      var now = kind === 'current' || kind === 'error';
      var label = name === 'Ready' ? (app.collect ? 'Ready for collection' : 'Ready to download') : name;
      var desc = ev ? fmtDate(ev.date) + (now ? ' · ' + esc(ev.text) : '') : '';
      html += '<li class="nds-stepper__step nds-stepper__step--' + kind + '"' + (now ? ' aria-current="step"' : '') + '><span class="visually-hidden">' + sr + '</span>' +
        '<div class="nds-stepper__marker-column"><span class="nds-stepper__marker" aria-hidden="true">' + marker + '</span><span class="nds-stepper__connector" aria-hidden="true"></span></div>' +
        '<span class="nds-stepper__text"><span class="nds-stepper__label">' + esc(label) + '</span>' + (desc ? '<span class="nds-stepper__description">' + desc + '</span>' : '') + '</span></li>';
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


  // Date input (design system component, 10 Dec): Day, Month (named, styled dropdown) and Year, typed or picked from a calendar.
  // ids: {d, m, y} element ids. Typing stays the main way in, because a calendar that opens on today is slow for birth dates.
  window.CS.dateInput = function (o) {
    var v = o.value || {}, inv = o.invalid ? ' aria-invalid="true"' : '', ac = o.autocomplete;
    var months = '<option value="" class="ph">Month</option>' + MONTHS.map(function (m, i) {
      return '<option value="' + (i + 1) + '"' + (String(v.m) === String(i + 1) ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    return '<div class="date-field" data-date-field' + (o.past ? ' data-past' : '') + '>' +
      '<div class="df-part df-d"><label class="df-l" for="' + o.ids.d + '">Day</label><input class="input" id="' + o.ids.d + '" inputmode="numeric" maxlength="2" placeholder="DD"' + (ac ? ' autocomplete="bday-day"' : ' autocomplete="off"') + ' value="' + esc(v.d || '') + '"' + inv + '></div>' +
      '<div class="df-part df-m"><label class="df-l" for="' + o.ids.m + '">Month</label><select class="input" id="' + o.ids.m + '"' + (ac ? ' autocomplete="bday-month"' : '') + inv + '>' + months + '</select></div>' +
      '<div class="df-part df-y"><label class="df-l" for="' + o.ids.y + '">Year</label><input class="input" id="' + o.ids.y + '" inputmode="numeric" maxlength="4" placeholder="YYYY"' + (ac ? ' autocomplete="bday-year"' : ' autocomplete="off"') + ' value="' + esc(v.y || '') + '"' + inv + '></div>' +
      '<div class="df-cal" hidden><button type="button" class="btn btn-secondary df-btn" aria-label="Choose from a calendar">' + ((D.chatIcons || {}).calendar || '') + '</button>' +
      '<input type="date" class="df-native" tabindex="-1" aria-hidden="true"></div></div>';
  };
  window.CS.bindDates = function (root) {
    [].forEach.call((root || document).querySelectorAll('[data-date-field]:not([data-bound])'), function (f) {
      f.setAttribute('data-bound', '');
      var cal = f.querySelector('.df-cal'), nat = f.querySelector('.df-native');
      if (!cal || !nat || typeof nat.showPicker !== 'function') return;
      cal.hidden = false;
      var ins = f.querySelectorAll('.input');
      if (f.hasAttribute('data-past')) nat.max = new Date().toISOString().slice(0, 10);
      f.querySelector('.df-btn').addEventListener('click', function () {
        var d = ins[0].value, m = ins[1].value, y = ins[2].value;
        if (/^\d{4}$/.test(y) && m && d) nat.value = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        try { nat.showPicker(); } catch (e) { nat.focus(); }
      });
      nat.addEventListener('change', function () {
        if (!nat.value) return;
        var p = nat.value.split('-');
        ins[0].value = String(+p[2]); ins[1].value = String(+p[1]); ins[2].value = p[0];
        ins[2].focus();
      });
    });
  };

  // Date fields are drawn by apply, sign up and other scripts: bind any new ones as they appear
  if (window.MutationObserver) new MutationObserver(function () { window.CS.bindDates(); }).observe(document.documentElement, { childList: true, subtree: true });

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
    /* Search opens as a dialog over the page, like eCitizen and Figma's help centre */
    if (st && sp) {
      var setSearch = function (open) {
        sp.hidden = !open; st.setAttribute('aria-expanded', String(open));
        html.classList.toggle('search-is-open', open);
        if (open) document.getElementById('site-q').focus(); else st.focus();
      };
      st.addEventListener('click', function () { setSearch(sp.hidden); });
      sp.querySelector('[data-search-close]').addEventListener('click', function () { setSearch(false); });
      sp.addEventListener('click', function (e) { if (e.target === sp) setSearch(false); });
      sp.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { if (!document.querySelector('#search-panel .suggest:not([hidden])')) setSearch(false); return; }
        if (e.key !== 'Tab') return;
        var f = [].filter.call(sp.querySelectorAll('button, input, a[href]'), function (el) { return el.offsetParent !== null; });
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      });
    }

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
      [].forEach.call(document.querySelectorAll('[data-lang-name]'), function (c) {
        var m = (D.langs || []).filter(function (x) { return x[0] === l; })[0]; if (m) c.textContent = m[1]; });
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
/* 10 Dec: sideways-scrolling chip rows (touch swipe is native; adds edge fades, mouse wheel and mouse drag) */
(function () {
  function init(row) {
    function edges() { var max = row.scrollWidth - row.clientWidth - 1; row.classList.toggle('at-start', row.scrollLeft <= 1); row.classList.toggle('at-end', row.scrollLeft >= max); }
    row.addEventListener('scroll', edges, { passive: true }); window.addEventListener('resize', edges); edges();
    row.addEventListener('wheel', function (e) { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && row.scrollWidth > row.clientWidth) { var before = row.scrollLeft; row.scrollLeft += e.deltaY; if (row.scrollLeft !== before) e.preventDefault(); } }, { passive: false });
    var down = false, moved = false, x0 = 0, s0 = 0;
    row.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - x0; if (!moved && Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); } if (moved) row.scrollLeft = s0 - dx; });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; setTimeout(function () { row.classList.remove('dragging'); }, 0); });
    row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  function go() { document.querySelectorAll('[data-chip-scroll]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
