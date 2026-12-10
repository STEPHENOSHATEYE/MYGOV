/* Sign in with a phone number or email and a one-time code. There is no password. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, A = window.AUTH, D = CS.data, esc = CS.esc, root = document.getElementById('signin-root');
  var who = '', code = '', next = CS.safeNext();
  var regHref = 'register.html' + (next ? '?next=' + encodeURIComponent(next) : '');

  if (CS.user()) { location.replace(next || 'index.html'); return; }

  function keyOf(v) { return A.phone(v) || A.email(v) || ''; }
  function step1(errors, value) {
    root.innerHTML = '<form id="si-form" novalidate>' + A.summary(errors) +
      A.head('login', 'Sign in', 'Use the phone number or email on your account. We’ll send you a code.') +
      A.field({ id: 'si-who', label: 'Phone number or email', value: value,
        attrs: ' autocomplete="username" spellcheck="false" autocapitalize="off"' }, errors) +
      '<button class="btn btn-primary btn-block" type="submit">Continue</button>' +
      '<p class="demo-note">Demo: use 0803 000 0021 to sign in as Hauwa Yusuf.</p></form>' +
      '<div class="auth-or"><span>New to MYGOV • NG?</span></div>' +
      '<a class="btn btn-secondary btn-block" href="' + esc(regHref) + '" id="side-register">Create an account</a>';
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
      A.head('lock', 'Enter your code', 'We sent a 6-number code to <strong>' + esc(shown) + '</strong>.') +
      '<p class="demo-note">Demo only: your code is <strong>' + code + '</strong>.</p>' + A.codeField(errors) +
      '<button class="btn btn-primary btn-block" type="submit">Sign in</button>' +
      '<p class="auth-links"><button class="btn-link" type="button" id="si-resend">Send a new code</button>' +
      '<button class="btn-link" type="button" id="si-back">Change number or email</button></p>' +
      '<p class="visually-hidden" role="status" id="si-status"></p></form>';
    errors ? A.focusTop(root) : document.getElementById('otp').focus();
    document.getElementById('si-back').addEventListener('click', function () { step1(null, shown); });
    document.getElementById('si-resend').addEventListener('click', function () { code = CS.newCode(); step2(); document.getElementById('si-status').textContent = 'We sent a new code.'; });
    document.getElementById('si-code').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('otp').value.replace(/\D/g, '');
      if (!v) return step2([{ id: 'otp', msg: 'Enter the 6-number code' }]);
      if (v !== code) return step2([{ id: 'otp', msg: 'That code doesn’t match. Check the message and try again' }]);
      var acc = CS.findAccount(who);
      if (!acc) {
        acc = JSON.parse(JSON.stringify(D.demoAccount));
        acc.key = who; acc.contact = /^0\d{10}$/.test(who) ? A.prettyPhone(who) : who;
        if (A.email(who)) acc.email = who; else acc.phone = acc.contact;
      }
      CS.signIn(acc);
      location.href = next || 'index.html?welcome=1';
    });
  }
  step1();
});
