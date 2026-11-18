/* ==========================================================================
   Worldwide Desk — main.js
   Global UI shared by every page: smooth scroll, header, mega menu, mobile
   menu, anchors, page transitions, reveals, counters, parallax, magnetic
   buttons, accordions, explorer (tabs ⇄ accordion), connectors, image fallback.
   Page-specific modules (home.js, services.js, contact.js) use window.WD.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = window.jQuery;
  window.__wdReady = true;
  if (!$) { root.classList.add('reveal-fallback'); return; }

  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var hasGSAP = !!(gsap && ST);
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mqDesktop = window.matchMedia('(min-width: 1024px)');
  var motion = hasGSAP && !reduceMotion;

  if (!motion) root.classList.add('no-motion');
  if (hasGSAP) {
    var plugins = [ST];
    if (window.SplitText) plugins.push(window.SplitText);
    if (window.DrawSVGPlugin) plugins.push(window.DrawSVGPlugin);
    gsap.registerPlugin.apply(gsap, plugins);
    ST.config({ ignoreMobileResize: true }); // no re-layout jumps when the mobile address bar shows/hides
  }

  /* ---------- Smooth scroll (Lenis) ---------- */
  var lenis = null;
  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var rafLoop = function (time) { lenis.raf(time); requestAnimationFrame(rafLoop); };
      requestAnimationFrame(rafLoop);
    }
  }

  var $header = $('[data-header]');
  function headerOffset() {
    var h = $header.outerHeight() || 80;
    var $sub = $('.subnav');
    return h + ($sub.length ? $sub.outerHeight() : 0) + 16;
  }
  function scrollToTarget(target, opts) {
    opts = opts || {};
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el && target !== 0) return;
    var offset = opts.offset != null ? opts.offset : -headerOffset();
    if (lenis) {
      lenis.scrollTo(target === 0 ? 0 : el, { offset: target === 0 ? 0 : offset, duration: 1.1, immediate: !!opts.immediate });
    } else {
      var top = target === 0 ? 0 : $(el).offset().top + offset;
      window.scrollTo({ top: top, behavior: reduceMotion || opts.immediate ? 'auto' : 'smooth' });
    }
  }
  function refresh() { if (hasGSAP) ST.refresh(); }
  var refreshSoon = (function () { var t; return function (ms) { clearTimeout(t); t = setTimeout(refresh, ms || 500); }; })();

  /* ---------- Header state, back-to-top ---------- */
  var $toTop = $('[data-to-top]');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    $header.toggleClass('is-scrolled', y > 12);
    $toTop.toggleClass('is-visible', y > 700);
  }
  $(window).on('scroll', onScroll);
  onScroll();
  $toTop.on('click', function () {
    scrollToTarget(0);
    $('.skip-link').trigger('focus');
  });

  /* ---------- Mega menu ---------- */
  $('[data-mega]').each(function () {
    var $item = $(this);
    var $btn = $item.find('.nav__chev');
    var timer;
    function open() {
      clearTimeout(timer);
      $item.addClass('is-open');
      $btn.attr('aria-expanded', 'true');
      $header.addClass('is-mega-open');
    }
    function close() {
      clearTimeout(timer);
      $item.removeClass('is-open');
      $btn.attr('aria-expanded', 'false');
      $header.removeClass('is-mega-open');
    }
    if (finePointer) {
      $item.on('mouseenter', open);
      $item.on('mouseleave', function () { timer = setTimeout(close, 200); });
    }
    $btn.on('click', function () { $item.hasClass('is-open') ? close() : open(); });
    $item.on('keydown', function (e) {
      if (e.key === 'Escape' && $item.hasClass('is-open')) { close(); $btn.trigger('focus'); }
    });
    $item.on('focusout', function () {
      setTimeout(function () { if (!$item[0].contains(document.activeElement)) close(); }, 0);
    });
    $(document).on('click', function (e) { if (!$item[0].contains(e.target)) close(); });
  });

  /* ---------- Mobile menu ---------- */
  var $menu = $('[data-mobile-menu]');
  var $toggle = $('[data-menu-toggle]');
  function menuFocusables() {
    return $toggle.add($menu.find('a[href], button:not([disabled])').filter(':visible'));
  }
  function openMenu() {
    $menu.removeAttr('inert').addClass('is-open');
    $toggle.attr({ 'aria-expanded': 'true', 'aria-label': 'Close menu' });
    $header.addClass('is-menu-open');
    root.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }
  function closeMenu(returnFocus) {
    if (!$menu.hasClass('is-open')) return;
    $menu.removeClass('is-open').attr('inert', '');
    $toggle.attr({ 'aria-expanded': 'false', 'aria-label': 'Open menu' });
    $header.removeClass('is-menu-open');
    root.style.overflow = '';
    if (lenis) lenis.start();
    if (returnFocus) $toggle.trigger('focus');
  }
  $toggle.on('click', function () { $menu.hasClass('is-open') ? closeMenu(false) : openMenu(); });
  $(document).on('keydown', function (e) {
    if (!$menu.hasClass('is-open')) return;
    if (e.key === 'Escape') { closeMenu(true); return; }
    if (e.key === 'Tab') {
      var $f = menuFocusables();
      var first = $f.first()[0], last = $f.last()[0];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $menu.on('click', '.mobile-menu__sub-toggle', function () {
    var $b = $(this);
    var $sub = $('#' + $b.attr('aria-controls'));
    var open = $b.attr('aria-expanded') === 'true';
    $b.attr('aria-expanded', String(!open));
    $sub.prop('hidden', open);
    if (!open && motion) gsap.from($sub.children(), { opacity: 0, y: 8, duration: 0.35, stagger: 0.04, ease: 'power2.out' });
  });
  $menu.on('click', 'a', function () { closeMenu(false); });
  mqDesktop.addEventListener('change', function (e) { if (e.matches) closeMenu(false); });

  /* ---------- Anchors + page transitions ---------- */
  $(document).on('click', 'a[href]', function (e) {
    if (e.isDefaultPrevented() || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = this;
    var href = a.getAttribute('href');
    if (href === '#' || a.hasAttribute('data-placeholder')) { e.preventDefault(); return; }
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;

    var samePage = url.pathname === location.pathname && url.search === location.search;
    if (samePage && url.hash) {
      var id = decodeURIComponent(url.hash.slice(1));
      var target = document.getElementById(id);
      e.preventDefault();
      if (history.pushState) history.pushState(null, '', url.hash);
      $(window).trigger('wd:hash', [url.hash]);
      if (target) {
        scrollToTarget(target);
        if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
        setTimeout(function () { target.focus({ preventScroll: true }); }, reduceMotion ? 0 : 600);
      }
      return;
    }
    if (samePage) return;
    if (reduceMotion || !/(\.html?|\/)$/.test(url.pathname)) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(function () { window.location.href = url.href; }, 230);
  });
  window.addEventListener('pageshow', function () { document.body.classList.remove('is-leaving'); });

  /* ---------- Footer year ---------- */
  $('[data-year]').text(new Date().getFullYear());

  /* ---------- Image fallback (never show a broken image) ---------- */
  $('.photo img').each(function () {
    var img = this;
    function fail() { $(img).closest('.photo').addClass('is-fallback'); }
    if (img.complete && img.naturalWidth === 0) fail();
    else $(img).one('error', fail);
  });

  /* ---------- Accordions (FAQ) ---------- */
  $('[data-accordion]').each(function () {
    var $acc = $(this);
    $acc.on('click', '.faq__btn', function () {
      var $b = $(this);
      var open = $b.attr('aria-expanded') === 'true';
      $acc.find('.faq__btn[aria-expanded="true"]').not($b).each(function () {
        $(this).attr('aria-expanded', 'false');
        $('#' + $(this).attr('aria-controls')).removeClass('is-open');
      });
      $b.attr('aria-expanded', String(!open));
      $('#' + $b.attr('aria-controls')).toggleClass('is-open', !open);
      refreshSoon(520);
    });
  });

  /* ---------- Explorer: tabs on desktop, accordion on mobile ---------- */
  function Explorer(el) {
    var $el = $(el);
    var $tabs = $el.find('.explorer__tab');
    var useHash = $el.is('[data-explorer-hash]');
    var panelOf = function ($t) { return $('#' + $t.attr('aria-controls')); };

    function show($tab, opts) {
      opts = opts || {};
      $tabs.each(function () {
        var on = this === $tab[0];
        $(this).attr('aria-expanded', String(on));
        panelOf($(this)).prop('hidden', !on);
      });
      var $inner = panelOf($tab).children().first();
      if (motion && !opts.instant) {
        gsap.fromTo($inner, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
      }
      if (useHash && opts.updateHash !== false && $tab.data('slug') && history.replaceState) {
        history.replaceState(null, '', '#' + $tab.data('slug'));
      }
      $el.trigger('explorer:change', [$tab]);
      refreshSoon(300);
    }
    function collapse($tab) {
      $tab.attr('aria-expanded', 'false');
      panelOf($tab).prop('hidden', true);
      refreshSoon(300);
    }

    $tabs.on('click', function () {
      var $t = $(this);
      var expanded = $t.attr('aria-expanded') === 'true';
      if (!mqDesktop.matches) {
        if (expanded) { collapse($t); return; }
        show($t);
        // keep the opened item in view on small screens
        setTimeout(function () {
          var top = $t[0].getBoundingClientRect().top;
          if (top < headerOffset() || top > window.innerHeight * 0.6) scrollToTarget($t[0]);
        }, 60);
        return;
      }
      if (!expanded) show($t);
    });

    $tabs.on('keydown', function (e) {
      var i = $tabs.index(this), n = null, len = $tabs.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % len;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + len) % len;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = len - 1;
      if (n === null) return;
      e.preventDefault();
      $tabs.eq(n).trigger('focus');
      if (mqDesktop.matches) show($tabs.eq(n));
    });

    function fromHash(hash, scroll) {
      if (!useHash || !hash) return false;
      var slug = hash.replace(/^#/, '');
      var $t = $tabs.filter('[data-slug="' + slug + '"]');
      if (!$t.length) return false;
      show($t, { updateHash: false, instant: !scroll });
      if (scroll !== false) {
        setTimeout(function () { scrollToTarget(mqDesktop.matches ? el : $t[0], { immediate: !scroll }); }, 30);
      }
      return true;
    }
    if (useHash) {
      $(window).on('hashchange', function () { fromHash(location.hash, true); });
      $(window).on('wd:hash', function (e, hash) { fromHash(hash, true); });
      if (location.hash) {
        fromHash(location.hash, false);
        $(window).on('load', function () { setTimeout(function () { scrollToTarget(mqDesktop.matches ? el : $tabs.filter('[aria-expanded="true"]')[0], { immediate: true }); }, 50); });
      }
    }

    mqDesktop.addEventListener('change', function (e) {
      if (e.matches && !$tabs.filter('[aria-expanded="true"]').length) show($tabs.first(), { instant: true, updateHash: false });
    });
  }
  $('[data-explorer]').each(function () { Explorer(this); });

  /* ---------- Connector paths drawn on scroll (About › Our Approach) ---------- */
  $('[data-connector]').each(function () {
    var wrap = this;
    var svg = wrap.querySelector('.approach__svg');
    var nodes = wrap.querySelectorAll('[data-connector-node]');
    if (!svg || nodes.length < 2) return;
    var base = svg.querySelector('.base'), draw = svg.querySelector('.draw');
    var length = 0, progress = motion ? 0 : 1;
    function build() {
      if (!mqDesktop.matches) { base.setAttribute('d', ''); draw.setAttribute('d', ''); return; }
      var box = wrap.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
      var pts = Array.prototype.map.call(nodes, function (n) {
        var r = n.getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
      });
      var d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (var i = 1; i < pts.length; i++) {
        var p = pts[i - 1], q = pts[i], mx = (p.x + q.x) / 2;
        d += ' C' + mx + ' ' + p.y + ' ' + mx + ' ' + q.y + ' ' + q.x + ' ' + q.y;
      }
      base.setAttribute('d', d);
      draw.setAttribute('d', d);
      length = draw.getTotalLength();
      draw.style.strokeDasharray = length;
      paint();
    }
    function paint() { if (length) draw.style.strokeDashoffset = length * (1 - progress); }
    build();
    $(window).on('resize', debounce(build, 150));
    if (motion) {
      ST.create({
        trigger: wrap, start: 'top 70%', end: 'bottom 55%', scrub: 0.6,
        onUpdate: function (self) { progress = self.progress; paint(); }
      });
    }
  });

  /* ---------- Process timeline (line fills as you scroll) ---------- */
  $('[data-process]').each(function () {
    var el = this;
    var $steps = $(el).find('.process__step');
    function set(p) {
      el.style.setProperty('--progress', p.toFixed(4));
      $steps.each(function (i) { $(this).toggleClass('is-active', p >= (i / Math.max(1, $steps.length - 1)) - 0.02); });
    }
    if (!motion) { set(1); return; }
    set(0);
    ST.create({ trigger: el, start: 'top 72%', end: 'bottom 60%', scrub: 0.5, onUpdate: function (s) { set(s.progress); } });
  });

  /* ---------- Motion: reveals, hero intro, counters, parallax, magnetic ---------- */
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  var heroReady = Promise.resolve(null);

  if (motion) {
    // Reveals are CSS transitions (opacity + translate); JS only staggers the start times.
    ST.batch('[data-reveal]', {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) {
        batch.forEach(function (el, i) {
          var d = Math.min(i, 8) * 0.07;
          el.style.setProperty('--rd', d.toFixed(2) + 's');
          el.classList.add('is-revealed');
          setTimeout(function () { el.style.removeProperty('--rd'); }, (d + 1) * 1000);
        });
      }
    });

    // Hero intro: split headline lines, then supporting items, then the visual
    var fontsReady = new Promise(function (resolve) {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(resolve);
      setTimeout(resolve, 1200);
    });
    heroReady = fontsReady.then(function () {
      var tl = gsap.timeline({ delay: 0.05 });
      $('[data-split]').each(function () {
        var el = this;
        if (window.SplitText) {
          window.SplitText.create(el, {
            type: 'lines', mask: 'lines', autoSplit: true,
            onSplit: function (self) {
              gsap.set(el, { visibility: 'visible' });
              // give each line mask room for italic descenders without shifting layout
              self.lines.forEach(function (l) {
                var m = l.parentElement;
                if (m && m !== el) { m.style.paddingBottom = '0.14em'; m.style.marginBottom = '-0.14em'; }
              });
              return gsap.from(self.lines, { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.1 });
            }
          });
        } else {
          gsap.set(el, { visibility: 'visible' });
          tl.from(el, { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out' }, 0);
        }
      });
      var items = $('[data-hero-item]').addClass('is-revealed').get();
      if (items.length) tl.from(items, { opacity: 0, y: 24, duration: 0.7, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity' }, 0.2);
      var visual = $('[data-hero-visual]').addClass('is-revealed').get();
      if (visual.length) tl.from(visual, { opacity: 0, scale: 0.97, duration: 1, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.3);
      // wrap it: a GSAP timeline is "thenable", returning it directly would delay this promise until the intro ends
      return { tl: tl };
    });

    // Counters
    $('[data-count]').each(function () {
      var el = this, end = +el.getAttribute('data-count'), suffix = el.getAttribute('data-suffix') || '';
      var obj = { v: 0 };
      el.textContent = '0' + suffix;
      ST.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: function () {
          gsap.to(obj, { v: end, duration: end > 9 ? 1.6 : 1.1, ease: 'power2.out', delay: 0.5, onUpdate: function () { el.textContent = Math.round(obj.v) + suffix; } });
        }
      });
    });

    // Gentle parallax on photos (max ~40px of travel)
    $('[data-parallax-wrap]').each(function () {
      var img = this.querySelector('img');
      if (!img) return;
      gsap.fromTo(img, { y: -20 }, { y: 20, ease: 'none', scrollTrigger: { trigger: this, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Abstract shapes around photos drift at different speeds (max ~40px)
    $('.art').each(function () {
      var host = this.parentElement;
      var speeds = { 0: 36, 1: -28, 4: 22 }; // block, dots, pill (ring & dots 4 have their own CSS motion)
      $(this).children().each(function (i) {
        if (speeds[i] == null) return;
        gsap.fromTo(this, { y: -speeds[i] / 2 }, { y: speeds[i] / 2, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    // Magnetic primary CTAs (desktop pointers only)
    if (finePointer) {
      $('[data-magnetic]').each(function () {
        var el = this;
        var xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
        var yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
        el.addEventListener('mousemove', function (e) {
          var r = el.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
        });
        el.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
      });
    }

    $(window).on('load', function () { refreshSoon(100); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { refreshSoon(150); });
  } else {
    $('[data-split]').css('visibility', 'visible');
  }

  /* ---------- Pause decorative CSS animations while their section is off screen ---------- */
  if ('IntersectionObserver' in window) {
    var pauseIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-offscreen', !en.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    $('.hero, .page-hero, .marquee, .cta-band, .svc__media').each(function () { pauseIO.observe(this); });
  }

  /* ---------- Public helpers for page modules ---------- */
  window.WD = {
    $: $,
    gsap: gsap,
    motion: motion,
    reduceMotion: reduceMotion,
    finePointer: finePointer,
    mqDesktop: mqDesktop,
    lenis: lenis,
    scrollToTarget: scrollToTarget,
    headerOffset: headerOffset,
    refresh: refreshSoon,
    debounce: debounce,
    heroReady: heroReady
  };
})();
