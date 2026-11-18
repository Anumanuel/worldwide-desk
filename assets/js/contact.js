/* ==========================================================================
   Worldwide Desk — contact.js
   Multi-step enquiry form: URL pre-fill, live validation, review, submit.

   BACKEND: there is no server. To receive enquiries, either
     • set FORM_ENDPOINT to your Formspree form URL (https://formspree.io/f/xxxx), or
     • replace sendEnquiry() with an EmailJS call (emailjs.sendForm(...)).
   While FORM_ENDPOINT is empty the form simulates a successful send.
   ========================================================================== */
(function () {
  'use strict';
  var WD = window.WD;
  if (!WD) return;
  var $ = WD.$, gsap = WD.gsap, motion = WD.motion;

  var FORM_ENDPOINT = ''; // e.g. 'https://formspree.io/f/abcdwxyz'

  /* ---------- Hero sample chat plays out message by message ---------- */
  var chat = document.querySelector('[data-chat]');
  if (chat) {
    var msgs = chat.querySelectorAll('.msg');
    var chatBody = chat.querySelector('.chat__body');
    if (!motion) {
      Array.prototype.forEach.call(msgs, function (m) { m.classList.add('is-shown'); });
    } else {
      var mi = 0;
      var nextMsg = function () {
        if (mi >= msgs.length) return;
        var m = msgs[mi];
        if (m.classList.contains('msg--out')) {
          var typing = document.createElement('li');
          typing.className = 'msg msg--out msg--typing is-shown';
          typing.innerHTML = '<i></i><i></i><i></i>';
          // overlay the indicator at the (still invisible) message's position: no layout shift
          typing.style.top = m.offsetTop + 'px';
          typing.style.right = (chatBody.clientWidth - (m.offsetLeft + m.offsetWidth)) + 'px';
          chatBody.appendChild(typing);
          setTimeout(function () { typing.remove(); m.classList.add('is-shown'); mi++; setTimeout(nextMsg, 1000); }, 1200);
        } else {
          m.classList.add('is-shown'); mi++; setTimeout(nextMsg, 900);
        }
      };
      setTimeout(nextMsg, 1100);
    }
  }

  var $form = $('[data-enquiry]');
  if (!$form.length) return;
  var $steps = $form.find('[data-step]');
  var $next = $form.find('[data-next]'), $back = $form.find('[data-back]'), $submit = $form.find('[data-submit]');
  var $status = $form.find('[data-form-status]');
  var $success = $('[data-success]');
  var TOTAL = $steps.length, current = 1, reached = 1;
  var LABELS = { 1: 'About you', 2: 'Your business', 3: 'Requirements' };
  var SERVICES = {
    'business-support': 'Business & Administrative Support',
    'back-office': 'Back-Office & Data Management',
    'digital-marketing': 'Digital Marketing Outsourcing',
    'finance-accounting': 'Finance & Accounting Support',
    'hr-recruitment': 'HR & Recruitment Support'
  };
  var INDUSTRIES = {
    'it-technology': 'IT & Technology', healthcare: 'Healthcare & Medical', 'real-estate': 'Real Estate',
    'ecommerce-retail': 'E-commerce & Retail', 'financial-services': 'Financial & Professional Services',
    consulting: 'Consulting', startups: 'Startup / Entrepreneur', sme: 'Small or Medium Enterprise'
  };

  /* ---------- Pre-fill from URL (?service, ?services, ?engagement, ?industry) ---------- */
  var params = new URLSearchParams(location.search);
  var pService = params.get('service'), pServices = params.get('services');
  var pEngagement = params.get('engagement'), pIndustry = params.get('industry');
  var $message = $('#f-message');
  var lines = [];

  if (pService && $('#f-service option[value="' + pService + '"]').length) $('#f-service').val(pService);
  if (pEngagement) $form.find('input[name="engagement"][data-key="' + pEngagement + '"]').prop('checked', true);
  if (pIndustry && INDUSTRIES[pIndustry]) lines.push('Industry: ' + INDUSTRIES[pIndustry]);

  if (pServices) {
    var groups = pServices.split('|').map(function (seg) {
      var i = seg.indexOf(': ');
      return i < 0 ? null : { name: seg.slice(0, i), items: seg.slice(i + 2).split(', ').filter(Boolean) };
    }).filter(Boolean);
    if (groups.length) {
      var n = groups.reduce(function (a, g) { return a + g.items.length; }, 0);
      lines.push('I am interested in the following services:');
      groups.forEach(function (g) { lines.push('', g.name + ':'); g.items.forEach(function (it) { lines.push('• ' + it); }); });
      lines.push('', 'A little more about my requirements: ');
      if (!pService) $('#f-service').val(groups.length > 1 ? 'multiple' : '');
      var $note = $('[data-package-note]');
      $note.find('[data-package-title]').text('Your selected package');
      $note.find('[data-package-text]').text(n + (n === 1 ? ' service' : ' services') + ' across ' + groups.length + (groups.length === 1 ? ' category' : ' categories') + ' will be included in your message.');
      $note.find('[data-package-edit]').attr('href', 'services.html?services=' + encodeURIComponent(pServices) + '#package');
      $note.prop('hidden', false);
    }
  } else if (pService && SERVICES[pService]) {
    lines.push('I would like to find out more about ' + SERVICES[pService] + '.', '', 'A little more about my requirements: ');
  }
  if (lines.length && !$message.val()) $message.val(lines.join('\n'));

  // "Book a call" quick card
  $('[data-intent="call"]').on('click', function () {
    if (!$.trim($message.val())) $message.val('I would like to book a free consultation call.\nBest days and times for me: ');
    setTimeout(function () { $('#f-name').trigger('focus', { preventScroll: true }); }, 700);
  });

  /* ---------- Validation ---------- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function wrapOf(el) { return el.name === 'engagement' ? $form.find('[data-choices]') : $(el).closest('.field'); }
  function setState($wrap, ok, msg, $inputs, hasValue) {
    $wrap.toggleClass('is-invalid', !ok).toggleClass('is-valid', ok && hasValue);
    $wrap.find('.field__error span').first().text(ok ? '' : msg);
    $inputs.attr('aria-invalid', String(!ok));
  }
  function validate(el) {
    var $el = $(el), v = $.trim($el.val() || ''), ok = true, msg = '';
    if (el.name === 'engagement') {
      var $radios = $form.find('input[name="engagement"]');
      ok = $radios.filter(':checked').length > 0;
      setState(wrapOf(el), ok, $radios.first().data('msg'), $radios, ok);
      return ok;
    }
    if (el.type === 'checkbox') { ok = el.checked; msg = $el.data('msg'); }
    else if (el.required && !v) { ok = false; msg = $el.data('msg'); }
    else if (el.type === 'email' && v && !EMAIL.test(v)) { ok = false; msg = $el.data('msgFormat'); }
    else if (el.type === 'tel' && v) {
      var digits = v.replace(/\D/g, '').length;
      if (digits < 7 || digits > 15 || /[^\d\s()+.\-]/.test(v)) { ok = false; msg = $el.data('msgFormat'); }
    }
    else if (el.minLength > 0 && v && v.length < el.minLength) { ok = false; msg = $el.data('msgFormat') || $el.data('msg'); }
    setState(wrapOf(el), ok, msg, $el, !!v);
    return ok;
  }
  $form.on('blur', 'input, select, textarea', function () {
    if (this.name === 'website' || (!this.required && this.name !== 'engagement')) return;
    $(this).data('touched', true);
    validate(this);
  });
  $form.on('input change', 'input, select, textarea', function () {
    if (this.name === 'engagement' || this.type === 'checkbox') { validate(this); return; }
    if ($(this).data('touched')) validate(this);
  });

  function fieldsOf(n) {
    var seen = false;
    return $steps.filter('[data-step="' + n + '"]').find('input, select, textarea').filter(function () {
      if (this.name === 'engagement') { if (seen) return false; seen = true; return true; }
      return this.required;
    });
  }
  function validateStep(n) {
    var ok = true, first = null;
    fieldsOf(n).each(function () {
      $(this).data('touched', true);
      if (!validate(this)) { ok = false; if (!first) first = this; }
    });
    if (first) first.focus();
    return ok;
  }

  /* ---------- Steps ---------- */
  function go(n, opts) {
    opts = opts || {};
    current = n;
    reached = Math.max(reached, n);
    $steps.each(function () { $(this).prop('hidden', +$(this).data('step') !== n); });
    $('[data-progress]').css('width', (n / TOTAL * 100) + '%');
    $form.find('.progress__bar').attr({ 'aria-valuenow': n, 'aria-valuetext': 'Step ' + n + ' of ' + TOTAL });
    $('[data-progress-text]').text('Step ' + n + ' of ' + TOTAL + ' · ' + LABELS[n]);
    $form.find('[data-goto]').each(function () {
      var s = +$(this).data('goto');
      $(this).toggleClass('is-current', s === n).toggleClass('is-done', s < n || (s < reached && s !== n))
        .prop('disabled', s > reached).attr('aria-current', s === n ? 'step' : null);
    });
    $back.prop('hidden', n === 1);
    $next.prop('hidden', n === TOTAL);
    $submit.prop('hidden', n !== TOTAL);
    if (n === TOTAL) buildReview();
    var $step = $steps.filter('[data-step="' + n + '"]');
    if (motion && !opts.instant) gsap.fromTo($step, { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' });
    if (!opts.instant) {
      var top = $form[0].getBoundingClientRect().top;
      if (top < WD.headerOffset() - 8) WD.scrollToTarget($form[0]);
      setTimeout(function () { $step.find('input:not([type=radio]), select, textarea').first().trigger('focus'); }, 80);
    }
  }
  $next.on('click', function () { if (validateStep(current)) go(current + 1); });
  $back.on('click', function () { go(current - 1); });
  $form.on('click', '[data-goto]', function () {
    var n = +$(this).data('goto');
    if (n === current || n > reached) return;
    if (n > current && !validateStep(current)) return;
    go(n);
  });
  $form.on('keydown', 'input:not([type=checkbox]):not([type=radio]), select', function (e) {
    if (e.key === 'Enter' && current < TOTAL) { e.preventDefault(); $next.trigger('click'); }
  });

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function buildReview() {
    var val = function (id) { return $.trim($(id).val() || ''); };
    var rows = [
      ['Full name', val('#f-name'), 1], ['Company', val('#f-company') || '—', 1],
      ['Email', val('#f-email'), 1], ['Phone', val('#f-phone'), 1],
      ['Country', val('#f-country'), 2], ['Service', $('#f-service option:selected').text(), 2],
      ['Engagement', $form.find('input[name="engagement"]:checked').val() || '—', 2]
    ];
    $('[data-review]').html(rows.map(function (r) {
      return '<div class="review__row"><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd><button class="review__edit" type="button" data-goto="' + r[2] + '" aria-label="Edit ' + r[0].toLowerCase() + '">Edit</button></div>';
    }).join(''));
  }

  /* ---------- Submit ---------- */
  function sendEnquiry() {
    var data = new FormData($form[0]);
    if (FORM_ENDPOINT) {
      return fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('Request failed'); return r; });
    }
    return new Promise(function (resolve) { setTimeout(resolve, 1300); }); // demo mode
  }
  function setLoading(on) {
    $submit.toggleClass('is-loading', on).prop('disabled', on).attr('aria-busy', String(on));
    $submit.find('.btn__label').text(on ? 'Sending…' : 'Send enquiry');
  }
  function showSuccess() {
    var first = $.trim($('#f-name').val() || '').split(/\s+/)[0];
    $success.find('[data-success-title]').text(first ? 'Thank you, ' + first + '!' : 'Thank you!');
    $form.prop('hidden', true);
    $success.prop('hidden', false);
    try { sessionStorage.removeItem('wd-package'); } catch (e) { /* ignore */ }
    var path = $success.find('.success-check path')[0], circle = $success.find('.success-check circle')[0];
    if (motion) {
      if (window.DrawSVGPlugin) gsap.fromTo(path, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, delay: 0.35, ease: 'power2.out' });
      gsap.from(circle, { scale: 0.6, opacity: 0, transformOrigin: '50% 50%', duration: 0.6, ease: 'back.out(2)' });
      gsap.from($success.children().not('svg'), { opacity: 0, y: 14, duration: 0.6, stagger: 0.08, delay: 0.3, ease: 'power3.out', clearProps: 'transform,opacity' });
    }
    WD.scrollToTarget($success.closest('.enquiry')[0]);
    setTimeout(function () { $success.trigger('focus'); }, 300);
  }
  $form.on('submit', function (e) {
    e.preventDefault();
    if (current < TOTAL) { $next.trigger('click'); return; }
    if (!validateStep(TOTAL)) return;
    if ($('#f-website').val()) return; // honeypot: likely a bot
    $status.text('');
    setLoading(true);
    sendEnquiry().then(function () { setLoading(false); showSuccess(); })
      .catch(function () {
        setLoading(false);
        $status.text('Sorry, something went wrong while sending. Please try again, or email us at hello@worldwidedesk.com.');
      });
  });

  go(1, { instant: true });
})();
