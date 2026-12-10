/* Shared form helpers for sign in and create account. */
(function () {
  'use strict';
  var esc = function (s) { return window.CS.esc(s); };

  // errors: [{id, msg}] in page order
  function summary(errors) {
    if (!errors || errors.length < 2) return ''; // one error: shown at the field only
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
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dateField(o, errors) {
    var err = errFor(errors, o.id + '-day'), v = o.value || {};
    var inv = err ? ' aria-invalid="true"' : '';
    var months = '<option value="" class="ph">Month</option>' + MONTHS.map(function (m, i) {
      return '<option value="' + (i + 1) + '"' + (String(v.month) === String(i + 1) ? ' selected' : '') + '>' + m + '</option>'; }).join('');
    return '<div class="field' + (err ? ' field-error' : '') + '"><fieldset role="group"' + (err ? ' aria-describedby="' + o.id + '-error"' : '') + '>' +
      '<legend class="label">' + esc(o.label) + '</legend>' +
      (err ? '<span class="error-message" id="' + o.id + '-error"><span class="visually-hidden">Error:</span>' + esc(err) + '</span>' : '') +
      '<div class="dob">' +
      '<div><label class="dob-l" for="' + o.id + '-day">Day</label><input class="input" id="' + o.id + '-day" inputmode="numeric" maxlength="2" placeholder="DD" autocomplete="bday-day" value="' + esc(v.day || '') + '"' + inv + '></div>' +
      '<div><label class="dob-l" for="' + o.id + '-month">Month</label><select class="input" id="' + o.id + '-month" autocomplete="bday-month"' + inv + '>' + months + '</select></div>' +
      '<div><label class="dob-l" for="' + o.id + '-year">Year</label><input class="input" id="' + o.id + '-year" inputmode="numeric" maxlength="4" placeholder="YYYY" autocomplete="bday-year" value="' + esc(v.year || '') + '"' + inv + '></div>' +
      '</div></fieldset></div>';
  }
  // Small icon, heading and one line under it, used at the top of each sign-in and sign-up step
  function head(ico, title, sub) {
    return '<div class="auth-head"><span class="auth-ico" aria-hidden="true">' + (window.CS.data.authIcons[ico] || '') + '</span>' +
      '<h1 tabindex="-1">' + esc(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>';
  }
  function readDate(id) {
    var g = function (k) { return (document.getElementById(id + '-' + k).value || '').trim(); };
    return { day: g('day'), month: g('month'), year: g('year') };
  }
  function dateError(d) {
    if (!d.day && !d.month && !d.year) return 'Enter your date of birth';
    var day = +d.day, m = +d.month, y = +d.year;
    var dt = new Date(y, m - 1, day);
    if (!(y > 1900) || dt.getMonth() !== m - 1 || dt.getDate() !== day) return 'Date of birth must be a real date, like 27 March 1990';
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
    var s = root.querySelector('.error-summary') || root.querySelector('.field-error input, .field-error select, .field-error textarea') || root.querySelector('h1, h2');
    if (s) { if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '-1'); s.focus(); }
  }
  function codeField(errors) {
    return field({ id: 'otp', label: 'Code', cls: 'code-input', attrs: ' inputmode="numeric" autocomplete="one-time-code" maxlength="6"' }, errors);
  }

  window.AUTH = { summary: summary, field: field, dateField: dateField, readDate: readDate, dateError: dateError, phone: phone,
    email: email, prettyPhone: prettyPhone, focusTop: focusTop, codeField: codeField, head: head };
})();
