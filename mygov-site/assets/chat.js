/* Assistant: answers only from this portal’s own content and status data.
   Rule-based, so it works offline and can’t invent answers. */
(function () {
var me = document.currentScript, docked = !(me && me.hasAttribute('data-no-dock')), dockAfter = me && me.getAttribute('data-dock-after');
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var CS = window.CS, D = CS.data, esc = CS.esc;
  var lastSvc = null, waitingRef = false, opener = null;

  var launcher = document.createElement('button');
  launcher.className = 'chat-launcher'; launcher.type = 'button';
  launcher.setAttribute('aria-expanded', 'false'); launcher.setAttribute('aria-controls', 'chat-panel');
  launcher.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.5C17.2467 21.5 21.5 17.2467 21.5 12C21.5 6.75329 17.2467 2.5 12 2.5C6.75329 2.5 2.5 6.75329 2.5 12C2.5 13.3377 2.66372 14.5604 3.1189 15.6954C3.81756 17.4374 3.68195 18.9241 2.5 20.5C3.86146 21.1644 5.86811 21.1419 7 20.0725C8.45323 20.9748 10.1636 21.5 12 21.5Z"/><path d="M12.2 12.0002H12M7.69961 11.9999H7.49961M16.6996 11.9999H16.4996M12.4 12.0002C12.4 12.2212 12.2209 12.4002 12 12.4002C11.7791 12.4002 11.6 12.2212 11.6 12.0002C11.6 11.7793 11.7791 11.6002 12 11.6002C12.2209 11.6002 12.4 11.7793 12.4 12.0002ZM7.89961 11.9999C7.89961 12.2208 7.72052 12.3999 7.49961 12.3999C7.2787 12.3999 7.09961 12.2208 7.09961 11.9999C7.09961 11.7789 7.2787 11.5999 7.49961 11.5999C7.72052 11.5999 7.89961 11.7789 7.89961 11.9999ZM16.8996 11.9999C16.8996 12.2208 16.7205 12.3999 16.4996 12.3999C16.2787 12.3999 16.0996 12.2208 16.0996 11.9999C16.0996 11.7789 16.2787 11.5999 16.4996 11.5999C16.7205 11.5999 16.8996 11.7789 16.8996 11.9999Z"/></svg>Ask for help';
  var panel = document.createElement('section');
  panel.className = 'chat-panel'; panel.id = 'chat-panel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'chat-title');
  panel.innerHTML = '<div class="chat-head"><div><h2 id="chat-title">Assistant</h2><p>Answers from this website. Not a person.</p></div>' +
    '<button class="chat-close" type="button" aria-label="Close the assistant">×</button></div>' +
    '<div class="chat-log" id="chat-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
    '<div class="chat-chips" id="chat-chips"></div>' +
    '<form class="chat-form" id="chat-form" autocomplete="off"><label for="chat-input" class="visually-hidden">Type your question</label>' +
    '<input class="input" id="chat-input" placeholder="Type your question" maxlength="300"><button class="btn btn-primary" type="submit">Send</button></form>' +
    '<p class="chat-safety">Don’t type bank details, card numbers or your NIN here.</p>';
  var bar = null;
  if (docked) {
    bar = document.createElement('form');
    bar.className = 'assistant-bar'; bar.setAttribute('role', 'search'); bar.setAttribute('aria-label', 'Assistant');
    bar.innerHTML = '<label for="dock-q" class="visually-hidden">Search or ask MyGov anything</label>' +
      '<input id="dock-q" autocomplete="off" maxlength="300" placeholder="Search or ask MyGov anything">' +
      '<button type="submit" class="dock-send" aria-label="Ask"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4V20M12 4L6 10M12 4L18 10"/></svg></button>';
    launcher.hidden = true;
    document.body.appendChild(bar);
    bar.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = bar.querySelector('input'), v = q.value.trim(); q.value = '';
      open(q); if (v) ask(v);
    });
    if (CS.suggest) CS.suggest(bar.querySelector('input'), { dock: true });
    /* On pages with their own search box, the dock slides in once that box is scrolled out of view. */
    var anchor = dockAfter && document.querySelector(dockAfter);
    if (anchor && 'IntersectionObserver' in window) {
      bar.classList.add('dock-away');
      new IntersectionObserver(function (es) {
        var seen = es[0].isIntersecting || es[0].boundingClientRect.top > 0;
        bar.classList.toggle('dock-away', seen && anchor.offsetParent !== null);
      }).observe(anchor);
    }
  }
  document.body.appendChild(launcher); document.body.appendChild(panel);
  var log = panel.querySelector('#chat-log'), chips = panel.querySelector('#chat-chips'), input = panel.querySelector('#chat-input');
  var started = false;

  function open(from) {
    opener = from || launcher;
    panel.classList.add('open'); launcher.setAttribute('aria-expanded', 'true'); launcher.hidden = true;
    if (bar) bar.hidden = true;
    if (!started) { started = true; greet(); }
    input.focus();
  }
  function close() {
    panel.classList.remove('open'); launcher.setAttribute('aria-expanded', 'false');
    if (bar) bar.hidden = false; else launcher.hidden = false;
    (opener && document.body.contains(opener) && !opener.closest('[hidden]') ? opener : (bar ? bar.querySelector('input') : launcher)).focus();
  }
  launcher.addEventListener('click', function () { open(launcher); });
  CS.openChat = function (text, from) { open(from); if (text) ask(text); };
  panel.querySelector('.chat-close').addEventListener('click', close);
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-open-chat]');
    if (t) { e.preventDefault(); open(t); }
  });

  function add(who, html) {
    var d = document.createElement('div');
    d.className = 'msg ' + (who === 'bot' ? 'msg-bot' : 'msg-user');
    d.innerHTML = who === 'bot' ? html : esc(html);
    if (who === 'bot') d.insertAdjacentHTML('afterbegin', '<span class="visually-hidden">Assistant: </span>');
    else d.insertAdjacentHTML('afterbegin', '<span class="visually-hidden">You: </span>');
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function setChips(list) {
    chips.innerHTML = list.map(function (c) { return '<button type="button" class="chip">' + esc(c) + '</button>'; }).join('');
  }
  chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ask(b.textContent); });
  panel.querySelector('#chat-form').addEventListener('submit', function (e) {
    e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; ask(v);
  });

  function greet() {
    add('bot', '<p>Hello. I can help you find the right service, tell you what documents you need, and check where your application is.</p><p>What do you need to do?</p>');
    setChips(['Check my application', 'Get a birth certificate', 'What documents do I need?', 'Make a complaint', 'Talk to a person']);
  }
  function ask(text) { add('user', text); setTimeout(function () { reply(text); }, 250); }

  function findService(t) {
    if (CS.findServices) { var hit = CS.findServices(t, 1)[0]; return hit || null; }
    var best = null, bestScore = 0, words = t.split(/[^a-z0-9’']+/).filter(function (w) { return w.length > 2; });
    var SYN = { license: 'licence', driving: 'driver', baby: 'birth', newborn: 'birth', tin: 'taxpayer', wedding: 'marriage', plot: 'land', company: 'company', shop: 'business' };
    D.services.forEach(function (s) {
      var hay = (s.name + ' ' + s.short + ' ' + s.keywords).toLowerCase(), sc = 0;
      words.forEach(function (w) { w = SYN[w] || w; if (['need', 'what', 'how', 'the', 'for', 'get', 'can', 'and', 'much', 'long', 'does', 'take', 'apply', 'documents', 'document', 'register'].indexOf(w) > -1) return; if (hay.indexOf(w) > -1) sc += s.short.toLowerCase().indexOf(w) > -1 ? 2 : 1; });
      if (sc > bestScore) { bestScore = sc; best = s; }
    });
    return best;
  }
  function link(s) { return '<a href="service-' + s.id + '.html">' + esc(s.short) + ' page</a>'; }
  function source(s) { return '<p class="hint" style="margin:6px 0 0;font-size:.8125rem">From the ' + esc(s.short.toLowerCase()) + ' page</p>'; }
  function statusReply(ref) {
    var app = CS.findApp(ref);
    if (!app) return '<p>I can’t find <strong>' + esc(CS.normRef(ref)) + '</strong>. Check the reference in your text message. If you applied in the last hour, it may not show yet.</p>';
    var svc = CS.service(app.service), st = CS.status(app), last = app.events[app.events.length - 1];
    var h = '<p><strong>' + esc(app.ref) + '</strong> · ' + esc(svc.short) + '</p><p>Status: <strong>' + esc(st.label) + '</strong>. ' + esc(last.text) + '</p>';
    if (app.state === 'action' && app.query) h += '<p>What to do: ' + esc(app.query.reason) + ' Please do it by ' + CS.fmtDate(app.query.due) + '.</p>';
    else if (app.stage === 3 && app.collect) h += '<p>' + esc(app.collect) + '</p>';
    else if (app.state !== 'done') h += '<p>You should hear from us by ' + CS.fmtDate(app.expected) + '.</p>';
    h += '<p><a href="track.html?ref=' + encodeURIComponent(app.ref) + '">Open the full tracking page</a>' + (app.state === 'action' ? ' to send the missing item.' : '.') + '</p>';
    h += '<p class="hint" style="margin:6px 0 0;font-size:.8125rem">I don’t show personal details here. Use the tracking page and a one-time code for those.</p>';
    return h;
  }

  function reply(raw) {
    var t = raw.toLowerCase().replace(/[’]/g, "'"), m = raw.toUpperCase().replace(/\s+/g, '').match(/[A-Z]{2}-?\d{4}-?\d{4}/);
    var svc;
    if (m) { waitingRef = false; add('bot', statusReply(m[0])); setChips(['Check another application', 'Talk to a person']); return; }
    if (waitingRef && /\d{3,}/.test(t)) { add('bot', '<p>That doesn’t look like a reference number. It has 2 letters and 8 numbers, like <strong>BC-2026-0048</strong>.</p>'); return; }
    if (/status|track|where is my|my application|check (my|another) application|progress/.test(t)) {
      waitingRef = true;
      add('bot', '<p>Sure. What’s your reference number? It looks like <strong>BC-2026-0048</strong> and it’s in the text message we sent you.</p><p>Lost it? <a href="account.html">Sign in with your mobile number</a> to see all your applications.</p>');
      setChips(['BC-2026-0048', 'I lost my reference number']); return;
    }
    if (/lost.*(ref|number)|forgot.*(ref|number)/.test(t)) { add('bot', '<p>No problem. <a href="account.html">Sign in with your mobile number</a> and a one-time code to see all your applications and their reference numbers.</p>'); return; }
    if (/complain|complaint|report|bad service|unfair|bribe|extort/.test(t)) {
      add('bot', '<p>I’m sorry something went wrong. You can <a href="support.html?type=complaint">make a complaint here</a>. You’ll get a ticket number straight away and a reply within 2 working days.</p>' +
        (/bribe|extort/.test(t) ? '<p>Our staff should never ask you for money outside this website. Please include the office and date in your complaint.</p>' : ''));
      setChips(['Talk to a person', 'Check my application']); return;
    }
    if (/person|human|agent|officer|call|phone number|speak|talk/.test(t)) {
      add('bot', '<p>Call our free help line on <a href="tel:08000000000">' + esc(D.helpline) + '</a>, Monday to Saturday, 8am to 6pm. Staff speak English, Hausa and Yoruba, and can fill in a form with you.</p><p>Or <a href="help.html#find-office">visit an office</a>.</p>'); return;
    }
    if (/office|address|located|visit/.test(t)) { add('bot', '<p>We have 4 offices: Unity Road, Market Street, Hospital Road and Station Road. All open Monday to Friday, 8am to 4pm. <a href="help.html#find-office">See office details</a>.</p>'); return; }
    if (/^(hi|hello|hey|good (morning|afternoon|evening)|sannu|salam|ina kwana)\b/.test(t)) { greet(); return; }
    if (/thank|thanks|na gode/.test(t)) { add('bot', '<p>You’re welcome. Is there anything else?</p>'); return; }
    if (/^(find a service|what can i do|services)$/.test(t)) { add('bot', '<p>Tell me what you need in your own words, for example “register my baby” or “renew my licence”. Or <a href="services.html">browse all services</a>.</p>'); return; }

    svc = findService(t) || (/(it|this|that|the fee|documents|how long|how much|who can)/.test(t) ? lastSvc : null);
    if (!svc && /document|papers|bring|require/.test(t)) {
      add('bot', '<p>It depends on the service. Which one do you need?</p>');
      setChips(D.services.filter(function (s) { return s.popular; }).map(function (s) { return s.short; })); return;
    }
    if (svc) {
      lastSvc = svc;
      var h;
      if (/document|need|bring|papers|require/.test(t) && !/^get |^register |^renew /.test(t)) {
        h = '<p>For <strong>' + esc(svc.short.toLowerCase()) + '</strong> you need:</p><ul>' + svc.documents.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';
      } else if (/fee|cost|how much|price|pay/.test(t)) {
        h = '<p>The fee for ' + esc(svc.short.toLowerCase()) + ' is <strong>' + esc(svc.feeText) + '</strong>.' + ' You pay online by card, transfer or at a bank.</p>';
      } else if (/how long|days|when|time/.test(t)) {
        h = '<p>' + esc(svc.short) + ' takes <strong>' + esc(svc.timeText.toLowerCase()) + '</strong> after you apply. Applying takes about ' + svc.minutes + ' minutes.</p>';
      } else if (/who can|eligib|qualify|can i apply|am i allowed/.test(t)) {
        h = '<p>You can apply if:</p><ul>' + svc.eligibility.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';
      } else {
        h = '<p>The service you need is <strong>' + esc(svc.name) + '</strong>. ' + esc(svc.summary) + '</p><p>Fee: ' + esc(svc.feeText) + ' · Takes ' + esc(svc.timeText.toLowerCase()) + ' · ' + (svc.account ? 'Account needed' : 'No account needed') + '.</p>';
      }
      h += '<p><a href="' + (svc.account ? 'signin.html?next=apply.html%3Fservice%3D' : 'apply.html?service=') + svc.id + '">Start your application</a> or read the ' + link(svc) + '.</p>' + source(svc);
      add('bot', h);
      setChips(['What documents do I need?', 'How much is it?', 'How long does it take?', 'Who can apply?']);
      return;
    }
    var faq = D.faqs.filter(function (f) {
      var words = t.split(/\W+/).filter(function (w) { return w.length > 3; });
      var hay = (f.q + ' ' + f.a).toLowerCase(), hits = 0;
      words.forEach(function (w) { if (hay.indexOf(w) > -1) hits++; });
      return words.length && hits >= Math.max(1, Math.ceil(words.length / 2));
    })[0];
    if (faq) { add('bot', '<p>' + faq.a + '</p><p class="hint" style="margin:6px 0 0;font-size:.8125rem">From Help and FAQ: “' + esc(faq.q) + '”</p>'); return; }
    add('bot', '<p>Sorry, I don’t know that one. I only answer from this website, so I won’t guess.</p><p>Try saying what you need in a few words, like “renew my licence”, or call <a href="tel:08000000000">' + esc(D.helpline) + '</a>.</p>');
    setChips(['Check my application', 'Find a service', 'Talk to a person']);
  }
});
})();
