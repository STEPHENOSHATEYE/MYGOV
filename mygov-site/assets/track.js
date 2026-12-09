/* Track an application by reference number. Personal details need a one-time code. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data, esc = CS.esc;
  var form = document.getElementById('track-form'), input = document.getElementById('ref');
  var out = document.getElementById('track-result'), errBox = document.getElementById('track-errors'), field = document.getElementById('ref-field');
  var unlocked = {}, wrap = document.querySelector('.track-wrap');
  var NEXT_TEXT = ['', 'An officer is checking your application.', 'Approved. We’re preparing your document.', 'Your document is ready.'];

  var phoneInput = document.getElementById('tphone'), phoneField = document.getElementById('phone-field');
  var FIELDS = { ref: [field, input, 'ref-hint'], tphone: [phoneField, phoneInput, 'tphone-hint'] };
  function showErrors(list) {
    clearError();
    list.forEach(function (e) {
      var f = FIELDS[e.id];
      f[0].classList.add('field-error');
      f[0].querySelector('.hint').insertAdjacentHTML('afterend', '<span class="error-message" id="' + e.id + '-error"><span class="visually-hidden">Error:</span>' + esc(e.msg) + '</span>');
      f[1].setAttribute('aria-describedby', f[2] + ' ' + e.id + '-error');
    });
    errBox.innerHTML = '<div class="error-summary" role="alert" tabindex="-1"><h2>There is a problem</h2><ul>' +
      list.map(function (e) { return '<li><a href="#' + e.id + '">' + esc(e.msg) + '</a></li>'; }).join('') + '</ul></div>';
    errBox.firstChild.focus();
    document.title = 'Error: Track an application | MyGov NG';
  }
  function clearError() {
    errBox.innerHTML = '';
    Object.keys(FIELDS).forEach(function (k) {
      var f = FIELDS[k]; f[0].classList.remove('field-error');
      var old = f[0].querySelector('.error-message'); if (old) old.remove();
      f[1].setAttribute('aria-describedby', f[2]);
    });
    document.title = 'Track an application | MyGov NG';
  }
  function digits(p) { return String(p || '').replace(/\D/g, '').replace(/^234/, '0'); }

  function lookup(focus, trusted) {
    var v = input.value.trim(), ph = digits(phoneInput.value), errs = [];
    out.innerHTML = '';
    wrap.classList.remove('is-result');
    var ref = CS.normRef(v);
    if (!v) errs.push({ id: 'ref', msg: 'Enter your reference number' });
    else if (!/^[A-Z]{2}-\d{4}-\d{4}$/.test(ref)) errs.push({ id: 'ref', msg: 'Enter a reference number in the format BC-2026-0048' });
    if (!trusted) {
      if (!ph) errs.push({ id: 'tphone', msg: 'Enter the phone number you applied with' });
      else if (!/^0[789][01]\d{8}$/.test(ph)) errs.push({ id: 'tphone', msg: 'Enter a phone number like 0803 123 4567' });
    }
    if (errs.length) return showErrors(errs);
    clearError();
    input.value = ref;
    var app = CS.findApp(ref);
    if (app && !trusted && digits(app.phone) !== ph) app = null; // don't reveal that the reference exists
    if (!app) {
      out.innerHTML = '<div class="card"><h2>We can’t find that application</h2><p>Check the reference number and phone number in the text message we sent you. If you applied in the last hour, it may not show yet.</p>' +
        '<p>Still can’t find it? <a href="signin.html">Sign in</a> to see all your applications, or call ' + esc(D.helpline) + '.</p></div>';
    } else {
      wrap.classList.add('is-result');
      out.innerHTML = render(app);
      wire(app);
    }
    try { history.replaceState(null, '', '?ref=' + encodeURIComponent(ref) + (trusted ? '&me=1' : '')); } catch (e) { /* ignore */ }
    if (focus) { var t = document.getElementById('result-title'); (t || out).focus(); }
  }

  function render(app) {
    var svc = CS.service(app.service);
    var done = app.state === 'done';
    var head = '<p class="track-back"><a href="track.html" id="track-again">Check another application</a></p>' +
      '<p class="eyebrow">Track an application</p><h1 id="result-title" tabindex="-1">' + esc(svc.name) + '</h1>' +
      '<p class="track-meta"><span>Reference <strong>' + esc(app.ref) + '</strong></span><span class="meta-sep" aria-hidden="true">·</span><span>Sent ' + CS.fmtDate(app.submitted) + '</span>' + CS.badge(app) + '</p>' +
      '<p class="track-expect">' + (done ? 'Finished on ' + CS.fmtDate(app.events[app.events.length - 1].date) : 'We expect to finish by <strong>' + CS.fmtDate(app.expected) + '</strong>') + '.</p>';
    var action = '';
    if (app.state === 'action' && app.query) {
      action = '<div class="callout callout-action" id="query-box"><h2 class="h-small">One thing needs fixing before we can continue</h2>' +
        '<p><strong>' + (app.query.kind === 'upload' ? 'Upload your ' : 'We need a new ') + esc(app.query.item.toLowerCase()) + '.</strong> ' + esc(app.query.reason) + '</p>' +
        '<p>Do this by <strong>' + CS.fmtDate(app.query.due) + '</strong>. You only need to send this one item. Everything else is fine.</p>' +
        '<button class="btn btn-primary" type="button" id="fix-open" aria-expanded="false" aria-controls="fix-form">Fix this item</button>' +
        '<form id="fix-form" novalidate hidden><div class="field" id="fix-field" style="margin-bottom:16px"><label for="fix-file">Choose a photo or PDF</label><span class="hint" id="fix-hint">JPG, PNG or PDF, up to 5 MB.</span>' +
        '<input id="fix-file" type="file" accept="image/jpeg,image/png,application/pdf" aria-describedby="fix-hint"></div>' +
        '<button class="btn btn-primary" type="submit">Send it</button></form></div>';
    }
    var collect = '';
    if (app.stage === 3 && app.collect) collect = '<div class="callout callout-info"><h2 class="h-small">Ready for collection</h2><p>' + esc(app.collect) + '</p></div>';
    else if (app.stage === 3) collect = '<div class="callout callout-info"><h2 class="h-small">Ready to download</h2><p>We’ve texted you a download link. It also works from your account.</p><button class="btn btn-secondary" type="button" id="dl">Download (demo)</button></div>';
    var details = unlocked[app.ref] ? detailsHtml(app) :
      '<div class="card" id="details-box"><h3>Your details</h3><p>To protect your privacy, we only show the details in this application after you enter a code we send to ' + esc(CS.maskPhone(app.phone)) + '.</p>' +
      '<button class="btn btn-secondary" type="button" id="send-code">Send me a code</button></div>';
    var demo = !done ? '<p class="demo-note">Demo only: <button class="btn-link" type="button" id="advance">' +
      (app.state === 'action' ? 'Send the missing item first to move on' : 'Simulate the next update from an officer') + '</button></p>' : '';
    return '<div class="track-result">' + head + action + collect +
      '<h2>Progress</h2>' + CS.timeline(app) +
      '<div class="track-actions"><button class="btn btn-secondary" type="button" id="sms-on">Get text updates</button>' +
      '<button class="btn btn-secondary" type="button" data-open-chat>Ask about this application</button></div>' +
      '<p class="hint">Or <a href="support.html?type=enquiry&ref=' + encodeURIComponent(app.ref) + '">send us an enquiry</a> with your reference number. Status is shown in words and icons, not only colour.</p>' +
      demo + details + '</div>';
  }
  function detailsHtml(app) {
    var rows = Object.keys(app.details || {}).map(function (k) { return '<div><dt>' + esc(k) + '</dt><dd class="value">' + esc(app.details[k]) + '</dd></div>'; }).join('');
    return '<div class="card" id="details-box"><h3>Your details</h3><dl class="summary-list">' + rows + '</dl>' +
      '<p class="hint" style="margin:0">Using a shared phone? <a href="track.html">Hide these details</a> when you’re done.</p></div>';
  }
  function wire(app) {
    var fix = document.getElementById('fix-form');
    if (fix) fix.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = document.getElementById('fix-file').files[0], fld = document.getElementById('fix-field');
      var old = fld.querySelector('.error-message'); if (old) old.remove();
      var msg = !f ? 'Choose a file to send' : (f.size > 5242880 ? 'The file must be smaller than 5 MB' : (!/\.(jpe?g|png|pdf)$/i.test(f.name) ? 'The file must be a JPG, PNG or PDF' : ''));
      if (msg) {
        fld.classList.add('field-error');
        fld.querySelector('.hint').insertAdjacentHTML('afterend', '<span class="error-message" id="fix-error" role="alert"><span class="visually-hidden">Error:</span>' + esc(msg) + '</span>');
        document.getElementById('fix-file').setAttribute('aria-describedby', 'fix-hint fix-error');
        return document.getElementById('fix-file').focus();
      }
      var item = app.query.item;
      app.events.push({ stage: app.stage, date: CS.today(), text: 'You sent a new ' + item.toLowerCase() + '.' });
      if (app.query.kind === 'upload' && app.stage === 0) { app.stage = 1; app.events.push({ stage: 1, date: CS.today(), text: NEXT_TEXT[1] }); }
      app.state = 'progress'; delete app.query;
      CS.saveApp(app);
      lookup(false, true);
      out.insertAdjacentHTML('afterbegin', '<div class="callout callout-info" role="status" tabindex="-1" id="fixed-msg" style="margin-bottom:16px"><p><strong>Thank you. We’ve received your ' + esc(item.toLowerCase()) + '.</strong> An officer will look at it within 1 working day.</p></div>');
      document.getElementById('fixed-msg').focus();
    });
    var fo = document.getElementById('fix-open');
    if (fo) fo.addEventListener('click', function () {
      fo.hidden = true; fo.setAttribute('aria-expanded', 'true');
      fix.hidden = false; document.getElementById('fix-file').focus();
    });
    var sms = document.getElementById('sms-on');
    if (sms) sms.addEventListener('click', function () {
      sms.outerHTML = '<p role="status" class="track-sms"><strong>Text updates are on.</strong> We’ll text ' + esc(CS.maskPhone(app.phone)) + ' each time this changes.</p>';
    });
    var sc = document.getElementById('send-code');
    if (sc) sc.addEventListener('click', function () { codeStep(app); });
    var adv = document.getElementById('advance');
    if (adv) adv.addEventListener('click', function () {
      if (app.state === 'action') { var q = document.getElementById('query-box'); if (q) { q.setAttribute('tabindex', '-1'); q.focus(); } return; }
      app.stage = Math.min(3, app.stage + 1);
      app.events.push({ stage: app.stage, date: CS.today(), text: NEXT_TEXT[app.stage] });
      app.state = app.stage === 3 ? 'done' : 'progress';
      CS.saveApp(app); lookup(false, true);
      out.insertAdjacentHTML('afterbegin', '<div class="callout callout-info" role="status" tabindex="-1" id="upd-msg" style="margin-bottom:16px"><p><strong>Text message sent to ' + esc(CS.maskPhone(app.phone)) + ':</strong> “' + esc(app.ref) + ': ' + esc(NEXT_TEXT[app.stage]) + ' Track at citizenservices.example”</p></div>');
      document.getElementById('upd-msg').focus();
    });
    var dl = document.getElementById('dl');
    if (dl) dl.addEventListener('click', function () { dl.outerHTML = '<p role="status"><strong>In the real service, your document downloads here as a PDF with a QR code.</strong></p>'; });
  }
  function codeStep(app, err) {
    var box = document.getElementById('details-box'), code = box.getAttribute('data-code') || CS.newCode();
    box.setAttribute('data-code', code);
    box.innerHTML = '<h3>Enter the code</h3><p>We’ve sent a 6-number code to ' + esc(CS.maskPhone(app.phone)) + '.</p>' +
      '<p class="demo-note">Demo only: your code is <strong>' + code + '</strong>.</p>' +
      '<form id="code-form" novalidate><div class="field' + (err ? ' field-error' : '') + '" style="margin-bottom:16px"><label for="tcode">Code</label>' +
      (err ? '<span class="error-message" id="tcode-error" role="alert"><span class="visually-hidden">Error:</span>' + esc(err) + '</span>' : '') +
      '<input class="input code-input" id="tcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"' + (err ? ' aria-describedby="tcode-error"' : '') + '></div>' +
      '<button class="btn btn-primary" type="submit">Show my details</button></form>';
    document.getElementById('tcode').focus();
    document.getElementById('code-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('tcode').value.replace(/\D/g, '');
      if (v !== code) return codeStep(app, v ? 'That code doesn’t match. Try again.' : 'Enter the 6-number code');
      unlocked[app.ref] = true;
      box.outerHTML = detailsHtml(app);
      var b = document.getElementById('details-box'); b.setAttribute('tabindex', '-1'); b.focus();
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); lookup(true, false); });
  var pre = CS.params.get('ref');
  if (pre) {
    input.value = CS.normRef(pre);
    if (CS.user()) lookup(false, true); // signed in: identity already checked
    else phoneInput.focus();
  }
});
