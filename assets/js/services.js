/* ==========================================================================
   Worldwide Desk — services.js
   Sticky sub-navigation scrollspy + "Build your support package" selector.
   The selection is passed to contact.html as URL parameters:
     ?service=<category-slug | multiple>&services=<Category: A, B|Category: C>
   ========================================================================== */
(function () {
  'use strict';
  var WD = window.WD;
  if (!WD) return;
  var $ = WD.$, gsap = WD.gsap, motion = WD.motion;

  /* ---------- Scrollspy ---------- */
  var $links = $('.subnav__link');
  var strip = document.querySelector('.subnav__list');
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
  var activeId = null, ticking = false;
  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    $links.each(function () {
      var on = this.getAttribute('href') === '#' + id;
      $(this).toggleClass('is-active', on);
      if (on) {
        this.setAttribute('aria-current', 'location');
        if (strip && strip.scrollWidth > strip.clientWidth) {
          strip.scrollTo({ left: Math.max(0, this.offsetLeft - 16), behavior: motion ? 'smooth' : 'auto' });
        }
      } else {
        this.removeAttribute('aria-current');
      }
    });
  }
  function spy() {
    ticking = false;
    var line = WD.headerOffset() + 24;
    var current = null;
    sections.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = s.id;
    });
    setActive(current);
  }
  $(window).on('scroll resize', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } });
  spy();

  /* ---------- Hero service wheel ---------- */
  var $wheel = $('[data-wheel]');
  if ($wheel.length) {
    var $segs = $wheel.find('.wheel-seg');
    var $wNum = $wheel.find('[data-wheel-num]'), $wLab = $wheel.find('[data-wheel-label]');
    var $wLinks = $wheel.find('[data-seg-link]');
    var defNum = $wNum.text(), defLab = $wLab.text();
    var focusSeg = function (slug) {
      $wheel.addClass('is-focus');
      $segs.each(function () { $(this).toggleClass('is-on', this.getAttribute('data-seg') === slug); });
      var $l = $wLinks.filter('[data-seg-link="' + slug + '"]');
      $wLinks.not($l).removeClass('is-on');
      $l.addClass('is-on');
      $wNum.text($l.data('num'));
      $wLab.text('services in ' + $l.data('label'));
    };
    var resetSeg = function () {
      $wheel.removeClass('is-focus');
      $segs.removeClass('is-on');
      $wLinks.removeClass('is-on');
      $wNum.text(defNum);
      $wLab.text(defLab);
    };
    $wLinks.on('mouseenter focus', function () { focusSeg($(this).data('segLink')); }).on('mouseleave blur', resetSeg);
    $segs.on('mouseenter', function () { focusSeg(this.getAttribute('data-seg')); })
      .on('mouseleave', resetSeg)
      .on('click', function () { var t = document.getElementById(this.getAttribute('data-seg')); if (t) WD.scrollToTarget(t); });
    if (motion) {
      $segs.each(function (i) {
        var len = parseFloat(this.getAttribute('data-len'));
        gsap.fromTo(this, { attr: { 'stroke-dasharray': '0 100' } }, { attr: { 'stroke-dasharray': len + ' ' + (100 - len).toFixed(2) }, duration: 1.1, delay: 0.5 + i * 0.12, ease: 'power3.out' });
      });
    }
  }

  /* ---------- Package builder ---------- */
  var $builder = $('[data-builder]');
  if (!$builder.length) return;
  var $groups = $builder.find('[data-group]');
  var $inputs = $builder.find('input[type="checkbox"]');
  var TOTAL = $inputs.length;
  var $countText = $('[data-count-text]');
  var $meter = $('[data-meter]');
  var $chosen = $('[data-chosen]');
  var $send = $('[data-send]');
  var $barText = $('[data-bar-text]');
  var $bar = $('.builder__bar');
  var STORE = 'wd-package';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function getState() {
    var out = [];
    $groups.each(function () {
      var $g = $(this);
      var items = $g.find('input:checked').map(function () { return this.value; }).get();
      if (items.length) out.push({ slug: $g.data('group'), name: $g.data('catName'), items: items });
    });
    return out;
  }

  function render() {
    var st = getState();
    var n = st.reduce(function (a, g) { return a + g.items.length; }, 0);
    var k = st.length;
    $countText.html(n
      ? 'You’ve selected <em>' + plural(n, 'service', 'services') + '</em> across <em>' + plural(k, 'category', 'categories') + '</em>'
      : 'No services selected yet');
    $meter.css('width', (n / TOTAL * 100).toFixed(1) + '%');
    $chosen.html(n
      ? st.map(function (g) {
          return '<div><h4>' + esc(g.name) + '</h4><ul class="tags">' +
            g.items.map(function (i) { return '<li class="tag">' + esc(i) + '</li>'; }).join('') + '</ul></div>';
        }).join('')
      : '<p class="builder__empty">Tick any services on the left. Your selection will appear here.</p>');
    $send.prop('disabled', !n);
    $barText.text(n ? plural(n, 'service', 'services') + ' selected' : 'No services selected');
    $bar.attr('aria-hidden', 'true');
    $groups.each(function () {
      var $g = $(this);
      var picked = $g.find('input:checked').length;
      var all = $g.find('input').length === picked;
      $g.find('[data-select-all]').text(all ? 'Clear' : 'Select all').attr('aria-pressed', String(all));
      $('#tab-' + $g.data('group')).toggleClass('has-picks', picked > 0).find('[data-tab-count]').text(picked);
    });
    try { sessionStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* storage unavailable */ }
  }

  function buildUrl() {
    var st = getState();
    var slug = st.length === 1 ? st[0].slug : 'multiple';
    var services = st.map(function (g) { return g.name + ': ' + g.items.join(', '); }).join('|');
    return 'contact.html?service=' + encodeURIComponent(slug) + '&services=' + encodeURIComponent(services);
  }

  function restore(list) {
    if (!list || !list.length) return false;
    list.forEach(function (g) {
      var $g = $groups.filter(function () { return $(this).data('catName') === g.name || $(this).data('group') === g.slug; });
      $g.find('input').each(function () { if (g.items.indexOf(this.value) !== -1) this.checked = true; });
    });
    return true;
  }
  function parseParam(str) {
    return str.split('|').map(function (seg) {
      var i = seg.indexOf(': ');
      if (i < 0) return null;
      return { name: seg.slice(0, i), items: seg.slice(i + 2).split(', ') };
    }).filter(Boolean);
  }

  /* Category tabs: show one group at a time so the builder fits on screen */
  var $tabWrap = $('[data-builder-tabs]');
  var $tabs = $();
  function showGroup(slug, focus) {
    $tabs.each(function () {
      var on = $(this).data('target') === slug;
      $(this).attr({ 'aria-selected': String(on), tabindex: on ? '0' : '-1' });
      if (on && focus) this.focus();
    });
    $groups.each(function () { $(this).toggleClass('is-active', $(this).data('group') === slug); });
    if (motion) gsap.fromTo($groups.filter('.is-active').find('.check-tile'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.025, ease: 'power2.out', clearProps: 'transform,opacity' });
  }
  $groups.each(function (i) {
    var $g = $(this), slug = $g.data('group');
    var SHORT = { 'business-support': 'Business & Admin', 'back-office': 'Back-Office & Data', 'digital-marketing': 'Digital Marketing', 'finance-accounting': 'Finance & Accounting', 'hr-recruitment': 'HR & Recruitment' };
    var short = SHORT[slug] || $g.data('catName');
    var icon = $g.find('.builder__group-head use').attr('href');
    $g.attr({ role: 'tabpanel', id: 'grp-' + slug, 'aria-labelledby': 'tab-' + slug });
    $tabWrap.append('<button class="builder__tab" type="button" role="tab" id="tab-' + slug + '" aria-controls="grp-' + slug + '" data-target="' + slug + '">' +
      '<svg class="icon" aria-hidden="true"><use href="' + icon + '"/></svg>' + esc(short) + '<span class="builder__tab-count" data-tab-count>0</span></button>');
  });
  $tabs = $tabWrap.find('[role="tab"]');
  $tabWrap.prop('hidden', false);
  $builder.addClass('is-tabbed');
  $tabs.on('click', function () { showGroup($(this).data('target')); });
  $tabs.on('keydown', function (e) {
    var i = $tabs.index(this), n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % $tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + $tabs.length) % $tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = $tabs.length - 1;
    if (n === null) return;
    e.preventDefault();
    showGroup($tabs.eq(n).data('target'), true);
  });
  showGroup($groups.first().data('group'));

  // restore a previous selection (from "Edit selection" on the contact page, or this session)
  var params = new URLSearchParams(location.search);
  var restored = params.get('services') ? restore(parseParam(params.get('services'))) : false;
  if (!restored) { try { restore(JSON.parse(sessionStorage.getItem(STORE) || '[]')); } catch (e) { /* ignore */ } }

  $inputs.on('change', render);

  $builder.on('click', '[data-select-all]', function () {
    var $g = $(this).closest('[data-group]');
    var all = $g.find('input').length === $g.find('input:checked').length;
    $g.find('input').prop('checked', !all);
    render();
  });

  $('[data-clear]').on('click', function () { $inputs.prop('checked', false); render(); });

  $('[data-add-cat]').on('click', function () {
    var slug = $(this).data('addCat');
    var $g = $groups.filter('[data-group="' + slug + '"]');
    $g.find('input').prop('checked', true);
    render();
    if ($tabs.length) showGroup(slug);
    $(this).html('Added to your package <svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>');
    WD.scrollToTarget(document.getElementById('package'));
    if (motion) {
      setTimeout(function () {
        gsap.fromTo($g[0], { boxShadow: '0 0 0 0 rgba(20,184,166,.0)' }, { boxShadow: '0 0 0 6px rgba(20,184,166,.35)', duration: 0.4, yoyo: true, repeat: 1, ease: 'power2.out' });
      }, 900);
    }
  });

  $send.on('click', function () {
    if (!getState().length) return;
    window.location.href = buildUrl();
  });

  render();
})();
