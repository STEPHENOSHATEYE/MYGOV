/* Create an account on one page: citizens use their NIN, non-citizens use their passport.
   Then a one-time code confirms the phone number or email. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, A = window.AUTH, D = CS.data, esc = CS.esc, root = document.getElementById('register-root');
  var S = { type: 'citizen', nin: '', dob: {}, passport: '', nationality: '', name: '', contact: '', code: '' };
  var next = CS.safeNext();
  var signHref = 'signin.html' + (next ? '?next=' + encodeURIComponent(next) : '');
  if (CS.user()) { location.replace(next || 'index.html'); return; }

  function seg(value, label) {
    return '<label class="seg-opt"><input type="radio" name="r-type" id="r-type-' + value + '" value="' + value + '"' + (S.type === value ? ' checked' : '') + '><span>' + label + '</span></label>';
  }
  function save() {
    var g = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : null; };
    if (g('r-nin') !== null) S.nin = g('r-nin');
    if (g('r-name') !== null) S.name = g('r-name');
    if (g('r-pass') !== null) S.passport = g('r-pass').toUpperCase();
    if (g('r-nat') !== null) S.nationality = g('r-nat');
    if (g('r-contact') !== null) S.contact = g('r-contact');
    if (document.getElementById('r-dob-day')) S.dob = A.readDate('r-dob');
  }

  function form(errors) {
    var cit = S.type === 'citizen', fields;
    if (cit) {
      fields = A.field({ id: 'r-nin', label: 'NIN (National Identification Number)', hint: '11 numbers, on your NIN slip or ID card.', value: S.nin,
          attrs: ' inputmode="numeric" maxlength="14" autocomplete="off"' }, errors) +
        A.dateField({ id: 'r-dob', label: 'Date of birth', value: S.dob }, errors) +
        '<p class="auth-tip">Forgot your NIN? Dial <strong>*346#</strong> from the phone you registered it with.</p>';
    } else {
      var opts = '<option value="">Choose a country</option>' + D.nationalities.map(function (n) { return '<option' + (S.nationality === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
      var nErr = (errors || []).filter(function (e) { return e.id === 'r-nat'; })[0];
      fields = A.field({ id: 'r-name', label: 'Full name, as on your passport', value: S.name, attrs: ' autocomplete="name"' }, errors) +
        A.field({ id: 'r-pass', label: 'Passport number', value: S.passport, attrs: ' autocomplete="off" spellcheck="false" style="text-transform:uppercase"' }, errors) +
        '<div class="field' + (nErr ? ' field-error' : '') + '"><label for="r-nat">Nationality</label>' +
        (nErr ? '<span class="error-message" id="r-nat-error"><span class="visually-hidden">Error:</span>' + esc(nErr.msg) + '</span>' : '') +
        '<select class="input" id="r-nat"' + (nErr ? ' aria-describedby="r-nat-error"' : '') + '>' + opts + '</select></div>';
    }
    root.innerHTML = '<form id="r-form" novalidate>' + A.summary(errors) +
      A.head('user', 'Create an account', 'It’s free and takes about 2 minutes.') +
      '<fieldset class="seg"><legend class="visually-hidden">I am a</legend>' + seg('citizen', 'Nigerian citizen') + seg('noncitizen', 'Non-citizen') + '</fieldset>' +
      fields +
      A.field({ id: 'r-contact', label: 'Phone number or email', hint: cit ? 'We’ll send a code here to confirm it’s you.' : 'An email, or a phone number with its country code, like +44 7700 900123.',
        value: S.contact, attrs: ' autocomplete="username" spellcheck="false" autocapitalize="off"' }, errors) +
      '<p class="auth-small">By continuing you agree to the <a href="privacy.html#terms">terms of use</a> and the <a href="privacy.html">privacy notice</a>.</p>' +
      '<button class="btn btn-primary btn-block" type="submit">Continue</button></form>' +
      '<p class="auth-switch">Already have an account? <a href="' + esc(signHref) + '">Sign in</a></p>';
    if (errors) A.focusTop(root);
    [].forEach.call(root.querySelectorAll('input[name="r-type"]'), function (r) {
      r.addEventListener('change', function () { save(); S.type = r.value; form(); document.getElementById('r-type-' + S.type).focus(); });
    });
    document.getElementById('r-form').addEventListener('submit', function (e) {
      e.preventDefault(); save();
      var errs = [];
      if (cit) {
        var nin = S.nin.replace(/\D/g, '');
        if (!nin) errs.push({ id: 'r-nin', msg: 'Enter your NIN' });
        else if (nin.length !== 11) errs.push({ id: 'r-nin', msg: 'Your NIN must be 11 numbers' });
        var de = A.dateError(S.dob); if (de) errs.push({ id: 'r-dob-day', msg: de });
      } else {
        if (!S.name) errs.push({ id: 'r-name', msg: 'Enter your full name' });
        if (!/^[A-Z0-9]{6,12}$/.test(S.passport)) errs.push({ id: 'r-pass', msg: S.passport ? 'Passport number must be 6 to 12 letters and numbers' : 'Enter your passport number' });
        if (!S.nationality) errs.push({ id: 'r-nat', msg: 'Choose your nationality' });
      }
      var key = A.phone(S.contact) || A.phone(S.contact, true) || A.email(S.contact);
      if (!S.contact) errs.push({ id: 'r-contact', msg: 'Enter a phone number or email' });
      else if (!key) errs.push({ id: 'r-contact', msg: 'Enter a phone number like 0803 123 4567, or an email like name@example.com' });
      if (errs.length) return form(errs);
      S.key = key; S.code = CS.newCode(); codeStep();
    });
  }

  function codeStep(errors) {
    var mail = !!A.email(S.contact);
    root.innerHTML = '<form id="r-code" novalidate>' + A.summary(errors) +
      A.head('lock', mail ? 'Check your email' : 'Check your phone', 'Enter the 6-number code we sent to <strong>' + esc(S.contact) + '</strong>.') +
      '<p class="demo-note">Demo only: your code is <strong>' + S.code + '</strong>.</p>' + A.codeField(errors) +
      '<button class="btn btn-primary btn-block" type="submit">Create account</button>' +
      '<p class="auth-links"><button class="btn-link" type="button" id="r-resend">Send a new code</button>' +
      '<button class="btn-link" type="button" id="r-back">Change your details</button></p>' +
      '<p class="visually-hidden" role="status" id="r-status"></p></form>';
    errors ? A.focusTop(root) : document.getElementById('otp').focus();
    document.getElementById('r-back').addEventListener('click', function () { form(); });
    document.getElementById('r-resend').addEventListener('click', function () { S.code = CS.newCode(); codeStep(); document.getElementById('r-status').textContent = 'We sent a new code.'; });
    document.getElementById('r-code').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('otp').value.replace(/\D/g, '');
      if (!v) return codeStep([{ id: 'otp', msg: 'Enter the 6-number code' }]);
      if (v !== S.code) return codeStep([{ id: 'otp', msg: 'That code doesn’t match. Check the message and try again' }]);
      var nin = S.nin.replace(/\D/g, ''), mail2 = A.email(S.contact);
      var dob = S.dob.year ? S.dob.year + '-' + ('0' + S.dob.month).slice(-2) + '-' + ('0' + S.dob.day).slice(-2) : '';
      var acc = S.type === 'citizen'
        // demo: the identity check returns a fictitious record for any NIN
        ? { key: S.key, type: 'citizen', name: 'Hauwa Yusuf', idLabel: 'NIN', idMasked: '•••• ••• ' + nin.slice(-4), gender: 'Female', dob: dob }
        : { key: S.key, type: 'noncitizen', name: S.name, idLabel: 'Passport', idMasked: '•••••' + S.passport.slice(-3), nationality: S.nationality };
      acc.contact = S.contact;
      if (mail2) acc.email = mail2; else acc.phone = S.contact;
      CS.signIn(acc);
      location.href = next || 'index.html?welcome=1';
    });
  }
  form();
});
