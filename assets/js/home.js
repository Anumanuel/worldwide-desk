/* ==========================================================================
   Worldwide Desk — home.js
   Hero "global operations" visual + vendor-vs-partner diagram.
   ========================================================================== */
(function () {
  'use strict';
  var WD = window.WD;
  if (!WD) return;
  var $ = WD.$, gsap = WD.gsap, motion = WD.motion;

  /* ---------- Hero map: arcs draw in, pins pop, cards arrive ---------- */
  var $arcs = $('[data-arcs] path');
  var $pins = $('[data-pins] .pin, [data-pins] .pin-hub');
  var $pulses = $('[data-pulses]');
  var drawOK = motion && !!window.DrawSVGPlugin && $arcs.length;
  if (drawOK) {
    gsap.set($arcs, { drawSVG: '0%' });
    gsap.set($pulses, { opacity: 0 });
    WD.heroReady.then(function (res) {
      var tl = res && res.tl;
      if (!tl) { gsap.set($arcs, { drawSVG: '100%' }); gsap.set($pulses, { opacity: 1 }); startAuto(); return; }
      tl.to($arcs, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut', stagger: 0.12 }, 0.6)
        .from($pins.get(), { attr: { r: 0 }, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.05 }, 0.7)
        .to($pulses, { opacity: 1, duration: 0.6 }, 1.9)
        .from('.float-card', { opacity: 0, y: 26, duration: 0.8, ease: 'power3.out', stagger: 0.18, clearProps: 'opacity' }, 0.9)
        .add(function () { startAuto(); }, 2.4);
    });
  }

  /* ---------- Operations console: switch service area, live task feed ---------- */
  var FEED = {
    admin: { title: 'Business & Administrative Support', items: [['Meeting notes shared', 'done'], ['Supplier documents filed', 'done'], ['Vendor follow-ups', 'progress']] },
    data: { title: 'Back-Office & Data Management', items: [['2,400 records validated', 'done'], ['Invoices indexed', 'done'], ['CRM clean-up', 'progress']] },
    marketing: { title: 'Digital Marketing Outsourcing', items: [['Social posts scheduled', 'done'], ['SEO report delivered', 'done'], ['Newsletter in review', 'progress']] },
    finance: { title: 'Finance & Accounting Support', items: [['Invoice batch processed', 'done'], ['Expenses reconciled', 'done'], ['Month-end close', 'progress']] },
    hr: { title: 'HR & Recruitment Support', items: [['12 CVs shortlisted', 'done'], ['Onboarding pack sent', 'done'], ['Interview scheduling', 'progress']] }
  };
  var $console = $('[data-console]');
  var $tabs = $console.find('[data-fn]');
  var $feedTitle = $('[data-feed-title]');
  var $feedCount = $('[data-feed-count]');
  var $feedList = $('[data-feed-list]');
  var AUTO_MS = 5200;
  var autoTimer = null, autoOn = false, paused = false, current = 'admin';

  function itemHTML(it) {
    var done = it[1] === 'done';
    return '<li class="feed__item">' +
      (done ? '<span class="feed__status feed__status--done"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span>'
            : '<span class="feed__status feed__status--progress" aria-hidden="true"></span>') +
      '<span class="feed__text"></span><span class="feed__tag' + (done ? '' : ' feed__tag--progress') + '">' + (done ? 'Done' : 'In progress') + '</span></li>';
  }
  function renderFeed(key, animate) {
    var data = FEED[key];
    if (!data) return;
    $feedTitle.text(data.title);
    var done = data.items.filter(function (i) { return i[1] === 'done'; }).length;
    $feedCount.text(done + ' of ' + data.items.length + ' done');
    var html = data.items.map(itemHTML).join('');
    var swap = function () {
      $feedList.html(html);
      $feedList.find('.feed__text').each(function (i) { $(this).text(data.items[i][0]); });
      if (animate) {
        gsap.fromTo($feedList.children(), { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out', stagger: 0.09 });
        gsap.fromTo($feedList.find('.feed__status--done'), { scale: 0.3 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', stagger: 0.09, delay: 0.1 });
      }
    };
    if (animate) gsap.to($feedList.children(), { opacity: 0, x: 10, duration: 0.2, ease: 'power2.in', stagger: 0.03, onComplete: swap });
    else swap();
  }
  function select(key, fromUser) {
    if (!FEED[key]) return;
    current = key;
    $tabs.each(function () { $(this).attr('aria-pressed', String($(this).data('fn') === key)); });
    // keep the active tab visible in the (scrollable) tab strip on small screens
    var strip = $console.find('.console__tabs')[0], active = $tabs.filter('[data-fn="' + key + '"]')[0];
    if (strip && active && strip.scrollWidth > strip.clientWidth) {
      var left = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
      strip.scrollTo({ left: Math.max(0, left), behavior: motion ? 'smooth' : 'auto' });
    }
    renderFeed(key, motion);
    if (drawOK) gsap.fromTo($arcs, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 1, ease: 'power2.out', stagger: 0.08, overwrite: true });
    if (fromUser) { stopAuto(); $feedList.attr('aria-live', 'polite'); }
    else restartProgress();
  }
  function restartProgress() { // restart the CSS progress bar on the active tab
    if (!autoOn) return;
    $console.removeClass('is-auto');
    void $console[0].offsetWidth;
    $console.addClass('is-auto');
  }
  function tick() {
    if (paused || document.hidden) return;
    var heroEl = $console.closest('.hero')[0];
    if (heroEl && heroEl.classList.contains('is-offscreen')) return; // no work while scrolled away
    var keys = Object.keys(FEED);
    select(keys[(keys.indexOf(current) + 1) % keys.length], false);
  }
  function startAuto() {
    if (!motion || autoOn || !$console.length) return;
    autoOn = true;
    $console[0].style.setProperty('--auto', AUTO_MS + 'ms');
    restartProgress();
    autoTimer = setInterval(tick, AUTO_MS);
  }
  function stopAuto() {
    autoOn = false;
    clearInterval(autoTimer);
    $console.removeClass('is-auto');
  }
  $tabs.on('click', function () { select($(this).data('fn'), true); });
  // pause autoplay while the visitor is looking at / interacting with the console
  $console.on('mouseenter focusin', function () {
    if (paused) return;
    paused = true;
    if (autoOn) { clearInterval(autoTimer); $console.removeClass('is-auto'); }
  }).on('mouseleave focusout', function (e) {
    if (e.type === 'focusout' && $console[0].contains(e.relatedTarget)) return;
    if (e.type === 'mouseleave' && $console[0].contains(document.activeElement)) return;
    paused = false;
    if (autoOn) { clearInterval(autoTimer); restartProgress(); autoTimer = setInterval(tick, AUTO_MS); }
  });
  if (motion && !drawOK) setTimeout(startAuto, 2500);

  /* ---------- Layered pointer parallax on the hero visual ---------- */
  var visual = document.querySelector('[data-hero-visual]');
  if (motion && WD.finePointer && visual) {
    var hero = visual.closest('.hero');
    var enableParallax = function () {
      var layers = Array.prototype.map.call(visual.querySelectorAll('[data-depth]'), function (el) {
        return { d: parseFloat(el.getAttribute('data-depth')) || 1, x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }) };
      });
      var pending = null, frame = 0;
      hero.addEventListener('mousemove', function (e) {
        pending = e;
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = 0;
          var r = hero.getBoundingClientRect();
          var nx = (pending.clientX - r.left) / r.width - 0.5, ny = (pending.clientY - r.top) / r.height - 0.5;
          layers.forEach(function (l) { l.x(nx * 16 * l.d); l.y(ny * 12 * l.d); });
        });
      });
      hero.addEventListener('mouseleave', function () { layers.forEach(function (l) { l.x(0); l.y(0); }); });
    };
    // start only after the intro has finished so the two never fight over the same properties
    WD.heroReady.then(function (res) {
      var tl = res && res.tl;
      if (tl) tl.eventCallback('onComplete', enableParallax); else enableParallax();
    });
  }

  /* ---------- Vendor vs partner diagram ---------- */
  $('[data-vd]').each(function () {
    var vd = this, $vd = $(vd);
    var canvas = vd.querySelector('.vd__canvas');
    var svg = vd.querySelector('[data-vd-lines]');
    var $toggle = $vd.find('.toggle');
    var $btns = $vd.find('[data-vd-set]');
    var live = vd.querySelector('[data-vd-live]');
    var NS = 'http://www.w3.org/2000/svg';
    var keys = ['v1', 'v2', 'v3', 'v4', 'v5'];
    var cross = [['v1', 'v3'], ['v2', 'v5'], ['v4', 'v2'], ['v5', 'v3']];
    var node = function (k) { return vd.querySelector('[data-node="' + k + '"]'); };
    var nodes = { biz: node('biz'), hub: node('hub') };
    keys.forEach(function (k) { nodes[k] = node(k); });

    var state = $vd.attr('data-state') || 'without';
    var tangle = { t: state === 'with' ? 0 : 1 };
    var userTouched = false;
    var visible = motion ? 0 : 1;

    function mk(attrs) {
      var p = document.createElementNS(NS, 'path');
      for (var a in attrs) p.setAttribute(a, attrs[a]);
      svg.appendChild(p);
      return p;
    }
    var crossPaths = cross.map(function () { return mk({ 'stroke-width': 1.5, 'stroke-dasharray': '4 6', stroke: '#94A3B8' }); });
    var hubLine = mk({ 'stroke-width': 3, stroke: '#0F766E' });
    var lines = keys.map(function () { return mk({ 'stroke-width': 2 }); });

    var mix = function (a, b, k) { return a + (b - a) * k; };
    function rgb(k) { // 0 = slate (tangled) → 1 = teal (clean)
      var a = [148, 163, 184], b = [20, 184, 166];
      return 'rgb(' + a.map(function (v, i) { return Math.round(mix(v, b[i], k)); }).join(',') + ')';
    }
    function centre(el, box) {
      var r = el.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    }
    function curve(s, p, t, i, vertical) {
      var dx = p.x - s.x, dy = p.y - s.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / len, ny = dx / len;
      var bend = (i % 2 ? 1 : -1) * len * (0.42 + (i % 3) * 0.08);
      // clean S-curve
      var c1 = vertical ? { x: s.x, y: s.y + dy * 0.55 } : { x: s.x + dx * 0.55, y: s.y };
      var c2 = vertical ? { x: p.x, y: s.y + dy * 0.45 } : { x: s.x + dx * 0.45, y: p.y };
      // tangled wave
      var w1 = { x: s.x + dx * 0.25 + nx * bend, y: s.y + dy * 0.25 + ny * bend };
      var w2 = { x: s.x + dx * 0.8 - nx * bend * 0.8, y: s.y + dy * 0.8 - ny * bend * 0.8 };
      return 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) +
        ' C' + mix(c1.x, w1.x, t).toFixed(1) + ' ' + mix(c1.y, w1.y, t).toFixed(1) +
        ' ' + mix(c2.x, w2.x, t).toFixed(1) + ' ' + mix(c2.y, w2.y, t).toFixed(1) +
        ' ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }

    function draw() {
      var box = canvas.getBoundingClientRect();
      if (!box.width) return;
      svg.setAttribute('viewBox', '0 0 ' + box.width.toFixed(1) + ' ' + box.height.toFixed(1));
      var t = tangle.t;
      var vertical = box.height > box.width;
      var biz = centre(nodes.biz, box), hub = centre(nodes.hub, box);
      var src = { x: mix(hub.x, biz.x, t), y: mix(hub.y, biz.y, t) };
      var col = rgb(1 - t);
      keys.forEach(function (k, i) {
        var p = centre(nodes[k], box);
        lines[i].setAttribute('d', curve(src, p, t, i, vertical));
        lines[i].setAttribute('stroke', col);
        lines[i].setAttribute('stroke-width', (2 + (1 - t) * 0.5).toFixed(2));
        lines[i].style.opacity = visible;
      });
      cross.forEach(function (pair, i) {
        var a = centre(nodes[pair[0]], box), b = centre(nodes[pair[1]], box);
        crossPaths[i].setAttribute('d', curve(a, b, 1, i + 1, false));
        crossPaths[i].style.opacity = (t * t * visible).toFixed(3);
      });
      hubLine.setAttribute('d', 'M' + biz.x.toFixed(1) + ' ' + biz.y.toFixed(1) + ' L' + hub.x.toFixed(1) + ' ' + hub.y.toFixed(1));
      hubLine.style.opacity = ((1 - t) * visible).toFixed(3);
    }

    function follow(ms) { // redraw every frame while CSS moves the nodes
      var end = performance.now() + ms;
      (function loop() { draw(); if (performance.now() < end) requestAnimationFrame(loop); })();
    }

    var copy = {
      without: 'Without Worldwide Desk: your business manages five separate vendors, each with its own contact, process and reporting.',
      'with': 'With Worldwide Desk: your business works with one accountable partner that coordinates all five functions.'
    };
    function setState(s) {
      if (s === state) return;
      state = s;
      $vd.attr('data-state', s);
      $toggle.attr('data-state', s);
      $btns.each(function () { $(this).attr('aria-pressed', String($(this).data('vdSet') === s)); });
      $vd.find('.vd__stat .is-a').attr('aria-hidden', String(s === 'with'));
      $vd.find('.vd__stat .is-b').attr('aria-hidden', String(s !== 'with'));
      if (live) live.textContent = copy[s];
      var target = s === 'with' ? 0 : 1;
      if (motion) {
        gsap.to(tangle, { t: target, duration: 0.9, ease: 'power3.inOut', overwrite: true });
        follow(1100);
      } else {
        tangle.t = target;
        setTimeout(draw, 20);
      }
    }
    $btns.on('click', function () { userTouched = true; setState($(this).data('vdSet')); });

    draw();
    $(window).on('resize', WD.debounce(draw, 100));
    if (window.ResizeObserver) new ResizeObserver(WD.debounce(draw, 60)).observe(canvas);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

    if (motion && window.ScrollTrigger) {
      window.ScrollTrigger.create({
        trigger: vd, start: 'top 70%', once: true,
        onEnter: function () {
          gsap.to({ v: 0 }, { v: 1, duration: 0.9, ease: 'power2.out', onUpdate: function () { visible = this.targets()[0].v; draw(); } });
          setTimeout(function () { if (!userTouched) setState('with'); }, 2200);
        }
      });
    }
  });
})();
