/* Create an account in 3 short steps, like eCitizen: your details, contact, confirm code.
   Citizens use their NIN. Non-citizens use their passport. No password: a one-time code confirms it’s you. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, A = window.AUTH, D = CS.data, esc = CS.esc, root = document.getElementById('register-root');
  var S = { type: 'citizen', nin: '', dob: {}, passport: '', nationality: '', first: '', last: '', gender: '', phone: '', email: '', code: '' };
  var next = CS.safeNext();
  var signHref = 'signin.html' + (next ? '?next=' + encodeURIComponent(next) : '');
  var STEPS = ['Your details', 'Contact', 'Confirm code'];
  if (CS.user()) { location.replace(next || 'index.html'); return; }

  function steps(n) {
    return '<ol class="su-steps" aria-label="Steps to create an account">' + STEPS.map(function (t, i) {
      var k = i < n ? 'done' : i === n ? 'now' : 'todo';
      var sr = k === 'done' ? 'Done: ' : k === 'now' ? 'Current step: ' : 'Not started: ';
      return '<li class="su-step su-' + k + '"' + (k === 'now' ? ' aria-current="step"' : '') + '><span class="su-dot" aria-hidden="true">' +
        (k === 'done' ? D.chatIcons.tick : '<span>' + (i + 1) + '</span>') + '</span><span class="su-label"><span class="visually-hidden">' + sr + '</span>' + t + '</span></li>';
    }).join('') + '</ol>';
  }
  function head(n, title) {
    return '<div class="su-head"><h1 tabindex="-1">' + esc(title) + '</h1><span class="su-type">' + (S.type === 'citizen' ? 'Nigerian citizen' : 'Non-citizen') + '</span></div>' + steps(n);
  }
  function seg(value, label) {
    return '<label class="seg-opt"><input type="radio" name="r-type" id="r-type-' + value + '" value="' + value + '"' + (S.type === value ? ' checked' : '') + '><span>' + label + '</span></label>';
  }
  function select(id, label, list, value, ph, errors) {
    var e = (errors || []).filter(function (x) { return x.id === id; })[0];
    return '<div class="field' + (e ? ' field-error' : '') + '"><label for="' + id + '">' + esc(label) + '</label>' +
      (e ? '<span class="error-message" id="' + id + '-error"><span class="visually-hidden">Error:</span>' + esc(e.msg) + '</span>' : '') +
      '<select class="input" id="' + id + '"' + (e ? ' aria-describedby="' + id + '-error" aria-invalid="true"' : '') + '><option value="" class="ph">' + ph + '</option>' +
      list.map(function (n) { return '<option' + (value === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>';
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function buttons(back, label) {
    return '<div class="su-actions">' + (back ? '<button class="btn btn-secondary" type="button" id="r-back">Back</button>' : '') +
      '<button class="btn btn-primary" type="submit">' + label + '</button></div>';
  }
  function saveDetails() {
    if (S.type === 'citizen') { S.nin = val('r-nin'); }
    else { S.nationality = val('r-nat'); S.passport = val('r-pass').toUpperCase(); S.first = val('r-first'); S.last = val('r-last'); S.gender = val('r-gender'); }
    S.dob = A.readDate('r-dob');
  }

  // Step 1: who you are
  function details(errors) {
    var cit = S.type === 'citizen', fields;
    if (cit) {
      fields = A.field({ id: 'r-nin', label: 'NIN (National Identification Number)', hint: '11 numbers, on your NIN slip or ID card.', value: S.nin,
          attrs: ' inputmode="numeric" maxlength="14" autocomplete="off"' }, errors) +
        A.dateField({ id: 'r-dob', label: 'Date of birth', value: S.dob }, errors) +
        '<p class="auth-tip">Forgot your NIN? Dial <strong>*346#</strong> from the phone you registered it with.</p>';
    } else {
      fields = select('r-nat', 'Nationality', D.nationalities, S.nationality, 'Choose a country', errors) +
        A.field({ id: 'r-pass', label: 'Passport number', value: S.passport, attrs: ' autocomplete="off" spellcheck="false" style="text-transform:uppercase"' }, errors) +
        A.field({ id: 'r-first', label: 'First name, as on your passport', value: S.first, attrs: ' autocomplete="given-name"' }, errors) +
        A.field({ id: 'r-last', label: 'Last name', value: S.last, attrs: ' autocomplete="family-name"' }, errors) +
        select('r-gender', 'Gender', ['Female', 'Male'], S.gender, 'Choose', errors) +
        A.dateField({ id: 'r-dob', label: 'Date of birth', value: S.dob }, errors);
    }
    root.innerHTML = '<form id="r-form" novalidate>' + A.summary(errors) + head(0, 'Create an account') +
      '<fieldset class="seg"><legend class="visually-hidden">I am a</legend>' + seg('citizen', 'Nigerian citizen') + seg('noncitizen', 'Non-citizen') + '</fieldset>' +
      fields + buttons(false, 'Continue') + '</form>' +
      '<p class="auth-switch">Already have an account? <a href="' + esc(signHref) + '">Sign in</a></p>';
    if (errors) A.focusTop(root);
    [].forEach.call(root.querySelectorAll('input[name="r-type"]'), function (r) {
      r.addEventListener('change', function () { saveDetails(); S.type = r.value; details(); document.getElementById('r-type-' + S.type).focus(); });
    });
    document.getElementById('r-form').addEventListener('submit', function (e) {
      e.preventDefault(); saveDetails();
      var errs = [];
      if (cit) {
        var nin = S.nin.replace(/\D/g, '');
        if (!nin) errs.push({ id: 'r-nin', msg: 'Enter your NIN' });
        else if (nin.length !== 11) errs.push({ id: 'r-nin', msg: 'Your NIN must be 11 numbers' });
      } else {
        if (!S.nationality) errs.push({ id: 'r-nat', msg: 'Choose your nationality' });
        if (!/^[A-Z0-9]{6,12}$/.test(S.passport)) errs.push({ id: 'r-pass', msg: S.passport ? 'Passport number must be 6 to 12 letters and numbers' : 'Enter your passport number' });
        if (!S.first) errs.push({ id: 'r-first', msg: 'Enter your first name' });
        if (!S.last) errs.push({ id: 'r-last', msg: 'Enter your last name' });
        if (!S.gender) errs.push({ id: 'r-gender', msg: 'Choose your gender' });
      }
      var de = A.dateError(S.dob); if (de) errs.push({ id: 'r-dob-day', msg: de });
      if (errs.length) return details(errs);
      contact();
    });
  }

  // Step 2: how we reach you
  function contact(errors) {
    var cit = S.type === 'citizen';
    var found = cit ? '<p class="auth-found">We found you: <strong>Hauwa Yusuf</strong>. Not you? Go back and check your NIN.</p>' : '';
    root.innerHTML = '<form id="r-form" novalidate>' + A.summary(errors) + head(1, 'How can we reach you?') + found +
      A.field({ id: 'r-phone', label: 'Phone number', hint: cit ? 'A Nigerian mobile number, like 0803 123 4567.' : 'With the country code, like +44 7700 900123.',
        value: S.phone, attrs: ' type="tel" autocomplete="tel"' }, errors) +
      A.field({ id: 'r-email', label: 'Email address (optional)', value: S.email, attrs: ' type="email" autocomplete="email" spellcheck="false" autocapitalize="off"' }, errors) +
      '<p class="auth-small">We send your sign-in codes and updates here. By continuing you agree to the <a href="privacy.html#terms">terms of use</a> and the <a href="privacy.html">privacy notice</a>.</p>' +
      buttons(true, 'Send code') + '</form>';
    errors ? A.focusTop(root) : root.querySelector('h1').focus();
    document.getElementById('r-back').addEventListener('click', function () { S.phone = val('r-phone'); S.email = val('r-email'); details(); });
    document.getElementById('r-form').addEventListener('submit', function (e) {
      e.preventDefault(); S.phone = val('r-phone'); S.email = val('r-email');
      var errs = [], p = A.phone(S.phone) || A.phone(S.phone, true);
      if (!S.phone) errs.push({ id: 'r-phone', msg: 'Enter your phone number' });
      else if (!p) errs.push({ id: 'r-phone', msg: cit ? 'Enter a phone number like 0803 123 4567' : 'Enter a phone number with its country code, like +44 7700 900123' });
      if (S.email && !A.email(S.email)) errs.push({ id: 'r-email', msg: 'Enter an email like name@example.com, or leave it empty' });
      if (errs.length) return contact(errs);
      S.key = p; S.code = CS.newCode(); confirm();
    });
  }

  // Step 3: confirm with a code
  function confirm(errors) {
    var shown = /^0\d{10}$/.test(S.key) ? A.prettyPhone(S.key) : S.phone;
    root.innerHTML = '<form id="r-form" novalidate>' + A.summary(errors) + head(2, 'Enter your code') +
      '<p>We sent a 6-number code to <strong>' + esc(shown) + '</strong>. It works for 10 minutes.</p>' +
      '<p class="demo-note">Demo only: your code is <strong>' + S.code + '</strong>.</p>' + A.codeField(errors) +
      '<p class="auth-links"><button class="btn-link" type="button" id="r-resend">Send a new code</button></p>' +
      buttons(true, 'Create account') + '<p class="visually-hidden" role="status" id="r-status"></p></form>';
    errors ? A.focusTop(root) : document.getElementById('otp').focus();
    document.getElementById('r-back').addEventListener('click', function () { contact(); });
    document.getElementById('r-resend').addEventListener('click', function () { S.code = CS.newCode(); confirm(); document.getElementById('r-status').textContent = 'We sent a new code.'; });
    document.getElementById('r-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = val('otp').replace(/\D/g, '');
      if (!v) return confirm([{ id: 'otp', msg: 'Enter the 6-number code' }]);
      if (v !== S.code) return confirm([{ id: 'otp', msg: 'That code doesn’t match. Check the message and try again' }]);
      var nin = S.nin.replace(/\D/g, '');
      var dob = S.dob.year + '-' + ('0' + S.dob.month).slice(-2) + '-' + ('0' + S.dob.day).slice(-2);
      var acc = S.type === 'citizen'
        // demo: the identity check returns a fictitious record for any NIN
        ? { key: S.key, type: 'citizen', name: 'Hauwa Yusuf', idLabel: 'NIN', idMasked: '•••• ••• ' + nin.slice(-4), gender: 'Female' }
        : { key: S.key, type: 'noncitizen', name: S.first + ' ' + S.last, idLabel: 'Passport', idMasked: '•••••' + S.passport.slice(-3), nationality: S.nationality, gender: S.gender };
      acc.dob = dob; acc.contact = shown; acc.phone = shown; if (S.email) acc.email = A.email(S.email);
      CS.signIn(acc);
      location.href = next || 'index.html?welcome=1';
    });
  }
  details();
});
