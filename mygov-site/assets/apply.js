/* Application journey: check before you start, phone code, one question per page,
   check your answers, pay, confirmation. Autosaves to this device. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data, esc = CS.esc;
  var root = document.getElementById('apply-root');
  var svc = CS.service(CS.params.get('service') || 'birth-certificate');
  if (!svc) { root.innerHTML = '<h1>Service not found</h1><p><a href="services.html">See all services</a></p>'; return; }
  var FORM = D.forms[svc.id] || D.genericForm;
  var KEY = 'cs.draft.' + svc.id;
  var S = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { return fresh(); }
  }
  function fresh() { return { answers: {}, checks: {}, phone: '', verified: false, code: '', ref: '', paid: false, submitted: false }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  /* ---------- helpers ---------- */
  function visibleQuestions() {
    return FORM.filter(function (q) { return !q.showIf || S.answers[q.showIf[0]] === q.showIf[1]; });
  }
  function qTitle(q) {
    if (q.titleIf) {
      for (var k in q.titleIf) { var t = q.titleIf[k][S.answers[k]]; if (t) return t; }
    }
    return q.title;
  }
  function fee() {
    if (svc.id === 'birth-certificate' && S.answers.childDob && S.answers.delivery !== 'collect') {
      var d = S.answers.childDob, born = new Date(d.y, d.m - 1, d.d), age = (Date.now() - born) / 864e5;
      if (age >= 0 && age < 365) return 0;
    }
    return svc.fee;
  }
  function sequence() {
    var seq = [];
    (svc.check || []).forEach(function (_, i) { seq.push('check-' + i); });
    if (svc.check) seq.push('ready');
    seq.push('phone', 'code');
    visibleQuestions().forEach(function (q) { seq.push('q-' + q.id); });
    seq.push('review');
    if (fee() > 0) seq.push('pay');
    seq.push('done');
    return seq;
  }
  function formSteps() { return sequence().filter(function (s) { return s === 'phone' || s === 'code' || s.indexOf('q-') === 0 || s === 'review' || s === 'pay'; }); }
  function go(screen, opts) {
    if (location.hash.slice(1) === screen) render();
    else if (opts && opts.replace) { history.replaceState(null, '', '#' + screen); render(); }
    else location.hash = screen;
  }
  function prevOf(screen) {
    var seq = sequence(), i = seq.indexOf(screen);
    if (screen.indexOf('check-') === 0 && i === 0) return null;
    if (screen === 'phone' && !svc.check) return null;
    return i > 0 ? seq[i - 1] : null;
  }
  function nextOf(screen) { var seq = sequence(); return seq[seq.indexOf(screen) + 1]; }

  function top(screen) {
    var prev = prevOf(screen), steps = formSteps(), n = steps.indexOf(screen);
    var back = prev ? '<a class="back-link" href="#' + prev + '">Back</a>' : '<a class="back-link" href="service-' + svc.id + '.html">Back to ' + esc(svc.short.toLowerCase()) + '</a>';
    var saved = S.verified ? '<span class="saved-note">Saved on this device' + (S.ref ? ' · ' + esc(S.ref) : '') + '</span>' : '';
    return '<div class="apply-top">' + back + saved + '</div><p class="apply-svc">' + esc(svc.name) + '</p>';
  }
  function errorSummary(errs) {
    if (errs.length < 2) return ''; // one error: the message at the field is enough, and focus goes to the field
    return '<div class="error-summary" role="alert" tabindex="-1" aria-labelledby="es-title"><h2 id="es-title">There is a problem</h2><ul>' +
      errs.map(function (e) { return '<li><a href="#' + e.id + '">' + esc(e.msg) + '</a></li>'; }).join('') + '</ul></div>';
  }
  function paint(html, title, errs) {
    root.innerHTML = html;
    document.title = (errs && errs.length ? 'Error: ' : '') + title + ' | ' + svc.short + ' | MyGov NG';
    var es = root.querySelector('.error-summary');
    var one = !es && errs && errs.length === 1 ? document.getElementById(errs[0].id) : null;
    if (one && !/^(INPUT|SELECT|TEXTAREA)$/.test(one.tagName)) one = one.querySelector('input, select, textarea') || one;
    var h = es || one || root.querySelector('h1');
    if (h) { if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
    window.scrollTo(0, 0);
    root.querySelectorAll('.error-summary a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); var el = document.getElementById(a.getAttribute('href').slice(1)); if (el) el.focus();
      });
    });
  }
  function fieldWrap(id, err, inner) {
    return '<div class="field' + (err ? ' field-error' : '') + '" id="wrap-' + id + '">' + inner + '</div>';
  }
  function errMsg(err, id) { return err ? '<span class="error-message" id="' + id + '-error"><span class="visually-hidden">Error:</span>' + esc(err) + '</span>' : ''; }

  /* ---------- screens ---------- */
  function renderCheck(i, errs) {
    var c = svc.check[i], name = 'chk' + i, val = S.checks[i] || '', err = errs && errs[0] ? errs[0].msg : '';
    var opts = [['yes', 'Yes'], ['no', 'No']];
    if (c.unsure) opts.push(['unsure', 'I’m not sure']);
    var radios = opts.map(function (o, k) {
      return '<label class="radio"><input type="radio" name="' + name + '" value="' + o[0] + '" id="' + name + (k ? '-' + k : '') + '"' + (val === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
    }).join('');
    var html = top('check-' + i) + errorSummary(errs || []) +
      '<form novalidate>' +
      fieldWrap(name, err, '<fieldset' + (err ? ' aria-describedby="' + name + '-error"' : '') + '><legend><h1 class="q-title">' + esc(c.q) + '</h1></legend>' + errMsg(err, name) +
        '<div class="radios">' + radios + '</div></fieldset>') +
      '<button class="btn btn-primary" type="submit">Continue</button></form>' +
      (c.help ? '<div class="card apply-help"><h2>' + esc(c.help[0]) + '</h2><p>' + esc(c.help[1]) + '</p></div>' : '');
    paint(html, c.q, errs);
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = (root.querySelector('input[name="' + name + '"]:checked') || {}).value;
      if (!v) return renderCheck(i, [{ id: name, msg: 'Select yes or no' + (c.unsure ? ', or I’m not sure' : '') }]);
      S.checks[i] = v; save();
      if (v !== c.ok && !c.unsure) return renderStop(i);
      go(nextOf('check-' + i));
    });
  }
  function renderStop(i) {
    var c = svc.check[i];
    var html = top('check-' + i) + '<h1>You can’t apply for this service online yet</h1>' +
      '<div class="callout"><p>' + c.no + '</p></div>' +
      '<h2 style="margin-top:32px">What you can do</h2><ul class="service-list">' +
      '<li><a class="service-row" href="#" data-open-chat><span class="body"><strong>Ask the assistant</strong><span class="meta">Tell it your situation and it will point you to the right service</span></span><span class="chevron" aria-hidden="true"></span></a></li>' +
      '<li><a class="service-row" href="#check-' + i + '"><span class="body"><strong>Change my answer</strong><span class="meta">If you chose the wrong option</span></span><span class="chevron" aria-hidden="true"></span></a></li>' +
      '<li><a class="service-row" href="tel:08000000000"><span class="body"><strong>Talk to someone: ' + esc(D.helpline) + '</strong><span class="meta">Free. Staff can tell you what to do next.</span></span><span class="chevron" aria-hidden="true"></span></a></li></ul>';
    paint(html, 'You can’t apply online yet');
  }
  function renderReady() {
    var notes = [];
    (svc.check || []).forEach(function (c, i) { if (S.checks[i] && S.checks[i] !== c.ok) notes.push(c.no); });
    var docs = svc.documents.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('');
    var html = top('ready') + '<h1>You can apply</h1>' +
      (notes.length ? '<div class="callout" style="margin-bottom:24px"><p>' + notes.join('</p><p>') + '</p></div>' : '') +
      '<dl class="facts" style="margin-bottom:24px"><div><dt>Fee</dt><dd>' + CS.esc(svc.feeText) + '</dd></div><div><dt>Takes</dt><dd>' + CS.esc(svc.timeText) + '</dd></div>' +
      '<div><dt>Time to apply</dt><dd>' + svc.minutes + ' minutes</dd></div><div><dt>Saved as you go</dt><dd>Yes</dd></div></dl>' +
      '<h2>Have these ready</h2><ul class="checklist">' + docs + '</ul>' +
      '<p>We’ll text a one-time code to your phone to save your application. You don’t need a password.</p>' +
      '<a class="btn btn-primary btn-start" href="#phone">Continue</a>';
    paint(html, 'You can apply');
  }
  /* Carry on from another device: we text a link to the phone used. Calling is the fallback. */
  var resumeOpen = false;
  function resumeForm(errs, vals) {
    errs = errs || {}; vals = vals || {};
    return '<p>Enter your reference number and the phone you used. We’ll text you a link to carry on where you stopped.</p>' +
      '<form class="resume-form" novalidate>' +
      fieldWrap('r-ref', errs.ref, '<label class="label" for="r-ref">Reference number</label><span class="hint" id="r-ref-hint">For example, BC-2026-0048</span>' + errMsg(errs.ref, 'r-ref') +
        '<input class="input" id="r-ref" autocomplete="off" spellcheck="false" value="' + esc(vals.ref || '') + '" aria-describedby="r-ref-hint' + (errs.ref ? ' r-ref-error' : '') + '">') +
      fieldWrap('r-phone', errs.phone, '<label class="label" for="r-phone">Mobile number</label>' + errMsg(errs.phone, 'r-phone') +
        '<div class="prefix-input"><span class="prefix">+234</span><input class="input" id="r-phone" type="tel" inputmode="tel" autocomplete="tel-national" value="' + esc(vals.phone || '') + '"' + (errs.phone ? ' aria-describedby="r-phone-error"' : '') + '></div>') +
      '<button class="btn btn-secondary" type="submit">Text me a link</button></form>' +
      '<p class="hint" style="margin-top:16px">Can’t do it online? Call free on <a href="tel:08000000000">' + esc(D.helpline) + '</a>.</p>';
  }
  function bindResume() {
    var d = document.getElementById('resume'); if (!d) return;
    d.addEventListener('toggle', function () { resumeOpen = d.open; });
    var body = document.getElementById('resume-body');
    body.addEventListener('submit', function (e) {
      e.preventDefault();
      var ref = document.getElementById('r-ref').value.trim().toUpperCase().replace(/\s+/g, '');
      var ph = document.getElementById('r-phone').value.replace(/[\s-]/g, '').replace(/^\+?234/, '0');
      var errs = {};
      if (!ref) errs.ref = 'Enter your reference number';
      else if (!/^[A-Z]{2}-?\d{4}-?\d{4}$/.test(ref)) errs.ref = 'Enter a reference number like BC-2026-0048';
      if (!ph) errs.phone = 'Enter the mobile number you used';
      else if (!/^0[789][01]\d{8}$/.test(ph)) errs.phone = 'Enter a mobile number like 0803 123 4567';
      if (errs.ref || errs.phone) {
        body.innerHTML = resumeForm(errs, { ref: document.getElementById('r-ref').value, phone: document.getElementById('r-phone').value });
        document.getElementById(errs.ref ? 'r-ref' : 'r-phone').focus(); return;
      }
      body.innerHTML = '<div class="callout" role="status" tabindex="-1"><p><strong>Check your phone</strong></p><p>If ' + esc(ref) + ' matches that number, we’ve texted a link to ' + esc(ph.slice(0, 4)) + ' ••• ' + esc(ph.slice(-4)) + '. Open it on this device to carry on. The link works for 24 hours.</p></div>' +
        '<p class="hint" style="margin-top:16px">No text after 5 minutes? Call free on <a href="tel:08000000000">' + esc(D.helpline) + '</a>.</p>';
      body.querySelector('.callout').focus();
    });
  }
  function renderPhone(errs) {
    var err = errs && errs[0] ? errs[0].msg : '';
    var html = top('phone') + errorSummary(errs || []) + '<form novalidate>' +
      fieldWrap('phone', err, '<h1><label class="q-title" for="phone">What is your mobile number?</label></h1>' +
        '<span class="hint" id="phone-hint">We’ll text you a code to save your application, then your reference number and updates. Use any phone you can get messages on, even a family member’s.</span>' +
        errMsg(err, 'phone') + '<div class="prefix-input"><span class="prefix">+234</span><input class="input" id="phone" type="tel" inputmode="tel" autocomplete="tel-national" value="' + esc(S.phone) + '" aria-describedby="phone-hint' + (err ? ' phone-error' : '') + '"></div>') +
      '<button class="btn btn-primary" type="submit">Send code</button></form>' +
      '<details class="faq" id="resume" style="margin-top:32px"' + (resumeOpen ? ' open' : '') + '><summary>Already started an application?</summary><div class="answer" id="resume-body">' + resumeForm() + '</div></details>';
    paint(html, 'What is your mobile number?', errs);
    bindResume();
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var raw = document.getElementById('phone').value.replace(/[\s-]/g, '').replace(/^\+?234/, '0');
      if (!raw) return renderPhone([{ id: 'phone', msg: 'Enter your mobile number' }]);
      if (!/^0[789][01]\d{8}$/.test(raw)) return renderPhone([{ id: 'phone', msg: 'Enter a mobile number like 0803 123 4567' }]);
      S.phone = raw.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3'); S.code = CS.newCode(); S.verified = false; save();
      go('code');
    });
  }
  function renderCode(errs, resent) {
    if (!S.phone) return go('phone', { replace: true });
    if (!S.code) { S.code = CS.newCode(); save(); }
    var err = errs && errs[0] ? errs[0].msg : '';
    var html = top('code') + errorSummary(errs || []) +
      (resent ? '<div class="callout callout-info" role="status" style="margin-bottom:16px"><p>We’ve sent a new code.</p></div>' : '') +
      '<form novalidate>' +
      fieldWrap('code', err, '<h1><label class="q-title" for="code">Enter the code we sent to ' + esc(S.phone) + '</label></h1>' +
        '<span class="hint" id="code-hint">The code has 6 numbers. It can take a minute to arrive.</span>' +
        '<p class="demo-note">Demo only: in a real service this comes by text message. Your code is <strong>' + S.code + '</strong>.</p>' +
        errMsg(err, 'code') + '<input class="input code-input" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="code-hint' + (err ? ' code-error' : '') + '">') +
      '<button class="btn btn-primary" type="submit">Continue</button></form>' +
      '<p style="margin-top:24px"><button class="btn-link" type="button" id="resend">Send a new code</button> or <a href="#phone">change the number</a></p>';
    paint(html, 'Enter the code', errs);
    document.getElementById('resend').addEventListener('click', function () { S.code = CS.newCode(); save(); renderCode([], true); });
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('code').value.replace(/\D/g, '');
      if (!v) return renderCode([{ id: 'code', msg: 'Enter the 6-number code' }]);
      if (v !== S.code) return renderCode([{ id: 'code', msg: 'That code doesn’t match. Check the message and try again, or send a new code' }]);
      S.verified = true;
      if (!S.ref) S.ref = newRef();
      save();
      go(nextOf('code'));
    });
  }
  function newRef() {
    var ref, y = new Date().getFullYear();
    do { ref = svc.prefix + '-' + y + '-' + String(Math.floor(1000 + Math.random() * 9000)); } while (CS.findApp(ref));
    return ref;
  }

  function renderQuestion(q, errs, fromReview, draft) {
    var a = draft !== undefined ? draft : S.answers[q.id], err = {}, title = qTitle(q);
    (errs || []).forEach(function (e) { err[e.key || 'main'] = e.msg; });
    var main = err.main || '', inner = '', hint = q.hint ? '<span class="hint" id="' + q.id + '-hint">' + esc(q.hint) + '</span>' : '';
    var desc = (q.hint ? q.id + '-hint' : '') + (main ? ' ' + q.id + '-error' : '');
    if (q.type === 'text') {
      var w = q.width === 'full' ? '' : ' input-w-20';
      inner = '<h1><label class="q-title" for="' + q.id + '">' + esc(title) + '</label></h1>' + hint + errMsg(main, q.id) +
        '<input class="input' + w + '" id="' + q.id + '" value="' + esc(a || '') + '" autocomplete="off"' + (desc ? ' aria-describedby="' + desc + '"' : '') + '>';
    } else if (q.type === 'textarea') {
      inner = '<h1><label class="q-title" for="' + q.id + '">' + esc(title) + '</label></h1>' + hint + errMsg(main, q.id) +
        '<textarea class="input" id="' + q.id + '" maxlength="1000"' + (desc ? ' aria-describedby="' + desc + '"' : '') + '>' + esc(a || '') + '</textarea>';
    } else if (q.type === 'select') {
      inner = '<h1><label class="q-title" for="' + q.id + '">' + esc(title) + '</label></h1>' + hint + errMsg(main, q.id) +
        '<select class="input" id="' + q.id + '"' + (desc ? ' aria-describedby="' + desc + '"' : '') + '><option value="" class="ph">Choose one</option>' +
        q.options.map(function (o) { return '<option' + (a === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    } else if (q.type === 'radio') {
      inner = '<fieldset' + (desc ? ' aria-describedby="' + desc + '"' : '') + '><legend><h1 class="q-title">' + esc(title) + '</h1></legend>' + hint + errMsg(main, q.id) + '<div class="radios">' +
        q.options.map(function (o, k) {
          return '<label class="radio"><input type="radio" name="' + q.id + '" id="' + q.id + (k ? '-' + k : '') + '" value="' + o.value + '"' + (a === o.value ? ' checked' : '') + '><span>' + esc(o.label) +
            (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</span></label>';
        }).join('') + '</div></fieldset>';
    } else if (q.type === 'name') {
      a = a || {};
      inner = '<fieldset' + (desc ? ' aria-describedby="' + desc + '"' : '') + '><legend><h1 class="q-title">' + esc(title) + '</h1></legend>' + hint + errMsg(main, q.id) +
        part('first', 'First name', a.first, err.first) + part('middle', 'Middle name (optional)', a.middle) + part('last', 'Last name', a.last, err.last) + '</fieldset>';
    } else if (q.type === 'date') {
      a = a || {};
      inner = '<fieldset' + (desc ? ' aria-describedby="' + desc + '"' : '') + ' role="group"><legend><h1 class="q-title">' + esc(title) + '</h1></legend>' + hint + errMsg(main, q.id) +
        CS.dateInput({ ids: { d: q.id + '-d', m: q.id + '-m', y: q.id + '-y' }, value: a, past: q.past, invalid: !!main }) + '</fieldset>';
    } else if (q.type === 'upload') {
      a = a || {};
      inner = '<fieldset' + (desc ? ' aria-describedby="' + desc + '"' : '') + '><legend><h1 class="q-title">' + esc(title) + '</h1></legend>' + hint + errMsg(main, q.id) + '<div class="radios">' +
        '<label class="radio"><input type="radio" name="' + q.id + '" id="' + q.id + '" value="now"' + (a.mode === 'now' ? ' checked' : '') + '><span>Upload it now</span></label>' +
        '<div class="upload" id="' + q.id + '-box"' + (a.mode === 'now' ? '' : ' hidden') + '><label class="label" for="' + q.id + '-file">Choose a photo or PDF</label>' +
        '<span class="hint">JPG, PNG or PDF, up to 5 MB.' + (a.file ? ' Uploaded: ' + esc(a.file) : '') + '</span>' + errMsg(err.file, q.id + '-file') +
        '<input id="' + q.id + '-file" type="file" accept="image/jpeg,image/png,application/pdf"></div>' +
        '<label class="radio"><input type="radio" name="' + q.id + '" id="' + q.id + '-1" value="later"' + (a.mode === 'later' ? ' checked' : '') + '><span>I’ll upload it within 7 days<small>We’ll remind you by text message. Your application waits until then.</small></span></label>' +
        '</div></fieldset>';
    }
    function part(k, label, v, e) {
      return '<div class="field' + (e ? ' field-error' : '') + '" style="margin-bottom:16px"><label for="' + q.id + '-' + k + '">' + label + '</label>' + errMsg(e, q.id + '-' + k) +
        '<input class="input" id="' + q.id + '-' + k + '" value="' + esc(v || '') + '" autocomplete="' + (q.id === 'fullName' ? { first: 'given-name', middle: 'additional-name', last: 'family-name' }[k] : 'off') + '" spellcheck="false"></div>';
    }
    function dpart(k, label, v, cls) {
      return '<div><label for="' + q.id + '-' + k + '">' + label + '</label><input class="input ' + cls + '" id="' + q.id + '-' + k + '" inputmode="numeric" maxlength="' + (k === 'y' ? 4 : 2) + '" value="' + esc(v || '') + '"></div>';
    }
    var screen = 'q-' + q.id;
    var html = top(screen) + errorSummary((errs || []).map(function (e) { return { id: e.target, msg: e.msg }; })) +
      '<form novalidate>' + fieldWrap(q.id, main || err.first || err.last || err.file, inner) +
      '<div class="btn-row"><button class="btn btn-primary" type="submit">' + (fromReview ? 'Save and go back to check answers' : 'Continue') + '</button></div></form>';
    paint(html, title, errs);
    if (q.type === 'upload') {
      root.querySelectorAll('input[name="' + q.id + '"]').forEach(function (r) {
        r.addEventListener('change', function () { document.getElementById(q.id + '-box').hidden = r.value !== 'now' || !r.checked; });
      });
    }
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var res = collect(q);
      if (res.errs.length) return renderQuestion(q, res.errs, fromReview, res.value);
      S.answers[q.id] = res.value; save();
      // Clear answers to branches that no longer apply.
      FORM.forEach(function (o) { if (o.showIf && o.showIf[0] === q.id && o.showIf[1] !== res.value) delete S.answers[o.id]; });
      save();
      if (fromReview) {
        var nxt = visibleQuestions().filter(function (o) { return !(o.id in S.answers) && !o.optional; })[0];
        return go(nxt ? 'q-' + nxt.id + '?review' : 'review');
      }
      go(nextOf(screen));
    });
  }
  function collect(q) {
    var v, errs = [], el = function (id) { return document.getElementById(id); };
    var t = qTitle(q).toLowerCase().replace(' (optional)', '');
    if (q.type === 'text' || q.type === 'textarea' || q.type === 'select') {
      v = el(q.id).value.trim();
      if (!v && !q.optional) errs.push({ target: q.id, msg: q.type === 'select' ? 'Choose ' + (/^which|^what|^how/.test(t) ? 'an option' : t) : 'Enter ' + t.replace(/^your /, 'your ') });
      if (v.length > 120 && q.type === 'text') errs.push({ target: q.id, msg: qTitle(q) + ' must be 120 characters or fewer' });
    } else if (q.type === 'radio') {
      v = (root.querySelector('input[name="' + q.id + '"]:checked') || {}).value;
      if (!v) errs.push({ target: q.id, msg: 'Select an option' });
    } else if (q.type === 'name') {
      v = { first: el(q.id + '-first').value.trim(), middle: el(q.id + '-middle').value.trim(), last: el(q.id + '-last').value.trim() };
      if (!(q.optional && !v.first && !v.middle && !v.last)) {
        if (!v.first) errs.push({ key: 'first', target: q.id + '-first', msg: 'Enter the first name' });
        if (!v.last) errs.push({ key: 'last', target: q.id + '-last', msg: 'Enter the last name' });
      }
    } else if (q.type === 'date') {
      v = { d: el(q.id + '-d').value.trim(), m: el(q.id + '-m').value.trim(), y: el(q.id + '-y').value.trim() };
      var miss = ['d', 'm', 'y'].filter(function (k) { return !v[k]; }), names = { d: 'day', m: 'month', y: 'year' };
      if (miss.length === 3) errs.push({ target: q.id + '-d', msg: 'Enter the ' + t.replace(/^your /, 'your ') });
      else if (miss.length) errs.push({ target: q.id + '-' + miss[0], msg: qTitle(q) + ' must include a ' + miss.map(function (k) { return names[k]; }).join(' and ') });
      else {
        var d = +v.d, m = +v.m, y = +v.y, dt = new Date(y, m - 1, d);
        if (!/^\d{4}$/.test(v.y) || isNaN(dt) || dt.getDate() !== d || dt.getMonth() !== m - 1) errs.push({ target: q.id + '-d', msg: qTitle(q) + ' must be a real date' });
        else if (q.past && dt > new Date()) errs.push({ target: q.id + '-d', msg: qTitle(q) + ' must be today or in the past' });
        else if (y < 1900) errs.push({ target: q.id + '-y', msg: 'Year must be 1900 or later' });
        v = { d: d, m: m, y: y };
      }
    } else if (q.type === 'upload') {
      var mode = (root.querySelector('input[name="' + q.id + '"]:checked') || {}).value, prev = S.answers[q.id] || {};
      v = { mode: mode, file: prev.file || '' };
      if (!mode) errs.push({ target: q.id, msg: 'Choose to upload now or within 7 days' });
      else if (mode === 'now') {
        var f = el(q.id + '-file').files[0];
        if (f) {
          if (f.size > 5 * 1024 * 1024) errs.push({ key: 'file', target: q.id + '-file', msg: 'The file must be smaller than 5 MB' });
          else if (!/\.(jpe?g|png|pdf)$/i.test(f.name)) errs.push({ key: 'file', target: q.id + '-file', msg: 'The file must be a JPG, PNG or PDF' });
          else v.file = f.name;
        } else if (!v.file) errs.push({ key: 'file', target: q.id + '-file', msg: 'Choose a file to upload' });
      } else v.file = '';
    }
    return { value: v, errs: errs };
  }
  function display(q, v) {
    if (v == null || v === '' ) return '<span class="hint" style="margin:0">Not given</span>';
    if (q.type === 'name') { var nm = [v.first, v.middle, v.last].filter(Boolean).join(' '); return nm ? esc(nm) : '<span class="hint" style="margin:0">Not given</span>'; }
    if (q.type === 'date') return esc(CS.fmtDate(v.y + '-' + String(v.m).padStart(2, '0') + '-' + String(v.d).padStart(2, '0')));
    if (q.type === 'radio') { var o = q.options.filter(function (x) { return x.value === v; })[0]; return esc(o ? o.label : v); }
    if (q.type === 'upload') return v.mode === 'now' ? esc(v.file) : 'You’ll upload it within 7 days';
    return esc(v);
  }
  function renderReview() {
    var missing = visibleQuestions().filter(function (q) { return !(q.id in S.answers) && !q.optional; })[0];
    if (missing) return go('q-' + missing.id, { replace: true });
    var rows = '<div><dt>Mobile number</dt><dd class="value">' + esc(S.phone) + '</dd><dd class="action"><a href="#phone">Change<span class="visually-hidden"> mobile number</span></a></dd></div>' +
      visibleQuestions().map(function (q) {
        return '<div><dt>' + esc(qTitle(q).replace(' (optional)', '')) + '</dt><dd class="value">' + display(q, S.answers[q.id]) + '</dd>' +
          '<dd class="action"><a href="#q-' + q.id + '?review">Change<span class="visually-hidden"> ' + esc(qTitle(q).toLowerCase()) + '</span></a></dd></div>';
      }).join('');
    var f = fee(), freeNote = f === 0 && svc.fee > 0 ? '<div class="callout callout-info" style="margin-bottom:24px"><p><strong>No fee to pay.</strong> Digital birth certificates are free for babies under 1 until 31 January.</p></div>' : '';
    var html = top('review') + '<h1>Check your answers</h1><p>Make sure everything is right before you ' + (f ? 'pay' : 'send') + '. You can change any answer.</p>' +
      '<dl class="summary-list">' + rows + '</dl>' + freeNote +
      '<h2>Now ' + (f ? 'pay and send' : 'send') + ' your application</h2><p>By sending this application you confirm that, to the best of your knowledge, the details you’ve given are correct.</p>' +
      '<button class="btn btn-primary" type="button" id="accept">' + (f ? 'Continue to payment' : 'Accept and send') + '</button>';
    paint(html, 'Check your answers');
    document.getElementById('accept').addEventListener('click', function () { if (f) go('pay'); else submit(); });
  }
  function renderPay(errs) {
    var f = fee(), err = errs && errs[0] ? errs[0].msg : '';
    var html = top('pay') + errorSummary(errs || []) + '<form novalidate>' +
      fieldWrap('method', err, '<fieldset><legend><h1 class="q-title">Pay ' + CS.naira(f) + '</h1></legend><span class="hint">Choose how to pay. The amount is the same for every method.</span>' + errMsg(err, 'method') +
        '<div class="radios">' +
        '<label class="radio"><input type="radio" name="method" id="method" value="card"><span>Debit card<small>Verve, Mastercard or Visa</small></span></label>' +
        '<label class="radio"><input type="radio" name="method" id="method-1" value="transfer"><span>Bank transfer<small>We give you an account number that works for this payment only</small></span></label>' +
        '<label class="radio"><input type="radio" name="method" id="method-2" value="code"><span>Pay at a bank or agent<small>Show a payment code at any bank or POS agent. Your application is sent when you’ve paid.</small></span></label>' +
        '</div></fieldset>') +
      '<p class="demo-note">Demo only: no money is taken. Choosing a method and pressing the button marks the fee as paid.</p>' +
      '<button class="btn btn-primary" type="submit">Pay ' + CS.naira(f) + ' and send</button></form>';
    paint(html, 'Pay ' + CS.naira(f), errs);
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var m = (root.querySelector('input[name="method"]:checked') || {}).value;
      if (!m) return renderPay([{ id: 'method', msg: 'Choose how you want to pay' }]);
      S.paid = m; submit();
    });
  }
  function submit() {
    var t = CS.today(), details = {};
    visibleQuestions().forEach(function (q) {
      if (q.type === 'upload') return;
      var v = S.answers[q.id]; if (v == null || v === '') return;
      details[qTitle(q).replace(' (optional)', '')] = display(q, v).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, '’');
    });
    var later = FORM.filter(function (q) { return q.type === 'upload' && S.answers[q.id] && S.answers[q.id].mode === 'later'; })[0];
    var app = {
      ref: S.ref, service: svc.id, phone: S.phone, submitted: t, expected: CS.addWorkingDays(t, svc.days),
      stage: 0, state: later ? 'action' : 'progress', details: details, mine: true,
      events: [{ stage: 0, date: t, text: fee() ? 'Application and fee received.' : 'Application received.' }]
    };
    if (S.answers.delivery === 'collect' && S.answers.office) app.collect = 'Collect from ' + S.answers.office + ', Monday to Friday, 8am to 4pm. Bring your ID and this reference number.';
    else if (svc.id === 'drivers-licence-renewal' && S.answers.office) app.collect = 'Collect from ' + S.answers.office + ', Monday to Friday, 8am to 4pm. Bring your old licence.';
    if (later) app.query = { item: qTitle(later), reason: 'You chose to upload this later. We’ll start checking your application when it arrives.', due: CS.addWorkingDays(t, 5), kind: 'upload' };
    CS.saveApp(app);
    S.submitted = true; save();
    go('done');
  }
  function renderDone() {
    var app = CS.findApp(S.ref);
    if (!app) return go(sequence()[0], { replace: true });
    var html = '<div class="panel-success"><h1>Application sent</h1><p style="margin:0">Your reference number is</p><span class="ref">' + esc(app.ref) + '</span></div>' +
      '<p>We’ve sent this reference number to <strong>' + esc(app.phone) + '</strong>. Keep the message. You’ll need it to track your application.</p>' +
      (app.query ? '<div class="callout" style="margin-bottom:24px"><p><strong>Next: upload your ' + esc(app.query.item.toLowerCase()) + ' by ' + CS.fmtDate(app.query.due) + '.</strong> You can do it from the tracking page.</p></div>' : '') +
      '<h2>What happens next</h2><ol class="steps-ol">' +
      '<li>An officer checks your application. We’ll text you if we need anything.</li>' +
      '<li>You should hear from us by <strong>' + CS.fmtDate(app.expected) + '</strong>.</li>' +
      '<li>' + (app.collect ? esc(app.collect) : 'We’ll text you a link to download your document.') + '</li></ol>' +
      '<div class="btn-row" style="margin:24px 0 40px"><a class="btn btn-primary" href="track.html?ref=' + encodeURIComponent(app.ref) + '">Track this application</a>' +
      '<button class="btn btn-secondary" type="button" id="clear">Sign out and clear this device</button></div>' +
      '<form class="card" id="fb" novalidate><fieldset><legend><h2 style="font-size:1.25rem;margin:0 0 12px">How was applying today?</h2></legend><div class="radios">' +
      ['Very easy', 'Easy', 'Neither easy nor hard', 'Hard', 'Very hard'].map(function (l, k) {
        return '<label class="radio"><input type="radio" name="fb" value="' + k + '"><span>' + l + '</span></label>';
      }).join('') + '</div></fieldset><button class="btn btn-secondary" type="submit" style="margin-top:16px">Send feedback</button></form>';
    paint(html, 'Application sent');
    document.getElementById('fb').addEventListener('submit', function (e) {
      e.preventDefault();
      e.target.innerHTML = '<p role="status" style="margin:0"><strong>Thank you.</strong> Your feedback helps us make services easier.</p>';
    });
    document.getElementById('clear').addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (er) { /* ignore */ }
      root.innerHTML = '<h1 tabindex="-1">This device has been cleared</h1><p>Your answers have been removed from this phone. Your application is still with us. Track it any time with reference number <strong>' + esc(app.ref) + '</strong>.</p><p><a class="btn btn-primary" href="index.html">Go to the home page</a></p>';
      root.querySelector('h1').focus();
    });
  }

  /* ---------- router ---------- */
  function render() {
    var h = decodeURIComponent(location.hash.slice(1)), fromReview = /\?review$/.test(h);
    var screen = h.replace(/\?review$/, '') || sequence()[0];
    if (S.submitted && screen !== 'done') { S = fresh(); save(); screen = sequence()[0]; }
    var needsVerify = screen.indexOf('q-') === 0 || screen === 'review' || screen === 'pay';
    if (needsVerify && !S.verified) return go('phone', { replace: true });
    if (screen.indexOf('check-') === 0) return renderCheck(+screen.split('-')[1]);
    if (screen === 'ready') return renderReady();
    if (screen === 'phone') return renderPhone();
    if (screen === 'code') return renderCode();
    if (screen === 'review') return renderReview();
    if (screen === 'pay') return renderPay();
    if (screen === 'done') return renderDone();
    if (screen.indexOf('q-') === 0) {
      var q = visibleQuestions().filter(function (x) { return 'q-' + x.id === screen; })[0];
      if (q) return renderQuestion(q, null, fromReview);
    }
    go(sequence()[0], { replace: true });
  }
  window.addEventListener('hashchange', render);
  render();
});
