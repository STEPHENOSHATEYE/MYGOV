/* Shared form helpers for sign in and create account. */
(function () {
  'use strict';
  var esc = function (s) { return window.CS.esc(s); };

  // errors: [{id, msg}] in page order
  function summary(errors) {
    if (!errors || !errors.length) return '';
    return '<div class="error-summary" role="alert" tabindex="-1"><h2>There is a problem</h2><ul>' +
      errors.map(function (e) { return '<li><a href="#' + e.id + '">' + esc(e.msg) + '</a></li>'; }).join('') + '</ul></div>';
  }
  function errFor(errors, id) {
    for (var i = 0; i < (errors || []).length; i++) if (errors[i].id === id) return errors[i].msg;
    return '';
  }
  function field(o, errors) {
    var err = errFor(errors, o.id), desc = [];
    if (o.hint) desc.push(o.id + '-hint');
    if (err) desc.push(o.id + '-error');
    var attrs = ' id="' + o.id + '" name="' + o.id + '"' + (desc.length ? ' aria-describedby="' + desc.join(' ') + '"' : '') +
      (o.attrs || '') + ' value="' + esc(o.value || '') + '"';
    var input = o.prefix
      ? '<div class="prefix-input"><span class="prefix">' + esc(o.prefix) + '</span><input class="input"' + attrs + '></div>'
      : '<input class="input' + (o.cls ? ' ' + o.cls : '') + '"' + attrs + '>';
    return '<div class="field' + (err ? ' field-error' : '') + '"><label for="' + o.id + '">' + esc(o.label) + '</label>' +
      (o.hint ? '<span class="hint" id="' + o.id + '-hint">' + o.hint + '</span>' : '') +
      (err ? '<span class="error-message" id="' + o.id + '-error"><span class="visually-hidden">Error:</span>' + esc(err) + '</span>' : '') +
      input + '</div>';
  }
  function dateField(o, errors) {
    var err = errFor(errors, o.id + '-day'), v = o.value || {};
    var part = function (k, label, w, max) {
      return '<div class="date-part"><label for="' + o.id + '-' + k + '">' + label + '</label><input class="input input-w-' + w + '" id="' + o.id + '-' + k +
        '" inputmode="numeric" maxlength="' + max + '" value="' + esc(v[k] || '') + '"></div>';
    };
    return '<div class="field' + (err ? ' field-error' : '') + '"><fieldset role="group" aria-describedby="' + o.id + '-hint' + (err ? ' ' + o.id + '-error' : '') + '">' +
      '<legend class="label">' + esc(o.label) + '</legend><span class="hint" id="' + o.id + '-hint">For example, 27 3 1990</span>' +
      (err ? '<span class="error-message" id="' + o.id + '-error"><span class="visually-hidden">Error:</span>' + esc(err) + '</span>' : '') +
      '<div class="date-input">' + part('day', 'Day', 2, 2) + part('month', 'Month', 2, 2) + part('year', 'Year', 4, 4) + '</div></fieldset></div>';
  }
  function readDate(id) {
    var g = function (k) { return (document.getElementById(id + '-' + k).value || '').trim(); };
    return { day: g('day'), month: g('month'), year: g('year') };
  }
  function dateError(d) {
    if (!d.day && !d.month && !d.year) return 'Enter your date of birth';
    var day = +d.day, m = +d.month, y = +d.year;
    var dt = new Date(y, m - 1, day);
    if (!(y > 1900) || dt.getMonth() !== m - 1 || dt.getDate() !== day) return 'Date of birth must be a real date, like 27 3 1990';
    if (dt > new Date()) return 'Date of birth must be in the past';
    return '';
  }
  function phone(v, intl) {
    var t = String(v || '').replace(/[\s()-]/g, '');
    if (!intl) { t = t.replace(/^\+?234/, '0'); return /^0[789][01]\d{8}$/.test(t) ? t : ''; }
    return /^\+\d{8,15}$/.test(t) ? t : '';
  }
  function email(v) { var t = String(v || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? t.toLowerCase() : ''; }
  function prettyPhone(p) { return /^0\d{10}$/.test(p) ? p.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3') : p; }
  function focusTop(root) {
    var s = root.querySelector('.error-summary') || root.querySelector('h1, h2');
    if (s) { if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1'); s.focus(); }
  }
  function codeField(errors) {
    return field({ id: 'otp', label: 'Code', cls: 'code-input', attrs: ' inputmode="numeric" autocomplete="one-time-code" maxlength="6"' }, errors);
  }

  window.AUTH = { summary: summary, field: field, dateField: dateField, readDate: readDate, dateError: dateError, phone: phone,
    email: email, prettyPhone: prettyPhone, focusTop: focusTop, codeField: codeField };
})();
