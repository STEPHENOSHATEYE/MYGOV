/* Create an account: citizens use their NIN, foreign residents and visitors use their passport.
   One question per page, with a check-your-answers page before the code. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, A = window.AUTH, D = CS.data, esc = CS.esc, root = document.getElementById('register-root');
  var S = { type: '', nin: '', dob: {}, passport: '', nationality: '', name: '', contact: '', code: '' };
  var next = CS.safeNext();
  var TOTAL = 4;

  function top(n, back) {
    return '<div class="apply-top">' + (back ? '<button class="back-link btn-link" type="button" id="r-back">Back</button>' : '<a class="back-link" href="signin.html">Back to sign in</a>') +
      '</div><p class="hint" style="margin:0 0 6px">Create an account · Step ' + n + ' of ' + TOTAL + '</p>' +
      '<div class="progress-bar" aria-hidden="true" style="margin-bottom:24px"><span style="width:' + Math.round(n / TOTAL * 100) + '%"></span></div>';
  }
  function wire(onSubmit, onBack) {
    root.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); onSubmit(); });
    var b = document.getElementById('r-back'); if (b) b.addEventListener('click', onBack);
  }
  function radio(name, value, label, small, checked) {
    return '<label class="radio"><input type="radio" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + (value === 'citizen' ? ' id="r-type"' : '') + '><span>' + label +
      (small ? '<small>' + small + '</small>' : '') + '</span></label>';
  }

  function whoStep(errors) {
    var err = errors && errors[0];
    root.innerHTML = top(1) + '<form novalidate>' + A.summary(errors) +
      '<div class="field' + (err ? ' field-error' : '') + '"><fieldset><legend><h1 class="q-title">Who is this account for?</h1></legend>' +
      (err ? '<span class="error-message"><span class="visually-hidden">Error:</span>' + esc(err.msg) + '</span>' : '') +
      '<div class="radios">' + radio('type', 'citizen', 'A Nigerian citizen', 'You’ll use your National Identification Number (NIN)', S.type === 'citizen') +
      radio('type', 'resident', 'A foreign resident', 'You live in Nigeria with a residence permit. You’ll use your passport', S.type === 'resident') +
      radio('type', 'visitor', 'A visitor', 'You’re in Nigeria for a short time. You’ll use your passport', S.type === 'visitor') + '</div></fieldset></div>' +
      '<button class="btn btn-primary" type="submit">Continue</button></form>';
    if (errors) A.focusTop(root);
    wire(function () {
      var c = root.querySelector('input[name="type"]:checked');
      if (!c) return whoStep([{ id: 'r-type', msg: 'Choose who the account is for' }]);
      S.type = c.value; idStep();
    });
  }

  function idStep(errors) {
    var html;
    if (S.type === 'citizen') {
      html = '<h1 class="q-title">Enter your NIN</h1><p>We check it with the national identity database, so we don’t need to see your documents.</p>' +
        A.field({ id: 'r-nin', label: 'National Identification Number (NIN)', hint: '11 numbers. It’s on your NIN slip or ID card. You can also dial *346# to get it.', value: S.nin,
          cls: 'input-w-20', attrs: ' inputmode="numeric" maxlength="14" autocomplete="off"' }, errors) +
        A.dateField({ id: 'r-dob', label: 'Date of birth', value: S.dob }, errors);
    } else {
      var opts = '<option value="">Choose a country</option>' + D.nationalities.map(function (n) { return '<option' + (S.nationality === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
      var nErr = (errors || []).filter(function (e) { return e.id === 'r-nat'; })[0];
      html = '<h1 class="q-title">Enter your passport details</h1>' +
        A.field({ id: 'r-name', label: 'Full name', hint: 'As it is on your passport.', value: S.name, attrs: ' autocomplete="name"' }, errors) +
        A.field({ id: 'r-pass', label: 'Passport number', value: S.passport, cls: 'input-w-20', attrs: ' autocomplete="off" spellcheck="false" style="text-transform:uppercase"' }, errors) +
        '<div class="field' + (nErr ? ' field-error' : '') + '"><label for="r-nat">Nationality</label>' +
        (nErr ? '<span class="error-message" id="r-nat-error"><span class="visually-hidden">Error:</span>' + esc(nErr.msg) + '</span>' : '') +
        '<select class="input" id="r-nat"' + (nErr ? ' aria-describedby="r-nat-error"' : '') + '>' + opts + '</select></div>' +
        A.dateField({ id: 'r-dob', label: 'Date of birth', value: S.dob }, errors);
    }
    root.innerHTML = top(2, true) + '<form novalidate>' + A.summary(errors) + html + '<button class="btn btn-primary" type="submit">Continue</button></form>';
    if (errors) A.focusTop(root);
    wire(function () {
      var errs = [];
      S.dob = A.readDate('r-dob');
      if (S.type === 'citizen') {
        S.nin = document.getElementById('r-nin').value.replace(/\D/g, '');
        if (!S.nin) errs.push({ id: 'r-nin', msg: 'Enter your NIN' });
        else if (S.nin.length !== 11) errs.push({ id: 'r-nin', msg: 'Your NIN must be 11 numbers' });
      } else {
        S.name = document.getElementById('r-name').value.trim();
        S.passport = document.getElementById('r-pass').value.trim().toUpperCase();
        S.nationality = document.getElementById('r-nat').value;
        if (!S.name) errs.push({ id: 'r-name', msg: 'Enter your full name' });
        if (!/^[A-Z0-9]{6,12}$/.test(S.passport)) errs.push({ id: 'r-pass', msg: S.passport ? 'Passport number must be 6 to 12 letters and numbers' : 'Enter your passport number' });
        if (!S.nationality) errs.push({ id: 'r-nat', msg: 'Choose your nationality' });
      }
      var de = A.dateError(S.dob); if (de) errs.push({ id: 'r-dob-day', msg: de });
      if (errs.length) return idStep(errs);
      if (S.type === 'citizen') S.name = 'Hauwa Yusuf'; // demo: the identity check returns a fictitious record
      contactStep();
    }, whoStep);
  }

  function contactStep(errors) {
    var match = S.type === 'citizen' ? '<div class="callout callout-info"><p><strong>We found you: ' + esc(S.name) + '.</strong> If this isn’t you, go back and check your NIN.</p></div>' : '';
    root.innerHTML = top(3, true) + '<form novalidate>' + A.summary(errors) + match +
      '<h1 class="q-title">How should we contact you?</h1><p>We send your sign-in codes and updates on your applications here.</p>' +
      A.field({ id: 'r-contact', label: 'Phone number or email', hint: S.type === 'citizen' ? 'A Nigerian mobile number, like 0803 123 4567, or an email.' : 'An email, or a phone number with its country code, like +44 7700 900123.',
        value: S.contact, attrs: ' autocomplete="username" spellcheck="false" autocapitalize="off"' }, errors) +
      '<p class="hint">By continuing you agree to the <a href="privacy.html#terms">terms of use</a> and how we use your data in the <a href="privacy.html">privacy notice</a>.</p>' +
      '<button class="btn btn-primary" type="submit">Send code</button></form>';
    if (errors) A.focusTop(root);
    wire(function () {
      var v = document.getElementById('r-contact').value.trim();
      S.contact = v;
      var key = A.phone(v) || A.phone(v, true) || A.email(v);
      if (!v) return contactStep([{ id: 'r-contact', msg: 'Enter a phone number or email' }]);
      if (!key) return contactStep([{ id: 'r-contact', msg: 'Enter a phone number like 0803 123 4567, or an email like name@example.com' }]);
      S.key = key; S.code = CS.newCode(); codeStep();
    }, function () { idStep(); });
  }

  function codeStep(errors) {
    root.innerHTML = top(4, true) + '<form novalidate>' + A.summary(errors) +
      '<h1 class="q-title">Enter your code</h1><p>We sent a 6-number code to <strong>' + esc(S.contact) + '</strong>.</p>' +
      '<p class="demo-note">Demo only: your code is <strong>' + S.code + '</strong>.</p>' + A.codeField(errors) +
      '<button class="btn btn-primary" type="submit">Create account</button></form>';
    errors ? A.focusTop(root) : document.getElementById('otp').focus();
    wire(function () {
      var v = document.getElementById('otp').value.replace(/\D/g, '');
      if (!v) return codeStep([{ id: 'otp', msg: 'Enter the 6-number code' }]);
      if (v !== S.code) return codeStep([{ id: 'otp', msg: 'That code doesn’t match. Check the message and try again' }]);
      var acc = S.type === 'citizen'
        ? { key: S.key, type: 'citizen', name: S.name, idLabel: 'NIN', idMasked: '•••• ••• ' + S.nin.slice(-4), contact: S.contact }
        : { key: S.key, type: S.type, name: S.name, idLabel: 'Passport', idMasked: '•••••' + S.passport.slice(-3), contact: S.contact };
      CS.signIn(acc); done(acc);
    }, function () { contactStep(); });
  }

  function done(acc) {
    root.innerHTML = '<div class="panel-success" tabindex="-1" id="r-done"><h1>Your account is ready</h1><p>Welcome, ' + esc(acc.name.split(' ')[0]) + '. Next time, sign in with ' + esc(acc.contact) + ' and a code.</p></div>' +
      '<p class="btn-row"><a class="btn btn-primary" href="' + esc(next || 'index.html') + '">' + (next ? 'Continue your application' : 'Go to your account') + '</a></p>';
    document.getElementById('r-done').focus();
  }
  whoStep();
});
