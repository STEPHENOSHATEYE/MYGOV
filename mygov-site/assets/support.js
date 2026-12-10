/* Complaints, enquiries and feedback. Gives a ticket number and response time. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, esc = CS.esc, P = CS.params;
  var form = document.getElementById('support-form');
  if (P.get('type')) { var r = form.querySelector('input[name="type"][value="' + P.get('type') + '"]'); if (r) r.checked = true; }
  if (P.get('service')) document.getElementById('s-service').value = P.get('service');
  if (P.get('ref')) document.getElementById('s-ref').value = P.get('ref');

  function setErr(wrapId, inputId, msg) {
    var w = document.getElementById(wrapId);
    w.classList.add('field-error');
    var lab = w.querySelector('.hint') || w.querySelector('legend') || w.querySelector('label');
    lab.insertAdjacentHTML('afterend', '<span class="error-message" id="' + inputId + '-error"><span class="visually-hidden">Error:</span>' + esc(msg) + '</span>');
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelectorAll('.error-message').forEach(function (x) { x.remove(); });
    form.querySelectorAll('.field-error').forEach(function (x) { x.classList.remove('field-error'); });
    var errs = [];
    var type = (form.querySelector('input[name="type"]:checked') || {}).value;
    var msg = document.getElementById('s-msg').value.trim();
    var phone = document.getElementById('s-phone').value.replace(/[\s-]/g, '').replace(/^\+?234/, '0');
    var ref = document.getElementById('s-ref').value.trim();
    if (!type) { errs.push(['f-type', 'stype', 'Select what you’d like to do', form.querySelector('input[name="type"]').id || 'stype']); }
    if (!msg) errs.push(['f-msg', 's-msg', 'Enter your message']);
    else if (msg.length < 10) errs.push(['f-msg', 's-msg', 'Tell us a little more so we can help']);
    if (!phone) errs.push(['f-phone', 's-phone', 'Enter a mobile number so we can reply']);
    else if (!/^0[789][01]\d{8}$/.test(phone)) errs.push(['f-phone', 's-phone', 'Enter a mobile number like 0803 123 4567']);
    var box = document.getElementById('support-errors');
    if (errs.length) {
      var first = form.querySelector('input[name="type"]'); if (first && !first.id) first.id = 'stype';
      errs.forEach(function (x) { setErr(x[0], x[1], x[2]); });
      if (errs.length > 1) {
        box.innerHTML = '<div class="error-summary" role="alert" tabindex="-1"><h2>There is a problem</h2><ul>' +
          errs.map(function (x) { return '<li><a href="#' + x[1] + '">' + esc(x[2]) + '</a></li>'; }).join('') + '</ul></div>';
        box.firstChild.focus();
      } else { box.innerHTML = ''; var one = document.getElementById(errs[0][1]); if (one) one.focus(); }
      return;
    }
    var prefix = { complaint: 'CP', enquiry: 'EN', feedback: 'FB' }[type];
    var ticket = prefix + '-' + String(Math.floor(100000 + Math.random() * 900000));
    var label = { complaint: 'complaint', enquiry: 'question', feedback: 'feedback' }[type];
    var root = document.getElementById('support-root');
    root.innerHTML = '<div class="panel-success" tabindex="-1" id="ok"><h2 style="color:#fff;margin:0">We’ve received your ' + label + '</h2><p style="margin:8px 0 0">Your ticket number is</p><span class="ref">' + ticket + '</span></div>' +
      '<div class="card"><h2 style="font-size:1.25rem">What happens next</h2><ul>' +
      '<li>We’ve texted the ticket number to ' + esc(phone.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3')) + '.</li>' +
      (type === 'feedback' ? '<li>The service team reads all feedback every week. We only reply if you asked a question.</li>' :
        '<li>A named officer will ' + (document.querySelector('input[name="reply"]:checked').value === 'call' ? 'call' : 'text') + ' you by <strong>' + CS.fmtDate(CS.addWorkingDays(CS.today(), 2)) + '</strong>.</li>' +
        (ref ? '<li>We’ve linked this to application ' + esc(CS.normRef(ref)) + '.</li>' : '') +
        (type === 'complaint' ? '<li>If you’re not happy with our answer, reply to the text with REVIEW and a senior officer will look at it.</li>' : '')) +
      '</ul><a class="btn btn-secondary" href="index.html">Back to home</a></div>';
    document.getElementById('ok').focus();
  });
});
