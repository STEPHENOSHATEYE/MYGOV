/* Sign in with a phone number or email and a one-time code. There is no password. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, A = window.AUTH, D = CS.data, esc = CS.esc, root = document.getElementById('signin-root');
  var who = '', code = '', next = CS.safeNext();

  if (CS.user()) { location.replace(next || 'index.html'); return; }

  function keyOf(v) { return A.phone(v) || A.email(v) || ''; }
  function step1(errors, value) {
    root.innerHTML = '<form id="si-form" novalidate>' + A.summary(errors) +
      '<h1>Sign in</h1><p>We’ll send you a 6-number code. There’s no password to remember.</p>' +
      A.field({ id: 'si-who', label: 'Phone number or email', hint: 'Use the one you created your account with.', value: value,
        attrs: ' autocomplete="username" spellcheck="false" autocapitalize="off"' }, errors) +
      '<button class="btn btn-primary" type="submit">Send code</button>' +
      '<p class="demo-note" style="margin-top:20px">Demo: use 0803 000 0021 to sign in as Hauwa Yusuf, a sample citizen with 4 applications.</p></form>';
    if (errors) A.focusTop(root);
    document.getElementById('si-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('si-who').value.trim();
      if (!v) return step1([{ id: 'si-who', msg: 'Enter your phone number or email' }], v);
      if (!keyOf(v)) return step1([{ id: 'si-who', msg: 'Enter a phone number like 0803 123 4567, or an email like name@example.com' }], v);
      who = keyOf(v); code = CS.newCode(); step2();
    });
  }
  function step2(errors) {
    var shown = /^0\d{10}$/.test(who) ? A.prettyPhone(who) : who;
    root.innerHTML = '<form id="si-code" novalidate>' + A.summary(errors) +
      '<h1>Enter your code</h1><p>We sent a 6-number code to <strong>' + esc(shown) + '</strong>. It works for 10 minutes.</p>' +
      '<p class="demo-note">Demo only: your code is <strong>' + code + '</strong>.</p>' + A.codeField(errors) +
      '<div class="btn-row"><button class="btn btn-primary" type="submit">Sign in</button>' +
      '<button class="btn-link" type="button" id="si-back">Use a different number or email</button></div></form>';
    errors ? A.focusTop(root) : document.getElementById('otp').focus();
    document.getElementById('si-back').addEventListener('click', function () { step1(null, shown); });
    document.getElementById('si-code').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('otp').value.replace(/\D/g, '');
      if (!v) return step2([{ id: 'otp', msg: 'Enter the 6-number code' }]);
      if (v !== code) return step2([{ id: 'otp', msg: 'That code doesn’t match. Check the message and try again' }]);
      var acc = CS.findAccount(who);
      if (!acc) {
        acc = JSON.parse(JSON.stringify(D.demoAccount));
        acc.key = who; acc.contact = /^0\d{10}$/.test(who) ? A.prettyPhone(who) : who;
      }
      CS.signIn(acc);
      location.href = next || 'index.html?welcome=1';
    });
  }
  step1();
});
