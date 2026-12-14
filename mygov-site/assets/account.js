/* Signed-in home: greeting, masked ID, and tabs for applications, notifications and account details.
   Shown on index.html when signed in, and on account.html. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data, esc = CS.esc, root = document.getElementById('account-root');
  if (!root) return;
  var u = CS.user();
  if (!u) {
    if (document.getElementById('home-guest')) return; // guest home stays
    location.replace('signin.html?next=account.html'); return;
  }
  // Older demo sign-ins were saved without these fields
  if (u.type === 'citizen' && u.name === D.demoAccount.name) {
    ['phone', 'email', 'gender', 'dob', 'lga'].forEach(function (k) { if (!u[k]) u[k] = D.demoAccount[k]; });
  }
  var guest = document.getElementById('home-guest');
  if (guest) guest.remove();
  document.title = 'Your applications | MyGov NG';

  function maskContact(c) {
    c = String(c || '');
    if (c.indexOf('@') > -1) return c.charAt(0) + '•••' + c.slice(c.indexOf('@'));
    var d = c.replace(/\D/g, '');
    return d.length > 7 ? d.slice(0, 4) + ' ••• ' + d.slice(-4) : c;
  }
  var first = (u.name || 'there').split(' ')[0];
  var initials = (u.name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
  [].forEach.call(document.querySelectorAll('.avatar'), function (a) { a.textContent = initials; });
  var who = u.type === 'citizen' ? 'Citizen' : u.type === 'resident' ? 'Foreign resident' : u.type === 'visitor' ? 'Visitor' : 'Non-citizen';
  function maskEmail(m) { m = String(m || ''); var at = m.indexOf('@'); return at > 0 ? m.charAt(0) + '•••••' + m.slice(at) : m; }
  function fact(label, value, wide) { return value ? '<div' + (wide ? ' class="id-wide"' : '') + '><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>' : ''; }
  var facts = fact(u.idLabel === 'NIN' ? 'NIN' : 'Passport number', u.idMasked) +
    fact('Phone number', u.phone ? maskContact(u.phone) : '') +
    fact('Email address', u.email ? maskEmail(u.email) : '', true) +
    fact(u.nationality ? 'Nationality' : 'Gender', u.nationality || u.gender);
  var apps = CS.allApps().slice().sort(function (a, b) {
    var x = a.state === 'action' ? 0 : 1, y = b.state === 'action' ? 0 : 1;
    return x - y || (a.submitted < b.submitted ? 1 : -1);
  });
  var action = apps.filter(function (a) { return a.state === 'action'; });

  // Notifications: every status change on the applications, newest first
  var notes = [];
  apps.forEach(function (a) {
    var svc = CS.service(a.service);
    (a.events || []).forEach(function (ev) { notes.push({ date: ev.date, ref: a.ref, svc: svc.short, text: ev.text }); });
  });
  notes.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  notes = notes.slice(0, 8);

  function appRow(a) {
    var svc = CS.service(a.service);
    var sent = a.state === 'draft' ? 'Not sent yet' : 'Sent ' + CS.fmtDate(a.submitted);
    return '<li><a class="service-row app-row" href="track.html?ref=' + encodeURIComponent(a.ref) + '&me=1"><span class="monogram" aria-hidden="true">' + esc(svc.mono) + '</span>' +
      '<span class="body"><span class="row-title">' + esc(svc.short) + '</span><span class="meta"><span>' + esc(a.ref) + '</span><span>' + sent + '</span></span>' +
      '<span class="badge-inline">' + CS.badge(a) + '</span></span><span class="badge-side">' + CS.badge(a) + '</span><span class="chevron" aria-hidden="true"></span></a></li>';
  }
  var banner = '';
  if (action.length) {
    var a0 = action[0], s0 = CS.service(a0.service);
    banner = '<div class="callout callout-action" role="region" aria-label="Needs your action"><h3>' + action.length + ' application' + (action.length > 1 ? 's need' : ' needs') + ' your action</h3>' +
      '<p>' + esc(s0.short) + ' ' + esc(a0.ref) + ': ' + esc(a0.query ? a0.query.reason.split('.')[0].toLowerCase() : 'an officer needs something from you') + '. ' +
      (a0.query ? 'Do this by ' + CS.fmtDate(a0.query.due) + '.' : '') + '</p><a href="track.html?ref=' + encodeURIComponent(a0.ref) + '&me=1">Fix this now</a></div>';
  }
  // "Find a service" lives in the side card; the list only offers it when it's empty
  var appsPanel = banner + (apps.length ? '<ul class="service-list">' + apps.map(appRow).join('') + '</ul>' :
    '<p>You haven’t applied for anything yet. Use “Find a service” to start.</p>');
  var notesPanel = '<ul class="notice-list">' + notes.map(function (n) {
    return '<li class="notice"><span class="icon-circle">' + CS.svg('bell') + '</span><div><time datetime="' + n.date + '">' + CS.fmtDate(n.date) + '</time>' +
      '<strong>' + esc(n.svc) + ' · ' + esc(n.ref) + '</strong><p>' + esc(n.text) + '</p></div></li>';
  }).join('') + D.announcements.map(function (n) {
    return '<li class="notice"><span class="icon-circle">' + CS.svg('bell') + '</span><div><time datetime="' + n.date + '">' + CS.fmtDate(n.date) + '</time>' +
      '<strong>' + esc(n.title) + '</strong><p>' + esc(n.body) + '</p></div></li>';
  }).join('') + '</ul><p class="hint" style="margin-top:16px">We also send a free text message each time an application moves to a new stage.</p>';
  var detailsPanel = '<dl class="details-list">' +
    '<div><dt>Name</dt><dd>' + esc(u.name) + '</dd></div>' +
    '<div><dt>' + esc(u.idLabel || 'ID') + '</dt><dd>' + esc(u.idMasked || '') + '</dd></div>' +
    (u.phone ? '<div><dt>Phone number</dt><dd>' + esc(u.phone) + '</dd></div>' : '') +
    (u.email ? '<div><dt>Email address</dt><dd>' + esc(u.email) + '</dd></div>' : '') +
    (u.gender ? '<div><dt>Gender</dt><dd>' + esc(u.gender) + '</dd></div>' : '') +
    (u.dob ? '<div><dt>Date of birth</dt><dd>' + esc(CS.fmtDate(u.dob)) + '</dd></div>' : '') +
    (u.nationality ? '<div><dt>Nationality</dt><dd>' + esc(u.nationality) + '</dd></div>' : '') +
    '<div><dt>Account type</dt><dd>' + who + '</dd></div></dl>' +
    '<p><button class="btn btn-secondary" type="button" data-signout>Sign out</button></p>' +
    '<p class="hint">To change your name or ID number, contact the office that issued it. To change your phone number, <a href="support.html?type=enquiry">send us a request</a>. We’ll text a code to the new number to confirm it.</p>';

  var unread = Math.min(notes.length, 2);
  root.innerHTML =
    '<section class="profile-head"><div class="container">' +
      '<h1 id="dash-title" tabindex="-1">Welcome back, ' + esc(first) + '</h1>' +
      '<div class="id-bar">' +
        '<div class="id-who"><span class="avatar avatar-lg" aria-hidden="true">' + esc(initials) + '</span>' +
        '<p><strong>' + esc(u.name) + '</strong><span class="id-tag">' + who + '</span></p></div>' +
        '<dl class="id-facts">' + facts + '</dl>' +
      '</div>' +
    '</div></section>' +
    '<div class="container dash">' +
      '<div class="dash-main">' +
        '<div class="tabs" role="tablist" aria-label="Your account">' +
          '<button type="button" role="tab" id="tab-applications" aria-controls="panel-applications" aria-selected="true">My applications (' + apps.length + ')</button>' +
          '<button type="button" role="tab" id="tab-notifications" aria-controls="panel-notifications" aria-selected="false" tabindex="-1">Notifications (' + unread + ')</button>' +
          '<button type="button" role="tab" id="tab-details" aria-controls="panel-details" aria-selected="false" tabindex="-1">Account details</button>' +
        '</div>' +
        '<section id="panel-applications" role="tabpanel" aria-labelledby="tab-applications"><h2 class="visually-hidden">My applications</h2>' + appsPanel + '</section>' +
        '<section id="panel-notifications" role="tabpanel" aria-labelledby="tab-notifications" hidden><h2 class="visually-hidden">Notifications</h2>' + notesPanel + '</section>' +
        '<section id="panel-details" role="tabpanel" aria-labelledby="tab-details" hidden><h2 class="visually-hidden">Account details</h2>' + detailsPanel + '</section>' +
      '</div>' +
      '<aside class="dash-aside" aria-label="More">' +
        '<div class="card card-tint"><h2 class="h-small">Apply for something new</h2><p>Your name, ' + esc(u.idLabel || 'ID') + ' and phone number are filled in for you on every form.</p><a class="btn btn-primary" href="services.html">Find a service</a></div>' +
        '<div class="card"><h2 class="h-small">Using a shared phone?</h2><p>Sign out when you’re done. We also sign you out after 30 minutes without activity.</p></div>' +
      '</aside>' +
    '</div>';
  var select = CS.tabs(root.querySelector('[role="tablist"]'));
  function fromHash() { if (/^#tab-/.test(location.hash)) select(location.hash.slice(1)); }
  fromHash(); window.addEventListener('hashchange', fromHash);
  if (CS.params.get('welcome')) document.getElementById('dash-title').focus();
});
